import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

export const TILE = 16;
export const WORLD_W = 100;
export const WORLD_H = 80;

export const weapons = [
  { id: "rustfang", name: "Rustfang", damage: 28, reach: 3, cooldown: 350, stamina: 15, color: 0xd1c092, type: "sword", desc: "A warden's straight sword. Balanced." },
  { id: "cleaver", name: "Grave Cleaver", damage: 48, reach: 3.5, cooldown: 670, stamina: 25, color: 0xbe8b6c, type: "heavy", desc: "Heavy blade. High impact, slow." },
  { id: "spear", name: "Thorn Spear", damage: 21, reach: 5, cooldown: 280, stamina: 12, color: 0xc5cf9b, type: "spear", desc: "Long reach. Quick strikes." },
  { id: "dagger", name: "Shadow Dagger", damage: 16, reach: 2.5, cooldown: 180, stamina: 8, color: 0xb8a8c8, type: "dagger", desc: "Fast, short range. High crit chance." },
  { id: "hammer", name: "Mournful Hammer", damage: 62, reach: 3, cooldown: 900, stamina: 35, color: 0xc8a070, type: "heavy", desc: "Crushing blows. Stuns enemies." },
  { id: "bow", name: "Ashen Longbow", damage: 35, reach: 20, cooldown: 500, stamina: 18, color: 0xa8b890, type: "ranged", desc: "Ranged. Hold to charge." }
];

export const skills = [
  { id: "vitality", name: "Vitality", maxRank: 5, cost: [1,2,3,4,5], effect: (rank) => ({ maxHealth: rank * 12 }), desc: "Increase maximum health by 12 per rank." },
  { id: "endurance", name: "Endurance", maxRank: 5, cost: [1,2,3,4,5], effect: (rank) => ({ maxStamina: rank * 8, staminaRegen: rank * 1.5 }), desc: "Increase stamina and regeneration." },
  { id: "strength", name: "Strength", maxRank: 5, cost: [1,2,3,4,5], effect: (rank) => ({ damageMult: 1 + rank * 0.08 }), desc: "Increase all damage by 8% per rank." },
  { id: "agility", name: "Agility", maxRank: 5, cost: [1,2,3,4,5], effect: (rank) => ({ moveSpeed: 1 + rank * 0.05, rollDist: 1 + rank * 0.1 }), desc: "Increase movement and roll distance." },
  { id: "soulSiphon", name: "Soul Siphon", maxRank: 3, cost: [2,3,4], effect: (rank) => ({ soulGain: rank, healOnKill: rank * 2 }), desc: "Gain extra souls and heal on kill." },
  { id: "parryMaster", name: "Parry Master", maxRank: 3, cost: [2,3,4], effect: (rank) => ({ blockReduction: 0.18 + rank * 0.07, parryWindow: 80 + rank * 40 }), desc: "Better blocking. Chance to parry." },
  { id: "criticalEye", name: "Critical Eye", maxRank: 3, cost: [2,3,4], effect: (rank) => ({ critChance: rank * 0.1, critMult: 1.5 + rank * 0.25 }), desc: "Chance for critical hits." },
  { id: "ashenWalk", name: "Ashen Walk", maxRank: 1, cost: [5], effect: () => ({ dashAbility: true }), desc: "Unlock dash (double-tap move)." }
];

function hash(x, y) {
  let n = Math.imul(x ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(y ^ 0xc2b2ae35, 0x27d4eb2f);
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
}
function noise2d(x, y) {
  // Simple 2D noise using hash for terrain variation
  const n1 = hash(Math.floor(x), Math.floor(y));
  const n2 = hash(Math.floor(x) + 1, Math.floor(y));
  const n3 = hash(Math.floor(x), Math.floor(y) + 1);
  const n4 = hash(Math.floor(x) + 1, Math.floor(y) + 1);
  const fx = x - Math.floor(x);
  const fy = y - Math.floor(y);
  const interpolate = (a, b) => a * (1 - fy) + b * fy;
  return n1 * (1 - fx) * (1 - fy) + n2 * fx * (1 - fy) + n3 * (1 - fx) * fy + n4 * fx * fy;
}
function inRect(x, y, rx, ry, rw, rh) { return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh; }

function terrainAt(tx, ty, area) {
  if (area === "dungeon") {
    if (tx < 7 || ty < 6 || tx > 92 || ty > 74) return { type: "wall", height: 3 };
    if ((tx === 26 || tx === 74) && ty > 12 && ty < 67) return { type: "wall", height: 3 };
    if (ty === 17 && tx > 26 && tx < 74) return { type: "wall", height: 3 };
    if (ty === 57 && tx > 26 && tx < 74 && (tx < 48 || tx > 52)) return { type: "wall", height: 3 };
    if (inRect(tx, ty, 15, 23, 3, 3) || inRect(tx, ty, 81, 47, 3, 3)) return { type: "pillar", height: 3 };
    if (hash(tx, ty) > .975) return { type: "crack", height: 0.5 };
    return { type: "stone", height: 1 + noise2d(tx * 0.1, ty * 0.1) * 0.5 };
  }
  if (area === "archives") {
    if (tx < 5 || ty < 5 || tx > 94 || ty > 75) return { type: "wall", height: 3 };
    if ((tx === 20 || tx === 79) && ty > 10 && ty < 70) return { type: "wall", height: 3 };
    if (ty === 15 && tx > 20 && tx < 80) return { type: "wall", height: 3 };
    if (ty === 60 && tx > 20 && tx < 80 && (tx < 48 || tx > 52)) return { type: "wall", height: 3 };
    if (inRect(tx, ty, 12, 25, 4, 4) || inRect(tx, ty, 84, 50, 4, 4) || inRect(tx, ty, 48, 38, 4, 4)) return { type: "bookshelf", height: 2 };
    if (hash(tx, ty) > .985) return { type: "rune", height: 0 };
    return { type: "archive_floor", height: 0.2 };
  }
  if (tx < 1 || ty < 1 || tx >= WORLD_W - 1 || ty >= WORLD_H - 1) return { type: "water", height: 0 };

  const road = Math.abs(ty - (40 + Math.sin(tx * .085) * 5 + Math.sin(tx * .037) * 7)) < 1.7;
  const chapelRoad = Math.abs(tx - (33 + Math.sin(ty * .09) * 4)) < 1.2 && ty > 45 && ty < 57;
  if (road || chapelRoad || (Math.abs(tx - 55) < 1.4 && ty > 29 && ty < 39)) return { type: "road", height: 0.1 };

  // Height variation based on noise
  const height = noise2d(tx * 0.15, ty * 0.15);

  if (inRect(tx, ty, 21, 48, 12, 12)) return { type: hash(tx, ty) > .6 ? "stone" : "moss", height: -0.1 + height * 0.3 };
  if (inRect(tx, ty, 21, 48, 12, 2) || inRect(tx, ty, 21, 58, 12, 2) || inRect(tx, ty, 21, 48, 2, 12) || inRect(tx, ty, 31, 48, 2, 12)) return { type: "stone", height: -0.1 + height * 0.3 };

  const forest = tx > 63 && ty > 12 && ty < 68;
  const bog = ty > 56 || tx < 18;
  const r = hash(tx, ty);

  // Bog water with height
  if (bog && r > .94) return { type: "water", height: -0.2 };

  // Rocks with height variation
  if (r > .966) return { type: "rock", height: 0.3 + height * 0.4 };

  // Moss
  if (r > .91) return { type: "moss", height: -0.1 + height * 0.2 };

  // Grass with height variation
  if (forest && r > .84) return { type: "tree", height: 2 + height * 1.5 };

  // Default grass with subtle height
  return { type: "grass", height: -0.1 + height * 0.3 };
}

function isBlocked(x, y, radius = 0.5, area) {
  const points = [[-radius, -radius], [radius, -radius], [-radius, radius], [radius, radius]];
  for (const [ox, oy] of points) {
    const tx = Math.floor(x + ox), ty = Math.floor(y + oy);
    const terrain = terrainAt(tx, ty, area);
    if (terrain.type === "wall" || terrain.type === "water" || terrain.type === "tree" || terrain.type === "rock" || terrain.type === "pillar" || terrain.type === "bookshelf") return true;
  }
  return false;
}

const gate = { x: 55, y: 32 };
const chapel = { x: 26, y: 54 };
const dungeonGate = { x: 50, y: 68 };
const archivesGate = { x: 78, y: 22 };

function makeEnemy(type, x, y, scale = 1, area) {
  const enemySpec = {
    // Wolf: Pack hunter — flanks and coordinates with other wolves
    wolf: {
      health: 52, speed: 3.9, damage: 14, color: 0x5b5143, telegraph: 400, height: 0.9,
      behavior: "pack", abilities: ["flank"]
    },
    // Hollow: Relentless swarmer — simple, persistent
    hollow: {
      health: 72, speed: 2.0, damage: 12, color: 0x555749, telegraph: 600, height: 1.7,
      behavior: "swarm", abilities: []
    },
    // Wraith: Ethereal — phases through obstacles, teleporting
    wraith: {
      health: 62, speed: 2.4, damage: 12, color: 0x8a8b8b, telegraph: 620, height: 1.8,
      behavior: "ethereal", abilities: ["teleport"]
    },
    // Berserker: Enrages at low health, rushes the player
    berserker: {
      health: 92, speed: 2.8, damage: 20, color: 0x7a3a3a, telegraph: 320, height: 2.0,
      behavior: "berserk", abilities: ["enrage", "rush"]
    },
    // Shade: Assassin — teleports behind the player, heavy crit damage
    shade: {
      health: 46, speed: 3.3, damage: 15, color: 0x4a3a5a, telegraph: 480, height: 1.6,
      behavior: "assassin", abilities: ["teleport", "crit"]
    },
    // Sentinel: Tank — slow, shield absorbs most damage, heavy hits
    sentinel: {
      health: 130, speed: 1.6, damage: 24, color: 0x5a5a6a, telegraph: 750, height: 2.2,
      behavior: "tank", abilities: ["shield"]
    }
  };
  const spec = enemySpec[type] || enemySpec.wolf;
  return {
    id: Math.random(), type, x, y, homeX: x, homeY: y,
    health: spec.health * scale, maxHealth: spec.health * scale,
    speed: spec.speed * (area === "dungeon" ? 1.05 : area === "archives" ? 1.1 : 1),
    damage: spec.damage, color: spec.color, telegraphTime: spec.telegraph, height: spec.height,
    behavior: spec.behavior,
    abilities: spec.abilities,
    attack: 0, cooldown: 400 + Math.random() * 800, telegraph: 0,
    phase: Math.random() * 5, dead: false, hitFlash: 0, direction: 0,
    special: 0, shielded: false, shieldTimer: 0, teleportTimer: 0,
    enraged: false, combo: 0
  };
}

export class AshenReach3D {
  constructor(canvas, uiElements) {
    try {
      this.canvas = canvas;
      this.ui = uiElements;
      
      // Three.js setup
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(75, canvas.clientWidth / canvas.clientHeight, 0.1, 200);
      this.camera.position.set(49, 1.6, 40);
      
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      this.renderer.setSize(canvas.clientWidth, canvas.clientHeight);
      this.renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.0;
      
      // Fog
      this.scene.fog = new THREE.FogExp2(0x111410, 0.015);
      
      // Controls
      this.controls = new PointerLockControls(this.camera, canvas);
      this.controls.addEventListener('lock', () => { this.ui.crosshair?.classList.remove('hidden'); });
      this.controls.addEventListener('unlock', () => { this.ui.crosshair?.classList.add('hidden'); });
      
      // Pointer lock on click
      canvas.addEventListener('click', () => {
        if (this.state === 'playing') this.controls.lock();
      });
    
    // Player state
    this.player = {
      x: 49, z: 40, // world position (y is fixed at 1.6)
      velocity: new THREE.Vector3(),
      direction: new THREE.Vector3(),
      health: 100, maxHealth: 100, stamina: 100, maxStamina: 100, staminaRegen: 14,
      weapon: 0, souls: 0, level: 1, xp: 0,
      combo: 0, comboTimer: 0,
      roll: 0, invuln: 0,
      attack: 0, attackHit: new Set(), guard: false, dead: false,
      skills: {}, skillPoints: 0,
      damageMult: 1, moveSpeed: 1, rollDist: 1,
      soulGain: 0, healOnKill: 0,
      blockReduction: 0.18, parryWindow: 80,
      critChance: 0, critMult: 1.5,
      dashAbility: false, dashCooldown: 0,
      critFlash: 0,
      yaw: 0, pitch: 0
    };
    
    // Weapon mesh (attached to camera)
    this.weaponMesh = null;
    this.weaponSwingProgress = 0;
    this.weaponSwingDirection = 1;
    
    // Input
    this.keys = new Set();
    this.moveState = { forward: false, backward: false, left: false, right: false };
    
    // Game state
    this.enemies = [];
    this.particles = [];
    this.pickups = [];
    this.discovered = new Set();
    this.loreEntries = new Set();
    this.state = "title";
    this.area = "world";
    this.lastTime = 0;
    this.toastTimer = 0;
    this.swingCooldown = 0;
    this.shake = 0;
    this.hitPause = 0;
    this.soundOn = false;
    this.audioCtx = null;
    this.lastMoveTime = 0;
    this.screenFlash = 0;
    this.difficulty = "normal";
    
    this.boss = {
      x: 50, z: 27,
      health: 450, maxHealth: 450,
      active: false, timer: 0, telegraph: 0, attackCooldown: 1800,
      dead: false, attackSeq: 0, phase: 1,
      enraged: false, shielded: false, shieldTimer: 0,
      mesh: null
    };
    
    // Time
    this.clock = new THREE.Clock();
    
    // Initialize
    this.initLights();
    this.buildWorld();
    this.seededEnemies();
    this.createWeapon();
    this.bindEvents();
    this.animate();
    console.log("AshenReach3D initialized");
    
    if (this.loadGame()) {
      this.state = "title";
      this.notify("Save loaded. Press Enter to continue.");
    }
  } catch (e) {
    console.error("AshenReach3D initialization failed:", e);
  }
}
  
  initLights() {
    // Ambient
    const ambient = new THREE.AmbientLight(0x2a2538, 0.4);
    this.scene.add(ambient);

    // Moonlight directional light (cool, soft)
    this.sunLight = new THREE.DirectionalLight(0x9e9eff, 0.7);
    this.sunLight.position.set(30, 80, 20);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 200;
    this.sunLight.shadow.camera.left = -50;
    this.sunLight.shadow.camera.right = 50;
    this.sunLight.shadow.camera.top = 50;
    this.sunLight.shadow.camera.bottom = -50;
    this.sunLight.shadow.bias = -0.001;
    this.shadowRadius = 4;
    this.scene.add(this.sunLight);
    this.moonLight = this.sunLight;

    // Torch point light (attached to player view, flickers)
    this.torchLight = new THREE.PointLight(0xffa54f, 1.6, 12, 2);
    this.torchLight.visible = false;
    this.scene.add(this.torchLight);

    // Warm area glow from torch
    this.worldGlow = new THREE.PointLight(0x553322, 0.25, 30);
    this.worldGlow.position.set(50, 8, 40);
    this.scene.add(this.worldGlow);

    // Purple twilight fog
    this.scene.fog = new THREE.FogExp2(0x2a1a3a, 0.018);
  }
  
  buildWorld() {
    this.worldMeshes = [];
    this.collisionObjects = [];
    
    // Ground plane
    const groundGeo = new THREE.PlaneGeometry(WORLD_W, WORLD_H, WORLD_W, WORLD_H);
    groundGeo.rotateX(-Math.PI / 2);

    // Vertex colors for terrain variation
    const colors = [];
    const positions = groundGeo.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getZ(i);
      const tx = Math.floor(x + WORLD_W / 2);
      const ty = Math.floor(z + WORLD_H / 2);
      const terrain = terrainAt(tx, ty, this.area);
      const r = hash(tx, ty);

      let color;
      if (terrain.type === "grass") color = new THREE.Color().setHSL(0.26, 0.22, 0.10 + r * 0.04);
      else if (terrain.type === "moss") color = new THREE.Color(0x3e4930);
      else if (terrain.type === "road") color = new THREE.Color(r > .75 ? 0x8a734f : 0x7a6040);
      else if (terrain.type === "water") color = new THREE.Color(0x2a263a);
      else if (terrain.type === "archive_floor") color = new THREE.Color(r > .5 ? 0x2d2832 : 0x322e38);
      else if (terrain.type === "stone") color = new THREE.Color(0x4a4a5a);
      else color = new THREE.Color(0x242b29);

      colors.push(color.r, color.g, color.b);
    }
    groundGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    
    const groundMat = new THREE.MeshStandardMaterial({ 
      vertexColors: true, 
      roughness: 0.9, 
      metalness: 0.05 
    });
    this.ground = new THREE.Mesh(groundGeo, groundMat);
    this.ground.position.set(50, 0, 40);  // align ground to gameplay coords [0,100]×[0,80]
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);
    
    // Build walls, trees, props as instanced meshes
    this.buildStructures();
  }
  
  buildStructures() {
    const tileSize = 1;
    const halfW = WORLD_W / 2;
    const halfH = WORLD_H / 2;
    
    // Collect instances by type
    const instances = {
      wall: { positions: [], scales: [] },
      tree: { positions: [], scales: [] },
      rock: { positions: [], scales: [] },
      pillar: { positions: [], scales: [] },
      bookshelf: { positions: [], scales: [] },
      water: { positions: [], scales: [] }
    };

    for (let tx = 0; tx < WORLD_W; tx++) {
      for (let ty = 0; ty < WORLD_H; ty++) {
        const terrain = terrainAt(tx, ty, this.area);
        const x = tx + 0.5;
        const z = ty + 0.5;
        const r = hash(tx, ty);

        if (terrain.type === "wall") {
          instances.wall.positions.push(x, 1.5, z);
          instances.wall.scales.push(1, 3, 1);
        } else if (terrain.type === "tree") {
          instances.tree.positions.push(x, 0, z);
          instances.tree.scales.push(0.8 + r * 0.4, 2 + r * 3, 0.8 + r * 0.4);
        } else if (terrain.type === "rock") {
          instances.rock.positions.push(x, 0, z);
          instances.rock.scales.push(0.6 + r * 0.8, 0.5 + r * 0.5, 0.6 + r * 0.8);
        } else if (terrain.type === "pillar") {
          instances.pillar.positions.push(x, 1.5, z);
          instances.pillar.scales.push(1, 3, 1);
        } else if (terrain.type === "bookshelf") {
          instances.bookshelf.positions.push(x, 1.2, z);
          instances.bookshelf.scales.push(1.2, 2.4, 1.2);
        } else if (terrain.type === "water") {
          instances.water.positions.push(x, 0.01, z);
          instances.water.scales.push(1, 0.02, 1);
        }
      }
    }
    
    // Create instanced meshes
    this.createInstancedMesh(instances.wall, new THREE.BoxGeometry(1, 3, 1), 0x2a2a38, 0x3a3a4a);
    this.createInstancedMesh(instances.tree, new THREE.ConeGeometry(0.5, 2, 6), 0x161c26, 0x222838);
    this.createInstancedMesh(instances.rock, new THREE.DodecahedronGeometry(0.5), 0x3a3a4a, 0x626451);
    this.createInstancedMesh(instances.pillar, new THREE.CylinderGeometry(0.5, 0.5, 3, 8), 0x47483c, 0x85816a);
    this.createInstancedMesh(instances.bookshelf, new THREE.BoxGeometry(1.2, 2.4, 0.3), 0x1c2019, 0x4a3a2a);
    this.createInstancedMesh(instances.water, new THREE.PlaneGeometry(1, 1), 0x2a263a, 0x3a3250, true);
  }
  
  createInstancedMesh(data, geometry, color1, color2, doubleSided = false) {
    const count = data.positions.length / 3;
    if (count === 0) return;
    
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ 
      color: color1, 
      roughness: 0.8, 
      metalness: 0.1,
      side: doubleSided ? THREE.DoubleSide : THREE.FrontSide
    }), count);
    
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    
    for (let i = 0; i < count; i++) {
      const x = data.positions[i * 3];
      const y = data.positions[i * 3 + 1];
      const z = data.positions[i * 3 + 2];
      const sx = data.scales[i * 3];
      const sy = data.scales[i * 3 + 1];
      const sz = data.scales[i * 3 + 2];
      
      dummy.position.set(x, y, z);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      
      // Color variation
      color.setHex(Math.random() > 0.5 ? color1 : color2);
      mesh.setColorAt(i, color);
    }
    
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.worldMeshes.push(mesh);
    this.collisionObjects.push({ mesh, positions: data.positions, scales: data.scales });
  }
  
  rebuildWorld() {
    // Remove old meshes
    this.worldMeshes.forEach(m => {
      this.scene.remove(m);
      m.geometry.dispose();
      m.material.dispose();
    });
    this.worldMeshes = [];
    this.collisionObjects = [];
    
    // Rebuild ground
    this.scene.remove(this.ground);
    this.ground.geometry.dispose();
    this.ground.material.dispose();
    
    this.buildWorld();
    this.seededEnemies();
  }
  
  createWeapon() {
    const weapon = weapons[this.player.weapon];
    const group = new THREE.Group();
    
    // Blade
    const bladeGeo = new THREE.BoxGeometry(0.05, 0.02, weapon.reach * 0.3);
    const bladeMat = new THREE.MeshStandardMaterial({ 
      color: weapon.color, 
      roughness: 0.3, 
      metalness: 0.8,
      emissive: weapon.color,
      emissiveIntensity: 0.1
    });
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.z = -weapon.reach * 0.15;
    group.add(blade);
    
    // Hilt
    const hiltGeo = new THREE.CylinderGeometry(0.03, 0.04, 0.2, 8);
    const hiltMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.7, metalness: 0.2 });
    const hilt = new THREE.Mesh(hiltGeo, hiltMat);
    hilt.rotation.x = Math.PI / 2;
    hilt.position.z = 0.1;
    group.add(hilt);
    
    // Position weapon in view
    group.position.set(0.3, -0.3, -0.5);
    group.rotation.set(0.2, 0, 0.1);
    
    this.camera.add(group);
    this.weaponMesh = group;
    this.weaponBlade = blade;
  }
  
  updateWeapon() {
    if (!this.weaponMesh) return;
    
    const weapon = weapons[this.player.weapon];
    const targetPos = this.player.attack > 0 ? this.weaponSwingProgress : 0;
    
    // Swing animation
    if (this.player.attack > 0) {
      const progress = 1 - this.player.attack / weapon.cooldown;
      this.weaponSwingProgress = Math.sin(progress * Math.PI) * 0.8 * this.weaponSwingDirection;
    } else {
      this.weaponSwingProgress *= 0.9;
    }
    
    // Apply swing to weapon
    this.weaponMesh.rotation.y = this.weaponSwingProgress * 0.5;
    this.weaponMesh.rotation.z = this.weaponSwingProgress * 0.3;
    this.weaponMesh.position.x = 0.3 + this.weaponSwingProgress * 0.2;
    
    // Idle sway
    const t = performance.now() * 0.001;
    if (this.player.attack <= 0) {
      this.weaponMesh.position.y = -0.3 + Math.sin(t * 2) * 0.01;
      this.weaponMesh.rotation.x = 0.2 + Math.sin(t * 1.5) * 0.02;
    }
  }
  
  seededEnemies() {
    this.enemies.forEach(e => {
      if (e.mesh) {
        this.scene.remove(e.mesh);
        e.mesh.traverse(obj => {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            if (Array.isArray(obj.material)) obj.material.forEach(material => material.dispose());
            else obj.material.dispose();
          }
        });
      }
    });
    this.enemies = [];
    
    if (this.area === "world") {
      for (let i = 0; i < 17; i++) {
        let x, y, attempts = 0;
        do {
          x = 11 + hash(i, 221) * 78;
          y = 9 + hash(i, 487) * 60;
          attempts++;
        } while ((Math.hypot(x - this.player.x, y - this.player.z) < 9 || isBlocked(x, y, 0.7, this.area)) && attempts < 30);
        if (attempts < 30) {
          const roll = hash(i, 999);
          let type = roll < 0.3 ? "wolf" : roll < 0.55 ? "hollow" : roll < 0.75 ? "wraith" : roll < 0.9 ? "berserker" : "shade";
          // Use terrain height for enemy placement
          const terrain = terrainAt(Math.floor(x), Math.floor(y), this.area);
          const baseY = terrain.type === "water" ? -1 : terrain.height;
          this.enemies.push(this.createEnemyMesh(makeEnemy(type, x, y + baseY, 1, this.area)));
        }
      }
    } else if (this.area === "dungeon") {
      const spawns = [
        { type: "hollow", x: 34, y: 34, scale: 1.2 },
        { type: "wraith", x: 66, y: 40, scale: 1.2 },
        { type: "wolf", x: 40, y: 49, scale: 1.4 },
        { type: "hollow", x: 58, y: 48, scale: 1.25 },
        { type: "sentinel", x: 50, y: 34, scale: 1.3 },
        { type: "shade", x: 30, y: 55, scale: 1.2 }
      ];
      spawns.forEach(s => this.enemies.push(this.createEnemyMesh(makeEnemy(s.type, s.x, s.y, s.scale, this.area))));
    } else if (this.area === "archives") {
      const spawns = [
        { type: "sentinel", x: 35, y: 30, scale: 1.4 },
        { type: "sentinel", x: 65, y: 30, scale: 1.4 },
        { type: "shade", x: 50, y: 45, scale: 1.3 },
        { type: "berserker", x: 30, y: 55, scale: 1.5 },
        { type: "wraith", x: 70, y: 55, scale: 1.3 }
      ];
      spawns.forEach(s => this.enemies.push(this.createEnemyMesh(makeEnemy(s.type, s.x, s.y, s.scale, this.area))));
    }
  }
  
  createEnemyMesh(enemy) {
    const group = new THREE.Group();

    const bodyColor = new THREE.Color(enemy.color);
    const darkColor = bodyColor.clone().multiplyScalar(0.48);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: bodyColor, roughness: enemy.type === "sentinel" ? 0.48 : 0.88,
      metalness: enemy.type === "sentinel" ? 0.35 : 0.02,
      emissive: bodyColor, emissiveIntensity: 0
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: darkColor, roughness: 0.92 });
    const armorMat = new THREE.MeshStandardMaterial({
      color: enemy.type === "sentinel" ? 0x777566 : enemy.type === "berserker" ? 0x56332d : 0x403d32,
      roughness: 0.52, metalness: enemy.type === "sentinel" ? 0.72 : 0.28
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x9b8355, roughness: 0.38, metalness: 0.75 });
    const addPart = (geometry, material, position, scale, rotation) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...position);
      if (scale) mesh.scale.set(...scale);
      if (rotation) mesh.rotation.set(...rotation);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };
    const makeLimb = (position, radius, length, material) => {
      const pivot = new THREE.Group();
      pivot.position.set(...position);
      const limb = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 4, 8), material);
      limb.position.y = -length * 0.42;
      limb.castShadow = true;
      limb.receiveShadow = true;
      pivot.add(limb);
      group.add(pivot);
      return pivot;
    };

    if (enemy.type === "wolf") {
      const torso = addPart(new THREE.CapsuleGeometry(0.36, 0.72, 6, 10), bodyMat, [0, 0.78, -0.1], [1.05, 0.8, 1], [Math.PI / 2, 0, 0]);
      torso.rotation.z = -0.08;
      addPart(new THREE.SphereGeometry(0.38, 12, 10), bodyMat, [0, 0.91, 0.56], [0.85, 0.8, 1]);
      addPart(new THREE.SphereGeometry(0.24, 10, 8), darkMat, [0, 0.77, 0.91], [0.75, 0.62, 1.15]);
      addPart(new THREE.SphereGeometry(0.09, 8, 6), darkMat, [0, 0.81, 1.15], [1, 0.8, 0.8]);
      for (const side of [-1, 1]) {
        addPart(new THREE.ConeGeometry(0.11, 0.35, 6), darkMat, [side * 0.2, 1.25, 0.62], [1, 1, 0.8], [-0.28, 0, side * 0.22]);
        const eye = addPart(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: 0xd8b45d }), [side * 0.2, 1.02, 0.81]);
        enemy.eyes ??= [];
        enemy.eyes.push(eye);
        enemy.legs ??= [];
        enemy.legs.push(makeLimb([side * 0.24, 0.68, 0.48], 0.12, 0.38, darkMat));
        enemy.legs.push(makeLimb([side * 0.24, 0.68, -0.54], 0.14, 0.42, bodyMat));
      }
      addPart(new THREE.CapsuleGeometry(0.07, 0.4, 4, 6), darkMat, [0, 0.96, -0.82], [1, 1, 1], [0.7, 0, 0]);
    } else {
      const height = enemy.height;
      const isWraith = enemy.type === "wraith" || enemy.type === "shade";
      const torso = addPart(
        new THREE.CapsuleGeometry(enemy.type === "sentinel" ? 0.39 : 0.32, height * 0.32, 6, 10),
        bodyMat, [0, height * 0.53, 0], [1, 1, 0.82]
      );
      addPart(new THREE.SphereGeometry(0.29, 10, 8), bodyMat, [0, height * 0.85, 0], [0.9, 0.92, 0.82]);
      addPart(new THREE.SphereGeometry(0.3, 10, 8), darkMat, [0, height * 0.31, 0], [1.15, 0.75, 0.9]);

      if (isWraith) {
        const robeMat = new THREE.MeshStandardMaterial({
          color: enemy.type === "shade" ? 0x292335 : 0x55595a,
          roughness: 0.95, transparent: true, opacity: 0.86, side: THREE.DoubleSide
        });
        addPart(new THREE.ConeGeometry(0.62, height * 0.78, 9, 2), robeMat, [0, height * 0.4, -0.03], [1, 1, 0.72]);
        torso.material = darkMat;
      } else {
        addPart(new THREE.SphereGeometry(0.37, 10, 8), enemy.type === "sentinel" ? armorMat : darkMat, [0, height * 0.59, 0.02], [1.3, 0.65, 0.8]);
        if (enemy.type === "sentinel") {
          for (const side of [-1, 1]) {
            addPart(new THREE.BoxGeometry(0.35, 0.25, 0.48), armorMat, [side * 0.39, height * 0.67, 0]);
            addPart(new THREE.BoxGeometry(0.24, 0.08, 0.12), trimMat, [side * 0.39, height * 0.67, 0.25]);
          }
          addPart(new THREE.CylinderGeometry(0.25, 0.3, 0.18, 8), armorMat, [0, height * 0.89, 0], [1, 1, 0.88]);
        } else if (enemy.type === "berserker") {
          for (const side of [-1, 1]) {
            addPart(new THREE.ConeGeometry(0.12, 0.42, 5), trimMat, [side * 0.36, height * 0.94, -0.03], [1, 1, 0.8], [0, 0, side * -0.42]);
          }
        } else {
          addPart(new THREE.BoxGeometry(0.66, 0.2, 0.08), armorMat, [0, height * 0.68, 0.3], [1, 1, 0.5]);
        }
      }

      enemy.legs = [];
      for (const side of [-1, 1]) {
        enemy.legs.push(makeLimb([side * 0.2, height * 0.34, 0], 0.13, height * 0.32, enemy.type === "sentinel" ? armorMat : darkMat));
        enemy.legs.push(makeLimb([side * 0.48, height * 0.68, 0], 0.11, height * 0.3, bodyMat));
      }
      if (enemy.type === "sentinel") {
        const weapon = addPart(new THREE.BoxGeometry(0.07, 0.07, 1.35), trimMat, [0.72, height * 0.54, 0.18], null, [0.15, 0, -0.25]);
        enemy.weaponMesh = weapon;
      }

      const eyeColor = enemy.type === "shade" ? 0xb891ef : enemy.type === "wraith" ? 0xb8d5d0 : 0xd6aa61;
      const eyeMat = new THREE.MeshStandardMaterial({ color: eyeColor, emissive: eyeColor, emissiveIntensity: 2.2 });
      enemy.eyes = [];
      for (const side of [-1, 1]) {
        enemy.eyes.push(addPart(new THREE.SphereGeometry(0.055, 8, 6), eyeMat, [side * 0.12, height * 0.87, 0.24]));
      }
    }

    group.position.set(enemy.x, 0, enemy.y);
    this.scene.add(group);
    enemy.mesh = group;
    enemy.bodyMesh = body;
    enemy.bodyMaterial = bodyMat;
    
    // Health bar
    const barGeo = new THREE.PlaneGeometry(1, 0.1);
    const barMat = new THREE.MeshBasicMaterial({ color: 0xa84d44, transparent: true, opacity: 0.8 });
    const bar = new THREE.Mesh(barGeo, barMat);
    bar.position.y = enemy.height + 0.3;
    group.add(bar);
    enemy.healthBar = bar;
    enemy.healthBarMat = barMat;
    
    return enemy;
  }
  
  createBossMesh() {
    if (this.boss.mesh) {
      this.scene.remove(this.boss.mesh);
      this.boss.mesh.geometry.dispose();
      this.boss.mesh.material.dispose();
    }
    
    const group = new THREE.Group();
    const height = 3.5;
    
    // Body
    const bodyGeo = new THREE.CapsuleGeometry(0.8, height - 1.6, 8, 16);
    const bodyMat = new THREE.MeshStandardMaterial({ 
      color: 0x403b32, 
      roughness: 0.6, 
      metalness: 0.2,
      emissive: 0xe45a43,
      emissiveIntensity: 0
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = height / 2;
    body.castShadow = true;
    group.add(body);
    
    // Head
    const headGeo = new THREE.SphereGeometry(0.5, 16, 12);
    const head = new THREE.Mesh(headGeo, bodyMat);
    head.position.y = height - 0.3;
    head.castShadow = true;
    group.add(head);
    
    // Crown/helm
    const helmGeo = new THREE.CylinderGeometry(0.55, 0.6, 0.4, 12);
    const helmMat = new THREE.MeshStandardMaterial({ color: 0xc0aa78, roughness: 0.3, metalness: 0.8 });
    const helm = new THREE.Mesh(helmGeo, helmMat);
    helm.position.y = height + 0.1;
    group.add(helm);
    
    // Eyes
    const eyeGeo = new THREE.SphereGeometry(0.08, 8, 8);
    const eyeMat = new THREE.MeshBasicMaterial({ color: this.boss.phase >= 3 ? 0xff4444 : 0xe45a43 });
    const eye1 = new THREE.Mesh(eyeGeo, eyeMat);
    const eye2 = new THREE.Mesh(eyeGeo, eyeMat);
    eye1.position.set(-0.15, height - 0.2, 0.4);
    eye2.position.set(0.15, height - 0.2, 0.4);
    group.add(eye1, eye2);
    this.boss.eyes = [eye1, eye2];
    this.boss.eyeMaterial = eyeMat;
    
    // Weapon
    const weapGeo = new THREE.BoxGeometry(0.1, 0.1, 2.5);
    const weapMat = new THREE.MeshStandardMaterial({ color: 0x9c8b69, roughness: 0.3, metalness: 0.8 });
    const weap = new THREE.Mesh(weapGeo, weapMat);
    weap.position.set(1.2, height * 0.5, -1);
    weap.rotation.z = -0.4;
    group.add(weap);
    this.boss.weaponMesh = weap;
    
    group.position.set(this.boss.x, 0, this.boss.y);
    this.scene.add(group);
    this.boss.mesh = group;
    this.boss.bodyMesh = body;
    this.boss.bodyMaterial = bodyMat;
    
    // Health bar
    const barGeo = new THREE.PlaneGeometry(3, 0.2);
    const barMat = new THREE.MeshBasicMaterial({ color: 0xa3443e, transparent: true, opacity: 0.9 });
    const bar = new THREE.Mesh(barGeo, barMat);
    bar.position.y = height + 0.8;
    group.add(bar);
    this.boss.healthBar = bar;
    this.boss.healthBarMat = barMat;
    
    return group;
  }
  
  bindEvents() {
    // Keyboard
    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      this.keys.add(key);
      
      if (this.state === "title" && (key === "enter" || key === " ")) { this.startGame(); return; }
      if (this.state === "dead" && key === "enter") return;
      if (key === "e" && !e.repeat) this.interact();
      if ((key === " " || key === "shift") && !e.repeat) this.beginRoll();
      if (key === "f") this.player.guard = true;
      if (key >= "1" && key <= "6") this.switchWeapon(parseInt(key) - 1);
    });
    
    window.addEventListener('keyup', (e) => {
      const key = e.key.toLowerCase();
      this.keys.delete(key);
      if (key === "f") this.player.guard = false;
    });
    
    // Mouse attack
    window.addEventListener('mousedown', (e) => {
      if (e.button === 0 && this.controls.isLocked && this.state === "playing") this.attack();
      if (e.button === 2) { e.preventDefault(); this.player.guard = true; }
    });
    
    window.addEventListener('mouseup', (e) => {
      if (e.button === 2) this.player.guard = false;
    });
    
    window.addEventListener('contextmenu', (e) => e.preventDefault());
    
    // Resize
    window.addEventListener('resize', () => this.onResize());
    
    // Blur
    window.addEventListener('blur', () => { 
      this.keys.clear(); 
      this.player.guard = false;
      this.moveState = { forward: false, backward: false, left: false, right: false };
    });
    
    // UI buttons
    document.getElementById("start-button")?.addEventListener("click", () => {
      console.log("Start button clicked");
      this.startGame();
    });
    document.getElementById("again-button")?.addEventListener("click", () => this.restart());
    
    const openHelp = () => document.getElementById("help-modal")?.classList.remove("hidden");
    const closeHelp = () => document.getElementById("help-modal")?.classList.add("hidden");
    document.getElementById("help-button")?.addEventListener("click", openHelp);
    document.getElementById("controls-toggle")?.addEventListener("click", openHelp);
    document.getElementById("close-help")?.addEventListener("click", closeHelp);
    document.getElementById("help-modal")?.addEventListener("click", (e) => { if (e.target.id === "help-modal") closeHelp(); });
    
    document.getElementById("sound-button")?.addEventListener("click", (event) => {
      this.soundOn = !this.soundOn; 
      event.currentTarget.style.color = this.soundOn ? "#c1a665" : "";
      event.currentTarget.setAttribute("aria-label", this.soundOn ? "Mute sound" : "Enable sound");
      if (this.soundOn) this.playTone(300, .09);
    });
    
    document.querySelectorAll(".equipment[data-slot]").forEach(el => 
      el.addEventListener("click", () => this.switchWeapon(Number(el.dataset.slot)))
    );
  }
  
  onResize() {
    this.camera.aspect = this.canvas.clientWidth / this.canvas.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight);
  }
  
  startGame() {
    console.log("startGame called");
    this.state = "playing";
    this.ui.start?.classList.add("hidden");
    this.updateUI();
    this.notify("The old road leads east. Keep your shield close.");
    this.lastTime = performance.now();
    this.controls.lock();
    if (this.soundOn) this.playTone(180, .08);
  }
  
  playTone(freq, duration, type = "sine") {
    if (!this.soundOn) return;
    try {
      this.audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
      const osc = this.audioCtx.createOscillator(), gain = this.audioCtx.createGain();
      osc.type = type; osc.frequency.value = freq; gain.gain.value = .045;
      gain.gain.exponentialRampToValueAtTime(.001, this.audioCtx.currentTime + duration);
      osc.connect(gain); gain.connect(this.audioCtx.destination); osc.start(); osc.stop(this.audioCtx.currentTime + duration);
    } catch (error) { console.warn("Audio playback is unavailable.", error); }
  }
  
  notify(message) {
    if (this.ui.toast) {
      this.ui.toast.textContent = message;
      this.ui.toast.classList.remove("hidden");
      this.toastTimer = 2400;
    }
  }
  
  xpNeeded() { return 10 + (this.player.level - 1) * 8; }
  
  gainXp(amount) {
    this.player.xp += amount;
    while (this.player.xp >= this.xpNeeded()) {
      const required = this.xpNeeded();
      this.player.xp -= required;
      this.player.level++;
      this.player.skillPoints++;
      this.player.maxHealth += 8;
      this.player.maxStamina += 5;
      this.player.health = this.player.maxHealth;
      this.player.stamina = this.player.maxStamina;
      this.notify(`RENOWN ${this.roman(this.player.level)} - Strength and spirit restored. Skill point gained.`);
      this.playTone(390 + this.player.level * 25, .28, "triangle");
    }
  }
  
  roman(value) {
    let text = "";
    const table = [[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]];
    for (const [number, token] of table) while (value >= number) { text += token; value -= number; }
    return text;
  }
  
  addCombo(amount = 1) {
    this.player.combo = Math.min(99, this.player.combo + amount);
    this.player.comboTimer = 4200;
  }
  
  switchWeapon(index) {
    if (index < 0 || index >= weapons.length || this.player.weapon === index) return;
    this.player.weapon = index;
    document.querySelectorAll(".equipment[data-slot]").forEach((el, i) => el.classList.toggle("active", i === index));
    this.notify(`${weapons[index].name} equipped.`);
    this.playTone(240, .045);
    
    // Recreate weapon mesh
    if (this.weaponMesh) {
      this.camera.remove(this.weaponMesh);
      this.weaponMesh.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
    }
    this.createWeapon();
  }
  
  attack() {
    if (this.state !== "playing" || this.player.dead || this.player.attack > 0 || this.swingCooldown > 0 || this.player.roll > 0 || this.player.stamina < weapons[this.player.weapon].stamina) return;
    this.player.stamina -= weapons[this.player.weapon].stamina;
    this.player.attack = weapons[this.player.weapon].cooldown;
    this.player.attackHit.clear();
    this.swingCooldown = weapons[this.player.weapon].cooldown * .78;
    this.weaponSwingDirection = Math.random() > 0.5 ? 1 : -1;
    const w = weapons[this.player.weapon];
    this.playTone(w.type === "heavy" ? 105 : w.type === "spear" ? 290 : w.type === "dagger" ? 420 : w.type === "ranged" ? 380 : 210, .12, w.type === "heavy" ? "sawtooth" : "triangle");
  }
  
  beginRoll() {
    if (this.state !== "playing" || this.player.dead || this.player.roll > 0 || this.player.stamina < 24) return;
    this.player.stamina -= 24;
    this.player.roll = 320 * this.player.rollDist;
    this.player.invuln = 380;
    this.playTone(125, .1, "triangle");
  }
  
  tryDash() {
    if (!this.player.dashAbility || this.player.dashCooldown > 0 || this.player.roll > 0 || this.player.stamina < 30) return false;
    this.player.dashCooldown = 800; this.player.stamina -= 30; this.player.invuln = 200;
    this.player.roll = 180;
    this.playTone(280, .08, "square");
    for (let i = 0; i < 8; i++) this.particles.push({ 
      x: this.player.x, y: 1, z: this.player.z, 
      vx: (Math.random() - .5) * 5, vy: Math.random() * 2, vz: (Math.random() - .5) * 5, 
      life: 200, color: 0xc1a665 
    });
    return true;
  }
  
  interact() {
    if (this.state !== "playing") return;
    
    const distToGate = Math.hypot(this.player.x - gate.x, this.player.z - gate.y);
    const distToDungeonGate = Math.hypot(this.player.x - dungeonGate.x, this.player.z - dungeonGate.y);
    const distToChapel = Math.hypot(this.player.x - chapel.x, this.player.z - chapel.y);
    const distToArchives = Math.hypot(this.player.x - archivesGate.x, this.player.z - archivesGate.y);
    
    if (this.area === "world" && distToGate < 3) {
      this.area = "dungeon"; this.player.x = 50; this.player.z = 63; this.player.health = Math.min(this.player.maxHealth, this.player.health + 20);
      this.boss.health = this.boss.maxHealth; this.boss.dead = false; this.boss.active = false; this.boss.attackCooldown = 1700; this.boss.phase = 1; this.boss.enraged = false; this.boss.shielded = false;
      this.rebuildWorld(); this.createBossMesh();
      this.ui.bossHud?.classList.remove("hidden"); this.ui.location.textContent = "THE DROWNED CRYPT";
      this.ui.region.textContent = "BENEATH THE REACH"; this.ui.hint.textContent = "THE HOLLOW KING WAITS BELOW";
      if (this.ui.cryptState) this.ui.cryptState.textContent = "The king stirs in the deep";
      this.ui.questTitle.textContent = "THE HOLLOW KING";
      this.ui.questDescription.textContent = "Survive the crypt. Face the thing on the throne.";
      this.ui.questProgress.style.width = "35%"; this.notify("The air turns cold. The king has sensed you.");
      this.discover("dungeon_entrance");
      return;
    }
    if (this.area === "dungeon" && distToDungeonGate < 3) {
      this.area = "world"; this.player.x = gate.x; this.player.z = gate.y + 2; this.ui.bossHud?.classList.add("hidden");
      this.ui.location.textContent = "THE WHISPERING FEN"; this.ui.region.textContent = "THE ASHEN REACH";
      this.ui.hint.textContent = "FOLLOW THE OLD STONE ROAD EAST"; this.notify("The fen breathes again. The crypt remains below.");
      this.rebuildWorld(); return;
    }
    if (this.area === "world" && distToChapel < 3) {
      if (this.player.health < this.player.maxHealth) { this.player.health = Math.min(this.player.maxHealth, this.player.health + 28); this.notify("The chapel's last ember mends your wounds."); this.playTone(410, .2); }
      else this.notify("A cold altar. It remembers the old wardens.");
      this.discover("chapel");
      return;
    }
    if (this.area === "world" && distToArchives < 3 && this.player.level >= 5) {
      this.area = "archives"; this.player.x = 50; this.player.z = 68; this.player.health = Math.min(this.player.maxHealth, this.player.health + 15);
      this.rebuildWorld();
      this.ui.location.textContent = "THE ANCIENT ARCHIVES";
      this.ui.region.textContent = "FORGOTTEN KNOWLEDGE"; this.ui.hint.textContent = "THE BOOKS REMEMBER WHAT MEN FORGET";
      this.ui.questTitle.textContent = "THE ARCHIVIST'S SECRET";
      this.ui.questDescription.textContent = "Find the forbidden tome. Awaken what sleeps in ink.";
      this.ui.questProgress.style.width = "10%"; this.notify("Dust stirs. Something watches from the shelves.");
      this.discover("archives_entrance");
      return;
    }
    if (this.area === "archives" && distToArchives < 3) {
      this.area = "world"; this.player.x = archivesGate.x; this.player.z = archivesGate.y + 2;
      this.ui.location.textContent = "THE WHISPERING FEN"; this.ui.region.textContent = "THE ASHEN REACH";
      this.ui.hint.textContent = "FOLLOW THE OLD STONE ROAD EAST"; this.notify("The archives fall silent behind you.");
      this.rebuildWorld(); return;
    }
    this.notify("Nothing here answers your call.");
  }
  
  discover(id) {
    if (!this.discovered.has(id)) {
      this.discovered.add(id);
      this.saveGame();
    }
  }
  
  addLore(id) {
    if (!this.loreEntries.has(id)) {
      this.loreEntries.add(id);
      this.notify(`Lore found: ${id.replace(/_/g, ' ')}`);
      this.saveGame();
    }
  }
  
  doDamage(target, damage) {
    if (target.dead || this.player.attack <= 0 || this.player.attackHit.has(target.id || "boss")) return;
    const weapon = weapons[this.player.weapon];
    const dx = target.x - this.player.x, dz = target.z - this.player.z, distance = Math.hypot(dx, dz);
    const angle = Math.atan2(dz, dx);
    const angleDiff = Math.atan2(Math.sin(angle - this.player.yaw), Math.cos(angle - this.player.yaw));
    const reachBonus = target === this.boss ? 1.5 : 0.5;
    if (distance > weapon.reach * 0.3 + reachBonus || Math.abs(angleDiff) > weapon.arc) return;
    this.player.attackHit.add(target.id || "boss");
    let finalDamage = Math.floor((damage + (this.player.combo >= 5 ? Math.floor(this.player.combo / 5) : 0)) * this.player.damageMult);
    // Sentinel shield - absorbs most damage while active
    if (target.type === "sentinel") {
      if (target.shieldTimer > 0) {
        finalDamage = Math.floor(finalDamage * 0.35);
        target.shieldTimer = Math.max(0, target.shieldTimer - 180);
        if (target.shieldTimer <= 0) {
          target.shielded = false;
          this.playTone(180, .12, "sawtooth");
          this.createTeleportParticles(target);
        } else {
          this.playTone(520, .08, "triangle");
        }
      } else if (target.cooldown <= 0 && Math.random() < 0.08) {
        target.shielded = true; target.shieldTimer = 2000;
        this.playTone(220, .15, "triangle");
        this.notify("The Sentinel raises its ancient shield.");
      }
    }
    let isCrit = false;
    if (Math.random() < this.player.critChance) { finalDamage = Math.floor(finalDamage * this.player.critMult); isCrit = true; this.player.critFlash = 150; }
    target.health -= finalDamage;
    this.addCombo();
    this.hitPause = 60; this.shake = Math.max(this.shake, isCrit ? 10 : 6);
    if (isCrit) this.screenFlash = 120;
    if (target === this.boss) {
      this.playTone(72, .2, "sawtooth");
      if (target.health <= 0) {
        target.health = 0; target.dead = true; target.active = false; this.state = "won";
        this.ui.bossHud?.classList.add("hidden"); this.ui.ending?.classList.remove("hidden");
        this.player.souls += 80 + this.player.soulGain; this.updateUI(); this.gainXp(12);
        this.addLore("hollow_king_defeated");
      }
    } else {
      target.hitFlash = 150; target.cooldown = Math.max(target.cooldown, 300);
      if (target.mesh && target.bodyMaterial) {
        target.bodyMaterial.emissiveIntensity = 1;
        setTimeout(() => { if (target.bodyMaterial) target.bodyMaterial.emissiveIntensity = 0; }, 150);
      }
      if (target.health <= 0) {
        target.dead = true;
        const baseSouls = target.type === "wraith" ? 3 : target.type === "berserker" ? 4 : target.type === "sentinel" ? 5 : 2;
        this.player.souls += baseSouls + this.player.soulGain;
        if (this.player.healOnKill > 0) this.player.health = Math.min(this.player.maxHealth, this.player.health + this.player.healOnKill);
        this.gainXp(target.type === "wraith" ? 4 : target.type === "berserker" ? 5 : target.type === "sentinel" ? 6 : 3);
        this.createDeathParticles(target);
        if (Math.random() < .44) this.pickups.push({ x: target.x, z: target.y, life: 25000, type: "soul" });
        if (Math.random() < .16) this.pickups.push({ x: target.x, z: target.y, life: 25000, type: "heal" });
        if (target.type === "sentinel") this.pickups.push({ x: target.x, z: target.y, life: 25000, type: "skill" });
        this.playTone(80, .12, "triangle");
      }
    }
  }
  
  createDeathParticles(target) {
    const color = target.type === "wraith" ? 0xa4a4b7 : target.type === "shade" ? 0xb890d8 : target.type === "berserker" ? 0xd86060 : 0xb5a56d;
    for (let i = 0; i < 12; i++) this.particles.push({ 
      x: target.x, y: 1, z: target.y, 
      vx: (Math.random() - .5) * 8, vy: Math.random() * 5, vz: (Math.random() - .5) * 8, 
      life: 600 + Math.random() * 400, color 
    });
  }
  
  damagePlayer(amount) {
    if (this.player.invuln > 0 || this.player.dead || this.state !== "playing") return;
    let blocked = false;
    if (this.player.guard && this.player.stamina > 0) {
      const parryChance = Math.random() < 0.15 + (this.player.parryWindow - 80) / 400;
      if (parryChance && this.player.parryWindow > 80) {
        this.player.stamina = Math.max(0, this.player.stamina - amount * 0.5);
        amount = 0; blocked = true;
        this.playTone(520, .1, "triangle");
        for (let i = 0; i < 6; i++) this.particles.push({ x: this.player.x, y: 1.6, z: this.player.z, vx: (Math.random() - .5) * 3, vy: (Math.random() - .5) * 3, vz: (Math.random() - .5) * 3, life: 300, color: 0xffd700 });
        this.notify("PARRY!");
      } else {
        this.player.stamina = Math.max(0, this.player.stamina - amount * 1.15);
        amount = Math.floor(amount * this.player.blockReduction);
        blocked = true; this.playTone(340, .06, "triangle");
      }
    } else this.playTone(75, .15, "sawtooth");
    this.player.health = Math.max(0, this.player.health - amount);
    this.player.invuln = blocked ? 180 : 560;
    this.shake = Math.max(this.shake, 8); this.screenFlash = Math.max(this.screenFlash, blocked ? 40 : 100);
    this.updateUI();
    if (this.player.health <= 0) {
      this.player.dead = true; this.state = "dead"; this.notify("The fen takes you. The old road will still be there.");
      setTimeout(() => {
        if (this.state !== "dead") return;
        this.player.health = Math.floor(this.player.maxHealth * 0.65); this.player.stamina = this.player.maxStamina; this.player.dead = false; this.player.invuln = 1600;
        if (this.area === "dungeon") { this.area = "world"; this.player.x = gate.x; this.player.z = gate.y + 2; this.ui.bossHud?.classList.add("hidden"); }
        if (this.area === "archives") { this.area = "world"; this.player.x = archivesGate.x; this.player.z = archivesGate.y + 2; }
        this.state = "playing"; this.rebuildWorld(); this.updateUI(); this.notify("The wardens' ember brings you back. Keep your soul shards.");
      }, 1500);
    }
  }
  
  updateEnemies(dt) {
    const aliveEnemies = this.enemies.filter(e => !e.dead);

    for (const e of aliveEnemies) {
      if (e.dead) continue;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.cooldown -= dt; e.attack = Math.max(0, e.attack - dt);
      e.special = Math.max(0, e.special - dt);
      e.teleportTimer = Math.max(0, e.teleportTimer - dt);
      if (e.shieldTimer > 0) { e.shieldTimer = Math.max(0, e.shieldTimer - dt); e.shielded = e.shieldTimer > 0; }

      const dx = this.player.x - e.x, dz = this.player.z - e.y, dist = Math.hypot(dx, dz);
      const aggro = this.area === "dungeon" ? 14 : this.area === "archives" ? 16 : 10;

      if (e.telegraph > 0) {
        e.telegraph -= dt;
        if (e.telegraph <= 0) {
          let dmg = e.damage;
          if (e.type === "berserker") dmg = Math.floor(dmg * (e.enraged ? 1.5 : 1.3));
          if (e.type === "sentinel") {
            dmg = Math.floor(dmg * 1.2);
            if (e.shieldTimer <= 0) {
              e.shielded = true; e.shieldTimer = 2000;
              this.playTone(220, .2, "triangle");
              this.createTeleportParticles(e);
            }
          }
          if (e.type === "shade") dmg = Math.floor(dmg * 1.5);

          if (dist < 3) {
            this.damagePlayer(dmg);
            // Wolf pack coordination: nearby wolves quickly follow up
            if (e.type === "wolf" && e.abilities.includes("flank")) {
              for (const o of aliveEnemies) if (o !== e && o.type === "wolf" && o.cooldown <= 0 && Math.hypot(this.player.x - o.x, this.player.z - o.y) < 3.5) { o.telegraph = o.telegraphTime * 0.6; o.cooldown = 1050; }
            }
          }
          const baseCD = { wolf: 1050, hollow: 1350, wraith: 1400, berserker: e.enraged ? 600 : 900, shade: 1100, sentinel: 1600 };
          e.cooldown = baseCD[e.type] || 1350;
        }
      } else if (dist < aggro && e.attack <= 0) {
        const speed = e.speed * dt / 1000;
        this.updateEnemyBehavior(e, dx, dz, dist, speed, dt);
      } else if (dist > aggro && this.area === "world") {
        // Return home
        const hdx = e.homeX - e.x, hdz = e.homeY - e.y, hdist = Math.hypot(hdx, hdz);
        if (hdist > 1.5) {
          const speed = e.speed * dt / 1000 * 0.5;
          const nx = e.x + (hdx / hdist) * speed, nz = e.y + (hdz / hdist) * speed;
          if (!isBlocked(nx, e.y, 0.6, this.area)) e.x = nx;
          if (!isBlocked(e.x, nz, 0.6, this.area)) e.y = nz;
        }
      }
      
      // Update mesh
      if (e.mesh) {
        e.mesh.position.x = e.x;
        e.mesh.position.z = e.y;
        e.mesh.rotation.y = e.direction;
        const gait = Math.sin(performance.now() * 0.012 + e.phase) * 0.32;
        e.legs?.forEach((leg, index) => {
          leg.rotation.x = gait * (index % 2 === 0 ? 1 : -1);
        });
        e.mesh.position.y = Math.abs(gait) * 0.035;
        
        // Health bar
        if (e.healthBar) {
          e.healthBar.scale.x = Math.max(0, e.health / e.maxHealth);
          e.healthBar.lookAt(this.camera.position.x, e.healthBar.position.y, this.camera.position.z);
        }
        
        // Telegraph indicator
        if (e.telegraph > 0) {
          if (!e.telegraphMesh) {
            const geo = new THREE.RingGeometry(0.8, 1.2, 16);
            const mat = new THREE.MeshBasicMaterial({ color: 0xb94135, transparent: true, opacity: 0.5, side: THREE.DoubleSide });
            e.telegraphMesh = new THREE.Mesh(geo, mat);
            e.telegraphMesh.rotation.x = -Math.PI / 2;
            e.mesh.add(e.telegraphMesh);
          }
          e.telegraphMesh.position.y = 0.1;
          e.telegraphMesh.material.opacity = 0.3 + Math.sin(performance.now() / 65) * 0.25;
          e.telegraphMesh.scale.setScalar(1 + Math.sin(performance.now() / 100) * 0.2);
        } else if (e.telegraphMesh) {
          e.mesh.remove(e.telegraphMesh);
          e.telegraphMesh.geometry.dispose();
          e.telegraphMesh.material.dispose();
          e.telegraphMesh = null;
        }
        
        // Shield effect
        if (e.shielded || e.shieldTimer > 0) {
          if (!e.shieldMesh) {
            const geo = new THREE.SphereGeometry(1.2, 16, 12);
            const mat = new THREE.MeshBasicMaterial({ color: 0xc1a665, transparent: true, opacity: 0.15, side: THREE.BackSide });
            e.shieldMesh = new THREE.Mesh(geo, mat);
            e.mesh.add(e.shieldMesh);
          }
          e.shieldMesh.position.y = e.height / 2;
          e.shieldMesh.material.opacity = 0.1 + Math.sin(performance.now() / 50) * 0.05;
        } else if (e.shieldMesh) {
          e.mesh.remove(e.shieldMesh);
          e.shieldMesh.geometry.dispose();
          e.shieldMesh.material.dispose();
          e.shieldMesh = null;
        }
      }
    }
    
    // Remove dead enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      if (this.enemies[i].dead) {
        const e = this.enemies[i];
        if (e.mesh) {
          this.scene.remove(e.mesh);
          e.mesh.traverse(obj => {
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) obj.material.dispose();
          });
        }
        this.enemies.splice(i, 1);
      }
    }
  }
  
  updateEnemyBehavior(e, dx, dz, dist, speed, dt) {
    const moveToward = (mx, mz, spd) => {
      const stepX = mx * spd, stepZ = mz * spd;
      const nx = e.x + stepX, nz = e.y + stepZ;
      if (!isBlocked(nx, e.y, 0.6, this.area)) e.x = nx;
      if (!isBlocked(e.x, nz, 0.6, this.area)) e.y = nz;
    };
    switch (e.behavior) {
      case "pack": // Wolf — flanking pack hunter
        if (dist > 2.2) {
          const angle = Math.atan2(dz, dx);
          const flank = angle + (e.id * 6.28 % 2 > Math.PI ? -1.3 : 1.3);
          const tx = (this.player.x + Math.cos(flank) * 2.5 - e.x);
          const ty = (this.player.z + Math.sin(flank) * 2.5 - e.y);
          const fd = Math.hypot(tx, ty);
          if (fd > 0.6) moveToward(tx / fd, ty / fd, speed);
        } else if (dist <= 2.2 && e.cooldown <= 0) {
          e.telegraph = e.telegraphTime;
        }
        e.direction = Math.atan2(dz, dx);
        break;
      case "swarm": // Hollow — relentless
        if (dist > 1.8) moveToward(dx / dist, dz / dist, speed);
        else if (e.cooldown <= 0) e.telegraph = e.telegraphTime;
        e.direction = Math.atan2(dz, dx);
        break;
      case "ethereal": // Wraith — phases through obstacles
        if (dist > 2.5) {
          const mx = dx / dist * speed * 0.8, mz = dz / dist * speed * 0.8;
          const nx = e.x + mx, nz = e.y + mz;
          if (!isBlocked(nx, e.y, 0.4, this.area)) e.x = nx;
          if (!isBlocked(e.x, nz, 0.4, this.area)) e.y = nz;
        } else if (e.cooldown <= 0) e.telegraph = e.telegraphTime;
        e.direction = Math.atan2(dz, dx);
        break;
      case "berserk": // Berserker — enrages, rushes
        if (e.health / e.maxHealth < 0.4 && !e.enraged) {
          e.enraged = true;
          e.speed *= 1.3;
          e.damage = Math.floor(e.damage * 1.3);
          e.telegraphTime = Math.floor(e.telegraphTime * 0.7);
          this.playTone(60, .3, "sawtooth");
          this.createTeleportParticles(e);
          if (e.bodyMaterial) e.bodyMaterial.emissive = new THREE.Color(0xdd2222);
        }
        if (dist > 2.2) {
          if (e.special <= 0 && dist > 5 && dist < 14 && Math.random() < 0.001 * dt) {
            e.special = 1500;
            moveToward(dx / dist, dz / dist, speed * 3);
          } else moveToward(dx / dist, dz / dist, speed);
        } else if (e.cooldown <= 0) e.telegraph = e.telegraphTime;
        e.direction = Math.atan2(dz, dx);
        break;
      case "assassin": // Shade — teleports behind player
        if (dist > 3) {
          if (e.teleportTimer <= 0 && dist > 4.5 && Math.random() < 0.0015 * dt) {
            const a = Math.atan2(dz, dx) + Math.PI + (Math.random() - 0.5) * 0.8;
            const nx = this.player.x + Math.cos(a) * 2.2, nz = this.player.z + Math.sin(a) * 2.2;
            if (!isBlocked(nx, nz, 0.6, this.area)) { e.x = nx; e.y = nz; e.teleportTimer = 2500; this.createTeleportParticles(e); }
          } else moveToward(dx / dist, dz / dist, speed);
        } else if (e.cooldown <= 0) e.telegraph = e.telegraphTime;
        e.direction = Math.atan2(dz, dx);
        break;
      case "tank": // Sentinel — slow, shields up when threatened
        if (dist > 2.8) moveToward(dx / dist, dz / dist, speed * 0.7);
        else if (e.cooldown <= 0) e.telegraph = e.telegraphTime;
        e.direction = Math.atan2(dz, dx);
        break;
    }
  }

  createTeleportParticles(enemy) {
    for (let i = 0; i < 10; i++) this.particles.push({ 
      x: enemy.x, y: 1, z: enemy.y, 
      vx: (Math.random() - .5) * 2, vy: Math.random() * 2, vz: (Math.random() - .5) * 2, 
      life: 200, color: 0xb890d8 
    });
  }
  
  updateBoss(dt) {
    if (this.area !== "dungeon" || this.boss.dead) return;
    const dist = Math.hypot(this.player.x - this.boss.x, this.player.z - this.boss.y);
    if (dist < 12) this.boss.active = true;
    if (!this.boss.active) return;
    
    this.boss.timer += dt; this.boss.attackCooldown -= dt;
    this.boss.shieldTimer = Math.max(0, this.boss.shieldTimer - dt);
    this.boss.shielded = this.boss.shieldTimer > 0;
    
    const hpRatio = this.boss.health / this.boss.maxHealth;
    if (hpRatio <= 0.5 && this.boss.phase === 1) {
      this.boss.phase = 2; this.boss.enraged = true; this.boss.attackCooldown = 1200;
      this.notify("THE KING'S WRATH AWAKENS");
      this.playTone(55, .5, "sawtooth"); this.shake = 15;
      if (this.boss.eyeMaterial) this.boss.eyeMaterial.color.setHex(0xff4444);
    }
    if (hpRatio <= 0.25 && this.boss.phase === 2) {
      this.boss.phase = 3; this.boss.attackCooldown = 800;
      this.notify("THE KING DESPERATELY CLINGS TO LIFE");
      this.playTone(45, .6, "sawtooth"); this.shake = 20;
    }
    
    if (this.boss.attackCooldown <= 0 && this.boss.telegraph <= 0 && this.boss.timer > 800) {
      const telegraphBase = this.boss.phase === 3 ? 600 : this.boss.phase === 2 ? 750 : 1050;
      this.boss.telegraph = telegraphBase;
      this.boss.attackCooldown = this.boss.phase === 3 ? 1000 : this.boss.phase === 2 ? 1400 : 2200;
      if (this.boss.phase >= 2 && Math.random() < 0.3) {
        this.boss.shielded = true; this.boss.shieldTimer = 2500;
      }
    }
    
    if (this.boss.telegraph > 0) {
      this.boss.telegraph -= dt;
      if (this.boss.telegraph <= 0) {
        const dmg = this.boss.phase === 3 ? 38 : this.boss.phase === 2 ? 30 : 22;
        if (dist < (this.boss.phase === 3 ? 7 : 5.5)) this.damagePlayer(dmg);
        if (this.boss.phase === 3) {
          for (let i = 0; i < 3; i++) setTimeout(() => {
            if (this.boss.dead) return;
            const angle = Math.atan2(this.player.z - this.boss.y, this.player.x - this.boss.x) + (i - 1) * 0.4;
            this.enemies.push(this.createEnemyMesh(makeEnemy("hollow", this.boss.x + Math.cos(angle) * 4, this.boss.y + Math.sin(angle) * 4, 1.1, this.area)));
          }, i * 200);
        }
        this.shake = 14; this.boss.timer = 0; this.playTone(52, .35, "sawtooth");
      }
    }
    
    // Move boss
    if (dist < 12 && dist > 4.5 && !this.boss.shielded) {
      const dx = this.player.x - this.boss.x, dz = this.player.z - this.boss.y, length = Math.hypot(dx, dz);
      const step = (this.boss.phase === 3 ? 0.22 : this.boss.phase === 2 ? 0.15 : 0.1) * dt / 1000;
      const nx = this.boss.x + dx / length * step;
      const nz = this.boss.y + dz / length * step;
      if (!isBlocked(nx, this.boss.y, 1.3, this.area)) this.boss.x = nx;
      if (!isBlocked(this.boss.x, nz, 1.3, this.area)) this.boss.y = nz;
    }
    
    this.doDamage(this.boss, weapons[this.player.weapon].damage);
    
    // Update boss mesh
    if (this.boss.mesh) {
      this.boss.mesh.position.x = this.boss.x;
      this.boss.mesh.position.z = this.boss.y;
      this.boss.mesh.lookAt(this.player.x, this.boss.mesh.position.y, this.player.z);
      
      // Health bar
      if (this.boss.healthBar) {
        this.boss.healthBar.scale.x = Math.max(0, this.boss.health / this.boss.maxHealth);
        this.boss.healthBar.lookAt(this.camera.position.x, this.boss.healthBar.position.y, this.camera.position.z);
      }
      
      // Telegraph
      if (this.boss.telegraph > 0) {
        if (!this.boss.telegraphMesh) {
          const geo = new THREE.RingGeometry(3, 4, 32);
          const mat = new THREE.MeshBasicMaterial({ color: 0xb94135, transparent: true, opacity: 0.4, side: THREE.DoubleSide });
          this.boss.telegraphMesh = new THREE.Mesh(geo, mat);
          this.boss.telegraphMesh.rotation.x = -Math.PI / 2;
          this.boss.mesh.add(this.boss.telegraphMesh);
        }
        this.boss.telegraphMesh.position.y = 0.1;
        this.boss.telegraphMesh.material.opacity = 0.13 + Math.sin(performance.now() / 65) * 0.1;
      } else if (this.boss.telegraphMesh) {
        this.boss.mesh.remove(this.boss.telegraphMesh);
        this.boss.telegraphMesh.geometry.dispose();
        this.boss.telegraphMesh.material.dispose();
        this.boss.telegraphMesh = null;
      }
      
      // Shield
      if (this.boss.shielded) {
        if (!this.boss.shieldMesh) {
          const geo = new THREE.SphereGeometry(5, 24, 24);
          const mat = new THREE.MeshBasicMaterial({ color: 0xc1a665, transparent: true, opacity: 0.15, side: THREE.BackSide });
          this.boss.shieldMesh = new THREE.Mesh(geo, mat);
          this.boss.mesh.add(this.boss.shieldMesh);
        }
        this.boss.shieldMesh.position.y = 1.75;
        this.boss.shieldMesh.material.opacity = 0.15 + Math.sin(performance.now() / 50) * 0.1;
      } else if (this.boss.shieldMesh) {
        this.boss.mesh.remove(this.boss.shieldMesh);
        this.boss.shieldMesh.geometry.dispose();
        this.boss.shieldMesh.material.dispose();
        this.boss.shieldMesh = null;
      }
    }
  }
  
  update(dt) {
    if (this.hitPause > 0) { this.hitPause -= dt; return; }
    if (this.player.comboTimer > 0) {
      this.player.comboTimer -= dt;
      if (this.player.comboTimer <= 0) this.player.combo = 0;
    }
    this.ui.combat?.classList.toggle("hidden", this.player.combo < 2);
    this.ui.combo && (this.ui.combo.textContent = String(this.player.combo));
    if (this.toastTimer > 0) { this.toastTimer -= dt; if (this.toastTimer <= 0) this.ui.toast?.classList.add("hidden"); }
    if (this.screenFlash > 0) { this.screenFlash -= dt; }
    this.swingCooldown = Math.max(0, this.swingCooldown - dt);
    this.player.attack = Math.max(0, this.player.attack - dt);
    this.player.invuln = Math.max(0, this.player.invuln - dt);
    this.player.roll = Math.max(0, this.player.roll - dt);
    this.player.dashCooldown = Math.max(0, this.player.dashCooldown - dt);
    this.player.critFlash = Math.max(0, this.player.critFlash - dt);
    this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + dt * (this.player.guard ? 3 : this.player.staminaRegen) / 1000);
    if (this.player.guard && this.player.stamina <= 0) this.player.guard = false;
    
    // Movement input
    this.moveState.forward = this.keys.has("w") || this.keys.has("arrowup");
    this.moveState.backward = this.keys.has("s") || this.keys.has("arrowdown");
    this.moveState.left = this.keys.has("a") || this.keys.has("arrowleft");
    this.moveState.right = this.keys.has("d") || this.keys.has("arrowright");
    
    // Double-tap dash
    if ((this.moveState.forward || this.moveState.backward || this.moveState.left || this.moveState.right) && this.player.dashAbility) {
      const dirKey = this.moveState.forward ? "w" : this.moveState.backward ? "s" : this.moveState.left ? "a" : "d";
      const lastPress = this.player.lastKeyPress || {};
      const now = performance.now();
      if (lastPress[dirKey] && now - lastPress[dirKey] < 250) { this.tryDash(); }
      lastPress[dirKey] = now; this.player.lastKeyPress = lastPress;
    }
    
    // Calculate movement direction relative to camera
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0));
    
    let moveX = 0, moveZ = 0;
    if (this.moveState.forward) { moveX += forward.x; moveZ += forward.z; }
    if (this.moveState.backward) { moveX -= forward.x; moveZ -= forward.z; }
    if (this.moveState.left) { moveX -= right.x; moveZ -= right.z; }
    if (this.moveState.right) { moveX += right.x; moveZ += right.z; }
    
    const moveLen = Math.hypot(moveX, moveZ);
    if (moveLen > 0) {
      moveX /= moveLen; moveZ /= moveLen;
      if (this.player.roll <= 0) {
        this.player.yaw = Math.atan2(moveZ, moveX); // Note: swapped for Three.js coordinates
      }
    }
    
    const speed = this.player.roll > 0 ? 190 * this.player.rollDist / 1000 : this.player.guard ? 63 / 1000 : 108 * this.player.moveSpeed / 1000;
    const mx = moveX * speed * dt;
    const mz = moveZ * speed * dt;
    
    if (mx !== 0 || mz !== 0) {
      let newX = this.player.x + mx;
      let newZ = this.player.z + mz;
      
      // Collision check
      if (!isBlocked(newX, this.player.z, 0.5, this.area)) this.player.x = newX;
      if (!isBlocked(this.player.x, newZ, 0.5, this.area)) this.player.z = newZ;
      
      // World bounds
      if (this.area === "world") {
        this.player.x = Math.max(2, Math.min(WORLD_W - 2, this.player.x));
        this.player.z = Math.max(2, Math.min(WORLD_H - 2, this.player.z));
      }
      
      if (performance.now() - this.lastMoveTime > 500 && this.player.roll <= 0) this.lastMoveTime = performance.now();
    }
    
    // Update camera position
    this.camera.position.x = this.player.x;
    this.camera.position.z = this.player.z;
    
    // Head bob
    if (moveLen > 0 && this.player.roll <= 0) {
      const bobSpeed = this.player.guard ? 8 : 12;
      this.camera.position.y = 1.6 + Math.sin(performance.now() * 0.001 * bobSpeed) * 0.05;
    } else {
      this.camera.position.y = 1.6;
    }
    
    // Screen shake
    if (this.shake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake * 0.01;
      this.camera.position.z += (Math.random() - 0.5) * this.shake * 0.01;
      this.shake *= 0.88;
      if (this.shake < 0.3) this.shake = 0;
    }
    
    // Screen flash
    if (this.screenFlash > 0) {
      this.renderer.toneMappingExposure = 1 + this.screenFlash / 300;
    } else {
      this.renderer.toneMappingExposure = 1;
    }
    
    this.updateEnemies(dt);
    this.updateBoss(dt);
    this.updateWeapon();
    this.updateParticles(dt);
    this.updatePickups(dt);
    this.updateInteractionPrompts();
    this.updateUI();
    
    if (Math.random() < 0.001) this.saveGame();
  }
  
  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt / 1000;
      p.y += p.vy * dt / 1000;
      p.z += p.vz * dt / 1000;
      p.vy -= 9.8 * dt / 1000; // gravity
      if (p.life <= 0 || p.y < 0) this.particles.splice(i, 1);
    }
  }
  
  updatePickups(dt) {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.life -= dt;
      const dist = Math.hypot(this.player.x - p.x, this.player.z - p.z);
      if (dist < 1.5) {
        if (p.type === "heal") { this.player.health = Math.min(this.player.maxHealth, this.player.health + 22); this.notify("A bitter draught. Vitality restored."); }
        else if (p.type === "soul") { this.player.souls += 1 + this.player.soulGain; this.gainXp(1); this.addCombo(); this.notify("Soul shard collected."); }
        else if (p.type === "skill") { this.player.skillPoints++; this.notify("Ancient knowledge absorbed. Skill point gained."); this.addLore("forbidden_tome"); }
        this.pickups.splice(i, 1); this.playTone(510, .1);
      } else if (p.life <= 0) this.pickups.splice(i, 1);
    }
  }
  
  updateInteractionPrompts() {
    const distToGate = Math.hypot(this.player.x - gate.x, this.player.z - gate.y);
    const distToDungeonGate = Math.hypot(this.player.x - dungeonGate.x, this.player.z - dungeonGate.y);
    const distToChapel = Math.hypot(this.player.x - chapel.x, this.player.z - chapel.y);
    const distToArchives = Math.hypot(this.player.x - archivesGate.x, this.player.z - archivesGate.y);
    
    const nearGate = this.area === "world" && distToGate < 4;
    const nearExit = this.area === "dungeon" && distToDungeonGate < 4;
    const nearChapel = this.area === "world" && distToChapel < 4;
    const nearArchives = this.area === "world" && distToArchives < 4 && this.player.level >= 5;
    const nearArchivesExit = this.area === "archives" && distToArchives < 4;
    
    this.ui.prompt?.classList.toggle("hidden", !(nearGate || nearExit || nearChapel || nearArchives || nearArchivesExit));
    if (nearGate) this.ui.prompt.innerHTML = "<kbd>E</kbd> &nbsp; DESCEND INTO THE DROWNED CRYPT";
    else if (nearExit) this.ui.prompt.innerHTML = "<kbd>E</kbd> &nbsp; RETURN TO THE WHISPERING FEN";
    else if (nearChapel) this.ui.prompt.innerHTML = "<kbd>E</kbd> &nbsp; REST AT THE CHAPEL ALTAR";
    else if (nearArchives) this.ui.prompt.innerHTML = "<kbd>E</kbd> &nbsp; ENTER THE ANCIENT ARCHIVES";
    else if (nearArchivesExit) this.ui.prompt.innerHTML = "<kbd>E</kbd> &nbsp; LEAVE THE ARCHIVES";
  }
  
  updateUI() {
    this.ui.health?.style.width && (this.ui.health.style.width = `${this.player.health / this.player.maxHealth * 100}%`);
    this.ui.healthValue && (this.ui.healthValue.textContent = `${Math.ceil(this.player.health)} / ${this.player.maxHealth}`);
    this.ui.stamina?.style.width && (this.ui.stamina.style.width = `${this.player.stamina / this.player.maxStamina * 100}%`);
    this.ui.staminaValue && (this.ui.staminaValue.textContent = `${Math.ceil(this.player.stamina)} / ${this.player.maxStamina}`);
    this.ui.souls && (this.ui.souls.textContent = String(this.player.souls));
    this.ui.coords && (this.ui.coords.textContent = `${String(Math.floor(this.player.x)).padStart(2, "0")} . ${String(Math.floor(this.player.z)).padStart(2, "0")}`);
    this.ui.questProgress && (this.ui.questProgress.style.width = this.area === "dungeon" ? `${Math.max(35, 100 - this.boss.health / this.boss.maxHealth * 65)}%` : this.area === "archives" ? `${Math.max(10, this.enemies.filter(e => !e.dead).length * 15)}%` : "10%");
    this.ui.level && (this.ui.level.textContent = this.roman(this.player.level));
    this.ui.xp && (this.ui.xp.textContent = `${this.player.xp} / ${this.xpNeeded()}`);
    this.ui.xpBar?.style.width && (this.ui.xpBar.style.width = `${Math.min(100, this.player.xp / this.xpNeeded() * 100)}%`);
    if (this.ui.skills) this.renderSkills();
    this.ui.skillPoints && (this.ui.skillPoints.textContent = this.player.skillPoints);
  }
  
  renderSkills() {
    this.ui.skills.innerHTML = "";
    for (const skill of skills) {
      const rank = this.player.skills[skill.id] || 0;
      const canUpgrade = rank < skill.maxRank && this.player.souls >= (skill.cost[rank] || 99) && this.player.skillPoints > 0;
      const el = document.createElement("div");
      el.className = "skill-item" + (canUpgrade ? " upgradable" : "") + (rank > 0 ? " ranked" : "");
      el.innerHTML = `
        <div class="skill-info">
          <b>${skill.name}</b> <span class="skill-rank">${rank}/${skill.maxRank}</span>
          <p>${skill.desc}</p>
        </div>
        <div class="skill-cost">${canUpgrade ? `<span class="cost">${skill.cost[rank]}</span> <span class="soul-icon">*</span>` : rank === skill.maxRank ? "MAX" : "LOCKED"}</div>
      `;
      if (canUpgrade) {
        el.addEventListener("click", () => this.upgradeSkill(skill.id));
      }
      this.ui.skills.appendChild(el);
    }
  }
  
  upgradeSkill(id) {
    const skill = skills.find(s => s.id === id);
    if (!skill) return;
    const rank = this.player.skills[id] || 0;
    if (rank >= skill.maxRank) return;
    const cost = skill.cost[rank];
    if (this.player.souls < cost || this.player.skillPoints <= 0) return;
    this.player.souls -= cost;
    this.player.skillPoints--;
    this.player.skills[id] = rank + 1;
    this.applySkillEffects();
    this.notify(`${skill.name} upgraded to rank ${rank + 1}.`);
    this.playTone(480, .15, "triangle");
    this.updateUI(); this.renderSkills(); this.saveGame();
  }
  
  applySkillEffects() {
    this.player.maxHealth = 100; this.player.maxStamina = 100; this.player.staminaRegen = 14;
    this.player.damageMult = 1; this.player.moveSpeed = 1; this.player.rollDist = 1;
    this.player.soulGain = 0; this.player.healOnKill = 0;
    this.player.blockReduction = 0.18; this.player.parryWindow = 80;
    this.player.critChance = 0; this.player.critMult = 1.5;
    this.player.dashAbility = false;
    for (const [id, rank] of Object.entries(this.player.skills)) {
      const skill = skills.find(s => s.id === id);
      if (skill) {
        const eff = skill.effect(rank);
        Object.assign(this.player, eff);
      }
    }
    this.player.maxHealth += (this.player.level - 1) * 8;
    this.player.maxStamina += (this.player.level - 1) * 5;
    this.player.health = Math.min(this.player.health, this.player.maxHealth);
    this.player.stamina = Math.min(this.player.stamina, this.player.maxStamina);
  }
  
  animate() {
    const dt = Math.min(50, this.clock.getDelta() * 1000);
    
    if (this.state === "playing") this.update(dt);

    // Keep the first-person torch carried just ahead of the camera.
    if (this.torchLight) {
      const torchOn = this.state === "playing" && !this.player?.dead;
      this.torchLight.visible = torchOn;
      if (torchOn) {
        const forward = new THREE.Vector3();
        this.camera.getWorldDirection(forward);
        const right = new THREE.Vector3().crossVectors(forward, this.camera.up).normalize();
        this.torchLight.position.copy(this.camera.position)
          .addScaledVector(forward, 0.65)
          .addScaledVector(right, 0.35);
        this.torchLight.position.y -= 0.15;

        const t = performance.now() * 0.001;
        this.torchLight.intensity = 1.45 + Math.sin(t * 11) * 0.12 + Math.sin(t * 23 + 1.7) * 0.08;
      }
    }

    // Render particles
    this.renderParticles();
    
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(() => this.animate());
  }
  
  renderParticles() {
    // Simple particle rendering using points
    if (this.particles.length === 0) return;
    
    if (!this.particleSystem) {
      const geo = new THREE.BufferGeometry();
      const positions = new Float32Array(this.particles.length * 3);
      const colors = new Float32Array(this.particles.length * 3);
      const sizes = new Float32Array(this.particles.length);
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
      
      const mat = new THREE.PointsMaterial({ 
        size: 0.1, 
        vertexColors: true, 
        transparent: true, 
        opacity: 0.8,
        sizeAttenuation: true
      });
      this.particleSystem = new THREE.Points(geo, mat);
      this.scene.add(this.particleSystem);
    }
    
    const positions = this.particleSystem.geometry.attributes.position.array;
    const colors = this.particleSystem.geometry.attributes.color.array;
    const sizes = this.particleSystem.geometry.attributes.size.array;
    
    // Resize if needed
    if (positions.length < this.particles.length * 3) {
      this.particleSystem.geometry.dispose();
      this.particleSystem.material.dispose();
      this.scene.remove(this.particleSystem);
      this.particleSystem = null;
      return this.renderParticles();
    }
    
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      positions[i * 3] = p.x;
      positions[i * 3 + 1] = p.y;
      positions[i * 3 + 2] = p.z;
      
      const color = new THREE.Color(p.color);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
      
      sizes[i] = 0.1 * (p.life / 500);
    }
    
    this.particleSystem.geometry.attributes.position.needsUpdate = true;
    this.particleSystem.geometry.attributes.color.needsUpdate = true;
    this.particleSystem.geometry.attributes.size.needsUpdate = true;
    this.particleSystem.geometry.setDrawRange(0, this.particles.length);
  }
  
  saveGame() {
    const data = {
      player: {
        x: this.player.x, z: this.player.z, yaw: this.player.yaw,
        health: this.player.health, maxHealth: this.player.maxHealth, stamina: this.player.stamina, maxStamina: this.player.maxStamina,
        weapon: this.player.weapon, souls: this.player.souls, level: this.player.level, xp: this.player.xp,
        skills: this.player.skills, skillPoints: this.player.skillPoints,
        damageMult: this.player.damageMult, moveSpeed: this.player.moveSpeed, rollDist: this.player.rollDist,
        soulGain: this.player.soulGain, healOnKill: this.player.healOnKill,
        blockReduction: this.player.blockReduction, parryWindow: this.player.parryWindow,
        critChance: this.player.critChance, critMult: this.player.critMult,
        dashAbility: this.player.dashAbility
      },
      area: this.area, boss: { health: this.boss.health, maxHealth: this.boss.maxHealth, dead: this.boss.dead, phase: this.boss.phase },
      discovered: Array.from(this.discovered), loreEntries: Array.from(this.loreEntries),
      difficulty: this.difficulty, version: 3
    };
    try { localStorage.setItem("ashenReachSave", JSON.stringify(data)); } catch (e) {}
  }
  
  loadGame() {
    try {
      const data = JSON.parse(localStorage.getItem("ashenReachSave") || "null");
      if (!data || data.version !== 3) return false;
      Object.assign(this.player, data.player);
      this.area = data.area;
      this.boss.health = data.boss.health; this.boss.maxHealth = data.boss.maxHealth; this.boss.dead = data.boss.dead; this.boss.phase = data.boss.phase;
      this.discovered.clear(); data.discovered.forEach(d => this.discovered.add(d));
      this.loreEntries.clear(); data.loreEntries.forEach(l => this.loreEntries.add(l));
      this.difficulty = data.difficulty || "normal";
      this.applySkillEffects();
      this.rebuildWorld();
      if (this.area === "dungeon") this.createBossMesh();
      return true;
    } catch (e) { return false; }
  }
  
  restart() {
    this.ui.ending?.classList.add("hidden"); this.area = "world"; this.player.x = 49; this.player.z = 40;
    this.player.health = 100; this.player.maxHealth = 100; this.player.stamina = 100; this.player.maxStamina = 100; this.player.staminaRegen = 14;
    this.player.dead = false; this.player.souls = 0; this.player.weapon = 0; this.player.level = 1; this.player.xp = 0;
    this.player.combo = 0; this.player.comboTimer = 0; this.player.skills = {}; this.player.skillPoints = 0;
    this.player.damageMult = 1; this.player.moveSpeed = 1; this.player.rollDist = 1;
    this.player.soulGain = 0; this.player.healOnKill = 0; this.player.blockReduction = 0.18; this.player.parryWindow = 80;
    this.player.critChance = 0; this.player.critMult = 1.5; this.player.dashAbility = false; this.player.dashCooldown = 0;
    this.boss.health = this.boss.maxHealth; this.boss.dead = false; this.boss.active = false; this.boss.phase = 1; this.boss.enraged = false; this.boss.shielded = false;
    this.ui.bossHud?.classList.add("hidden"); this.ui.location.textContent = "THE WHISPERING FEN"; this.ui.region.textContent = "THE ASHEN REACH";
    this.ui.hint.textContent = "FOLLOW THE OLD STONE ROAD EAST";
    if (this.ui.cryptState) this.ui.cryptState.textContent = "A sealed door beneath the earth";
    this.ui.questTitle.textContent = "A KING IN THE DARK"; this.ui.questDescription.textContent = "Find the old stone gate. Something stirs below.";
    this.discovered.clear(); this.loreEntries.clear();
    this.state = "playing"; this.rebuildWorld(); this.updateUI(); this.notify("A new journey begins."); this.controls.lock();
  }
}