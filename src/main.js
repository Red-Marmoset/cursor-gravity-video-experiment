import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// Wait for DOM to be ready
const app = document.getElementById("app");
if (!app) {
  console.error("App element not found!");
}

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x000000, 0); // Transparent background
if (renderer.outputEncoding !== undefined) {
  renderer.outputEncoding = THREE.sRGBEncoding;
}
app.appendChild(renderer.domElement);
console.log("Renderer created, canvas:", renderer.domElement);
console.log("WebGL context:", renderer.getContext());

// Scene
const scene = new THREE.Scene();

// Camera
const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  50
);
camera.position.set(2.2, 1.8, 2.5);
camera.lookAt(0, 0, 0);

// Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.target.set(0, 0, 0);
controls.minDistance = 1.3;
controls.maxDistance = 5.0;
controls.maxPolarAngle = Math.PI * 0.9;

// Lighting (subtle, mainly for cube helper)
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x202030, 0.6);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.6);
dirLight.position.set(3, 4, 2);
scene.add(dirLight);

// Unit cube wireframe helper (edge length 1, centered at origin)
const cubeSize = 1.0;
const half = cubeSize / 2;

// Manually create the 12 edges of the cube
const cubeVertices = new Float32Array([
  // Bottom face
  -half, -half, -half,  half, -half, -half,
   half, -half, -half,  half, -half,  half,
   half, -half,  half, -half, -half,  half,
  -half, -half,  half, -half, -half, -half,
  // Top face
  -half,  half, -half,  half,  half, -half,
   half,  half, -half,  half,  half,  half,
   half,  half,  half, -half,  half,  half,
  -half,  half,  half, -half,  half, -half,
  // Vertical edges
  -half, -half, -half, -half,  half, -half,
   half, -half, -half,  half,  half, -half,
   half, -half,  half,  half,  half,  half,
  -half, -half,  half, -half,  half,  half,
]);

const cubeLineGeometry = new THREE.BufferGeometry();
cubeLineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(cubeVertices, 3));

const cubeLines = new THREE.LineSegments(
  cubeLineGeometry,
  new THREE.LineBasicMaterial({
    color: 0x00ffff, // Bright cyan
  })
);
scene.add(cubeLines);
console.log("Wireframe cube added to scene");

// Deterministic pseudo-random generator (Mulberry32)
function createSeededRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Physics simulation parameters
const G = 0.01; // Gravitational constant (scaled for simulation)
const dt = 0.01; // Time step
const softening = 0.01; // Softening parameter to avoid division by zero
const mass = 1.0; // Unit mass for all points

// Physics state
let pointCount = 250; // Reduced from 5000 to 5% for better performance
let positions = new Float32Array(pointCount * 3);
let velocities = new Float32Array(pointCount * 3);
let accelerations = new Float32Array(pointCount * 3);

// Generate deterministic point sprites in a unit cube
function createPointCloud() {
  const rng = createSeededRng(0x1234abcd); // fixed seed => same distribution every visit

  const colors = new Float32Array(pointCount * 3);
  const color = new THREE.Color();

  for (let i = 0; i < pointCount; i++) {
    // Uniform distribution within unit cube centered at origin
    const x = (rng() - 0.5) * cubeSize;
    const y = (rng() - 0.5) * cubeSize;
    const z = (rng() - 0.5) * cubeSize;

    const i3 = i * 3;
    positions[i3 + 0] = x;
    positions[i3 + 1] = y;
    positions[i3 + 2] = z;

    // Initialize velocities to zero (or small random values for initial motion)
    velocities[i3 + 0] = 0;
    velocities[i3 + 1] = 0;
    velocities[i3 + 2] = 0;

    // Initialize accelerations to zero
    accelerations[i3 + 0] = 0;
    accelerations[i3 + 1] = 0;
    accelerations[i3 + 2] = 0;

    // Soft color gradient based on height (y) - brighter colors
    const t = (y + cubeSize / 2) / cubeSize; // normalize 0..1
    color.setHSL(0.62 + 0.08 * (t - 0.5), 0.8, 0.6 + 0.2 * (t - 0.5));
    colors[i3 + 0] = color.r;
    colors[i3 + 1] = color.g;
    colors[i3 + 2] = color.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));

  // Make sure geometry is valid
  geometry.computeBoundingSphere();
  console.log("Geometry bounding sphere:", geometry.boundingSphere);

  const material = new THREE.PointsMaterial({
    size: 0.015,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: false,
    opacity: 1.0,
  });

  const points = new THREE.Points(geometry, material);
  scene.add(points);
  
  console.log(`Created ${pointCount} points in unit cube`);
  console.log("Points object:", points);
  console.log("Scene children count:", scene.children.length);
  return points;
}

const pointsObject = createPointCloud();
const positionAttribute = pointsObject.geometry.getAttribute("position");

// Physics update function - calculates gravitational forces and updates positions
function updatePhysics() {
  // Reset accelerations
  for (let i = 0; i < pointCount * 3; i++) {
    accelerations[i] = 0;
  }

  // Calculate gravitational forces between all pairs
  for (let i = 0; i < pointCount; i++) {
    const i3 = i * 3;
    const xi = positions[i3 + 0];
    const yi = positions[i3 + 1];
    const zi = positions[i3 + 2];

    for (let j = i + 1; j < pointCount; j++) {
      const j3 = j * 3;
      const xj = positions[j3 + 0];
      const yj = positions[j3 + 1];
      const zj = positions[j3 + 2];

      // Vector from i to j
      const dx = xj - xi;
      const dy = yj - yi;
      const dz = zj - zi;

      // Distance squared (with softening)
      const rSquared = dx * dx + dy * dy + dz * dz + softening * softening;
      const r = Math.sqrt(rSquared);
      const rCubed = rSquared * r;

      // Force magnitude: F = G * m1 * m2 / r^2
      // Since m1 = m2 = 1, F = G / r^2
      const force = G / rCubed;

      // Force components
      const fx = force * dx;
      const fy = force * dy;
      const fz = force * dz;

      // Update accelerations (F = ma, so a = F/m, and m = 1, so a = F)
      accelerations[i3 + 0] += fx;
      accelerations[i3 + 1] += fy;
      accelerations[i3 + 2] += fz;

      accelerations[j3 + 0] -= fx; // Opposite force on j
      accelerations[j3 + 1] -= fy;
      accelerations[j3 + 2] -= fz;
    }
  }

  // Update velocities and positions using Verlet integration (or Euler)
  for (let i = 0; i < pointCount; i++) {
    const i3 = i * 3;

    // Update velocity: v = v + a * dt
    velocities[i3 + 0] += accelerations[i3 + 0] * dt;
    velocities[i3 + 1] += accelerations[i3 + 1] * dt;
    velocities[i3 + 2] += accelerations[i3 + 2] * dt;

    // Update position: p = p + v * dt
    positions[i3 + 0] += velocities[i3 + 0] * dt;
    positions[i3 + 1] += velocities[i3 + 1] * dt;
    positions[i3 + 2] += velocities[i3 + 2] * dt;
  }

  // Update Three.js geometry
  positionAttribute.array.set(positions);
  positionAttribute.needsUpdate = true;
}

// Resize handling
function onWindowResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}

window.addEventListener("resize", onWindowResize);

// Render loop
function animate() {
  requestAnimationFrame(animate);
  
  // Update physics simulation
  updatePhysics();
  
  controls.update();
  renderer.render(scene, camera);
}

animate();


