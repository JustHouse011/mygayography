# Phase 3E baseline visual audit

Application code was unchanged during this audit. Actual main-route browser video was recorded and inspected before corrections. Desktop: 1280×800, 66.12 seconds; mobile: 390×844, 70.72 seconds. Native video preserves normal wall-clock timing, including software stalls, rather than encoding sampled frames at an accelerated rate. The recorder stalled after its fast-scroll segment and was interrupted; raw playable footage was retained. These recordings are evidence of the available software surface, not physical GPU performance.

[Desktop baseline](previews/phase-3e/before/desktop-normal-speed.webm) · [Mobile baseline](previews/phase-3e/before/mobile-normal-speed.webm). Seven desktop scene captures accompany them. A separate initial attempt is retained.

The desktop review covered arrival, hover/restore, all scenes to the closing/footer, forward and reverse motion. The mobile review covered the same visual language at touch size. Sparse overview frames were followed by source and phase inspection. The original book and photography are intact; the motion execution is insufficient.

| Observed problem | Actual cause |
|---|---|
| Hero starts completed | No time-based title arrival; opening caption override immediately settles text |
| Headings appear largely solid | HTML opacity floor is 0.22; no character masks or displacement |
| Exit hardly registers | Exit is keyed to the element bottom near/beyond the upper viewport boundary |
| Glitter reads as faint texture | Spread is squared (at phase 0.5 only one quarter of 42–184 px), points mostly under 2 px, HTML remains opaque |
| Hover does not dissolve letterforms | Particles scatter but the underlying local HTML remains solid |
| Trails are dark and sparse | Opacity multiplier 0.32 is further multiplied by low motion energy and quadratic age decay; adaptive tiers reduce to one/two echoes |
| Scene progression feels conventional | No composition hold; most display text is simply positioned in a tall scrolling section |
| Author movement is understated | Portrait translation is capped at 22 px; no entrance/exit stage |
| Rings repeat decoration | Main local ring breathing repeats; parent has little scene-specific spatial choreography |
| Body movement is easy to miss | Line masks exist, but exits are too late and label/caption groups largely use whole-element opacity |

No evidence of CSS transform competition was found in the current scroll hook: it owns book pose sampling, while text effects own their own properties. The correction keeps that separation. Reduced motion and WebGL fallback must remain readable. The dedicated Preface dialog is intentionally exempt from cinematic effects.

Planned correction: real measured glyph masks and character/word staggering; visible entrance/read/exit intervals; bounded dense particle convergence/dispersion and local HTML pointer cutout; deliberate initial arrival interrupted by scrolling; short hero/HUMAN holds; stronger historical geometry echoes; scene-driven chrome/camera/rim and portrait choreography. Keep all approved artwork, content and editorial placement.

The first checkpoint attempt detected a changing live recording and failed verification. It is not treated as a recovery checkpoint. A fresh verified checkpoint is created after recordings close and before application corrections.
