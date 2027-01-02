import * as THREE from "three";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// خامة قماش منسوج (normal map) تُولَّد برمجياً
function fabricNormal() {
  const n = 64, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4;
    d.set([128 + Math.sin(x * 1.57) * 40, 128 + Math.sin(y * 1.57) * 40, 255, 255], i);
  }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.needsUpdate = true;
  return t;
}

// يحوّل كل جزء مربع إلى شكل عضوي: رأس بيضوي، أطراف كبسولية
function smooth(o) {
  const g = o.geometry; g.computeBoundingBox();
  const s = g.boundingBox.getSize(new THREE.Vector3()), c = g.boundingBox.getCenter(new THREE.Vector3());
  const thin = Math.min(s.x, s.y, s.z);
  let n;
  if (/^head_(skin|mask)/.test(o.name)) n = new THREE.SphereGeometry(0.5, 24, 16).scale(s.x * 1.08, s.y * 1.08, s.z * 1.08);
  else if (s.y >= Math.min(s.x, s.z) && thin > 0.04) {
    const r = Math.min(s.x, s.z) / 2;
    n = new THREE.CapsuleGeometry(r, Math.max(s.y - 1.5 * r, 0.01), 6, 16);
    n.computeBoundingBox();
    n.scale(s.x / (2 * r), s.y * 1.06 / (n.boundingBox.max.y * 2), s.z / (2 * r));
  } else n = new RoundedBoxGeometry(s.x, s.y, s.z, 3, thin * 0.45);
  return n.translate(c.x, c.y, c.z);
}

// ===== الشخصيات: حواف ناعمة + PBR + معدات تكتيكية + فرو =====
export function enhanceOperator(model, idx) {
  const weave = fabricNormal();
  let head = null, body = null;
  model.traverse((o) => {
    if (o.name === "head") head = o;
    if (o.name === "upper_body") body = o;
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    if (/shirt|pants|vest/.test(o.material.name)) { o.material.normalMap = weave; o.material.normalScale = new THREE.Vector2(0.5, 0.5); }
    o.geometry = smooth(o);
  });
  const add = (parent, name, geo, color, rough, metal, x, y, z) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }));
    m.name = name; m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
  };
  if (head && idx % 2 === 0) {
    add(head, "head_helmet", new THREE.SphereGeometry(0.162, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), 0x3d4535, 0.55, 0.3, 0, 0.055, 0);
    add(head, "head_goggle", new RoundedBoxGeometry(0.21, 0.055, 0.035, 2, 0.015), 0x101820, 0.08, 0.9, 0, 0.03, 0.145);
  }
  if (body && idx === 2) furCollar(body); // الشخصية القطبية
}

function furCollar(parent) {
  const geo = new THREE.ConeGeometry(0.009, 0.085, 3).translate(0, 0.042, 0);
  const fur = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xd9d2c3, roughness: 1 }), 220);
  const d = new THREE.Object3D();
  for (let i = 0; i < 220; i++) {
    const a = Math.random() * Math.PI * 2;
    d.position.set(Math.cos(a) * 0.15, 0.54 + Math.random() * 0.05, Math.sin(a) * 0.12);
    d.rotation.set(Math.sin(a) * 1.1, Math.random(), -Math.cos(a) * 1.1);
    d.updateMatrix(); fur.setMatrixAt(i, d.matrix);
  }
  fur.name = "fur"; parent.add(fur);
}

// ===== Inverse Kinematics للأرجل =====
const L1 = 0.43, L2 = 0.4;
export function applyLegIK(e) {
  if (!e.alive || !e.legL || !e.kneeL || !e.legR || !e.kneeR) return;
  const last = e.ikLast || (e.ikLast = e.pos.clone());
  const moved = Math.hypot(e.pos.x - last.x, e.pos.z - last.z);
  last.copy(e.pos);
  e.ikBlend = THREE.MathUtils.lerp(e.ikBlend || 0, moved > 0.002 ? 1 : 0, 0.15);
  [[e.legL, e.kneeL, 0], [e.legR, e.kneeR, Math.PI]].forEach(([hip, knee, off]) => {
    const p = (e.walkPhase || 0) + off;
    const z = Math.sin(p) * 0.3 * e.ikBlend;
    const y = -0.83 - e.model.position.y + Math.max(0, Math.cos(p)) * 0.18 * e.ikBlend;
    const d = THREE.MathUtils.clamp(Math.hypot(z, y), 0.1, L1 + L2 - 0.001);
    const a = Math.acos(THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
    const b = Math.acos(THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
    hip.rotation.x = -(Math.atan2(z, -y) + a);
    knee.rotation.x = Math.PI - b;
  });
}

// ===== الإضاءة والظلال الناعمة =====
export function setupGraphics(renderer, scene, sun) {
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; // انعكاسات حتى بدون إنترنت
  scene.environmentIntensity = 0.5;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 1, far: 120 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
}

// ===== الخرائط: حاويات + أكياس رمل + حصى (Instancing) =====
export function decorateMap(built, stage) {
  const { group, colliders, meshes } = built;
  naturalGround(built, stage);
  const k = built.half / 35;
  const mat = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const colors = [0x9b3b2e, 0x2f5d8a, 0x4d6b45];
  const box = new THREE.BoxGeometry(6, 2.6, 2.4), rib = new THREE.BoxGeometry(0.12, 2.4, 2.5);
  [].forEach(([x, z, turn], i) => {
    const m = mat(colors[(i + stage) % 3], 0.5, 0.6), c = new THREE.Mesh(box, m);
    c.position.set(x * k, 1.3, z * k); c.rotation.y = turn * Math.PI / 2;
    for (let k = -2.5; k <= 2.5; k += 0.5) { const r = new THREE.Mesh(rib, m); r.position.x = k; c.add(r); }
    group.add(c); meshes.push(c); c.updateMatrixWorld(true);
    colliders.push(new THREE.Box3().setFromObject(c));
  });
  // جدران أفتح
  const seen = new Set();
  meshes.forEach((o) => {
    if (/^(wall|trim|col|roof)/.test(o.name) && !seen.has(o.material)) { seen.add(o.material); o.material.color.lerp(new THREE.Color(0xf0d9b0), 0.65); }
  });
  const d = new THREE.Object3D();
  const scatter = (geo, m, n, place) => {
    const im = new THREE.InstancedMesh(geo, m, n);
    for (let i = 0; i < n; i++) { d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); place(i); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }
    im.receiveShadow = true; group.add(im); return im;
  };
  scatter(new THREE.DodecahedronGeometry(0.07), mat(0x8a7e6c, 0.95), 700, () => {
    d.position.set((Math.random() - 0.5) * 66, 0.02, (Math.random() - 0.5) * 66);
    d.rotation.set(Math.random() * 3, Math.random() * 3, 0); d.scale.setScalar(0.4 + Math.random());
  });
  const kind = treeKind(stage);
  if (kind === "palm") {
  // نخيل خلف الأسوار
  const spot = (i) => { const t = -33 + (i % 7) * 11; return [[t, -38], [38, t], [-t, 38], [-38, -t]][Math.floor(i / 7)]; };
  scatter(new THREE.CylinderGeometry(0.22, 0.4, 11, 8), mat(0x7a5a3a, 1), 28, (i) => { const [x, z] = spot(i); d.position.set(x * k, 5.5, z * k); });
  const leaf = new THREE.SphereGeometry(1, 10, 6).scale(2.4, 0.12, 0.45).translate(2.1, 0, 0);
  scatter(leaf, mat(0x3f7a35, 0.8), 196, (i) => {
    const [x, z] = spot(Math.floor(i / 7)); d.position.set(x * k, 11, z * k); d.rotation.set(0, (i % 7) * 0.9, -0.3, "YXZ");
  });
  }
  if (kind === "pine") {
    const at = (i) => { const t = -33 + (i % 7) * 11; const [x, z] = [[t, -38], [38, t], [-t, 38], [-38, -t]][Math.floor(i / 7)]; d.position.x = x * k; d.position.z = z * k; };
    scatter(new THREE.ConeGeometry(2.6, 9, 9), mat(0x2f5a3a, 0.9), 28, (i) => { at(i); d.position.y = 9; });
    scatter(new THREE.CylinderGeometry(0.4, 0.5, 5, 8), mat(0x5a3b25, 1), 28, (i) => { at(i); d.position.y = 2.5; });
  }
  [[-20, -13], [20, -13]].forEach(([x, z]) => {
    const bags = scatter(new RoundedBoxGeometry(0.8, 0.3, 0.45, 3, 0.14), mat(0xa8946a, 1), 14, (i) => {
      const row = i < 5 ? 0 : i < 9 ? 1 : i < 12 ? 2 : 3, col = i - [0, 5, 9, 12][row];
      d.position.set(x - 1.6 + col * 0.8 + row * 0.4, 0.15 + row * 0.28, z);
    });
    bags.castShadow = true; meshes.push(bags);
    colliders.push(new THREE.Box3(new THREE.Vector3(x - 2, 0, z - 0.25), new THREE.Vector3(x + 2, 1.15, z + 0.25)));
  });
  group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.name.startsWith("floor")) o.castShadow = true; if (o.isMesh) o.receiveShadow = true; });
}

// ===== جندي GLB بهيكل عظمي وحركات حقيقية =====
let soldierGltf = null;
export async function loadSoldier(loader) {
  soldierGltf = await loader.loadAsync("./assets/models/soldier.glb");
}
const TINTS = [0xffffff, 0xd9b38c, 0x9fb4d0, 0xa9c08a, 0xc79a9a, 0xffffff, 0x70757d, 0xe8c45a, 0x6fb7c9, 0xb58ad6, 0xff8a5c, 0x8fd18f];
export function attachSoldier(e) {
  if (!soldierGltf) return e;
  const body = cloneSkinned(soldierGltf.scene);
  body.traverse((o) => {
    if (!o.isMesh) return;
    o.material = o.material.clone(); o.material.color.setHex(TINTS[(e.look ?? e.id) % TINTS.length]);
    o.castShadow = true; o.frustumCulled = false;
  });
  const look = e.look ?? [0, 6, 1, 0, 3, 6, 0, 1, 3, 6][e.id % 10];
  if (look === 12 || look === 13) monster(body, look);
  if (NEW_LOOKS[look]) outfit(body, look);
  const pivot = new THREE.Group(), mixer = new THREE.AnimationMixer(body);
  body.rotation.y = Math.PI; // المجسم ينظر للخلف أصلاً
  pivot.add(body);
  const clip = (name) => mixer.clipAction(THREE.AnimationClip.findByName(soldierGltf.animations, name));
  const idle = clip("Idle"), run = clip("Run");
  idle.play(); run.play(); run.setEffectiveWeight(0);
  e.model.visible = false;
  if (e.weapon && guns[e.weapon.id]) e.gunModel = glbHeld(e.weapon.id);
  e.gunModel.position.set(0.18, 1.25, 0.3); pivot.add(e.gunModel);
  e.group.add(pivot);
  e.soldier = { body, pivot, mixer, idle, run, blend: 0, last: e.pos.clone() };
  return e;
}
export function updateSoldier(e, dt) {
  const s = e.soldier;
  if (!s || !e.alive) return;
  const moving = Math.hypot(e.pos.x - s.last.x, e.pos.z - s.last.z) > 0.002;
  s.last.copy(e.pos);
  s.blend = THREE.MathUtils.lerp(s.blend, moving ? 1 : 0, Math.min(1, dt * 10));
  s.run.setEffectiveWeight(s.blend); s.idle.setEffectiveWeight(1 - s.blend);
  s.pivot.rotation.y = e.model.rotation.y;
  s.mixer.update(dt);
  holdGun(e);
}

// ===== إعادة تصميم الساحة: شوارع مبلطة + أعمدة إنارة + حواجز =====
export function buildStreets({ group, colliders, meshes }, natural) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d");
  x.fillStyle = "#55504a"; x.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 4; r++) for (let k = -1; k < 4; k++) {
    x.fillStyle = `hsl(32,10%,${48 + Math.random() * 14}%)`;
    x.fillRect(k * 32 + (r % 2) * 16 + 2, r * 32 + 2, 28, 28);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 40); tex.colorSpace = THREE.SRGBColorSpace;
  const paving = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
  const pole = new THREE.MeshStandardMaterial({ color: 0x23282e, metalness: 0.8, roughness: 0.35 });
  const lamp = new THREE.MeshBasicMaterial({ color: 0xffe2a0 });
  const concrete = new THREE.MeshStandardMaterial({ color: 0xc4c0b6, roughness: 0.9 });
  const add = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); group.add(o); return o; };
  (natural ? [] : [-18, -6, 6, 18]).forEach((v, i) => {
    const road = new THREE.PlaneGeometry(2.6, 64).rotateX(-Math.PI / 2);
    add(road, paving, v, 0.02 + i * 0.001, 0).receiveShadow = true;
    add(road, paving, 0, 0.026 + i * 0.001, v).rotation.y = Math.PI / 2;
  });
  [-18, -6, 6, 18].forEach((px) => [-18, 6].forEach((pz) => {
    add(new THREE.CylinderGeometry(0.07, 0.1, 4.4, 8), pole, px + 1.15, 2.2, pz + 1.15).castShadow = true;
    add(new THREE.SphereGeometry(0.22, 12, 8), lamp, px + 1.15, 4.55, pz + 1.15);
  }));
  [[0, -6], [0, 18], [-18, 0], [18, 0]].forEach(([px, pz]) => {
    const b = add(new RoundedBoxGeometry(1.5, 1, 0.5, 3, 0.15), concrete, px, 0.5, pz);
    b.castShadow = b.receiveShadow = true; meshes.push(b); b.updateMatrixWorld(true);
    colliders.push(new THREE.Box3().setFromObject(b));
  });
}

// ===== IK للذراعين: اليدان تمسكان السلاح (CCD) =====
const V = () => new THREE.Vector3();
function reach(body, side, target) {
  const bone = (n) => body.getObjectByName("mixamorig" + side + n);
  const hand = bone("Hand"), chain = [bone("ForeArm"), bone("Arm")];
  if (!hand || !chain[0] || !chain[1]) return;
  for (let i = 0; i < 4; i++) for (const j of chain) {
    j.updateWorldMatrix(true, true);
    const o = j.getWorldPosition(V());
    const a = hand.getWorldPosition(V()).sub(o).normalize(), b = target.clone().sub(o).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(a, b);
    const pq = j.parent.getWorldQuaternion(new THREE.Quaternion());
    j.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq));
  }
}
export function holdGun(e) {
  const { pivot, body } = e.soldier;
  e.gunModel.position.set(0.1, 1.27, 0.33);
  pivot.updateWorldMatrix(true, true);
  reach(body, "Right", pivot.localToWorld(new THREE.Vector3(0.12, 1.22, 0.22)));
  reach(body, "Left", pivot.localToWorld(new THREE.Vector3(0.04, 1.23, 0.46)));
}

// ===== معاينة الشخصية والسلاح =====
export function createPreview(anchor) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  r.setSize(260, 240); r.domElement.style.cssText = "display:block;margin:6px auto";
  anchor.after(r.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 260 / 240, 0.1, 20);
  cam.position.set(0, 1.15, 3.4); cam.lookAt(0, 0.95, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x667788, 3.5));
  const key = new THREE.DirectionalLight(0xffffff, 2.5); key.position.set(2, 3, 4); scene.add(key);
  let e = null, last = 0, spin = 0;
  const loop = (t) => {
    requestAnimationFrame(loop);
    if (!e || !r.domElement.offsetParent) return;
    const dt = Math.min((t - last) / 1000, 0.05); last = t; spin += dt * 0.8;
    e.soldier.mixer.update(dt); e.soldier.pivot.rotation.y = spin; holdGun(e);
    r.render(scene, cam);
  };
  requestAnimationFrame(loop);
  return (id, gun) => {
    if (e) scene.remove(e.group);
    e = attachSoldier({ id, look: id, group: new THREE.Group(), model: new THREE.Group(), gunModel: gun, pos: new THREE.Vector3() });
    scene.add(e.group);
  };
}

// ===== معلم مميز لكل مرحلة =====
export const LANDMARKS = ["نافورة", "برج مراقبة", "هرم مدرّج", "أعمدة ثلجية", "قوس السوق", "رافعة الميناء", "حصن حجري", "خزانات المختبر", "مسلّة الواحة", "حلبة النار", "برج المطار", "أنقاض المدينة", "صخور الغابة", "جبل الحاويات", "منارة الليل"];
const TREES = ["palm", "none", "palm", "pine", "palm", "none", "pine", "none", "palm", "none", "none", "none", "pine", "pine", "palm"];
export function treeKind(stage) { const g = groundKind(stage); return g === "sand" ? "palm" : g ? "pine" : "none"; }
function buildLandmark({ group, colliders, meshes }, stage) {
  const put = (color, sx, sy, sz, x, y, z) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), new THREE.MeshStandardMaterial({ color, roughness: 0.7 }));
    o.position.set(x, y, z); o.name = "landmark"; group.add(o); meshes.push(o); o.updateMatrixWorld(true);
    colliders.push(new THREE.Box3().setFromObject(o));
  };
  const four = (f) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => f(a * 3, b * 3));
  [
    () => { put(0x9aa7ad, 6, 0.8, 6, 0, 0.4, 0); put(0x3aa0d8, 4.6, 0.2, 4.6, 0, 0.9, 0); put(0xd8d0bd, 1, 3, 1, 0, 2.3, 0); },
    () => { four((x, z) => put(0x6b4a2e, 0.5, 6, 0.5, x, 3, z)); put(0x8f5b3c, 7, 0.4, 7, 0, 6.2, 0); put(0x5a3b25, 4, 2, 4, 0, 7.4, 0); },
    () => { for (let i = 0; i < 5; i++) put(0x8da088, 9 - i * 1.7, 1, 9 - i * 1.7, 0, 0.5 + i, 0); },
    () => { four((x, z) => put(0xbfe6ff, 1.2, 5, 1.2, x, 2.5, z)); put(0xffffff, 2.4, 2.4, 2.4, 0, 1.2, 0); },
    () => { put(0xc4854f, 1.4, 5, 1.4, -3.5, 2.5, 0); put(0xc4854f, 1.4, 5, 1.4, 3.5, 2.5, 0); put(0xa83232, 9, 1.2, 1.8, 0, 5.6, 0); },
    () => { put(0xe0a81e, 1.2, 11, 1.2, -2, 5.5, 0); put(0xe0a81e, 11, 0.8, 0.8, 2, 11, 0); put(0x2f5d8a, 3, 2, 2, 6, 1, 0); },
    () => { four((x, z) => put(0x6d7075, 2.2, 6, 2.2, x, 3, z)); put(0x8c8f94, 3.8, 2, 0.8, 0, 1, -3); put(0x8c8f94, 3.8, 2, 0.8, 0, 1, 3); },
    () => { four((x, z) => { put(0xdfe7ee, 2.4, 4, 2.4, x, 2, z); put(0x2dd4a0, 2.5, 0.4, 2.5, x, 3, z); }); },
    () => { put(0xb98a5a, 4, 1, 4, 0, 0.5, 0); put(0xd9a774, 1.6, 9, 1.6, 0, 5.5, 0); put(0xffd24a, 1, 1, 1, 0, 10.5, 0); },
    () => { four((x, z) => { put(0x2a1a18, 1.4, 1.4, 1.4, x, 0.7, z); put(0xff5a1f, 0.8, 1.2, 0.8, x, 2, z); }); },
    () => { put(0xd9d4c7, 3, 9, 3, 0, 4.5, 0); put(0x35607a, 5, 2, 5, 0, 10, 0); put(0xc0392b, 0.3, 3, 0.3, 0, 12.5, 0); },
    () => { put(0x8d8a86, 1, 5, 6, -3, 2.5, 0); put(0x77736f, 4, 2.4, 1, 1, 1.2, -3); put(0x6a6663, 2.5, 1.2, 2.5, 2.5, 0.6, 2); },
    () => { put(0x6f7568, 4, 3, 3.4, -1, 1.5, 0); put(0x80877a, 2.6, 4.4, 2.6, 2, 2.2, 1); put(0x5d6357, 2, 1.4, 2, 0, 0.7, -3); },
    () => { put(0x9b3b2e, 7, 2.6, 2.4, 0, 1.3, -2); put(0x2f5d8a, 7, 2.6, 2.4, 0, 1.3, 2); put(0x4d6b45, 2.4, 2.6, 7, 0, 3.9, 0); },
    () => { put(0xe8e8e8, 2.6, 8, 2.6, 0, 4, 0); put(0xd33a2f, 2.7, 1.4, 2.7, 0, 5, 0); put(0xfff3a0, 1.8, 1.8, 1.8, 0, 9, 0); },
  ][(stage - 1) % 15]();
}

// ===== خريطة مصغّرة من الأعلى =====
export function drawTopView(cv, built, stage) {
  const x = cv.getContext("2d"), n = cv.width, k = n / (built.half * 2);
  const hex = (h) => "#" + new THREE.Color(h).getHexString();
  x.fillStyle = hex(built.theme.floor === 0xffffff ? 0xc9b48a : built.theme.floor); x.fillRect(0, 0, n, n);
  built.colliders.forEach((b) => {
    x.fillStyle = b.max.y > 5 ? "#2b2f36" : "#6b4a2e";
    x.fillRect((b.min.x + built.half) * k, (b.min.z + built.half) * k, (b.max.x - b.min.x) * k, (b.max.z - b.min.z) * k);
  });
  x.fillStyle = "#e11d48"; built.spawns.forEach((p) => { x.beginPath(); x.arc((p.x + built.half) * k, (p.z + built.half) * k, 4, 0, 7); x.fill(); });
  
}

// ===== زومبي وهيكل عظمي (يُبنيان فوق العظام فيتحركان معها) =====
export function monster(body, look) {
  body.updateWorldMatrix(true, true);
  const skeleton = look === 13;
  const mat = new THREE.MeshStandardMaterial({ color: skeleton ? 0xeae4d0 : 0x5f8f3e, roughness: 0.8 });
  const eye = new THREE.MeshBasicMaterial({ color: 0xff2a12 });
  const bones = [];
  body.traverse((o) => {
    if (o.isBone) bones.push(o);
    if (o.isMesh) { if (skeleton) o.visible = false; else o.material.color.setHex(0x6fae4a); }
  });
  bones.forEach((b) => {
    const k = 1 / b.getWorldScale(V()).x;
    const ball = (r, x, y, z, m) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r * k, 10, 8), m); s.position.set(x * k, y * k, z * k); b.add(s); };
    const isHead = /Head$/.test(b.name);
    if (isHead) {
      if (skeleton) ball(0.13, 0, 0.09, 0, mat);
      ball(0.028, -0.045, 0.1, 0.125, eye); ball(0.028, 0.045, 0.1, 0.125, eye);
    }
    if (!skeleton || /Hand(Thumb|Index|Middle|Ring|Pinky)|Toe|HeadTop/.test(b.name)) return;
    b.children.filter((c) => c.isBone && !/Hand(Thumb|Index|Middle|Ring|Pinky)|HeadTop/.test(c.name)).forEach((c) => {
      const len = c.position.length();
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * k, 0.03 * k, len, 6), mat);
      rod.position.copy(c.position).multiplyScalar(0.5);
      rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.position.clone().normalize());
      b.add(rod); ball(0.045, 0, 0, 0, mat);
    });
    if (/Spine\d?$/.test(b.name)) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.14 * k, 0.018 * k, 6, 16), mat);
      rib.rotation.x = Math.PI / 2; rib.position.y = 0.05 * k; b.add(rib);
    }
  });
}

// ===== أسلحة جديدة =====
export const EXTRA_WEAPONS = {
  m3: { id: "m3", cat: "rifles", name: "شوزن M3", price: 1700, damage: 17, pellets: 8, hsMult: 1.8, fireRate: 0.9, mag: 8, reserve: 32, reload: 2.4, spread: 0.09, recoil: 0.06, adsFov: 58, range: 28, proto: "m4a1" },
  xm: { id: "xm", cat: "rifles", name: "شوزن آلي XM", price: 3000, damage: 12, pellets: 7, hsMult: 1.8, fireRate: 0.35, mag: 7, reserve: 35, reload: 2.8, spread: 0.1, recoil: 0.035, adsFov: 58, range: 25, proto: "m4a1" },
  scout: { id: "scout", cat: "rifles", name: "قناصة Scout", price: 2750, damage: 78, hsMult: 2.8, fireRate: 0.8, mag: 10, reserve: 40, reload: 1.9, spread: 0.002, recoil: 0.03, adsFov: 28, range: 140, proto: "awp" },
  p90: { id: "p90", cat: "rifles", name: "P90", price: 2350, damage: 22, hsMult: 2.6, fireRate: 0.065, mag: 50, reserve: 150, reload: 2.3, spread: 0.022, recoil: 0.009, adsFov: 54, range: 55, proto: "mp5" },
  m249: { id: "m249", cat: "rifles", name: "رشاش M249", price: 5750, damage: 30, hsMult: 2.5, fireRate: 0.08, mag: 100, reserve: 200, reload: 4, spread: 0.028, recoil: 0.015, adsFov: 56, range: 80, proto: "ak47" },
};
export function dressGun(gun, id, s = 1) {
  const add = (sx, sy, sz, color, x, y, z) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(sx * s, sy * s, sz * s), new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.6 }));
    o.position.set(x, y, z); gun.add(o);
  };
  const [x, y, z] = s === 1 ? [0, 0, 0.2] : [0.16, -0.2, -0.55];
  if (id === "m3" || id === "xm") { add(0.07, 0.07, 0.4, 0x2b2f33, x, y - 0.04 * s, z); add(0.09, 0.09, 0.14, id === "m3" ? 0x7c4a21 : 0x111317, x, y - 0.05 * s, z); }
  if (id === "m249") add(0.14, 0.14, 0.14, 0x3f4a32, x, y - 0.11 * s, z);
  if (id === "p90") add(0.07, 0.04, 0.32, 0x9aa3ad, x, y + 0.08 * s, z);
  return gun;
}

// ===== لوحة القتلى واسم اللاعب =====
export function killBoard() {
  const el = document.createElement("div");
  el.style.cssText = "position:fixed;top:50px;left:50%;transform:translateX(-50%);z-index:5;background:#000a;color:#fff;border-radius:8px;padding:3px 10px;font:700 13px sans-serif;pointer-events:none;display:none";
  document.body.appendChild(el);
  return (text) => { el.textContent = text; el.style.display = text ? "block" : "none"; };
}
export function nameTag(name) {
  const c = document.createElement("canvas"); c.width = 256; c.height = 64;
  const x = c.getContext("2d");
  x.font = "bold 36px sans-serif"; x.textAlign = "center"; x.fillStyle = "#7dd3fc"; x.strokeStyle = "#000"; x.lineWidth = 6;
  x.strokeText(name, 128, 44); x.fillText(name, 128, 44);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  s.scale.set(1.3, 0.33, 1); s.position.y = 2.55; return s;
}

// ===== شخصيات واقعية: تمويه مرسوم فوق خامة الجندي + عتاد مثبت على العظام =====
export const NEW_LOOKS = {
  14: { name: "مغاوير الصحراء", camo: ["#c9a96e", "#9c7a46", "#6e5534"], gear: ["helmet", "pack", "vest"] },
  15: { name: "الملثّم", camo: ["#8a7f66", "#5d5443", "#a89b7c"], gear: ["wrap", "vest"] },
  16: { name: "قنّاص التمويه", camo: ["#5c6b3a", "#3b4527", "#8a8450"], gear: ["ghillie", "pack"] },
  17: { name: "قوات خاصة", camo: ["#23272d", "#121418", "#343b44"], gear: ["helmet", "goggles", "vest"] },
  18: { name: "المدرّع الثقيل", camo: ["#5f6650", "#434a38", "#2e3327"], gear: ["helmet", "vest", "pads", "pack"] },
};
const camoCache = {};
function camoMap(base, look) {
  if (camoCache[look]) return camoCache[look];
  const c = document.createElement("canvas"); c.width = c.height = 512;
  const x = c.getContext("2d");
  x.drawImage(base.image, 0, 0, 512, 512);
  x.globalCompositeOperation = "color";
  x.fillStyle = NEW_LOOKS[look].camo[0]; x.fillRect(0, 0, 512, 512);
  x.globalCompositeOperation = "multiply";
  for (let i = 0; i < 260; i++) {
    x.fillStyle = NEW_LOOKS[look].camo[i % 3];
    x.globalAlpha = 0.7; x.beginPath();
    x.ellipse(Math.random() * 512, Math.random() * 512, 6 + Math.random() * 22, 4 + Math.random() * 12, Math.random() * 3, 0, 7);
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.flipY = base.flipY; t.colorSpace = base.colorSpace; t.wrapS = base.wrapS; t.wrapT = base.wrapT;
  return (camoCache[look] = t);
}
function outfit(body, look) {
  const { camo, gear } = NEW_LOOKS[look];
  body.traverse((o) => { if (o.isMesh && o.material.map) { o.material.map = camoMap(o.material.map, look); o.material.color.setHex(0xffffff); } });
  body.updateWorldMatrix(true, true);
  const put = (boneName, geo, color, x, y, z) => {
    const b = body.getObjectByName("mixamorig" + boneName);
    if (!b) return;
    const k = 1 / b.getWorldScale(V()).x;
    // الإزاحة بالمتر في فضاء المجسم: الوجه نحو -z قبل تدوير المجسم
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
    const world = b.getWorldPosition(V()).add(V().set(x, y, z));
    m.position.copy(b.worldToLocal(world));
    m.quaternion.copy(b.getWorldQuaternion(new THREE.Quaternion()).invert());
    m.scale.setScalar(k); m.castShadow = true; b.add(m);
  };
  const box = (w, h, d) => new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.35);
  // اتجاه الأمام يُستنتج من أصابع القدم
  const foot = body.getObjectByName("mixamorigLeftFoot"), toe = body.getObjectByName("mixamorigLeftToeBase");
  const f = foot && toe ? Math.sign(toe.getWorldPosition(V()).z - foot.getWorldPosition(V()).z) || -1 : -1;
  if (gear.includes("helmet")) put("Head", new THREE.SphereGeometry(0.14, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), camo[1], 0, 0.11, 0);
  if (gear.includes("wrap")) {
    put("Head", new THREE.SphereGeometry(0.135, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), 0xcdb893, 0, 0.1, -0.01 * f);
    put("Neck", new THREE.TorusGeometry(0.09, 0.045, 10, 20).rotateX(Math.PI / 2), 0xbfa87f, 0, 0.04, 0);
  }
  if (gear.includes("goggles")) put("Head", box(0.17, 0.05, 0.04), 0x14202b, 0, 0.09, 0.13 * f);
  if (gear.includes("vest")) {
    put("Spine1", box(0.32, 0.28, 0.09), camo[2], 0, 0.06, 0.12 * f);
    [-0.09, 0, 0.09].forEach((x) => put("Spine", box(0.075, 0.11, 0.06), camo[1], x, 0.04, 0.16 * f));
  }
  if (gear.includes("pack")) put("Spine1", box(0.3, 0.38, 0.17), camo[1], 0, 0.04, -0.2 * f);
  if (gear.includes("pads")) ["Left", "Right"].forEach((s) => { put(s + "Arm", box(0.14, 0.14, 0.14), camo[2], 0, 0, 0); put(s + "Leg", box(0.13, 0.13, 0.13), 0x22241f, 0, 0, 0.05 * f); });
  if (gear.includes("ghillie")) ["Spine2", "Spine", "Head"].forEach((bone) => {
    for (let i = 0; i < 45; i++) {
      const a = Math.random() * 6.28, r = bone === "Head" ? 0.13 : 0.19;
      put(bone, new THREE.ConeGeometry(0.012, 0.14, 3), i % 2 ? 0x6d7a3e : 0x9a8f58, Math.cos(a) * r, (bone === "Head" ? 0.14 : 0) + Math.random() * 0.06, Math.sin(a) * r * 0.8);
    }
  });
}

// ===== أرض طبيعية: رمال/ثلج/عشب + كثبان + صخور =====
const GROUND = { sand: ["#a9834e", [1, 3, 5, 9, 11]], snow: ["#e9eef2", [4, 7, 14]], grass: ["#66753c", [13]] };
export const groundKind = (stage) => Object.keys(GROUND).find((k) => GROUND[k][1].includes(stage));
function naturalGround({ group, half }, stage) {
  const ring = group.getObjectByName("ring"); if (ring) ring.visible = false;
  const kind = groundKind(stage);
  if (!kind) return;
  const base = GROUND[kind][0], n = 256;
  const canvas = (paint) => {
    const c = document.createElement("canvas"); c.width = c.height = n; paint(c.getContext("2d"));
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(half / 5, half / 5); return t;
  };
  const map = canvas((x) => {
    x.fillStyle = base; x.fillRect(0, 0, n, n);
    for (let i = 0; i < 9000; i++) { x.fillStyle = i % 2 ? "#0000001c" : "#ffffff26"; x.fillRect(Math.random() * n, Math.random() * n, 1.5, 1.5); }
  });
  map.colorSpace = THREE.SRGBColorSpace;
  const ripples = canvas((x) => {
    const img = x.createImageData(n, n);
    for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) {
      const u = (px / n) * 6.283, v = (py / n) * 6.283, slope = Math.cos(v * 9 + Math.sin(u * 2) * 2);
      img.data.set([128 + Math.cos(u * 2) * slope * 25, 128 + slope * 55, 235, 255], (py * n + px) * 4);
    }
    x.putImageData(img, 0, 0);
  });
  const mat = new THREE.MeshStandardMaterial({ map, normalMap: ripples, normalScale: new THREE.Vector2(0.6, 0.6), roughness: kind === "snow" ? 0.6 : 1 });
  group.traverse((o) => { if (o.name === "floor_main") o.material = mat; });
  // كثبان خارج الأسوار
  const dunes = new THREE.PlaneGeometry(half * 7, half * 7, 90, 90).rotateX(-Math.PI / 2);
  const p = dunes.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), out = Math.max(Math.abs(x), Math.abs(z)) - half - 4;
    p.setY(i, out <= 0 ? -0.5 : Math.min(out / 12, 1) * (5 + Math.sin(x * 0.07 + Math.sin(z * 0.05) * 2) * 3.5 + Math.sin(z * 0.13) * 1.5) - 0.5);
  }
  dunes.computeVertexNormals();
  group.add(new THREE.Mesh(dunes, new THREE.MeshStandardMaterial({ color: base, roughness: 1 })));
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.5), new THREE.MeshStandardMaterial({ color: kind === "snow" ? 0xaab4bd : 0x8f7655, roughness: 1, flatShading: true }), 90);
  const d = new THREE.Object3D();
  for (let i = 0; i < 90; i++) {
    const t = (Math.random() - 0.5) * half * 2, edge = (half - 1.6 - Math.random()) * (i % 2 ? 1 : -1);
    d.position.set(i % 4 < 2 ? t : edge, 0.1, i % 4 < 2 ? edge : t);
    d.rotation.set(Math.random() * 3, Math.random() * 3, 0); d.scale.set(0.5 + Math.random(), 0.3 + Math.random() * 0.6, 0.5 + Math.random());
    d.updateMatrix(); rocks.setMatrixAt(i, d.matrix);
  }
  rocks.castShadow = rocks.receiveShadow = true; group.add(rocks);
  }

// ===== أسلحة GLB: توحيد الاتجاه والمقاس تلقائياً =====
const guns = {};
export const GLB_WEAPONS = {
  lp9: { id: "lp9", glb: true, cat: "pistols", name: "CS/LP9", price: 800, damage: 45, hsMult: 3, fireRate: 0.35, mag: 6, reserve: 36, reload: 2.1, spread: 0.012, recoil: 0.04, adsFov: 58, range: 60, proto: "deagle" },
  lr42: { id: "lr42", glb: true, cat: "rifles", name: "CS/LR42A", price: 3300, damage: 44, hsMult: 2.8, fireRate: 0.13, mag: 20, reserve: 100, reload: 2.4, spread: 0.008, recoil: 0.018, adsFov: 40, range: 110, proto: "m4a1" },
  ls7: { id: "ls7", glb: true, cat: "rifles", name: "CS/LS7", price: 1900, damage: 24, hsMult: 2.5, fireRate: 0.068, mag: 30, reserve: 150, reload: 2.1, spread: 0.022, recoil: 0.009, adsFov: 54, range: 50, proto: "mp5" },
  badger: { id: "badger", glb: true, cat: "rifles", name: "Honey Badger", price: 2900, damage: 34, hsMult: 2.8, fireRate: 0.085, mag: 30, reserve: 120, reload: 2.2, spread: 0.016, recoil: 0.014, adsFov: 50, range: 75, proto: "m4a1" },
  cs06: { id: "cs06", glb: true, cat: "rifles", name: "CS-06 Chang Feng", price: 2000, damage: 25, hsMult: 2.6, fireRate: 0.075, mag: 50, reserve: 150, reload: 2.4, spread: 0.02, recoil: 0.01, adsFov: 54, range: 55, proto: "mp5" },
  lr14: { id: "lr14", glb: true, cat: "rifles", name: "CS/LR-14", price: 3800, damage: 60, hsMult: 2.7, fireRate: 0.28, mag: 20, reserve: 80, reload: 2.6, spread: 0.004, recoil: 0.025, adsFov: 32, range: 130, proto: "awp" },
};
const LENGTH = { lp9: 0.3, lr42: 0.86, ls7: 0.64, badger: 0.72, cs06: 0.66, lr14: 0.95, deagle: 0.27, usp: 0.32, glock: 0.22, ak47: 0.76, m4a1: 0.76, awp: 0.98, scout: 0.9, m3: 0.8 };
// أسلحة الحزمة (3Dshim · CC BY 4.0): اسم المجسم -> سلاح اللعبة
const PACK = { desert_eagle_0: "deagle", "usp-s_1": "usp", "glock-18_2": "glock", awp001_5: "awp", m4a4_6: "m4a1", "ak-47_7": "ak47", ssg_08_8: "scout", nov: "m3" };
export const PACK_IDS = Object.values(PACK);
export function normalize(g, len) {
  g.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(g), z = b.getSize(V());
  const ax = [0, 1, 2].sort((p, q) => z.getComponent(q) - z.getComponent(p));
  const Z = V().setComponent(ax[0], 1), Y = V().setComponent(ax[1], 1), X = V().crossVectors(Y, Z);
  g.position.sub(b.getCenter(V()));
  const inner = new THREE.Group(), outer = new THREE.Group();
  inner.add(g); inner.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z).invert());
  outer.add(inner); outer.scale.setScalar(len / z.getComponent(ax[0]));
  return outer;
}
export async function loadGuns(loader) {
  try {
    const pack = (await loader.loadAsync("./assets/models/guns/pack.glb")).scene;
    pack.updateMatrixWorld(true);
    for (const [node, id] of Object.entries(PACK)) {
      const o = pack.getObjectByName(node);
      if (!o) continue;
      const q = o.clone(true);
      o.matrixWorld.decompose(q.position, q.quaternion, q.scale);
      guns[id] = normalize(q, LENGTH[id]);
    }
  } catch (err) { console.warn("gun pack failed", err); }
  for (const id of Object.keys(GLB_WEAPONS)) {
    try { const o = normalize((await loader.loadAsync(`./assets/models/guns/${id}.glb`)).scene, LENGTH[id]);
      if (id === "ls7") o.children[0].applyQuaternion(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));
      guns[id] = o; }
    catch (err) { console.warn("gun failed", id, err); }
  }
}
export function glbHeld(id) {
  const g = new THREE.Group();
  if (guns[id]) { const c = cloneSkinned(guns[id]); c.traverse((o) => { o.frustumCulled = false; }); g.add(c); }
  return g;
}
export function glbViewmodel(id) {
  const root = new THREE.Group(), gun = glbHeld(id);
  const short = LENGTH[id] < 0.4;
  gun.rotation.y = Math.PI; gun.position.set(0.15, -0.17, short ? -0.45 : -0.55);
  root.add(gun);
  const hand = (x, y, z, rx, ry) => {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.22, 4, 10), new THREE.MeshStandardMaterial({ color: 0x2c3026, roughness: 0.9 }));
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0); root.add(m);
  };
  hand(0.2, -0.28, -0.35, 1.15, 0.25);
  if (!short) hand(0.06, -0.27, -0.55, 1.2, -0.6);
  return root;
}
