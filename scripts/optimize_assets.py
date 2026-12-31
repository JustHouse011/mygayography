from PIL import Image
from pathlib import Path
import hashlib,json,shutil
root=Path(__file__).resolve().parent.parent
entries=[]
for source,target,folder in [('My Gayography.png','my-gayography-cover','book'),('Playful Chainmail Portrait with Chrome Hoops.png','thami-dish-chainmail-portrait','portraits')]:
 p=root/source; original=root/'src/assets'/folder/(target+'.png');original.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,original)
 image=Image.open(p);out=root/'public/assets'/folder/(target+'.webp');out.parent.mkdir(parents=True,exist_ok=True);image.save(out,'WEBP',lossless=True,method=6)
 assert image.convert('RGBA').tobytes()==Image.open(out).convert('RGBA').tobytes()
 entries.append(dict(source=source,original=str(original.relative_to(root)),derivative=str(out.relative_to(root)),width=image.width,height=image.height,sourceBytes=p.stat().st_size,derivativeBytes=out.stat().st_size,sourceSha256=hashlib.sha256(p.read_bytes()).hexdigest(),losslessPixelMatch=True))
(root/'docs/assets-phase-2a.json').write_text(json.dumps(entries,indent=2))
print(json.dumps(entries,indent=2))
