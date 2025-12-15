# Deterministic 3D Point Sprites in a Unit Cube

This is a tiny Three.js experiment that renders a cloud of point sprites pseudo-randomly distributed inside a unit cube, with a fixed random seed so the layout is **identical every time the page is visited**.

The camera is controlled with orbit-style mouse interactions so you can freely rotate around the origin, pan, and zoom.

## Running the project

You can either open `index.html` directly in a modern browser, or run a small static server for a cleaner setup.

### Option 1: Open directly

Just open `index.html` in a recent Chromium-based browser or Firefox. Since Three.js is loaded from a CDN and the script uses ES modules, some older browsers may require a local server instead of the `file://` protocol.

### Option 2: Run a local server

From the project root:

```bash
npm install
npm run serve
```

Then open the printed URL (usually `http://localhost:3000` or `http://localhost:5000`) in your browser.

## Controls

- **Left mouse button**: Rotate around the origin
- **Right mouse button**: Pan
- **Mouse wheel / trackpad scroll**: Zoom in and out

## Implementation notes

- Uses **Three.js** via CDN in `src/main.js`.
- Point sprites are implemented with `THREE.Points` and `THREE.PointsMaterial` for efficiency.
- A simple **Mulberry32** seeded PRNG guarantees that the point positions are deterministic across page loads.
- The unit cube has edge length 1 and is centered at the origin, with a subtle wireframe helper to visualize the bounds.


