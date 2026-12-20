// ===== GTA 3D Upgrade — Main Game Engine =====
const container = document.getElementById('game-container');
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.5, 900);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
container.appendChild(renderer.domElement);

// ===== Lighting & Sky Modes =====
const hemiLight = new THREE.HemisphereLight(0xdff0ff, 0x444c56, 0.9);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff5e0, 1.8);
sunLight.position.set(120, 180, 90);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 20;
sunLight.shadow.camera.far = 450;
const d = 140;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
scene.add(sunLight);

const TIME_MODES = [
  { name: 'Day', sky: 0x7cb9e8, fog: 0xbad9f5, sunColor: 0xfff5e0, sunInt: 1.8, hemiInt: 0.9, exp: 1.1 },
  { name: 'Sunset', sky: 0xf4976c, fog: 0xf7b285, sunColor: 0xffb36b, sunInt: 1.3, hemiInt: 0.65, exp: 0.95 },
  { name: 'Night', sky: 0x0b132b, fog: 0x111c3a, sunColor: 0x8fa8ff, sunInt: 0.45, hemiInt: 0.35, exp: 0.85 }
];
let timeIndex = 0;

function applyTimeMode(idx) {
  const m = TIME_MODES[idx];
  scene.background = new THREE.Color(m.sky);
  scene.fog = new THREE.FogExp2(m.fog, 0.0022);
  sunLight.color.setHex(m.sunColor);
  sunLight.intensity = m.sunInt;
  hemiLight.intensity = m.hemiInt;
  renderer.toneMappingExposure = m.exp;
  document.getElementById('time-btn').textContent = m.name;
}
applyTimeMode(0);

// ===== Procedural Textures =====
function createAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#373b42';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const v = 40 + Math.random() * 45;
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function createWindowTexture(bg, win) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 256);
  for (let y = 10; y < 250; y += 22) {
    for (let x = 8; x < 120; x += 22) {
      ctx.fillStyle = Math.random() > 0.2 ? win : '#1e293b';
      ctx.fillRect(x, y, 14, 14);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

const asphaltTex = createAsphaltTexture();
const roadMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.92 });
const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xb8bec6, roughness: 0.85 });
const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 });
const curbRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.7 });

// ===== City Grid (4x4 Blocks) =====
const BLOCK_SIZE = 54;
const ROAD_WIDTH = 18;
const CELL = BLOCK_SIZE + ROAD_WIDTH;
const GRID_MIN = -2;
const GRID_MAX = 2;
const buildings = [];
const buildingRects = [];

const ground = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.MeshStandardMaterial({ color: 0x3b424c }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Roads
for (let i = GRID_MIN; i <= GRID_MAX; i++) {
  const pos = i * CELL;
  const roadZ = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, 420), roadMat);
  roadZ.rotation.x = -Math.PI / 2;
  roadZ.position.set(pos, 0.02, 0);
  roadZ.receiveShadow = true;
  scene.add(roadZ);

  const lineZ = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 420), yellowMat);
  lineZ.rotation.x = -Math.PI / 2;
  lineZ.position.set(pos, 0.04, 0);
  scene.add(lineZ);

  const roadX = new THREE.Mesh(new THREE.PlaneGeometry(420, ROAD_WIDTH), roadMat);
  roadX.rotation.x = -Math.PI / 2;
  roadX.position.set(0, 0.02, pos);
  roadX.receiveShadow = true;
  scene.add(roadX);

  const lineX = new THREE.Mesh(new THREE.PlaneGeometry(420, 0.45), yellowMat);
  lineX.rotation.x = -Math.PI / 2;
  lineX.position.set(0, 0.04, pos);
  scene.add(lineX);
}

// Palm Tree Builder
function createPalmTree(x, z) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5c43, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.8, side: THREE.DoubleSide });
  const h = 11 + Math.random() * 5;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, h, 8), trunkMat);
  trunk.position.y = h / 2;
  trunk.castShadow = true;
  g.add(trunk);

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.9, 5.2, 4), leafMat);
    frond.position.set(Math.cos(angle) * 2, h - 0.3, Math.sin(angle) * 2);
    frond.rotation.z = -Math.PI / 2.6;
    frond.rotation.y = -angle;
    frond.castShadow = true;
    g.add(frond);
  }
  g.position.set(x, 0, z);
  scene.add(g);
}

// Buildings & Sidewalks
const glassTex = createWindowTexture('#1e3a5f', '#7dd3fc');
const towerTex = createWindowTexture('#334155', '#cbd5e1');
const buildingMats = [
  new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.25, metalness: 0.6 }),
  new THREE.MeshStandardMaterial({ map: towerTex, roughness: 0.4, metalness: 0.3 }),
  new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.6 }), // Red parking garage
  new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 })  // White commercial
];

for (let gx = GRID_MIN; gx < GRID_MAX; gx++) {
  for (let gz = GRID_MIN; gz < GRID_MAX; gz++) {
    const cx = gx * CELL + CELL / 2;
    const cz = gz * CELL + CELL / 2;

    const pad = new THREE.Mesh(new THREE.BoxGeometry(BLOCK_SIZE, 0.4, BLOCK_SIZE), sidewalkMat);
    pad.position.set(cx, 0.2, cz);
    pad.receiveShadow = true;
    scene.add(pad);

    // Corner curbs & palm trees
    createPalmTree(cx - BLOCK_SIZE / 2 + 3, cz - BLOCK_SIZE / 2 + 3);
    createPalmTree(cx + BLOCK_SIZE / 2 - 3, cz + BLOCK_SIZE / 2 - 3);
    createPalmTree(cx - BLOCK_SIZE / 2 + 3, cz + BLOCK_SIZE / 2 - 3);
    createPalmTree(cx + BLOCK_SIZE / 2 - 3, cz - BLOCK_SIZE / 2 + 3);

    const bw = 32;
    const bh = 22 + Math.floor(Math.random() * 55);
    const mat = buildingMats[Math.abs(gx * 3 + gz) % buildingMats.length];
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), mat);
    b.position.set(cx, bh / 2 + 0.4, cz);
    b.castShadow = true;
    b.receiveShadow = true;
    scene.add(b);
    buildings.push(b);
    buildingRects.push({ x: cx, z: cz, hw: bw / 2, hd: bw / 2 });
  }
}

// ===== Smooth Articulated Person Builder =====
function createPerson(shirtColor, pantsColor, skinColor = 0xe0b694) {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.6 });
  const shirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.7 });
  const pants = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.8 });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.75, 10), shirt);
  torso.position.y = 1.15;
  torso.castShadow = true;
  g.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), skin);
  head.position.y = 1.72;
  head.castShadow = true;
  g.add(head);

  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.75, 8), pants);
  legL.position.set(-0.12, 0.38, 0);
  g.add(legL);

  const legR = legL.clone();
  legR.position.x = 0.12;
  g.add(legR);

  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.65, 8), skin);
  armL.position.set(-0.32, 1.15, 0);
  g.add(armL);

  const armR = armL.clone();
  armR.position.x = 0.32;
  g.add(armR);

  g.userData = { legL, legR, armL, armR, walkPhase: Math.random() * 6 };
  return g;
}

const player = createPerson(0xd6d3d1, 0x18181b);
player.position.set(0, 0, 8);
scene.add(player);

// Walking NPC Pedestrians
const npcs = [];
const npcColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0xa855f7, 0xec4899];
for (let i = 0; i < 16; i++) {
  const npc = createPerson(npcColors[i % npcColors.length], 0x1f2937);
  const roadX = (Math.floor(Math.random() * 4) - 2) * CELL + 11;
  npc.position.set(roadX, 0.4, (Math.random() - 0.5) * 200);
  npc.userData.dir = Math.random() > 0.5 ? 1 : -1;
  npc.userData.speed = 2.2 + Math.random() * 1.5;
  scene.add(npc);
  npcs.push(npc);
}

// ===== Sculpted Sports Coupe Builder =====
function createSportsCar(colorHex) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.18, metalness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.9 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.4 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff7ed, emissiveIntensity: 1.2 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.62, 4.6), bodyMat);
  chassis.position.y = 0.65;
  chassis.castShadow = true;
  g.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.52, 2.2), glassMat);
  cabin.position.set(0, 1.15, -0.2);
  cabin.castShadow = true;
  g.add(cabin);

  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelPos = [[-1.08, 0.38, 1.45], [1.08, 0.38, 1.45], [-1.08, 0.38, -1.45], [1.08, 0.38, -1.45]];
  const wheels = wheelPos.map(p => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(...p);
    w.castShadow = true;
    g.add(w);
    return w;
  });

  // Taillights (rear = +Z in local driving direction) & Headlights
  const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.08), tailMat);
  tlL.position.set(-0.65, 0.72, -2.31);
  const tlR = tlL.clone(); tlR.position.x = 0.65;
  g.add(tlL, tlR);

  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.08), headMat);
  hlL.position.set(-0.65, 0.68, 2.31);
  const hlR = hlL.clone(); hlR.position.x = 0.65;
  g.add(hlL, hlR);

  g.userData = { wheels, speed: 0 };
  return g;
}

const playerCar = createSportsCar(0x111827); // Sleek glossy black GT coupe
playerCar.position.set(0, 0, 0);
scene.add(playerCar);

// AI Traffic Cars
const traffic = [];
const carColors = [0xea580c, 0x1d4ed8, 0xfacc15, 0xdc2626, 0x059669, 0xe2e8f0];
for (let i = 0; i < 8; i++) {
  const c = createSportsCar(carColors[i % carColors.length]);
  const lane = (Math.floor(Math.random() * 4) - 2) * CELL + 4.5;
  c.position.set(lane, 0, (Math.random() - 0.5) * 240);
  c.userData.speed = 10 + Math.random() * 8;
  scene.add(c);
  traffic.push(c);
}

// ===== Quests & Glowing Beacon =====
const QUESTS = [
  { text: 'Drive to Downtown Plaza', x: CELL, z: CELL, reward: 500 },
  { text: 'Pickup at Red Garage', x: -CELL, z: CELL, reward: 750 },
  { text: 'Deliver to North Tower', x: 0, z: -CELL * 2, reward: 1000 },
  { text: 'Cruise to West Boulevard', x: -CELL * 2, z: 0, reward: 1200 }
];
let questIdx = 0;
let cash = 0;

const beacon = new THREE.Mesh(
  new THREE.CylinderGeometry(3.2, 3.2, 18, 24, 1, true),
  new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: 0.35, side: THREE.DoubleSide, opacity: 0.38 })
);
scene.add(beacon);

function updateQuestTarget() {
  const q = QUESTS[questIdx];
  beacon.position.set(q.x, 9, q.z);
  document.getElementById('quest-text').textContent = q.text;
}
updateQuestTarget();

// ===== Input State (Keyboard + Gamepad + Touch) =====
let inCar = true; // Spawn directly in the black GT coupe
player.visible = false;
let vy = 0;
const keys = {};
const touch = { x: 0, y: 0, gas: false, brk: false, jmp: false };

window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'KeyF' || e.code === 'Enter') toggleCar();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function toggleCar() {
  if (inCar) {
    inCar = false;
    player.visible = true;
    player.position.copy(playerCar.position);
    player.position.x -= Math.cos(playerCar.rotation.y) * 2.4;
    player.position.z += Math.sin(playerCar.rotation.y) * 2.4;
    player.rotation.y = playerCar.rotation.y;
  } else if (player.position.distanceTo(playerCar.position) < 6) {
    inCar = true;
    player.visible = false;
  }
}

// UI Buttons
document.getElementById('time-btn').addEventListener('click', () => {
  timeIndex = (timeIndex + 1) % TIME_MODES.length;
  applyTimeMode(timeIndex);
});
document.getElementById('touch-btn').addEventListener('click', () => {
  document.getElementById('touch-controls').classList.toggle('hidden');
});
document.getElementById('help-btn').addEventListener('click', () => {
  document.getElementById('help-modal').classList.remove('hidden');
});
document.getElementById('close-help').addEventListener('click', () => {
  document.getElementById('help-modal').classList.add('hidden');
});

// Touch Controls
document.getElementById('btn-car').addEventListener('touchstart', e => { e.preventDefault(); toggleCar(); });
document.getElementById('btn-car').addEventListener('click', toggleCar);
['gas', 'brk', 'jmp'].forEach(id => {
  const el = document.getElementById('btn-' + id);
  el.addEventListener('touchstart', e => { e.preventDefault(); touch[id] = true; });
  el.addEventListener('touchend', e => { e.preventDefault(); touch[id] = false; });
  el.addEventListener('mousedown', () => touch[id] = true);
  el.addEventListener('mouseup', () => touch[id] = false);
});

const joyBase = document.getElementById('joystick-base');
const joyKnob = document.getElementById('joystick-knob');
function handleJoy(e) {
  const rect = joyBase.getBoundingClientRect();
  const t = e.touches ? e.touches[0] : e;
  let dx = t.clientX - (rect.left + rect.width / 2);
  let dy = t.clientY - (rect.top + rect.height / 2);
  const max = rect.width / 2;
  const dist = Math.hypot(dx, dy);
  if (dist > max) { dx = (dx / dist) * max; dy = (dy / dist) * max; }
  touch.x = dx / max;
  touch.y = dy / max;
  joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
}
joyBase.addEventListener('touchstart', handleJoy);
joyBase.addEventListener('touchmove', e => { e.preventDefault(); handleJoy(e); });
joyBase.addEventListener('touchend', () => {
  touch.x = 0; touch.y = 0;
  joyKnob.style.transform = 'translate(-50%, -50%)';
});

// Bluetooth Gamepad Polling
let padCarPressed = false;
function readGamepad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const pad = pads[0];
  const badge = document.getElementById('pad-badge');
  if (!pad) {
    badge.textContent = 'No Pad';
    return { steer: 0, throttle: 0, brake: 0, jump: false };
  }
  badge.textContent = 'Pad OK';
  if (pad.buttons[3]?.pressed && !padCarPressed) toggleCar();
  padCarPressed = !!pad.buttons[3]?.pressed;
  return {
    steer: Math.abs(pad.axes[0]) > 0.15 ? pad.axes[0] : 0,
    throttle: pad.buttons[7]?.value || 0,
    brake: pad.buttons[6]?.value || 0,
    jump: !!pad.buttons[0]?.pressed
  };
}

// ===== Minimap =====
const mmCanvas = document.getElementById('minimap');
const mmCtx = mmCanvas.getContext('2d');
function drawMinimap(target) {
  mmCtx.clearRect(0, 0, 120, 120);
  mmCtx.fillStyle = '#0f172a';
  mmCtx.fillRect(0, 0, 120, 120);
  const scale = 0.28;
  const cx = 60, cy = 60;

  mmCtx.fillStyle = '#334155';
  buildingRects.forEach(r => {
    const dx = (r.x - target.position.x) * scale;
    const dz = (r.z - target.position.z) * scale;
    mmCtx.fillRect(cx + dx - r.hw * scale, cy + dz - r.hd * scale, r.hw * 2 * scale, r.hd * 2 * scale);
  });

  // Quest dot
  const q = QUESTS[questIdx];
  mmCtx.fillStyle = '#38bdf8';
  mmCtx.beginPath();
  mmCtx.arc(cx + (q.x - target.position.x) * scale, cy + (q.z - target.position.z) * scale, 4, 0, Math.PI * 2);
  mmCtx.fill();

  // Player arrow
  mmCtx.fillStyle = '#facc15';
  mmCtx.beginPath();
  mmCtx.arc(cx, cy, 4, 0, Math.PI * 2);
  mmCtx.fill();
}

// ===== Main Loop =====
const clock = new THREE.Clock();
let carSpeed = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const gp = readGamepad();

  const steer = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) + touch.x + gp.steer;
  const fwd = (keys['KeyW'] || keys['ArrowUp'] || touch.gas ? 1 : 0) + gp.throttle;
  const bwd = (keys['KeyS'] || keys['ArrowDown'] || touch.brk ? 1 : 0) + gp.brake;

  if (inCar) {
    const accel = (fwd - bwd) * 28;
    carSpeed += accel * dt;
    carSpeed *= Math.pow(0.28, dt);
    carSpeed = Math.max(-16, Math.min(44, carSpeed));

    if (Math.abs(carSpeed) > 0.4) {
      playerCar.rotation.y -= Math.max(-1, Math.min(1, steer)) * dt * 2.1 * Math.sign(carSpeed);
    }
    playerCar.position.x += Math.sin(playerCar.rotation.y) * carSpeed * dt;
    playerCar.position.z += Math.cos(playerCar.rotation.y) * carSpeed * dt;
    playerCar.userData.wheels.forEach(w => w.rotation.x += carSpeed * dt * 2.2);

    document.getElementById('speedo').classList.remove('hidden');
    document.getElementById('speed-val').textContent = Math.round(Math.abs(carSpeed) * 2.2);

    // Smooth Chase Camera
    const camOffset = new THREE.Vector3(0, 4.2, -9.5).applyAxisAngle(new THREE.Vector3(0, 1, 0), playerCar.rotation.y);
    camera.position.lerp(playerCar.position.clone().add(camOffset), 0.1);
    camera.lookAt(playerCar.position.x, playerCar.position.y + 1.4, playerCar.position.z);
  } else {
    document.getElementById('speedo').classList.add('hidden');
    const moveZ = fwd - bwd - touch.y;
    const moveX = steer;
    const speed = 7.5;
    if (Math.abs(moveZ) > 0.1 || Math.abs(moveX) > 0.1) {
      player.rotation.y -= moveX * dt * 2.6;
      player.position.x += Math.sin(player.rotation.y) * moveZ * speed * dt;
      player.position.z += Math.cos(player.rotation.y) * moveZ * speed * dt;
      player.userData.walkPhase += dt * 10;
      const swing = Math.sin(player.userData.walkPhase) * 0.5;
      player.userData.legL.rotation.x = swing;
      player.userData.legR.rotation.x = -swing;
      player.userData.armL.rotation.x = -swing;
      player.userData.armR.rotation.x = swing;
    }
    if ((keys['Space'] || touch.jmp || gp.jump) && player.position.y <= 0.01) vy = 7;
    vy -= 18 * dt;
    player.position.y = Math.max(0, player.position.y + vy * dt);

    const camOffset = new THREE.Vector3(0, 3.0, -5.8).applyAxisAngle(new THREE.Vector3(0, 1, 0), player.rotation.y);
    camera.position.lerp(player.position.clone().add(camOffset), 0.12);
    camera.lookAt(player.position.x, player.position.y + 1.5, player.position.z);
  }

  // Traffic & NPCs
  traffic.forEach(c => {
    c.position.z += c.userData.speed * dt;
    if (c.position.z > 200) c.position.z = -200;
  });
  npcs.forEach(n => {
    n.position.z += n.userData.dir * n.userData.speed * dt;
    if (Math.abs(n.position.z) > 160) n.userData.dir *= -1;
    n.userData.walkPhase += dt * 7;
    n.userData.legL.rotation.x = Math.sin(n.userData.walkPhase) * 0.4;
    n.userData.legR.rotation.x = -Math.sin(n.userData.walkPhase) * 0.4;
  });

  // Quest Distance & Completion
  const active = inCar ? playerCar : player;
  const q = QUESTS[questIdx];
  const dist = Math.hypot(active.position.x - q.x, active.position.z - q.z);
  document.getElementById('quest-dist').textContent = Math.round(dist) + ' m';
  beacon.rotation.y += dt * 1.2;
  if (dist < 6.5) {
    cash += q.reward;
    document.getElementById('cash-badge').textContent = '$' + cash;
    questIdx = (questIdx + 1) % QUESTS.length;
    updateQuestTarget();
  }

  drawMinimap(active);
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
