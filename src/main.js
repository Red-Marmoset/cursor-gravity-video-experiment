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

// Generate deterministic point sprites in a unit cube
function createPointCloud() {
  const rng = createSeededRng(0x1234abcd); // fixed seed => same distribution every visit
  const pointCount = 5000;

  const positions = new Float32Array(pointCount * 3);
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

createPointCloud();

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
  controls.update();
  renderer.render(scene, camera);
}

animate();


