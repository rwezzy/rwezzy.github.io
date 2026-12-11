// Plays the rendered Lite 6 clips: putting a tile back zooms out, picking the next one zooms in once it's raised.
// Clips, stills and joint angles come from portfolio-render (Blender, driven by js/den/lite6.js).
const $ = selector => document.querySelector(selector);
const FRAME = { w: 1600, h: 900 };
const PAGES = ['about', 'projects', 'research', 'path', 'beyond', 'contact'];
const TITLES = { about: 'About', projects: 'Projects', research: 'Research', path: 'Path', beyond: 'Beyond', contact: 'Contact' };
const CUP_RADIUS = 0.075;                 // clear circle over the suction cup, as a fraction of the frame width
const desk = $('#desk'), stage = $('#desk-stage'), still = $('#desk-still'), video = $('#desk-video');
const sheet = $('#desk-sheet'), inner = $('#desk-sheet-inner'), pendant = $('.desk-pendant');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

let motion = null, current = null, busy = false, queued = null;
const clips = new Map();                    // name -> object URL (or the plain URL while loading)

// ------------------------------------------------------------------ loading
async function load(name) {
  if (clips.has(name)) return clips.get(name);
  const promise = fetch(`desk/clips/${name}.mp4`).then(r => r.blob()).then(blob => URL.createObjectURL(blob));
  clips.set(name, promise);
  return promise;
}
function preloadImage(src) { const image = new Image(); image.src = src; return image.decode().catch(() => {}); }

// ------------------------------------------------------------------ geometry
// Where the 16:9 frame lands on screen with object-fit: cover.
function frameBox() {
  const rect = stage.getBoundingClientRect(), scale = Math.max(rect.width / FRAME.w, rect.height / FRAME.h);
  const w = FRAME.w * scale, h = FRAME.h * scale;
  return { x: rect.left + (rect.width - w) / 2, y: rect.top + (rect.height - h) / 2, w, h, rect };
}
function drawHotspots() {
  const svg = $('#desk-hotspots'), box = frameBox();
  svg.setAttribute('viewBox', `0 0 ${box.rect.width} ${box.rect.height}`);
  svg.replaceChildren(...motion.hotspots.map(({ page, corners }) => {
    const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    polygon.setAttribute('points', corners.map(c => `${box.x - box.rect.left + c.x * box.w},${box.y - box.rect.top + c.y * box.h}`).join(' '));
    polygon.dataset.page = page;
    polygon.addEventListener('click', () => show(page));
    polygon.addEventListener('pointerenter', event => tip(TITLES[page], event));
    polygon.addEventListener('pointermove', event => tip(TITLES[page], event));
    polygon.addEventListener('pointerleave', () => tip(null));
    return polygon;
  }));
}
function placeCup() {
  const box = frameBox();
  desk.style.setProperty('--cup-x', `${box.x + box.w / 2}px`);
  desk.style.setProperty('--cup-y', `${box.y + box.h / 2}px`);
  desk.style.setProperty('--cup-r', `${CUP_RADIUS * box.w}px`);
}
function tip(text, event) {
  const el = $('#desk-tip');
  el.hidden = !text;
  if (text) { el.textContent = text; el.style.left = `${event.clientX}px`; el.style.top = `${event.clientY}px`; }
}

// ------------------------------------------------------------------ pendant
const jointCells = [...'123456'].map(n => addRow(`J${n}`)), tcpCells = ['X', 'Y', 'Z'].map(addRow);
function addRow(label) { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = label; $('#desk-joints').append(dt, dd); return dd; }
function showJoints(sample) {
  if (!sample) return;
  sample.slice(0, 6).forEach((v, i) => { jointCells[i].textContent = `${(v * 180 / Math.PI).toFixed(1)}°`; });
  sample.slice(6).forEach((v, i) => { tcpCells[i].textContent = `${Math.round(v * 1000)} mm`; });
}
function setState(state) {
  pendant.dataset.state = state;
  $('#desk-state').textContent = state === 'holding' ? 'suction on · holding' : state;
}

// ------------------------------------------------------------------ playback
async function play(name) {
  const url = await load(name), frames = motion.motion[name];
  video.src = url;
  await new Promise(resolve => video.addEventListener('loadeddata', resolve, { once: true }));
  setState('moving');
  const done = new Promise(resolve => video.addEventListener('ended', resolve, { once: true }));
  const playing = video.play();
  video.classList.add('is-playing');
  let raf = 0;
  const follow = () => { showJoints(frames[Math.min(frames.length - 1, Math.floor(video.currentTime * motion.fps))]); raf = requestAnimationFrame(follow); };
  follow();
  await playing.catch(() => {});
  await done;
  cancelAnimationFrame(raf);
  showJoints(frames[frames.length - 1]);
}
async function settle(src) {
  await preloadImage(src);
  still.src = src;
  await still.decode().catch(() => {});
  video.classList.remove('is-playing');
}

async function show(page) {
  if (busy) { queued = page; return; }
  if (page === current || (page === 'desk' && !current)) return;
  busy = true; desk.classList.add('is-busy'); tip(null); closeSheet(); parallax(0, 0);
  if (current) {
    if (reduceMotion) await settle('desk/stills/rest.jpg');
    else { await play(`return_${current}`); await settle('desk/stills/rest.jpg'); }
    current = null;
  }
  if (page !== 'desk') {
    if (!reduceMotion) await play(`pick_${page}`);
    await settle(`desk/stills/held_${page}.jpg`);
    current = page; setState('holding'); openSheet(page);
    if (location.hash !== `#${page}`) history.replaceState(null, '', `#${page}`);
  } else {
    setState('idle');
    if (location.hash) history.replaceState(null, '', location.pathname);
  }
  markDock(current);
  busy = false; desk.classList.remove('is-busy');
  if (queued) { const next = queued; queued = null; show(next); }
}

function openSheet(page) {
  inner.replaceChildren($(`#page-${page}`).content.cloneNode(true));
  inner.scrollTop = 0; placeCup();
  sheet.hidden = false; desk.classList.add('is-reading');
  requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('is-open')));
  inner.focus({ preventScroll: true });
}
function closeSheet() {
  sheet.classList.remove('is-open'); desk.classList.remove('is-reading');
  setTimeout(() => { if (!sheet.classList.contains('is-open')) sheet.hidden = true; }, 350);
}
function markDock(page) {
  document.querySelectorAll('.desk-dock [data-page]').forEach(button => {
    if (button.dataset.page === 'desk') button.hidden = !page;
    else button.setAttribute('aria-current', String(button.dataset.page === page));
  });
}

// ------------------------------------------------------------------ interaction
function parallax(x, y) { stage.style.transform = reduceMotion ? '' : `translate(${x * -12}px, ${y * -8}px) scale(1.012)`; }
addEventListener('pointermove', event => {
  if (busy || current) return;
  parallax(event.clientX / innerWidth - 0.5, event.clientY / innerHeight - 0.5);
});
document.querySelectorAll('.desk-dock [data-page]').forEach(button => button.addEventListener('click', () => show(button.dataset.page)));
addEventListener('keydown', event => {
  if (event.key === 'Escape') show('desk');
  const index = Number(event.key) - 1;
  if (index >= 0 && index < PAGES.length) show(PAGES[index]);
});
addEventListener('hashchange', () => { const page = location.hash.slice(1); if (PAGES.includes(page)) show(page); });
addEventListener('resize', () => { drawHotspots(); placeCup(); });

async function start() {
  motion = await (await fetch('desk/motion.json')).json();
  showJoints(motion.motion.rest[0]); setState('idle');
  drawHotspots(); placeCup();
  // Fetch the picks first, then the put-backs and the held stills.
  for (const page of PAGES) load(`pick_${page}`);
  for (const page of PAGES) { load(`return_${page}`); preloadImage(`desk/stills/held_${page}.jpg`); }
  const linked = location.hash.slice(1);
  if (PAGES.includes(linked)) show(linked);
}
start().catch(error => console.error('desk failed to start', error));
