import fs from 'node:fs';
const base='experiments/studio-framing/';
let css=fs.readFileSync(base+'dark-glass.css','utf8');
for(const [from,to] of Object.entries({'#b1f56a':'#ff8a2b','#c5fa90':'#ffb16b','#a5e55c':'#ff7a1f','#d0ff9f':'#ffc18b','#e1ffbd':'#ffd4af','#19230f':'#26180e'}))css=css.replaceAll(from,to);
css+='\n/* Orange primary actions, with mint retained on lettering and leaders. */\nhtml[data-theme="dark"] body.studio-site .s-home-description a {color:#ff9b4a!important;}\nhtml[data-theme="dark"] body.studio-site .plaque-guide>svg path {stroke:#8acfb9;}\nhtml[data-theme="dark"] body.studio-site .plaque-guide>svg circle {fill:#b6f3d6;}\n';
css+='\n'+fs.readFileSync(base+'orange-mint-light.css','utf8');
fs.writeFileSync(base+'orange-mint.css',css);
let html=fs.readFileSync('studio-dark-preview.html','utf8').replace('dark-glass.css?v=1','orange-mint.css?v=1').replaceAll('studio-dark-preview.html?mode=','studio-orange-preview.html?mode=');

fs.writeFileSync('studio-orange-preview.html',html);
console.log('Created separate orange and mint preview.');
