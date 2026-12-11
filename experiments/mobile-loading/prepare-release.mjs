// Promote the approved preview without overwriting its original source files.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {posix} from 'node:path';
import assert from 'node:assert/strict';

const root=new URL('../../',import.meta.url);
const destination=new URL('tmp/studio-release-20261116/',root);
const read=path=>readFileSync(new URL(path,root));
const remote=JSON.parse(read('tmp/public-main-tree.json').toString().replace(/^\uFEFF/,''));
assert.equal(remote.truncated,false,'Public repository tree must be complete');
const oldHomepage=read('tmp/public-main-index.html').toString();
const verification=oldHomepage.match(/<meta\s+name="google-site-verification"[^>]*>/)?.[0];
assert(verification,'Preserve the current Search Console verification tag');
let homepage=read('studio-loading-preview.html').toString().replace(/\r\n/g,'\n');
homepage=homepage.replace(/<meta\s+name="robots"\s+content="noindex,nofollow">\s*/,'');
homepage=homepage.replace('</head>',verification+'\n</head>');
assert(!/noindex|nofollow/.test(homepage),'Release must be indexable');
assert.equal((homepage.match(/name="google-site-verification"/g)||[]).length,1);
assert(homepage.includes('rel="canonical" href="https://rwezzy.github.io/"'));
assert(homepage.includes('content="index,follow,max-image-preview:large"'));
assert(!homepage.includes('class="s-dock"'),'Do not restore duplicate bottom navigation');
assert(!homepage.includes('js/studio-shell.js?'),'Use the tested new runtime');

const runtime=[
 'js/preview-fast-shell.js','js/preview-fast-scene.js',
 'js/preview-fast-props.js','js/preview-fast-gallery.js',
 'experiments/mobile-loading/loading.css',
 'experiments/mobile-loading/plaque-guide.js',
 'experiments/mobile-loading/deferred-media.js',
 'experiments/mobile-loading/motion.json',
 'experiments/mobile-loading/arm.glb',
];
const payload=new Map([['index.html',Buffer.from(homepage)]]);
for(const path of runtime){
 const bytes=read(path);
 payload.set(path,path.endsWith('.glb')?bytes:Buffer.from(bytes.toString().replace(/\r\n/g,'\n')));
}
const available=new Set([...remote.tree.filter(x=>x.type==='blob').map(x=>x.path),...payload.keys()]);
const references=new Set();
function check(reference,source){
 if(!reference||/^(?:#|[a-z][\w+.-]*:|\/\/)/i.test(reference))return;
 const clean=decodeURIComponent(reference.split(/[?#]/)[0]);
 if(!clean)return;
 const path=posix.normalize(clean.startsWith('/')?clean.slice(1):posix.join(posix.dirname(source),clean));
 assert(!path.startsWith('../'),'Reference escaped site root: '+path);
 assert(available.has(path),'Missing release dependency: '+path+' from '+source);
 references.add(path);
}
for(const match of homepage.matchAll(/(?<![\w-])(?:src|href|poster|data-preview-poster)="([^"]+)"/g))check(match[1],'index.html');
for(const match of homepage.matchAll(/srcset="([^"]+)"/g))for(const candidate of match[1].split(','))check(candidate.trim().split(/\s+/)[0],'index.html');
for(const [path,bytes] of payload)if(path.endsWith('.js')){
 const text=bytes.toString();
 for(const match of text.matchAll(/(?:from\s*|import\s*\(|new URL\s*\(|fetch\s*\()\s*['"]([^'"]+)['"]/g)){
  if(match[1].startsWith('.')||match[1].startsWith('/'))check(match[1],path);
 }
}
mkdirSync(destination,{recursive:true});
const files=[];
for(const [path,bytes] of payload){
 const target=new URL(path,destination);mkdirSync(new URL('./',target),{recursive:true});
 writeFileSync(target,bytes);
 files.push({path,size:bytes.length,sha:createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex'),sha256:createHash('sha256').update(bytes).digest('hex')});
}
const manifest={repository:'rwezzy/rwezzy.github.io',branch:'feat/studio-loading-20261116',baseCommit:'cd14c477ed38c43d2a07a50dbc62d36ad044654b',baseTree:'1271295f50caba399a1016583392aee4a85bf103',files,checkedDependencies:references.size};
writeFileSync(new URL('manifest.json',destination),JSON.stringify(manifest,null,2)+'\n');
// Same root-relative resources as production, served by the existing preview server.
writeFileSync(new URL('studio-release-preview.html',root),homepage);
console.log(JSON.stringify({files:files.map(({path,size})=>({path,size})),bytes:files.reduce((sum,file)=>sum+file.size,0),checkedDependencies:references.size,googleVerificationPreserved:true,indexable:true},null,2));
