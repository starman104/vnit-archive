// the ball cursor until everything on screen has arrived
document.documentElement.classList.add('booting');
addEventListener('load', () => document.documentElement.classList.remove('booting'));

// The site's own folder. Pinned down first, so files are still found after the address changes to a sub-folder.
const online = location.protocol.startsWith('http');
const ROOT_URL = new URL('./', document.baseURI).href;
(document.querySelector('base') || document.head.appendChild(document.createElement('base'))).href = ROOT_URL;

const $ = s => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/* ---------- layout: elements scale together, the main window fills the screen ---------- */
const MARGIN = 28, SIDEBAR = 296, TITLE = 78;
let scale = 1, W = 0, H = 0;
function fit() {
  scale = Math.min(innerWidth / 1750, innerHeight / 1100);
  W = innerWidth / scale; H = innerHeight / scale;
  Object.assign($('#stage').style, { width: W + 'px', height: H + 'px', transform: `scale(${scale})` });
}
fit();
// the area right of the sidebar, where windows open and maximise to
const area = () => ({ left: MARGIN + SIDEBAR, top: MARGIN + TITLE, width: W - 2 * MARGIN - SIDEBAR, height: H - 2 * MARGIN - TITLE });

/* ---------- tree helpers. A path is an array of names below Home ---------- */
const nodeAt = path => path.reduce((n, name) => n.c.find(c => c.n === name), SITE);
const fileName = n => n.replace(':', ' -');
const pageUrl = path => (path.length ? ['Home', ...path] : ['Home']).map(s => encodeURIComponent(fileName(s))).join('/') + '.page';

/* ---------- finder state and history ---------- */
let path = [], history_ = [[]], at = 0;
let selected = null;                 // path string of the selected item

function go(next) {
  if (next.join('/') !== path.join('/')) {
    history_ = history_.slice(0, at + 1); history_.push(next); at++;
    path = next; selected = null;
  }
  render();
}
function step(d) { if (history_[at + d]) { at += d; path = history_[at]; selected = null; render(); } }
const open = (node, p) => node.d ? go(p) : openPage(p);

/* ---------- sidebar ---------- */
const sidebar = $('#sidebar');
// [name, sidebar icon in Assets/Sidebar, label]. Until an icon file exists, a stand-in is shown.
[['Home', 'home'], ['The Institute', 'institute'], ['Academics', 'academics'], ['Research', 'research'],
 ['Campus Facilities', 'campus'], ['Students Corner', 'students', 'Student Corner'], ['Admissions', 'admissions'],
 ['International Engagement', 'international'], ['Quick Links', 'quick-links'], ['Donate', 'donate'],
 ['Global Alumni Meet', 'alumni'], ['Contact Us', 'contact']]
.forEach(([name, icon, label]) => {
  if (name === 'Global Alumni Meet') sidebar.append(el('hr'));
  const b = el('button'), img = new Image(), top = SITE.c.find(c => c.n === name);
  img.alt = '';
  img.onerror = () => { img.onerror = null; img.src = name === 'Home' ? 'Assets/Icon.png' : top && top.d ? 'Assets/Folder.png' : 'Assets/Page.png'; };
  img.src = `Assets/Sidebar/${icon}.png`;
  b.append(img, el('span', '', label || name));
  b.dataset.name = name;
  b.onclick = () => {
    if (name === 'Home') { deactivate(); go([]); return; }
    if (top.d) { deactivate(); go([name]); } else openPage([name]);
  };
  sidebar.append(b);
});

// your traffic lights, used as soon as they are in Assets/Lights
['close', 'maximize'].forEach(kind => ['', '-hover', '-pressed'].forEach(state => {
  const img = new Image();
  img.onload = () => {
    document.documentElement.style.setProperty(`--${kind}${state}`, `url("${img.src}")`);
    if (!state) document.documentElement.classList.add('own-' + kind);
  };
  img.src = `Assets/Lights/${kind}${state}.png`;
}));

// your inactive button, from Assets/Lights or else Assets
(function off(paths) {
  const img = new Image();
  img.onload = () => document.documentElement.style.setProperty('--light-off', `url("${img.src}")`);
  img.onerror = () => { if (paths.length) off(paths); };
  img.src = paths.shift();
})(['Assets/Lights/bubble_off.png', 'Assets/bubble_off.png']);

/* ---------- icon and list views ---------- */
const KIND = { folder: 'Folder', page: 'Page', drive: 'Google Drive', ext: 'Web Link' };
const kindOf = node => node.d ? 'folder' : node.k || 'page';
// each icon takes the first file that exists, so the list can fall back to the large one
[['folder', 'Folder'], ['page', 'Page'], ['drive', 'drive-icon', 'Page'], ['ext', 'external-icon', 'Page'],
 ['folder-list', 'Folder-list', 'Folder'], ['page-list', 'page-list', 'Page'], ['drive-list', 'drive-list', 'drive-icon', 'Page'], ['ext-list', 'external-list', 'external-icon', 'Page']]
.forEach(([name, ...files]) => {
  const img = new Image();
  img.onload = () => document.documentElement.style.setProperty('--i-' + name, `url("${img.src}")`);
  img.onerror = () => { if (files.length) img.src = `Assets/${files.shift()}.png`; };
  img.onerror();
});

let view = 'icon', sort = null;
try { view = localStorage.getItem('view') || view; } catch { /* storage can be blocked */ }
const expanded = new Set();
function setView(v) {
  view = v;
  try { localStorage.setItem('view', v); } catch { /* fine without it */ }
  render();
}
$('#view-icon').onclick = () => setView('icon');
$('#view-list').onclick = () => setView('list');

function iconView() {
  const grid = el('div', 'grid');
  nodeAt(path).c.forEach(node => {
    const item = el('div', 'item ' + (node.d ? 'folder' : 'page ' + (node.k || '')));
    item.append(el('div', 'ic'), el('span', '', node.n));
    bindItem(item, node, [...path, node.n]);
    grid.append(item);
  });
  return grid;
}

function listView() {
  const head = el('div', 'lhead'), rows = el('div', 'lrows');
  for (const [field, label] of [['name', 'Name'], ['kind', 'Kind']]) {
    const b = el('button', sort?.field === field ? 'sorted' + (sort.up ? '' : ' down') : '', label);
    b.onclick = () => { sort = { field, up: sort?.field === field ? !sort.up : true }; render(); };
    head.append(b);
  }
  const value = n => sort.field === 'name' ? n.n : KIND[kindOf(n)] + ' ' + n.n;
  const add = (nodes, parent, depth) => {
    const list = sort ? [...nodes].sort((x, y) => value(x).localeCompare(value(y)) * (sort.up ? 1 : -1)) : nodes;
    for (const node of list) {
      const p = [...parent, node.n], key = p.join('/'), isOpen = expanded.has(key);
      const row = el('div', 'row-item ' + kindOf(node)), name = el('span', 'lname');
      name.style.paddingLeft = 10 + depth * 20 + 'px';
      const tri = el('i', node.d ? 'tri' + (isOpen ? ' open' : '') : 'tri none');
      const toggle = () => { expanded.has(key) ? expanded.delete(key) : expanded.add(key); render(); content.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus(); };
      if (node.d) {
        tri.onclick = e => { e.stopPropagation(); toggle(); };
        tri.ondblclick = e => e.stopPropagation();
        row.addEventListener('keydown', e => { if ((e.key === 'ArrowRight' && !isOpen) || (e.key === 'ArrowLeft' && isOpen)) { e.preventDefault(); toggle(); } });
      }
      name.append(tri, el('b', 'ic'), el('span', '', node.n));
      row.append(name, el('span', 'lkind', KIND[kindOf(node)]));
      bindItem(row, node, p);
      rows.append(row);
      if (node.d && isOpen) add(node.c, p, depth + 1);
    }
  };
  add(nodeAt(path).c, path, 0);
  return [head, rows];
}

/* ---------- finder rendering ---------- */
const content = $('#content');
function bindItem(e, node, p) {
  const key = p.join('/');
  e.dataset.key = key; e.tabIndex = 0; e.title = node.d ? node.n : node.u ? `${node.n} (${KIND[node.k]})` : node.n + '.page';
  if (key === selected) e.classList.add('sel');
  e.addEventListener('click', ev => {
    select(key);
    if (ev.pointerType === 'touch') open(node, p);   // no double click on phones
  });
  e.addEventListener('dblclick', () => open(node, p));
  e.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); open(node, p); } });
}
function select(key) {
  selected = key;
  content.querySelectorAll('[data-key]').forEach(x => x.classList.toggle('sel', x.dataset.key === key));
}
function render() {
  const atHome = path.length === 0;   // Home is a page, not a folder
  $('#home').hidden = !atHome;
  $('#finder').hidden = atHome;
  sidebar.querySelectorAll('button').forEach(b => b.classList.toggle('current', b.dataset.name === (path[0] || 'Home')));
  if (online && location.pathname !== address(path)) history.pushState(null, '', address(path));
  if (atHome) return;

  const top = content.scrollTop;
  content.classList.toggle('list', view === 'list');
  content.replaceChildren(...(view === 'list' ? listView() : [iconView()]));
  content.scrollTop = top;
  for (const v of ['icon', 'list']) $('#view-' + v).setAttribute('aria-pressed', view === v);

  $('#ftitle').textContent = path[0];
  const bar = $('#path'); bar.replaceChildren();
  path.forEach((name, i) => {
    const b = el('button', '', name);
    b.onclick = () => go(path.slice(0, i + 1));
    if (i) bar.append('/');
    bar.append(b);
  });
  if (path.length < 2) bar.append('/');
  $('#back').disabled = at === 0;
  $('#fwd').disabled = at === history_.length - 1;
}
$('#back').onclick = () => step(-1);
$('#fwd').onclick = () => step(1);
content.addEventListener('click', e => { if (!e.target.closest('[data-key]')) select(null); });

/* ---------- page windows ---------- */
const layer = $('#windows'), wins = new Map();   // url -> window element
let zTop = 1, opened = 0;

function activate(win) {
  wins.forEach(w => w.classList.toggle('inactive', w !== win));
  if (win && +win.style.zIndex !== zTop) win.style.zIndex = ++zTop;
}
function deactivate() { activate(null); }
// Clicking anywhere outside a window moves focus back to the Finder
$('#app').addEventListener('pointerdown', deactivate);
document.body.addEventListener('pointerdown', e => { if (e.target === document.body) deactivate(); });

const px = r => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
const rectOf = win => ({ left: parseFloat(win.style.left), top: parseFloat(win.style.top), width: parseFloat(win.style.width), height: parseFloat(win.style.height) });

function openPage(p) {
  const node = nodeAt(p);
  if (node.u) { window.open(node.u, '_blank', 'noopener'); return; }   // Drive files and outside sites
  const url = pageUrl(p), title = p[p.length - 1];
  if (wins.has(url)) { activate(wins.get(url)); return; }
  const win = el('article', 'win');
  const a = area(), offset = (opened++ % 5) * 36;
  const width = Math.min(1180, a.width - 180), height = Math.min(780, a.height - 180);
  Object.assign(win.style, px({ left: a.left + (a.width - width) / 2 - 72 + offset, top: a.top + (a.height - height) / 2 - 72 + offset, width, height }));

  const header = el('header'), close = el('button', 'light close'), max = el('button', 'light max'), body = el('div', 'body');
  close.setAttribute('aria-label', 'Close ' + title);
  max.setAttribute('aria-label', 'Maximise ' + title);
  header.append(close, max, el('h3', '', title));
  win.append(header, body);
  'n s e w ne nw se sw'.split(' ').forEach(dir => {
    const h = el('div', 'rz ' + dir);
    drag(h, win, (s, dx, dy) => resize(win, s, dx, dy, dir));
    win.append(h);
  });
  drag(header, win, (s, dx, dy) => {   // move, keeping the title bar reachable
    win.style.left = clamp(s.x + dx, 100 - s.w, W - 100) + 'px';
    win.style.top = clamp(s.y + dy, 0, H - 42) + 'px';
  });
  for (const b of [close, max]) b.addEventListener('pointerdown', e => e.stopPropagation());   // no drag from the buttons
  // bounce on click only; close waits for it so it can be seen
  close.onclick = () => bounce(close).then(() => { if (wins.get(url) === win) closeWin(url); });
  max.onclick = () => { bounce(max); activate(win); toggleMax(win); };
  win.addEventListener('pointerdown', () => activate(win));
  layer.append(win); wins.set(url, win); activate(win);
  aquaScroll(body);
  load(url, body);
}
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function bounce(button) {
  if (calm.matches) return Promise.resolve();
  return button.animate([1, .76, 1.28, .92, 1.08, 1].map(s => ({ transform: `scale(${s})` })), 420).finished;
}
function toggleMax(win) {
  win.classList.add('zooming');
  if (win.restore) { Object.assign(win.style, px(win.restore)); win.restore = null; }
  else { win.restore = rectOf(win); Object.assign(win.style, px(area())); }
  clearTimeout(win.timer);
  win.timer = setTimeout(() => win.classList.remove('zooming'), 500);
}
// on screen resize, maximised windows refit and the rest stay reachable
addEventListener('resize', () => {
  fit();
  wins.forEach(win => {
    if (win.restore) Object.assign(win.style, px(area()));
    else {
      const r = rectOf(win);
      win.style.left = clamp(r.left, 100 - r.width, W - 100) + 'px';
      win.style.top = clamp(r.top, 0, H - 42) + 'px';
    }
  });
});
function closeWin(url) {
  wins.get(url).remove(); wins.delete(url);
  const next = [...wins.values()].sort((a, b) => b.style.zIndex - a.style.zIndex)[0];
  if (next) activate(next);
}
// .page files are HTML fragments. Browsers block fetch() on file://, so pages.js holds a copy for that case.
let offline = null;   // the big fallback file is fetched only when it is needed
function offlinePages() {
  return offline ||= new Promise(done => {
    const s = document.createElement('script');
    s.src = 'pages.js';
    s.onload = () => done(PAGES);
    s.onerror = () => { offline = null; done({}); };
    document.head.append(s);
  });
}
async function load(url, body) {
  body.parentElement.classList.add('loading');   // arrow with the spinning ball
  try {
    const res = await fetch(url);
    if (!res.ok) throw 0;
    body.innerHTML = await res.text();
  } catch { body.innerHTML = (await offlinePages())[url] || '<p>Hello World</p>'; }
  // photos load as they scroll into view, not all at once
  const seen = new IntersectionObserver(found => found.forEach(x => {
    if (x.isIntersecting) { seen.unobserve(x.target); addPhoto(x.target); }
  }), { root: body, rootMargin: '400px' });
  body.querySelectorAll('figure[data-label]').forEach(fig => { fig.textContent = fig.dataset.label; seen.observe(fig); });
  groupBoxes(body);
  body.parentElement.classList.remove('loading');
}
// Aqua group boxes: each heading sits above a box holding what follows it
function groupBoxes(body) {
  let box = null;
  for (const node of [...body.children]) {
    if (/^H[2-6]$/.test(node.tagName)) { box = null; continue; }
    if (!box) { box = el('div', 'group'); node.before(box); }
    box.append(node);
  }
}
// photos are picked up from Assets/Pages/<label>.jpg (or png, jpeg, webp)
function addPhoto(fig) {
  const types = ['jpg', 'png', 'jpeg', 'webp'], img = new Image();
  const name = 'Assets/Pages/' + fig.dataset.label;
  img.alt = fig.dataset.alt;
  img.decoding = 'async';
  img.onload = () => { fig.textContent = ''; fig.append(img); fig.classList.add('loaded'); };
  img.onerror = () => types.length ? img.src = name + '.' + types.shift() : null;
  fig.textContent = fig.dataset.label;
  img.onerror();
}
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
function drag(handle, win, move) {
  handle.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault(); activate(win);
    win.classList.remove('zooming');
    const s = { x: parseFloat(win.style.left), y: parseFloat(win.style.top), w: parseFloat(win.style.width), h: parseFloat(win.style.height) };
    const x0 = e.clientX, y0 = e.clientY;
    handle.setPointerCapture(e.pointerId);
    const onMove = m => { if (m.clientX === x0 && m.clientY === y0) return; win.restore = null; move(s, (m.clientX - x0) / scale, (m.clientY - y0) / scale); };
    const stop = () => { handle.removeEventListener('pointermove', onMove); handle.removeEventListener('lostpointercapture', stop); };
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('lostpointercapture', stop);
  });
}
function resize(win, s, dx, dy, dir) {
  const MW = 360, MH = 220;
  if (dir.includes('e')) win.style.width = clamp(s.w + dx, MW, Math.max(MW, W - s.x)) + 'px';
  if (dir.includes('s')) win.style.height = clamp(s.h + dy, MH, Math.max(MH, H - s.y)) + 'px';
  if (dir.includes('w')) { const w = clamp(s.w - dx, MW, Math.max(MW, s.x + s.w)); win.style.width = w + 'px'; win.style.left = s.x + s.w - w + 'px'; }
  if (dir.includes('n')) { const h = clamp(s.h - dy, MH, s.y + s.h); win.style.height = h + 'px'; win.style.top = s.y + s.h - h + 'px'; }
}
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const active = [...wins].find(([, w]) => !w.classList.contains('inactive'));
  if (active) closeWin(active[0]);
});

/* ---------- addresses: each folder has its own, e.g. /the-institute/administration/ ---------- */
const slug = name => name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const address = p => new URL(p.map(n => slug(n) + '/').join('') || './', ROOT_URL).pathname;
function folderFromAddress() {
  const found = [];
  let node = SITE;
  for (const part of location.pathname.slice(new URL(ROOT_URL).pathname.length).split('/')) {
    node = node.c.find(c => c.d && slug(c.n) === part);
    if (!node) break;
    found.push(node.n);
  }
  return found;
}
if (online) {
  path = folderFromAddress(); history_ = [path];
  addEventListener('popstate', () => go(folderFromAddress()));   // the browser's own back button
}
render();                           // Home, or the folder named in the address
