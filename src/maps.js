import { createHorizonRing, createContactShadow } from "./realism.js";
import * as THREE from "three";

// 10 distinct visual themes for the 10 WFC-generated arenas
export const STAGE_THEMES = [
  { id: 1,  name: "ميدان الرمال",       sky: 0x6ba7dc, fog: 0xd8c9a8, wall: 0xffffff, floor: 0xffffff, trim: 0xbfa57d, count: 3, hp: 90,  speed: 2.6, acc: 0.25 },
  { id: 2,  name: "أزقة الطين",     sky: 0x7aa4d6, fog: 0xd4b698, wall: 0xd9a07c, floor: 0xcab296, trim: 0x8f5b3c, count: 3, hp: 100, speed: 2.8, acc: 0.28 },
  { id: 3,  name: "المعبد القديم",       sky: 0x64888a, fog: 0x99b3a8, wall: 0x8da088, floor: 0x7e8d76, trim: 0x566450, count: 4, hp: 105, speed: 2.9, acc: 0.30 },
  { id: 4,  name: "قاعدة الثلج",      sky: 0xaad0ee, fog: 0xddeaf5, wall: 0xdce6f0, floor: 0xeaf2f8, trim: 0x7c97b2, count: 4, hp: 115, speed: 3.1, acc: 0.34 },
  { id: 5,  name: "سوق الواحة",     sky: 0x6ca1e0, fog: 0xe0c49a, wall: 0xe8c492, floor: 0xdcc098, trim: 0xa87d50, count: 5, hp: 120, speed: 3.2, acc: 0.36 },
  { id: 6,  name: "الميناء الليلي",   sky: 0x1b2d4f, fog: 0x24344e, wall: 0x6b7c93, floor: 0x4b5563, trim: 0x334155, count: 5, hp: 130, speed: 3.4, acc: 0.40 },
  { id: 7,  name: "القلعة الحجرية",   sky: 0x8aa2b8, fog: 0xb0bcc4, wall: 0x8c8f94, floor: 0x787b80, trim: 0x4c4f54, count: 6, hp: 135, speed: 3.5, acc: 0.42 },
  { id: 8,  name: "المختبر العسكري",  sky: 0x5f7386, fog: 0x9ca9b5, wall: 0xb4bec7, floor: 0x88929b, trim: 0x42515f, count: 6, hp: 145, speed: 3.7, acc: 0.46 },
  { id: 9,  name: "واحة الغروب",      sky: 0xe08d58, fog: 0xe2b180, wall: 0xd9a774, floor: 0xd4ad7f, trim: 0x8c5a34, count: 7, hp: 155, speed: 3.8, acc: 0.50 },
  { id: 10, name: "المعركة الأخيرة",  sky: 0x4a2028, fog: 0x6b3236, wall: 0x9e6f66, floor: 0x6b5652, trim: 0x402724, count: 8, hp: 165, speed: 4.0, acc: 0.54 },
  { id: 11, name: "مطار الصحراء", sky: 0x6ba7dc, fog: 0xd8c9a8, wall: 0xe0cfae, floor: 0xd8c6a0, trim: 0x8a7a5c, count: 8, hp: 165, speed: 4.0, acc: 0.54 },
  { id: 12, name: "المدينة المهجورة", sky: 0x8a9bab, fog: 0xb4bcc2, wall: 0xa8a29e, floor: 0x8d8a86, trim: 0x57534e, count: 8, hp: 170, speed: 4.0, acc: 0.55 },
  { id: 13, name: "الغابة", sky: 0x74b3d8, fog: 0xa9c4a0, wall: 0x9bb07a, floor: 0x7d9460, trim: 0x4f6138, count: 9, hp: 170, speed: 4.1, acc: 0.56 },
  { id: 14, name: "ميناء الثلج", sky: 0xaad0ee, fog: 0xddeaf5, wall: 0xc9d8e8, floor: 0xeef4fa, trim: 0x5b7896, count: 9, hp: 175, speed: 4.1, acc: 0.57 },
  { id: 15, name: "مدينة الليل", sky: 0x1b2d4f, fog: 0x24344e, wall: 0x7f8db0, floor: 0x555d70, trim: 0x2f3850, count: 10, hp: 180, speed: 4.2, acc: 0.58 },
];

// Deterministic PRNG per stage
function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Tile types for Wave Function Collapse (WFC) constraint propagation
const T_OPEN = 0;   // open courtyard
const T_HOUSE = 1;  // enterable hollow house with doorway
const T_CRATE = 2;  // cover crates stack
const T_WALL = 3;   // tactical divider wall / arch
const T_BARREL = 4; // barrel cluster

// Adjacency weights: WFC prevents solid walls/houses from packing too densely so corridors always stay open!
const COMPAT = {
  [T_OPEN]:   [T_OPEN, T_HOUSE, T_CRATE, T_WALL, T_BARREL],
  [T_HOUSE]:  [T_OPEN, T_CRATE, T_BARREL],
  [T_CRATE]:  [T_OPEN, T_HOUSE, T_WALL, T_BARREL],
  [T_WALL]:   [T_OPEN, T_CRATE, T_BARREL],
  [T_BARREL]: [T_OPEN, T_HOUSE, T_CRATE, T_WALL],
};

function runWFC(cols, rows, seed) {
  const rng = mulberry32(seed * 9973 + 1337);
  const grid = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => [T_OPEN, T_HOUSE, T_CRATE, T_WALL, T_BARREL])
  );

  // Force spawn zones open for clean sightlines
  const forceOpen = [
    [0, Math.floor(cols / 2)],
    [rows - 1, Math.floor(cols / 2)],
    [1, Math.floor(cols / 2)],
    [rows - 2, Math.floor(cols / 2)],
  ];
  for (const [r, c] of forceOpen) grid[r][c] = [T_OPEN];

  function propagate(startR, startC) {
    const queue = [[startR, startC]];
    while (queue.length > 0) {
      const [r, c] = queue.shift();
      const allowedFromHere = new Set();
      for (const t of grid[r][c]) for (const n of COMPAT[t]) allowedFromHere.add(n);
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        const filtered = grid[nr][nc].filter((t) => allowedFromHere.has(t));
        if (filtered.length > 0 && filtered.length < grid[nr][nc].length) {
          grid[nr][nc] = filtered;
          queue.push([nr, nc]);
        }
      }
    }
  }

  // Collapse lowest-entropy cell repeatedly
  for (let step = 0; step < cols * rows; step++) {
    let best = null, minE = 99;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const len = grid[r][c].length;
        if (len > 1 && len < minE) { minE = len; best = [r, c]; }
      }
    }
    if (!best) break;
    const [r, c] = best;
    const opts = grid[r][c];
    // Weighted pick so maps feel spacious & tactical
    const weights = { [T_OPEN]: 3.2, [T_HOUSE]: 2.0, [T_CRATE]: 1.8, [T_WALL]: 1.2, [T_BARREL]: 1.0 };
    const total = opts.reduce((s, t) => s + (weights[t] || 1), 0);
    let pick = rng() * total;
    let chosen = opts[0];
    for (const t of opts) { pick -= weights[t] || 1; if (pick <= 0) { chosen = t; break; } }
    grid[r][c] = [chosen];
    propagate(r, c);
  }
  return grid.map((row) => row.map((cell) => cell[0]));
}

export function buildStageMap(stageNum, textures, matsOut) {
  const theme = STAGE_THEMES[Math.min(Math.max(stageNum - 1, 0), STAGE_THEMES.length - 1)];
  const group = new THREE.Group();
  const colliders = [];
  const meshes = [];
  const spawns = [];

  // Proper UV tiling so the 70x70 ground NEVER stretches!
  const groundTex = textures.ground.clone(); groundTex.needsUpdate = true; groundTex.repeat.set(14, 14);
  const floorInTex = textures.ground.clone(); floorInTex.needsUpdate = true; floorInTex.repeat.set(3, 3);
  const wallTex = textures.wall.clone(); wallTex.needsUpdate = true; wallTex.repeat.set(2, 1.5);

  const matGround = new THREE.MeshStandardMaterial({
    map: groundTex, normalMap: textures.groundNormal || null, bumpMap: textures.groundNormal ? null : groundTex,
    bumpScale: 0.10, roughnessMap: textures.groundRough || null, color: theme.floor, roughness: 0.96
  });
  const matFloorIn = new THREE.MeshStandardMaterial({ map: floorInTex, color: 0xb2a28c, roughness: 0.92 });
  const matWall = new THREE.MeshStandardMaterial({
    map: wallTex, normalMap: textures.wallNormal || null, bumpMap: textures.wallNormal ? null : wallTex,
    bumpScale: 0.16, roughnessMap: textures.wallRough || null, color: theme.wall, roughness: 0.92
  });
  const matTrim = new THREE.MeshStandardMaterial({ map: wallTex, color: theme.trim, roughness: 0.88 });
  const matCrate = new THREE.MeshStandardMaterial({ map: textures.crate, bumpMap: textures.crate, bumpScale: 0.10, roughness: 0.84 });
  const matCrateMil = new THREE.MeshStandardMaterial({ map: textures.crateMil, bumpMap: textures.crateMil, bumpScale: 0.10, roughness: 0.82 });
  const matDoor = new THREE.MeshStandardMaterial({ map: textures.door, roughness: 0.78 });
  const matBarrel = new THREE.MeshStandardMaterial({ color: 0x3b444d, metalness: 0.84, roughness: 0.34 });

  function addBox(name, x, y, z, sx, sy, sz, mat, solid = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.name = name;
    m.position.set(x, y, z);
    group.add(m);
    meshes.push(m);
    if (solid) colliders.push(new THREE.Box3().setFromObject(m));
    return m;
  }

  const size = stageNum > 10 ? 94 : 70;
  // Ground
  addBox("floor_main", 0, -0.5, 0, size, 1, size, matGround, false);
  // Bombsite A/B markings
  addBox("marker_a", -20, 0.03, -20, 10, 0.06, 10, new THREE.MeshStandardMaterial({ color: 0xb8382e, roughness: 0.8 }), false);
  addBox("marker_b", 20, 0.03, -20, 10, 0.06, 10, new THREE.MeshStandardMaterial({ color: 0x2d66a8, roughness: 0.8 }), false);

  // Outer perimeter walls
  const wh = 7.2, half = size / 2;
  addBox("wall_outer_n", 0, wh / 2, -half, size, wh, 2, matWall, true);
  addBox("wall_outer_s", 0, wh / 2, half, size, wh, 2, matWall, true);
  addBox("wall_outer_w", -half, wh / 2, 0, 2, wh, size, matWall, true);
  addBox("wall_outer_e", half, wh / 2, 0, 2, wh, size, matWall, true);
  addBox("trim_n", 0, wh + 0.3, -half, size + 0.4, 0.6, 2.4, matTrim, false);
  addBox("trim_s", 0, wh + 0.3, half, size + 0.4, 0.6, 2.4, matTrim, false);
  addBox("trim_w", -half, wh + 0.3, 0, 2.4, 0.6, size + 0.4, matTrim, false);
  addBox("trim_e", half, wh + 0.3, 0, 2.4, 0.6, size + 0.4, matTrim, false);

  // Generate 5x5 WFC layout inside the 64x64 courtyard!
  const cols = stageNum > 10 ? 7 : 5, rows = cols, cell = 12.0;
  const grid = runWFC(cols, rows, stageNum);
  const startX = -((cols - 1) * cell) / 2;
  const startZ = -((rows - 1) * cell) / 2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = startX + c * cell;
      const cz = startZ + r * cell;
      if (r === (rows - 1) / 2 && c === r) continue; // مساحة للمعلم
      const t = grid[r][c];

      if (t === T_HOUSE) {
        // Real hollow enterable house with wide 3.8m doorways on North & South!
        const w = 9.4, d = 9.4, h = 4.6, wt = 0.6, dw = 3.8, dh = 3.2;
        const seg = (w - dw) / 2;
        addBox(`floor_h_${r}_${c}`, cx, 0.04, cz, w - 0.2, 0.08, d - 0.2, matFloorIn, false);
        addBox(`roof_h_${r}_${c}`, cx, h + 0.3, cz, w + 0.6, 0.6, d + 0.6, matTrim, true);
        // West & East solid walls (with open doorway on East!)
        addBox(`wall_hw_${r}_${c}`, cx - w / 2, h / 2, cz, wt, h, d, matWall, true);
        addBox(`wall_he_l_${r}_${c}`, cx + w / 2, h / 2, cz - (dw / 2 + seg / 2), wt, h, seg, matWall, true);
        addBox(`wall_he_r_${r}_${c}`, cx + w / 2, h / 2, cz + (dw / 2 + seg / 2), wt, h, seg, matWall, true);
        addBox(`wall_he_top_${r}_${c}`, cx + w / 2, dh + (h - dh) / 2, cz, wt, h - dh, dw, matTrim, true);
        // North & South doorway walls
        for (const sgn of [-1, 1]) {
          const wz = cz + sgn * (d / 2);
          addBox(`wall_hn_l_${r}_${c}_${sgn}`, cx - (dw / 2 + seg / 2), h / 2, wz, seg, h, wt, matWall, true);
          addBox(`wall_hn_r_${r}_${c}_${sgn}`, cx + (dw / 2 + seg / 2), h / 2, wz, seg, h, wt, matWall, true);
          addBox(`wall_hn_top_${r}_${c}_${sgn}`, cx, dh + (h - dh) / 2, wz, dw, h - dh, wt, matTrim, true);
        }
        // Crate inside the house
        addBox(`crate_in_${r}_${c}`, cx - 2.6, 0.9, cz, 1.8, 1.8, 1.8, matCrate, true);
        if (r >= 2) spawns.push(new THREE.Vector3(cx, 0, cz));
      } else if (t === T_CRATE) {
        addBox(`crate_1_${r}_${c}`, cx - 1.1, 0.95, cz, 2.0, 1.9, 2.0, matCrate, true);
        addBox(`crate_2_${r}_${c}`, cx + 1.1, 0.95, cz + 0.4, 1.9, 1.9, 1.9, matCrateMil, true);
        if ((r + c) % 2 === 0) addBox(`crate_3_${r}_${c}`, cx - 1.1, 2.65, cz, 1.7, 1.5, 1.7, matCrate, true);
      } else if (t === T_WALL) {
        // Modern tactical arch & columns!
        const colGeo = new THREE.CylinderGeometry(0.55, 0.62, 5.2, 12);
        const c1 = new THREE.Mesh(colGeo, matTrim); c1.position.set(cx - 2.6, 2.6, cz); c1.name = `col_l_${r}_${c}`;
        const c2 = new THREE.Mesh(colGeo, matTrim); c2.position.set(cx + 2.6, 2.6, cz); c2.name = `col_r_${r}_${c}`;
        group.add(c1, c2); meshes.push(c1, c2);
        colliders.push(new THREE.Box3().setFromObject(c1), new THREE.Box3().setFromObject(c2));
        addBox(`wall_arch_top_${r}_${c}`, cx, 5.4, cz, 6.6, 0.9, 1.3, matWall, true);
      } else if (t === T_BARREL) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.6, 10), matBarrel);
        b.position.set(cx, 0.8, cz);
        b.name = `barrel_${r}_${c}`;
        group.add(b);
        const sh = createContactShadow(0.85); sh.position.set(cx, 0.02, cz); group.add(sh);
        meshes.push(b);
        colliders.push(new THREE.Box3().setFromObject(b));
      } else if (r >= 2) {
        spawns.push(new THREE.Vector3(cx, 0, cz));
      }
    }
  }

  // Fallback enemy spawn points
  if (spawns.length < 4) {
    spawns.push(new THREE.Vector3(-18, 0, 20), new THREE.Vector3(0, 0, 22), new THREE.Vector3(18, 0, 20), new THREE.Vector3(0, 0, 12));
  }

  // Distant skyline silhouette ring around the arena (never floating in empty space!)
  const horizonColor = new THREE.Color(theme.fog).multiplyScalar(0.84).getHex();
  const ring = createHorizonRing(horizonColor);
  ring.scale.set(size / 70, 1, size / 70);
  ring.name = "ring";
  group.add(ring);
  return { group, colliders, meshes, spawns, theme, half: size / 2 };
}
