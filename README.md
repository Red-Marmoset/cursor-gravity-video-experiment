# 3D N-Body Gravity Simulation

An interactive 3D visualization of an N-body gravitational simulation using Three.js. This project renders a cloud of point particles that attract each other through Newtonian gravity, creating dynamic, evolving patterns in real-time.

## Overview

This project started as a simple visualization of deterministically distributed points in a unit cube and evolved into a full N-body physics simulation. Each particle has unit mass and experiences gravitational attraction from all other particles, following Newton's law of universal gravitation.

## Features

- **Deterministic Initial Conditions**: Points are pseudo-randomly distributed using a seeded PRNG (Mulberry32), ensuring the same initial configuration on every page load
- **Real-time Physics**: Full N-body gravitational simulation with pairwise force calculations
- **Interactive Camera**: Orbit controls for rotating, panning, and zooming around the simulation
- **Visual Feedback**: Color-coded points with a gradient based on height, plus a wireframe cube showing the initial bounds
- **Performance Optimized**: Reduced particle count to 250 for smooth 60fps performance

## Running the Project

### Option 1: Open Directly

Simply open `index.html` in a modern browser (Chrome, Firefox, Edge). The project uses ES modules and loads Three.js from a CDN.

### Option 2: Local Server

For a cleaner setup, run a local server:

```bash
npm install
npm run serve
```

Then open the URL shown in your terminal (typically `http://localhost:3000`).

## Controls

- **Left Mouse Button**: Rotate camera around the origin
- **Right Mouse Button**: Pan the camera
- **Mouse Wheel**: Zoom in and out

## Implementation Details

### Physics Simulation

The simulation implements a classic N-body problem using Newton's law of universal gravitation:

```
F = G × m₁ × m₂ / r²
```

Where:
- `G = 0.01`: Gravitational constant (scaled for simulation)
- `m₁ = m₂ = 1.0`: Unit mass for all particles
- `r`: Distance between particles

**Integration Method**: Euler integration with a time step of `dt = 0.01`
- Velocity update: `v = v + a × dt`
- Position update: `p = p + v × dt`

**Softening Parameter**: A small softening value (`0.01`) is added to the distance calculation to prevent numerical instability when particles get very close.

### Technical Stack

- **Three.js**: 3D rendering and scene management
- **ES Modules**: Modern JavaScript module system
- **WebGL**: Hardware-accelerated rendering
- **Import Maps**: For resolving Three.js module dependencies

## Development Journey

### Initial Implementation

The project began as a static visualization of 5000 points distributed in a unit cube. The initial challenge was ensuring deterministic point positions using a seeded random number generator.

### Problems Encountered and Solutions

#### 1. **Points Not Rendering**
**Problem**: Initially, no points were visible on screen despite the code appearing correct.

**Root Cause**: The code was using `THREE.BufferAttribute` instead of `THREE.Float32BufferAttribute` for the position and color attributes. This prevented the geometry from being properly initialized.

**Solution**: Changed to `Float32BufferAttribute` which properly handles typed arrays.

#### 2. **Module Resolution Error**
**Problem**: Console error: "Failed to resolve module specifier 'three'". The OrbitControls module was trying to import from "three" as a bare module specifier.

**Root Cause**: OrbitControls internally imports from "three", but without an import map, the browser couldn't resolve this dependency.

**Solution**: Added an import map in the HTML `<head>` to map "three" to the CDN URL:
```html
<script type="importmap">
  {
    "imports": {
      "three": "https://unpkg.com/three@0.161.0/build/three.module.js",
      "three/addons/": "https://unpkg.com/three@0.161.0/examples/jsm/"
    }
  }
</script>
```

#### 3. **Wireframe Cube Not Visible**
**Problem**: The wireframe cube helper wasn't rendering despite being added to the scene.

**Root Cause**: The initial implementation used `EdgesGeometry` which may have had issues, and the color was too dark against the background.

**Solution**: Manually created the 12 edges of the cube using a `BufferGeometry` and set a bright cyan color (`0x00ffff`) for better visibility.

#### 4. **Performance Issues with Physics**
**Problem**: With 5000 particles, the frame rate dropped to unplayable levels (~1-2 FPS).

**Root Cause**: N-body simulations have O(n²) complexity. With 5000 particles, that's approximately 12.5 million force calculations per frame (5000 × 4999 / 2).

**Solution**: Reduced particle count to 250 (5% of original), reducing calculations to ~31,000 per frame - a 400× improvement. This maintains smooth 60fps while still providing an interesting simulation.

### Physics Implementation Challenges

Implementing the N-body simulation required:
1. **State Management**: Maintaining separate arrays for positions, velocities, and accelerations
2. **Force Calculation**: Efficiently computing pairwise gravitational forces
3. **Numerical Stability**: Adding softening to prevent division by zero and numerical explosions
4. **Geometry Updates**: Efficiently updating Three.js geometry attributes each frame

The current implementation uses a straightforward O(n²) approach. For larger particle counts, optimizations like Barnes-Hut tree or spatial partitioning could be implemented, but 250 particles provides a good balance between visual interest and performance.

## Project Structure

```
cursor-gravity-experiment/
├── index.html          # Main HTML file with import maps and UI
├── src/
│   └── main.js        # Three.js scene, physics simulation, and rendering
├── package.json       # NPM dependencies and scripts
├── README.md          # This file
└── LICENSE.md         # MIT License
```

## Future Enhancements

Potential improvements for future versions:
- Adaptive time stepping based on particle velocities
- Barnes-Hut tree for O(n log n) force calculations
- Collision detection and merging
- Energy conservation monitoring
- Different mass distributions
- Interactive controls for simulation parameters (G, dt, particle count)
- Performance metrics display

## License

MIT License - see [LICENSE.md](LICENSE.md) for details.
