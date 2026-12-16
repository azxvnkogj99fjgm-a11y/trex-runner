import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

// ==================== Scene ====================
const scene = new THREE.Scene();

(function () {
  const c = document.createElement('canvas');
  c.width = 2; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#2b5eb8');
  g.addColorStop(0.45, '#6cb3e0');
  g.addColorStop(1, '#cfe9f5');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 2, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  scene.background = tex;
})();
scene.fog = new THREE.Fog(0xc4e0ec, 50, 160);

// ==================== Renderer ====================
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

// ==================== Camera ====================
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 400);
camera.position.set(0, 4.6, 9.5);
camera.lookAt(0, 1.6, -8);

// ==================== Lights ====================
scene.add(new THREE.HemisphereLight(0xbfe3ff, 0x5a7a3a, 0.9));

const sun = new THREE.DirectionalLight(0xfff4d6, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -60; sun.shadow.camera.right = 60;
sun.shadow.camera.top = 60; sun.shadow.camera.bottom = -60;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 160;
sun.shadow.bias = -0.0004;
sun.position.set(18, 28, 12);
sun.target.position.set(0, 0, -25);
scene.add(sun, sun.target);

const rim = new THREE.DirectionalLight(0xaaddff, 0.5);
rim.position.set(-12, 14, -20);
scene.add(rim);

const sunDisc = new THREE.Mesh(
  new THREE.SphereGeometry(3, 16, 16),
  new THREE.MeshBasicMaterial({ color: 0xfff8d0 })
);
sunDisc.position.set(35, 50, -90);
scene.add(sunDisc);

// ==================== Ground ====================
function makeGroundTexture() {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5a8f4a';
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 15000; i++) {
    const x = Math.random() * s, y = Math.random() * s;
    const r = 1 + Math.random() * 3;
    const sh = (Math.random() - 0.5) * 50;
    ctx.fillStyle = `rgb(${Math.max(0, 90 + sh)}, ${Math.max(0, 143 + sh)}, ${Math.max(0, 74 + sh)})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(15, 550);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const GROUND_LENGTH = 6000;
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(140, GROUND_LENGTH),
  new THREE.MeshStandardMaterial({ map: makeGroundTexture(), roughness: 1 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.set(0, 0, -GROUND_LENGTH / 2 + 100);
ground.receiveShadow = true;
scene.add(ground);

// ==================== Grass ====================
const GRASS_N = 1200;
const GRASS_SPAN = 250;
const grassPos = [];

const grassGeo = new THREE.ConeGeometry(0.09, 0.5, 3);
const grassMat = new THREE.MeshStandardMaterial({ color: 0x5aa04a, roughness: 0.9 });
const grass = new THREE.InstancedMesh(grassGeo, grassMat, GRASS_N);

{
  const d = new THREE.Object3D();
  for (let i = 0; i < GRASS_N; i++) {
    const x = (Math.random() - 0.5) * 90;
    const z = 15 - Math.random() * GRASS_SPAN;
    const ry = Math.random() * Math.PI;
    const rz = (Math.random() - 0.5) * 0.4;
    const s = 0.6 + Math.random() * 0.9;
    grassPos.push({ x, z, ry, rz, s });
    d.position.set(x, 0.25, z);
    d.rotation.set(0, ry, rz);
    d.scale.setScalar(Math.abs(x) < 3 ? 0 : s);
    d.updateMatrix();
    grass.setMatrixAt(i, d.matrix);
  }
  grass.instanceMatrix.needsUpdate = true;
}
grass.castShadow = true;
grass.receiveShadow = true;
scene.add(grass);

// ==================== Trees ====================
const trees = [];

function makeTree(x, z, s = 1) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3a7a3a, roughness: 0.85 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.28, 2.8, 8), trunkMat);
  trunk.position.y = 1.4;
  trunk.castShadow = true; trunk.receiveShadow = true;
  g.add(trunk);

  for (let i = 0; i < 4; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(1.4 - i * 0.28, 1.4, 8), leafMat);
    leaf.position.y = 2.6 + i * 0.85;
    leaf.castShadow = true;
    g.add(leaf);
  }

  g.position.set(x, 0, z);
  g.scale.setScalar(s);
  g.rotation.y = Math.random() * Math.PI * 2;
  g.userData.span = 210;
  return g;
}
for (let i = 0; i < 22; i++) {
  const side = Math.random() > 0.5 ? 1 : -1;
  const t = makeTree(side * (12 + Math.random() * 30), -10 - Math.random() * 190, 0.8 + Math.random() * 0.8);
  scene.add(t);
  trees.push(t);
}

// ==================== Clouds ====================
const clouds = [];

function makeCloud(x, y, z, s) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 1, transparent: true, opacity: 0.9
  });
  for (let i = 0; i < 5; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.8 + Math.random() * 0.7, 8, 8), mat);
    puff.position.set((Math.random() - 0.5) * 3, Math.random() * 0.4, (Math.random() - 0.5) * 2);
    puff.scale.y = 0.65;
    g.add(puff);
  }
  g.position.set(x, y, z);
  g.scale.setScalar(s);
  g.userData.span = 130;
  return g;
}
for (let i = 0; i < 12; i++) {
  const c = makeCloud(
    (Math.random() - 0.5) * 110,
    26 + Math.random() * 12,
    -40 - Math.random() * 110,
    1.6 + Math.random() * 1.4
  );
  scene.add(c);
  clouds.push(c);
}

// ==================== Hills ====================
const hills = [];

function makeHill(x, z, r, h, color) {
  const geo = new THREE.SphereGeometry(r, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 1 }));
  m.scale.y = h / r;
  m.position.set(x, 0, z);
  m.receiveShadow = true;
  m.userData.span = 100;
  return m;
}
for (let i = 0; i < 10; i++) {
  const side = Math.random() > 0.5 ? 1 : -1;
  const h = makeHill(
    side * (40 + Math.random() * 30),
    -140 - Math.random() * 80,
    20 + Math.random() * 15,
    8 + Math.random() * 9,
    0x4a7c3f
  );
  scene.add(h);
  hills.push(h);
}

// ==================== Dino ====================
const dino = new THREE.Group();
scene.add(dino);

const skinMat  = new THREE.MeshStandardMaterial({ color: 0x5a9a4a, roughness: 0.72, metalness: 0.05 });
const bellyMat = new THREE.MeshStandardMaterial({ color: 0xa8c97a, roughness: 0.75 });
const darkMat  = new THREE.MeshStandardMaterial({ color: 0x2d5a2a, roughness: 0.8 });
const eyeMat   = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.2 });
const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
const toothMat = new THREE.MeshStandardMaterial({ color: 0xffffee, roughness: 0.4 });

function M(geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

dino.add(M(new THREE.CapsuleGeometry(0.6, 1.3, 8, 16), skinMat, 0, 1.5, 0, 0, 0, Math.PI / 2));

const belly = M(new THREE.SphereGeometry(0.5, 16, 12), bellyMat, 0, 1.28, 0);
belly.scale.set(1.65, 0.7, 0.95);
dino.add(belly);

dino.add(M(new THREE.CapsuleGeometry(0.32, 0.65, 6, 12), skinMat, 0, 1.95, -1.05, -0.45));

const head = M(new THREE.SphereGeometry(0.45, 16, 16), skinMat, 0, 2.45, -1.6);
head.scale.set(1.05, 0.85, 1.3);
dino.add(head);

const snout = M(new THREE.SphereGeometry(0.28, 12, 12), skinMat, 0, 2.28, -2.12);
snout.scale.set(0.9, 0.7, 1.15);
dino.add(snout);

const jaw = M(new THREE.SphereGeometry(0.22, 10, 10), bellyMat, 0, 2.12, -2.0);
jaw.scale.set(0.95, 0.5, 1.0);
dino.add(jaw);

for (const s of [-1, 1]) {
  dino.add(M(new THREE.SphereGeometry(0.1, 12, 12), eyeMat, s * 0.28, 2.52, -1.85));
  dino.add(M(new THREE.SphereGeometry(0.035, 8, 8), whiteMat, s * 0.3, 2.55, -1.92));
  const brow = M(new THREE.SphereGeometry(0.12, 8, 8), darkMat, s * 0.25, 2.66, -1.88);
  brow.scale.set(1, 0.5, 1.3);
  dino.add(brow);
}

for (const s of [-1, 1]) {
  for (let i = 0; i < 3; i++) {
    dino.add(M(new THREE.ConeGeometry(0.04, 0.12, 4), toothMat, s * 0.18, 2.12, -2.25 + i * 0.12, Math.PI));
  }
  dino.add(M(new THREE.SphereGeometry(0.035, 6, 6), darkMat, s * 0.1, 2.32, -2.35));
}

const arms = [];
for (const s of [-1, 1]) {
  const pivot = new THREE.Group();
  pivot.position.set(s * 0.55, 1.65, -0.75);
  pivot.add(M(new THREE.CapsuleGeometry(0.07, 0.25, 4, 8), skinMat, 0, -0.15, 0));
  const fore = M(new THREE.CapsuleGeometry(0.06, 0.2, 4, 8), skinMat, 0, -0.4, -0.08);
  fore.rotation.x = 0.6;
  pivot.add(fore);
  pivot.rotation.set(0.5, 0, s * 0.15);
  dino.add(pivot);
  arms.push(pivot);
}

const tailRefs = [];
const tailSegs = [
  { y: 1.55, z: 1.05, s: 0.42 },
  { y: 1.62, z: 1.55, s: 0.32 },
  { y: 1.66, z: 2.00, s: 0.23 },
  { y: 1.68, z: 2.40, s: 0.16 },
  { y: 1.69, z: 2.72, s: 0.10 },
];
tailSegs.forEach(seg => {
  const t = M(new THREE.SphereGeometry(seg.s, 12, 12), skinMat, 0, seg.y, seg.z);
  t.scale.set(1, 0.9, 1.25);
  dino.add(t);
  tailRefs.push({ mesh: t, baseZ: seg.z });
});

for (let i = 0; i < 7; i++) {
  dino.add(M(new THREE.ConeGeometry(0.1, 0.4, 6), darkMat, 0, 2.05 - i * 0.03, -1.1 + i * 0.42, -0.3));
}

const legs = [];
for (const s of [-1, 1]) {
  const pivot = new THREE.Group();
  pivot.position.set(s * 0.4, 1.15, 0.15);
  pivot.add(M(new THREE.CapsuleGeometry(0.22, 0.4, 6, 10), skinMat, 0, -0.32, 0));
  pivot.add(M(new THREE.CapsuleGeometry(0.15, 0.35, 6, 10), skinMat, 0, -0.77, 0.05));
  pivot.add(M(new THREE.BoxGeometry(0.32, 0.14, 0.55), darkMat, 0, -1.05, -0.08));
  for (let i = 0; i < 3; i++) {
    pivot.add(M(new THREE.ConeGeometry(0.04, 0.14, 4), darkMat, -0.1 + i * 0.1, -1.12, -0.32, -Math.PI / 2));
  }
  dino.add(pivot);
  legs.push(pivot);
}

// ==================== Obstacles ====================
const obstacles = [];

function makeCactus(x, z) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x3a8a4a, roughness: 0.85 });
  const h = 1.6 + Math.random() * 0.9;

  const main = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, h, 10), mat);
  main.position.y = h / 2;
  main.castShadow = true; main.receiveShadow = true;
  g.add(main);

  const top = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), mat);
  top.position.y = h; top.scale.y = 0.6; top.castShadow = true;
  g.add(top);

  const armCount = 1 + Math.floor(Math.random() * 2);
  for (let i = 0; i < armCount; i++) {
    const side = i === 0 ? -1 : 1;
    const armH = h * (0.45 + Math.random() * 0.2);
    const armL = 0.5 + Math.random() * 0.3;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, armL, 8), mat);
    arm.position.set(side * (armL / 2 + 0.2), armH, 0);
    arm.rotation.z = side * Math.PI / 2;
    arm.castShadow = true;
    g.add(arm);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), mat);
    cap.position.set(side * (armL + 0.2), armH, 0);
    cap.scale.y = 0.6; cap.castShadow = true;
    g.add(cap);
  }

  g.position.set(x, 0, z);
  scene.add(g);
  return { mesh: g, halfX: 0.45, halfY: h / 2, halfZ: 0.35, centerY: h / 2, type: 'cactus' };
}

function makeBird(x, z) {
  const g = new THREE.Group();
  const mat  = new THREE.MeshStandardMaterial({ color: 0x8b3a3a, roughness: 0.7 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x4a1e1e, roughness: 0.7 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 10), mat);
  body.scale.set(1.2, 0.7, 0.8);
  body.castShadow = true;
  g.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), mat);
  head.position.set(0, 0.1, -0.4);
  head.castShadow = true;
  g.add(head);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.25, 4), dark);
  beak.position.set(0, 0.08, -0.65);
  beak.rotation.x = Math.PI / 2;
  beak.castShadow = true;
  g.add(beak);

  const wings = [];
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.4), dark);
    wing.position.set(s * 0.5, 0.15, 0);
    wing.rotation.z = s * -0.3;
    wing.castShadow = true;
    g.add(wing);
    wings.push({ wing, side: s });
  }

  g.position.set(x, 2.4, z);
  scene.add(g);
  return { mesh: g, halfX: 0.6, halfY: 0.4, halfZ: 0.4, centerY: 0, type: 'bird', wings };
}

// ==================== Dust ====================
const dustParticles = [];

function spawnDust(x, y, z) {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xd8c8a8, transparent: true, opacity: 0.6, roughness: 1
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), mat);
  m.position.set(x, y, z);
  scene.add(m);
  dustParticles.push({
    mesh: m, life: 0.7, maxLife: 0.7,
    vel: new THREE.Vector3(
      (Math.random() - 0.5) * 0.8,
      0.6 + Math.random() * 0.6,
      (Math.random() - 0.5) * 0.8
    )
  });
}

// ==================== State ====================
let running = true;
let distance = 0;
let speed = 18;
let vy = 0;
let dinoPhysicsY = 0;
let onGround = true;
let wasOnGround = true;
let ducking = false;
let spawnTimer = 0.5;
let runCycle = 0;

const scoreEl = document.getElementById('score');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const finalScore = document.getElementById('finalScore');

function getDifficulty() {
  return Math.min(1, Math.max(0, (distance - 500) / 1500));
}

function levelName(d) {
  if (distance < 500) return 'مبتدی';
  if (d < 0.35)       return 'آسان';
  if (d < 0.7)        return 'متوسط';
  return 'متوسط رو به بالا';
}

function jump() {
  if (!running || !onGround) return;
  vy = 15.5;
  onGround = false;
  ducking = false;
}

function setDuck(v) {
  if (!running) return;
  ducking = v && onGround;
}

function nextGap() {
  const d = getDifficulty();
  const minGap = 54 - d * 6;
  const maxGap = 74 - d * 12;
  const gap = minGap + Math.random() * (maxGap - minGap);
  return gap / speed;
}

function spawnObstacle(distanceAhead = 45) {
  const d = getDifficulty();
  const birdChance = 0.22 + d * 0.08;
  const type = Math.random() < birdChance ? 'bird' : 'cactus';
  const xRange = type === 'bird' ? 0.6 : 1.4;
  const x = (Math.random() - 0.5) * xRange;
  const z = dino.position.z - distanceAhead;
  const obs = type === 'bird' ? makeBird(x, z) : makeCactus(x, z);
  obstacles.push(obs);
  return obs;
}

function resetGame() {
  obstacles.forEach(o => scene.remove(o.mesh));
  obstacles.length = 0;
  dustParticles.forEach(p => scene.remove(p.mesh));
  dustParticles.length = 0;

  distance = 0; speed = 18; vy = 0; dinoPhysicsY = 0;
  onGround = true; wasOnGround = true; ducking = false;
  runCycle = 0;

  dino.position.set(0, 0, 0);
  dino.rotation.set(0, 0, 0);
  dino.scale.set(1, 1, 1);

  running = true;
  overlay.classList.add('hidden');
  scoreEl.textContent = '0';
  levelEl.textContent = 'مبتدی';

  spawnObstacle(45);
  spawnTimer = nextGap();
}

function gameOver() {
  running = false;
  finalScore.textContent = Math.floor(distance);
  overlay.classList.remove('hidden');
}

// ==================== Input ====================
window.addEventListener('keydown', e => {
  if (e.code === 'Space' || e.code === 'ArrowUp') {
    e.preventDefault();
    if (!running) { resetGame(); return; }
    jump();
  }
  if (e.code === 'ArrowDown' || e.code === 'KeyS') {
    e.preventDefault();
    setDuck(true);
  }
  if (e.code === 'KeyR') resetGame();
});
window.addEventListener('keyup', e => {
  if (e.code === 'ArrowDown' || e.code === 'KeyS') setDuck(false);
});

document.getElementById('restart').addEventListener('click', resetGame);

const jumpBtn = document.getElementById('jumpBtn');
const duckBtn = document.getElementById('duckBtn');

jumpBtn.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (!running) { resetGame(); return; }
  jump();
});
duckBtn.addEventListener('pointerdown', e => { e.preventDefault(); setDuck(true); });
duckBtn.addEventListener('pointerup',   e => { e.preventDefault(); setDuck(false); });
duckBtn.addEventListener('pointerleave', () => setDuck(false));

// ==================== Recycle environment ====================
const _d = new THREE.Object3D();

function recycleGrass() {
  const dz = dino.position.z;
  for (let i = 0; i < grassPos.length; i++) {
    const g = grassPos[i];
    while (g.z > dz + 25) g.z -= GRASS_SPAN;
    while (g.z < dz - GRASS_SPAN - 25) g.z += GRASS_SPAN;
    _d.position.set(g.x, 0.25, g.z);
    _d.rotation.set(0, g.ry, g.rz);
    _d.scale.setScalar(Math.abs(g.x) < 3 ? 0 : g.s);
    _d.updateMatrix();
    grass.setMatrixAt(i, _d.matrix);
  }
  grass.instanceMatrix.needsUpdate = true;
}

function recycleList(list, margin) {
  const dz = dino.position.z;
  for (let i = 0; i < list.length; i++) {
    const obj = list[i];
    const span = obj.userData.span;
    while (obj.position.z > dz + margin) obj.position.z -= span;
    while (obj.position.z < dz - span - margin) obj.position.z += span;
  }
}

// ==================== Loop ====================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (running) {
    const step = speed * dt;
    distance += step;
    dino.position.z = -distance;
    speed = 18 + Math.min(distance * 0.015, 20);
    scoreEl.textContent = Math.floor(distance);
    levelEl.textContent = levelName(getDifficulty());
    runCycle += dt * speed * 0.35;

    vy -= 34 * dt;
    dinoPhysicsY += vy * dt;
    if (dinoPhysicsY <= 0) { dinoPhysicsY = 0; vy = 0; onGround = true; }
    else { onGround = false; }

    if (onGround && !wasOnGround) {
      for (let i = 0; i < 6; i++) {
        spawnDust(
          dino.position.x + (Math.random() - 0.5) * 1.4,
          0.1,
          dino.position.z + (Math.random() - 0.5) * 0.9
        );
      }
    }
    wasOnGround = onGround;

    const targetScaleY = (ducking && onGround) ? 0.55 : 1;
    dino.scale.y += (targetScaleY - dino.scale.y) * Math.min(1, dt * 14);
    dino.rotation.x += ((onGround ? 0 : -0.15) - dino.rotation.x) * Math.min(1, dt * 8);

    if (onGround && !ducking) {
      legs.forEach((leg, i) => {
        leg.rotation.x = Math.sin(runCycle + (i === 0 ? 0 : Math.PI)) * 0.7;
      });
      arms.forEach((arm, i) => {
        arm.rotation.x = 0.5 + Math.sin(runCycle + i * Math.PI) * 0.15;
      });
      tailRefs.forEach((t, i) => {
        t.mesh.position.z = t.baseZ + Math.sin(runCycle * 0.5 + i * 0.4) * 0.06;
      });
      dino.rotation.z = Math.sin(runCycle * 0.5) * 0.025;
      if (Math.random() < dt * 10) {
        spawnDust(
          dino.position.x + (Math.random() - 0.5) * 0.7,
          0.05,
          dino.position.z + 0.2 + Math.random() * 0.4
        );
      }
    } else if (!onGround) {
      legs.forEach(leg => {
        leg.rotation.x += (0.4 - leg.rotation.x) * Math.min(1, dt * 10);
      });
      dino.rotation.z *= 0.9;
    }

    const bob = (onGround && !ducking) ? Math.abs(Math.sin(runCycle)) * 0.05 : 0;
    dino.position.y = dinoPhysicsY + bob;

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnObstacle(45);
      spawnTimer = nextGap();
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];

      if (o.type === 'bird' && o.wings) {
        o.wings.forEach((w, j) => {
          w.wing.rotation.z = w.side * (-0.3 + Math.sin(clock.elapsedTime * 9 + j) * 0.5);
        });
      }

      if (o.mesh.position.z > dino.position.z + 12) {
        scene.remove(o.mesh);
        obstacles.splice(i, 1);
        continue;
      }

      const pY = dinoPhysicsY + (ducking ? 0.6 : 1.25);
      const pH = ducking ? 0.7 : 1.1;
      const pHX = 0.5, pHZ = 0.55;
      const oPos = o.mesh.position;
      const oY = oPos.y + o.centerY;

      if (
        Math.abs(oPos.x) < pHX + o.halfX &&
        Math.abs(oPos.z - dino.position.z) < pHZ + o.halfZ &&
        Math.abs(pY - oY) < pH + o.halfY
      ) {
        gameOver();
        break;
      }
    }

    camera.position.set(0, 4.6 + dinoPhysicsY * 0.2, dino.position.z + 9.5);
    camera.lookAt(0, 1.6 + dinoPhysicsY * 0.3, dino.position.z - 8);

    sun.target.position.z = dino.position.z - 25;
    sun.position.z = dino.position.z + 12;

    recycleGrass();
    recycleList(trees, 30);
    recycleList(clouds, 50);
    recycleList(hills, 30);
  }

  for (let i = dustParticles.length - 1; i >= 0; i--) {
    const p = dustParticles[i];
    p.life -= dt;
    if (p.life <= 0) {
      scene.remove(p.mesh);
      dustParticles.splice(i, 1);
      continue;
    }
    p.mesh.position.addScaledVector(p.vel, dt);
    p.mesh.material.opacity = (p.life / p.maxLife) * 0.6;
    p.mesh.scale.setScalar(1 + (1 - p.life / p.maxLife) * 2);
  }

  renderer.render(scene, camera);
}

resetGame();
animate();

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
