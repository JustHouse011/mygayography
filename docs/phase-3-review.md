# Phase 3 creative review

Local website: http://127.0.0.1:5174/

The approved Phase 2B editorial experience is now the home route. All seven scenes, the continuous book instance, original cover, opening pages, chrome choreography, complete editorial content and Preface dialog remain in place. Development laboratories remain behind the development route gate. No public deployment has been performed.

## Creative refinements

- Actual self-hosted Inter Latin 900 is used for MY GAYOGRAPHY and HUMAN, with font synthesis disabled. Responsive sizes and measured glyph bounds constrain the display words without changing the cover artwork.
- The story heading is exactly **A Love Letter to My Queers**. The official subtitle remains **Love Letters to My Queers.**
- The author scene uses `public/assets/portraits/thami-dish-transparent.webp`. The root PNG and an archived source copy remain available. Decoded RGBA bytes, including partially transparent edges and hidden RGB pixels, match exactly. The ICC profile is retained. See `phase-3-alpha-audit.json`.
- The clean portrait remains separately configured for existing laboratory uses. The author image retains its full aspect ratio, natural photographic details and a restrained scroll parallax.
- Production hides the laboratory's disabled purchasing placeholder. No prices, ordering destinations or availability claims have been invented.

## Shared text motion

Semantic HTML remains the source of truth. Glyph sampling uses Canvas masks generated from actual browser character ranges after fonts load, including inline serif italics and line breaks. Deterministic samples feed one shared BufferGeometry and silver diamond-point shader in the existing persistent WebGL canvas. There are no heading-specific WebGL contexts.

Scroll position directly determines convergence and dispersion, making forward, reverse and rapid direction changes reversible without accumulated timeline state. Pointer movement adds local scattering with a damped return, while solid text remains legible. A projected book bounding rectangle excludes decorative glyph particles from the important cover area. The portrait naturally masks particles through its foreground alpha layer.

Budgets are capped at 9,000 desktop / 3,600 mobile points and decline further at adaptive DPR. Settled headings with no nearby pointer skip particle drawing. Reduced motion avoids mounting the glyph GPU resources. Geometry, material, listeners and animation frames are cleaned up on unmount. WebGL failure leaves readable HTML.

Body paragraphs use measured visual line masks and a single accessible text copy. Supporting text uses the same restrained scroll phase. The full reading dialog and persistent navigation are excluded from these effects.

## Review assets

Files are written to `docs/previews/phase-3/`:

- `desktop-forward-reverse.webm` and `mobile-forward-reverse.webm`: actual home-page journeys through all seven scenes and back.
- `glitter-convergence-hover-dispersion-reconstruction.webm`: close inspection of the HUMAN effect and pointer response.
- Desktop/mobile scene PNGs: hero, story, HUMAN, keywords, Preface, transparent author and book inspection.
- `responsive-audit.json`: measured bounds at 1920×1080, 1440×1000, 1280×800, 820×1180, 390×844 and 844×390.
- `integrated-human-profile.json`: sustained rendered-frame sample from the integrated home page.

The review movies are silent, sampled browser-frame time-lapses encoded at 8 FPS. Their playback speed does **not** represent live rendering performance. Capture timestamps are retained beside each movie. Physical-device motion quality still needs direct browser review.

## Local hardware profiling

The existing accessible profiler remains at http://127.0.0.1:5174/lab?mode=profile in development. Select each of the five compositions independently, choose a sustained interval and export the result. Renderer classification explicitly distinguishes software, hardware-reported and unknown devices. A hardware-reported renderer string alone is not independent proof of GPU acceleration.

For the integrated home page, the development-only event API can be run from the browser console while the desired chapter stays visible:

```js
window.addEventListener("editorial-profile-result", event => console.log(event.detail), { once: true });
window.dispatchEvent(new CustomEvent("editorial-profile-request", { detail: { seconds: 30 } }));
```

It records rendered frame intervals after a two-second warm-up, average/median FPS, frame-time distribution and p95, draw calls, triangles, textures, DPR, quality and renderer information. Changing chapters, hiding the tab or losing WebGL interrupts the sample. Draw counts describe the final render pass; environment/shadow passes may add work. These measurements include browser scheduling and CPU work and are not isolated GPU timer queries.

## Recovery

The verified pre-change recovery archive is `.checkpoints/phase-3-approved-editorial-20261230-011206.zip`: 115 files, 55,671,029 bytes, SHA-256 `0969286970ff5046015026ab103a53074f9365eda334a9f6a2d8dfc62d1c0921`. The manifest is `docs/recovery-phase-3-approved-editorial.json`. Earlier Phase 2A and Phase 2B checkpoints are preserved.

## Validation status

The complete unit/component run passed **30 tests across 7 files**, retaining the original 25 and adding five motion/configuration checks. An initial worker-startup timeout was resolved by using one reused thread worker (`npx vitest run --maxWorkers=1 --pool=threads --no-isolate`).

Strict TypeScript validation, ESLint and the production build passed. The production build excludes the laboratory import and reports the existing large Three.js chunk warning (about 1,015 kB uncompressed / 274 kB gzip).

All **38 browser checks** are covered by the 35 passing checks in the complete desktop/mobile run plus the three passing corrected checks on rerun. Two initial failures used the old case-sensitive heading selector cached before its correction. A mobile toolbar failure exposed auto-hide during a delayed touch interaction; coarse-pointer presentation controls now remain visible until manually hidden. Baseline coverage remains in place alongside four new production/responsive browser checks.

The six-size audit found no horizontal page overflow, no clipped display words, no keyword intersections and no clipped editorial text. It checked 43–47 rendered text elements per viewport, including editorial headings, body text, navigation, supporting labels and buttons. Keywords retain their staggered spatial composition with corrected spacing. The audit is repeatable with `node scripts/audit-phase3.mjs` and its complete bounds are saved in `responsive-audit.json`.

The built production preview also passed a browser smoke test: seven scenes at `/`, actual Inter 900, successful refresh, no laboratory links, no purchasing placeholders, no page errors, and both development routes returning the application's unknown-route page. See `production-smoke.json`. Browser back/forward, repeated chapter navigation, touch inspection, alpha rendering, complete Preface reading, reduced motion and WebGL fallback are covered by the passing regression checks.

The final refinement checks passed: four production/responsive checks (including convergence, dispersion, reverse reconstruction and idle particle suspension), plus desktop/mobile Preface and inspection interactions. A canvas click-through issue exposed during layering refinement was corrected and the fresh desktop production check passed. The final unit run again passed all 30 tests.

Video inspection also corrected cover occlusion: the desktop closing statement sits beside the book; the mobile exhibition book scrolls upward clear of its details, with a clean opt-in inspection view and fixed exit control. Short landscape layouts constrain the full portrait and give the Preface more vertical room.

Creative approval remains a human visual and motion decision. Automated bounds checks cannot establish artistic quality. Software-rendered captures and profiles do not establish physical GPU performance. Purchasing details remain intentionally absent until verified publishing information is supplied.


## Final software-rendered performance observation

The integrated HUMAN scene recorded 100 rendered frames over 30.30 seconds: **3.30 FPS average**, **3.34 FPS median**, **341.53 ms p95 frame time**. The browser explicitly reports **software** rendering (ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)). Active DPR was 0.80, quality tier `adaptive`. Final-pass counts averaged 18 calls, 21096 triangles and 14 textures.

The complete frame-time distribution and individual frame intervals are retained in `integrated-human-profile.json`. The earlier 2.84 FPS / 534 ms p95 sample is retained separately as `integrated-human-profile-initial.json`. Software timing varies with host load and does not establish physical GPU performance. No approved creative elements were removed to improve SwiftShader results.

## Open the final review assets

- [Desktop forward/reverse walkthrough](previews/phase-3/desktop-forward-reverse.webm)
- [Mobile forward/reverse walkthrough](previews/phase-3/mobile-forward-reverse.webm)
- [Glitter convergence, hover, dispersion and reconstruction](previews/phase-3/glitter-convergence-hover-dispersion-reconstruction.webm)
- [Inter Black hero](previews/phase-3/desktop-arrival.png)
- [HUMAN close-up](previews/phase-3/desktop-human.png)
- [Transparent author composition](previews/phase-3/desktop-author.png)
- [Responsive bounds audit](previews/phase-3/responsive-audit.json)
- [Actual performance sample](previews/phase-3/integrated-human-profile.json)
- [Validation record](phase-3-validation.json)

| Scene | Desktop | Mobile |
|---|---|---|
| Hero | [View](previews/phase-3/desktop-arrival.png) | [View](previews/phase-3/mobile-arrival.png) |
| Story | [View](previews/phase-3/desktop-story.png) | [View](previews/phase-3/mobile-story.png) |
| HUMAN | [View](previews/phase-3/desktop-human.png) | [View](previews/phase-3/mobile-human.png) |
| Becoming | [View](previews/phase-3/desktop-becoming.png) | [View](previews/phase-3/mobile-becoming.png) |
| Preface | [View](previews/phase-3/desktop-preface.png) | [View](previews/phase-3/mobile-preface.png) |
| Author | [View](previews/phase-3/desktop-author.png) | [View](previews/phase-3/mobile-author.png) |
| Book | [View](previews/phase-3/desktop-copy.png) | [View](previews/phase-3/mobile-copy.png) |


## Final verified recovery checkpoint

Archive: `phase-3-creative-review-20261230-102046.zip` — 160 files, 73401281 bytes. SHA-256: `4ebaa2c64c88cb5ad614c1a8b19097ef635ff2fdd6da36bab01e819a2ba3749d`. Every archived file was verified against its manifest. See [checkpoint record](recovery-phase-3-creative-review.json). The pre-change Phase 3 and earlier Phase 2A/2B archives remain preserved.

Stopped at the Phase 3 creative review checkpoint. No public deployment.
