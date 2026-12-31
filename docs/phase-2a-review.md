# Phase 2A — approved assets and cinematic material refinement

Review URL: http://127.0.0.1:5174/lab

This is the Phase 2A material laboratory, not the production hero, loading sequence or author chapter. Phase 3 has not begun. No deployment has been performed.

## Asset integration

The approved root files are `My Gayography.png` and `Playful Chainmail Portrait with Chrome Hoops.png`, each 1024 × 1536. Both original files remain untouched, with archival copies under src/assets. Full-resolution lossless WebP derivatives preserve every decoded RGBA pixel. Cover: 2,421,530 → 1,638,452 bytes. Portrait: 2,747,899 → 1,699,104 bytes. Combined reduction: approximately 35.4%. Source hashes and equality results are recorded in assets-phase-2a.json; scripts/optimize_assets.py reproduces the conversion with Pillow.

The loaded cover sets the book's 2:3 front proportions. Runtime JSON controls asset URLs and provisional scene-unit height/depth (not claimed publishing measurements); optional back/spine artwork may replace generated material. The source cover ICC profile was inspected and identifies standard sRGB; the WebP derivative and texture use sRGB without a gamut conversion. All cover pixels use the full unmodified UV range, an sRGB texture and a non-tone-mapped unlit material. This protects the photographed face, type and original colours from exposure and spectral light. Archival sources are not included in the browser bundle. No cover or face regeneration, crop, stretch or retouching occurs.

The portrait uses the complete unfiltered photograph in an HTML image with object-fit contain, retaining natural skin tones, chainmail, glitter and photographed hoops. Additional procedural rings sit behind it; none are composited over the face. A static artwork gallery remains available independently of WebGL.

## Shared visual system

The procedural hardcover includes small bevels, cover/page separation, horizontal page-edge detail, subtle binding grain, a curved provisional black spine, silver title/author type and an interlocking-ring motif. The back remains plain black without invented publishing copy. Proportions, thickness and materials remain provisional pending physical publishing specifications.

Chrome shares a restrained physically lit material (metalness 1, roughness .19) and rectangular studio highlights. Six muted environmental accents introduce red, orange, yellow, green, blue and violet selectively to reflective surfaces. The cover and portrait do not receive coloured overlays. Rings were repositioned behind the book after review to keep the full author name and cover clear.

Ambient movement consists of slow ring drift, a small book float and fine dust rotation. Camera and book transforms use elapsed-time damping, with immediate states under reduced motion. Pointer/touch orbit remains bounded, and reset restores camera, light and proximity. One canvas survives composition changes; rendering stops in hidden tabs and uses demand rendering while paused. Failed asset requests have explicit error and retry controls. Context loss provides the approved static artwork and a renderer restart.

The product surface uses a low-cost planar reflected copy of the book, attenuated separately from the original artwork, with a one-capture contact shadow. It avoids a second full-scene mirror render. An earlier render-target mirror was too costly in software Chromium and was replaced during refinement. Reflected geometry is a visual approximation for this isolated showroom object, not a ray-traced scene. Bloom and depth-of-field are deliberately omitted to keep approved typography sharp and avoid additional fullscreen passes.

## Composition review

| Study | Desktop | Mobile |
| --- | --- | --- |
| A — The Hero | [Preview](previews/phase-2a/desktop-hero.png) | [Preview](previews/phase-2a/mobile-hero.png) |
| B — Luxury Product Exhibition | [Preview](previews/phase-2a/desktop-exhibition.png) | [Preview](previews/phase-2a/mobile-exhibition.png) |
| C — The Geography of Becoming | [Preview](previews/phase-2a/desktop-geography.png) | [Preview](previews/phase-2a/mobile-geography.png) |
| D — Behind the Words | [Preview](previews/phase-2a/desktop-portrait.png) | [Preview](previews/phase-2a/mobile-portrait.png) |
| E — Book Inspection | [Preview](previews/phase-2a/desktop-inspection.png) | [Preview](previews/phase-2a/mobile-inspection.png) |

Close-ups: [cover](previews/phase-2a/desktop-cover-closeup.png), [spine](previews/phase-2a/desktop-spine-closeup.png), [page edges](previews/phase-2a/desktop-pages-closeup.png). Corresponding mobile close-ups are also generated. These are browser screenshots of the actual implementation.

## Performance observations

Frame telemetry samples actual rendered frames over approximately two seconds and reports FPS, cumulative renderer draw calls, triangles, texture count and DPR. Paused/on-demand samples are not animation benchmarks. Captured browser samples use Chromium with SwiftShader software rendering and must not be read as mobile-device or GPU results. See the desktop/mobile software-rendering JSON files alongside the captures. Samples include composition setup and are observational, not steady-state benchmark claims. The development server and screenshot work may affect results.

Adaptive DPR begins at 1 mobile / 1.5 desktop and declines to .8 under poor frame timing. Particle count is 100 mobile / 260 desktop. Generated environment is 128px; contact shadow is 128px and captured once. No postprocessing pass is used. Initial JS is approximately 78.64 KB gzip; the deferred Three.js chunk is approximately 273.62 KB gzip. Vite reports a >500 KB uncompressed deferred chunk warning. Texture downloads total 3.34 MB; decoded GPU images are larger. Actual hardware FPS, GPU timings and memory bytes remain unmeasured.

## Validation and limitations

Final executed validation results are appended after the review capture run. Checks include strict TypeScript, ESLint, Vitest, Playwright and production build. Regression coverage includes approved cover/portrait loading, complete texture coordinates, aspect ratio, composition switching, all inspection views, history/navigation, reduced motion, responsive overflow, asset request failures, WebGL absence and context-loss restart.

Cross-browser testing, physical touchscreen validation, real driver-loss recovery, full WCAG audit and hardware profiling remain outstanding. The static context-loss event test validates the UI path, not operating-system GPU recovery. Physical dimensions and final back/spine artwork remain provisional. Cover detail mode raises DPR explicitly for accurate close-up review; Adaptive remains the default. Generated studio reflections and the canvas are memoized so telemetry updates do not rebuild the environment. Reflection and contact shadow are controlled approximations. Materials require human creative review against the supplied reference.

## Approval checkpoint

Review cover readability and fidelity, spine curvature and silver type, page-block detailing, chrome roughness, spectral restraint, portrait framing and all five desktop/mobile compositions. Recommend moving to Phase 3 only after these are approved. This implementation stops at Phase 2A.

## Final measured browser observations

These are short, non-isolated SwiftShader samples during review capture, not hardware or sustained-frame-rate benchmarks. All sampled DPR values were .8 in Adaptive mode. Detail-mode close-ups use a separate, higher DPR.

| Composition | Desktop software FPS | Mobile viewport software FPS |
| --- | ---: | ---: |
| hero | 3.6 | 7.8 |
| exhibition | 2.5 | 6.8 |
| geography | 4.3 | 9 |
| portrait | 12.7 | 47.8 |
| inspection | 3.1 | 8.7 |

The rendering target is not met in this software environment. Physical-device GPU performance and cross-browser behavior require a separate profiling pass before production readiness.

## Final executed validation

| Check | Actual result |
| --- | --- |
| TypeScript strict validation | Passed |
| ESLint | Passed |
| Vitest unit/component tests | 9 passed across 3 files |
| Playwright Chromium desktop/mobile | 20 passed, 6.6 minutes |
| Production build | Passed; Vite build 2.24 seconds, excluding TypeScript |
| Source preservation | Both originals match archival copies and recorded SHA-256 hashes |
| Lossless derivatives | Both decoded RGBA images match source pixels |
| Review captures | 10 composition images, 6 close-ups and 2 software-rendering JSON reports |

The final build retains Vite's deferred-chunk size warning (1,014.87 KB raw / 273.62 KB gzip Three.js chunk). Initial JS: 78.64 KB gzip; CSS: 20.60 KB gzip. The production lab route remains disabled. No deployment performed. Final source formatting after the browser run changed whitespace only; TypeScript, lint, unit/component tests and production build were then rerun successfully.

All five desktop/mobile compositions were visually inspected through their principal captures or close-up equivalents. Full-cover and spine close-ups were checked for upright artwork, complete typography, photographic fidelity and frame fit. Automated mobile gestures use Chromium's touch emulation; this does not replace physical touchscreen testing.

**Stopped at the Phase 2A creative approval checkpoint.**
