# ANIMEVERSE

ANIMEVERSE is a browser-based, interactive 3D experience made with Three.js, GSAP, and Vite. Its four procedural environments — Sakura Town, Neon Tokyo, Sky Kingdom, and Academy After Dark — are built from geometry and materials at runtime, with original vector illustrations for the gallery. No paid assets, external APIs, or model downloads are required.

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- A modern browser with WebGL support (the content sections remain available without WebGL)

## Development

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Move the pointer or drag on a touch screen to look around. Click the glowing orb in a scene to read its story; use the bottom world selector or arrows to switch environments.

## Build and preview

```sh
npm run build
npm run preview
```

The production files are written to `dist/`.

## GitHub Pages

Vite is configured with a relative `base: './'`, so built assets work both at a domain root and under a project repository path. Publish the contents of `dist/` using GitHub Pages (for example, with the `actions/deploy-pages` workflow or the repository's Pages configuration). Run `npm run build` before deployment.

## Experience controls

- **Look around:** move the pointer, or drag on touch devices.
- **Change worlds:** choose a scene card, use the arrows, or explore a world card below the hero.
- **Discover a detail:** click the glowing ring in the 3D scene.
- **Ambient sound:** use the speaker control or enter the world; audio begins only after a user gesture. Use the slider to adjust volume.
- **Gallery:** choose a category and open any image for the fullscreen viewer; use arrow keys to browse.
- **Fullscreen:** use the expand control in the top-right.

The renderer caps device pixel ratio and reduces antialiasing and particle counts on mobile. Scene geometry and materials are disposed when worlds change, and the renderer is cleaned up when leaving the page.
