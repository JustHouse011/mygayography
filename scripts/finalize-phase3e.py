from pathlib import Path
import json

root = Path(__file__).resolve().parent.parent
out = root / 'docs/previews/phase-3e'
tests = json.loads((root/'docs/phase-3e-playwright-results.json').read_text())
stats = tests['stats']
assert stats['expected'] == 50 and stats['unexpected'] == 0 and stats['skipped'] == 0 and stats['flaky'] == 0, stats
units=json.loads((root/'docs/phase-3e-vitest-results.json').read_text())
assert units['numPassedTests']==39 and units['numFailedTests']==0 and len(units['testResults'])==8
profiles = json.loads((out/'after-performance.json').read_text())
media = json.loads((out/'media-validation.json').read_text())
preservation = json.loads((root/'docs/phase-3e-preservation.json').read_text())
states = json.loads((out/'states/state-samples.json').read_text())
assert preservation['allIdentical']
assert not any(s['errors'] for s in states['samples'])
for device in ['desktop','mobile']:
    record=json.loads((out/'after'/f'{device}-recording.json').read_text())
    metadata=next(m for m in media if m['device']==device)
    assert not record['errors'], record['errors']
    assert not record['shutdownTimedOut']
    assert metadata['durationSeconds'] >= record['events'][-1]['seconds']-2, (device,metadata,record['events'][-1])
    assert not metadata['hasAudio']
    assert metadata['reviewed'],device
    assert (out/'after'/f'{device}-normal-speed.webm').stat().st_size>10000
assert len(profiles)==2 and all(not p['errors'] for p in profiles)
bundle={p.name:p.stat().st_size for p in sorted((root/'dist/assets').glob('*.js'))}
(out/'after-bundle.json').write_text(json.dumps(bundle,indent=2)+'\n')
old_bundle=json.loads((root/'docs/previews/phase-3d/after-bundle.json').read_text())
validation={'phase':'3E','creativeApproval':'Pending user visual/motion review','unit':{'passed':39,'files':8},'browser':{'passed':50,'skipped':0,'flaky':0,'durationMs':stats['duration']},'typescript':True,'eslint':True,'productionBuild':True,'deployed':False,'physicalGPUVerified':False,'physicalPhoneVerified':False,'normalSpeedMedia':media,'preservation':preservation,'profiles':profiles,'bundleBytes':sum(bundle.values()),'previous3DBundleBytes':sum(old_bundle.values()),'warnings':['Existing large Three.js bundle warning.','Test-only Three.js CommonJS deprecation warning.','Headless recording and profiling use software rendering; hardware smoothness remains unmeasured.']}
(root/'docs/phase-3e-validation.json').write_text(json.dumps(validation,indent=2)+'\n')
text='\n\n## Final verification and review assets\n\n'
text+='The final implementation passes **39 unit/component tests across eight files** and a complete **50-check browser regression run**, with no skipped or flaky checks. TypeScript, ESLint and the production build pass. Existing Three.js bundle-size and test-only CommonJS deprecation warnings remain. Earlier calibration attempts caught the initial-pose baseline assumption, competing mask interpolation and React ownership of dynamic button text; those were corrected before the final complete run.\n\n'
text+='[Desktop normal-speed review](previews/phase-3e/after/desktop-normal-speed.webm) · [Mobile normal-speed review](previews/phase-3e/after/mobile-normal-speed.webm). Both are silent native browser recordings with unchanged wall-clock timestamps. Desktop records the 1280×800 viewport at 640×400 and mobile records the 390×844 viewport at 260×562 to reduce encoder pressure; full-size state stills remain available. Mobile dimensions and actual durations are in [media validation](previews/phase-3e/media-validation.json). Initial higher-resolution encoding attempts truncated when forcibly closed and are not presented as complete evidence. Final recordings were allowed to flush completely and checked against the complete action timeline.\n\n'
for device in ['desktop','mobile']:
    record=json.loads((out/'after'/f'{device}-recording.json').read_text())
    text+=f'### {device.title()} timing index\n\n| Native video time | Review action |\n|---|---|\n'
    for e in record['events']:
        seconds=e['seconds'];text+=f"| {int(seconds//60):02}:{seconds%60:04.1f} | {e['label']} |\n"
    text+='\n'
text+='The complete forward and reverse paths include Preface opening and the closing/footer; the desktop film also contains focused HUMAN, pointer, paragraph, keyword and portrait sequences. Initial asset preparation is retained. Encoded 25 FPS is not measured live rendering FPS. Physical-device motion quality remains for creative review.\n\n'
text+='[Concealed hero](previews/phase-3e/states/desktop-hero-concealed.png) · [Forming hero](previews/phase-3e/states/desktop-hero-forming.png) · [Settled hero](previews/phase-3e/states/desktop-hero-settled.png).\n\n'
text+='| Effect | Concealed | Forming | Settled | Exiting |\n|---|---|---|---|---|\n'
for label in ['human','story-h2','preface-h2','closing-h2','keyword','body-lines','author']:
    text+='| '+label+' | '+' | '.join(f'[View](previews/phase-3e/states/desktop-{label}-{state}.png)' for state in ['concealed','forming','settled','exiting'])+' |\n'
text+='\n[All state samples and scene geometry](previews/phase-3e/states/state-samples.json) · [Mobile forming H2](previews/phase-3e/states/mobile-story-h2-forming.png) · [Desktop footer](previews/phase-3e/states/desktop-footer-settled.png) · [Mobile footer](previews/phase-3e/states/mobile-footer-settled.png) · [Desktop reader](previews/phase-3e/states/desktop-calm-preface-reader.png) · [Mobile reader](previews/phase-3e/states/mobile-calm-preface-reader.png).\n\n'
text+='### Measured performance\n\n| Software viewport | Average FPS | Median FPS | p95 frame time | Mean DPR |\n|---|---|---|---|---|\n'
for entry in profiles:
    p=entry['profile'];text+=f"| {entry['name']} | {p['averageFPS']:.2f} | {p['medianFPS']:.2f} | {p['frameTimeMs']['p95']:.1f} ms | {p['dpr']['mean']:.2f} |\n"
text+='\nThe table reports the settled HUMAN composition. A separate active forward/reverse HUMAN sweep measures particles and trails in motion. These are software-rendered samples, not a physical GPU benchmark. Raw intervals/distributions, calls, triangles, texture/resource counts, DPR, renderer strings, JavaScript/main-thread metrics and motion samples are retained in [performance results](previews/phase-3e/after-performance.json). No approved art or geometry was removed to improve SwiftShader results. Counts are not GPU-memory bytes and wall-frame times are not isolated GPU timings. The previous Phase 3D sample is historical context, not a controlled simultaneous A/B comparison.\n\n'
text+='| Active transitions | Average / median FPS | p95 ms | Mean calls / triangles / textures | Quality |\n|---|---|---|---|---|\n'
for entry in profiles:
    a=entry.get('activeProfile')
    assert a and a['frames']>0
    text+=f"| {entry['name']} | {a['averageFPS']:.2f} / {a['medianFPS']:.2f} | {a['frameTimeMs']['p95']:.1f} | {a['drawCalls']['mean']:.1f} / {a['triangles']['mean']:.0f} / {a['textureCount']['mean']:.1f} | {a['quality']} |\n"
text+='\nBoth settled and active frame-time distributions, live particle/trail counts, device pixel ratio and renderer information remain in the raw results. Resource counts are not a byte measurement of GPU memory.\n\n'
text+=f"Production JavaScript: {sum(bundle.values()):,} bytes versus {sum(old_bundle.values()):,} at the Phase 3D checkpoint ({sum(bundle.values())-sum(old_bundle.values()):+,} bytes). [Bundle inventory](previews/phase-3e/after-bundle.json).\n\n"
text+='[Validation details](phase-3e-validation.json) · [Raw complete browser result](phase-3e-playwright-results.json) · [Preservation hashes](phase-3e-preservation.json) · [Responsive bounds audit](previews/phase-3e/responsive-audit.json).\n\nStopped at the Phase 3E creative review checkpoint. No public deployment, commerce integration or next-phase work was performed. Creative approval is not inferred from automated checks.\n'
p=root/'docs/phase-3e-review.md'
p.write_text(p.read_text().split('\n\n## Final verification and review assets')[0]+text)
print(json.dumps({'unit':39,'browser':50,'nativeRecordings':len(media),'stateCaptures':len(states['samples']),'bundleBytes':sum(bundle.values())},indent=2))
