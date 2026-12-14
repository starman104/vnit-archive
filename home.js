// Behaviour of the home page. Its content is plain HTML inside <main id="home"> in index.html.
const home = $('#home');
aquaScroll(home, 30);
home.querySelectorAll('.feed').forEach(list => aquaScroll(list));
aquaScroll($('#content'));

/* photos that have not been downloaded yet show their file name instead */
home.querySelectorAll('.ph img').forEach(img => {
  const missing = () => { img.parentElement.classList.add('missing'); img.remove(); };
  if (img.loading !== 'lazy' && img.complete && !img.naturalWidth) missing(); else img.addEventListener('error', missing);
});

/* news slider */
const slides = [...home.querySelectorAll('.slide')];
let current = slides.findIndex(s => !s.hidden);
function show(step) {
  slides[current].hidden = true;
  current = (current + step + slides.length) % slides.length;
  slides[current].hidden = false;
}
home.querySelectorAll('[data-step]').forEach(b => b.onclick = () => show(+b.dataset.step));
if (!calm.matches) setInterval(() => { if (!home.hidden && !home.querySelector('.news:hover, .news:focus-within')) show(1); }, 6000);

/* Explore folders behave like the Finder: click selects, double click opens */
const folders = [...home.querySelectorAll('.desk .item')];
const pickFolder = item => folders.forEach(f => f.classList.toggle('sel', f === item));
folders.forEach(item => {
  const p = JSON.parse(item.dataset.path), node = nodeAt(p);
  const openIt = () => { pickFolder(null); deactivate(); open(node, p); };
  item.addEventListener('click', e => { pickFolder(item); if (e.pointerType === 'touch') openIt(); });
  item.addEventListener('dblclick', openIt);
  item.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); openIt(); } });
});
home.querySelector('.desk').addEventListener('click', e => { if (!e.target.closest('.item')) pickFolder(null); });

/* "In 3 days" under each event */
const today = new Date(); today.setHours(0, 0, 0, 0);
home.querySelectorAll('.events time').forEach(t => {
  const [y, m, d] = t.dateTime.split('-').map(Number);
  const days = Math.round((new Date(y, m - 1, d) - today) / 864e5);
  t.closest('li').querySelector('.count').textContent = days < 0 ? '' : ' · ' + (days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`);
});
