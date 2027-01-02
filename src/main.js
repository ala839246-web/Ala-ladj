import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { enhanceOperator, setupGraphics, decorateMap, loadSoldier, attachSoldier, updateSoldier, createPreview, LANDMARKS, drawTopView, EXTRA_WEAPONS, dressGun, killBoard, nameTag, NEW_LOOKS } from "./upgrade.js?v=28.3";
import { SoundEngine } from "./audio.js";
import {
  createSandstoneTexture,
  createGroundTexture,
  createCrateTexture,
  createDoorTexture,
  getOperatorSkinPack,
} from "./textures.js";
import { STAGE_THEMES, buildStageMap } from "./maps.js?v=21";
import { loadRealSky, loadPBR, createContactShadow } from "./realism.js";
import { WEAPONS, GRENADE_SHOP, ENEMY_WEAPONS, buildWeaponViewmodel, buildGLBViewmodel, buildEnemyWeaponModel } from "./weapons.js?v=28.3";

// --- DOM ---
const canvas = document.getElementById("game-canvas");
const hudEl = document.getElementById("hud");
const touchEl = document.getElementById("touch-controls");
const startScreen = document.getElementById("start-screen");
const shopScreen = document.getElementById("shop-screen");
const mpScreen = document.getElementById("mp-screen");
const endScreen = document.getElementById("end-screen");
const startBtn = document.getElementById("start-btn");
const mpOpenBtn = document.getElementById("mp-open-btn");
const restartBtn = document.getElementById("restart-btn");
const menuBtn = document.getElementById("menu-btn");
const moneyBtn = document.getElementById("money-btn");
const settingsBtn = document.getElementById("settings-btn");
const settingsScreen = document.getElementById("settings-screen");
const btnMute = document.getElementById("btn-mute");
const volSlider = document.getElementById("vol-slider");
const volVal = document.getElementById("vol-val");
const sensSlider = document.getElementById("sens-slider");
const sensVal = document.getElementById("sens-val");
const settingsResume = document.getElementById("settings-resume");
const settingsExit = document.getElementById("settings-exit");
let gameSpeed = 1.0;
let lookSensMult = 1.0;
const slotBar = document.getElementById("slot-bar");
const scopeOverlay = document.getElementById("scope-overlay");
const loadingText = document.getElementById("loading-text");
const bannerEl = document.getElementById("banner");
const killfeedEl = document.getElementById("killfeed");
const fpsBadge = document.getElementById("fps-badge");
const radarCanvas = document.getElementById("radar");
const radarCtx = radarCanvas.getContext("2d");

const scoreCtEl = document.getElementById("score-ct");
const scoreTEl = document.getElementById("score-t");
const roundNumEl = document.getElementById("round-num");
const enemiesLeftEl = document.getElementById("enemies-left");
const hpValEl = document.getElementById("hp-val");
const ammoValEl = document.getElementById("ammo-val");
const grenadeValEl = document.getElementById("grenade-val");
const crosshairEl = document.getElementById("crosshair");
const hitmarkerEl = document.getElementById("hitmarker");
const damageFlashEl = document.getElementById("damage-flash");

const slotPrimaryBtn = document.getElementById("slot-primary");
const slotPistolBtn = document.getElementById("slot-pistol");
const slotMeleeBtn = document.getElementById("slot-melee");

// MP DOM
const btnHost = document.getElementById("btn-host");
const btnJoin = document.getElementById("btn-join");
const btnMpBack = document.getElementById("btn-mp-back");
const btnCopyCode = document.getElementById("btn-copy-code");
const hostArea = document.getElementById("host-area");
const roomCodeEl = document.getElementById("room-code");
const joinInput = document.getElementById("join-input");
const mpStatusEl = document.getElementById("mp-status");

// --- Three.js Scene ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x6ba7dc);
scene.fog = new THREE.FogExp2(0xd8c9a8, 0.0055);

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.08, 180);
scene.add(camera);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
let qualityLevel = 1;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const hemiLight = new THREE.HemisphereLight(0xbcd8ff, 0x7c6344, 0.85);
scene.add(hemiLight);
const sunLight = new THREE.DirectionalLight(0xffe6b8, 1.65);
sunLight.position.set(28, 46, 18);
scene.add(sunLight);

setupGraphics(renderer, scene, sunLight);
const audio = new SoundEngine();
const loader = new GLTFLoader();
const raycaster = new THREE.Raycaster();

// --- Assets & Map State ---
let textures = null;
let currentMapGroup = null;
let currentSkyDome = null;
let MAP_COLLIDERS = [];
let bound = 32.5;
let preview = null;
Object.assign(WEAPONS, EXTRA_WEAPONS);
const board = killBoard();
let myKills = 0, friendKills = 0, friendName = "صديقك";
const myName = () => document.getElementById("name-input").value.trim().slice(0, 12) || (isHost ? "المضيف" : "الضيف");
function showBoard() { board(isMultiplayer ? `${myName()}: ${myKills} قتلة | ${friendName}: ${friendKills} قتلة` : `القتلى: ${myKills}`); }
let MAP_MESHES = [];
let currentSpawns = [];
let operatorTemplates = []; // [phoenix, leet, arctic, guerilla, female_t, female_ct]
let akTemplate = null;
const weaponGlbs = {};
const mapGlbs = {};
let activeRealMapMeshes = [];
const floorRay = new THREE.Raycaster();
function sampleRealFloorY(x, z, refY = 12) {
  if (!activeRealMapMeshes.length) return 0;
  floorRay.set(new THREE.Vector3(x, refY + 8, z), new THREE.Vector3(0, -1, 0));
  floorRay.far = 36;
  const hits = floorRay.intersectObjects(activeRealMapMeshes, false);
  if (!hits.length) return 0;
  // Choose the highest hit below refY + 2.2 (prevents teleporting onto roofs while keeping us ABOVE floors!)
  for (const h of hits) {
    if (h.point.y <= refY + 2.2) return h.point.y;
  }
  return hits[hits.length - 1].point.y;
}
// حركة على الأرض: درجة صغيرة فقط، والجدران تمنع المرور
const wallRay = new THREE.Raycaster();
const lastSafe = new THREE.Vector3();
function groundStep(x, z, y) {
  floorRay.set(new THREE.Vector3(x, y + 0.6, z), new THREE.Vector3(0, -1, 0));
  floorRay.far = 30;
  const hit = floorRay.intersectObjects(activeRealMapMeshes, false)[0];
  return hit ? hit.point.y : null;
}
function wallBlocked(x0, z0, x1, z1, y, radius) {
  const dir = new THREE.Vector3(x1 - x0, 0, z1 - z0), len = dir.length();
  if (len < 1e-5) return false;
  dir.normalize();
  wallRay.far = len + radius;
  return [0.65, 1.3].some((h) => {
    wallRay.set(new THREE.Vector3(x0, y + h, z0), dir);
    return wallRay.intersectObjects(activeRealMapMeshes, false).length > 0;
  });
}
// يعيد الموضع المسموح، مع الانزلاق على طول الجدار
function moveOnMap(pos, px, pz, radius) {
  if (!activeRealMapMeshes.length) return;
  const nx = pos.x, nz = pos.z;
  for (const [x, z] of [[nx, nz], [nx, pz], [px, nz]]) {
    if (wallBlocked(px, pz, x, z, pos.y, radius)) continue;
    if (groundStep(x, z, pos.y) === null) continue;
    pos.x = x; pos.z = z; return;
  }
  pos.x = px; pos.z = pz;
}
let viewmodel = new THREE.Group();
let muzzleFlash = null;
let muzzleLight = null;
let activeWeaponMesh = null;
camera.add(viewmodel);
const vmLight = new THREE.PointLight(0xfff6e5, 2.2, 4.0);
vmLight.position.set(-0.35, 0.45, 0.25);
camera.add(vmLight);
const vmFill = new THREE.DirectionalLight(0xdbeafe, 1.4);
vmFill.position.set(0.4, 0.5, 1.0);
camera.add(vmFill);

// Difficulty & Selection
const DIFFICULTIES = {
  easy: { hpMult: 0.72, accMult: 0.55, spdMult: 0.80, dmgMult: 0.55 },
  med:  { hpMult: 1.00, accMult: 0.90, spdMult: 1.00, dmgMult: 0.85 },
  hard: { hpMult: 1.30, accMult: 1.20, spdMult: 1.15, dmgMult: 1.15 },
  pro:  { hpMult: 1.60, accMult: 1.45, spdMult: 1.28, dmgMult: 1.45 },
};
let selectedDiff = "med";
let selectedStage = 1;
let selectedCharIdx = 5; // Female CT default

// --- Player & Arsenal State ---
const player = {
  pos: new THREE.Vector3(0, 0, -28),
  vel: new THREE.Vector3(0, 0, 0),
  yaw: Math.PI,
  pitch: 0,
  eyeHeight: 1.42,
  smoothEyeY: 1.42,
  radius: 0.46,
  grounded: true,
  hp: 100,
  money: 16000, // Start with max CS 1.6 money!
  grenades: 3,
  flashes: 1,
  slots: { primary: null, pistol: "glock", melee: "knife" },
  activeSlot: "pistol",
  magState: {},
  reloading: false,
  reloadTimer: 0,
  reloadTotal: 1.5,
  slashTimer: 0,
  fireCooldown: 0,
  recoilPitch: 0,
  recoilZ: 0,
  ads: false,
  crouching: false,
  stepDist: 0,
  bobPhase: 0,
  firing: false,
};

function ensureMag(wId) {
  if (!player.magState[wId]) {
    const w = WEAPONS[wId];
    player.magState[wId] = { ammo: w.mag, reserve: w.reserve };
  }
  return player.magState[wId];
}
function curWeapon() {
  return WEAPONS[player.slots[player.activeSlot] || "glock"];
}

function equipSlot(slotName) {
  if (!player.slots[slotName]) { if (slotName === "primary") { shopScreen.classList.remove("hidden"); renderShop(); } return; }
  player.activeSlot = slotName;
  player.reloading = false;
  player.ads = false;
  scopeOverlay.classList.add("hidden");
  crosshairEl.classList.remove("hidden");

  if (activeWeaponMesh) viewmodel.remove(activeWeaponMesh);
  const w = curWeapon();
  activeWeaponMesh = weaponGlbs[w.id] ? buildGLBViewmodel(weaponGlbs[w.id], w.cat === "pistols", w.id) : dressGun(buildWeaponViewmodel(w.proto || w.id, akTemplate), w.id);
  // رفع السلاح قليلاً كي تظهر اليدان فوق أزرار الشاشة
  activeWeaponMesh.position.y += 0.06; activeWeaponMesh.position.z -= 0.07; activeWeaponMesh.position.x -= 0.03;
  activeWeaponMesh.userData.base = [activeWeaponMesh.position.x, activeWeaponMesh.scale.x];
  fitWeapon();
  viewmodel.add(activeWeaponMesh);
  showPreview();
  ensureMag(w.id);

  slotPrimaryBtn.textContent = player.slots.primary ? WEAPONS[player.slots.primary].name : "شراء سلاح";
  slotPistolBtn.textContent = WEAPONS[player.slots.pistol].name;
  slotMeleeBtn.textContent = WEAPONS[player.slots.melee].name;
  slotPrimaryBtn.classList.toggle("active", slotName === "primary");
  slotPistolBtn.classList.toggle("active", slotName === "pistol");
  slotMeleeBtn.classList.toggle("active", slotName === "melee");
  updateHUD();
}

// --- Shop Menu ---
let friendLook = null;
function dressFriend(r) {
  if (!r || friendLook === null) return;
  if (r.soldier) r.group.remove(r.soldier.pivot);
  r.look = friendLook; attachSoldier(r);
  if (r.tag) r.group.remove(r.tag);
  r.tag = nameTag(friendName); r.group.add(r.tag);
}
let currentShopCat = "rifles";
function fitWeapon() {
  const b = activeWeaponMesh?.userData.base;
  if (!b) return;
  const tall = window.innerWidth < window.innerHeight;
  activeWeaponMesh.position.x = b[0] - (tall ? 0.12 : 0);
  activeWeaponMesh.scale.setScalar(b[1] * (tall ? 0.85 : 1));
}
window.addEventListener("resize", fitWeapon);
function renderShop() {
  document.getElementById("shop-money").textContent = `$${player.money}`;
  const container = document.getElementById("shop-items");
  container.innerHTML = "";

  if (currentShopCat === "grenades") {
    GRENADE_SHOP.forEach((g) => {
      const card = document.createElement("div");
      card.className = "shop-card";
      card.innerHTML = `<div class="wname">${g.name}</div><div class="wprice">$${g.price}</div><div class="wstat">${g.id === "he" ? "ضرر انفجاري عالي" : "يُعمي الأعداء"}</div>`;
      card.onclick = () => {
        if (player.money < g.price) return;
        player.money -= g.price; audio.playBuy();
        if (g.id === "he") player.grenades++; else player.flashes++;
        audio.playReload();
        updateHUD(); renderShop();
      };
      container.appendChild(card);
    });
    return;
  }

  Object.values(WEAPONS)
    .filter((w) => w.cat === currentShopCat)
    .forEach((w) => {
      const owned = Object.values(player.slots).includes(w.id);
      const card = document.createElement("div");
      card.className = "shop-card";
      card.innerHTML = `
        <div class="wname">${w.name}</div>
        <div class="wprice">${owned ? "مملوك ✓" : w.price === 0 ? "مجاني" : "$" + w.price}</div>
        <div class="wstat">ضرر ${w.damage}${w.isMelee ? " · مدى قريب" : ` · مخزن ${w.mag}`}</div>`;
      card.onclick = () => {
        if (!owned && player.money < w.price) return;
        if (!owned) player.money -= w.price; audio.playBuy();
        const slot = w.cat === "rifles" ? "primary" : w.cat === "pistols" ? "pistol" : "melee";
        player.slots[slot] = w.id;
        player.magState[w.id] = { ammo: w.mag, reserve: w.reserve };
        audio.playReload();
        equipSlot(slot);
        renderShop();
      };
      container.appendChild(card);
    });
}

document.querySelectorAll("#shop-cats .cat-btn").forEach((b) => {
  b.addEventListener("click", () => {
    currentShopCat = b.dataset.cat;
    document.querySelectorAll("#shop-cats .cat-btn").forEach((x) => x.classList.remove("active"));
    b.classList.add("active");
    renderShop();
  });
});
moneyBtn.addEventListener("click", () => {
  player.firing = false;
  shopScreen.classList.remove("hidden");
  renderShop();
});
document.getElementById("shop-close").addEventListener("click", () => shopScreen.classList.add("hidden"));
slotPrimaryBtn.addEventListener("click", () => equipSlot("primary"));
slotPistolBtn.addEventListener("click", () => equipSlot("pistol"));
slotMeleeBtn.addEventListener("click", () => equipSlot("melee"));

// --- Stage & Character Select UI ---
const stageMapCv = document.createElement("canvas");
stageMapCv.width = stageMapCv.height = 260;
stageMapCv.style.cssText = "display:block;margin:6px auto;border-radius:10px;max-width:100%";
function showStage(st) {
  const el = document.getElementById("stage-preview");
  const guns = [...new Set(Array.from({ length: st.count }, (_, i) => ENEMY_WEAPONS[(i + st.id - 1) % ENEMY_WEAPONS.length].name))].join("، ");
  el.textContent = `المرحلة ${st.id}: ${st.name} · المعلم: ${LANDMARKS[st.id - 1]} · ${st.count} أعداء (صحة ${st.hp}) · أسلحتهم: ${guns}`;
  el.after(stageMapCv);
  if (!textures) return;
  const built = buildStageMap(st.id, textures);
  decorateMap(built, st.id);
  drawTopView(stageMapCv, built, st.id);
}
function goLandscape() {
  const p = document.documentElement.requestFullscreen?.();
  Promise.resolve(p).then(() => screen.orientation?.lock?.("landscape")).catch(() => {});
}
for (const id of ["start-btn", "restart-btn", "btn-host", "btn-join"]) document.getElementById(id).addEventListener("click", goLandscape);
function showPreview() {
  if (preview) preview(selectedCharIdx, dressGun(buildEnemyWeaponModel(curWeapon().proto || curWeapon().id), curWeapon().id, 1.2));
}
const charGrid = document.getElementById("char-grid");
charGrid.innerHTML = "";
[14, 15, 16, 17, 18, 7, 13].forEach((id) => {
  const b = document.createElement("button");
  b.className = "char-btn" + (id === 14 ? " active" : ""); b.dataset.char = id;
  b.textContent = NEW_LOOKS[id]?.name || (id === 7 ? "صقر" : "هيكل عظمي");
  charGrid.appendChild(b);
});
const stageGridEl = document.getElementById("stage-grid");
const stagePreviewEl = document.getElementById("stage-preview");
STAGE_THEMES.forEach((st) => {
  const b = document.createElement("button");
  b.className = "stage-btn" + (st.id === 1 ? " active" : "");
  b.textContent = st.id;
  b.onclick = () => {
    selectedStage = st.id;
    stageGridEl.querySelectorAll(".stage-btn").forEach((x) => x.classList.remove("active"));
    b.classList.add("active");
    showStage(st);
    return;
    stagePreviewEl.textContent = `المرحلة ${st.id}: ${st.name} (${st.count} أعداء · خريطة WFC جديدة)`;
  };
  stageGridEl.appendChild(b);
});
document.querySelectorAll("#diff-row .diff-btn").forEach((btn) => {
  btn.onclick = () => {
    selectedDiff = btn.dataset.diff;
    document.querySelectorAll("#diff-row .diff-btn").forEach((x) => x.classList.remove("active"));
    btn.classList.add("active");
  };
});
document.querySelectorAll("#char-grid .char-btn").forEach((btn) => {
  btn.onclick = () => {
    selectedCharIdx = parseInt(btn.dataset.char, 10);
    showPreview();
    document.querySelectorAll("#char-grid .char-btn").forEach((x) => x.classList.remove("active"));
    btn.classList.add("active");
  };
});

// --- Load GLB Models ---
function loadGLB(url) {
  return new Promise((resolve, reject) => loader.load(url + "?v=8", resolve, undefined, reject));
}

async function initAssets() {
  try {
    loadingText.textContent = "تحميل خامات PBR وسماء HDRI الواقعية...";
    const [pbrWall, pbrGround] = await Promise.all([
      loadPBR("plastered_stone_wall", 2, 1.5, () => createSandstoneTexture()),
      loadPBR("rocky_trail", 14, 14, () => createGroundTexture()),
    ]);
    textures = {
      ground: pbrGround.map,
      groundNormal: pbrGround.normalMap || null,
      groundRough: pbrGround.roughnessMap || null,
      wall: pbrWall.map,
      wallNormal: pbrWall.normalMap || null,
      wallRough: pbrWall.roughnessMap || null,
      crate: createCrateTexture(false),
      crateMil: createCrateTexture(true),
      door: createDoorTexture(),
    };

    await loadSoldier(loader);
    // Keep 6 empty group placeholders indexed by operator (zero BoxGeometry characters!)
    operatorTemplates = Array.from({ length: 6 }, () => new THREE.Group());
    preview = createPreview(document.getElementById("char-grid"));
    // Preload all newly added CS 1.6 GLB weapons & real maps (non-blocking if any fails)
    const wList = [
      ["mp5", "./assets/models/weapons/mp5_port_cs_1.6.glb"],
      ["honey_badger", "./assets/models/weapons/honey_badger.glb"],
      ["chang_feng", "./assets/models/weapons/chang_feng.glb"],
      ["cslr14", "./assets/models/weapons/cslr14.glb"],
      ["qcq171", "./assets/models/weapons/qcq171.glb"],
      ["fiveseven", "./assets/models/weapons/five_seven.glb"],
      ["ak47", "./assets/models/weapons/ak47_cs_1.6.glb"],
      ["knife", "./assets/models/weapons/classic_knife_cs_1.6.glb"],
      ["sovereign", "./assets/models/weapons/cs_1860_sovereign.glb"],
      ["cslp9", "./assets/models/weapons/cslp9.glb"],
      ["csls7", "./assets/models/weapons/csls7.glb"],
    ];
    const mList = [
      [1, "./assets/models/maps/de_dust2_cs_1.6_port.glb"],
      [2, "./assets/models/maps/de_dust.glb"],
      [3, "./assets/models/maps/cs_italy.glb"],
      [4, "./assets/models/maps/cs_siege.glb"],
      [5, "./assets/models/maps/cs_ark.glb"],
    ];
    await Promise.allSettled([
      ...wList.map(([id, url]) => loadGLB(url).then((g) => { weaponGlbs[id] = g.scene; })),
      ...mList.map(([st, url]) => loadGLB(url).then((g) => { mapGlbs[st] = g.scene; })),
    ]);
    akTemplate = null;

    muzzleFlash = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.032, 0),
      new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.92 })
    );
    muzzleFlash.position.set(0.16, -0.14, -0.68);
    muzzleFlash.visible = false;
    viewmodel.add(muzzleFlash);

    muzzleLight = new THREE.PointLight(0xffb703, 0, 5);
    muzzleLight.position.set(0.24, -0.15, -1.1);
    viewmodel.add(muzzleLight);

    equipSlot("pistol");
    loadStageGeometry(1);

    loadingText.textContent = "جاهز — 15 ساحة WFC + متجر أسلحة $16,000!";
    startBtn.disabled = false;
    startBtn.textContent = "ابدأ المعركة";
    mpOpenBtn.disabled = false;
  } catch (err) {
    console.error(err);
    loadingText.textContent = "تأكد من فك ضغط cs_game_v5.zip داخل مجلد المشروع";
  }
}

function loadStageGeometry(stageNum) {
  if (currentMapGroup) scene.remove(currentMapGroup);
  if (mapGlbs[stageNum]) {
    const grp = new THREE.Group();
    const mapScene = mapGlbs[stageNum].clone(true);
    const meshes = [];
    mapScene.traverse((o) => {
      if (!o.isMesh) return;
      o.receiveShadow = true;
      o.castShadow = false;
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((mt) => { mt.side = THREE.DoubleSide; mt.needsUpdate = true; });
      }
      meshes.push(o);
    });
    mapScene.updateMatrixWorld(true);
    // Auto-fix Z-up maps (like de_dust.glb whose thin axis is Z instead of Y!)
    let box = new THREE.Box3().setFromObject(mapScene);
    let size = box.getSize(new THREE.Vector3());
    if (size.z > 0 && size.y > size.z * 2.5) {
      mapScene.rotation.x = -Math.PI / 2;
      mapScene.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(mapScene);
      size = box.getSize(new THREE.Vector3());
    }
    const horiz = Math.max(size.x, size.z, 1);
    const targetSpan = 74;
    const sc = horiz > 150 || horiz < 32 ? targetSpan / horiz : 1.0;
    mapScene.scale.setScalar(sc);
    mapScene.updateMatrixWorld(true);
    const b2 = new THREE.Box3().setFromObject(mapScene);
    const c2 = b2.getCenter(new THREE.Vector3());
    mapScene.position.set(-c2.x, 0, -c2.z);
    mapScene.updateMatrixWorld(true);

    // Raycast a 7x7 grid to find the REAL courtyard floor height (ignores basements & roofs!)
    const samples = [];
    const rc = new THREE.Raycaster();
    const rayTop = b2.max.y + 10;
    for (let gx = -3; gx <= 3; gx++) {
      for (let gz = -3; gz <= 3; gz++) {
        rc.set(new THREE.Vector3(gx * 5, rayTop, gz * 5), new THREE.Vector3(0, -1, 0));
        const hits = rc.intersectObjects(meshes, false);
        if (hits.length) {
          // Take the lowest solid surface above b2.min.y + 0.1
          const ys = hits.map((h) => h.point.y).sort((a, b) => a - b);
          samples.push(ys[Math.min(ys.length - 1, Math.floor(ys.length * 0.35))]);
        }
      }
    }
    let groundY = 0;
    if (samples.length) {
      samples.sort((a, b) => a - b);
      groundY = samples[Math.floor(samples.length * 0.5)];
    }
    mapScene.position.y = -groundY;
    mapScene.updateMatrixWorld(true);
    grp.add(mapScene);

    // Deep safety floor so player can never fall into void
    const safety = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({ color: 0xbda37a, roughness: 1.0 })
    );
    safety.rotation.x = -Math.PI / 2;
    safety.position.y = -15;
    grp.add(safety);

    activeRealMapMeshes = meshes;
    currentMapGroup = grp;
    MAP_COLLIDERS = [];
    MAP_MESHES = meshes;
    currentSpawns = [
      new THREE.Vector3(-10, 0, 14),
      new THREE.Vector3(10, 0, 14),
      new THREE.Vector3(0, 0, 18),
      new THREE.Vector3(-14, 0, 2),
      new THREE.Vector3(14, 0, 2),
    ].map((p) => { p.y = sampleRealFloorY(p.x, p.z, 6); return p; });
    bound = 32;
    scene.add(currentMapGroup);
    if (currentSkyDome) scene.remove(currentSkyDome);
    currentSkyDome = loadRealSky(scene, stageNum);
    return;
  }
  activeRealMapMeshes = [];
  const built = buildStageMap(stageNum, textures);
  decorateMap(built, stageNum);
  // Scale stage maps up to comfortably fit 2.05m tall soldiers (spacious walls, doorways & crates)
  const sx = 1.08, sy = 1.12, sz = 1.08;
  built.group.scale.set(sx, sy, sz);
  built.group.updateMatrixWorld(true);
  built.colliders.forEach((b) => {
    b.min.set(b.min.x * sx, b.min.y * sy, b.min.z * sz);
    b.max.set(b.max.x * sx, b.max.y * sy, b.max.z * sz);
  });
  built.spawns.forEach((p) => { p.x *= sx; p.y *= sy; p.z *= sz; });
  currentMapGroup = built.group;
  MAP_COLLIDERS = built.colliders;
  MAP_MESHES = built.meshes;
  currentSpawns = built.spawns;
  bound = built.half * 1.08 - 2.5;
  scene.add(currentMapGroup);
  if (currentSkyDome) { scene.remove(currentSkyDome); currentSkyDome = null; }
  const isNight = stageNum === 6 || stageNum === 10;
  const isSunset = stageNum === 1 || stageNum === 5 || stageNum === 9;
  const hdriName = isNight ? "moonless_golf" : isSunset ? "qwantani_sunset_puresky" : "kloppenheim_06_puresky";
  loadRealSky(scene, hdriName, built.theme.sky, built.theme.fog).then((res) => {
    if (res.dome) currentSkyDome = res.dome;
  });
}

// --- Collisions ---
function resolveCircleBoxCollision(pos, radius, box) {
  const cx = Math.max(box.min.x, Math.min(pos.x, box.max.x));
  const cz = Math.max(box.min.z, Math.min(pos.z, box.max.z));
  const dx = pos.x - cx, dz = pos.z - cz;
  const dSq = dx * dx + dz * dz;
  if (dSq < radius * radius) {
    const dist = Math.sqrt(dSq);
    if (dist > 0.0001) {
      const push = radius - dist;
      pos.x += (dx / dist) * push; pos.z += (dz / dist) * push;
    } else {
      const ox = Math.min(Math.abs(pos.x - box.min.x), Math.abs(box.max.x - pos.x));
      const oz = Math.min(Math.abs(pos.z - box.min.z), Math.abs(box.max.z - pos.z));
      if (ox < oz) pos.x = pos.x < (box.min.x + box.max.x) / 2 ? box.min.x - radius : box.max.x + radius;
      else pos.z = pos.z < (box.min.z + box.max.z) / 2 ? box.min.z - radius : box.max.z + radius;
    }
  }
}
function resolveEntityCollisions(pos, radius, ignoreY = false) {
  for (const box of MAP_COLLIDERS) {
    // Allow walking freely UNDER doorway lintels, arches & roofs!
    if (pos.y + 1.62 < box.min.y) continue;
    if (!ignoreY && pos.y >= box.max.y - 0.15) continue;
    resolveCircleBoxCollision(pos, radius, box);
  }
  pos.x = Math.max(-bound, Math.min(bound, pos.x));
  pos.z = Math.max(-bound, Math.min(bound, pos.z));
}
function separateActors() {
  for (const e of enemies) {
    if (!e.alive) continue;
    const dx = player.pos.x - e.pos.x, dz = player.pos.z - e.pos.z;
    const minDist = player.radius + e.radius, dSq = dx * dx + dz * dz;
    if (dSq < minDist * minDist && dSq > 0.00001) {
      const dist = Math.sqrt(dSq), ov = (minDist - dist) * 0.5;
      player.pos.x += (dx / dist) * ov; player.pos.z += (dz / dist) * ov;
      if (!e.isRemote) { e.pos.x -= (dx / dist) * ov; e.pos.z -= (dz / dist) * ov; }
    }
  }
}

// --- Enemies & Combat ---
let enemies = [], sparks = [], grenades = [], tracers = [], decals = [];
const dustPuffs = [];
const dmgTexts = [];
const puffGeo = new THREE.SphereGeometry(0.11, 6, 5);
const puffMat = new THREE.MeshBasicMaterial({ color: 0xc2b299, transparent: true, opacity: 0.42, depthWrite: false });
const enemyMuzzleLight = new THREE.PointLight(0xffa726, 0, 11);
scene.add(enemyMuzzleLight);
let enemyMuzzleLightLife = 0;

// Atmospheric drifting sunlight dust motes (Depth pillar)
const moteCount = 150;
const motePos = new Float32Array(moteCount * 3);
for (let i = 0; i < moteCount; i++) {
  motePos[i * 3] = (Math.random() - 0.5) * 68;
  motePos[i * 3 + 1] = 0.6 + Math.random() * 6.5;
  motePos[i * 3 + 2] = (Math.random() - 0.5) * 68;
}
const moteGeo = new THREE.BufferGeometry();
moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
const dustMotes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ color: 0xfef3c7, size: 0.11, transparent: true, opacity: 0.36, depthWrite: false }));
scene.add(dustMotes);

function spawnFootDust(x, z) {
  const m = new THREE.Mesh(puffGeo, puffMat.clone());
  m.position.set(x + (Math.random() - 0.5) * 0.18, 0.08, z + (Math.random() - 0.5) * 0.18);
  m.scale.setScalar(0.65 + Math.random() * 0.45);
  scene.add(m);
  dustPuffs.push({ mesh: m, life: 0.42, maxLife: 0.42 });
  if (dustPuffs.length > 28) { const old = dustPuffs.shift(); scene.remove(old.mesh); }
}

function spawnDamageText(worldPos, dmg, isHs) {
  const cv = document.createElement("canvas");
  cv.width = 160; cv.height = 64;
  const ctx = cv.getContext("2d");
  ctx.font = isHs ? "bold 36px sans-serif" : "bold 30px sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.strokeStyle = "rgba(0,0,0,0.85)"; ctx.lineWidth = 6;
  const txt = isHs ? `HS -${dmg}` : `-${dmg}`;
  ctx.strokeText(txt, 80, 34);
  ctx.fillStyle = isHs ? "#facc15" : "#fb7185";
  ctx.fillText(txt, 80, 34);
  const tex = new THREE.CanvasTexture(cv);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.position.copy(worldPos).add(new THREE.Vector3((Math.random() - 0.5) * 0.3, 2.05, 0));
  sp.scale.set(0.95, 0.38, 1);
  scene.add(sp);
  dmgTexts.push({ sp, life: 0.72, maxLife: 0.72 });
}

function flashCrosshairHit(isHs) {
  if (!crosshairEl) return;
  crosshairEl.style.transform = "translate(-50%, -50%) scale(1.38)";
  crosshairEl.style.filter = isHs ? "drop-shadow(0 0 6px #facc15)" : "drop-shadow(0 0 5px #ef4444)";
  setTimeout(() => {
    crosshairEl.style.transform = "translate(-50%, -50%) scale(1)";
    crosshairEl.style.filter = "";
  }, 110);
}
const decalGeo = new THREE.CircleGeometry(0.085, 8);
const decalMat = new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.72, depthWrite: false });
function spawnDecal(pt, normal) {
  const d = new THREE.Mesh(decalGeo, decalMat);
  d.position.copy(pt).addScaledVector(normal, 0.018);
  d.lookAt(pt.clone().add(normal));
  scene.add(d); decals.push(d);
  if (decals.length > 48) { const old = decals.shift(); scene.remove(old); }
}
let round = 1, scoreCT = 0, scoreT = 0, gameActive = false, roundTransition = false;
let isMultiplayer = false, isHost = false, peer = null, conn = null, netTimer = 0;

function createWeaponLabelSprite(label) {
  const cv = document.createElement("canvas");
  cv.width = 256; cv.height = 64;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
  ctx.fillRect(28, 10, 200, 44);
  ctx.strokeStyle = "rgba(250, 204, 21, 0.85)";
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 10, 200, 44);
  ctx.fillStyle = "#fef08a";
  ctx.font = "bold 28px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 128, 33);
  const tex = new THREE.CanvasTexture(cv);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(0.82, 0.21, 1);
  sp.position.set(0, 0.19, 0);
  return sp;
}

function createHealthBar(weaponName = "") {
  const grp = new THREE.Group();
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.12), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }));
  const fg = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.08), new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide }));
  fg.position.z = 0.01;
  grp.add(bg, fg);
  if (weaponName) grp.add(createWeaponLabelSprite(weaponName));
  grp.position.y = 2.22; grp.userData.fg = fg;
  return grp;
}

function buildEnemyEntity(idx, template, pos, maxHp, speed, isRemote = false) {
  const model = new THREE.Group(); // Zero BoxGeometry characters — real animated GLB attached below!
  const SKIN_THEMES = [
    { shirt: 0x991b1b, pants: 0x111827, vest: 0xf59e0b, headg: 0x0f172a, visor: 0xff2e2e }, // Crimson Striker
    { shirt: 0x0f172a, pants: 0x1e293b, vest: 0x22d3ee, headg: 0x020617, visor: 0x38bdf8 }, // Cyber Shadow
    { shirt: 0x3f6212, pants: 0x1c1917, vest: 0xd97706, headg: 0x14532d, visor: 0xfacc15 }, // Jungle Cobra
    { shirt: 0x581c87, pants: 0x18181b, vest: 0xe879f9, headg: 0x2e1065, visor: 0xf472b6 }, // Neon Viper
    { shirt: 0x1e3a8a, pants: 0x0f172a, vest: 0xfbbf24, headg: 0x172554, visor: 0x60a5fa }, // Royal Tactician
  ];
  const sk = SKIN_THEMES[idx % SKIN_THEMES.length];
  const eWeapon = ENEMY_WEAPONS[(idx + round - 1) % ENEMY_WEAPONS.length];
  const group = new THREE.Group();
  group.add(model);
  const hpBar = createHealthBar(isRemote ? "" : eWeapon.name);
  group.add(hpBar);
  group.add(createContactShadow(0.62));
  // Invisible forgiving hitboxes so shots ALWAYS register accurately!
  const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false });
  const bodyHit = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.48, 0.72), hitMat);
  bodyHit.position.set(0, 0.78, 0);
  bodyHit.userData.enemyIndex = idx;
  bodyHit.userData.isHead = false;
  group.add(bodyHit);
  const headHit = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), hitMat);
  headHit.position.set(0, 1.68, 0);
  headHit.userData.enemyIndex = idx;
  headHit.userData.isHead = true;
  group.add(headHit);
  group.position.copy(pos);
  scene.add(group);

  let legL = null, legR = null, kneeL = null, kneeR = null, upperBody = null, armL = null, armR = null;
  model.traverse((obj) => {
    if (obj.name === "leg_l") legL = obj;
    if (obj.name === "leg_r") legR = obj;
    if (obj.name === "knee_grp_l") kneeL = obj;
    if (obj.name === "knee_grp_r") kneeR = obj;
    if (obj.name === "upper_body") upperBody = obj;
    if (obj.name === "arm_l") armL = obj;
    if (obj.name === "arm_r") armR = obj;
    if (obj.isMesh) {
      obj.userData.enemyIndex = idx;
      if (obj.name.startsWith("head_")) obj.userData.isHead = true;
      if (obj.name === "rifle_body" || obj.name === "rifle_wood") obj.visible = false;
      if (obj.material) {
        const sp = getOperatorSkinPack(idx + round - 1);
        const mn = obj.material.name || "";
        obj.material = obj.material.clone();
        obj.material.envMapIntensity = 0.22;
        if (mn === "shirt") {
          obj.material.map = sp.camo;
          obj.material.color.setHex(sp.shirtTint);
          obj.material.roughness = 0.92; obj.material.metalness = 0.02;
        } else if (mn === "pants") {
          obj.material.map = sp.camo;
          obj.material.color.setHex(sp.pantsTint);
          obj.material.roughness = 0.94; obj.material.metalness = 0.02;
        } else if (mn === "vest" || mn === "pad") {
          obj.material.map = sp.vest;
          obj.material.color.setHex(0xffffff);
          obj.material.roughness = 0.86; obj.material.metalness = 0.06;
        } else if (mn === "headg" || mn === "accent") {
          obj.material.color.setHex(sp.headg);
          obj.material.roughness = 0.82; obj.material.metalness = 0.04;
        } else if (mn === "visor") {
          obj.material.color.setHex(sp.visor);
          obj.material.roughness = 0.22; obj.material.metalness = 0.65;
          obj.material.envMapIntensity = 0.6;
        } else if (mn === "skin") {
          obj.material.color.setHex(sp.skin);
          obj.material.roughness = 0.78; obj.material.metalness = 0.0;
        } else if (mn === "boot" || mn === "glove") {
          obj.material.color.setHex(0x161618);
          obj.material.roughness = 0.82; obj.material.metalness = 0.05;
        }
        obj.material.needsUpdate = true;
      }
    }
  });
  const gunModel = buildEnemyWeaponModel(eWeapon.id);
  const baseArmRX = -1.05;
  const gunBaseZ = 0.26;
  const gunParent = upperBody || model;
  const gunBaseY = upperBody ? 0.28 : 1.24;
  gunModel.position.set(0.20, gunBaseY, gunBaseZ);
  gunModel.rotation.set(0, 0, 0);
  gunParent.add(gunModel);
  if (armR) { armR.rotation.x = baseArmRX; armR.rotation.z = -0.10; }
  if (armL) {
    if (eWeapon.twoHand) { armL.rotation.x = -0.96; armL.rotation.z = 0.52; }
    else { armL.rotation.x = -0.35; armL.rotation.z = 0.0; }
  }

  return attachSoldier({
    id: idx, look: (idx + round) % 6, group, model, hpBar, legL, legR, kneeL, kneeR, upperBody, armL, armR, gunBaseY,
    weapon: eWeapon, gunModel, baseArmRX, gunBaseZ, flashTimer: 0, recoilKick: 0, flinchTimer: 0, stepAccum: 0,
    pos: group.position, targetPos: pos.clone(), targetYaw: 0,
    radius: 0.48, hp: maxHp, maxHp, alive: true, isRemote,
    speed, walkPhase: 0, strafeDir: Math.random() > 0.5 ? 1 : -1,
    strafeTimer: 1.5, shootTimer: 0.9 + Math.random() * 0.9,
  });
}

function clearRoundEntities() {
  for (const e of enemies) scene.remove(e.group);
  enemies = [];
  for (const g of grenades) scene.remove(g.mesh);
  grenades = [];
  for (const d of decals) scene.remove(d);
  decals = [];
}

function startRound() {
  roundTransition = false;
  clearRoundEntities();
  loadStageGeometry(round);

  if (isMultiplayer) {
    if (isHost) {
      player.pos.set(0, activeRealMapMeshes.length ? sampleRealFloorY(0, -14, 6) : 0, activeRealMapMeshes.length ? -14 : -28); player.yaw = Math.PI;
      enemies.push(buildEnemyEntity(0, operatorTemplates[0], new THREE.Vector3(0, 0, 26), 100, 3.0, true));
      dressFriend(enemies[0]);
    } else {
      player.pos.set(0, 0, 26); player.yaw = 0;
      enemies.push(buildEnemyEntity(0, operatorTemplates[5], new THREE.Vector3(0, 0, -28), 100, 3.0, true));
      dressFriend(enemies[0]);
    }
    showBanner(`1 ضد 1 — ${STAGE_THEMES[round - 1].name}`);
  } else {
    const st = STAGE_THEMES[Math.min(round - 1, STAGE_THEMES.length - 1)];
    const df = DIFFICULTIES[selectedDiff] || DIFFICULTIES.med;
    player.pos.set(0, activeRealMapMeshes.length ? sampleRealFloorY(0, -14, 6) : 0, activeRealMapMeshes.length ? -14 : -28); player.yaw = Math.PI;
    for (let i = 0; i < st.count; i++) {
      const tpl = operatorTemplates[(i + round) % operatorTemplates.length];
      const sp = currentSpawns[i % currentSpawns.length].clone();
      sp.x += (Math.random() - 0.5) * 1.6;
      enemies.push(buildEnemyEntity(i, tpl, sp, Math.round(st.hp * df.hpMult), st.speed * df.spdMult, false));
    }
    showBanner(`المرحلة ${round}: ${st.name}`);
  }

  player.vel.set(0, 0, 0); player.pitch = 0; player.hp = 100;
  player.reloading = false; player.firing = false;
  Object.keys(player.magState).forEach((k) => {
    const w = WEAPONS[k];
    player.magState[k] = { ammo: w.mag, reserve: w.reserve };
  });
  updateHUD();
}

function spawnSparks(point, normal, count = 5, color = 0xffd166) {
  const geo = new THREE.BoxGeometry(0.05, 0.05, 0.05);
  const mat = new THREE.MeshBasicMaterial({ color });
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(point);
    const v = normal.clone().multiplyScalar(2.4 + Math.random() * 3.0);
    v.x += (Math.random() - 0.5) * 3.5; v.y += Math.random() * 3.0; v.z += (Math.random() - 0.5) * 3.5;
    scene.add(m); sparks.push({ mesh: m, vel: v, life: 0.25 + Math.random() * 0.15 });
  }
}
function spawnTracer(from, to, color = 0xffe082) {
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([from, to]), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.85 }));
  scene.add(line); tracers.push({ line, life: 0.065 });
}

function throwGrenade() {
  if (!gameActive || player.grenades <= 0) return;
  player.grenades--; audio.playBounce();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshStandardMaterial({ color: 0x3b4d36, roughness: 0.5 }));
  const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, "YXZ"));
  mesh.position.copy(camera.position).addScaledVector(dir, 0.9);
  scene.add(mesh);
  const vel = dir.multiplyScalar(16); vel.y += 4.2;
  grenades.push({ mesh, vel, fuse: 2.0, radius: 0.16 });
  updateHUD();
}

function updateGrenades(dt) {
  for (let i = grenades.length - 1; i >= 0; i--) {
    const g = grenades[i];
    g.fuse -= dt; g.vel.y -= 18 * dt;
    g.mesh.position.addScaledVector(g.vel, dt);
    if (g.mesh.position.y < g.radius) {
      g.mesh.position.y = g.radius;
      if (Math.abs(g.vel.y) > 1.2) { g.vel.y = -g.vel.y * 0.52; g.vel.x *= 0.78; g.vel.z *= 0.78; audio.playBounce(); }
      else { g.vel.y = 0; g.vel.x *= 0.85; g.vel.z *= 0.85; }
    }
    for (const box of MAP_COLLIDERS) {
      if (g.mesh.position.y > box.max.y + g.radius || g.mesh.position.y < box.min.y - g.radius) continue;
      const cx = Math.max(box.min.x, Math.min(g.mesh.position.x, box.max.x));
      const cz = Math.max(box.min.z, Math.min(g.mesh.position.z, box.max.z));
      const dx = g.mesh.position.x - cx, dz = g.mesh.position.z - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq < g.radius * g.radius && dSq > 0.00001) {
        const dist = Math.sqrt(dSq), nx = dx / dist, nz = dz / dist;
        g.mesh.position.x += nx * (g.radius - dist); g.mesh.position.z += nz * (g.radius - dist);
        const dot = g.vel.x * nx + g.vel.z * nz;
        if (dot < 0) { g.vel.x -= 1.65 * dot * nx; g.vel.z -= 1.65 * dot * nz; audio.playBounce(); }
      }
    }
    if (g.fuse <= 0) {
      const pos = g.mesh.position.clone();
      audio.playExplosion(); spawnSparks(pos, new THREE.Vector3(0, 1, 0), 18, 0xff6b00);
      for (const e of enemies) {
        if (!e.alive) continue;
        const d = e.pos.distanceTo(pos);
        if (d < 8.5) {
          const dmg = Math.round((1 - d / 8.5) * 130);
          if (isMultiplayer && e.isRemote) sendNet({ t: "dmg", dmg, hs: false });
          else damageEnemy(e, dmg, false);
        }
      }
      if (player.pos.distanceTo(pos) < 5.5) damagePlayer(Math.round((1 - player.pos.distanceTo(pos) / 5.5) * 35));
      scene.remove(g.mesh); grenades.splice(i, 1);
    }
  }
}

function showHitmarker(isHs) { hitmarkerEl.classList.toggle("hs", isHs); hitmarkerEl.style.opacity = "1"; setTimeout(() => { hitmarkerEl.style.opacity = "0"; }, 120); }
function addKillFeed(text, isHs = false) { const el = document.createElement("div"); el.className = "kill-item" + (isHs ? " hs" : ""); el.textContent = text; killfeedEl.prepend(el); setTimeout(() => el.remove(), 3500); }
function showBanner(msg) { bannerEl.textContent = msg; bannerEl.style.opacity = "1"; setTimeout(() => { bannerEl.style.opacity = "0"; }, 1800); }
function setEnemyHpVisual(e) { const pct = Math.max(0, e.hp / e.maxHp); e.hpBar.userData.fg.scale.x = pct; e.hpBar.userData.fg.position.x = -(1 - pct) * 0.42; }

function damageEnemy(enemy, dmg, isHs) {
  if (!enemy.alive) return;
  enemy.hp -= dmg; enemy.flinchTimer = 0.16;
  setEnemyHpVisual(enemy);
  spawnDamageText(enemy.pos, dmg, isHs);
  flashCrosshairHit(isHs);
  if (enemy.hp <= 0) {
    enemy.alive = false; enemy.group.visible = false;
    if (!isMultiplayer) { myKills++; showBoard(); }
    player.money += isHs ? 600 : 300;
    addKillFeed(isHs ? "رأس قاضية! (+$600)" : "تم القضاء (+$300)", isHs);
    if (!isMultiplayer && enemies.filter((e) => e.alive).length === 0 && !roundTransition) {
      scoreCT++; player.money += 3250; endRound(true);
    }
  }
  updateHUD();
}
function damagePlayer(dmg) {
  if (!gameActive || roundTransition) return;
  player.hp = Math.max(0, player.hp - dmg);
  damageFlashEl.style.opacity = "1"; setTimeout(() => { damageFlashEl.style.opacity = "0"; }, 180);
  if (isMultiplayer) sendNet({ t: "hp", hp: player.hp });
  updateHUD();
  if (player.hp <= 0) {
    if (isMultiplayer) { if (isHost) scoreT++; else scoreCT++; sendNet({ t: "dead" }); friendKills++; showBoard(); endRound(false); }
    else { scoreT++; endRound(false); }
  }
}
function endRound(playerWon) {
  if (roundTransition) return;
  roundTransition = true;
  audio.playRoundWin(playerWon);
  showBanner(playerWon ? "فوز في الساحة! (+$3250)" : "سقطت في المعركة!");
  updateHUD();
  setTimeout(() => {
    if (!isMultiplayer && (round >= STAGE_THEMES.length || (!playerWon && scoreT >= 5))) {
      gameActive = false;
      hudEl.classList.add("hidden"); touchEl.classList.add("hidden"); moneyBtn.classList.add("hidden"); slotBar.classList.add("hidden");
      endScreen.classList.remove("hidden"); document.exitPointerLock?.();
      document.getElementById("end-title").textContent = scoreCT >= scoreT ? "بطل جميع الساحات! 🏆" : "انتهت المعركة";
      document.getElementById("end-sub").textContent = `CT ${scoreCT} - ${scoreT} T`;
    } else {
      if (playerWon || isMultiplayer) round = Math.min(STAGE_THEMES.length, round + 1);
      startRound();
    }
  }, 2000);
}

function reload() {
  const w = curWeapon();
  if (w.isMelee || player.reloading) return;
  const st = ensureMag(w.id);
  if (st.ammo === w.mag || st.reserve <= 0) return;
  player.reloading = true;
  player.reloadTimer = w.reload;
  player.reloadTotal = w.reload;
  audio.playReload();
  updateHUD();
}

function fireShot() {
  const w = curWeapon();
  if (player.reloading || player.fireCooldown > 0) return;

  if (w.isMelee) {
    player.fireCooldown = w.fireRate;
    player.slashTimer = 0.24;
    audio.playBounce();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    raycaster.far = w.range;
    const targets = enemies.filter((e) => e.alive).flatMap((e) => e.group.children.filter((c) => c.userData.isHead !== undefined));
    const hits = raycaster.intersectObjects(targets, true);
    raycaster.far = Infinity;
    if (hits.length > 0) {
      const idx = hits[0].object.userData.enemyIndex;
      if (idx !== undefined) {
        audio.playHit(true); showHitmarker(true);
        const e = enemies[idx];
        if (isMultiplayer && e.isRemote) sendNet({ t: "dmg", dmg: w.damage, hs: false });
        else damageEnemy(e, w.damage, false);
      }
    }
    return;
  }

  const st = ensureMag(w.id);
  if (st.ammo <= 0) { player.fireCooldown = 0.25; audio.playEmpty(); reload(); return; }
  st.ammo--;
  player.fireCooldown = w.fireRate;
  player.recoilPitch += player.ads ? w.recoil * 0.55 : w.recoil;
  player.recoilZ = 0.09;
  audio.playShellClink(); audio.playShot(0.36, w.id === "awp" ? 0.62 : w.id === "deagle" ? 0.78 : 1.0);

  if (muzzleFlash && !player.ads) {
    muzzleFlash.visible = true; muzzleLight.intensity = 3.0;
    setTimeout(() => { if (muzzleFlash) muzzleFlash.visible = false; if (muzzleLight) muzzleLight.intensity = 0; }, 45);
  }
  crosshairEl.style.transform = "translate(-50%, -50%) scale(1.4)";
  setTimeout(() => { crosshairEl.style.transform = "translate(-50%, -50%) scale(1)"; }, 75);

  for (let pellet = 0; pellet < (w.pellets || 1); pellet++) {
  const spread = player.ads ? w.spread * 0.25 : w.spread;
  raycaster.setFromCamera(new THREE.Vector2((Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread), camera);
  raycaster.far = w.range;
  const targets = [...MAP_MESHES, ...enemies.filter((e) => e.alive).flatMap((e) => e.group.children.filter((c) => c.userData.isHead !== undefined))];
  const hits = raycaster.intersectObjects(targets, true);
  raycaster.far = Infinity;

  const muzzleWorld = new THREE.Vector3();
  if (muzzleFlash) muzzleFlash.getWorldPosition(muzzleWorld); else muzzleWorld.copy(camera.position);

  if (hits.length > 0) {
    const hit = hits[0];
    spawnTracer(muzzleWorld, hit.point, 0xffe082);
    if (isMultiplayer) sendNet({ t: "shot", fx: muzzleWorld.x, fy: muzzleWorld.y, fz: muzzleWorld.z, tx: hit.point.x, ty: hit.point.y, tz: hit.point.z });
    const idx = hit.object.userData.enemyIndex;
    if (idx !== undefined) {
      const e = enemies[idx], isHs = Boolean(hit.object.userData.isHead);
      const dmg = Math.round(w.damage * (isHs ? w.hsMult : 1));
      audio.playHit(isHs); showHitmarker(isHs);
      spawnSparks(hit.point, hit.face ? hit.face.normal : new THREE.Vector3(0, 1, 0), isHs ? 12 : 7, isHs ? 0xff1111 : 0xcc1f1a);
      if (isMultiplayer && e.isRemote) sendNet({ t: "dmg", dmg, hs: isHs });
      else damageEnemy(e, dmg, isHs);
    } else if (hit.face) {
      const wn = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
      spawnDecal(hit.point, wn);
      spawnSparks(hit.point, wn, 5, 0xffd166);
    }
  }
  }
  updateHUD();
}

function hasLineOfSight(from, to) {
  const dir = new THREE.Vector3().subVectors(to, from), dist = dir.length();
  dir.normalize(); raycaster.set(from, dir); raycaster.far = dist;
  const hits = raycaster.intersectObjects(MAP_MESHES, false);
  raycaster.far = Infinity; return hits.length === 0;
}

function updateEnemies(dt) {
  const st = STAGE_THEMES[Math.min(round - 1, STAGE_THEMES.length - 1)];
  const df = DIFFICULTIES[selectedDiff] || DIFFICULTIES.med;
  for (const e of enemies) {
    if (!e.alive) continue;
    e.hpBar.lookAt(camera.position);
    if (e.isRemote) {
      const px = e.pos.x, pz = e.pos.z;
      e.pos.lerp(e.targetPos, Math.min(1, dt * 14)); e.model.rotation.y = e.targetYaw;
      const moved = Math.hypot(e.pos.x - px, e.pos.z - pz);
      if (moved > 0.002) {
        e.walkPhase += moved * 3.8; const sw = Math.sin(e.walkPhase) * 0.55;
        if (e.legL) e.legL.rotation.x = -sw; if (e.legR) e.legR.rotation.x = sw;
        if (e.kneeL) e.kneeL.rotation.x = 0.18 + Math.max(0, Math.sin(e.walkPhase + 0.55)) * 0.9;
        if (e.kneeR) e.kneeR.rotation.x = 0.18 + Math.max(0, -Math.sin(e.walkPhase + 0.55)) * 0.9;
      } else {
        if (e.legL) e.legL.rotation.x *= 0.85; if (e.legR) e.legR.rotation.x *= 0.85;
        if (e.kneeL) e.kneeL.rotation.x *= 0.85; if (e.kneeR) e.kneeR.rotation.x *= 0.85;
      }
      continue;
    }

    const toP = new THREE.Vector3().subVectors(player.pos, e.pos); toP.y = 0;
    const dist = toP.length(), dir = toP.clone().normalize();
    const aimYaw = Math.atan2(dir.x, dir.z);

    const px = e.pos.x, pz = e.pos.z;
    e.strafeTimer -= dt;
    if (e.strafeTimer <= 0) { e.strafeDir *= -1; e.strafeTimer = 1.4 + Math.random() * 1.8; }

    const mv = new THREE.Vector3();
    if (dist > 11) mv.add(dir); else if (dist < 6.5) mv.addScaledVector(dir, -0.7);
    mv.addScaledVector(new THREE.Vector3(-dir.z, 0, dir.x), e.strafeDir * 0.72);
    if (mv.lengthSq() > 0.01) mv.normalize();
    e.pos.x += mv.x * e.speed * dt; e.pos.z += mv.z * e.speed * dt; resolveEntityCollisions(e.pos, e.radius, true);
    if (activeRealMapMeshes.length) {
      moveOnMap(e.pos, px, pz, e.radius);
      const gy = groundStep(e.pos.x, e.pos.z, e.pos.y);
      if (gy !== null) e.pos.y += (gy - e.pos.y) * Math.min(1, dt * 14);
    }

    const moved = Math.hypot(e.pos.x - px, e.pos.z - pz);
    const moving = moved > 0.002;
    if (moving) {
      e.walkPhase += moved * 4.8;
      e.stepAccum += moved;
      if (e.stepAccum >= 1.45) {
        e.stepAccum = 0;
        spawnFootDust(e.pos.x, e.pos.z);
        audio.playEnemyStep(dist);
      }
    }
    const ph = e.walkPhase;
    const sw = moving ? Math.sin(ph) : 0;

    // Angle legs toward travel direction (shows dynamic 3/4 CS 1.6 running silhouette!)
    // while upper_body twists smoothly back to keep rifle aimed straight at player!
    let targetBodyYaw = aimYaw;
    if (moving) {
      const moveYaw = Math.atan2(mv.x, mv.z);
      let delta = moveYaw - aimYaw;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      delta = Math.max(-0.95, Math.min(0.95, delta));
      targetBodyYaw = aimYaw + delta * 0.72;
    }
    let yawDiff = targetBodyYaw - e.model.rotation.y;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    e.model.rotation.y += yawDiff * Math.min(1, dt * 8);

    let aimTwist = aimYaw - e.model.rotation.y;
    while (aimTwist > Math.PI) aimTwist -= Math.PI * 2;
    while (aimTwist < -Math.PI) aimTwist += Math.PI * 2;
    aimTwist = Math.max(-0.95, Math.min(0.95, aimTwist));

    // Grounded CS 1.6 combat stride: NO floating up! Boots stay planted on gravel shadow
    if (moving) {
      if (e.legL) e.legL.rotation.x = -sw * 0.82;
      if (e.legR) e.legR.rotation.x = sw * 0.82;
      if (e.kneeL) e.kneeL.rotation.x = 0.24 + Math.max(0, Math.sin(ph + 0.5)) * 1.12;
      if (e.kneeR) e.kneeR.rotation.x = 0.24 + Math.max(0, -Math.sin(ph + 0.5)) * 1.12;
      e.model.position.y = -0.02 - Math.abs(Math.cos(ph)) * 0.045;
      if (e.upperBody) {
        e.upperBody.rotation.x = 0.22 - (e.flinchTimer > 0 ? 0.34 : 0);
        e.upperBody.rotation.y = aimTwist + sw * 0.08;
      }
    } else {
      if (e.legL) e.legL.rotation.x *= 0.85;
      if (e.legR) e.legR.rotation.x *= 0.85;
      if (e.kneeL) e.kneeL.rotation.x *= 0.85;
      if (e.kneeR) e.kneeR.rotation.x *= 0.85;
      const breath = Math.sin(performance.now() * 0.004 + e.id) * 0.012;
      e.model.position.y += (breath - e.model.position.y) * 0.15;
      if (e.upperBody) {
        const targetX = 0.08 - (e.flinchTimer > 0 ? 0.32 : 0) + breath * 1.4;
        e.upperBody.rotation.x += (targetX - e.upperBody.rotation.x) * 0.18;
        e.upperBody.rotation.y += (aimTwist - e.upperBody.rotation.y) * 0.18;
      }
    }
    if (e.flinchTimer > 0) e.flinchTimer -= dt;

    // Keep gun aimed horizontally forward, tucked into right shoulder, with recoil kick
    e.recoilKick *= Math.pow(0.01, dt);
    if (e.flashTimer > 0) {
      e.flashTimer -= dt;
      if (e.flashTimer <= 0 && e.gunModel.userData.flash) e.gunModel.userData.flash.visible = false;
    }
    const leanComp = e.upperBody ? -e.upperBody.rotation.x : 0;
    e.gunModel.position.set(0.20, e.gunBaseY + sw * 0.012, e.gunBaseZ - e.recoilKick * 0.13);
    e.gunModel.rotation.set(leanComp - e.recoilKick * 0.28, 0, 0);
    if (e.armR) {
      e.armR.rotation.x = e.baseArmRX + leanComp * 0.4 + sw * 0.04 - e.recoilKick * 0.30;
      e.armR.rotation.z = -0.10;
    }
    if (e.armL) {
      if (e.weapon.twoHand) { e.armL.rotation.x = -0.96 + leanComp * 0.4 + sw * 0.04; e.armL.rotation.z = 0.52; }
      else { e.armL.rotation.x = -0.35 - sw * 0.28; e.armL.rotation.z = 0.0; }
    }

    e.shootTimer -= dt;
    if (e.shootTimer <= 0 && dist < e.weapon.range) {
      const from = new THREE.Vector3();
      if (e.gunModel.userData.muzzle) e.gunModel.userData.muzzle.getWorldPosition(from);
      else from.set(e.pos.x, 1.48, e.pos.z);
      const to = new THREE.Vector3(player.pos.x, player.smoothEyeY - 0.1, player.pos.z);
      if (hasLineOfSight(from, to)) {
        e.shootTimer = Math.max(0.32, e.weapon.fireRate - round * 0.03) + Math.random() * 0.38;
        e.recoilKick = e.weapon.id === "awp" || e.weapon.id === "shotgun" ? 0.24 : 0.12;
        if (e.gunModel.userData.flash) {
          e.gunModel.userData.flash.visible = true;
          e.gunModel.userData.flash.rotation.z = Math.random() * Math.PI;
          e.flashTimer = 0.075;
        }
        enemyMuzzleLight.position.copy(from);
        enemyMuzzleLight.color.setHex(e.weapon.flashColor || 0xffa726);
        enemyMuzzleLight.intensity = 4.2;
        enemyMuzzleLightLife = 0.065;
        audio.playEnemyShot(dist, e.weapon.id);
        spawnTracer(from, to, e.weapon.tracer);
        const hitChance = Math.min(0.88, st.acc * df.accMult * e.weapon.accMult);
        if (Math.random() < hitChance) damagePlayer(Math.round((e.weapon.damage + Math.floor(round * 0.6)) * df.dmgMult));
      } else e.shootTimer = 0.35;
    }
  }
}

// --- PeerJS 1v1 ---
function genRoomCode() { const c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let s = ""; for (let i = 0; i < 5; i++) s += c[Math.floor(Math.random() * c.length)]; return s; }
startBtn.addEventListener("click", () => { myKills = 0; showBoard(); });
menuBtn.addEventListener("click", () => board(""));
function sendNet(obj) { if (conn && conn.open) conn.send(obj); }
function setupConnection(c) {
  conn = c;
  conn.on("open", () => {
    mpStatusEl.textContent = "تم الاتصال! جاري بدء المباراة...";
    setTimeout(() => {
      mpScreen.classList.add("hidden"); startScreen.classList.add("hidden");
      hudEl.classList.remove("hidden"); touchEl.classList.remove("hidden"); moneyBtn.classList.remove("hidden"); settingsBtn.classList.remove("hidden"); slotBar.classList.remove("hidden");
      isMultiplayer = true; round = selectedStage; scoreCT = 0; scoreT = 0; gameActive = true;
      myKills = 0; friendKills = 0;
      startRound();
      showBoard();
      sendNet({ t: "hello", name: myName(), look: selectedCharIdx });
    }, 500);
  });
  conn.on("data", (msg) => {
    const r = enemies[0];
    if (msg.t === "hello") {
      friendName = String(msg.name).slice(0, 12); friendLook = Number(msg.look) || 0;
      dressFriend(r); showBoard(); return;
    }
    if (msg.t === "pos" && r) { r.targetPos.set(msg.x, msg.y, msg.z); r.targetYaw = msg.yaw; }
    else if (msg.t === "shot") { audio.playEnemyShot(10); spawnTracer(new THREE.Vector3(msg.fx, msg.fy, msg.fz), new THREE.Vector3(msg.tx, msg.ty, msg.tz), 0xff7b72); }
    else if (msg.t === "dmg") damagePlayer(msg.dmg);
    else if (msg.t === "hp" && r) { r.hp = msg.hp; setEnemyHpVisual(r); }
    else if (msg.t === "dead" && r) { r.alive = false; r.group.visible = false; myKills++; showBoard(); if (isHost) scoreCT++; else scoreT++; addKillFeed(`قضيت على ${friendName}!`, true); endRound(true); }
  });
}
btnHost.onclick = () => {
  audio.unlock(); if (!window.Peer) { mpStatusEl.textContent = "مكتبة PeerJS غير متاحة"; return; }
  const code = genRoomCode(); isHost = true; hostArea.classList.remove("hidden"); roomCodeEl.textContent = code;
  mpStatusEl.textContent = "جاري إنشاء الغرفة..."; peer?.destroy(); peer = new Peer("cs16-" + code);
  peer.on("open", () => { mpStatusEl.textContent = "أرسل الكود لصديقك..."; });
  peer.on("connection", setupConnection);
};
btnJoin.onclick = () => {
  audio.unlock(); const code = joinInput.value.trim().toUpperCase();
  if (code.length < 4 || !window.Peer) return;
  isHost = false; mpStatusEl.textContent = "جاري الاتصال..."; peer?.destroy(); peer = new Peer();
  peer.on("open", () => setupConnection(peer.connect("cs16-" + code)));
};
btnCopyCode.onclick = () => { navigator.clipboard?.writeText(roomCodeEl.textContent); btnCopyCode.textContent = "تم النسخ ✓"; setTimeout(() => { btnCopyCode.textContent = "نسخ الكود"; }, 1200); };
mpOpenBtn.onclick = () => { startScreen.classList.add("hidden"); mpScreen.classList.remove("hidden"); };
btnMpBack.onclick = () => { mpScreen.classList.add("hidden"); startScreen.classList.remove("hidden"); };

// --- HUD & Radar ---
function updateHUD() {
  scoreCtEl.textContent = scoreCT; scoreTEl.textContent = scoreT;
  roundNumEl.textContent = isMultiplayer ? round : `${round}/${STAGE_THEMES.length}`;
  enemiesLeftEl.textContent = isMultiplayer ? "1v1" : enemies.filter((e) => e.alive).length;
  hpValEl.textContent = `♥ ${player.hp}`; hpValEl.style.color = player.hp > 40 ? "#4ade80" : "#ef4444";
  const w = curWeapon();
  if (w.isMelee) ammoValEl.textContent = w.name;
  else {
    const st = ensureMag(w.id);
    ammoValEl.textContent = player.reloading ? "تعبئة..." : `${w.name} ${st.ammo}/${st.reserve}`;
  }
  grenadeValEl.textContent = `💣 ${player.grenades}`;
  moneyBtn.textContent = `🛒 متجر $${player.money}`;
}
function drawRadar() {
  const w = radarCanvas.width, h = radarCanvas.height, cx = w / 2, cy = h / 2, scale = 1.25;
  radarCtx.clearRect(0, 0, w, h);
  radarCtx.strokeStyle = "rgba(110,231,183,0.22)"; radarCtx.lineWidth = 1;
  radarCtx.beginPath(); radarCtx.arc(cx, cy, 26, 0, Math.PI * 2);
  radarCtx.moveTo(cx, 0); radarCtx.lineTo(cx, h); radarCtx.moveTo(0, cy); radarCtx.lineTo(w, cy); radarCtx.stroke();
  const sy = Math.sin(player.yaw), cyw = Math.cos(player.yaw);
  for (const e of enemies) {
    if (!e.alive) continue;
    const dx = e.pos.x - player.pos.x, dz = e.pos.z - player.pos.z;
    radarCtx.fillStyle = "#f85149";
    radarCtx.beginPath(); radarCtx.arc(cx + (dx * cyw - dz * sy) * scale, cy + (dx * sy + dz * cyw) * scale, 3.2, 0, Math.PI * 2); radarCtx.fill();
  }
  radarCtx.fillStyle = "#60a5fa";
  radarCtx.beginPath(); radarCtx.moveTo(cx, cy - 5); radarCtx.lineTo(cx - 4, cy + 4); radarCtx.lineTo(cx + 4, cy + 4); radarCtx.closePath(); radarCtx.fill();
}

// --- Adaptive FPS ---
let fpsFrames = 0, fpsTimer = 0;
function updateAdaptiveQuality(dt) {
  fpsFrames++; fpsTimer += dt;
  if (fpsTimer >= 1.0) {
    const fps = Math.round(fpsFrames / fpsTimer);
    fpsFrames = 0; fpsTimer = 0;
    fpsBadge.textContent = `${fps} FPS · v28.3`;
    if (fps < 36 && qualityLevel > 0) { qualityLevel--; renderer.setPixelRatio(0.9); renderer.setSize(window.innerWidth, window.innerHeight); }
  }
}

// --- Controls ---
const keys = {}, joy = { active: false, id: null, startX: 0, startY: 0, dx: 0, dy: 0 }, lookTouch = { active: false, id: null, lastX: 0, lastY: 0 };
const joyStickEl = document.getElementById("joy-stick"), joyZone = document.getElementById("joy-zone"), lookZone = document.getElementById("look-zone");

joyZone.addEventListener("touchstart", (e) => { audio.unlock(); if (joy.active) return; const t = e.changedTouches[0]; joy.active = true; joy.id = t.identifier; joy.startX = t.clientX; joy.startY = t.clientY; }, { passive: true });
joyZone.addEventListener("touchmove", (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier !== joy.id) continue;
    let dx = t.clientX - joy.startX, dy = t.clientY - joy.startY;
    const maxR = 44, len = Math.hypot(dx, dy);
    if (len > maxR) { dx = (dx / len) * maxR; dy = (dy / len) * maxR; }
    joy.dx = dx / maxR; joy.dy = dy / maxR; joyStickEl.style.transform = `translate(${dx}px, ${dy}px)`;
  }
}, { passive: true });
function endJoy(e) { for (const t of e.changedTouches) if (t.identifier === joy.id) { joy.active = false; joy.dx = 0; joy.dy = 0; joyStickEl.style.transform = "translate(0,0)"; } }
joyZone.addEventListener("touchend", endJoy, { passive: true }); joyZone.addEventListener("touchcancel", endJoy, { passive: true });

lookZone.addEventListener("touchstart", (e) => { audio.unlock(); if (lookTouch.active) return; const t = e.changedTouches[0]; lookTouch.active = true; lookTouch.id = t.identifier; lookTouch.lastX = t.clientX; lookTouch.lastY = t.clientY; }, { passive: true });
lookZone.addEventListener("touchmove", (e) => {
  const sens = player.ads ? 0.0018 : 0.0044;
  for (const t of e.changedTouches) {
    if (t.identifier !== lookTouch.id) continue;
    player.yaw -= (t.clientX - lookTouch.lastX) * sens;
    player.pitch = Math.max(-1.25, Math.min(1.25, player.pitch - (t.clientY - lookTouch.lastY) * sens));
    lookTouch.lastX = t.clientX; lookTouch.lastY = t.clientY;
  }
}, { passive: true });
function endLook(e) { for (const t of e.changedTouches) if (t.identifier === lookTouch.id) lookTouch.active = false; }
lookZone.addEventListener("touchend", endLook, { passive: true }); lookZone.addEventListener("touchcancel", endLook, { passive: true });

const btnFire = document.getElementById("btn-fire");
const fireTouch = { active: false, id: null, lastX: 0, lastY: 0 };
btnFire.addEventListener("touchstart", (e) => {
  e.preventDefault();
  audio.unlock();
  const t = e.changedTouches[0];
  fireTouch.active = true;
  fireTouch.id = t.identifier;
  fireTouch.lastX = t.clientX;
  fireTouch.lastY = t.clientY;
  player.firing = true;
}, { passive: false });
btnFire.addEventListener("touchmove", (e) => {
  e.preventDefault();
  if (!fireTouch.active) return;
  const sens = player.ads ? 0.0020 : 0.0046;
  for (const t of e.changedTouches) {
    if (t.identifier !== fireTouch.id) continue;
    const dx = t.clientX - fireTouch.lastX;
    const dy = t.clientY - fireTouch.lastY;
    player.yaw -= dx * sens;
    player.pitch = Math.max(-1.25, Math.min(1.25, player.pitch - dy * sens));
    fireTouch.lastX = t.clientX;
    fireTouch.lastY = t.clientY;
  }
}, { passive: false });
function endFire(e) {
  for (const t of e.changedTouches) {
    if (t.identifier === fireTouch.id) {
      fireTouch.active = false;
      player.firing = false;
    }
  }
}
btnFire.addEventListener("touchend", endFire);
btnFire.addEventListener("touchcancel", endFire);
document.getElementById("btn-jump").addEventListener("touchstart", (e) => { e.preventDefault(); if (player.grounded) { player.vel.y = 7.4; player.grounded = false; } });
document.getElementById("btn-reload").addEventListener("touchstart", (e) => { e.preventDefault(); reload(); });
document.getElementById("btn-ads").addEventListener("touchstart", (e) => {
  e.preventDefault();
  player.ads = !player.ads;
  const isSniper = curWeapon().id === "awp";
  scopeOverlay.classList.toggle("hidden", !(player.ads && isSniper));
  crosshairEl.classList.toggle("hidden", player.ads && isSniper);
});
document.getElementById("btn-grenade").addEventListener("touchstart", (e) => { e.preventDefault(); throwGrenade(); });

window.addEventListener("keydown", (e) => {
  keys[e.code] = true;
  if (e.code === "KeyR") reload();
  if (e.code === "KeyG") throwGrenade();
  if (e.code === "Digit1") equipSlot("pistol");
  if (e.code === "Digit2") equipSlot("pistol");
  if (e.code === "Digit3") equipSlot("melee");
  if (e.code === "KeyB") moneyBtn.click();
  if (e.code === "Space" && player.grounded && gameActive) { player.vel.y = 7.4; player.grounded = false; }
});
window.addEventListener("keyup", (e) => { keys[e.code] = false; });
canvas.addEventListener("mousedown", (e) => { if (!gameActive || !shopScreen.classList.contains("hidden")) return; audio.unlock(); if (document.pointerLockElement !== canvas) canvas.requestPointerLock?.(); if (e.button === 0) player.firing = true; });
window.addEventListener("mouseup", (e) => { if (e.button === 0) player.firing = false; });
window.addEventListener("mousemove", (e) => {
  if (document.pointerLockElement !== canvas) return;
  const sens = (player.ads ? 0.0013 : 0.0026) * lookSensMult;
  player.yaw -= e.movementX * sens;
  player.pitch = Math.max(-1.25, Math.min(1.25, player.pitch - e.movementY * sens));
});

function beginSolo() {
  audio.unlock(); audio.playIntroSting(); isMultiplayer = false;
  startScreen.classList.add("hidden"); endScreen.classList.add("hidden");
  hudEl.classList.remove("hidden"); touchEl.classList.remove("hidden"); moneyBtn.classList.remove("hidden"); settingsBtn.classList.remove("hidden"); slotBar.classList.remove("hidden");
  round = selectedStage; scoreCT = 0; scoreT = 0; gameActive = true;
  startRound();
}
startBtn.onclick = beginSolo;
restartBtn.onclick = () => { if (isMultiplayer) { endScreen.classList.add("hidden"); startRound(); } else { selectedStage = round; beginSolo(); } };
menuBtn.onclick = () => { endScreen.classList.add("hidden"); startScreen.classList.remove("hidden"); moneyBtn.classList.add("hidden"); settingsBtn.classList.add("hidden"); slotBar.classList.add("hidden"); hudEl.classList.add("hidden"); touchEl.classList.add("hidden"); };

window.addEventListener("resize", () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });



// --- Crouch Button & Keyboard Toggle (C / Ctrl) ---
const btnCrouch = document.getElementById("btn-crouch");
function setCrouch(state) {
  player.crouching = !!state;
  if (btnCrouch) btnCrouch.classList.toggle("active", player.crouching);
}
if (btnCrouch) {
  const toggleCrouch = (e) => { e.preventDefault(); setCrouch(!player.crouching); };
  btnCrouch.addEventListener("touchstart", toggleCrouch, { passive: false });
  btnCrouch.addEventListener("mousedown", toggleCrouch);
}
window.addEventListener("keydown", (e) => {
  if ((e.code === "KeyC" || e.code === "ControlLeft") && !e.repeat) setCrouch(!player.crouching);
});
// --- Settings Modal (Audio, Game Speed, Sensitivity, Exit) ---
settingsBtn.onclick = () => {
  audio.unlock();
  player.firing = false;
  settingsScreen.classList.remove("hidden");
  document.exitPointerLock?.();
};
settingsResume.onclick = () => {
  settingsScreen.classList.add("hidden");
};
settingsExit.onclick = () => {
  settingsScreen.classList.add("hidden");
  gameActive = false;
  player.firing = false;
  clearRoundEntities();
  document.exitPointerLock?.();
  hudEl.classList.add("hidden");
  touchEl.classList.add("hidden");
  moneyBtn.classList.add("hidden");
  settingsBtn.classList.add("hidden");
  slotBar.classList.add("hidden");
  scopeOverlay.classList.add("hidden");
  endScreen.classList.add("hidden");
  startScreen.classList.remove("hidden");
};
volSlider.oninput = () => {
  const v = Number(volSlider.value);
  volVal.textContent = v + "%";
  audio.unlock();
  audio.setVolume(v / 100);
  if (v > 0 && audio.muted) {
    audio.setMuted(false);
    btnMute.textContent = "🔊 مفعّل";
  }
};
btnMute.onclick = () => {
  audio.unlock();
  const nextMuted = !audio.muted;
  audio.setMuted(nextMuted);
  btnMute.textContent = nextMuted ? "🔇 مكتوم" : "🔊 مفعّل";
};
document.querySelectorAll("#speed-row .speed-btn").forEach((b) => {
  b.onclick = () => {
    gameSpeed = parseFloat(b.dataset.speed) || 1.0;
    document.querySelectorAll("#speed-row .speed-btn").forEach((x) => x.classList.remove("active"));
    b.classList.add("active");
  };
});
sensSlider.oninput = () => {
  lookSensMult = parseFloat(sensSlider.value) || 1.0;
  sensVal.textContent = lookSensMult.toFixed(1) + "×";
};

// --- Main Loop ---
let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  updateAdaptiveQuality(dt);

  if (gameActive && shopScreen.classList.contains("hidden") && settingsScreen.classList.contains("hidden")) {
    const gdt = dt * gameSpeed;
    let moveX = joy.dx, moveZ = joy.dy;
    if (keys["KeyW"] || keys["ArrowUp"]) moveZ -= 1;
    if (keys["KeyS"] || keys["ArrowDown"]) moveZ += 1;
    if (keys["KeyA"] || keys["ArrowLeft"]) moveX -= 1;
    if (keys["KeyD"] || keys["ArrowRight"]) moveX += 1;
    const len = Math.hypot(moveX, moveZ); if (len > 1) { moveX /= len; moveZ /= len; }

    const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    const speed = player.crouching ? 3.2 : (player.ads ? 3.8 : 5.8);

    const px = player.pos.x, pz = player.pos.z;
    const targetVx = (forward.x * -moveZ + right.x * moveX) * speed;
    const targetVz = (forward.z * -moveZ + right.z * moveX) * speed;
    const accel = Math.min(1, dt * 14);
    player.vel.x += (targetVx - player.vel.x) * accel;
    player.vel.z += (targetVz - player.vel.z) * accel;
    player.pos.x += player.vel.x * gdt;
    player.pos.z += player.vel.z * gdt;
    player.vel.y -= 19.5 * dt; player.pos.y += player.vel.y * dt;
    if (activeRealMapMeshes.length) if (lastSafe.distanceTo(player.pos) < 2) moveOnMap(player.pos, lastSafe.x, lastSafe.z, player.radius);
    lastSafe.copy(player.pos);
    const floorY = activeRealMapMeshes.length ? (groundStep(player.pos.x, player.pos.z, player.pos.y) ?? player.pos.y) : 0;
    if (player.pos.y <= floorY) { player.pos.y = floorY; player.vel.y = 0; player.grounded = true; }

    resolveEntityCollisions(player.pos, player.radius, false);
    separateActors();

    const moved = Math.hypot(player.pos.x - px, player.pos.z - pz);
    if (player.grounded && moved > 0.004) {
      player.bobPhase += moved * 2.4; player.stepDist += moved;
      if (player.stepDist >= 2.2) { player.stepDist = 0; audio.playFootstep(); }
    }

    player.recoilPitch *= Math.pow(0.015, dt); player.recoilZ *= Math.pow(0.005, dt);
    const targetEye = player.pos.y + (player.crouching ? 0.90 : player.eyeHeight) + (player.grounded ? Math.sin(player.bobPhase) * (player.crouching ? 0.015 : 0.032) : 0);
    player.smoothEyeY += (targetEye - player.smoothEyeY) * Math.min(1, dt * 16);

    camera.position.set(player.pos.x, player.smoothEyeY, player.pos.z);
    camera.rotation.order = "YXZ"; camera.rotation.y = player.yaw; camera.rotation.x = player.pitch + player.recoilPitch;

    const w = curWeapon();
    const targetFov = player.ads ? w.adsFov : 72;
    if (Math.abs(camera.fov - targetFov) > 0.1) { camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 14); camera.updateProjectionMatrix(); }

    // Realistic animated reload + melee slash + weapon bob
    let relRotX = 0, relRotZ = 0, relY = 0;
    if (player.reloading) {
      player.reloadTimer -= dt;
      const p = 1 - Math.max(0, player.reloadTimer / player.reloadTotal); // 0 -> 1
      const dip = Math.sin(p * Math.PI);
      relRotX = -dip * 0.65;
      relRotZ = dip * 0.55;
      relY = -dip * 0.22;
      if (player.reloadTimer <= 0) {
        const st = ensureMag(w.id);
        const take = Math.min(w.mag - st.ammo, st.reserve);
        st.ammo += take; st.reserve -= take;
        player.reloading = false; updateHUD();
      }
    }
    let slashZ = 0, slashRotY = 0;
    if (player.slashTimer > 0) {
      player.slashTimer -= dt;
      const sp = Math.sin((player.slashTimer / 0.24) * Math.PI);
      slashZ = -sp * 0.26;
      slashRotY = sp * 0.85;
    }

    viewmodel.visible = !(player.ads && w.id === "awp");
    viewmodel.position.x = Math.cos(player.bobPhase * 0.5) * 0.012 + (player.ads ? -0.14 : 0);
    viewmodel.position.y = Math.abs(Math.sin(player.bobPhase * 0.5)) * 0.01 + relY;
    viewmodel.position.z = player.recoilZ + slashZ;
    viewmodel.rotation.x = player.recoilPitch * 1.5 + relRotX;
    viewmodel.rotation.y = slashRotY;
    viewmodel.rotation.z = relRotZ;

    if (player.fireCooldown > 0) player.fireCooldown -= dt;
    if (!player.reloading && player.firing) fireShot();

    if (isMultiplayer) {
      netTimer += dt;
      if (netTimer >= 0.05) { netTimer = 0; sendNet({ t: "pos", x: player.pos.x, y: player.pos.y, z: player.pos.z, yaw: player.yaw + Math.PI }); }
    }
    if (!roundTransition) { updateEnemies(gdt); enemies.forEach((e) => updateSoldier(e, gdt)); }
    updateGrenades(dt); drawRadar();
  }

  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i]; s.life -= dt; s.vel.y -= 12 * dt; s.mesh.position.addScaledVector(s.vel, dt);
    if (s.life <= 0) { scene.remove(s.mesh); sparks.splice(i, 1); }
  }
  for (let i = tracers.length - 1; i >= 0; i--) {
    const tr = tracers[i]; tr.life -= dt;
    if (tr.life <= 0) { scene.remove(tr.line); tr.line.geometry.dispose(); tracers.splice(i, 1); }
  }
  if (enemyMuzzleLightLife > 0) {
    enemyMuzzleLightLife -= dt;
    if (enemyMuzzleLightLife <= 0) enemyMuzzleLight.intensity = 0;
  }
  for (let i = dustPuffs.length - 1; i >= 0; i--) {
    const p = dustPuffs[i]; p.life -= dt;
    p.mesh.position.y += dt * 0.45;
    p.mesh.scale.addScalar(dt * 1.4);
    p.mesh.material.opacity = Math.max(0, (p.life / p.maxLife) * 0.38);
    if (p.life <= 0) { scene.remove(p.mesh); p.mesh.material.dispose(); dustPuffs.splice(i, 1); }
  }
  for (let i = dmgTexts.length - 1; i >= 0; i--) {
    const d = dmgTexts[i]; d.life -= dt;
    d.sp.position.y += dt * 1.15;
    d.sp.material.opacity = Math.max(0, d.life / d.maxLife);
    if (d.life <= 0) { scene.remove(d.sp); d.sp.material.map.dispose(); d.sp.material.dispose(); dmgTexts.splice(i, 1); }
  }
  dustMotes.rotation.y += dt * 0.018;
  renderer.render(scene, camera);
}

initAssets();
requestAnimationFrame(animate);
