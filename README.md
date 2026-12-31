# My Gayography

An expressive, cinematic digital presentation for **My Gayography — Love Letters to My Queers** by Thami Dish.

## Technology

- React and TypeScript
- Vite
- Three.js and React Three Fiber
- GSAP and Lenis
- Vitest and Playwright

## Development

```powershell
npm ci
npm run dev -- --port 5174
```

The main client presentation is available at `http://127.0.0.1:5174/`.

## Production build

```powershell
npm run build
npm run preview -- --port 4174
```

## Validation

```powershell
npm run typecheck
npm run lint
npm test
npm run test:e2e -- --workers=1
npm run build
```

The approved cover and portrait assets remain isolated from spectral effects. Silver chrome rings are rendered with neutral metallic materials, while Pride-inspired colour is limited to approved particle, trail and environmental accents.

## Release

This repository is prepared for the `v0.1.0-client-preview` client presentation release.
