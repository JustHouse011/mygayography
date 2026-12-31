from pathlib import Path
import zipfile,hashlib,json,datetime,sys,re
root=Path(__file__).resolve().parent.parent
label=sys.argv[1] if len(sys.argv)>1 else 'recovery'
if not re.fullmatch(r'[a-z0-9-]+',label):raise ValueError('Use a simple lowercase checkpoint label')
dest=root/'.checkpoints';dest.mkdir(exist_ok=True)
name=label+'-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S');archive=dest/(name+'.zip')
excluded={'node_modules','dist','test-results','playwright-report','.checkpoints','.git'}
files=[p for p in root.rglob('*') if p.is_file() and not any(x in excluded for x in p.relative_to(root).parts)]
manifest={str(p.relative_to(root)).replace(chr(92),'/'):hashlib.sha256(p.read_bytes()).hexdigest() for p in files}
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for p in files:z.write(p,p.relative_to(root))
 z.writestr('CHECKPOINT-MANIFEST.json',json.dumps(manifest,indent=2))
with zipfile.ZipFile(archive) as z:
 for path,digest in manifest.items():assert hashlib.sha256(z.read(path)).hexdigest()==digest
record=dict(archive=str(archive),fileCount=len(files),bytes=archive.stat().st_size,sha256=hashlib.sha256(archive.read_bytes()).hexdigest(),verified=True,excluded=sorted(excluded))
(dest/(name+'.json')).write_text(json.dumps(record,indent=2));(root/'docs'/('recovery-'+label+'.json')).write_text(json.dumps(record,indent=2));print(json.dumps(record,indent=2))
