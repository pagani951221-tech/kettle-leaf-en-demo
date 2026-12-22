// Picks a tea from the list and counts down its first pot. Uses the wall clock, so it stays right in a background tab.
// The tea goes from clear water to the colour of that tea as it steeps. On phones Start opens the cup, full screen.
(() => {
  const $ = id => document.getElementById(id);
  const all = k => document.querySelectorAll(`[data-t="${k}"]`), say = (k, t) => all(k).forEach(e => { e.textContent = t; });
  const list = $('list'), brew = $('brew');
  const wide = matchMedia('(min-width:1000px)'), still = matchMedia('(prefers-reduced-motion:reduce)');
  const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  let tea, total, left, endAt, tick, lock;

  const draw = () => {
    say('clock', fmt(Math.ceil(left / 1000)));
    // leaves give most of their colour early on
    const p = 1 - left / total, c = left === total ? 1 : (1 - Math.exp(-2.6 * p)) / (1 - Math.exp(-2.6));
    all('tea').forEach(e => { e.style.opacity = c; });
    all('tint').forEach(e => { e.style.opacity = left === total ? 0 : c * .2; });
  };
  const stop = () => { clearInterval(tick); tick = 0; lock?.release().catch(() => {}); lock = null; };
  const pick = () => {
    stop();
    tea = list.querySelector(':checked');
    left = total = tea.dataset.s * 1000;
    document.documentElement.style.setProperty('--cup', tea.closest('.tea').style.getPropertyValue('--cup'));
    say('name', tea.value);
    all('how').forEach(e => { e.innerHTML = `<span>${tea.dataset.g}\u00a0g of leaf, 250\u00a0ml of water at </span>${tea.dataset.c}\u00a0°C`; });
    say('start', 'Start'); all('reset').forEach(b => { b.hidden = true; });
    brew.className = 'brew';
    say('msg', wide.matches ? 'The band under the photo is the colour it should reach in the cup.' : '');
    draw();
  };
  const step = () => {
    left = Math.max(0, endAt - Date.now());
    draw();
    if (left) return;
    stop();
    say('start', 'Again');
    brew.classList.add('ready');
    if (!still.matches) navigator.vibrate?.([30, 90, 30]);
    say('msg', `${tea.value} is ready. Pour it all out so the leaves stop brewing.`);
  };
  const start = () => {
    if (tick) { stop(); left = Math.max(0, endAt - Date.now()); say('start', 'Resume'); say('msg', ''); return; }
    if (!left) left = total;
    endAt = Date.now() + left;
    tick = setInterval(step, 200);
    navigator.wakeLock?.request('screen').then(l => { if (tick) lock = l; else l.release(); }).catch(() => {}); // the phone stays awake while the tea steeps
    say('start', 'Pause'); say('msg', ''); all('reset').forEach(b => { b.hidden = false; });
    brew.classList.remove('ready'); brew.classList.add('hot');
    step();
  };

  list.addEventListener('change', pick);
  // a running pot is not thrown away by a stray tap on the list
  list.addEventListener('click', e => {
    if (!tick || !e.target.closest('.tea')) return;
    e.preventDefault();
    say('msg', `${tea.value} is still brewing. Pause or reset it to pick another tea.`);
  });
  list.addEventListener('keydown', e => { if (tick && e.key.startsWith('Arrow')) e.preventDefault(); });
  all('start').forEach(b => b.addEventListener('click', () => { const first = !tick; start(); if (first && tick && !wide.matches) open(); }));
  all('reset').forEach(b => b.addEventListener('click', () => { pick(); b.previousElementSibling.focus(); }));

  /* the cup, full screen on phones: closed by the button, Escape, the back button or a swipe down */
  const open = () => { if (brew.open) return; history.pushState({ brew: 1 }, ''); brew.showModal(); };
  $('t-look').addEventListener('click', open);
  $('b-shut').addEventListener('click', () => brew.close());
  brew.addEventListener('close', () => { brew.style.cssText = ''; if (history.state?.brew) history.back(); });
  addEventListener('popstate', () => { if (brew.open) brew.close(); });
  let y0 = null, dy = 0, t0;
  brew.addEventListener('touchstart', e => { y0 = e.touches.length === 1 ? e.touches[0].clientY : null; dy = 0; t0 = e.timeStamp; brew.style.transition = 'none'; }, { passive: true });
  brew.addEventListener('touchmove', e => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); brew.style.transform = `translateY(${dy}px)`; }, { passive: true });
  brew.addEventListener('touchend', e => {
    if (y0 === null) return;
    y0 = null; brew.style.transition = '';
    if (dy > 140 || dy > 40 && dy / (e.timeStamp - t0) > .6) { brew.style.transform = 'translateY(100%)'; setTimeout(() => brew.close(), still.matches ? 0 : 240); }
    else brew.style.transform = '';
  });

  /* phones: the kinds of tea are panels side by side, the line under the names follows the finger */
  const jump = document.querySelector('.jump'), tabs = [...jump.querySelectorAll('a')], line = jump.querySelector('.line'), groups = tabs.map(a => document.querySelector(a.hash));
  const side = matchMedia('(max-width:700px)');
  const follow = () => {
    if (!side.matches) return;
    const at = Math.min(groups.length - 1, Math.max(0, list.scrollLeft / list.clientWidth)), i = Math.floor(at), f = at - i, a = tabs[i], b = tabs[i + 1] || a;
    const x = a.offsetLeft + (b.offsetLeft - a.offsetLeft) * f, w = a.offsetWidth + (b.offsetWidth - a.offsetWidth) * f;
    line.style.transform = `translateX(${x}px) scaleX(${w / 100})`;
    tabs.forEach((t, j) => j === Math.round(at) ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'));
  };
  list.addEventListener('scroll', follow, { passive: true });
  addEventListener('resize', follow);
  document.fonts?.ready.then(follow);
  jump.addEventListener('click', e => {
    const i = tabs.indexOf(e.target.closest('a'));
    if (i < 0 || !side.matches) return;
    e.preventDefault();
    const behavior = still.matches ? 'auto' : 'smooth';
    list.scrollTo({ left: i * list.clientWidth, behavior });
    if (scrollY > list.offsetTop) scrollTo({ top: list.offsetTop - jump.offsetHeight + 1, behavior });
  });
  // the bar steps aside at the opening hours, unless a pot is brewing
  new IntersectionObserver(([e]) => document.body.classList.toggle('at-hours', e.isIntersecting)).observe($('hours'));

  pick(); follow();
})();
