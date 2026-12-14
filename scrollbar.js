// Aqua scrollbar drawn with ordinary elements, so it looks the same in every browser.
// The content still scrolls natively (wheel, trackpad, keyboard); only the bar is ours.
function aquaScroll(view, size = 24) {
  const bar = el('div', 'abar'), up = el('button', 'aup'), track = el('div', 'atrack'),
        thumb = el('div', 'athumb'), down = el('button', 'adown');
  track.append(thumb); bar.append(up, track, down);
  bar.style.setProperty('--size', size + 'px');
  view.style.setProperty('--size', size + 'px');
  view.classList.add('aqua-view');
  view.parentElement.append(bar);
  for (const b of [up, down]) { b.tabIndex = -1; b.setAttribute('aria-label', b === up ? 'Scroll up' : 'Scroll down'); }

  const range = () => view.scrollHeight - view.clientHeight;
  function update() {
    const needed = view.offsetHeight > 0 && range() > 1;
    view.classList.toggle('scrolls', needed);
    bar.hidden = !needed;
    if (!needed) return;
    Object.assign(bar.style, { top: view.offsetTop + 'px', left: view.offsetLeft + view.offsetWidth - size + 'px', height: view.offsetHeight + 'px' });
    const room = track.clientHeight, h = Math.max(48, room * view.clientHeight / view.scrollHeight);
    thumb.style.height = h + 'px';
    thumb.style.top = (room - h) * view.scrollTop / range() + 'px';
  }

  // press and hold repeats, like the arrows and track in Mac OS X
  function hold(target, action) {
    target.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target !== target) return;
      e.preventDefault(); target.setPointerCapture(e.pointerId);
      action(e);
      let timer = setTimeout(function again() { action(e); timer = setTimeout(again, 60); }, 300);
      target.addEventListener('lostpointercapture', () => clearTimeout(timer), { once: true });
    });
  }
  hold(up, () => view.scrollTop -= 40);
  hold(down, () => view.scrollTop += 40);
  hold(track, e => {
    const box = thumb.getBoundingClientRect();
    if (e.clientY < box.top) view.scrollTop -= view.clientHeight * .9;
    else if (e.clientY > box.bottom) view.scrollTop += view.clientHeight * .9;
  });

  thumb.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault(); thumb.setPointerCapture(e.pointerId);
    const y0 = e.clientY, top0 = view.scrollTop;
    const move = m => view.scrollTop = top0 + (m.clientY - y0) / scale * range() / (track.clientHeight - thumb.offsetHeight || 1);
    thumb.addEventListener('pointermove', move);
    thumb.addEventListener('lostpointercapture', () => thumb.removeEventListener('pointermove', move), { once: true });
  });
  bar.addEventListener('wheel', e => { e.preventDefault(); view.scrollTop += e.deltaY / scale; }, { passive: false });

  view.addEventListener('scroll', update);
  // follow size and content changes (window resizing, folder changes, images loading)
  const sizes = new ResizeObserver(update);
  const watch = () => { sizes.disconnect(); sizes.observe(view); [...view.children].forEach(c => sizes.observe(c)); update(); };
  new MutationObserver(watch).observe(view, { childList: true });
  watch();
}
