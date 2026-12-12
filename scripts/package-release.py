from pathlib import Path
import tarfile,hashlib,json
root=Path(__file__).resolve().parents[1];out=root/'.local';out.mkdir(exist_ok=True)
files=['server.mjs','backend','dist','package.json','package-lock.json','deploy','.env.example']
with tarfile.open(out/'soller-release.tar.gz','w:gz') as archive:
 for name in files:archive.add(root/name,arcname=name)
sha=hashlib.sha256((out/'soller-release.tar.gz').read_bytes()).hexdigest();(out/'release-manifest.json').write_text(json.dumps({'archive':'soller-release.tar.gz','sha256':sha,'secretsIncluded':False},indent=2))
print('Release archive ready; SHA256',sha)
