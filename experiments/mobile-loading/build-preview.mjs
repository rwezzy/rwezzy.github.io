// Isolated preview: the live HTML, JS, CSS and original assets stay untouched.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {layoutScene,polishScene,polishShell,polishGallery} from './mobile-polish.mjs';
import {polishContactProps} from './contact-notebook.mjs';
import {prepareJointPath} from '../../js/studio-motion.js';
import {inverse,multiply,pose} from '../../js/den/lite6.js';
const root=new URL('../../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const write=(p,s)=>writeFileSync(new URL(p,root),s);
const previewVersion=createHash('sha256').update(read('experiments/mobile-loading/mobile-polish.mjs')+read('experiments/mobile-loading/loading.css')+read('experiments/mobile-loading/build-preview.mjs')+read('experiments/mobile-loading/plaque-guide.js')+read('experiments/mobile-loading/contact-notebook.mjs')).digest('hex').slice(0,10);
let scene=layoutScene(read('js/studio-scene.js'));
const names=['PLAQUE','INITIAL_JOINTS','REST','DISPLAY','ATTACH'];
const declarations=names.map(n=>scene.match(new RegExp(`const ${n} = [\\s\\S]*?;`))[0]).join('\n');
const config=runInNewContext(`${declarations}\n({${names.join(',')}})`,{pose,Float64Array});
const rest=inverse(config.REST,Array.from(config.INITIAL_JOINTS),{iterations:220});
if(!rest.ok)throw Error('Rest pose failed');
const above=(m,h)=>{const x=m.slice();x[14]+=h;return x;};
const facing=Math.atan2(.57,1.04),fs=Math.sin(facing),fc=Math.cos(facing);
const paths=['projects','research','background','beyond'].map((id,i)=>{
 const angle=facing+(config.PLAQUE.angleStart+i*config.PLAQUE.angleStep)*Math.PI/180;
 const m=new Float64Array([-fs,fc,0,0,-fc,-fs,0,0,0,0,1,0,config.PLAQUE.radius*Math.cos(angle)-fs*config.PLAQUE.offset,config.PLAQUE.radius*Math.sin(angle)+fc*config.PLAQUE.offset,.006+config.PLAQUE.thickness/2,1]);
 const contact=multiply(m,config.ATTACH);
 const approach=prepareJointPath([above(contact,.1),contact],rest.q);
 const raise=prepareJointPath([above(contact,.08),above(contact,.15),config.DISPLAY],approach.end);
 return {id,approach,raise};
});
write('experiments/mobile-loading/motion.json',JSON.stringify({rest:rest.q,paths}));
const replace=(s,a,b)=>{if(!s.includes(a))throw Error(`Missing source: ${a.slice(0,70)}`);return s.replace(a,b);};
let props=read('js/studio-props.js');
const shoeStart=props.indexOf('  // ---------------------------------------------------------- running shoes');
const laptopStart=props.indexOf('  // ---------------------------------------------------------------- laptop');
if(shoeStart<0||laptopStart<0)throw Error('Prop boundaries missing');
props=props.slice(0,shoeStart)+props.slice(laptopStart);
const photosStart=props.indexOf('  const localPhoto ='),feetStart=props.indexOf('  // Red folded-metal feet',photosStart);
props=props.slice(0,photosStart)+`  const monogram = canvasMap(512, 700, (ctx,w,h) => {
    ctx.fillStyle = '#faf9f5'; ctx.fillRect(0,0,w,h);
    ctx.fillStyle = '#292d25'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 180px Arial, sans-serif'; ctx.fillText('kr.',w/2,h*.43);
    ctx.fillStyle = '#5e6855'; ctx.font = '20px Arial, sans-serif';
    ctx.fillText('About / photos',w/2,h*.78);
  });
  const gallery = pageHit(plane(.183,.250,basic({map:monogram}),frameFace),'about');
  gallery.position.z = .0066;
`+props.slice(feetStart);
const portraitStart=props.indexOf('  const portraitReady ='),bookStart=props.indexOf('  // ------------------------------------------------------------ Contact book',portraitStart);
props=props.slice(0,portraitStart)+props.slice(bookStart);
props=props.replace(/^    hobbies:.*\r?\n/m,'').replace(/^    targets.hobbies.*\r?\n/gm,'');
props=replace(props,'[laptopReady, portraitReady, carrierReady, omniReady]','[laptopReady, carrierReady, omniReady]');
props=replace(props,"['laptop screen', 'portrait', 'SoundScope carrier', 'OmniRing']","['laptop screen', 'SoundScope carrier', 'OmniRing']");
props=replace(props,"frame.name = 'About — red photo wall'","frame.name = 'About / photos — olive kr. frame'");
props=replace(props,"material('#bd2036', { roughness: .38, metalness: .3 })","material('#647c46', { roughness: .45, metalness: .2 })");
props=replace(props,'frame.position.set(-.66, 0, -.035)','frame.position.set(-.60, 0, -.035)');
props=replace(props,'frameFace.position.set(0, .165, 0)','frameFace.position.set(0, .148, 0)');
props=replace(props,'box(.366, .318, .012, .003)','box(.215, .285, .012, .003)');
props=replace(props,'plane(.350, .302,','plane(.199, .269,');
props=replace(props,'[-.125, .125]','[-.065, .065]');
props=replace(props,'[x, .182, -.018], [x, .004, -.090]','[x, .160, -.018], [x, .004, -.075]');
props=replace(props,'width: .366, height: .318','width: .215, height: .285');
// Leave a physical gap around the arc's rightmost plaque.
props=polishContactProps(props);
props=replace(props,'omni.position.set(.34, .004, .025)','omni.position.set(.34, .004, -.025)');
write('js/preview-fast-props.js',props);
scene=`import {createPlaqueGuide} from '../experiments/mobile-loading/plaque-guide.js?v=${previewVersion}';\n`+replace(scene,"./studio-props.js?v=shoes7","./preview-fast-props.js?v="+previewVersion);
scene=replace(scene,'1.62 * edgeMargin','1.42 * edgeMargin');
scene=replace(scene,'new THREE.Vector3(-0.14, 0.19, 0.03)','new THREE.Vector3(-0.04, 0.19, 0.03)');
scene=replace(scene,"import { STLLoader } from 'three/addons/loaders/STLLoader.js';","import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';");
scene=scene.replace(/\/\/ STL coordinates[\s\S]*?\/\*\*/, '/**');
// Start downloads before stage geometry and shaders are built. Handle rejection immediately.
scene=replace(scene,"  const reduceMotion = matchMedia",`  const startup = Promise.all([
    new GLTFLoader().loadAsync(new URL('../experiments/mobile-loading/arm.glb', import.meta.url).href),
    fetch(new URL('../experiments/mobile-loading/motion.json', import.meta.url)).then(r => { if (!r.ok) throw Error('Motion data unavailable'); return r.json(); })
  ]);
  startup.catch(() => {});
  const reduceMotion = matchMedia`);
scene=scene.replace(/  \/\/ Wait briefly for the actual label font[\s\S]*?  function drawLabel/, '  // Refresh label fonts later; do not hold up model requests.\n  function drawLabel');
const start=scene.indexOf('  async function buildArm() {'),end=scene.indexOf('\n  function tween(',start);
if(start<0||end<0)throw Error('Arm builder missing');
scene=scene.slice(0,start)+`  async function buildArm() {
    const [gltf] = await startup;
    const names = ['link_base','link1','link2','link3','link4','link5','link6','vacuum_gripper_lite'];
    names.forEach((name,index) => {
      const source = gltf.scene.getObjectByName(name);
      if (!source?.isMesh) throw Error('Missing arm link: '+name);
      keepGeometry(source.geometry);
      source.material.dispose();
      const mesh = new THREE.Mesh(source.geometry, [1,6,7].includes(index) ? charcoal : white);
      mesh.matrixAutoUpdate = false; mesh.castShadow = true; mesh.receiveShadow = true;
      links.push(mesh); robot.add(mesh);
    });
  }
`+scene.slice(end);
const a=scene.indexOf('    const rest = inverse(REST'),b=scene.indexOf('    const assets = await Promise.allSettled',a);
if(a<0||b<0)throw Error('Motion setup missing');
scene=scene.slice(0,a)+`    const [, baked] = await startup;
    restJoints = baked.rest.slice(); joints = baked.rest.slice();
    const armReady = buildArm();
    plaques.forEach(plaque => {
      const path = baked.paths.find(p => p.id === plaque.id);
      if (!path) throw Error('Missing plaque motion');
      plaque.motion = {approach:path.approach,raise:path.raise};
    });
`+scene.slice(b);
write('js/preview-fast-scene.js',polishScene(scene));
let shell=read('js/studio-shell.js');
shell=replace(shell,"./studio-scene.js?v=framing8","./preview-fast-scene.js?v="+previewVersion);
shell=replace(shell,"status.textContent = 'Choose a section below';","status.textContent = 'Use the navigation above to explore';");
write('js/preview-fast-shell.js',polishShell(shell));
write('js/preview-fast-gallery.js',polishGallery(read('js/studio-gallery.js')));
let html=read('index.html');
html=replace(html,'js/studio-shell.js?v=panes1','js/preview-fast-shell.js?v='+previewVersion);
html=replace(html,'running shoes for hobbies, the red photo wall for About','the red flip notebook for Contact, the kr. frame for About and photos');
html=replace(html,'js/studio-gallery.js?v=reads3','js/preview-fast-gallery.js?v='+previewVersion);
html=replace(html,'<img src="assets/personal/keith-portrait.webp"','<img loading="lazy" src="assets/personal/keith-portrait.webp"');
// preload="none" does not defer video poster images. Hidden sections should not
// compete with the desk for these downloads on the first visit.
html=html.replace(/(<video\b[^>]*?)\bposter="([^"]+)"/g,'$1data-preview-poster="$2"');
html=replace(html,'</body>','<script src="experiments/mobile-loading/deferred-media.js" defer></script></body>');
html=replace(html,'</head>','<link rel="stylesheet" href="experiments/mobile-loading/loading.css?v='+previewVersion+'">\n<meta name="robots" content="noindex,nofollow">\n</head>');
html=replace(html,'<div class="s-scene-wrap" id="s-scene-wrap">',`<div class="s-scene-wrap" id="s-scene-wrap">
   <div class="desk-loading" role="status" aria-live="polite">
    <span class="desk-loading-ring" aria-hidden="true"></span>
    <strong>Loading the interactive desk</strong>
    <span>You’ll be able to tap the objects to explore.</span>
    <a href="#projects">Explore my projects while it loads ↗</a>
   </div>`);
write('studio-loading-preview.html',html);
const hashes=Object.fromEntries(['index.html','js/studio-shell.js','js/studio-scene.js','js/studio-props.js','css/studio.css'].map(p=>[p,createHash('sha256').update(readFileSync(new URL(p,root))).digest('hex')]));
write('experiments/mobile-loading/source-hashes.json',JSON.stringify(hashes,null,2));
console.log('Created studio-loading-preview.html. Original website files unchanged.');
