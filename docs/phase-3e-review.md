# Phase 3E — cinematic correction review

Review the actual main website at [localhost](http://127.0.0.1:5174/). Creative approval remains pending. No commerce, public deployment or subsequent phase is included.

## Recovery and baseline audit

The verified pre-correction archive is `phase-3e-before-correction-20261230-211010.zip`: 232 files, 155,091,661 bytes, SHA-256 `c7e6d437781b4223a776f464fed31c3381e282c11d61ebb989146741d492d2d9`. [Recovery record](recovery-phase-3e-before-correction.json).

[The baseline visual audit](phase-3e-audit.md) was completed before application edits, using actual desktop/mobile browser video and scene captures. It identifies the absent arrival, translucent concealment, late exits, squared low-amplitude particle spread, unchanged local HTML under pointer particles, faint trail multiplication and understated portrait/ring movement. Baseline browser capture shutdown stalled; playable native streams were retained and inspected. The first archive attempt detected a changing recording and failed; only the subsequent verified archive is treated as recovery.

Calibration of the first correction pass exposed an additional interpolation problem: the shared scroll phase had updated, while extra CSS transitions could leave computed letter opacity/position at the preceding state on the slow software renderer. Scroll-driven mask inks now use the shared deterministic phase directly, with no competing CSS interpolation. Native scroll events update text immediately. Controlled DOM paint comparisons also caught an ancestor background-clip layer bypassing moving character masks during hover. Metallic fill now belongs exclusively to the masked glyph inks, preventing duplicate solid silhouettes; group brightness supplies the travelling light emphasis. Animated button words are rendered by React; the motion hook only updates their style properties, preserving live inspection labels and accessibility names.

## Preservation

The original `Book.tsx`, front-cover artwork and approved portrait files are preserved byte-for-byte. The existing preservation tests check them against approved hashes. Printed cover typography, the physical hardcover/page/spine architecture and the unfiltered photographic materials are retained. Inter 900 remains the actual hero/HUMAN font; the editorial serif and black/silver/chrome identity remain.

All seven scenes and all editorial content remain in the main document. The Preface dialog remains calm, selectable, complete and exempt from glyph/line splitting. The main book is always textured; structural wireframes are temporary historical echoes only.

## Corrected choreography

The initial arrival uses a nominal 4.8-second rendered clock after the prepared cover, text and two warm-up frames are ready. Catch-up is capped on long software frames so the visitor sees assembly rather than a jump to completed type; software playback therefore takes longer. Scrolling still advances it immediately. Hidden fallback children inside a working canvas are excluded from fallback detection, preventing the static-title flash caught in normal-speed review. Metallic illumination ramps first; rings assemble; MY and staggered GAYOGRAPHY form through measured masks and converging silver particles; the original textured book enters with rotation/depth; support text and navigation settle last. The visitor can interact throughout. Scrolling advances the introduction permanently for that visit, including a quick reverse back to the hero.

Measured word and character wrappers retain inline italics, glyph advances and semantic text. Major headings have actual concealed, forming, stable and disassembling states. Character/word groups stagger through clipping boundaries, with a group-driven metallic sweep. Normal display entrances settle by about the viewport midpoint; exits begin in the upper visible composition, before the letters leave the screen. Individual paragraph lines enter through their own masks and exit while visible. Quotations, chapter labels, captions, footer labels and relevant controls have their own group/line choreography. Keyboard focus restores complete control labels.

Hero and HUMAN receive short sticky composition intervals, without scroll trapping. The existing inner layout positions remain: hero stage 100 svh within 165 svh; HUMAN stage 130 svh within 185 svh on desktop and 115 svh within 165 svh on mobile. Long editorial/Preface acts keep natural document flow and reading time. The user retains native scrolling and direct chapter navigation.

The hover region stays anchored to the resting book projection. A meaningful lateral shift (31% viewport width desktop / 40% mobile, before perspective), lift and restrained tilt reveal the underlying typography. A reconstruction burst, moving metallic emphasis, ring movement and camera depth respond together. Local heading hover now removes letterforms beneath the pointer and replaces them with displaced particles; leaving reconstructs the HTML letterforms. Touch and keyboard keep the explicit reveal/restore control.

Glyph sampling is bounded at 8,500 points per desktop target / 3,200 mobile, within a shared 36,000 / 12,000 point geometry and 60% adaptive draw budget. Particle spread is approximately 150–540 pixels before velocity response, with organic turbulence and roughly 1.7–3.5 CSS-pixel metallic facets. This replaces the previous squared contraction and mostly sub-2-pixel texture. Settled headings resolve to solid type; inactive targets do not continuously upload particles.

Book echoes retain the actual board/page/spine structural vertices and historical transforms in the existing fixed 18-slot pool. Visible limits are seven rich desktop, five standard desktop, three mobile, and three/two adaptive desktop/mobile. Opacity now has a stronger 0.82 ceiling and slower bounded decay, with a minimum captured movement strength. Lifetime is 1.2 seconds at ordinary frame rates, extended up to three seconds for slow software frames. Fine silver wakes dissolve from historical edges; current cover bounds/depth protect the photographed cover. Idle echoes expire. No replacement textured model is created.

Visual boundary review found and corrected two further issues. At maximum scroll, the footer could not reach the ordinary mid-viewport entrance band; its own end-of-document progression now fully settles every label. The hero reveal control also exits before it can drift into later scenes. On mobile, opaque DOM reading panels hid otherwise active glyph particles. Their identical black gradient is now rendered as a bounded six-quad batch below the glyph draw in the existing canvas, preserving reading contrast while letting glitter remain visible. This adds at most one mobile draw call, no second WebGL canvas or full-screen post-processing pass. Desktop, reduced-motion and WebGL fallback keep their appropriate reading surfaces. Forced-colour text remains explicit CanvasText.

Each scene has a distinct parent ring arrangement, orientation, scale, depth and measured separation of its three chrome forms. The book remains the travel reference; rings alternately surround it, frame type and separate spatially. Camera dolly/parallax and moving rim light use the same scene progress. The transparent author portrait has a larger spatial entrance and controlled exit through translation/scale, preserving natural skin tones and image pixels. No full-screen blur or depth-of-field pass softens the artwork or reading text.

## Scene review checklist

| Scene | Entrance | Presence | Exit |
|---|---|---|---|
| Hero | Metallic/ring assembly, MY/GAYOGRAPHY masks and glitter, textured book entrance | Approved layered composition, meaningful reveal/restore | Visible masked title departure and silver historical book echoes |
| About | H2/quotation word masks and glitter; each paragraph line emerges | Stable lines in the reading band | Heading/line disassembly while still inside viewport |
| HUMAN | Five monumental Inter characters converge through masks | Short held composition, original book and evolving chrome framing | Character-by-character glitter disintegration, reconstructed in reverse |
| Becoming | Each of six keywords has its own measured character phase | Approved spatial placements and collision protection | Directional masks/glitter progression per word |
| Preface | Cinematic book arrival/opening and H2 assembly | Progressive editorial acts and uninterrupted full reader | Masked statements and historical opening transforms |
| Thami Dish | THAMI/DISH group assembly and transparent portrait spatial entrance | Approved portrait, natural colour and chrome depth | Controlled portrait/name/support disappearance |
| Closing | Book settles, H2/support/control labels appear | Stable inspection and final statements | Residual trails dissolve; closing copy and footer progress |

## Review evidence and limitations

Final browser recordings must be inspected at their native wall-clock speed. They are not accelerated 8-FPS time-lapses. Software-rendered dropped/stalled frames remain visible rather than being concealed through retiming. Event timestamps identify arrival, hover, complete forward/reverse paths, slow/fast/rotational trails and focused typography/portrait sequences.

Representative stills include concealed, transitional, settled and exiting states. Only hero stills use the development-only `?calibrate=1&arrival=...` freeze. Other stills use real scroll positions. The freeze is guarded by `import.meta.env.DEV`, has no production navigation entry and is not used in normal-speed walkthroughs. The stills diagnose states; they do not substitute for timing review.

Physical GPU/phone performance has not been established by the available headless surface. SwiftShader evidence must not be described as hardware acceleration. Automated checks establish preservation, functional reversibility and bounded resources, not creative approval.

Final artifact links, measured results, regression counts and the final verified recovery record are appended after validation completes.
