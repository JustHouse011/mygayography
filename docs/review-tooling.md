# Phase 2A technical approval — review tools

The approved laboratory remains at http://127.0.0.1:5174/lab. Review tools are development-only and do not appear in production navigation.

## Recovery

The exact technically approved Phase 2A source, assets, configuration, tests and captures were archived before changes. `docs/recovery-checkpoint.json` identifies the verified archive and SHA-256. The ZIP includes a CHECKPOINT-MANIFEST.json with a digest for each file. Dependencies/build output are excluded; package-lock.json and approved runtime assets are included. Restore into a new folder with Expand-Archive, then run npm ci. Do not overwrite the working copy to inspect a checkpoint. `scripts/checkpoint.py` can create additional verified snapshots. A second snapshot before the editorial route was connected is recorded in docs/recovery-phase-2b-pre-editorial.json.

## Clean presentation

Open http://127.0.0.1:5174/lab?mode=presentation or select Cinematic presentation. The same canvas and shared materials remain mounted. Laboratory navigation, controls, diagnostics and footer are hidden; approved compositions are framed to the viewport. Native Full screen is optional. Browsers that deny it retain the viewport presentation and show a short notice.

Automatic tour holds each A–E composition for 26 seconds. The book, rings and particles keep restrained motion, with a small reversible camera orbit. E cycles through front, spine, page edges, provisional back and perspective every five seconds. Manual composition selection stops touring. Pause freezes the presentation clock; Resume continues from that point. Replay restarts the tour at A when automatic touring is on, or restarts the selected composition when it is off. Controls fade after five seconds; pointer movement, keyboard focus or the ellipsis reveals them. Telemetry is off by default. Escape exits viewport presentation; when native fullscreen is active, the browser first handles fullscreen exit.

Reduced motion disables automatic touring and cinematic movement. Manual selection remains available. Exiting restores the laboratory composition, view, proximity and playback snapshot taken on entry. No audio is added.

## Local hardware profiling

Open http://127.0.0.1:5174/lab?mode=profile in the browser/device you want to evaluate. Use a normal browser session; automated tests deliberately launch Chromium with SwiftShader. The in-app browser's own renderer may differ from desktop Chrome or a phone.

1. Select a composition, quality tier and viewport before starting. Keep the tab visible.
2. Choose 10, 30, 60 or 120 seconds, with a separate 3, 5 or 10 second warm-up. Prefer 30–60 seconds for a useful sustained review.
3. Start sustained profile. Automatic touring stops; the selected surface stays fixed. Under reduced motion, the scene stays static while rendered frames are sampled continuously.
4. Review FPS, distribution, 95th percentile, resource counts, DPR and renderer data. Export JSON to retain raw frame times and the settings used. Results stay only in memory until exported.
5. Repeat for each composition. Compare like-for-like viewport, quality, motion preference and device conditions.

Average FPS is rendered frame count divided by measured wall time. Median FPS is the median of individual 1000/frame-time values. Frame-time percentiles use linear interpolation. Histogram bins cover all frames once. Draw calls and triangles are measured after rendering, with mean/min/max; texture counts are counts, not GPU memory bytes. DPR range records adaptive quality changes. The measurement includes browser scheduling/CPU time and is not an isolated GPU timer query.

Renderer labels are software, hardware-reported or unknown. SwiftShader/llvmpipe-style strings identify software. Recognized GPU device names are labelled hardware-reported, with an explicit warning that this is not independent verification of acceleration. Masked/unavailable device data remains unknown. No hardware benchmark is claimed solely from a vendor name.

Changing composition, view, quality, playback, viewport or tab visibility discards the current run. Context loss interrupts it. Stop discards an unfinished run. Low frame counts make percentiles imprecise; always inspect the frame count. A watchdog reports missing rendered intervals rather than inventing results. No creative elements are removed to improve software-renderer scores.

## Validation

The original 9 unit/component and 20 desktop/mobile browser tests remain in the suite. Added tests cover profile statistics, renderer classification, playback pause/replay/cleanup, reduced motion, inspection sequencing, persistent presentation canvas, fullscreen fallback, actual sustained software sampling/export and hidden-tab cancellation. Final aggregate results are recorded in the Phase 2B review after the full regression run.

Production hero/loading/commerce and deployment remain outside this work.
