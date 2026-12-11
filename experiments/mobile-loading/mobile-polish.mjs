// Apply only to the generated preview. Production sources remain untouched.
const change=(s,a,b)=>{if(!s.includes(a))throw Error('Missing patch anchor: '+a.slice(0,65));return s.replace(a,b);};
export function layoutScene(scene) {
 // Apply before baking the motion so the cup follows the new physical centres.
 scene=change(scene,'width: 0.145, height: 0.104, thickness: 0.009, radius: 0.37','width: 0.180, height: 0.112, thickness: 0.009, radius: 0.39, angleStart: -80, angleStep: 30, offset: 0.12');
 scene=change(scene,'const angle = THREE.MathUtils.degToRad(-45 + index * 30);','const angle = Math.atan2(homeDirection.x, homeDirection.z) + THREE.MathUtils.degToRad(PLAQUE.angleStart + index * PLAQUE.angleStep);');
 return change(scene,'PLAQUE.radius * c, PLAQUE.radius * s','PLAQUE.radius * c - fs * PLAQUE.offset, PLAQUE.radius * s + fc * PLAQUE.offset');
}
export function polishScene(scene) {
 // Give the individual notepad leaves time to pass over the top binding.
 scene=change(scene,'await tween(620, progress => updateNotebook(progress))','await tween(1050, progress => updateNotebook(progress))');
 scene=change(scene,"else await tween(480, progress => {\r\n        updateNotebook", "else await tween(800, progress => {\r\n        updateNotebook");
 scene=change(scene,'lerp(1.18, 1.15','lerp(1.10, 1.15');
 const start=scene.indexOf('  function drawLabel(title, index) {'),end=scene.indexOf('\n  PAGES.forEach',start);
 if(start<0||end<0)throw Error('Label function missing');
 scene=scene.slice(0,start)+`  function drawLabel(title, index) {
    const label = document.createElement('canvas');
    label.width = 1024; label.height = 637;
    const ctx = label.getContext('2d');
    if (!ctx) throw new Error('The studio could not create its page labels.');
    // Normal title-case type printed on the larger physical plaque.
    // Canvas and plaque share an aspect ratio; glyphs are never stretched.
    ctx.fillStyle = '#c3cec7'; ctx.font = '40px Arial, sans-serif';
    ctx.fillText(String(index + 1).padStart(2, '0'),54,90);
    ctx.fillStyle = '#f5f7f4';
    let size = 200;
    do { ctx.font = '500 '+size+'px Arial, sans-serif'; size -= 2; }
    while (ctx.measureText(title).width > 916 && size > 100);
    const metrics = ctx.measureText(title);
    ctx.textAlign = 'center';
    ctx.fillText(title,512,370+(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2);
    const texture = keepTexture(new THREE.CanvasTexture(label));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(),16);
    return texture;
  }
`+scene.slice(end);
 // Labels now use a system font, so there is no second texture allocation.
 const refresh=scene.indexOf('    // Refresh once custom fonts arrive');
 const ret=scene.indexOf('    return {',refresh);
 if(refresh<0||ret<0)throw Error('Font refresh block missing');
 scene=scene.slice(0,refresh)+scene.slice(ret);
 scene=change(scene,"  let selection = null,", "  let plaqueGuide = null, guideHeight = 1;\n  let selection = null,");
 scene=change(scene,'    width = bounds.width; height = bounds.height;', '    width = bounds.width; height = bounds.height; guideHeight = canvas.parentElement.clientHeight;');
 scene=change(scene,'      renderer.render(scene, camera);',`      renderer.render(scene, camera);
      if (plaqueGuide) {
        const show = phase === 'idle' && !selection && !readerMode;
        const anchors = show && width < 1100 ? plaques.map(plaque => {
          // The guide refers to the resting face, so hovering does not turn a
          // horizontal leader into a moving jog while the plaque lifts.
          const matrix = new THREE.Matrix4().fromArray(plaque.rest).premultiply(robot.matrixWorld);
          const project = (x,y) => {
            const point = new THREE.Vector3(x,y,PLAQUE.thickness/2).applyMatrix4(matrix).project(camera);
            return {x:(point.x+1)*width/2,y:(1-point.y)*height/2};
          };
          const w=PLAQUE.width/2,h=PLAQUE.height/2;
          const corners=[project(-w,-h),project(w,-h),project(w,h),project(-w,h)];
          return {...corners[width<500?1:0],corners};
        }) : [];
        plaqueGuide.update(width,guideHeight,anchors,show);
      }`);
 scene=change(scene,'  function buildStage() {',`  plaqueGuide = createPlaqueGuide(canvas.parentElement, PAGES, {onSelect,onHover:hover});

  function buildStage() {`);
 scene=change(scene,"    canvas.style.cursor = '';", "    plaqueGuide?.dispose();\n    canvas.style.cursor = '';");
 return scene;
}
export function polishGallery(script) {
 script=change(script,'card.append(photograph(item, false)); return card;','card.append(photograph(item, true)); return card;');
 script=change(script,"const galleryCard = button('Open project pictures', 's-portrait-card s-portrait-gallery', '');","const galleryCard = element('div', 's-portrait-card s-portrait-gallery');");
 script=change(script,"galleryLabel.append(element('small', '', 'THE FULL GALLERY'), element('strong', '', 'Project pictures'), element('span', '', 'Open the gallery ↗'));",`const galleryButton = button('Open gallery', 's-portrait-gallery-open');
  galleryButton.setAttribute('aria-haspopup','dialog');
  galleryLabel.append(element('strong', '', 'Open gallery?'), element('span', '', 'Project pictures, people and places.'), galleryButton);`);
 script=change(script,'card.dataset.depth = String(depth); card.disabled = depth !== 0;',`card.dataset.depth = String(depth); card.inert = depth !== 0;
      if (index < portraitItems.length) card.disabled = depth !== 0;
      else galleryButton.disabled = depth !== 0;`);
 script=change(script,"hint.textContent = current === portraitItems.length ? 'Projects, people and the days around them.' : 'Click a portrait to turn the next card.';",`hint.textContent = current === portraitItems.length ? 'Use the button to explore the full gallery.' : current === portraitItems.length - 1 ? 'Next: the gallery card.' : 'Click a portrait to turn the next card.';`);
 script=change(script,'restoreFocus = document.activeElement === old','restoreFocus = old === document.activeElement || old.contains(document.activeElement)');
 script=change(script,'if (restoreFocus) cards[current].focus({ preventScroll: true });','if (restoreFocus) (current === portraitItems.length ? galleryButton : cards[current]).focus({ preventScroll: true });');
 script=change(script,"  cards.forEach((card, index) => {\r\n    card.addEventListener('click'", "  cards.slice(0, portraitItems.length).forEach(card => {\r\n    card.addEventListener('click'");
 script=change(script,'      if (index === portraitItems.length) openGallery(card);\r\n      else advance();','      advance();');
 script=change(script,"  previous.addEventListener('click', () => advance(-1));",`  galleryButton.addEventListener('click', event => {
    if (event.detail && performance.now() < ignoreClick) return;
    openGallery(galleryButton);
  });
  previous.addEventListener('click', () => advance(-1));`);
 return script;
}
export function polishShell(shell) {
 shell=change(shell,"  const reduced = matchMedia",`  const header = document.querySelector('.s-header');
  new ResizeObserver(() => document.documentElement.style.setProperty('--preview-header-height', header.offsetHeight+'px')).observe(header);
  const mobile = matchMedia('(max-width: 700px)');
  function scrollToDesk() {
    if (!mobile.matches) { window.scrollTo({top:0,behavior:'instant'}); return; }
    window.scrollTo({top:Math.max(0,window.scrollY+stage.getBoundingClientRect().top-16),behavior:'instant'});
  }
  const reduced = matchMedia`);
 shell=change(shell,'    const to = stage.getBoundingClientRect();',`    if (!presenting && mobile.matches) scrollToDesk();
    const to = stage.getBoundingClientRect();`);
 shell=change(shell,'    const req = { ...resolve(hash), instant };',`    const req = { ...resolve(hash), instant };
    req.desk = req.view === 'home' && (['desk','#desk'].includes(hash) || current !== 'home' || held);`);
 shell=change(shell,"req.view === 'home' ? '#top'", "req.view === 'home' ? (req.desk ? '#desk' : '#top')");
 shell=change(shell,'  function scrollTarget(req) {',`  function scrollTarget(req) {
    if (req.view === 'home' && req.desk) { scrollToDesk(); return; }`);
 shell=change(shell,"current = 'home'; window.scrollTo({ top: 0, behavior: 'instant' });",`current = 'home';
          if (req.view !== 'home') window.scrollTo({top:0,behavior:'instant'});`);
 shell=change(shell,"          document.querySelector('.s-brand').focus({ preventScroll: true });",`          scrollTarget(req);
          const destination = req.desk && mobile.matches ? stage : document.querySelector('.s-brand');
          destination.setAttribute('tabindex','-1'); destination.focus({preventScroll:true});`);
 shell=change(shell,"button.hasAttribute('data-home') ? 'top'", "button.hasAttribute('data-home') ? (button.classList.contains('s-back') ? 'desk' : 'top')");
 shell=change(shell,"if (hash !== 'top' && resolve(hash).view === 'home') return;", "if (!['top','desk','#top','#desk'].includes(hash) && resolve(hash).view === 'home') return;");
 shell=change(shell,"if (inspectionId || inspectionTask) closeInspector(); else navigate('top');", "if (inspectionId || inspectionTask) closeInspector(); else navigate('desk');");
 shell=change(shell,"      if (restoreFocus && opener?.isConnected", "      scrollToDesk();\n      if (restoreFocus && opener?.isConnected");
 shell=change(shell,"if (location.hash && !['#top', '#home', '#desk'].includes(location.hash))", "if (location.hash && !['#top', '#home'].includes(location.hash))");
 return shell;
}
