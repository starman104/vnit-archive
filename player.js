// The little CD at the foot of the sidebar: click the case and the disc slides out, spins and plays. Click again to put it away.
(() => {
  const box = el('button'), disc = el('span', 'disc'), art = el('span', 'art');
  box.id = 'player';
  const pic = (cls, file) => {
    const img = new Image();
    img.className = cls; img.alt = ''; img.onerror = () => img.remove(); img.src = 'Assets/' + file;
    return img;
  };
  const jewel = pic('jewel', 'jewel_case.png');
  jewel.addEventListener('load', () => { box.style.aspectRatio = jewel.naturalWidth / jewel.naturalHeight; });
  disc.append(pic('', 'cd.png'));
  art.append(pic('', 'Cover.png'));
  box.append(disc, art, jewel);
  const audio = new Audio('Assets/music.mp3');
  audio.loop = true; audio.preload = 'none';
  $('#stage').insertBefore(box, $('#windows'));   // above the main window, below page windows

  const show = on => {
    box.classList.toggle('on', on);
    box.setAttribute('aria-pressed', on);
    box.setAttribute('aria-label', on ? 'Stop the music' : 'Play music');
    box.title = on ? 'Stop the music' : 'Play music';
  };
  audio.addEventListener('playing', () => show(true));
  audio.addEventListener('pause', () => show(false));
  show(false);

  box.onclick = () => { if (audio.paused) audio.play().catch(() => {}); else audio.pause(); };
  window.playMusic = () => audio.play().catch(() => {});   // called by the welcome alert
})();
