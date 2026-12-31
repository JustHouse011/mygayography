# Phase 3D creative review

Main website: http://127.0.0.1:5174/

Phase 3D extends the approved seven-scene website. No public deployment is authorised or performed.

## Preservation and recovery

The verified pre-change checkpoint is `phase-3d-before-amplification-20261230-102620.zip`: 161 files, 73,402,200 bytes, SHA-256 `2fa6189afa311120b26e2f00da8efae2c73d8cd18f318c38e4a2c40e07801672`. See [checkpoint record](recovery-phase-3d-before-amplification.json).

The original hardcover implementation, approved front-cover WebP, clean portrait and transparent portrait are checked byte-for-byte against this archive by the preservation browser test. Their expected hashes are in [the preservation record](phase-3d-preservation.json). Cover materials, photography, printed lettering, physical dimensions, page geometry and hinge implementation remain the approved source. The primary book is verified from its actual opaque, non-wireframe cover material and image map.

## Interactive hero

The book lifts towards the camera, shifts aside and tilts gently within the existing composition. Pointer movement supplies a damped secondary tilt. The stable interaction region is based on the resting book projection, so moving the book does not cause hover flicker. Chrome-ring parent movement, a moving rim/key light, the heading light sweep and silver glyph sparkles share the same hover state.

The explicit **Reveal title behind book** control provides touch and keyboard access. Restore or Escape returns the original layered composition. Reduced motion uses a simplified reveal without trails or aggressive tilt. The static WebGL fallback supports the manual control with a restrained CSS translation. Essential heading content always remains semantic HTML.

## Structural motion echoes

The secondary wireframes are derived from the existing meshes: rounded outlines from the actual hardcover/page-block vertices and curved edges from the actual cylindrical spine. Front-cover hinge matrices are captured after the book's transforms update. No complete textured model is cloned or replaced.

A fixed pool of 18 snapshots stores world-space structural vertices, position, quaternion, scale, opening and strength. Actual linear/angular movement and smoothed scroll velocity control capture and intensity. Rotation, opening and reverse motion therefore produce real historical orientations. Two fine streaks join matching historical edge positions; a bounded silver glitter wake disperses as the edges fade.

Visible echo limits are five on the richer desktop tier, three standard desktop, two mobile, and one/two at adaptive DPR. History storage and geometry capacities remain fixed. Idle effects stop drawing; old records expire. Decay is 0.85 seconds at normal frame rates, with a bounded extension up to 2.5 seconds when individual software-rendered frames are slow. Reduced motion avoids mounting trail resources.

Primary-cover projection masks and depth testing prevent secondary trails and glyph particles from drawing over the current photographed cover. Geometry, shader materials, histories and listeners are disposed or removed on unmount/context recovery.

## Typography and editorial motion

The existing glyph masks and single persistent WebGL canvas are reused. Glyph sampling rises to 6,200 points per display target on desktop / 2,200 mobile, within shared 24,000 / 8,000 point capacities and lower adaptive draw budgets. Every cinematic H1/H2 is registered, including split hero/author words. Monumental statements receive the strongest intensity; other headings use the same language with moderated opacity.

Precomputed word groups (or individual character groups for monumental words) drive staggered convergence. Velocity-directed dispersion, local pointer displacement, metallic facets and restrained iridescence operate in the shared shader. Local highlight halos supply selective bloom impressions without blurring the photography or HTML. At rest, headings resolve to solid text; inactive geometry is not uploaded or drawn. Reverse reconstruction uses deterministic glyph positions and direct scroll phases.

Body paragraphs receive measured line masks with independent entrance/exit progress and restrained paragraph staggering. Supporting captions and footer labels use the shared phase system. Buttons retain stable hit areas and restrained highlights. Persistent navigation and essential inspection controls remain visible. Line masks have extra glyph clearance to protect accents and descenders. Splits are rebuilt after font loading and responsive changes, with one accessible text copy and decorative visual lines hidden from screen readers.

The dedicated Preface dialog is exempt from cinematic text effects: all approved text remains selectable and scrollable. No optical depth-of-field or full-screen motion-blur pass is enabled. Focus and motion depth use secondary-edge attenuation, fine streaks and temporal echoes while the main cover and reading text remain sharp.

## Scene checklist

| Scene | Heading treatment | Editorial/support treatment | Book and environment |
|---|---|---|---|
| 01 Arrival | Inter Black MY/GAYOGRAPHY glyph convergence, dispersion, local pointer response and light sweep | Subtitle, geography caption and scroll cue retain readable hierarchy; reveal control remains usable | Original textured book, stable hover reveal, damped lift/tilt, responding rings/light and departure echoes |
| 02 The story | Exact **A Love Letter to My Queers**; glitter treatment for the major quotation | All approved paragraphs receive line masks, staggered entrances and exits | Alternating approved book route, structural echoes and directional wake |
| 03 HUMAN | Actual Inter 900, maximum glitter hierarchy, reversible assembly/dispersion | Intro/outro appear and leave by shared phases; outro passes behind the book | Approved book trajectory, angular trails and evolving light |
| 04 Becoming | Main H2 and all six keywords share deterministic reconstruction | Chapter label has restrained appearance/exit | Corrected keyword spacing retained; book and echoes pass in front of typography |
| 05 Preface | Main H2 and cinematic statements use glitter phases | Both cinematic text acts use line reveals; reading button keeps a stable hit area | Approved opening pages/hinge, historical opening transforms and calm dedicated reader |
| 06 Thami Dish | Both monumental name segments receive maximum glyph treatment | Caption receives progressive whole-caption entrance/exit without altering its nested layout | Approved alpha portrait, restrained parallax, background rim impression and chrome depth |
| 07 Book/closing | Exhibition H2 and closing statement use the shared glitter hierarchy | Book metadata, controls, closing copy and footer receive appropriate restrained phases | Original exhibition book, clean opt-in mobile inspection, settling echoes; no fabricated commerce |

## Review deliverable index

The final files live in `docs/previews/phase-3d/`. All recordings use the actual main route. Silent browser-frame time-lapses are encoded at 8 FPS; this encoding rate is **not** measured rendering FPS. Capture timestamps and per-frame motion diagnostics accompany each movie.

| Requested review | Artifact |
|---|---|
| Complete desktop and mobile; full forward/reverse; author scene | `desktop-forward-reverse.webm`, `mobile-forward-reverse.webm` |
| Hero hover, touch equivalent, H1 assembly/exit | `desktop-hero-reveal-and-h1.webm`, `mobile-hero-reveal-and-h1.webm` |
| Original textured book close-up | `desktop-original-book-closeup.png`, `mobile-original-book-closeup.png` |
| Slow/fast motion, reversed trails and disappearance into glitter | `trails-slow-fast-reverse-decay.webm` |
| Rotational echoes and spine/front movement | `trails-rotation.webm` |
| H2 convergence, pointer dispersion, exit and reconstruction | `glitter-convergence-hover-dispersion-reconstruction.webm` |
| Body-text appearance/disappearance and reversed editorial progression | `editorial-appearance-disappearance.webm` |
| Preface reading-mode validation | Desktop/mobile `preface-reading.png` and passing reader/selection tests |
| Responsive scene inspection | Seven desktop and seven mobile scene PNGs; responsive bounds audit |
| Before/after performance and resources | `before-performance.json`, `after-performance.json`, bundle inventories |
| Automated results, limitations and checkpoints | This report and the final validation/checkpoint records |

## Validation and measurement

The pre-change baseline passed 30 unit/component tests. The Phase 3D unit run passes 37 tests across eight files. TypeScript, ESLint and the production build passed during integration. The existing large Three.js chunk warning remains; the new effects add no rendering framework or post-processing dependency.

The initial new-feature browser run passed seven of eight checks. Its one failure attempted to refocus a button that remained focused after a touch restore. The test now uses a real Tab-away/focus-return transition. The complete 48-test suite retains the original 38 checks, adds eight cinematic checks and two preservation runs; its final results are recorded after completion.

Before/after samples use explicit SwiftShader rendering and desktop/emulated-mobile viewports. Physical GPU and physical mobile-device performance have not been measured. Renderer strings, DPR, final-pass calls/triangles/textures, resource counts, CDP JavaScript/main-thread metrics, long tasks, loading observations and motion diagnostics are retained where supported. Counts are not GPU memory in bytes; wall-frame intervals are not isolated GPU timings. Dev-server cache and host load can affect comparisons.

Creative approval requires direct visual and motion review. The automated tests establish functional behaviour and bounded state; they do not establish artistic quality or physical-device smoothness.


The initial hero captions settle completely at page top; their exits remain scroll-driven. Additional desktop/mobile assertions passed after this visual-readability correction. Native scroll events update the existing pose function alongside ScrollTrigger layout refresh, preventing stale scene state when trigger progress is clamped.


The final trail refinement caches the preceding rendered book pose and its structural vertices even at rest, so motion begins with a real historical orientation rather than a duplicate settled pose. Fixed buffers and echo budgets remain bounded. Desktop and mobile trail regression checks passed after this change. The final unit rerun initially failed to start its worker during capture (no tests executed); the isolated rerun then passed all 37 tests across eight files in 14.53 seconds. A default headless-browser probe without forced software flags also selected SwiftShader; this does not establish whether the user’s physical browser can use its GPU.


## Final measured results

Validation: **37 unit/component tests** and **48 browser checks** passing. The complete browser run passed 44 checks; all four failing cases passed in clean reruns after the native-scroll safeguard, actual keyboard-focus transition and profiler capture budget correction. No tests were skipped. TypeScript, ESLint and the production build pass. A test-only Three.js CommonJS deprecation warning and the existing large Three.js bundle warning remain.

| Software viewport | Before avg / median FPS | After avg / median FPS | Before / after p95 ms | After DPR |
|---|---|---|---|---|
| desktop 1280×800 | 0.82 / 0.99 | 0.80 / 0.96 | 2190.7 / 2250.8 | 1.43 |
| mobile 390×844 | 3.73 / 3.74 | 3.56 / 3.53 | 305.1 / 309.7 | 0.80 |

These are short, sparse **software-rendered** samples after warm-up; host load and development caching vary. The richer effects show added software cost. Physical GPU smoothness remains unmeasured. The main book/artwork was not removed or simplified to improve SwiftShader timing. Raw intervals, frame distributions, final-pass calls/triangles/textures, post-change geometry counts, active glyph/wake samples, CDP heap/main-thread counters and long tasks are retained in the JSON files. Geometry/particle telemetry was not exported by the older baseline profiler, so unavailable before fields are not invented. GPU resource counts are not memory bytes.

Production JavaScript totals: 1,425,209 bytes before, 1,439,576 bytes after (+14,367 bytes). The actual bundle inventories are retained. The principal Three.js chunk remains about 1,015 kB raw / 274 kB gzip.

## Open the review assets

- [Desktop forward/reverse walkthrough](previews/phase-3d/desktop-forward-reverse.webm)
- [Mobile forward/reverse walkthrough](previews/phase-3d/mobile-forward-reverse.webm)
- [Desktop hero reveal and H1 reconstruction](previews/phase-3d/desktop-hero-reveal-and-h1.webm)
- [Touch hero reveal and H1 reconstruction](previews/phase-3d/mobile-hero-reveal-and-h1.webm)
- [Slow/fast/reversed trails and decay](previews/phase-3d/trails-slow-fast-reverse-decay.webm)
- [Rotational trails](previews/phase-3d/trails-rotation.webm)
- [H2 glitter, hover, dispersion and reconstruction](previews/phase-3d/glitter-convergence-hover-dispersion-reconstruction.webm)
- [Editorial body entrances/exits and reversal](previews/phase-3d/editorial-appearance-disappearance.webm)
- [Desktop original-book close-up](previews/phase-3d/desktop-original-book-closeup.png)
- [Desktop calm Preface reader](previews/phase-3d/desktop-preface-reading.png)
- [Mobile original-book close-up](previews/phase-3d/mobile-original-book-closeup.png)
- [Mobile calm Preface reader](previews/phase-3d/mobile-preface-reading.png)

| Scene | Desktop | Mobile |
|---|---|---|
| arrival | [View](previews/phase-3d/desktop-arrival.png) | [View](previews/phase-3d/mobile-arrival.png) |
| story | [View](previews/phase-3d/desktop-story.png) | [View](previews/phase-3d/mobile-story.png) |
| human | [View](previews/phase-3d/desktop-human.png) | [View](previews/phase-3d/mobile-human.png) |
| becoming | [View](previews/phase-3d/desktop-becoming.png) | [View](previews/phase-3d/mobile-becoming.png) |
| preface | [View](previews/phase-3d/desktop-preface.png) | [View](previews/phase-3d/mobile-preface.png) |
| author | [View](previews/phase-3d/desktop-author.png) | [View](previews/phase-3d/mobile-author.png) |
| copy | [View](previews/phase-3d/desktop-copy.png) | [View](previews/phase-3d/mobile-copy.png) |

[Responsive bounds audit](previews/phase-3d/responsive-audit.json) · [Before performance](previews/phase-3d/before-performance.json) · [After performance](previews/phase-3d/after-performance.json) · [Validation](phase-3d-validation.json).

The review films are silent sampled time-lapses of actual website frames, encoded at 8 FPS. Per-frame capture times and motion diagnostics remain next to each clip; encoded playback rate does not imply live browser performance.

Final frame inspection covered the refreshed desktop/touch hero, slow/fast/reversed trails and spine/front rotation. Rotational echoes remain subtle in the software capture and require live creative review. See [inspection notes](previews/phase-3d/visual-inspection.json).

Final verified recovery checkpoint: `phase-3d-creative-review-20261230-204553.zip`, 219 files, 94,940,702 bytes, SHA-256 `c2f572b2d9adaa8bae35eb1e23005018af2ffba44ea87b2295f756910b1cd5a8`. Every archived file was verified against its manifest. [Checkpoint record](recovery-phase-3d-creative-review.json). The archive contains the completed implementation and review pack; this post-verification archive reference is recorded outside it. The main local route returned HTTP 200. No deployment or next-phase implementation was performed.
