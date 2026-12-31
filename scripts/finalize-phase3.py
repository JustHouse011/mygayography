from pathlib import Path
import json
root=Path(__file__).resolve().parent.parent
out=root/'docs/previews/phase-3'
for name in ['desktop-forward-reverse.webm','mobile-forward-reverse.webm','glitter-convergence-hover-dispersion-reconstruction.webm']:
 assert (out/name).stat().st_size>1000,name
for device in ['desktop','mobile']:
 r=json.loads((out/(device+'-review.json')).read_text());assert not r['errors'],r['errors']
 for scene in ['arrival','story','human','becoming','preface','author','copy']:assert (out/(device+'-'+scene+'.png')).is_file()
r=json.loads((out/'integrated-human-profile.json').read_text())
text='\n\n## Final software-rendered performance observation\n\n'
text+=f"The integrated HUMAN scene recorded {r['frames']} rendered frames over {r['elapsedMs']/1000:.2f} seconds: **{r['averageFPS']:.2f} FPS average**, **{r['medianFPS']:.2f} FPS median**, **{r['frameTimeMs']['p95']:.2f} ms p95 frame time**. The browser explicitly reports **{r['renderer']['classification']}** rendering ({r['renderer']['unmaskedRenderer']}). Active DPR was {r['dpr']['mean']:.2f}, quality tier `{r['quality']}`. Final-pass counts averaged {r['drawCalls']['mean']:.0f} calls, {r['triangles']['mean']:.0f} triangles and {r['textureCount']['mean']:.0f} textures.\n\n"
text+='The complete frame-time distribution and individual frame intervals are retained in `integrated-human-profile.json`. The earlier 2.84 FPS / 534 ms p95 sample is retained separately as `integrated-human-profile-initial.json`. Software timing varies with host load and does not establish physical GPU performance. No approved creative elements were removed to improve SwiftShader results.\n\n'
text+='## Open the final review assets\n\n'
text+='- [Desktop forward/reverse walkthrough](previews/phase-3/desktop-forward-reverse.webm)\n- [Mobile forward/reverse walkthrough](previews/phase-3/mobile-forward-reverse.webm)\n- [Glitter convergence, hover, dispersion and reconstruction](previews/phase-3/glitter-convergence-hover-dispersion-reconstruction.webm)\n- [Inter Black hero](previews/phase-3/desktop-arrival.png)\n- [HUMAN close-up](previews/phase-3/desktop-human.png)\n- [Transparent author composition](previews/phase-3/desktop-author.png)\n- [Responsive bounds audit](previews/phase-3/responsive-audit.json)\n- [Actual performance sample](previews/phase-3/integrated-human-profile.json)\n- [Validation record](phase-3-validation.json)\n\n'
text+='| Scene | Desktop | Mobile |\n|---|---|---|\n'
for scene,label in [('arrival','Hero'),('story','Story'),('human','HUMAN'),('becoming','Becoming'),('preface','Preface'),('author','Author'),('copy','Book')]:text+=f'| {label} | [View](previews/phase-3/desktop-{scene}.png) | [View](previews/phase-3/mobile-{scene}.png) |\n'
p=root/'docs/phase-3-review.md';s=p.read_text();s=s.split('\n\n## Final software-rendered performance observation')[0];p.write_text(s+text)
validation=root/'docs/phase-3-validation.json';v=json.loads(validation.read_text());v['performance']={k:r[k] for k in ['frames','elapsedMs','averageFPS','medianFPS','frameTimeMs','drawCalls','triangles','textureCount','dpr','quality']};v['performance']['rendererClassification']=r['renderer']['classification'];v['reviewCapturesComplete']=True;validation.write_text(json.dumps(v,indent=2)+'\n')
print(json.dumps(v['performance'],indent=2))
