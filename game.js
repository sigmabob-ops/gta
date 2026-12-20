import * as THREE from "three";

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 80, 350);

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);

const renderer = new THREE.WebGLRenderer({
  antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

// Lighting
const sunlight = new THREE.DirectionalLight(0xffffff, 3);
sunlight.position.set(50, 100, 30);
sunlight.castShadow = true;
scene.add(sunlight);

scene.add(new THREE.HemisphereLight(0xffffff, 0x555566, 2));

// Ground
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 400),
  new THREE.MeshStandardMaterial({ color: 0x397b39 })
);

ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Roads
function createRoad(x, z, width, length) {
  const road = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.15, length),
    new THREE.MeshStandardMaterial({ color: 0x292929 })
  );

  road.position.set(x, 0.08, z);
  scene.add(road);
}

for (let i = -160; i <= 160; i += 40) {
  createRoad(i, 0, 12, 400);
  createRoad(0, i, 400, 12);
}

// Buildings
function createBuilding(x, z) {
  const height = 10 + Math.random() * 35;
  const width = 12 + Math.random() * 8;

  const building = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, width),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color().setHSL(
        Math.random() * 0.1 + 0.55,
        0.15,
        0.35 + Math.random() * 0.25
      )
    })
  );

  building.position.set(x, height / 2, z);
  building.castShadow = true;
  building.receiveShadow = true;
  scene.add(building);
}

for (let x = -150; x <= 150; x += 40) {
  for (let z = -150; z <= 150; z += 40) {
    if (Math.abs(x) < 20 || Math.abs(z) < 20) continue;
    createBuilding(x + 12, z + 12);
  }
}

// Player
const player = new THREE.Group();

const body = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.5, 1, 4, 8),
  new THREE.MeshStandardMaterial({ color: 0x2255ff })
);

body.position.y = 1.2;
player.add(body);

scene.add(player);
player.position.set(0, 0, 0);

// Car
const car = new THREE.Group();

const carBody = new THREE.Mesh(
  new THREE.BoxGeometry(2.2, 0.8, 4),
  new THREE.MeshStandardMaterial({ color: 0xcc2222 })
);

carBody.position.y = 0.8;
car.add(carBody);

const roof = new THREE.Mesh(
  new THREE.BoxGeometry(1.8, 0.7, 2),
  new THREE.MeshStandardMaterial({ color: 0x333333 })
);

roof.position.set(0, 1.5, -0.2);
car.add(roof);

for (const x of [-0.9, 0.9]) {
  for (const z of [-1.3, 1.3]) {
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.4, 0.25, 16),
      new THREE.MeshStandardMaterial({ color: 0x111111 })
    );

    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, 0.4, z);
    car.add(wheel);
  }
}

scene.add(car);
car.position.set(8, 0, 8);

let driving = false;
let angle = 0;
let cameraAngle = 0;
let cameraHeight = 5;

const keys = {};
let mouseDown = false;

document.addEventListener("keydown", e => {
  keys[e.key.toLowerCase()] = true;

  if (e.key.toLowerCase() === "e") {
    driving = !driving;
    document.getElementById("vehicle").textContent =
      driving ? "DRIVING" : "ON FOOT";
  }
});

document.addEventListener("keyup", e => {
  keys[e.key.toLowerCase()] = false;
});

document.addEventListener("mousemove", e => {
  if (document.pointerLockElement === renderer.domElement) {
    cameraAngle -= e.movementX * 0.002;
  }
});

renderer.domElement.addEventListener("click", () => {
  renderer.domElement.requestPointerLock();
});

function animate() {
  requestAnimationFrame(animate);

  const speed = driving ? 0.35 : (keys.shift ? 0.18 : 0.1);
  const target = driving ? car : player;

  if (keys.w) {
    target.position.x -= Math.sin(angle) * speed;
    target.position.z -= Math.cos(angle) * speed;
  }

  if (keys.s) {
    target.position.x += Math.sin(angle) * speed;
    target.position.z += Math.cos(angle) * speed;
  }

  if (keys.a) angle += 0.04;
  if (keys.d) angle -= 0.04;

  target.rotation.y = angle;

  if (driving) {
    player.position.copy(car.position);
  }

  const focus = driving ? car.position : player.position;

  camera.position.set(
    focus.x + Math.sin(cameraAngle) * 10,
    focus.y + cameraHeight,
    focus.z + Math.cos(cameraAngle) * 10
  );

  camera.lookAt(focus.x, focus.y + 1, focus.z);

  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

document.getElementById("loading").style.display = "none";

animate();
