import * as THREE from "three";

export const WEAPON_CATS = [
  { id: "pistols",  label: "مسدسات" },
  { id: "rifles",   label: "رشاشات" },
  { id: "grenades", label: "قنابل" },
  { id: "melee",    label: "سيوف" },
];

export const WEAPONS = {
  // Pistols
  glock: {
    id: "glock", cat: "pistols", name: "Glock-18", price: 0,
    damage: 24, hsMult: 3.0, fireRate: 0.19, mag: 20, reserve: 100,
    reload: 1.4, spread: 0.014, recoil: 0.014, adsFov: 60, range: 70,
  },
  usp: {
    id: "usp", cat: "pistols", name: "USP-S", price: 500,
    damage: 30, hsMult: 3.2, fireRate: 0.21, mag: 12, reserve: 72,
    reload: 1.5, spread: 0.008, recoil: 0.012, adsFov: 56, range: 80,
  },
  deagle: {
    id: "deagle", cat: "pistols", name: "Desert Eagle", price: 650,
    damage: 58, hsMult: 3.5, fireRate: 0.34, mag: 7, reserve: 49,
    reload: 1.65, spread: 0.011, recoil: 0.036, adsFov: 56, range: 90,
  },

  // Rifles / SMGs
  mp5: {
    id: "mp5", cat: "rifles", name: "MP5", price: 1500,
    damage: 26, hsMult: 2.8, fireRate: 0.085, mag: 30, reserve: 120,
    reload: 1.5, spread: 0.018, recoil: 0.011, adsFov: 54, range: 65,
  },
  ak47: {
    id: "ak47", cat: "rifles", name: "AK-47", price: 2700,
    damage: 38, hsMult: 3.3, fireRate: 0.115, mag: 30, reserve: 120,
    reload: 1.6, spread: 0.012, recoil: 0.022, adsFov: 50, range: 110,
  },
  m4a1: {
    id: "m4a1", cat: "rifles", name: "M4A1", price: 3100,
    damage: 34, hsMult: 3.1, fireRate: 0.095, mag: 30, reserve: 120,
    reload: 1.55, spread: 0.008, recoil: 0.016, adsFov: 48, range: 115,
  },
  awp: {
    id: "awp", cat: "rifles", name: "AWP Sniper", price: 4750,
    damage: 135, hsMult: 2.5, fireRate: 1.15, mag: 10, reserve: 30,
    reload: 2.1, spread: 0.001, recoil: 0.055, adsFov: 24, range: 160,
  },
  honey_badger: {
    id: "honey_badger", cat: "rifles", name: "Honey Badger", price: 2900,
    damage: 32, hsMult: 3.0, fireRate: 0.088, mag: 30, reserve: 120,
    reload: 1.5, spread: 0.010, recoil: 0.014, adsFov: 50, range: 95,
  },
  chang_feng: {
    id: "chang_feng", cat: "rifles", name: "Chang Feng", price: 2100,
    damage: 25, hsMult: 2.7, fireRate: 0.072, mag: 50, reserve: 150,
    reload: 1.7, spread: 0.016, recoil: 0.010, adsFov: 54, range: 75,
  },
  cslr14: {
    id: "cslr14", cat: "rifles", name: "CS/LR-14", price: 3200,
    damage: 42, hsMult: 3.2, fireRate: 0.125, mag: 25, reserve: 100,
    reload: 1.65, spread: 0.007, recoil: 0.019, adsFov: 46, range: 125,
  },
  qcq171: {
    id: "qcq171", cat: "rifles", name: "QCQ-171", price: 2400,
    damage: 28, hsMult: 2.9, fireRate: 0.080, mag: 35, reserve: 140,
    reload: 1.55, spread: 0.013, recoil: 0.012, adsFov: 52, range: 85,
  },
  fiveseven: {
    id: "fiveseven", cat: "pistols", name: "Five-SeveN Anime", price: 600,
    damage: 32, hsMult: 3.3, fireRate: 0.17, mag: 20, reserve: 100,
    reload: 1.35, spread: 0.009, recoil: 0.013, adsFov: 58, range: 80,
  },
  sovereign: {
    id: "sovereign", cat: "rifles", name: "Sovereign II", price: 3600,
    damage: 46, hsMult: 3.4, fireRate: 0.135, mag: 25, reserve: 100,
    reload: 1.75, spread: 0.006, recoil: 0.021, adsFov: 46, range: 130,
  },
  cslp9: {
    id: "cslp9", cat: "pistols", name: "CS/LP-9", price: 750,
    damage: 34, hsMult: 3.3, fireRate: 0.16, mag: 16, reserve: 80,
    reload: 1.35, spread: 0.008, recoil: 0.012, adsFov: 58, range: 82,
  },
  csls7: {
    id: "csls7", cat: "rifles", name: "CS/LS-7", price: 1850,
    damage: 24, hsMult: 2.8, fireRate: 0.070, mag: 35, reserve: 140,
    reload: 1.45, spread: 0.015, recoil: 0.010, adsFov: 54, range: 72,
  },

  // Melee / Swords
  knife: {
    id: "knife", cat: "melee", name: "سكين قتال", price: 0,
    damage: 55, hsMult: 1.8, fireRate: 0.42, mag: 0, reserve: 0,
    reload: 0, spread: 0, recoil: 0, adsFov: 70, range: 3.4, isMelee: true,
  },
  katana: {
    id: "katana", cat: "melee", name: "سيف كاتانا", price: 800,
    damage: 110, hsMult: 1.8, fireRate: 0.50, mag: 0, reserve: 0,
    reload: 0, spread: 0, recoil: 0, adsFov: 70, range: 4.4, isMelee: true,
  },
};

export const GRENADE_SHOP = [
  { id: "he", name: "قنبلة HE", price: 300 },
  { id: "flash", name: "قنبلة ضوئية", price: 200 },
];

// ===== Detailed CS 1.6 AK-47 (metal + wood + curved banana magazine) =====
// Forward barrel points along -Z (for first-person viewmodel)
export function buildDetailedAK47(scale = 1.0) {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x22262c, metalness: 0.88, roughness: 0.30 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x15181c, metalness: 0.82, roughness: 0.38 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x3b424c, metalness: 0.90, roughness: 0.24 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x8f4b20, metalness: 0.05, roughness: 0.58 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x693414, metalness: 0.05, roughness: 0.68 });
  const magMat = new THREE.MeshStandardMaterial({ color: 0x25282e, metalness: 0.68, roughness: 0.42 });

  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    g.add(m);
    return m;
  };

  // Receiver (metal body)
  add(new THREE.BoxGeometry(0.052, 0.068, 0.34), metal, 0, 0.0, 0.0);
  // Ribbed top dust cover
  add(new THREE.CylinderGeometry(0.026, 0.026, 0.28, 12, 1, false, 0, Math.PI), steel, 0, 0.032, 0.015, Math.PI / 2, 0, 0);
  // Bolt carrier handle (right side)
  add(new THREE.CylinderGeometry(0.008, 0.008, 0.045, 8), steel, 0.032, 0.016, -0.02, 0, 0, Math.PI / 2);

  // Rear iron sight block
  add(new THREE.BoxGeometry(0.036, 0.024, 0.055), darkMetal, 0, 0.046, -0.14);
  // Wooden lower handguard
  add(new THREE.BoxGeometry(0.048, 0.046, 0.20), wood, 0, -0.006, -0.27);
  // Wooden upper handguard (gas tube cover)
  add(new THREE.CylinderGeometry(0.018, 0.020, 0.16, 10), woodDark, 0, 0.034, -0.26, Math.PI / 2, 0, 0);
  // Metal barrel retainer bands
  add(new THREE.BoxGeometry(0.054, 0.054, 0.016), darkMetal, 0, 0.006, -0.18);
  add(new THREE.BoxGeometry(0.052, 0.060, 0.018), darkMetal, 0, 0.012, -0.365);

  // Gas tube (above barrel)
  add(new THREE.CylinderGeometry(0.011, 0.011, 0.12, 10), darkMetal, 0, 0.034, -0.40, Math.PI / 2, 0, 0);
  // Gas block
  add(new THREE.BoxGeometry(0.028, 0.042, 0.032), metal, 0, 0.020, -0.46);

  // Main barrel
  add(new THREE.CylinderGeometry(0.011, 0.013, 0.36, 10), darkMetal, 0, 0.008, -0.52, Math.PI / 2, 0, 0);
  // Cleaning rod under barrel
  add(new THREE.CylinderGeometry(0.004, 0.004, 0.28, 6), steel, 0, -0.010, -0.48, Math.PI / 2, 0, 0);
  // Front sight post + protective ears
  add(new THREE.BoxGeometry(0.024, 0.052, 0.022), darkMetal, 0, 0.034, -0.635);
  // Slant muzzle brake
  add(new THREE.CylinderGeometry(0.015, 0.013, 0.045, 10), steel, 0, 0.008, -0.70, Math.PI / 2, 0, 0);

  // Curved Banana Magazine (ExtrudeGeometry along true AK-47 arc)
  const magShape = new THREE.Shape();
  magShape.moveTo(0, 0);
  magShape.quadraticCurveTo(-0.025, -0.095, -0.095, -0.205);
  magShape.lineTo(-0.140, -0.180);
  magShape.quadraticCurveTo(-0.070, -0.085, -0.048, 0);
  magShape.closePath();
  const magGeo = new THREE.ExtrudeGeometry(magShape, { depth: 0.032, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 });
  magGeo.translate(0, 0, -0.016);
  const magMesh = new THREE.Mesh(magGeo, magMat);
  magMesh.rotation.y = Math.PI / 2;
  magMesh.position.set(0, -0.024, -0.125);
  g.add(magMesh);
  // Trigger guard
  add(new THREE.BoxGeometry(0.022, 0.028, 0.06), darkMetal, 0, -0.046, 0.045);

  // Wooden pistol grip (angled)
  add(new THREE.BoxGeometry(0.034, 0.115, 0.048), woodDark, 0, -0.082, 0.115, 0.34, 0, 0);
  // Wooden buttstock (classic AK slope)
  const stockShape = new THREE.Shape();
  stockShape.moveTo(0, 0.028);
  stockShape.lineTo(0.27, -0.002);
  stockShape.lineTo(0.27, -0.095);
  stockShape.lineTo(0, -0.032);
  stockShape.closePath();
  const stockGeo = new THREE.ExtrudeGeometry(stockShape, { depth: 0.036, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 });
  stockGeo.translate(0, 0, -0.018);
  const stockMesh = new THREE.Mesh(stockGeo, wood);
  stockMesh.rotation.y = -Math.PI / 2;
  stockMesh.position.set(0, -0.004, 0.165);
  g.add(stockMesh);
  // Buttplate metal cap
  add(new THREE.BoxGeometry(0.040, 0.098, 0.012), darkMetal, 0, -0.050, 0.438);

  if (scale !== 1.0) g.scale.setScalar(scale);
  return g;
}

// ===== Detailed M4A1 for CT team =====
export function buildDetailedM4(scale = 1.0) {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: 0x161a20, metalness: 0.72, roughness: 0.36 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x2d3540, metalness: 0.86, roughness: 0.28 });
  const add = (geo, mat, x, y, z, rx = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rx) m.rotation.x = rx;
    g.add(m);
    return m;
  };
  add(new THREE.BoxGeometry(0.050, 0.068, 0.30), body, 0, 0, 0);
  // Carry handle + top rail
  add(new THREE.BoxGeometry(0.030, 0.032, 0.16), metal, 0, 0.048, -0.01);
  // Handguard rail
  add(new THREE.CylinderGeometry(0.026, 0.026, 0.22, 10), body, 0, 0.006, -0.25, Math.PI / 2);
  // Barrel + Suppressor
  add(new THREE.CylinderGeometry(0.011, 0.012, 0.22, 10), metal, 0, 0.008, -0.44, Math.PI / 2);
  add(new THREE.CylinderGeometry(0.020, 0.020, 0.16, 12), body, 0, 0.008, -0.60, Math.PI / 2);
  // Front triangle sight
  add(new THREE.BoxGeometry(0.018, 0.050, 0.022), metal, 0, 0.034, -0.39);
  // Magazine (slight curve)
  add(new THREE.BoxGeometry(0.032, 0.155, 0.058), metal, 0, -0.095, -0.095, -0.18);
  // Grip
  add(new THREE.BoxGeometry(0.032, 0.105, 0.044), body, 0, -0.080, 0.095, 0.32);
  // Collapsible stock
  add(new THREE.CylinderGeometry(0.016, 0.016, 0.20, 8), metal, 0, 0.008, 0.24, Math.PI / 2);
  add(new THREE.BoxGeometry(0.036, 0.11, 0.08), body, 0, -0.018, 0.32);

  if (scale !== 1.0) g.scale.setScalar(scale);
  return g;
}

// ===== CS 1.6 Human Forearm (skin tone) + Black Tactical Glove =====
function addFirstPersonArm(parent, isTwoHand = true, gripOffset = new THREE.Vector3(0.0, -0.08, 0.10), supportOffset = new THREE.Vector3(-0.02, -0.04, -0.24)) {
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd6a37c, roughness: 0.72, metalness: 0.02 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.62, metalness: 0.08 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x3b4432, roughness: 0.90, metalness: 0.02 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0x101216, roughness: 0.78 });

  // Right arm (forearm coming from bottom-right to grip)
  const rArm = new THREE.Group();
  const rFore = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, 0.32, 12), skinMat);
  rFore.rotation.x = Math.PI * 0.44;
  rFore.rotation.z = 0.16;
  rFore.position.set(0.06, -0.07, 0.18);
  rArm.add(rFore);
  // Rolled tactical sleeve at back end
  const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.050, 0.11, 12), sleeveMat);
  rSleeve.rotation.x = Math.PI * 0.44;
  rSleeve.rotation.z = 0.16;
  rSleeve.position.set(0.095, -0.10, 0.32);
  rArm.add(rSleeve);
  // Wrist cuff + black glove hand wrapping pistol grip
  const rCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.036, 0.045, 10), cuffMat);
  rCuff.rotation.x = Math.PI * 0.44;
  rCuff.position.set(0.02, -0.02, 0.04);
  rArm.add(rCuff);
  const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.062, 0.066), gloveMat);
  rHand.position.set(0.01, -0.01, 0.01);
  rArm.add(rHand);
  // Fingers wrapped around grip
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.013, 0.015), gloveMat);
    f.position.set(-0.008, -0.025 + i * 0.014, -0.012);
    rArm.add(f);
  }
  rArm.position.copy(gripOffset);
  parent.add(rArm);

  // Left arm (supporting handguard for rifles/SMGs)
  if (isTwoHand) {
    const lArm = new THREE.Group();
    const lFore = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.042, 0.34, 12), skinMat);
    lFore.rotation.x = Math.PI * 0.48;
    lFore.rotation.z = -0.58;
    lFore.position.set(-0.14, -0.09, 0.12);
    lArm.add(lFore);
    const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.11, 12), sleeveMat);
    lSleeve.rotation.x = Math.PI * 0.48;
    lSleeve.rotation.z = -0.58;
    lSleeve.position.set(-0.24, -0.15, 0.21);
    lArm.add(lSleeve);
    // Black glove cradling handguard
    const lPalm = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.032, 0.082), gloveMat);
    lPalm.position.set(0, -0.012, 0);
    lArm.add(lPalm);
    const lThumb = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.042, 0.022), gloveMat);
    lThumb.position.set(-0.032, 0.014, -0.01);
    lArm.add(lThumb);
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.036, 0.015), gloveMat);
      f.position.set(0.032, 0.008, -0.026 + i * 0.018);
      lArm.add(f);
    }
    lArm.position.copy(supportOffset);
    parent.add(lArm);
  }
}

export function buildWeaponViewmodel(weaponId, akTemplate) {
  const grp = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x262b30, metalness: 0.85, roughness: 0.35 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.18 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xf5b942, metalness: 0.92, roughness: 0.20 });
  const crimson = new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.65, roughness: 0.28 });
  const cyan = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.72, roughness: 0.24 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x111317, metalness: 0.5, roughness: 0.5 });
  const olive = new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.6, roughness: 0.42 });

  const box = (w, h, d, m, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    grp.add(mesh);
    return mesh;
  };

  if (weaponId === "ak47") {
    const ak = buildDetailedAK47(0.95);
    ak.position.set(0.22, -0.17, -0.34);
    ak.rotation.set(0.03, 0.06, -0.02);
    addFirstPersonArm(ak, true, new THREE.Vector3(0.0, -0.075, 0.12), new THREE.Vector3(0.0, -0.025, -0.26));
    grp.add(ak);
    return grp;
  }

  if (weaponId === "m4a1") {
    const m4 = buildDetailedM4(0.95);
    m4.position.set(0.22, -0.17, -0.34);
    m4.rotation.set(0.02, 0.05, -0.01);
    addFirstPersonArm(m4, true, new THREE.Vector3(0.0, -0.075, 0.10), new THREE.Vector3(0.0, -0.025, -0.25));
    grp.add(m4);
    return grp;
  }

  if (weaponId === "awp") {
    const body = new THREE.MeshStandardMaterial({ color: 0x445838, roughness: 0.7 });
    const g = new THREE.Group();
    const b = (w, h, d, m, x, y, z) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); mesh.position.set(x, y, z); g.add(mesh); };
    b(0.065, 0.095, 0.62, body, 0, 0, 0);
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.58, 10), metal);
    brl.rotation.x = Math.PI / 2; brl.position.set(0, 0.022, -0.56); g.add(brl);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.30, 12), dark);
    scope.rotation.x = Math.PI / 2; scope.position.set(0, 0.075, -0.06); g.add(scope);
    b(0.036, 0.048, 0.07, silver, 0.038, 0.02, 0.08);
    g.position.set(0.23, -0.18, -0.34);
    addFirstPersonArm(g, true, new THREE.Vector3(0, -0.075, 0.14), new THREE.Vector3(0, -0.03, -0.22));
    grp.add(g);
  } else if (weaponId === "mp5") {
    const g = new THREE.Group();
    const b = (w, h, d, m, x, y, z) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); mesh.position.set(x, y, z); g.add(mesh); };
    b(0.056, 0.084, 0.34, dark, 0, 0, 0);
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 10), metal);
    brl.rotation.x = Math.PI / 2; brl.position.set(0, 0.016, -0.26); g.add(brl);
    b(0.032, 0.16, 0.048, metal, 0, -0.11, -0.09);
    g.position.set(0.22, -0.18, -0.34);
    addFirstPersonArm(g, true, new THREE.Vector3(0, -0.07, 0.10), new THREE.Vector3(0, -0.025, -0.16));
    grp.add(g);
  } else if (weaponId === "deagle") {
    const g = new THREE.Group();
    const b = (w, h, d, m, x, y, z, rx = 0) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); mesh.position.set(x, y, z); if (rx) mesh.rotation.x = rx; g.add(mesh); };
    // Heavy chrome/gold desert eagle slide + barrel + sights + trigger guard
    b(0.048, 0.048, 0.25, gold, 0, 0.028, -0.09);
    b(0.040, 0.024, 0.23, dark, 0, -0.004, -0.08);
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.05, 10), dark);
    brl.rotation.x = Math.PI / 2; brl.position.set(0, 0.028, -0.22); g.add(brl);
    b(0.012, 0.010, 0.014, dark, 0, 0.056, -0.20); // front sight
    b(0.034, 0.010, 0.016, dark, 0, 0.056, 0.01);  // rear sight
    b(0.018, 0.024, 0.048, dark, 0, -0.026, -0.02); // trigger guard
    b(0.038, 0.118, 0.054, dark, 0, -0.062, 0.03, 0.22); // angled grip
    g.position.set(0.16, -0.15, -0.34);
    addFirstPersonArm(g, false, new THREE.Vector3(0, -0.055, 0.05));
    grp.add(g);
  } else if (weaponId === "usp") {
    const g = new THREE.Group();
    const b = (w, h, d, m, x, y, z, rx = 0) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); mesh.position.set(x, y, z); if (rx) mesh.rotation.x = rx; g.add(mesh); };
    // Tactical USP-S with silver ejection port, night sights, and cylindrical suppressor
    b(0.040, 0.038, 0.21, metal, 0, 0.026, -0.07);
    b(0.042, 0.016, 0.048, silver, 0.002, 0.030, -0.03); // ejection port
    b(0.034, 0.022, 0.19, olive, 0, -0.004, -0.06); // lower polymer frame
    const sil = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.19, 12), dark);
    sil.rotation.x = Math.PI / 2; sil.position.set(0, 0.026, -0.265); g.add(sil);
    b(0.010, 0.010, 0.012, silver, 0, 0.049, -0.16);
    b(0.028, 0.010, 0.014, silver, 0, 0.049, 0.015);
    b(0.016, 0.022, 0.044, dark, 0, -0.024, -0.02);
    b(0.034, 0.110, 0.048, olive, 0, -0.058, 0.03, 0.24);
    g.position.set(0.16, -0.15, -0.34);
    addFirstPersonArm(g, false, new THREE.Vector3(0, -0.055, 0.05));
    grp.add(g);
  } else if (weaponId === "glock") {
    const g = new THREE.Group();
    const b = (w, h, d, m, x, y, z, rx = 0) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); mesh.position.set(x, y, z); if (rx) mesh.rotation.x = rx; g.add(mesh); };
    // Detailed CS 1.6 Glock-18: matte steel slide + ejection port + serrations + polymer frame + sights + human arm
    b(0.038, 0.036, 0.21, metal, 0, 0.028, -0.07);       // top steel slide
    b(0.040, 0.014, 0.045, silver, 0.002, 0.032, -0.03); // metallic ejection port
    b(0.034, 0.022, 0.185, dark, 0, -0.002, -0.06);      // lower polymer frame
    for (let i = 0; i < 4; i++) b(0.041, 0.028, 0.005, dark, 0, 0.028, -0.01 + i * 0.011); // slide serrations
    const brl = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.035, 10), silver);
    brl.rotation.x = Math.PI / 2; brl.position.set(0, 0.028, -0.182); g.add(brl); // barrel tip
    b(0.010, 0.010, 0.012, silver, 0, 0.050, -0.16);     // front white dot sight
    b(0.028, 0.010, 0.014, silver, 0, 0.050, 0.02);      // rear sight
    b(0.016, 0.022, 0.044, dark, 0, -0.024, -0.015);     // trigger guard
    b(0.034, 0.112, 0.048, dark, 0, -0.060, 0.032, 0.25); // angled grip
    g.position.set(0.16, -0.15, -0.34);
    addFirstPersonArm(g, false, new THREE.Vector3(0, -0.055, 0.05));
    grp.add(g);
  } else if (weaponId === "katana") {
    const g = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.044, 0.88), crimson);
    blade.position.set(0, 0.08, -0.42);
    blade.rotation.set(0.26, -0.20, 0.10);
    g.add(blade);
    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.018, 12), gold);
    guard.rotation.x = Math.PI / 2;
    guard.position.set(0.02, -0.02, -0.06);
    g.add(guard);
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.042, 0.24), dark);
    hilt.position.set(0.025, -0.035, 0.06);
    g.add(hilt);
    g.position.set(0.17, -0.14, -0.28);
    addFirstPersonArm(g, false, new THREE.Vector3(0.02, -0.04, 0.06));
    grp.add(g);
  } else {
    // Combat knife with human arm & black glove
    const g = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.050, 0.34), silver);
    blade.position.set(0, 0.04, -0.22);
    blade.rotation.set(0.22, -0.24, 0.10);
    g.add(blade);
    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.044, 0.16), dark);
    hilt.position.set(0.02, -0.02, -0.02);
    g.add(hilt);
    g.position.set(0.16, -0.15, -0.32);
    addFirstPersonArm(g, false, new THREE.Vector3(0.02, -0.03, 0.02));
    grp.add(g);
  }
  return grp;
}

export const ENEMY_WEAPONS = [
  {
    id: "ak47", name: "AK-47", twoHand: true,
    damage: 11, fireRate: 0.92, range: 38, accMult: 1.0,
    tracer: 0xffd166, flashColor: 0xffa726,
  },
  {
    id: "m4a1", name: "M4A1", twoHand: true,
    damage: 9, fireRate: 0.72, range: 40, accMult: 1.15,
    tracer: 0x93c5fd, flashColor: 0xffe082,
  },
  {
    id: "awp", name: "AWP", twoHand: true,
    damage: 24, fireRate: 2.25, range: 54, accMult: 1.35,
    tracer: 0xfef08a, flashColor: 0xfff59d,
  },
  {
    id: "mp5", name: "MP5", twoHand: true,
    damage: 7, fireRate: 0.52, range: 28, accMult: 0.92,
    tracer: 0xfdba74, flashColor: 0xffb74d,
  },
  {
    id: "deagle", name: "Deagle", twoHand: false,
    damage: 15, fireRate: 1.25, range: 30, accMult: 1.05,
    tracer: 0xf8fafc, flashColor: 0xfff176,
  },
  {
    id: "shotgun", name: "Shotgun", twoHand: true,
    damage: 18, fireRate: 1.55, range: 19, accMult: 1.0,
    tracer: 0xfb923c, flashColor: 0xff7043,
  },
];

export function buildEnemyWeaponModel(weaponId) {
  const grp = new THREE.Group();
  let muzzleZ = 0.72;
  let flashColor = 0xffb74d;
  let flashScale = 1.0;

  if (weaponId === "m4a1") {
    muzzleZ = 0.70; flashColor = 0xffe082; flashScale = 0.95;
  } else if (weaponId === "awp") {
    muzzleZ = 0.92; flashColor = 0xfff59d; flashScale = 1.45;
  } else if (weaponId === "mp5") {
    muzzleZ = 0.52; flashColor = 0xffb74d; flashScale = 0.9;
  } else if (weaponId === "deagle") {
    muzzleZ = 0.34; flashColor = 0xfff176; flashScale = 1.05;
  } else if (weaponId === "shotgun") {
    muzzleZ = 0.78; flashColor = 0xff7043; flashScale = 1.65;
  }

  // Invisible muzzle anchor & flash burst (actual visible weapon is attached to RightHand bone!)
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0.14, 1.32, muzzleZ);
  grp.add(muzzle);

  const flashMat = new THREE.MeshBasicMaterial({ color: flashColor, transparent: true, opacity: 0.92, depthWrite: false });
  const flash = new THREE.Mesh(new THREE.OctahedronGeometry(0.11 * flashScale, 0), flashMat);
  flash.position.copy(muzzle.position);
  flash.visible = false;
  grp.add(flash);

  grp.userData.muzzle = muzzle;
  grp.userData.flash = flash;
  return grp;
}

export function buildGLBViewmodel(gltfScene, isPistol = false, wId = "") {
  const grp = new THREE.Group();
  const model = gltfScene.clone(true);
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = false;
    o.receiveShadow = false;
    o.frustumCulled = false;
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((mt) => {
        // Prevent dark/metallic GLB weapons from rendering pitch black under mobile lighting
        if (mt.metalness !== undefined) mt.metalness = Math.min(mt.metalness, 0.45);
        if (mt.roughness !== undefined) mt.roughness = Math.max(mt.roughness, 0.38);
        if (mt.color) {
          const lum = mt.color.r * 0.299 + mt.color.g * 0.587 + mt.color.b * 0.114;
          if (!mt.map && lum < 0.12) {
            mt.color.setRGB(0.30, 0.32, 0.35);
          }
        }
        if (mt.envMapIntensity !== undefined) mt.envMapIntensity = 1.4;
        mt.side = THREE.DoubleSide;
        mt.needsUpdate = true;
      });
    }
  });

  // Compute world-space bounds and normalize cleanly
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const targetLen = isPistol ? 0.28 : (wId === "knife" ? 0.32 : 0.58);
  const s = targetLen / maxDim;
  model.scale.setScalar(s);
  model.position.set(-center.x * s, -center.y * s, -center.z * s);

  const holder = new THREE.Group();
  holder.add(model);

  // Align longest axis toward camera forward (-Z)
  if (size.x >= size.z && size.x >= size.y) {
    holder.rotation.y = Math.PI / 2;
  } else if (size.y > size.z * 1.4 && size.y > size.x * 1.4) {
    holder.rotation.x = Math.PI / 2;
  }

  // Per-weapon fine tuning so barrel points cleanly ahead toward the crosshair
  if (wId === "mp5") {
    holder.rotation.y = Math.PI; // Flip stock to back & barrel forward
    holder.position.set(0.20, -0.17, -0.46);
  } else if (wId === "ak47") {
    holder.rotation.y = Math.PI;
    holder.position.set(0.21, -0.17, -0.48);
  } else if (wId === "knife") {
    holder.rotation.set(0.25, -Math.PI * 0.4, 0.15);
    holder.position.set(0.18, -0.15, -0.36);
  } else if (wId === "qcq171" || wId === "honey_badger" || wId === "chang_feng" || wId === "cslr14" || wId === "sovereign" || wId === "csls7") {
    holder.position.set(0.21, -0.17, -0.50);
  } else {
    holder.position.set(isPistol ? 0.17 : 0.21, isPistol ? -0.15 : -0.17, isPistol ? -0.36 : -0.48);
  }

  // يدان تمسكان السلاح
  const len = isPistol ? 0.28 : wId === "knife" ? 0.32 : 0.58;
  const arms = new THREE.Group();
  arms.position.copy(holder.position);
  addFirstPersonArm(arms, !isPistol && wId !== "knife", new THREE.Vector3(0, -0.055, len * 0.18), new THREE.Vector3(0, -0.03, -len * 0.25));
  grp.add(arms);
  grp.add(holder);
  return grp;
}
