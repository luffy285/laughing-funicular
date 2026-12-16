(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const mini = document.getElementById("minimap");
  const miniCtx = mini.getContext("2d");
  const ui = {
    start: document.getElementById("start-screen"), ending: document.getElementById("ending-screen"),
    health: document.getElementById("health-bar"), healthValue: document.getElementById("health-value"),
    stamina: document.getElementById("stamina-bar"), staminaValue: document.getElementById("stamina-value"),
    souls: document.getElementById("souls-value"), coords: document.getElementById("map-coordinates"),
    location: document.getElementById("location-title"), region: document.getElementById("region-label"),
    hint: document.getElementById("world-hint"), prompt: document.getElementById("interaction-prompt"),
    bossHud: document.getElementById("boss-hud"), bossBar: document.getElementById("boss-bar"),
    toast: document.getElementById("toast"), questTitle: document.getElementById("quest-title"),
    questDescription: document.getElementById("quest-description"), questProgress: document.getElementById("quest-progress"),
    cryptState: document.getElementById("crypt-state"), fenState: document.getElementById("fen-state"),
    level: document.getElementById("level-value"), xp: document.getElementById("xp-value"),
    xpBar: document.getElementById("xp-bar"), combat: document.getElementById("combat-readout"),
    combo: document.getElementById("combo-value"), skills: document.getElementById("skills-list"),
    skillPoints: document.getElementById("skill-points")
  };
  const TILE = 16;
  const WORLD_W = 100;
  const WORLD_H = 80;

  const weapons = [
    { id: "rustfang", name: "Rustfang", damage: 28, reach: 30, cooldown: 350, stamina: 15, arc: 1.15, color: "#d1c092", type: "sword", desc: "A warden's straight sword. Balanced." },
    { id: "cleaver", name: "Grave Cleaver", damage: 48, reach: 32, cooldown: 670, stamina: 25, arc: 1.0, color: "#be8b6c", type: "heavy", desc: "Heavy blade. High impact, slow." },
    { id: "spear", name: "Thorn Spear", damage: 21, reach: 45, cooldown: 280, stamina: 12, arc: .75, color: "#c5cf9b", type: "spear", desc: "Long reach. Quick strikes." },
    { id: "dagger", name: "Shadow Dagger", damage: 16, reach: 22, cooldown: 180, stamina: 8, arc: 1.4, color: "#b8a8c8", type: "dagger", desc: "Fast, short range. High crit chance." },
    { id: "hammer", name: "Mournful Hammer", damage: 62, reach: 28, cooldown: 900, stamina: 35, arc: 1.2, color: "#c8a070", type: "heavy", desc: "Crushing blows. Stuns enemies." },
    { id: "bow", name: "Ashen Longbow", damage: 35, reach: 180, cooldown: 500, stamina: 18, arc: .4, color: "#a8b890", type: "ranged", desc: "Ranged. Hold to charge." }
  ];

  const skills = [
    { id: "vitality", name: "Vitality", maxRank: 5, cost: [1,2,3,4,5], effect: (rank) => ({ maxHealth: rank * 12 }), desc: "Increase maximum health by 12 per rank." },
    { id: "endurance", name: "Endurance", maxRank: 5, cost: [1,2,3,4,5], effect: (rank) => ({ maxStamina: rank * 8, staminaRegen: rank * 1.5 }), desc: "Increase stamina and regeneration." },
    { id: "strength", name: "Strength", maxRank: 5, cost: [1,2,3,4,5], effect: (rank) => ({ damageMult: 1 + rank * 0.08 }), desc: "Increase all damage by 8% per rank." },
    { id: "agility", name: "Agility", maxRank: 5, cost: [1,2,3,4,5], effect: (rank) => ({ moveSpeed: 1 + rank * 0.05, rollDist: 1 + rank * 0.1 }), desc: "Increase movement and roll distance." },
    { id: "soulSiphon", name: "Soul Siphon", maxRank: 3, cost: [2,3,4], effect: (rank) => ({ soulGain: rank, healOnKill: rank * 2 }), desc: "Gain extra souls and heal on kill." },
    { id: "parryMaster", name: "Parry Master", maxRank: 3, cost: [2,3,4], effect: (rank) => ({ blockReduction: 0.18 + rank * 0.07, parryWindow: 80 + rank * 40 }), desc: "Better blocking. Chance to parry." },
    { id: "criticalEye", name: "Critical Eye", maxRank: 3, cost: [2,3,4], effect: (rank) => ({ critChance: rank * 0.1, critMult: 1.5 + rank * 0.25 }), desc: "Chance for critical hits." },
    { id: "ashenWalk", name: "Ashen Walk", maxRank: 1, cost: [5], effect: () => ({ dashAbility: true }), desc: "Unlock dash (double-tap move)." }
  ];

  const player = {
    x: 49 * TILE, y: 40 * TILE, dir: 0,
    health: 100, maxHealth: 100, stamina: 100, maxStamina: 100, staminaRegen: 14,
    weapon: 0, souls: 0, level: 1, xp: 0,
    combo: 0, comboTimer: 0,
    roll: 0, rollX: 0, rollY: 0, invuln: 0,
    attack: 0, attackHit: new Set(), guard: false, dead: false,
    skills: {}, skillPoints: 0,
    damageMult: 1, moveSpeed: 1, rollDist: 1,
    soulGain: 0, healOnKill: 0,
    blockReduction: 0.18, parryWindow: 80,
    critChance: 0, critMult: 1.5,
    dashAbility: false, dashCooldown: 0, dashDir: 0,
    critFlash: 0
  };

  const keys = new Set();
  const enemies = [];
  const particles = [];
  const pickups = [];
  const discovered = new Set();
  const loreEntries = new Set();
  let state = "title";
  let area = "world";
  let lastTime = 0;
  let toastTimer = 0;
  let swingCooldown = 0;
  let shake = 0;
  let hitPause = 0;
  let soundOn = false;
  let audioCtx = null;
  let dungeonEnemiesSpawned = false;
  let lastMoveTime = 0;
  let attackMouse = false;
  let screenFlash = 0;
  let difficulty = "normal";

  const gate = { x: 55 * TILE, y: 32 * TILE };
  const chapel = { x: 26 * TILE, y: 54 * TILE };
  const dungeonGate = { x: 50 * TILE, y: 68 * TILE };
  const archivesGate = { x: 78 * TILE, y: 22 * TILE };
  const boss = {
    x: 50 * TILE, y: 27 * TILE,
    health: 450, maxHealth: 450,
    active: false, timer: 0, telegraph: 0, attackCooldown: 1800,
    dead: false, attackSeq: 0, phase: 1,
    enraged: false, shielded: false, shieldTimer: 0
  };

  function hash(x, y) {
    let n = Math.imul(x ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(y ^ 0xc2b2ae35, 0x27d4eb2f);
    n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
    n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
    return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
  }
  function inRect(x, y, rx, ry, rw, rh) { return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh; }
  function terrainAt(tx, ty) {
    if (area === "dungeon") {
      if (tx < 7 || ty < 6 || tx > 92 || ty > 74) return "wall";
      if ((tx === 26 || tx === 74) && ty > 12 && ty < 67) return "wall";
      if (ty === 17 && tx > 26 && tx < 74) return "wall";
      if (ty === 57 && tx > 26 && tx < 74 && (tx < 48 || tx > 52)) return "wall";
      if (inRect(tx, ty, 15, 23, 3, 3) || inRect(tx, ty, 81, 47, 3, 3)) return "pillar";
      if (hash(tx, ty) > .975) return "crack";
      return "stone";
    }
    if (area === "archives") {
      if (tx < 5 || ty < 5 || tx > 94 || ty > 75) return "wall";
      if ((tx === 20 || tx === 79) && ty > 10 && ty < 70) return "wall";
      if (ty === 15 && tx > 20 && tx < 80) return "wall";
      if (ty === 60 && tx > 20 && tx < 80 && (tx < 48 || tx > 52)) return "wall";
      if (inRect(tx, ty, 12, 25, 4, 4) || inRect(tx, ty, 84, 50, 4, 4) || inRect(tx, ty, 48, 38, 4, 4)) return "bookshelf";
      if (hash(tx, ty) > .985) return "rune";
      return "archive_floor";
    }
    if (tx < 1 || ty < 1 || tx >= WORLD_W - 1 || ty >= WORLD_H - 1) return "water";
    const road = Math.abs(ty - (40 + Math.sin(tx * .085) * 5 + Math.sin(tx * .037) * 7)) < 1.7;
    const chapelRoad = Math.abs(tx - (33 + Math.sin(ty * .09) * 4)) < 1.2 && ty > 45 && ty < 57;
    if (road || chapelRoad || (Math.abs(tx - 55) < 1.4 && ty > 29 && ty < 39)) return "road";
    if (inRect(tx, ty, 21, 48, 12, 12)) return hash(tx, ty) > .6 ? "stone" : "moss";
    if (inRect(tx, ty, 21, 48, 12, 2) || inRect(tx, ty, 21, 58, 12, 2) || inRect(tx, ty, 21, 48, 2, 12) || inRect(tx, ty, 31, 48, 2, 12)) return "stone";
    const forest = tx > 63 && ty > 12 && ty < 68;
    const bog = ty > 56 || tx < 18;
    const r = hash(tx, ty);
    if (forest && r > .84) return "tree";
    if (bog && r > .94) return "water";
    if (r > .966) return "rock";
    if (r > .91) return "moss";
    return "grass";
  }
  function isBlocked(x, y, radius = 5) {
    const points = [[-radius, -radius], [radius, -radius], [-radius, radius], [radius, radius]];
    for (const [ox, oy] of points) {
      const tx = Math.floor((x + ox) / TILE), ty = Math.floor((y + oy) / TILE);
      const terrain = terrainAt(tx, ty);
      if (terrain === "wall" || terrain === "water" || terrain === "tree" || terrain === "rock" || terrain === "pillar" || terrain === "bookshelf") return true;
    }
    return false;
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.imageSmoothingEnabled = false;
  }
  window.addEventListener("resize", resize);
  resize();

  function seededEnemies() {
    enemies.length = 0;
    if (area === "world") {
      for (let i = 0; i < 17; i++) {
        let x, y, attempts = 0;
        do {
          x = (11 + hash(i, 221) * 78) * TILE;
          y = (9 + hash(i, 487) * 60) * TILE;
          attempts++;
        } while ((Math.hypot(x - player.x, y - player.y) < 145 || isBlocked(x, y, 7)) && attempts < 30);
        if (attempts < 30) {
          const roll = hash(i, 999);
          let type = roll < 0.3 ? "wolf" : roll < 0.55 ? "hollow" : roll < 0.75 ? "wraith" : roll < 0.9 ? "berserker" : "shade";
          enemies.push(makeEnemy(type, x, y, 1 + (difficulty === "hard" ? 0.2 : 0)));
        }
      }
    } else if (area === "dungeon") {
      enemies.push(makeEnemy("hollow", 34 * TILE, 34 * TILE, 1.25));
      enemies.push(makeEnemy("wraith", 66 * TILE, 40 * TILE, 1.2));
      enemies.push(makeEnemy("wolf", 40 * TILE, 49 * TILE, 1.45));
      enemies.push(makeEnemy("hollow", 58 * TILE, 48 * TILE, 1.25));
      enemies.push(makeEnemy("sentinel", 50 * TILE, 34 * TILE, 1.4));
      enemies.push(makeEnemy("shade", 30 * TILE, 55 * TILE, 1.3));
    } else if (area === "archives") {
      enemies.push(makeEnemy("sentinel", 35 * TILE, 30 * TILE, 1.5));
      enemies.push(makeEnemy("sentinel", 65 * TILE, 30 * TILE, 1.5));
      enemies.push(makeEnemy("shade", 50 * TILE, 45 * TILE, 1.4));
      enemies.push(makeEnemy("berserker", 30 * TILE, 55 * TILE, 1.6));
      enemies.push(makeEnemy("wraith", 70 * TILE, 55 * TILE, 1.4));
    }
  }
  function makeEnemy(type, x, y, scale = 1) {
    const enemySpec = {
      // Wolf: Pack hunter, flanking behavior
      wolf: {
        health: 52, speed: 42, damage: 14, color: "#5b5143", telegraph: 400,
        behavior: "pack", abilities: ["flank"]
      },
      // Hollow: Relentless swarmer, basic but numerous
      hollow: {
        health: 72, speed: 22, damage: 12, color: "#555749", telegraph: 600,
        behavior: "swarm", abilities: []
      },
      // Wraith: Ethereal, teleporting, hard to hit
      wraith: {
        health: 62, speed: 26, damage: 12, color: "#8a8b8b", telegraph: 620,
        behavior: "ethereal", abilities: ["teleport"]
      },
      // Berserker: High damage, enrages when low health
      berserker: {
        health: 92, speed: 32, damage: 20, color: "#7a3a3a", telegraph: 320,
        behavior: "berserk", abilities: ["enrage", "rush"]
      },
      // Shade: Fast, teleporting, critical hits
      shade: {
        health: 46, speed: 36, damage: 15, color: "#4a3a5a", telegraph: 480,
        behavior: "assassin", abilities: ["teleport", "crit"]
      },
      // Sentinel: Tanky, shields, slow but deadly
      sentinel: {
        health: 130, speed: 18, damage: 24, color: "#5a5a6a", telegraph: 750,
        behavior: "tank", abilities: ["shield", "stomp"]
      }
    };
    const spec = enemySpec[type] || enemySpec.wolf;
    return {
      id: Math.random(), type, x, y, homeX: x, homeY: y,
      health: spec.health * scale, maxHealth: spec.health * scale,
      speed: spec.speed * (area === "dungeon" ? 1.05 : area === "archives" ? 1.1 : 1),
      damage: spec.damage, color: spec.color, telegraphTime: spec.telegraph,
      behavior: spec.behavior,
      abilities: spec.abilities,
      attack: 0, cooldown: 400 + Math.random() * 800, telegraph: 0,
      phase: Math.random() * 5, dead: false, hitFlash: 0, direction: 0,
      special: 0, shielded: false, shieldTimer: 0, teleportTimer: 0,
      enraged: false, combo: 0
    };
  }
  seededEnemies();

  function saveGame() {
    const data = {
      player: {
        x: player.x, y: player.y, dir: player.dir,
        health: player.health, maxHealth: player.maxHealth, stamina: player.stamina, maxStamina: player.maxStamina,
        weapon: player.weapon, souls: player.souls, level: player.level, xp: player.xp,
        skills: player.skills, skillPoints: player.skillPoints,
        damageMult: player.damageMult, moveSpeed: player.moveSpeed, rollDist: player.rollDist,
        soulGain: player.soulGain, healOnKill: player.healOnKill,
        blockReduction: player.blockReduction, parryWindow: player.parryWindow,
        critChance: player.critChance, critMult: player.critMult,
        dashAbility: player.dashAbility
      },
      area, boss: { health: boss.health, maxHealth: boss.maxHealth, dead: boss.dead, phase: boss.phase },
      discovered: Array.from(discovered), loreEntries: Array.from(loreEntries),
      difficulty, version: 2
    };
    try { localStorage.setItem("ashenReachSave", JSON.stringify(data)); } catch (e) {}
  }
  function loadGame() {
    try {
      const data = JSON.parse(localStorage.getItem("ashenReachSave") || "null");
      if (!data || data.version !== 2) return false;
      Object.assign(player, data.player);
      area = data.area;
      boss.health = data.boss.health; boss.maxHealth = data.boss.maxHealth; boss.dead = data.boss.dead; boss.phase = data.boss.phase;
      discovered.clear(); data.discovered.forEach(d => discovered.add(d));
      loreEntries.clear(); data.loreEntries.forEach(l => loreEntries.add(l));
      difficulty = data.difficulty || "normal";
      applySkillEffects();
      return true;
    } catch (e) { return false; }
  }
  function applySkillEffects() {
    player.maxHealth = 100; player.maxStamina = 100; player.staminaRegen = 14;
    player.damageMult = 1; player.moveSpeed = 1; player.rollDist = 1;
    player.soulGain = 0; player.healOnKill = 0;
    player.blockReduction = 0.18; player.parryWindow = 80;
    player.critChance = 0; player.critMult = 1.5;
    player.dashAbility = false;
    for (const [id, rank] of Object.entries(player.skills)) {
      const skill = skills.find(s => s.id === id);
      if (skill) {
        const eff = skill.effect(rank);
        Object.assign(player, eff);
      }
    }
    player.maxHealth += (player.level - 1) * 8;
    player.maxStamina += (player.level - 1) * 5;
    player.health = Math.min(player.health, player.maxHealth);
    player.stamina = Math.min(player.stamina, player.maxStamina);
  }

  function startGame() {
    state = "playing";
    ui.start.classList.add("hidden");
    updateUI();
    notify("The old road leads east. Keep your shield close.");
    lastTime = performance.now();
    requestAnimationFrame(loop);
    if (soundOn) playTone(180, .08);
  }

  function playTone(freq, duration, type = "sine") {
    if (!soundOn) return;
    try {
      audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.type = type; osc.frequency.value = freq; gain.gain.value = .045;
      gain.gain.exponentialRampToValueAtTime(.001, audioCtx.currentTime + duration);
      osc.connect(gain); gain.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime + duration);
    } catch (error) { console.warn("Audio playback is unavailable.", error); }
  }
  function notify(message) {
    ui.toast.textContent = message;
    ui.toast.classList.remove("hidden");
    toastTimer = 2400;
  }
  function xpNeeded() { return 10 + (player.level - 1) * 8; }
  function gainXp(amount) {
    player.xp += amount;
    while (player.xp >= xpNeeded()) {
      const required = xpNeeded();
      player.xp -= required;
      player.level++;
      player.skillPoints++;
      player.maxHealth += 8;
      player.maxStamina += 5;
      player.health = player.maxHealth;
      player.stamina = player.maxStamina;
      notify(`RENOWN ${roman(player.level)} - Strength and spirit restored. Skill point gained.`);
      playTone(390 + player.level * 25, .28, "triangle");
    }
  }
  function roman(value) {
    let text = "";
    const table = [[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]];
    for (const [number, token] of table) while (value >= number) { text += token; value -= number; }
    return text;
  }
  function addCombo(amount = 1) {
    player.combo = Math.min(99, player.combo + amount);
    player.comboTimer = 4200;
  }
  function switchWeapon(index) {
    if (index < 0 || index >= weapons.length || player.weapon === index) return;
    player.weapon = index;
    document.querySelectorAll(".equipment[data-slot]").forEach((el, i) => el.classList.toggle("active", i === index));
    notify(`${weapons[index].name} equipped.`);
    playTone(240, .045);
  }
  function attack() {
    if (state !== "playing" || player.dead || player.attack > 0 || swingCooldown > 0 || player.roll > 0 || player.stamina < weapons[player.weapon].stamina) return;
    player.stamina -= weapons[player.weapon].stamina;
    player.attack = weapons[player.weapon].cooldown;
    player.attackHit.clear();
    swingCooldown = weapons[player.weapon].cooldown * .78;
    const w = weapons[player.weapon];
    playTone(w.type === "heavy" ? 105 : w.type === "spear" ? 290 : w.type === "dagger" ? 420 : w.type === "ranged" ? 380 : 210, .12, w.type === "heavy" ? "sawtooth" : "triangle");
  }
  function beginRoll() {
    if (state !== "playing" || player.dead || player.roll > 0 || player.stamina < 24) return;
    player.stamina -= 24;
    let dx = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
    let dy = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0);
    if (!dx && !dy) { dx = Math.cos(player.dir); dy = Math.sin(player.dir); }
    const len = Math.hypot(dx, dy) || 1;
    player.rollX = dx / len; player.rollY = dy / len; player.roll = 320 * player.rollDist; player.invuln = 380;
    playTone(125, .1, "triangle");
  }
  function tryDash() {
    if (!player.dashAbility || player.dashCooldown > 0 || player.roll > 0 || player.stamina < 30) return false;
    let dx = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
    let dy = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0);
    if (!dx && !dy) return false;
    const len = Math.hypot(dx, dy);
    dx /= len; dy /= len;
    player.dashCooldown = 800; player.stamina -= 30; player.invuln = 200;
    player.rollX = dx; player.rollY = dy; player.roll = 180; player.dashDir = Math.atan2(dy, dx);
    playTone(280, .08, "square");
    for (let i = 0; i < 8; i++) particles.push({ x: player.x, y: player.y, vx: (Math.random() - .5) * 120, vy: (Math.random() - .5) * 120, life: 200, color: "#c1a665" });
    return true;
  }
  function interact() {
    if (state !== "playing") return;
    if (area === "world" && Math.hypot(player.x - gate.x, player.y - gate.y) < 40) {
      area = "dungeon"; player.x = 50 * TILE; player.y = 63 * TILE; player.health = Math.min(player.maxHealth, player.health + 20);
      boss.health = boss.maxHealth; boss.dead = false; boss.active = false; boss.attackCooldown = 1700; boss.phase = 1; boss.enraged = false; boss.shielded = false; dungeonEnemiesSpawned = true;
      seededEnemies(); ui.bossHud.classList.remove("hidden"); ui.location.textContent = "THE DROWNED CRYPT";
      ui.region.textContent = "BENEATH THE REACH"; ui.hint.textContent = "THE HOLLOW KING WAITS BELOW";
      ui.cryptState.textContent = "The king stirs in the deep"; ui.questTitle.textContent = "THE HOLLOW KING";
      ui.questDescription.textContent = "Survive the crypt. Face the thing on the throne.";
      ui.questProgress.style.width = "35%"; notify("The air turns cold. The king has sensed you.");
      discover("dungeon_entrance");
      return;
    }
    if (area === "dungeon" && Math.hypot(player.x - dungeonGate.x, player.y - dungeonGate.y) < 45) {
      area = "world"; player.x = gate.x; player.y = gate.y + 35; ui.bossHud.classList.add("hidden");
      ui.location.textContent = "THE WHISPERING FEN"; ui.region.textContent = "THE ASHEN REACH";
      ui.hint.textContent = "FOLLOW THE OLD STONE ROAD EAST"; notify("The fen breathes again. The crypt remains below.");
      seededEnemies(); return;
    }
    if (area === "world" && Math.hypot(player.x - chapel.x, player.y - chapel.y) < 43) {
      if (player.health < player.maxHealth) { player.health = Math.min(player.maxHealth, player.health + 28); notify("The chapel's last ember mends your wounds."); playTone(410, .2); }
      else notify("A cold altar. It remembers the old wardens.");
      discover("chapel");
      return;
    }
    if (area === "world" && Math.hypot(player.x - archivesGate.x, player.y - archivesGate.y) < 40 && player.level >= 5) {
      area = "archives"; player.x = 50 * TILE; player.y = 68 * TILE; player.health = Math.min(player.maxHealth, player.health + 15);
      seededEnemies(); ui.location.textContent = "THE ANCIENT ARCHIVES";
      ui.region.textContent = "FORGOTTEN KNOWLEDGE"; ui.hint.textContent = "THE BOOKS REMEMBER WHAT MEN FORGET";
      ui.questTitle.textContent = "THE ARCHIVIST'S SECRET";
      ui.questDescription.textContent = "Find the forbidden tome. Awaken what sleeps in ink.";
      ui.questProgress.style.width = "10%"; notify("Dust stirs. Something watches from the shelves.");
      discover("archives_entrance");
      return;
    }
    if (area === "archives" && Math.hypot(player.x - archivesGate.x, player.y - archivesGate.y) < 45) {
      area = "world"; player.x = archivesGate.x; player.y = archivesGate.y + 35;
      ui.location.textContent = "THE WHISPERING FEN"; ui.region.textContent = "THE ASHEN REACH";
      ui.hint.textContent = "FOLLOW THE OLD STONE ROAD EAST"; notify("The archives fall silent behind you.");
      seededEnemies(); return;
    }
    notify("Nothing here answers your call.");
  }
  function discover(id) {
    if (!discovered.has(id)) {
      discovered.add(id);
      saveGame();
    }
  }
  function addLore(id) {
    if (!loreEntries.has(id)) {
      loreEntries.add(id);
      notify(`Lore found: ${id.replace(/_/g, ' ')}`);
      saveGame();
    }
  }
  function doDamage(target, damage) {
    if (target.dead || player.attack <= 0 || player.attackHit.has(target.id || "boss")) return;
    const weapon = weapons[player.weapon];
    const dx = target.x - player.x, dy = target.y - player.y, distance = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const angleDiff = Math.atan2(Math.sin(angle - player.dir), Math.cos(angle - player.dir));
    const reachBonus = target === boss ? 17 : 8;
    if (distance > weapon.reach + reachBonus || Math.abs(angleDiff) > weapon.arc) return;
    player.attackHit.add(target.id || "boss");
    let finalDamage = Math.floor((damage + (player.combo >= 5 ? Math.floor(player.combo / 5) : 0)) * player.damageMult);
    let isCrit = false;
    // Sentinel shield - absorb damage while active
    if (target.type === "sentinel") {
      if (target.shieldTimer > 0) {
        finalDamage = Math.floor(finalDamage * 0.35);
        target.shieldTimer = Math.max(0, target.shieldTimer - 180);
        if (target.shieldTimer <= 0) {
          target.shielded = false;
          playTone(180, .12, "sawtooth");
          for (let i = 0; i < 10; i++) particles.push({ x: target.x, y: target.y, vx: (Math.random() - .5) * 50, vy: (Math.random() - .5) * 50, life: 400, color: "#8aa" });
        } else {
          playTone(520, .08, "triangle");
          for (let i = 0; i < 4; i++) particles.push({ x: target.x, y: target.y, vx: (Math.random() - .5) * 30, vy: (Math.random() - .5) * 30, life: 200, color: "#8aa" });
        }
      } else if (target.cooldown <= 0 && Math.random() < 0.08) {
        target.shielded = true; target.shieldTimer = 2000;
        playTone(220, .15, "triangle");
        for (let i = 0; i < 8; i++) particles.push({ x: target.x, y: target.y, vx: (Math.random() - .5) * 30, vy: (Math.random() - .5) * 30, life: 300, color: "#8aa" });
        notify("The sentinel raises its ancient shield.");
      }
    }
    if (Math.random() < player.critChance) { finalDamage = Math.floor(finalDamage * player.critMult); isCrit = true; player.critFlash = 150; }
    target.health -= finalDamage;
    addCombo();
    hitPause = 60; shake = Math.max(shake, isCrit ? 10 : 6);
    if (isCrit) screenFlash = 120;
    if (target === boss) {
      playTone(72, .2, "sawtooth");
      if (target.health <= 0) {
        target.health = 0; target.dead = true; target.active = false; state = "won";
        ui.bossHud.classList.add("hidden"); ui.ending.classList.remove("hidden");
        player.souls += 80 + player.soulGain; updateUI(); gainXp(12);
        addLore("hollow_king_defeated");
      }
    } else {
      target.hitFlash = 150; target.cooldown = Math.max(target.cooldown, 300);
      if (target.health <= 0) {
        target.dead = true;
        const baseSouls = target.type === "wraith" ? 3 : target.type === "berserker" ? 4 : target.type === "sentinel" ? 5 : 2;
        player.souls += baseSouls + player.soulGain;
        if (player.healOnKill > 0) player.health = Math.min(player.maxHealth, player.health + player.healOnKill);
        gainXp(target.type === "wraith" ? 4 : target.type === "berserker" ? 5 : target.type === "sentinel" ? 6 : 3);
        for (let i = 0; i < 8; i++) particles.push({ x: target.x, y: target.y, vx: (Math.random() - .5) * 80, vy: (Math.random() - .5) * 80, life: 600 + Math.random() * 400, color: target.type === "wraith" ? "#a4a4b7" : target.type === "shade" ? "#b890d8" : target.type === "berserker" ? "#d86060" : "#b5a56d" });
        if (Math.random() < .44) pickups.push({ x: target.x, y: target.y, life: 25000, type: "soul" });
        if (Math.random() < .16) pickups.push({ x: target.x, y: target.y, life: 25000, type: "heal" });
        if (target.type === "sentinel") pickups.push({ x: target.x, y: target.y, life: 25000, type: "skill" });
        playTone(80, .12, "triangle");
      }
    }
  }
  function damagePlayer(amount) {
    if (player.invuln > 0 || player.dead || state !== "playing") return;
    let blocked = false;
    if (player.guard && player.stamina > 0) {
      const parryChance = Math.random() < 0.15 + (player.parryWindow - 80) / 400;
      if (parryChance && player.parryWindow > 80) {
        player.stamina = Math.max(0, player.stamina - amount * 0.5);
        amount = 0; blocked = true;
        playTone(520, .1, "triangle");
        for (let i = 0; i < 6; i++) particles.push({ x: player.x, y: player.y, vx: (Math.random() - .5) * 60, vy: (Math.random() - .5) * 60, life: 300, color: "#ffd700" });
        notify("PARRY!");
      } else {
        player.stamina = Math.max(0, player.stamina - amount * 1.15);
        amount = Math.floor(amount * player.blockReduction);
        blocked = true; playTone(340, .06, "triangle");
      }
    } else playTone(75, .15, "sawtooth");
    player.health = Math.max(0, player.health - amount);
    player.invuln = blocked ? 180 : 560;
    shake = Math.max(shake, 8); screenFlash = Math.max(screenFlash, blocked ? 40 : 100);
    updateUI();
    if (player.health <= 0) {
      player.dead = true; state = "dead"; notify("The fen takes you. The old road will still be there.");
      setTimeout(() => {
        if (state !== "dead") return;
        player.health = Math.floor(player.maxHealth * 0.65); player.stamina = player.maxStamina; player.dead = false; player.invuln = 1600;
        if (area === "dungeon") { area = "world"; player.x = gate.x; player.y = gate.y + 35; ui.bossHud.classList.add("hidden"); }
        if (area === "archives") { area = "world"; player.x = archivesGate.x; player.y = archivesGate.y + 35; }
        state = "playing"; seededEnemies(); updateUI(); notify("The wardens' ember brings you back. Keep your soul shards.");
      }, 1500);
    }
  }
  function updateEnemies(dt) {
    const aliveEnemies = enemies.filter(e => !e.dead);
    for (const e of aliveEnemies) {
      if (e.dead) continue;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.cooldown -= dt; e.attack = Math.max(0, e.attack - dt);
      e.special = Math.max(0, e.special - dt);
      e.teleportTimer = Math.max(0, e.teleportTimer - dt);
      if (e.shieldTimer > 0) { e.shieldTimer = Math.max(0, e.shieldTimer - dt); e.shielded = e.shieldTimer > 0; }
      const dx = player.x - e.x, dy = player.y - e.y, dist = Math.hypot(dx, dy);
      const aggro = area === "dungeon" ? 220 : area === "archives" ? 250 : 160;
      if (e.telegraph > 0) {
        e.telegraph -= dt;
        if (e.telegraph <= 0) {
          let dmg = e.damage;
          if (e.type === "berserker") dmg = Math.floor(dmg * (e.enraged ? 1.5 : 1.3));
          if (e.type === "sentinel") {
            dmg = Math.floor(dmg * 1.2);
            if (e.shieldTimer <= 0) { e.shielded = true; e.shieldTimer = 2000; playTone(220, .2, "triangle"); for (let i = 0; i < 8; i++) particles.push({ x: e.x, y: e.y, vx: (Math.random() - .5) * 40, vy: (Math.random() - .5) * 40, life: 300, color: "#e2b97a" }); }
          }
          if (e.type === "shade") dmg = Math.floor(dmg * 1.5);
          if (dist < 45) {
            damagePlayer(dmg);
            if (e.type === "wolf" && e.abilities.includes("flank")) {
              for (const o of aliveEnemies) if (o !== e && o.type === "wolf" && o.cooldown <= 0 && Math.hypot(player.x - o.x, player.y - o.y) < 55) { o.telegraph = o.telegraphTime * 0.6; o.cooldown = 1050; }
            }
          }
          const baseCD = { wolf: 1050, hollow: 1350, wraith: 1400, berserker: e.enraged ? 600 : 900, shade: 1100, sentinel: 1600 };
          e.cooldown = baseCD[e.type] || 1350;
        }
      } else if (dist < aggro && e.attack <= 0) {
        const speed = e.speed * dt / 1000;
        updateEnemyBehavior(e, dx, dy, dist, speed, dt);
      } else if (dist > aggro && area === "world") {
        const hdx = e.homeX - e.x, hdy = e.homeY - e.y, hdist = Math.hypot(hdx, hdy);
        if (hdist > 20) {
          const speed = e.speed * dt / 1000 * 0.5;
          const mx = hdx / hdist * speed, my = hdy / hdist * speed;
          if (!isBlocked(e.x + mx, e.y, 6)) e.x += mx;
          if (!isBlocked(e.x, e.y + my, 6)) e.y += my;
        }
      }
    }
    for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].dead) enemies.splice(i, 1);
  }
  function updateEnemyBehavior(e, dx, dy, dist, speed, dt) {
    const moveToward = (tx, ty, spd) => {
      const mx = tx * spd, my = ty * spd;
      if (!isBlocked(e.x + mx, e.y, 6)) e.x += mx;
      if (!isBlocked(e.x, e.y + my, 6)) e.y += my;
    };
    switch (e.behavior) {
      case "pack": // Wolf - flanking pack hunter
        if (dist > 35) {
          const angle = Math.atan2(dy, dx);
          const flank = angle + (e.id * 6.28 % 2 > Math.PI ? -1.3 : 1.3);
          const tx = (player.x + Math.cos(flank) * 40 - e.x);
          const ty = (player.y + Math.sin(flank) * 40 - e.y);
          const fd = Math.hypot(tx, ty);
          if (fd > 10) moveToward(tx / fd, ty / fd, speed);
        } else if (dist <= 35 && e.cooldown <= 0) {
          e.telegraph = e.telegraphTime;
        }
        e.direction = Math.atan2(dy, dx);
        break;
      case "swarm": // Hollow - relentless
        if (dist > 30) moveToward(dx / dist, dy / dist, speed);
        else if (e.cooldown <= 0) e.telegraph = e.telegraphTime;
        e.direction = Math.atan2(dy, dx);
        break;
      case "ethereal": // Wraith - phases
        if (dist > 40) {
          const mx = dx / dist * speed * 0.8, my = dy / dist * speed * 0.8;
          if (!isBlocked(e.x + mx, e.y, 4)) e.x += mx;
          if (!isBlocked(e.x, e.y + my, 4)) e.y += my;
        } else if (e.cooldown <= 0) e.telegraph = e.telegraphTime;
        e.direction = Math.atan2(dy, dx);
        break;
      case "berserk": // Berserker - enrages
        if (e.health / e.maxHealth < 0.4 && !e.enraged) {
          e.enraged = true; e.speed *= 1.3; e.damage = Math.floor(e.damage * 1.3); e.telegraphTime = Math.floor(e.telegraphTime * 0.7);
          for (let i = 0; i < 12; i++) particles.push({ x: e.x, y: e.y, vx: (Math.random() - .5) * 100, vy: (Math.random() - .5) * 100, life: 400, color: "#ff4040" });
          playTone(60, .3, "sawtooth");
        }
        if (dist > 35) {
          if (e.special <= 0 && dist > 80 && dist < 250 && Math.random() < 0.001 * dt) {
            e.special = 1500;
            moveToward(dx / dist, dy / dist, speed * 3);
          } else moveToward(dx / dist, dy / dist, speed);
        } else if (e.cooldown <= 0) e.telegraph = e.telegraphTime;
        e.direction = Math.atan2(dy, dx);
        break;
      case "assassin": // Shade - teleports behind
        if (dist > 45) {
          if (e.teleportTimer <= 0 && dist > 70 && Math.random() < 0.0015 * dt) {
            const a = Math.atan2(dy, dx) + Math.PI + (Math.random() - 0.5) * 0.8;
            const nx = player.x + Math.cos(a) * 35, ny = player.y + Math.sin(a) * 35;
            if (!isBlocked(nx, ny, 6)) { e.x = nx; e.y = ny; e.teleportTimer = 2500; for (let i = 0; i < 12; i++) particles.push({ x: e.x, y: e.y, vx: (Math.random() - .5) * 50, vy: (Math.random() - .5) * 50, life: 250, color: "#b890d8" }); }
          } else moveToward(dx / dist, dy / dist, speed);
        } else if (e.cooldown <= 0) e.telegraph = e.telegraphTime;
        e.direction = Math.atan2(dy, dx);
        break;
      case "tank": // Sentinel - slow, shields up when threatened
        if (dist > 45) moveToward(dx / dist, dy / dist, speed * 0.7);
        else if (e.cooldown <= 0) e.telegraph = e.telegraphTime;
        e.direction = Math.atan2(dy, dx);
        break;
    }
  }
  function updateBoss(dt) {
    if (area !== "dungeon" || boss.dead) return;
    const dist = Math.hypot(player.x - boss.x, player.y - boss.y);
    if (dist < 180) boss.active = true;
    if (!boss.active) return;
    boss.timer += dt; boss.attackCooldown -= dt;
    boss.shieldTimer = Math.max(0, boss.shieldTimer - dt);
    boss.shielded = boss.shieldTimer > 0;
    const hpRatio = boss.health / boss.maxHealth;
    if (hpRatio <= 0.5 && boss.phase === 1) {
      boss.phase = 2; boss.enraged = true; boss.attackCooldown = 1200;
      notify("THE KING'S WRATH AWAKENS");
      playTone(55, .5, "sawtooth"); shake = 15;
    }
    if (hpRatio <= 0.25 && boss.phase === 2) {
      boss.phase = 3; boss.attackCooldown = 800;
      notify("THE KING DESPERATELY CLINGS TO LIFE");
      playTone(45, .6, "sawtooth"); shake = 20;
    }
    if (boss.attackCooldown <= 0 && boss.telegraph <= 0 && boss.timer > 800) {
      const telegraphBase = boss.phase === 3 ? 600 : boss.phase === 2 ? 750 : 1050;
      boss.telegraph = telegraphBase;
      boss.attackCooldown = boss.phase === 3 ? 1000 : boss.phase === 2 ? 1400 : 2200;
      if (boss.phase >= 2 && Math.random() < 0.3) {
        boss.shielded = true; boss.shieldTimer = 2500;
      }
    }
    if (boss.telegraph > 0) {
      boss.telegraph -= dt;
      if (boss.telegraph <= 0) {
        const dmg = boss.phase === 3 ? 38 : boss.phase === 2 ? 30 : 22;
        if (dist < (boss.phase === 3 ? 110 : 90)) damagePlayer(dmg);
        if (boss.phase === 3) {
          for (let i = 0; i < 3; i++) setTimeout(() => {
            if (boss.dead) return;
            const angle = Math.atan2(player.y - boss.y, player.x - boss.x) + (i - 1) * 0.4;
            enemies.push(makeEnemy("hollow", boss.x + Math.cos(angle) * 60, boss.y + Math.sin(angle) * 60, 1.1));
          }, i * 200);
        }
        shake = 14; boss.timer = 0; playTone(52, .35, "sawtooth");
      }
    }
    if (dist < 180 && dist > 70 && !boss.shielded) {
      const dx = player.x - boss.x, dy = player.y - boss.y, length = Math.hypot(dx, dy);
      const step = (boss.phase === 3 ? 22 : boss.phase === 2 ? 15 : 10) * dt / 1000;
      if (!isBlocked(boss.x + dx / length * step, boss.y, 13)) boss.x += dx / length * step;
      if (!isBlocked(boss.x, boss.y + dy / length * step, 13)) boss.y += dy / length * step;
    }
    doDamage(boss, weapons[player.weapon].damage);
    ui.bossBar.style.width = `${Math.max(0, boss.health / boss.maxHealth * 100)}%`;
  }
  function update(dt) {
    if (hitPause > 0) { hitPause -= dt; return; }
    if (player.comboTimer > 0) {
      player.comboTimer -= dt;
      if (player.comboTimer <= 0) player.combo = 0;
    }
    ui.combat.classList.toggle("hidden", player.combo < 2);
    ui.combo.textContent = String(player.combo);
    if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) ui.toast.classList.add("hidden"); }
    if (screenFlash > 0) { screenFlash -= dt; }
    swingCooldown = Math.max(0, swingCooldown - dt);
    player.attack = Math.max(0, player.attack - dt);
    player.invuln = Math.max(0, player.invuln - dt);
    player.roll = Math.max(0, player.roll - dt);
    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    player.critFlash = Math.max(0, player.critFlash - dt);
    player.stamina = Math.min(player.maxStamina, player.stamina + dt * (player.guard ? 3 : player.staminaRegen) / 1000);
    if (player.guard && player.stamina <= 0) player.guard = false;
    let dx = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
    let dy = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0);
    const norm = Math.hypot(dx, dy) || 1;
    if (player.roll > 0) { dx = player.rollX; dy = player.rollY; }
    else { dx /= norm; dy /= norm; }
    const speed = player.roll > 0 ? 190 * player.rollDist : player.guard ? 63 : 108 * player.moveSpeed;
    const mx = dx * speed * dt / 1000, my = dy * speed * dt / 1000;
    if (mx || my) {
      if (player.roll <= 0) player.dir = Math.atan2(dy, dx);
      if (!isBlocked(player.x + mx, player.y, 5)) player.x += mx;
      if (!isBlocked(player.x, player.y + my, 5)) player.y += my;
      if (performance.now() - lastMoveTime > 500 && player.roll <= 0) lastMoveTime = performance.now();
    }
    if (area === "world") { player.x = Math.max(TILE * 2, Math.min((WORLD_W - 2) * TILE, player.x)); player.y = Math.max(TILE * 2, Math.min((WORLD_H - 2) * TILE, player.y)); }
    updateEnemies(dt);
    updateBoss(dt);
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i]; p.life -= dt;
      if (Math.hypot(player.x - p.x, player.y - p.y) < 20) {
        if (p.type === "heal") { player.health = Math.min(player.maxHealth, player.health + 22); notify("A bitter draught. Vitality restored."); }
        else if (p.type === "soul") { player.souls += 1 + player.soulGain; gainXp(1); addCombo(); notify("Soul shard collected."); }
        else if (p.type === "skill") { player.skillPoints++; notify("Ancient knowledge absorbed. Skill point gained."); addLore("forbidden_tome"); }
        pickups.splice(i, 1); playTone(510, .1);
      } else if (p.life <= 0) pickups.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.life -= dt; p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000;
      if (p.life <= 0) particles.splice(i, 1);
    }
    const nearGate = area === "world" && Math.hypot(player.x - gate.x, player.y - gate.y) < 43;
    const nearExit = area === "dungeon" && Math.hypot(player.x - dungeonGate.x, player.y - dungeonGate.y) < 48;
    const nearChapel = area === "world" && Math.hypot(player.x - chapel.x, player.y - chapel.y) < 43;
    const nearArchives = area === "world" && Math.hypot(player.x - archivesGate.x, player.y - archivesGate.y) < 43 && player.level >= 5;
    const nearArchivesExit = area === "archives" && Math.hypot(player.x - archivesGate.x, player.y - archivesGate.y) < 48;
    ui.prompt.classList.toggle("hidden", !(nearGate || nearExit || nearChapel || nearArchives || nearArchivesExit));
    if (nearGate) ui.prompt.innerHTML = "<kbd>E</kbd> &nbsp; DESCEND INTO THE DROWNED CRYPT";
    else if (nearExit) ui.prompt.innerHTML = "<kbd>E</kbd> &nbsp; RETURN TO THE WHISPERING FEN";
    else if (nearChapel) ui.prompt.innerHTML = "<kbd>E</kbd> &nbsp; REST AT THE CHAPEL ALTAR";
    else if (nearArchives) ui.prompt.innerHTML = "<kbd>E</kbd> &nbsp; ENTER THE ANCIENT ARCHIVES";
    else if (nearArchivesExit) ui.prompt.innerHTML = "<kbd>E</kbd> &nbsp; LEAVE THE ARCHIVES";
    updateUI();
    if (Math.random() < 0.001) saveGame();
  }
  function updateUI() {
    ui.health.style.width = `${player.health / player.maxHealth * 100}%`;
    ui.healthValue.textContent = `${Math.ceil(player.health)} / ${player.maxHealth}`;
    ui.stamina.style.width = `${player.stamina / player.maxStamina * 100}%`;
    ui.staminaValue.textContent = `${Math.ceil(player.stamina)} / ${player.maxStamina}`;
    ui.souls.textContent = String(player.souls);
    const px = Math.floor(player.x / TILE), py = Math.floor(player.y / TILE);
    ui.coords.textContent = `${String(px).padStart(2, "0")} . ${String(py).padStart(2, "0")}`;
    ui.questProgress.style.width = area === "dungeon" ? `${Math.max(35, 100 - boss.health / boss.maxHealth * 65)}%` : area === "archives" ? `${Math.max(10, enemies.filter(e => !e.dead).length * 15)}%` : "10%";
    ui.level.textContent = roman(player.level);
    ui.xp.textContent = `${player.xp} / ${xpNeeded()}`;
    ui.xpBar.style.width = `${Math.min(100, player.xp / xpNeeded() * 100)}%`;
    if (ui.skills) renderSkills();
    if (ui.skillPoints) ui.skillPoints.textContent = player.skillPoints;
  }
  function renderSkills() {
    ui.skills.innerHTML = "";
    for (const skill of skills) {
      const rank = player.skills[skill.id] || 0;
      const canUpgrade = rank < skill.maxRank && player.souls >= (skill.cost[rank] || 99) && player.skillPoints > 0;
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
        el.addEventListener("click", () => upgradeSkill(skill.id));
      }
      ui.skills.appendChild(el);
    }
  }
  function upgradeSkill(id) {
    const skill = skills.find(s => s.id === id);
    if (!skill) return;
    const rank = player.skills[id] || 0;
    if (rank >= skill.maxRank) return;
    const cost = skill.cost[rank];
    if (player.souls < cost || player.skillPoints <= 0) return;
    player.souls -= cost;
    player.skillPoints--;
    player.skills[id] = rank + 1;
    applySkillEffects();
    notify(`${skill.name} upgraded to rank ${rank + 1}.`);
    playTone(480, .15, "triangle");
    updateUI(); renderSkills(); saveGame();
  }

  function drawTerrain(camX, camY, viewW, viewH) {
    const left = Math.floor(camX / TILE), top = Math.floor(camY / TILE);
    const right = Math.ceil((camX + viewW) / TILE) + 1, bottom = Math.ceil((camY + viewH) / TILE) + 1;
    for (let ty = top; ty < bottom; ty++) {
      for (let tx = left; tx < right; tx++) {
        const x = tx * TILE - camX, y = ty * TILE - camY, type = terrainAt(tx, ty), r = hash(tx, ty);
        if (type === "grass") {
          ctx.fillStyle = ["#2b3a2c", "#324532", "#2b3d30", "#364836"][Math.floor(r * 4)]; ctx.fillRect(x, y, TILE, TILE);
          if (r > .65) { ctx.fillStyle = "#242a26"; ctx.fillRect(x + 3 + r * 7, y + 4, 2, 2); ctx.fillRect(x + 10, y + 11, 2, 2); }
          if (r > .82) { ctx.fillStyle = "#b86cc4"; ctx.fillRect(x + 12 + r * 2, y + 12, 1, 1); }
          if (r < .08) { ctx.fillStyle = "#e2a35a"; ctx.fillRect(x + 6, y + 13, 1, 1); }
        } else if (type === "moss") {
          ctx.fillStyle = "#3e4930"; ctx.fillRect(x, y, TILE, TILE); ctx.fillStyle = "#536043"; ctx.fillRect(x + 3, y + 5, 5, 3); ctx.fillRect(x + 9, y + 10, 4, 2);
          ctx.fillStyle = "#4a3a5a"; ctx.fillRect(x + 11, y + 3, 2, 1); ctx.fillRect(x + 1, y + 12, 2, 1);
        } else if (type === "road") {
          ctx.fillStyle = r > .75 ? "#8a734f" : "#7a6040";
          ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = "#b89c68"; ctx.fillRect(x + 2, y + 2, 5, 2); ctx.fillRect(x + 9, y + 11, 4, 2);
          ctx.fillStyle = "#3a2c1a"; ctx.fillRect(x + 0, y + 9, 2, 1); ctx.fillRect(x + 6, y + 0, 2, 1);
          if (r > .8) { ctx.fillStyle = "#e2b97a"; ctx.fillRect(x + 7 + r * 2, y + 6, 2, 1); }
        } else if (type === "water") {
          ctx.fillStyle = "#2a263a"; ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = "#3a3250"; ctx.fillRect(x + 2 + r * 5, y + 5, 5, 1);
          if (r > .82) { ctx.fillStyle = "#5a4a70"; ctx.fillRect(x + 10, y + 10, 2, 2); }
        } else if (type === "tree") {
          ctx.fillStyle = "#1a1e2a"; ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = "#161c26"; ctx.fillRect(x + 1, y + 1, 14, 14);
          ctx.fillStyle = "#222838"; ctx.fillRect(x + 2, y + 2, 12, 10);
          ctx.fillStyle = "#313744"; ctx.fillRect(x + 4, y + 3, 7, 5);
          ctx.fillStyle = "#4c4835"; ctx.fillRect(x + 7, y + 10, 3, 6);
          ctx.fillStyle = "#687050"; ctx.fillRect(x + 4, y + 5, 2, 2);
          // violet trunk rim highlight
          ctx.fillStyle = "#6a5a8a"; ctx.fillRect(x + 7, y + 1, 1, 3);
        } else if (type === "rock") {
          ctx.fillStyle = "#3a3a4a"; ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = "#626451"; ctx.fillRect(x + 4, y + 5, 8, 8); ctx.fillRect(x + 6, y + 3, 5, 2);
          ctx.fillStyle = "#81816a"; ctx.fillRect(x + 5, y + 5, 3, 2);
          ctx.fillStyle = "#5a5a7a"; ctx.fillRect(x + 2, y + 2, 3, 3); ctx.fillRect(x + 11, y + 9, 2, 2);
        } else if (type === "stone") {
          ctx.fillStyle = "#4a4a5a"; ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = "#6a6977"; ctx.fillRect(x + 1, y + 1, 13, 13);
          ctx.fillStyle = "#5a5a68"; ctx.fillRect(x + 1, y + 7, 14, 1); ctx.fillRect(x + 7, y + 1, 1, 6);
          if (r > .7) { ctx.fillStyle = "#5a5040"; ctx.fillRect(x + 2, y + 10, 4, 3); }
        } else if (type === "pillar") {
          ctx.fillStyle = "#47483c"; ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = "#85816a"; ctx.fillRect(x + 2, y + 1, 11, 12); ctx.fillStyle = "#a19a78"; ctx.fillRect(x + 4, y + 2, 6, 8);
          ctx.fillStyle = "#64644f"; ctx.fillRect(x + 2, y + 12, 12, 3);
        } else if (type === "crack") {
          ctx.fillStyle = "#514c3b"; ctx.fillRect(x, y, TILE, TILE); ctx.fillStyle = "#242620"; ctx.fillRect(x + 4, y + 4, 1, 7); ctx.fillRect(x + 4, y + 10, 7, 1); ctx.fillRect(x + 10, y + 10, 1, 4);
        } else if (type === "wall") {
          ctx.fillStyle = "#2a2a38"; ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = "#3a3a4a"; ctx.fillRect(x + 1, y + 1, 14, 14);
          ctx.fillStyle = "#1e1e28"; ctx.fillRect(x + 1, y + 7, 14, 1); ctx.fillRect(x + 7, y + 1, 1, 6);
        } else if (type === "bookshelf") {
          ctx.fillStyle = "#1c2019"; ctx.fillRect(x, y, TILE, TILE);
          for (let i = 0; i < 4; i++) { ctx.fillStyle = ["#4a3a2a", "#5a4a3a", "#3a3a4a", "#4a4a3a"][i]; ctx.fillRect(x + 2, y + 2 + i * 3, 12, 2); }
          ctx.fillStyle = "#8f7e68"; ctx.fillRect(x + 5, y + 5, 6, 6);
        } else if (type === "rune") {
          ctx.fillStyle = "#2a2822"; ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = "#e2b97a"; ctx.globalAlpha = 0.45; ctx.fillRect(x + 6, y + 6, 4, 4); ctx.globalAlpha = 1;
        } else if (type === "archive_floor") {
          ctx.fillStyle = r > .5 ? "#2d2832" : "#322e38"; ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = "#4a3a5a"; ctx.fillRect(x + 3, y + 3, 1, 1); ctx.fillRect(x + 12, y + 12, 1, 1);
          if (r > .85) { ctx.fillStyle = "#4a4538"; ctx.fillRect(x + 5, y + 5, 3, 3); }
        } else {
          ctx.fillStyle = "#242b29"; ctx.fillRect(x, y, TILE, TILE); ctx.fillStyle = "#2f3b37"; ctx.fillRect(x + 2, y + 4, 5, 1);
        }
      }
    }
    if (area === "world") drawLandmarks(camX, camY);
    else if (area === "dungeon") drawDungeonDetails(camX, camY);
    else if (area === "archives") drawArchiveDetails(camX, camY);
  }
  function drawLandmarks(camX, camY) {
    const gx = gate.x - camX, gy = gate.y - camY;
    ctx.fillStyle = "#5c5a48"; ctx.fillRect(gx - 16, gy - 11, 32, 24);
    ctx.fillStyle = "#77735b"; ctx.fillRect(gx - 14, gy - 14, 28, 8); ctx.fillRect(gx - 12, gy - 21, 5, 9); ctx.fillRect(gx + 7, gy - 21, 5, 9);
    ctx.fillStyle = "#282c24"; ctx.fillRect(gx - 7, gy - 9, 14, 21);
    ctx.fillStyle = "#a66e42"; ctx.fillRect(gx - 2, gy + 2, 4, 7);
    ctx.fillStyle = "#e2a35a"; ctx.fillRect(gx - 1, gy + 3, 2, 4);
    ctx.fillStyle = "#c2a665"; ctx.fillRect(gx - 2, gy - 28, 4, 4); ctx.fillRect(gx - 1, gy - 32, 2, 2);
    const cx = chapel.x - camX, cy = chapel.y - camY;
    ctx.fillStyle = "#45473b"; ctx.fillRect(cx - 16, cy - 14, 32, 30);
    ctx.fillStyle = "#706d57"; ctx.fillRect(cx - 13, cy - 18, 8, 8); ctx.fillRect(cx - 3, cy - 20, 8, 10); ctx.fillRect(cx + 7, cy - 17, 7, 7);
    ctx.fillStyle = "#252820"; ctx.fillRect(cx - 7, cy - 2, 14, 18); ctx.fillRect(cx - 13, cy - 10, 4, 13); ctx.fillRect(cx + 9, cy - 10, 4, 13);
    ctx.fillStyle = "#d5a560"; ctx.fillRect(cx - 1, cy + 6, 2, 5);
    const ax = archivesGate.x - camX, ay = archivesGate.y - camY;
    ctx.fillStyle = "#3a3a4a"; ctx.fillRect(ax - 14, ay - 12, 28, 22);
    ctx.fillStyle = "#5a5a6a"; ctx.fillRect(ax - 11, ay - 16, 22, 7); ctx.fillRect(ax - 8, ay - 20, 16, 6);
    ctx.fillStyle = "#1a1a2a"; ctx.fillRect(ax - 5, ay - 8, 10, 16);
    ctx.fillStyle = "#c1a665"; ctx.fillRect(ax - 1, ay + 2, 2, 4);
    if (Math.hypot(player.x - gate.x, player.y - gate.y) < 230) {
      ctx.globalAlpha = .45 + Math.sin(performance.now() / 220) * .2;
      ctx.fillStyle = "#cb9456"; ctx.fillRect(gx - 1, gy - 8, 2, 5); ctx.globalAlpha = 1;
    }
  }
  function drawDungeonDetails(camX, camY) {
    const exitX = dungeonGate.x - camX, exitY = dungeonGate.y - camY;
    ctx.fillStyle = "#3b3930"; ctx.fillRect(exitX - 18, exitY - 15, 36, 27);
    ctx.fillStyle = "#827654"; ctx.fillRect(exitX - 15, exitY - 19, 30, 7); ctx.fillRect(exitX - 12, exitY - 25, 5, 9); ctx.fillRect(exitX + 7, exitY - 25, 5, 9);
    ctx.fillStyle = "#161a16"; ctx.fillRect(exitX - 8, exitY - 11, 16, 23);
    for (const x of [12, 88]) {
      const tx = x * TILE - camX, ty = 38 * TILE - camY;
      ctx.fillStyle = "#695d43"; ctx.fillRect(tx - 3, ty - 7, 6, 9); ctx.fillStyle = "#e29c50"; ctx.fillRect(tx - 1, ty - 4, 2, 3);
    }
  }
  function drawArchiveDetails(camX, camY) {
    const exitX = archivesGate.x - camX, exitY = archivesGate.y - camY;
    ctx.fillStyle = "#3a3842"; ctx.fillRect(exitX - 16, exitY - 14, 32, 25);
    ctx.fillStyle = "#5a586a"; ctx.fillRect(exitX - 13, exitY - 18, 26, 7); ctx.fillRect(exitX - 10, exitY - 22, 20, 6);
    ctx.fillStyle = "#1a1820"; ctx.fillRect(exitX - 6, exitY - 10, 12, 18);
    ctx.fillStyle = "#b890d8"; ctx.globalAlpha = 0.3; ctx.fillRect(exitX - 2, exitY - 2, 4, 4); ctx.globalAlpha = 1;
    for (const y of [22, 58]) {
      for (const x of [22, 48, 76]) {
        const tx = x * TILE - camX, ty = y * TILE - camY;
        ctx.fillStyle = "#3a3540"; ctx.fillRect(tx - 2, ty - 2, 4, 4);
        ctx.fillStyle = "#6a5a7a"; ctx.fillRect(tx - 1, ty - 5, 2, 3);
      }
    }
  }
  function drawCharacter(x, y, dir, camX, camY, kind = "player", frame = 0, flash = false, telegraph = false) {
    const sx = Math.round(x - camX), sy = Math.round(y - camY);
    if (kind === "player") {
      if (player.invuln > 0 && Math.floor(performance.now() / 75) % 2 === 0) return;
      if (player.roll > 0) { ctx.globalAlpha = .65; }
      ctx.fillStyle = "#171b16"; ctx.fillRect(sx - 7, sy + 3, 14, 4);
      ctx.fillStyle = "#343d32"; ctx.fillRect(sx - 6, sy - 9, 12, 12);
      ctx.fillStyle = "#53604b"; ctx.fillRect(sx - 5, sy - 8, 10, 8);
      ctx.fillStyle = "#747055"; ctx.fillRect(sx - 4, sy - 12, 8, 5);
      ctx.fillStyle = "#a29673"; ctx.fillRect(sx - 4, sy - 18, 8, 7);
      ctx.fillStyle = "#c9b995"; ctx.fillRect(sx - 3, sy - 17, 6, 4);
      ctx.fillStyle = "#252c25"; ctx.fillRect(sx - 5, sy - 20, 10, 3); ctx.fillRect(sx - 2, sy - 23, 5, 5);
      if (player.guard) {
        const shieldX = sx + Math.cos(dir + Math.PI / 2) * 8, shieldY = sy - 6 + Math.sin(dir + Math.PI / 2) * 5;
        ctx.fillStyle = "#78806b"; ctx.fillRect(shieldX - 3, shieldY - 5, 6, 9); ctx.fillStyle = "#a89a6b"; ctx.fillRect(shieldX - 1, shieldY - 3, 2, 5);
        ctx.fillStyle = "#c1a665"; ctx.globalAlpha = 0.3; ctx.fillRect(shieldX - 4, shieldY - 6, 8, 11); ctx.globalAlpha = 1;
      }
      const weapon = weapons[player.weapon];
      if (player.attack > 0) {
        const progress = 1 - player.attack / weapon.cooldown;
        const ang = dir + (progress < .5 ? -1 : 1) * (1 - Math.abs(progress - .5) * 2) * .9;
        ctx.strokeStyle = weapon.color; ctx.lineWidth = weapon.type === "heavy" ? 4 : weapon.type === "spear" ? 2 : 3; ctx.beginPath();
        ctx.moveTo(sx + Math.cos(dir) * 7, sy - 5 + Math.sin(dir) * 7);
        ctx.lineTo(sx + Math.cos(ang) * (weapon.reach + 5), sy - 5 + Math.sin(ang) * (weapon.reach + 5)); ctx.stroke();
        ctx.strokeStyle = weapon.color + "66"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy - 5, weapon.reach, dir - weapon.arc, dir + weapon.arc); ctx.stroke();
        for (let i = 0; i < 3; i++) {
          const t = progress + i * 0.1;
          if (t <= 1) {
            const trailAng = dir + (t < .5 ? -1 : 1) * (1 - Math.abs(t - .5) * 2) * .9;
            ctx.strokeStyle = weapon.color + (t < .5 ? "44" : "22"); ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(sx + Math.cos(dir) * 7, sy - 5 + Math.sin(dir) * 7);
            ctx.lineTo(sx + Math.cos(trailAng) * (weapon.reach + 3), sy - 5 + Math.sin(trailAng) * (weapon.reach + 3)); ctx.stroke();
          }
        }
      } else {
        ctx.strokeStyle = weapon.color; ctx.lineWidth = 2; ctx.beginPath();
        ctx.moveTo(sx + Math.cos(dir + .45) * 4, sy - 8 + Math.sin(dir + .45) * 4);
        ctx.lineTo(sx + Math.cos(dir) * 14, sy - 8 + Math.sin(dir) * 14); ctx.stroke();
      }
      if (player.dashAbility && player.dashCooldown < 200 && player.dashCooldown > 0) {
        ctx.strokeStyle = "#c1a665"; ctx.lineWidth = 1; ctx.globalAlpha = 0.5;
        ctx.beginPath(); ctx.arc(sx, sy, 20, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
      }
      ctx.globalAlpha = 1;
      return;
    }
    if (kind === "boss") {
      if (telegraph) { ctx.fillStyle = `rgba(174,49,41,${.13 + Math.sin(performance.now() / 65) * .1})`; ctx.beginPath(); ctx.ellipse(sx, sy + 7, 70, 38, 0, 0, Math.PI * 2); ctx.fill(); }
      if (boss.shielded) { ctx.fillStyle = `rgba(193,166,101,${.15 + Math.sin(performance.now() / 50) * .1})`; ctx.beginPath(); ctx.arc(sx, sy - 5, 45, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = "#161714"; ctx.fillRect(sx - 19, sy - 18, 38, 34);
      ctx.fillStyle = flash ? "#d7cdb5" : "#403b32"; ctx.fillRect(sx - 15, sy - 30, 30, 20);
      ctx.fillStyle = flash ? "#eee5cf" : "#625b46"; ctx.fillRect(sx - 12, sy - 39, 24, 16);
      ctx.fillStyle = "#c0aa78"; ctx.fillRect(sx - 17, sy - 44, 7, 12); ctx.fillRect(sx + 10, sy - 44, 7, 12);
      ctx.fillStyle = boss.phase >= 3 ? "#ff4444" : "#e45a43"; ctx.fillRect(sx - 8, sy - 34, 4, 3); ctx.fillRect(sx + 4, sy - 34, 4, 3);
      ctx.fillStyle = "#282923"; ctx.fillRect(sx - 16, sy - 12, 9, 19); ctx.fillRect(sx + 7, sy - 12, 9, 19);
      ctx.fillStyle = "#9c8b69"; ctx.fillRect(sx - 23, sy - 20, 8, 5); ctx.fillRect(sx + 15, sy - 20, 8, 5);
      if (telegraph) { ctx.fillStyle = "#de8b65"; ctx.fillRect(sx - 3, sy - 45, 6, 4); }
      return;
    }
    if (telegraph) { ctx.fillStyle = "rgba(197,75,60,.2)"; ctx.beginPath(); ctx.arc(sx, sy, 17, 0, Math.PI * 2); ctx.fill(); }
    if (kind === "wolf") {
      ctx.fillStyle = flash ? "#d4cbb3" : "#5b5143"; ctx.fillRect(sx - 8, sy - 5, 17, 10); ctx.fillRect(sx + 5, sy - 9, 7, 8);
      ctx.fillStyle = "#81715a"; ctx.fillRect(sx + 7, sy - 12, 4, 4); ctx.fillStyle = "#d45546"; ctx.fillRect(sx + 10, sy - 7, 2, 2);
      ctx.fillStyle = "#39372f"; ctx.fillRect(sx - 7, sy + 4, 3, 8); ctx.fillRect(sx + 4, sy + 4, 3, 8); ctx.fillRect(sx - 11, sy - 2, 5, 3);
    } else if (kind === "wraith") {
      ctx.globalAlpha = .7 + Math.sin(performance.now() / 300 + frame) * .14;
      ctx.fillStyle = flash ? "#ddd5c5" : "#8a8b8b"; ctx.fillRect(sx - 6, sy - 12, 12, 20); ctx.fillRect(sx - 9, sy - 6, 18, 7); ctx.fillRect(sx - 5, sy - 17, 10, 7);
      ctx.fillStyle = "#d9c27f"; ctx.fillRect(sx - 4, sy - 13, 2, 3); ctx.fillRect(sx + 2, sy - 13, 2, 3);
      ctx.fillStyle = "#57605a"; ctx.fillRect(sx - 6, sy + 7, 3, 5); ctx.fillRect(sx, sy + 7, 3, 5); ctx.globalAlpha = 1;
    } else if (kind === "berserker") {
      ctx.fillStyle = flash ? "#e8a0a0" : "#7a3a3a"; ctx.fillRect(sx - 7, sy - 8, 14, 18); ctx.fillRect(sx - 9, sy - 5, 4, 12); ctx.fillRect(sx + 5, sy - 5, 4, 12);
      ctx.fillStyle = "#9a5a5a"; ctx.fillRect(sx - 6, sy - 14, 12, 8); ctx.fillStyle = "#ff4444"; ctx.fillRect(sx - 4, sy - 12, 2, 2); ctx.fillRect(sx + 2, sy - 12, 2, 2);
      ctx.fillStyle = "#4a2a2a"; ctx.fillRect(sx - 5, sy + 9, 4, 6); ctx.fillRect(sx + 1, sy + 9, 4, 6);
      if (flash) { ctx.fillStyle = "rgba(255,68,68,0.5)"; ctx.fillRect(sx - 10, sy - 10, 20, 25); }
    } else if (kind === "shade") {
      ctx.globalAlpha = .6 + Math.sin(performance.now() / 200) * .15;
      ctx.fillStyle = flash ? "#d8c0f0" : "#4a3a5a"; ctx.fillRect(sx - 6, sy - 10, 12, 18); ctx.fillRect(sx - 8, sy - 6, 16, 6);
      ctx.fillStyle = "#a880c8"; ctx.fillRect(sx - 3, sy - 11, 2, 3); ctx.fillRect(sx + 1, sy - 11, 2, 3);
      ctx.fillStyle = "#3a2a4a"; ctx.fillRect(sx - 5, sy + 7, 3, 5); ctx.fillRect(sx + 2, sy + 7, 3, 5); ctx.globalAlpha = 1;
    } else if (kind === "sentinel") {
      ctx.fillStyle = flash ? "#d0d0e0" : "#5a5a6a"; ctx.fillRect(sx - 8, sy - 10, 16, 20); ctx.fillRect(sx - 6, sy - 14, 12, 6);
      ctx.fillStyle = "#7a7a9a"; ctx.fillRect(sx - 4, sy - 12, 8, 4); ctx.fillStyle = "#c1a665"; ctx.fillRect(sx - 3, sy - 10, 2, 2); ctx.fillRect(sx + 1, sy - 10, 2, 2);
      ctx.fillStyle = "#3a3a4a"; ctx.fillRect(sx - 5, sy + 9, 4, 6); ctx.fillRect(sx + 1, sy + 9, 4, 6);
      ctx.fillStyle = "#6a6a7a"; ctx.fillRect(sx - 10, sy - 5, 4, 15); ctx.fillRect(sx + 6, sy - 5, 4, 15);
      if (flash) { ctx.fillStyle = "rgba(193,166,101,0.4)"; ctx.fillRect(sx - 12, sy - 12, 24, 28); }
    } else {
      ctx.fillStyle = flash ? "#e5d8c0" : "#555749"; ctx.fillRect(sx - 6, sy - 8, 12, 17); ctx.fillRect(sx - 8, sy - 5, 3, 10); ctx.fillRect(sx + 5, sy - 5, 3, 10);
      ctx.fillStyle = "#77765e"; ctx.fillRect(sx - 5, sy - 13, 10, 7); ctx.fillStyle = "#d8bd7c"; ctx.fillRect(sx - 3, sy - 11, 2, 2); ctx.fillRect(sx + 2, sy - 11, 2, 2);
      ctx.fillStyle = "#373a31"; ctx.fillRect(sx - 5, sy + 8, 4, 5); ctx.fillRect(sx + 1, sy + 8, 4, 5);
      ctx.fillStyle = "#8b8064"; ctx.fillRect(sx + 6, sy - 3, 2, 13);
    }
  }
  function draw() {
    const w = canvas.width, h = canvas.height;
    if (!w || !h) return;
    const scale = w / Math.max(1, canvas.getBoundingClientRect().width);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const viewW = w / scale, viewH = h / scale;
    const camX = Math.max(0, Math.min((WORLD_W * TILE) - viewW, player.x - viewW / 2));
    const camY = Math.max(0, Math.min((WORLD_H * TILE) - viewH, player.y - viewH / 2));
    ctx.save();
    if (shake > 0) { ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); shake *= .88; if (shake < .3) shake = 0; }
    drawTerrain(camX, camY, viewW, viewH);
    for (const p of pickups) {
      const bob = Math.sin(performance.now() / 160 + p.x) * 2, x = p.x - camX, y = p.y - camY + bob;
      ctx.fillStyle = p.type === "heal" ? "#a44d41" : p.type === "skill" ? "#c1a665" : "#c3ae6e"; ctx.fillRect(x - 3, y - 3, 6, 6);
      ctx.fillStyle = p.type === "skill" ? "#fff8d0" : "#e6ce8a"; ctx.fillRect(x - 1, y - 5, 2, 2);
    }
    for (const e of enemies) if (!e.dead) {
      // Enrage glow for Berserker when enraged
      if (e.type === "berserker" && e.enraged) {
        ctx.fillStyle = `rgba(255,69,67,0.15 + Math.sin(performance.now() / 80) * 0.1)`; 
        ctx.beginPath(); ctx.arc(e.x - camX, e.y - camY, 22, 0, Math.PI * 2); ctx.fill();
      }
      // Shield arc for Sentinel when shielded
      if (e.shielded) {
        ctx.fillStyle = `rgba(193,166,101,${.1 + Math.sin(performance.now() / 50) * .05})`; 
        ctx.beginPath(); ctx.arc(e.x - camX, e.y - camY, 18, 0, Math.PI * 2); ctx.fill();
      }
      // Ghost teleport trail for Shade when teleport timer expired
      if (e.type === "shade" && e.teleportTimer <= 0) {
        ctx.fillStyle = `rgba(173,216,230,0.12 + Math.sin(performance.now() / 60) * 0.08)`; 
        ctx.beginPath(); ctx.arc(e.x - camX, e.y - camY, 16, 0, Math.PI * 2); ctx.fill();
      }
      drawCharacter(e.x, e.y, e.direction, camX, camY, e.type, performance.now() / 200 + e.phase, e.hitFlash > 0, e.telegraph > 0);
      if (e.health < e.maxHealth) {
        ctx.fillStyle = "#241f1b"; ctx.fillRect(e.x - camX - 10, e.y - camY - 23, 20, 3);
        ctx.fillStyle = "#a84d44"; ctx.fillRect(e.x - camX - 10, e.y - camY - 23, 20 * (e.health / e.maxHealth), 3);
      }
    }
    if (area === "dungeon" && !boss.dead) drawCharacter(boss.x, boss.y, Math.atan2(player.y - boss.y, player.x - boss.x), camX, camY, "boss", 0, false, boss.telegraph > 0);
    for (const p of particles) {
      ctx.globalAlpha = Math.min(1, p.life / 300); ctx.fillStyle = p.color; ctx.fillRect(p.x - camX, p.y - camY, 3, 3);
    }
    ctx.globalAlpha = 1;
    drawCharacter(player.x, player.y, player.dir, camX, camY, "player");
    if (player.critFlash > 0) {
      ctx.globalAlpha = player.critFlash / 150 * 0.5;
      ctx.fillStyle = "#fff8d0"; ctx.beginPath(); ctx.arc(player.x - camX, player.y - camY - 5, 15, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (area === "world") {
      // Dusk twilight: violet/magenta gradient over the scene
      const grad = ctx.createLinearGradient(0, 0, 0, viewH);
      grad.addColorStop(0, "rgba(74,28,110,0.30)");
      grad.addColorStop(0.45, "rgba(76,19,110,0.14)");
      grad.addColorStop(1, "rgba(8,10,9,0.25)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, viewW, viewH);
    } else {
      const shade = area === "dungeon" ? .55 : area === "archives" ? .45 : .05 + Math.min(.13, Math.abs(Math.sin(performance.now() / 16000)) * .13);
      ctx.fillStyle = `rgba(8,10,9,${shade})`; ctx.fillRect(0, 0, viewW, viewH);
    }
    if (screenFlash > 0) { ctx.globalAlpha = Math.min(0.3, screenFlash / 300); ctx.fillStyle = "#fff8d0"; ctx.fillRect(0, 0, viewW, viewH); ctx.globalAlpha = 1; }
    ctx.restore();
    drawMinimap();
  }
  function drawMinimap() {
    const mw = mini.width, mh = mini.height;
    miniCtx.fillStyle = area === "dungeon" ? "#25251e" : area === "archives" ? "#201e25" : "#202a20"; miniCtx.fillRect(0, 0, mw, mh);
    if (area === "world") {
      const scale = 1.14, ox = mw / 2 - player.x / TILE * scale, oy = mh / 2 - player.y / TILE * scale;
      for (let ty = 0; ty < WORLD_H; ty += 2) for (let tx = 0; tx < WORLD_W; tx += 2) {
        const type = terrainAt(tx, ty);
        if (type === "tree") miniCtx.fillStyle = "#222838";
        else if (type === "water") miniCtx.fillStyle = "#2a263a";
        else if (type === "road") miniCtx.fillStyle = "#8a734f";
        else if (type === "stone" || type === "pillar") miniCtx.fillStyle = "#4a4a5a";
        else miniCtx.fillStyle = "#2b3a2c";
        const x = tx * scale + ox, y = ty * scale + oy;
        if (x > -3 && y > -3 && x < mw && y < mh) miniCtx.fillRect(x, y, 2.5, 2.5);
      }
      miniCtx.fillStyle = "#cfab61"; miniCtx.fillRect(gate.x / TILE * scale + ox - 2, gate.y / TILE * scale + oy - 2, 5, 5);
      miniCtx.fillStyle = "#8c8063"; miniCtx.fillRect(chapel.x / TILE * scale + ox - 2, chapel.y / TILE * scale + oy - 2, 4, 4);
      miniCtx.fillStyle = "#a880c8"; miniCtx.fillRect(archivesGate.x / TILE * scale + ox - 2, archivesGate.y / TILE * scale + oy - 2, 4, 4);
    } else if (area === "dungeon") {
      miniCtx.fillStyle = "#625e4a"; miniCtx.fillRect(13, 6, 90, 72);
      miniCtx.fillStyle = "#25251e"; miniCtx.fillRect(31, 19, 54, 38); miniCtx.fillRect(40, 26, 36, 24);
      miniCtx.fillStyle = "#b89257"; miniCtx.fillRect(49, 66, 6, 5); miniCtx.fillRect(49, 22, 6, 5);
      miniCtx.fillStyle = "#9f4940"; miniCtx.fillRect(49, 34, 6, 6);
    } else if (area === "archives") {
      miniCtx.fillStyle = "#5a586a"; miniCtx.fillRect(10, 5, 96, 74);
      miniCtx.fillStyle = "#201e25"; miniCtx.fillRect(28, 15, 60, 40); miniCtx.fillRect(38, 22, 40, 26);
      miniCtx.fillStyle = "#b890d8"; miniCtx.fillRect(49, 66, 6, 5); miniCtx.fillRect(49, 18, 6, 5);
      miniCtx.fillStyle = "#6a5a7a"; miniCtx.fillRect(49, 42, 6, 6);
    }
    miniCtx.fillStyle = "#e7d48e"; miniCtx.fillRect(mw / 2 - 2, mh / 2 - 2, 4, 4);
    miniCtx.fillStyle = "#fff1bd"; miniCtx.fillRect(mw / 2 - 1, mh / 2 - 1, 2, 2);
  }
  function loop(now) {
    if (state === "title" || state === "won") return;
    const dt = Math.min(50, now - (lastTime || now)); lastTime = now;
    if (state === "playing") update(dt);
    draw();
    requestAnimationFrame(loop);
  }
  function keyDown(event) {
    const key = event.key.toLowerCase();
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) event.preventDefault();
    keys.add(key);
    if (state === "title" && (key === "enter" || key === " ")) { startGame(); return; }
    if (state === "dead" && key === "enter") { return; }
    if (key === "e" && !event.repeat) interact();
    if ((key === " " || key === "shift") && !event.repeat) beginRoll();
    if ((key === "j" || key === "enter") && !event.repeat) attack();
    if (key === "f") player.guard = true;
    if (key === "1") switchWeapon(0);
    if (key === "2") switchWeapon(1);
    if (key === "3") switchWeapon(2);
    if (key === "4") switchWeapon(3);
    if (key === "5") switchWeapon(4);
    if (key === "6") switchWeapon(5);
    if ((key === "w" || key === "a" || key === "s" || key === "d") && player.dashAbility) {
      const lastPress = player.lastKeyPress || {};
      const now = performance.now();
      if (lastPress[key] && now - lastPress[key] < 250) { tryDash(); }
      lastPress[key] = now; player.lastKeyPress = lastPress;
    }
  }
  function keyUp(event) {
    const key = event.key.toLowerCase(); keys.delete(key);
    if (key === "f") player.guard = false;
  }
  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", keyUp);
  window.addEventListener("blur", () => { keys.clear(); player.guard = false; });
  canvas.addEventListener("pointerdown", event => {
    if (event.button === 2) { player.guard = true; return; }
    if (event.button !== 0 || state !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    player.dir = Math.atan2(event.clientY - rect.top - rect.height / 2, event.clientX - rect.left - rect.width / 2);
    attackMouse = true; attack();
  });
  window.addEventListener("pointerup", event => { if (event.button === 2) player.guard = false; attackMouse = false; });
  canvas.addEventListener("contextmenu", event => event.preventDefault());
  canvas.addEventListener("pointermove", event => {
    if (!attackMouse || state !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    player.dir = Math.atan2(event.clientY - rect.top - rect.height / 2, event.clientX - rect.left - rect.width / 2);
  });
  document.querySelectorAll(".equipment[data-slot]").forEach(el => el.addEventListener("click", () => switchWeapon(Number(el.dataset.slot))));
  document.getElementById("start-button").addEventListener("click", startGame);
  document.getElementById("again-button").addEventListener("click", () => {
    ui.ending.classList.add("hidden"); area = "world"; player.x = 49 * TILE; player.y = 40 * TILE;
    player.health = 100; player.maxHealth = 100; player.stamina = 100; player.maxStamina = 100; player.staminaRegen = 14;
    player.dead = false; player.souls = 0; player.weapon = 0; player.level = 1; player.xp = 0;
    player.combo = 0; player.comboTimer = 0; player.skills = {}; player.skillPoints = 0;
    player.damageMult = 1; player.moveSpeed = 1; player.rollDist = 1;
    player.soulGain = 0; player.healOnKill = 0; player.blockReduction = 0.18; player.parryWindow = 80;
    player.critChance = 0; player.critMult = 1.5; player.dashAbility = false; player.dashCooldown = 0;
    boss.health = boss.maxHealth; boss.dead = false; boss.active = false; boss.phase = 1; boss.enraged = false; boss.shielded = false;
    ui.bossHud.classList.add("hidden"); ui.location.textContent = "THE WHISPERING FEN"; ui.region.textContent = "THE ASHEN REACH";
    ui.hint.textContent = "FOLLOW THE OLD STONE ROAD EAST"; ui.cryptState.textContent = "A sealed door beneath the earth";
    ui.questTitle.textContent = "A KING IN THE DARK"; ui.questDescription.textContent = "Find the old stone gate. Something stirs below.";
    discovered.clear(); loreEntries.clear();
    state = "playing"; seededEnemies(); updateUI(); notify("A new journey begins."); requestAnimationFrame(loop);
  });
  function openHelp() { document.getElementById("help-modal").classList.remove("hidden"); }
  function closeHelp() { document.getElementById("help-modal").classList.add("hidden"); }
  document.getElementById("help-button").addEventListener("click", openHelp);
  document.getElementById("controls-toggle").addEventListener("click", openHelp);
  document.getElementById("close-help").addEventListener("click", closeHelp);
  document.getElementById("help-modal").addEventListener("click", e => { if (e.target.id === "help-modal") closeHelp(); });
  document.getElementById("sound-button").addEventListener("click", event => {
    soundOn = !soundOn; event.currentTarget.style.color = soundOn ? "#c1a665" : "";
    event.currentTarget.setAttribute("aria-label", soundOn ? "Mute sound" : "Enable sound");
    if (soundOn) playTone(300, .09);
  });
  document.querySelectorAll("[data-move]").forEach(button => {
    const keyByDir = { up: "w", down: "s", left: "a", right: "d" }, key = keyByDir[button.dataset.move];
    button.addEventListener("pointerdown", e => { e.preventDefault(); button.setPointerCapture(e.pointerId); keys.add(key); });
    const stop = () => keys.delete(key);
    button.addEventListener("pointerup", stop); button.addEventListener("pointercancel", stop); button.addEventListener("lostpointercapture", stop);
  });
  document.querySelectorAll("[data-action]").forEach(button => {
    const action = button.dataset.action;
    button.addEventListener("pointerdown", e => {
      e.preventDefault(); button.setPointerCapture(e.pointerId);
      if (action === "guard") player.guard = true;
      if (action === "attack") attack();
      if (action === "roll") beginRoll();
      if (action === "interact") interact();
    });
    if (action === "guard") {
      const stop = () => { player.guard = false; };
      button.addEventListener("pointerup", stop); button.addEventListener("pointercancel", stop); button.addEventListener("lostpointercapture", stop);
    }
  });

  if (loadGame()) {
    state = "title";
    notify("Save loaded. Press Enter to continue.");
  }

  draw();
})();