import * as THREE from "three";

function makeCanvas(size = 256) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  return [c, c.getContext("2d")];
}

function toTex(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

export function createSandstoneTexture() {
  const [c, ctx] = makeCanvas(256);
  ctx.fillStyle = "#c9b086";
  ctx.fillRect(0, 0, 256, 256);

  // Grit speckle
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const a = 0.05 + Math.random() * 0.09;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,245,220,${a})` : `rgba(110,82,45,${a})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // CS 1.6 sandstone stone blocks
  ctx.strokeStyle = "rgba(95, 70, 42, 0.45)";
  ctx.lineWidth = 3;
  const rows = 4;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();

    const cols = 2;
    const cw = 256 / cols;
    const offset = r % 2 === 0 ? 0 : cw / 2;
    for (let k = 0; k <= cols; k++) {
      const x = (k * cw + offset) % 256;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rh);
      ctx.stroke();
    }
  }
  return toTex(c, 1, 1);
}

export function createGroundTexture() {
  const [c, ctx] = makeCanvas(256);
  ctx.fillStyle = "#d4be96";
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = Math.random() > 0.45 ? "rgba(155,126,82,0.16)" : "rgba(255,248,225,0.15)";
    ctx.fillRect(x, y, 2 + Math.random() * 2, 2);
  }

  // Subtle tile grid
  ctx.strokeStyle = "rgba(130, 102, 66, 0.22)";
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 128, 128);
  ctx.strokeRect(128, 0, 128, 128);
  ctx.strokeRect(0, 128, 128, 128);
  ctx.strokeRect(128, 128, 128, 128);
  return toTex(c, 1, 1);
}

export function createCrateTexture(isMilitary = false) {
  const [c, ctx] = makeCanvas(256);
  ctx.fillStyle = isMilitary ? "#556443" : "#9c6d3e";
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal planks
  ctx.strokeStyle = "rgba(0,0,0,0.28)";
  ctx.lineWidth = 2;
  for (let y = 32; y < 256; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
  }

  // Outer frame + CS diagonal brace
  ctx.strokeStyle = isMilitary ? "#39442d" : "#6c4723";
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, 234, 234);

  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(20, 20); ctx.lineTo(236, 236);
  ctx.stroke();

  if (isMilitary) {
    ctx.fillStyle = "rgba(255, 220, 120, 0.45)";
    ctx.font = "bold 28px monospace";
    ctx.fillText("AMMO", 86, 140);
  }
  return toTex(c, 1, 1);
}

export function createDoorTexture() {
  const [c, ctx] = makeCanvas(256);
  ctx.fillStyle = "#5c3d24";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "#2b1a0e";
  ctx.lineWidth = 6;
  for (let x = 32; x < 256; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
  }
  // Iron hinges
  ctx.fillStyle = "#33383e";
  ctx.fillRect(0, 48, 256, 18);
  ctx.fillRect(0, 190, 256, 18);
  return toTex(c, 1, 1);
}

export function createSkyDome() {
  const [c, ctx] = makeCanvas(512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, "#1d5fa7");
  grad.addColorStop(0.38, "#5aa2e0");
  grad.addColorStop(0.55, "#b7d8f0");
  grad.addColorStop(0.70, "#e6d2a8");
  grad.addColorStop(1.0, "#c9b086");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft desert clouds
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    ctx.ellipse(Math.random() * 512, 130 + Math.random() * 110, 38 + Math.random() * 50, 10 + Math.random() * 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(120, 20, 14),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
  );
}

function paintCamoCanvas(palette, seed = 1) {
  const [c, ctx] = makeCanvas(256);
  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, 256, 256);
  let s = seed * 9301 + 49297;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };

  // Classic organic CS 1.6 camouflage blotches
  for (let i = 0; i < 62; i++) {
    ctx.fillStyle = palette[1 + (i % (palette.length - 1))];
    const x = rnd() * 256, y = rnd() * 256;
    const rx = 14 + rnd() * 34, ry = 10 + rnd() * 24;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // Subtle tactical fabric weave + shadow creases
  ctx.fillStyle = "rgba(0,0,0,0.09)";
  for (let y = 0; y < 256; y += 6) ctx.fillRect(0, y, 256, 1);
  for (let x = 0; x < 256; x += 8) ctx.fillRect(x, 0, 1, 256);
  return toTex(c, 2, 2);
}

function paintVestCanvas(baseColor, strapColor) {
  const [c, ctx] = makeCanvas(256);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);
  // MOLLE webbing horizontal straps
  ctx.fillStyle = strapColor;
  for (let y = 24; y < 240; y += 28) ctx.fillRect(0, y, 256, 10);
  // Vertical stitch seams & pouches
  ctx.strokeStyle = "rgba(0,0,0,0.45)";
  ctx.lineWidth = 3;
  for (let x = 16; x < 256; x += 48) {
    ctx.strokeRect(x, 30, 38, 196);
  }
  // Subtle worn edge shading
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "rgba(255,255,255,0.08)");
  g.addColorStop(0.5, "rgba(0,0,0,0.0)");
  g.addColorStop(1, "rgba(0,0,0,0.28)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return toTex(c, 1, 1);
}

let _opTexCache = null;
export function getOperatorSkinPack(idx) {
  if (!_opTexCache) {
    _opTexCache = [
      // 0: Guerilla Warfare (olive woodland camo + dark rig + red bandana)
      { camo: paintCamoCanvas(["#4a4b2c", "#2d321c", "#6c5f3a", "#1e2016"], 1), vest: paintVestCanvas("#222019", "#363125"), shirtTint: 0xffffff, pantsTint: 0xf4ead2, headg: 0x991b1b, visor: 0x111827, skin: 0xb98b68 },
      // 1: Elite Krew (classic dark olive jacket + khaki desert pants)
      { camo: paintCamoCanvas(["#3b4628", "#232a17", "#535d36", "#1a1f12"], 2), vest: paintVestCanvas("#1d1f1b", "#31352d"), shirtTint: 0xdbe6c5, pantsTint: 0xbda67c, headg: 0x2f3a24, visor: 0x0f172a, skin: 0xc2916c },
      // 2: Arctic Avenger (crisp urban winter camo + charcoal vest)
      { camo: paintCamoCanvas(["#cbd5e1", "#94a3b8", "#64748b", "#334155"], 3), vest: paintVestCanvas("#1e293b", "#334155"), shirtTint: 0xe2e8f0, pantsTint: 0xcbd5e1, headg: 0x1e293b, visor: 0x0284c7, skin: 0xd4a988 },
      // 3: Phoenix Connexion (dark charcoal urban + crimson mask accent)
      { camo: paintCamoCanvas(["#27272a", "#18181b", "#3f3f46", "#111827"], 4), vest: paintVestCanvas("#18181b", "#3f1d1d"), shirtTint: 0xd4d4d8, pantsTint: 0x94a3b8, headg: 0x7f1d1d, visor: 0xdc2626, skin: 0xc79572 },
      // 4: Tactical Female CT (deep SWAT navy ripstop + blue visor)
      { camo: paintCamoCanvas(["#1e293b", "#0f172a", "#334155", "#172554"], 5), vest: paintVestCanvas("#0f172a", "#1e3a8a"), shirtTint: 0xcbd5e1, pantsTint: 0x94a3b8, headg: 0x172554, visor: 0x38bdf8, skin: 0xd4a688 },
      // 5: Desert Female Rebel (crimson/khaki rebel camo)
      { camo: paintCamoCanvas(["#5c2d24", "#3b1d17", "#7c5838", "#271713"], 6), vest: paintVestCanvas("#1c1917", "#44403c"), shirtTint: 0xf5d0c5, pantsTint: 0xcab08a, headg: 0x991b1b, visor: 0x1c1917, skin: 0xc89674 },
    ];
  }
  return _opTexCache[idx % _opTexCache.length];
}
