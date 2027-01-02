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

export function buildWeaponViewmodel(weaponId, akTemplate) {
  const grp = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x262b30, metalness: 0.85, roughness: 0.35 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.18 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xf5b942, metalness: 0.92, roughness: 0.20 });
  const crimson = new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.65, roughness: 0.28 });
  const cyan = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.72, roughness: 0.24 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x111317, metalness: 0.5, roughness: 0.5 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.65 });
  const olive = new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.6, roughness: 0.42 });

  const box = (w, h, d, m, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    grp.add(mesh);
    return mesh;
  };

  if (weaponId === "ak47" && akTemplate) {
    const gun = akTemplate.clone(true);
    gun.position.set(0.24, -0.22, -0.36);
    grp.add(gun);
    return grp;
  }

  if (weaponId === "m4a1") {
    box(0.068, 0.095, 0.44, dark, 0.24, -0.21, -0.36);
    box(0.052, 0.095, 0.26, dark, 0.24, -0.22, -0.02); // stock
    box(0.026, 0.026, 0.44, metal, 0.24, -0.19, -0.78); // barrel + silencer
    box(0.042, 0.042, 0.20, olive, 0.24, -0.19, -0.96); // suppressor
    box(0.045, 0.16, 0.075, dark, 0.24, -0.33, -0.45); // mag
    box(0.042, 0.05, 0.14, cyan, 0.24, -0.14, -0.34); // tactical cyan rail
  } else if (weaponId === "awp") {
    const body = new THREE.MeshStandardMaterial({ color: 0x445838, roughness: 0.7 });
    box(0.075, 0.11, 0.66, body, 0.24, -0.22, -0.34);
    box(0.028, 0.028, 0.62, metal, 0.24, -0.18, -0.92); // long barrel
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.34, 12), dark);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0.24, -0.12, -0.42);
    grp.add(scope);
    box(0.04, 0.06, 0.08, silver, 0.28, -0.18, -0.28); // bolt
  } else if (weaponId === "mp5") {
    box(0.06, 0.09, 0.36, dark, 0.24, -0.21, -0.34);
    box(0.024, 0.024, 0.24, metal, 0.24, -0.19, -0.60);
    box(0.036, 0.18, 0.055, gold, 0.24, -0.33, -0.44);
  } else if (weaponId === "deagle") {
    box(0.062, 0.078, 0.30, gold, 0.16, -0.15, -0.46);
    box(0.048, 0.13, 0.072, dark, 0.16, -0.23, -0.34);
  } else if (weaponId === "usp") {
    box(0.052, 0.066, 0.24, dark, 0.16, -0.15, -0.45);
    box(0.034, 0.034, 0.20, metal, 0.16, -0.15, -0.64); // silencer
    box(0.044, 0.12, 0.062, olive, 0.16, -0.22, -0.35);
  } else if (weaponId === "glock") {
    box(0.054, 0.068, 0.24, metal, 0.16, -0.15, -0.45);
    box(0.044, 0.12, 0.064, dark, 0.16, -0.22, -0.36);
  } else if (weaponId === "katana") {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.048, 0.96), crimson);
    blade.position.set(0.16, -0.05, -0.66);
    blade.rotation.set(0.28, -0.22, 0.12);
    grp.add(blade);
    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.02, 12), new THREE.MeshStandardMaterial({ color: 0xf5b942, metalness: 0.85, roughness: 0.25 }));
    guard.rotation.x = Math.PI / 2;
    guard.position.set(0.18, -0.17, -0.26);
    grp.add(guard);
    box(0.038, 0.046, 0.26, dark, 0.19, -0.19, -0.14);
  } else {
    // Combat knife (angled clearly into mobile view!)
    const blade = box(0.022, 0.056, 0.36, silver, 0.16, -0.12, -0.48);
    blade.rotation.set(0.22, -0.25, 0.12);
    box(0.038, 0.046, 0.17, dark, 0.19, -0.17, -0.30);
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
  const metal = new THREE.MeshStandardMaterial({ color: 0x1e242b, metalness: 0.72, roughness: 0.34 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.68, roughness: 0.25 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.18 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b3410, roughness: 0.72 });
  const olive = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.65 });
  const black = new THREE.MeshStandardMaterial({ color: 0x0b0f14, roughness: 0.5 });

  const box = (w, h, d, m, x, y, z, rx = 0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    if (rx) mesh.rotation.x = rx;
    grp.add(mesh);
    return mesh;
  };

  let muzzleZ = 0.72;
  let flashColor = 0xffb74d;
  let flashScale = 1.0;

  if (weaponId === "ak47") {
    box(0.085, 0.11, 0.44, metal, 0, 0.02, 0.18);          // receiver
    box(0.072, 0.10, 0.28, wood, 0, 0.0, -0.14);           // stock
    box(0.076, 0.085, 0.24, wood, 0, 0.025, 0.42);         // handguard
    box(0.036, 0.036, 0.44, steel, 0, 0.04, 0.66);         // barrel
    box(0.056, 0.22, 0.095, wood, 0, -0.11, 0.26, 0.28);   // curved banana mag
    box(0.052, 0.13, 0.068, wood, 0, -0.09, 0.05, -0.22);  // grip
    muzzleZ = 0.90;
    flashColor = 0xffa726;
    flashScale = 1.2;
  } else if (weaponId === "m4a1") {
    box(0.082, 0.11, 0.44, black, 0, 0.02, 0.16);          // receiver
    box(0.068, 0.11, 0.28, metal, 0, 0.02, -0.16);         // stock
    box(0.034, 0.034, 0.36, steel, 0, 0.04, 0.56);         // barrel
    box(0.052, 0.052, 0.22, steel, 0, 0.04, 0.78);         // suppressor
    box(0.056, 0.20, 0.088, metal, 0, -0.10, 0.26);        // mag
    box(0.048, 0.062, 0.18, steel, 0, 0.10, 0.16);         // carry handle
    box(0.05, 0.13, 0.065, black, 0, -0.09, 0.04, -0.2);   // grip
    muzzleZ = 0.92;
    flashColor = 0xffe082;
    flashScale = 0.95;
  } else if (weaponId === "awp") {
    box(0.088, 0.125, 0.68, olive, 0, 0.02, 0.14);         // green sniper chassis
    box(0.036, 0.036, 0.72, chrome, 0, 0.05, 0.74);        // long bright barrel
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.36, 12), black);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.13, 0.20);
    grp.add(scope);
    box(0.055, 0.055, 0.08, chrome, 0.055, 0.04, 0.08);    // bolt handle
    box(0.065, 0.14, 0.09, black, 0, -0.09, 0.22);         // mag
    // Subtle red laser line so player spots snipers quickly
    const laserGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.05, 1.08), new THREE.Vector3(0, 0.05, 18)]);
    const laserMat = new THREE.LineBasicMaterial({ color: 0xff2e2e, transparent: true, opacity: 0.45 });
    grp.add(new THREE.Line(laserGeo, laserMat));
    muzzleZ = 1.12;
    flashColor = 0xfff59d;
    flashScale = 1.45;
  } else if (weaponId === "mp5") {
    box(0.075, 0.105, 0.38, black, 0, 0.02, 0.14);         // compact SMG body
    box(0.042, 0.042, 0.26, steel, 0, 0.04, 0.44);         // short thick barrel
    box(0.046, 0.20, 0.072, steel, 0, -0.10, 0.24, 0.18);  // vertical curved mag
    box(0.046, 0.055, 0.16, metal, 0, 0.05, -0.10);        // stock rail
    box(0.048, 0.12, 0.06, black, 0, -0.08, 0.04, -0.2);   // grip
    muzzleZ = 0.59;
    flashColor = 0xffb74d;
    flashScale = 0.9;
  } else if (weaponId === "deagle") {
    box(0.074, 0.092, 0.34, chrome, 0, 0.04, 0.16);        // big silver slide
    box(0.058, 0.042, 0.32, steel, 0, -0.01, 0.16);        // lower frame
    box(0.054, 0.16, 0.082, black, 0, -0.08, 0.03, -0.18); // heavy grip
    muzzleZ = 0.36;
    flashColor = 0xfff176;
    flashScale = 1.05;
  } else {
    // Shotgun
    box(0.092, 0.105, 0.42, black, 0, 0.02, 0.16);         // receiver
    box(0.075, 0.10, 0.28, wood, 0, -0.01, -0.14);         // wooden stock
    box(0.082, 0.068, 0.24, wood, 0, -0.01, 0.44);         // chunky pump handle
    box(0.048, 0.048, 0.56, steel, 0, 0.045, 0.58);        // wide barrel
    box(0.038, 0.038, 0.44, metal, 0, 0.0, 0.52);          // under tube
    muzzleZ = 0.88;
    flashColor = 0xff7043;
    flashScale = 1.65;
  }

  // Muzzle anchor & bright flash burst
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.045, muzzleZ);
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
