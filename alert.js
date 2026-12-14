// The welcome alert. The site stays untouchable until one of its buttons is pressed.
(() => {
  const box = $('#alert'), stage = $('#stage');
  // the Apple symbol only exists in Apple's own fonts
  if (/Mac|iPhone|iPad/.test(navigator.userAgent)) box.querySelector('.apple-glyph').textContent = '\uF8FF ';
  stage.inert = true;
  $('#cake').onclick = () => { location.href = 'https://aimsreg.vnit.ac.in/mproaimsreg/#/'; };
  $('#sorry').onclick = () => { box.remove(); stage.inert = false; playMusic(); };
  $('#sorry').focus();
})();
