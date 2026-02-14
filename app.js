import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.js';

const canvas = document.getElementById('scene');
const logPanel = document.getElementById('log');
const selectedPartLabel = document.getElementById('selectedPart');
const launchBtn = document.getElementById('launchBtn');
const landBtn = document.getElementById('landBtn');
const buildBtn = document.getElementById('buildBtn');
const learnBtn = document.getElementById('learnBtn');
const resetBtn = document.getElementById('resetBtn');

const bodyColorInput = document.getElementById('bodyColor');
const accentColorInput = document.getElementById('accentColor');
const bodySegmentsInput = document.getElementById('bodySegments');
const boosterCountInput = document.getElementById('boosterCount');
const enginePowerInput = document.getElementById('enginePower');
const fuelInput = document.getElementById('fuel');
const domeSectionsInput = document.getElementById('domeSections');
const cityModulesInput = document.getElementById('cityModules');

const bodySegmentsValue = document.getElementById('bodySegmentsValue');
const boosterCountValue = document.getElementById('boosterCountValue');
const domeSectionsValue = document.getElementById('domeSectionsValue');
const cityModulesValue = document.getElementById('cityModulesValue');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x02050d);

const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 250);
camera.position.set(0, 5, 18);

const orbitTarget = new THREE.Vector3(0, 1.2, 0);
const cameraOrbit = { radius: 19, theta: 0.18, phi: 1.18 };
let dragging = false;
let panning = false;
let lastX = 0;
let lastY = 0;

function clampCamera() {
  cameraOrbit.radius = THREE.MathUtils.clamp(cameraOrbit.radius, 4, 80);
  cameraOrbit.phi = THREE.MathUtils.clamp(cameraOrbit.phi, 0.2, Math.PI - 0.2);
}

function updateCameraFromOrbit() {
  clampCamera();
  const sinPhi = Math.sin(cameraOrbit.phi);
  camera.position.set(
    orbitTarget.x + cameraOrbit.radius * sinPhi * Math.sin(cameraOrbit.theta),
    orbitTarget.y + cameraOrbit.radius * Math.cos(cameraOrbit.phi),
    orbitTarget.z + cameraOrbit.radius * sinPhi * Math.cos(cameraOrbit.theta),
  );
  camera.lookAt(orbitTarget);
}

scene.add(new THREE.AmbientLight(0xffffff, 0.55));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
keyLight.position.set(4, 8, 5);
scene.add(keyLight);
scene.add(new THREE.GridHelper(30, 30, 0x2f5378, 0x1a2d47));
scene.add(new THREE.AxesHelper(4));

const stars = new THREE.Points(
  new THREE.BufferGeometry().setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      Array.from({ length: 2600 }, () => THREE.MathUtils.randFloatSpread(200)),
      3,
    ),
  ),
  new THREE.PointsMaterial({ color: 0xffffff, size: 0.18 }),
);
scene.add(stars);

const mars = new THREE.Mesh(
  new THREE.SphereGeometry(4.5, 36, 36),
  new THREE.MeshStandardMaterial({ color: 0xcc5b1f, roughness: 0.95 }),
);
mars.position.set(24, -3, -8);
scene.add(mars);

const rocket = new THREE.Group();
scene.add(rocket);

const marsBuild = new THREE.Group();
scene.add(marsBuild);

const teacherBot = new THREE.Mesh(
  new THREE.CapsuleGeometry(0.34, 0.65, 6, 12),
  new THREE.MeshStandardMaterial({ color: 0xd8f6ff, emissive: 0x0f2f46 }),
);
teacherBot.visible = false;
teacherBot.position.set(mars.position.x + 2.4, mars.position.y + 4.7, mars.position.z + 1.6);
scene.add(teacherBot);

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let selectedMesh = null;

let phase = 'design';
let elapsed = 0;

function log(message) {
  const line = document.createElement('p');
  line.textContent = `• ${message}`;
  logPanel.prepend(line);
}

function clearGroup(group) {
  const oldChildren = [...group.children];
  oldChildren.forEach((child) => {
    group.remove(child);
    child.geometry?.dispose?.();
    if (Array.isArray(child.material)) {
      child.material.forEach((m) => m.dispose?.());
    } else {
      child.material?.dispose?.();
    }
  });
}

function paintSelection(mesh) {
  if (selectedMesh?.material?.emissive) {
    selectedMesh.material.emissive.setHex(selectedMesh.userData.baseEmissive ?? 0x000000);
  }
  selectedMesh = mesh;
  if (!selectedMesh) {
    selectedPartLabel.textContent = 'Selected: none';
    return;
  }

  if (selectedMesh.material?.emissive) {
    selectedMesh.userData.baseEmissive = selectedMesh.material.emissive.getHex();
    selectedMesh.material.emissive.setHex(0x1d4b71);
  }
  selectedPartLabel.textContent = `Selected: ${selectedMesh.userData.partName ?? 'part'}`;
}

function buildRocket() {
  clearGroup(rocket);

  const bodySegments = Number(bodySegmentsInput.value);
  const boosterCount = Number(boosterCountInput.value);
  const bodyColor = bodyColorInput.value;
  const accentColor = accentColorInput.value;

  const segmentHeight = 1.35;
  const bottomY = -2.3;

  for (let i = 0; i < bodySegments; i++) {
    const segment = new THREE.Mesh(
      new THREE.CylinderGeometry(0.96, 1.03, segmentHeight, 22),
      new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.2, roughness: 0.55 }),
    );
    segment.position.y = bottomY + i * (segmentHeight - 0.06);
    segment.userData.partName = `Rocket body segment ${i + 1}`;
    rocket.add(segment);
  }

  const topY = bottomY + bodySegments * (segmentHeight - 0.06) + 0.9;
  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.98, 2.2, 24),
    new THREE.MeshStandardMaterial({ color: accentColor }),
  );
  nose.position.y = topY;
  nose.userData.partName = 'Rocket nose cone';
  rocket.add(nose);

  const finGeo = new THREE.BoxGeometry(0.25, 1.05, 1.8);
  for (let i = 0; i < 3; i++) {
    const fin = new THREE.Mesh(finGeo, new THREE.MeshStandardMaterial({ color: accentColor }));
    fin.position.y = -2.7;
    fin.rotation.y = (Math.PI * 2 * i) / 3;
    fin.position.x = Math.cos(fin.rotation.y) * 1.04;
    fin.position.z = Math.sin(fin.rotation.y) * 1.04;
    fin.userData.partName = `Rocket fin ${i + 1}`;
    rocket.add(fin);
  }

  for (let i = 0; i < boosterCount; i++) {
    const angle = (Math.PI * 2 * i) / Math.max(1, boosterCount);
    const booster = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.31, 2.5, 14),
      new THREE.MeshStandardMaterial({ color: accentColor, metalness: 0.3 }),
    );
    booster.position.set(Math.cos(angle) * 1.6, -1.8, Math.sin(angle) * 1.6);
    booster.userData.partName = `Booster pod ${i + 1}`;
    rocket.add(booster);
  }
}

function buildMarsStructures() {
  clearGroup(marsBuild);

  const domeSections = Number(domeSectionsInput.value);
  const cityModules = Number(cityModulesInput.value);

  const domeBase = mars.position.clone().add(new THREE.Vector3(0.1, 3.7, 0.2));
  const domeRadius = 2.6;

  for (let i = 0; i < domeSections; i++) {
    const a1 = (Math.PI * 2 * i) / domeSections;
    const a2 = (Math.PI * 2 * (i + 1)) / domeSections;
    const mid = (a1 + a2) / 2;
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.45, 0.12),
      new THREE.MeshPhysicalMaterial({
        color: 0x7be3ff,
        transmission: 0.55,
        transparent: true,
        opacity: 0.72,
        roughness: 0.12,
      }),
    );
    panel.position.set(
      domeBase.x + Math.cos(mid) * domeRadius * 0.78,
      domeBase.y + 0.55,
      domeBase.z + Math.sin(mid) * domeRadius * 0.78,
    );
    panel.lookAt(domeBase.x, domeBase.y + 0.8, domeBase.z);
    panel.rotateY(Math.PI / 2);
    panel.rotateX(-0.18);
    panel.userData.partName = `Dome panel ${i + 1}`;
    marsBuild.add(panel);
  }

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(1.65, 20, 20),
    new THREE.MeshPhysicalMaterial({ color: 0x95ecff, transmission: 0.64, transparent: true, opacity: 0.55 }),
  );
  cap.position.copy(domeBase).add(new THREE.Vector3(0, 1.15, 0));
  cap.userData.partName = 'Dome cap';
  marsBuild.add(cap);

  for (let i = 0; i < cityModules; i++) {
    const module = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, THREE.MathUtils.randFloat(0.7, 2.2), 0.42),
      new THREE.MeshStandardMaterial({ color: 0xcde7ff }),
    );
    const angle = (Math.PI * 2 * i) / cityModules;
    const radius = THREE.MathUtils.randFloat(1.7, 3.8);
    module.position.set(
      mars.position.x + Math.cos(angle) * radius,
      mars.position.y + 4.6,
      mars.position.z + Math.sin(angle) * radius,
    );
    module.userData.partName = `City module ${i + 1}`;
    marsBuild.add(module);
  }

  marsBuild.visible = false;
}

function updateValueLabels() {
  bodySegmentsValue.textContent = bodySegmentsInput.value;
  boosterCountValue.textContent = boosterCountInput.value;
  domeSectionsValue.textContent = domeSectionsInput.value;
  cityModulesValue.textContent = cityModulesInput.value;
}

function resetMission() {
  phase = 'design';
  elapsed = 0;
  rocket.position.set(0, 0, 0);
  rocket.rotation.set(0, 0, 0);
  marsBuild.visible = false;
  teacherBot.visible = false;
  launchBtn.disabled = false;
  landBtn.disabled = true;
  buildBtn.disabled = true;
  learnBtn.disabled = true;
  paintSelection(null);
  logPanel.innerHTML = '';
  log('Tinker view ready. Orbit camera and click parts like a simple CAD workspace.');
}

function applyBuilderChanges() {
  updateValueLabels();
  buildRocket();
  buildMarsStructures();
  paintSelection(null);
}

launchBtn.addEventListener('click', () => {
  phase = 'launch';
  launchBtn.disabled = true;
  landBtn.disabled = false;
  log(`Liftoff! ${bodySegmentsInput.value} rocket segments and ${boosterCountInput.value} boosters online.`);
});

landBtn.addEventListener('click', () => {
  phase = 'land';
  landBtn.disabled = true;
  buildBtn.disabled = false;
  log('Touchdown confirmed on Mars. Optimus robots are unloading builders.');
});

buildBtn.addEventListener('click', () => {
  marsBuild.visible = true;
  buildBtn.disabled = true;
  learnBtn.disabled = false;
  log(
    `Robots started construction: ${domeSectionsInput.value} dome sections and ${cityModulesInput.value} city modules.`
  );
});

learnBtn.addEventListener('click', () => {
  teacherBot.visible = true;
  learnBtn.disabled = true;
  log("Learning Place online: a robot mentor explains Elon's plan.");
  log('1) Reusable rockets lower cost. 2) Build power/water/habitats. 3) Expand to a self-sustaining city.');
});

[
  bodyColorInput,
  accentColorInput,
  bodySegmentsInput,
  boosterCountInput,
  domeSectionsInput,
  cityModulesInput,
].forEach((input) => input.addEventListener('input', applyBuilderChanges));

resetBtn.addEventListener('click', () => {
  applyBuilderChanges();
  resetMission();
});


canvas.addEventListener('pointerdown', (event) => {
  dragging = true;
  panning = event.shiftKey;
  lastX = event.clientX;
  lastY = event.clientY;
  canvas.setPointerCapture(event.pointerId);

  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects([...rocket.children, ...marsBuild.children], false);
  paintSelection(hits[0]?.object ?? null);
});

canvas.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  const dx = event.clientX - lastX;
  const dy = event.clientY - lastY;
  lastX = event.clientX;
  lastY = event.clientY;

  if (panning) {
    const panScale = cameraOrbit.radius * 0.0015;
    orbitTarget.x -= dx * panScale;
    orbitTarget.y += dy * panScale;
  } else {
    cameraOrbit.theta -= dx * 0.005;
    cameraOrbit.phi += dy * 0.005;
  }
  updateCameraFromOrbit();
});

canvas.addEventListener('pointerup', (event) => {
  dragging = false;
  panning = false;
  canvas.releasePointerCapture(event.pointerId);
});

canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  cameraOrbit.radius += event.deltaY * 0.012;
  updateCameraFromOrbit();
}, { passive: false });

function resize() {
  const wrap = canvas.parentElement.getBoundingClientRect();
  const width = Math.max(320, Math.floor(wrap.width));
  const height = Math.max(260, Math.floor(wrap.height));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

applyBuilderChanges();
updateCameraFromOrbit();
resize();
resetMission();

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  elapsed += dt;

  stars.rotation.y += dt * 0.015;
  mars.rotation.y += dt * 0.17;

  if (phase === 'design') {
    rocket.rotation.y += dt * 0.2;
  } else if (phase === 'launch') {
    rocket.position.y = Math.min(13, rocket.position.y + dt * (0.8 + Number(enginePowerInput.value) * 0.2));
    rocket.position.x += dt * 0.2;
    rocket.rotation.z = Math.sin(elapsed * 3) * 0.03;
  } else if (phase === 'land') {
    const target = mars.position.clone().add(new THREE.Vector3(-1.2, 4.5, 2.2));
    rocket.position.lerp(target, 0.012 + Number(fuelInput.value) / 13000);
    rocket.rotation.x = THREE.MathUtils.lerp(rocket.rotation.x, -0.4, 0.025);
    rocket.rotation.z = THREE.MathUtils.lerp(rocket.rotation.z, 0.2, 0.025);
  }

  if (teacherBot.visible) {
    teacherBot.position.y = mars.position.y + 4.7 + Math.sin(elapsed * 2.5) * 0.12;
    teacherBot.rotation.y += dt * 0.8;
  }

  renderer.render(scene, camera);
}
animate();
