import * as THREE from "three";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";

const PH = "https://dl.polyhaven.org/file/ph-assets/";

// Try loading real Poly Haven CC0 HDRI sky; if offline/slow, gracefully return procedural sky dome
export async function loadRealSky(scene, hdriName, fallbackSkyHex, fallbackFogHex) {
  const fallbackDome = createCloudSkyDome(fallbackSkyHex, fallbackFogHex);
  scene.add(fallbackDome);
  scene.background = new THREE.Color(fallbackSkyHex);
  scene.fog = new THREE.FogExp2(fallbackFogHex, 0.0052);

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5500);
    const url = `${PH}HDRIs/hdr/1k/${hdriName}_1k.hdr`;
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error("HDRI HTTP " + res.status);
    const buf = await res.arrayBuffer();
    const loader = new RGBELoader().setDataType(THREE.HalfFloatType);
    const texData = loader.parse(buf);
    const env = new THREE.DataTexture(texData.data, texData.width, texData.height, texData.format, texData.type);
    env.mapping = THREE.EquirectangularReflectionMapping;
    env.needsUpdate = true;
    scene.remove(fallbackDome);
    scene.background = env;
    scene.environment = env;
    scene.backgroundIntensity = 0.85;
    scene.environmentIntensity = 0.72;
    return { isHDRI: true, dome: null };
  } catch (_) {
    // Offline or blocked: keep the rich procedural gradient cloud sky dome
    return { isHDRI: false, dome: fallbackDome };
  }
}

export function createCloudSkyDome(topHex = 0x4b8fd4, horizonHex = 0xe6d2a8) {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 512;
  const ctx = c.getContext("2d");

  const top = new THREE.Color(topHex);
  const hor = new THREE.Color(horizonHex);
  const mid = top.clone().lerp(hor, 0.5);

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, "#" + top.clone().multiplyScalar(0.75).getHexString());
  grad.addColorStop(0.32, "#" + top.getHexString());
  grad.addColorStop(0.52, "#" + mid.getHexString());
  grad.addColorStop(0.66, "#" + hor.getHexString());
  grad.addColorStop(1.0, "#" + hor.clone().multiplyScalar(0.8).getHexString());
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Bright sun disc glow near horizon
  const sg = ctx.createRadialGradient(740, 230, 8, 740, 230, 130);
  sg.addColorStop(0.0, "rgba(255,250,225,0.95)");
  sg.addColorStop(0.25, "rgba(255,232,175,0.45)");
  sg.addColorStop(1.0, "rgba(255,220,160,0.0)");
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, 1024, 512);

  // Layered realistic soft clouds
  for (let i = 0; i < 42; i++) {
    const x = Math.random() * 1024;
    const y = 110 + Math.random() * 140;
    const rx = 45 + Math.random() * 85;
    const ry = 10 + Math.random() * 20;
    const cg = ctx.createRadialGradient(x, y, 4, x, y, rx);
    cg.addColorStop(0, "rgba(255,255,255,0.42)");
    cg.addColorStop(0.6, "rgba(245,240,232,0.18)");
    cg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = cg;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(140, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
  );
}

// High-detail tiled Poly Haven CC0 texture loader with instant procedural fallback
export async function loadPBR(name, repX, repY, fallbackFn) {
  try {
    const tl = new THREE.TextureLoader();
    tl.setCrossOrigin("anonymous");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4500);
    const diffUrl = `${PH}Textures/jpg/1k/${name}/${name}_diff_1k.jpg`;
    const norUrl  = `${PH}Textures/jpg/1k/${name}/${name}_nor_gl_1k.jpg`;
    const armUrl  = `${PH}Textures/jpg/1k/${name}/${name}_arm_1k.jpg`;

    const check = await fetch(diffUrl, { method: "HEAD", signal: ctrl.signal });
    clearTimeout(timer);
    if (!check.ok) throw new Error("PBR unavailable");

    const [map, normalMap, roughnessMap] = await Promise.all([
      tl.loadAsync(diffUrl),
      tl.loadAsync(norUrl),
      tl.loadAsync(armUrl),
    ]);
    [map, normalMap, roughnessMap].forEach((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repX, repY);
      t.anisotropy = 4;
    });
    map.colorSpace = THREE.SRGBColorSpace;
    return { map, normalMap, roughnessMap };
  } catch (_) {
    const fb = fallbackFn(repX, repY);
    return { map: fb, bumpMap: fb };
  }
}

// Distant silhouette skyline / mountains ring around the arena (Upgrade #9)
export function createHorizonRing(colorHex = 0x8b7e6d) {
  const grp = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0x3b4858, fog: true });
  const count = 28;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const dist = 62 + (i % 3) * 10;
    const w = 8 + (i % 4) * 4;
    const h = 10 + ((i * 7) % 18);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 6), mat);
    m.position.set(Math.cos(a) * dist, h / 2 - 1, Math.sin(a) * dist);
    m.lookAt(0, h / 2 - 1, 0);
    grp.add(m);
  }
  return grp;
}

// Soft radial ambient occlusion contact shadow disc (Upgrade #6)
let contactShadowTex = null;
export function createContactShadow(radius = 0.72) {
  if (!contactShadowTex) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const r = g.createRadialGradient(64, 64, 6, 64, 64, 62);
    r.addColorStop(0, "rgba(0,0,0,0.52)");
    r.addColorStop(0.55, "rgba(0,0,0,0.22)");
    r.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    contactShadowTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.025;
  return m;
}
