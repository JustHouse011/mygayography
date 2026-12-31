# Phase 2B — editorial creative direction and scroll choreography

Preview: http://127.0.0.1:5174/lab/editorial

The prototype is isolated behind the development flag. The production route, commerce and SEO are unchanged. Phase 3 has not started and nothing has been deployed. Creative approval remains pending.

## Reference review

The supplied 14.267-second Nocturne screen recording was inspected with Video Understanding, using ten overview frames and a denser six-frame review of 3–6 seconds. Only visual frames were requested; no soundtrack claim or copied audio is made.

At 0–3.5 seconds, an angled product occupies the foreground over monumental title typography. Around 4–5.5 seconds it becomes upright and remains foregrounded while editorial material moves around it. The recording returns to the hero around 8.6 seconds before showing further content. The useful principle is the changing relationship between persistent product, scale and editorial layers. The prototype does not copy the reference brand, wine content, burgundy/cream palette or condensed display type.

## Implemented art direction

One book and one WebGL canvas continue across seven natural-scroll compositions. HTML headings and copy sit at deliberate depths around the WebGL layer. There are no pinned scroll traps or laboratory controls in this route.

| Scene | Composition | Desktop | Mobile |
| --- | --- | --- | --- |
| A — My Gayography | Monumental Bodoni title; diagonal approved book; chrome and fine dust | [Preview](previews/phase-2b/desktop-arrival.png) | [Preview](previews/phase-2b/mobile-arrival.png) |
| B — The Story | Three asymmetrical editorial frames; book moves left/right around all supplied About text | [Preview](previews/phase-2b/desktop-story.png) | [Preview](previews/phase-2b/mobile-story.png) |
| C — Being Human | Oversized metallic HUMAN installation and a book travelling across its foreground | [Preview](previews/phase-2b/desktop-human.png) | [Preview](previews/phase-2b/mobile-human.png) |
| D — Geography of Becoming | Six expressive typographic territories and changing interlocked chrome | [Preview](previews/phase-2b/desktop-becoming.png) | [Preview](previews/phase-2b/mobile-becoming.png) |
| E — Preface | Hinged front board, printed interior and deforming turning leaves; complete native reading dialog | [Preview](previews/phase-2b/desktop-preface.png) | [Preview](previews/phase-2b/mobile-preface.png) |
| F — Behind the Words | Approved unfiltered portrait; oversized THAMI DISH behind it; book travels out of frame | [Preview](previews/phase-2b/desktop-author.png) | [Preview](previews/phase-2b/mobile-author.png) |
| G — Own Your Copy | Closed book, front/spine/pages/back presets and opt-in pointer/touch inspection | [Preview](previews/phase-2b/desktop-copy.png) | [Preview](previews/phase-2b/mobile-copy.png) |

Book transforms are sampled from a pure scroll-position keyframe atlas, not accumulated by scroll direction. Smooth-step interpolation sets deterministic targets; frame-time damping approaches them. GSAP ScrollTrigger owns scroll measurement and typography parallax. R3F owns object transforms. Reversing scroll revisits the same canonical pose. No book remount is required for opening or returning to the showroom.

The approved closed geometry remains the default shared Book path. Opening is opt-in for this route: a hinged front board, printed inner board, stationary page block and three curved leaves. Printed page details use only supplied Preface text. Front/back leaf texture orientation is handled separately. This is a prototype binding/page model, not final manufactured book or interior artwork.

Full artwork ratio, UV range, sRGB and the non-tone-mapped cover are retained. No cover crop, photo retouch, face alteration or regeneration was used. The author photograph remains an unfiltered HTML image at its original aspect ratio. Intentional cropping affects monumental type and viewport framing, not the source artwork.

## Reading and interaction

All six About paragraphs and all sixteen Preface paragraphs/signature are stored separately in src/content/editorial.json. The native modal reading mode contains the full uninterrupted Preface and supports keyboard focus, Escape and a visible close control. Background rendering pauses while reading. Reduced motion removes ambient movement/parallax and applies scroll poses directly while retaining semantic text.

Mobile uses smaller book poses with reading space below, an accessible Index navigation toggle and distinct portrait framing. Touch scrolling stays native by default. The final book interaction is explicitly opt-in, with an Exit book interaction control and Escape; front/spine/pages/back controls also provide non-drag alternatives. Ordering is disabled because commercial information has not been supplied.

WebGL absence retains the approved static cover and the complete HTML experience. Context loss offers restoration. Events, timelines, generated textures and page geometry have cleanup paths. Asset failures retain the text and show an explicit retry.

## Walkthroughs

Silent walkthroughs assembled from sampled frames of the actual browser, including the entire forward scroll and reverse return:

- [Desktop forward/reverse](previews/phase-2b/desktop-forward-reverse-software.webm)
- [Mobile forward/reverse](previews/phase-2b/mobile-forward-reverse-software.webm)

The exported walkthroughs sample 72 forward and 56 reverse scroll positions, with short endpoint holds, and encode those actual browser frames at 8 FPS. This is a time-lapse scroll-path demonstration: encoded playback FPS is not measured rendering FPS, and the clips are not real-time hardware-motion benchmarks. The live route is the primary motion-review experience. `scripts/record-editorial.mjs` reproduces the sampled captures and records actual capture timestamps; EDITORIAL_HARDWARE=1 removes forced software flags, but renderer classification must still be checked in the metadata. No music or audio is added. A native recording attempt did not finish reliably; its interrupted desktop capture is retained under raw/ and is not presented as a complete walkthrough.

## Recovery and retained review tools

The technically approved Phase 2A archive is recorded in [recovery-checkpoint.json](recovery-checkpoint.json). A second pre-editorial snapshot is recorded in [recovery-phase-2b-pre-editorial.json](recovery-phase-2b-pre-editorial.json). ZIP manifests and archive hashes were verified before further changes.

The approved material lab is preserved at /lab. Clean presentation and sustained hardware-profiling tools remain available at /lab?mode=presentation and /lab?mode=profile. See [review-tooling.md](review-tooling.md) for controls, hardware/software labelling, warm-up, sustained intervals, statistics and JSON export. These are development review modes, not production navigation.

## Performance and limitations

Frame samples, reported renderer information and canonical/applied poses are captured alongside desktop/mobile images. These samples include browser scheduling, development overhead and screenshot work. They are not isolated GPU timings or sustained hardware benchmarks. Use the hardware profile tool in a normal browser for sustained device-specific review. No approved creative elements were removed solely to improve SwiftShader scores.

Known limitations: physical-device and Safari/Firefox testing remain outstanding; source publishing dimensions, interior design, final spine/back artwork and purchasing integration remain provisional. Page bending, binding and contact shadow are procedural approximations. Screenshots demonstrate compositions; approval should be based on the live motion and hardware results. Very low software frame rates can limit interpolation smoothness despite reversible state.

Final validation, capture and recording results are appended after the full regression pass. The original 29 tests remain in the suite, supplemented with review-tool, profile-statistic, playback, editorial-content and forward/reverse tests.

**Stop at the Phase 2B creative approval checkpoint.**

## Recorded software frame observations

These are short observations during browser capture, including cold compilation and screenshot overhead, not sustained hardware measurements. Both renderer strings report SwiftShader.

| Scene | Desktop sample FPS | Mobile viewport sample FPS |
| --- | ---: | ---: |
| arrival | 0.84 | 1.99 |
| story | 0.94 | 3.23 |
| human | 2.90 | 3.33 |
| becoming | 2.53 | 3.95 |
| preface | 2.82 | 4.03 |
| author | 6.90 | 14.00 |
| copy | 2.19 | 5.57 |

### Sustained lab profiler verification

These runs verify the profiling tool with real rendered frames. They use the lab hero composition and deliberately software-rendered Chromium; they are not measurements of a physical phone or the complete editorial route.

| Run | Actual measured seconds | Frames | Average FPS | Median FPS | P95 frame time | Renderer |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| desktop viewport | 10.05 | 20 | 1.99 | 2.57 | 760.84 ms | software |
| mobile viewport | 10.08 | 66 | 6.55 | 6.78 | 204.22 ms | software |

Low sample counts make tail percentiles imprecise. Actual hardware acceleration, stable hardware FPS and GPU timings remain unmeasured in this environment. The quality target is not established by these software runs.

## Final executed validation and deliverables

| Check | Actual result |
| --- | --- |
| TypeScript strict validation | Passed |
| ESLint | Passed, including capture helpers |
| Vitest | 25 tests passed across 6 files |
| Playwright desktop/mobile regression | 34 tests passed; full run 19.6 minutes |
| Additional focused editorial regression | 2 tests passed |
| Production build | Passed; Vite build 3.67 seconds after TypeScript |
| Original approved tests | All original 9 unit/component + 20 browser tests retained and passing |
| Preservation audit | Approved images, derivatives, runtime/material configuration, texture helpers and studio lighting match the technical checkpoint |
| Major composition captures | 14 PNGs verified, seven desktop and seven mobile |
| Complete forward/reverse walkthroughs | Two silent VP9 WebM files, each 18.25 seconds at an encoded 8 FPS |
| Walkthrough runtime checks | No page errors in either completed sampled capture; both final applied poses return to the hero with the book closed |

Both exported video metadata records were inspected with Video Understanding. The desktop clip was sampled throughout, including the final hero return; the mobile final-return frames were also inspected. These clips are explicitly time-lapse browser-frame demonstrations, not evidence of native 8 FPS or 60 FPS rendering. See phase-2b-artifacts.json and the per-device walkthrough JSON files for actual capture timestamps, renderer classification and final poses. The interrupted native attempt remains separate under raw/ and is not one of the completed walkthroughs.

The last changes forward optional configured spine/back assets into the editorial world and raise the keyboard skip-link focus layer above fixed review interfaces. Current publishing artwork remains provisional where none has been supplied. Source formatting after captures was cosmetic. Final strict typing, lint, unit/component checks and production build completed successfully; no creative redesign followed the captured compositions.

Build observations: initial JS 79.08 KB gzip; primary shared 3D chunk 273.65 KB gzip / 1,014.96 KB raw; lazy editorial route JS 48.77 KB gzip; editorial CSS 3.29 KB gzip. Vite retains its warning about a deferred chunk exceeding 500 KB uncompressed. These are bundle sizes, not measured hardware performance.

The build remains a preview only. /lab and /lab/editorial are guarded by the development flag and absent from production routing/navigation. No live ordering, payment flow, production hero/loading rollout, production SEO work or deployment was performed.

**Implementation stopped at the Phase 2B creative approval checkpoint.** Review the live editorial route and device profiling before deciding on production implementation.
