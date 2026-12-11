import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const root=new URL('../../',import.meta.url);
const release=new URL('tmp/studio-release-20261116/',root);
const json=url=>JSON.parse(readFileSync(url,'utf8').replace(/^\uFEFF/,''));
const manifest=json(new URL('manifest.json',release));
const before=json(new URL('tmp/notepad-source-before.json',root));
for(const [path,hash] of Object.entries(before)) {
  assert.equal(createHash('sha256').update(readFileSync(new URL(path,root))).digest('hex'),hash,'Original source changed: '+path);
}
const tree=[];
for(const file of manifest.files) {
  const bytes=readFileSync(new URL(file.path,release));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),file.sha256,'Staged release changed: '+file.path);
  if(file.path.endsWith('.glb')) {
    writeFileSync(new URL('binary-blob-input.json',release),JSON.stringify({content:bytes.toString('base64'),encoding:'base64'}));
    tree.push({path:file.path,mode:'100644',type:'blob',sha:file.sha});
  } else tree.push({path:file.path,mode:'100644',type:'blob',content:bytes.toString('utf8')});
}
writeFileSync(new URL('tree-input.json',release),JSON.stringify({base_tree:manifest.baseTree,tree}));
console.log(JSON.stringify({files:tree.length,originalSourcesUnchanged:Object.keys(before).length,expectedBinarySha:manifest.files.find(x=>x.path.endsWith('.glb')).sha}));
const remotePath=new URL('remote-tree.json',release);
if(existsSync(remotePath)) {
  const remote=json(remotePath);
  assert.equal(remote.truncated,false);
  const actual=new Map(remote.tree.filter(x=>x.type==='blob').map(x=>[x.path,x.sha]));
  const intended=new Map(manifest.files.map(x=>[x.path,x.sha]));
  for(const file of manifest.files) assert.equal(actual.get(file.path),file.sha,'Uploaded bytes differ: '+file.path);
  const old=json(new URL('tmp/public-main-tree.json',root));
  for(const file of old.tree.filter(x=>x.type==='blob'&&!intended.has(x.path))) assert.equal(actual.get(file.path),file.sha,'Unrelated public file changed: '+file.path);
  writeFileSync(new URL('commit-input.json',release),JSON.stringify({message:'Improve studio loading, mobile navigation, plaque labels and contact notepad',tree:remote.sha,parents:[manifest.baseCommit]}));
  console.log('Verified uploaded hashes and preservation of every unrelated public file.');
}
