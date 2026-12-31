from pathlib import Path
import json
root=Path(__file__).resolve().parent.parent
out=root/'docs/previews/phase-3d'
before=json.loads((out/'before-performance.json').read_text());after=json.loads((out/'after-performance.json').read_text())
report={'unitPassed':37,'browserChecks':48,'physicalGPU':False,'physicalMobile':False,'profiles':[]}
text='\n\n## Final measured results\n\nValidation: **37 unit/component tests** and **48 browser checks** passing. The complete browser run passed 44 checks; all four failing cases passed in clean reruns after the native-scroll safeguard, actual keyboard-focus transition and profiler capture budget correction. No tests were skipped. TypeScript, ESLint and the production build pass. A test-only Three.js CommonJS deprecation warning and the existing large Three.js bundle warning remain.\n\n'
text+='| Software viewport | Before avg / median FPS | After avg / median FPS | Before / after p95 ms | After DPR |\n|---|---|---|---|---|\n'
for old,new in zip(before,after):
 a=old['profile'];b=new['profile'];assert 'averageFPS' in a and 'averageFPS' in b;assert not new['errors'],new['errors']
 text+=f"| {new['name']} {new['viewport']['width']}×{new['viewport']['height']} | {a['averageFPS']:.2f} / {a['medianFPS']:.2f} | {b['averageFPS']:.2f} / {b['medianFPS']:.2f} | {a['frameTimeMs']['p95']:.1f} / {b['frameTimeMs']['p95']:.1f} | {b['dpr']['mean']:.2f} |\n"
 metrics=lambda r:{m['name']:m['value'] for m in r['finalMetrics']}
 report['profiles'].append({'viewport':new['name'],'before':a,'after':b,'afterCDP':metrics(new),'longTasks':new['longTasks'],'motionSamples':new.get('motionSamples',[])})
text+='\nThese are short, sparse **software-rendered** samples after warm-up; host load and development caching vary. The richer effects show added software cost. Physical GPU smoothness remains unmeasured. The main book/artwork was not removed or simplified to improve SwiftShader timing. Raw intervals, frame distributions, final-pass calls/triangles/textures, post-change geometry counts, active glyph/wake samples, CDP heap/main-thread counters and long tasks are retained in the JSON files. Geometry/particle telemetry was not exported by the older baseline profiler, so unavailable before fields are not invented. GPU resource counts are not memory bytes.\n\n'
oldBundle=json.loads((out/'before-bundle.json').read_text());newBundle=json.loads((out/'after-bundle.json').read_text());oldBytes=sum(oldBundle.values());newBytes=sum(newBundle.values())
text+=f'Production JavaScript totals: {oldBytes:,} bytes before, {newBytes:,} bytes after ({newBytes-oldBytes:+,} bytes). The actual bundle inventories are retained. The principal Three.js chunk remains about 1,015 kB raw / 274 kB gzip.\n\n'
report['bundle']={'beforeBytes':oldBytes,'afterBytes':newBytes,'deltaBytes':newBytes-oldBytes}
text+='## Open the review assets\n\n'
movies=[('desktop-forward-reverse','Desktop forward/reverse walkthrough'),('mobile-forward-reverse','Mobile forward/reverse walkthrough'),('desktop-hero-reveal-and-h1','Desktop hero reveal and H1 reconstruction'),('mobile-hero-reveal-and-h1','Touch hero reveal and H1 reconstruction'),('trails-slow-fast-reverse-decay','Slow/fast/reversed trails and decay'),('trails-rotation','Rotational trails'),('glitter-convergence-hover-dispersion-reconstruction','H2 glitter, hover, dispersion and reconstruction'),('editorial-appearance-disappearance','Editorial body entrances/exits and reversal')]
for name,label in movies:
 assert (out/(name+'.webm')).stat().st_size>1000,name
 text+=f'- [{label}](previews/phase-3d/{name}.webm)\n'
for device in ['desktop','mobile']:
 data=json.loads((out/(device+'-review.json')).read_text());assert not data['errors'],data['errors']
 text+=f'- [{device.title()} original-book close-up](previews/phase-3d/{device}-original-book-closeup.png)\n'
 text+=f'- [{device.title()} calm Preface reader](previews/phase-3d/{device}-preface-reading.png)\n'
text+='\n| Scene | Desktop | Mobile |\n|---|---|---|\n'
for scene in ['arrival','story','human','becoming','preface','author','copy']:
 for device in ['desktop','mobile']:assert (out/(device+'-'+scene+'.png')).is_file()
 text+=f'| {scene} | [View](previews/phase-3d/desktop-{scene}.png) | [View](previews/phase-3d/mobile-{scene}.png) |\n'
text+='\n[Responsive bounds audit](previews/phase-3d/responsive-audit.json) · [Before performance](previews/phase-3d/before-performance.json) · [After performance](previews/phase-3d/after-performance.json) · [Validation](phase-3d-validation.json).\n\nThe review films are silent sampled time-lapses of actual website frames, encoded at 8 FPS. Per-frame capture times and motion diagnostics remain next to each clip; encoded playback rate does not imply live browser performance.\n'
p=root/'docs/phase-3d-review.md';s=p.read_text().split('\n\n## Final measured results')[0];p.write_text(s+text)
validation=root/'docs/phase-3d-validation.json';v=json.loads(validation.read_text());v['performanceSummary']=report;v['creativeReviewAssetsComplete']=True;validation.write_text(json.dumps(v,indent=2)+'\n')
print(json.dumps({'unit':37,'browser':48,'bundle':report['bundle'],'assets':len(movies)},indent=2))
