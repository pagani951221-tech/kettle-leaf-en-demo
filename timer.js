// Picks a tea and counts down its first pot. Uses the wall clock, so it stays right in a background tab.
// The teapot (scene.js) reads window.KL: which leaf, which colour, and how far the pot has steeped.
(() => {
  const $ = id => document.getElementById(id), root = document.documentElement;
  const list = $('list'), tabs = [...document.querySelectorAll('.tabs button')], still = matchMedia('(prefers-reduced-motion:reduce)');
  const KL = window.KL = { kind: 'beauty', cup: '#C97A2B', n: 0, run: 0, p: null };
  const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  let tea, total, left, endAt, tick, lock;

  const draw = () => { $('clock').textContent = fmt(Math.ceil(left / 1000)); };
  const say = t => { $('msg').textContent = t; };
  const stop = () => { clearInterval(tick); tick = 0; lock?.release().catch(() => {}); lock = null; };
  const idle = () => { stop(); left = total; KL.p = null; $('start').textContent = 'Start the timer'; $('reset').hidden = true; say(''); draw(); };
  const pick = () => {
    tea = list.querySelector(':checked');
    const d = tea.dataset;
    total = d.s * 1000;
    KL.kind = d.k; KL.cup = tea.parentElement.style.getPropertyValue('--cup').trim(); KL.n++;
    root.style.setProperty('--cup', KL.cup);
    $('a-c').textContent = `${d.c} °C`; $('a-g').textContent = `${d.g} g`; $('a-pot').textContent = `$${d.pot}`; $('a-bag').textContent = `$${d.bag}`;
    $('a-note').textContent = `${d.from}. ${d.note}`;
    idle();
  };
  const step = () => {
    left = Math.max(0, endAt - Date.now());
    KL.p = 1 - left / total;
    draw();
    if (left) return;
    stop();
    $('start').textContent = 'Again';
    if (!still.matches) navigator.vibrate?.([30, 90, 30]);
    say(`${tea.value} is ready. Pour it all out so the leaves stop brewing.`);
  };
  const start = () => {
    if (tick) { step(); if (tick) { stop(); $('start').textContent = 'Resume'; } return; }
    if (!left) left = total;
    if (left === total) { KL.run++; KL.p = 0; }
    endAt = Date.now() + left;
    tick = setInterval(step, 200);
    navigator.wakeLock?.request('screen').then(l => { if (tick) lock = l; else l.release(); }).catch(() => {}); // the phone stays awake while the tea steeps
    $('start').textContent = 'Pause'; $('reset').hidden = false; say('');
    step();
  };
  const show = g => { list.dataset.show = g; tabs.forEach(b => b.setAttribute('aria-pressed', b.dataset.g === g)); };

  tabs.forEach(b => b.addEventListener('click', () => show(b.dataset.g)));
  list.addEventListener('change', () => { pick(); show(tea.closest('.kind').id.slice(2)); });
  // a running pot is not thrown away by a stray tap on another tea
  const busy = e => { e.preventDefault(); say(`${tea.value} is still brewing. Reset it first to pick another tea.`); };
  list.addEventListener('click', e => { if (tick && e.target.closest('label')) busy(e); });
  list.addEventListener('keydown', e => { if (tick && e.key.startsWith('Arrow')) busy(e); });
  $('start').addEventListener('click', start);
  $('reset').addEventListener('click', () => { idle(); $('start').focus(); });

  // The story: 0 first screen, 1-6 the stops, 7 choosing. It runs from the first moment, with a still picture for each stop;
  // scene.js takes over when the teapot is ready (html.ready).
  const hero = $('top'), stops = [...document.querySelectorAll('.stop')], parts = [hero, ...stops, $('teas')], caps = stops.map(e => e.querySelector('.cap')), view = document.querySelector('.view');
  const pics = [...stops, $('teas')].map(e => [e, e.querySelector('.near') || e.querySelector('picture')]), stills = [view.querySelector('.poster'), ...pics.map(x => x[1])];
  const SOON = [.42, .5, .5, .38, .36, .28]; // how long before its stop a caption comes
  let ys;
  const size = () => { ys = parts.map((e, i) => { const b = e.getBoundingClientRect(); return i ? b.top + scrollY + (i < 7 ? (b.height - innerHeight) / 2 : 0) : 0; }); };
  KL.at = () => { let i = 0; while (i < 6 && scrollY > ys[i + 1]) i++; const x = Math.min(1, Math.max(0, ((scrollY - ys[i]) / (ys[i + 1] - ys[i]) - .1) / .8)); return i + x * x * (3 - 2 * x); };
  KL.mark = (u, on = true) => {
    const early = !root.classList.contains('ready'), k = SOON.filter((s, i) => u > 1 + i - s).length + (u > 6.45); // k: which still
    caps.forEach((e, i) => { e.classList.toggle('on', on && (early ? k === i + 1 : u > 1 + i - (i === 3 && innerWidth > innerHeight ? .15 : SOON[i]) /* wide: not before the lid has passed */ && u < (i < 2 ? 1.47 : 1.4) + i)); e.classList.toggle('past', u > 1 + i); });
    stills.forEach((e, i) => e.classList.toggle('on', i === k));
    if (!early && Math.abs(u - Math.round(u)) > .1) stills.forEach(e => { e.hidden = true; }); // a reader who moves on must not see the fading still over the moving pot
  };
  // no 3D after all: every picture goes back to its own section
  KL.flat = () => { root.classList.remove('live'); pics.forEach(([e, p]) => e.prepend(p)); stills.forEach(e => { e.hidden = false; }); };
  if (root.classList.contains('live')) for (const p of stills.slice(1)) { p.querySelector('img').loading = 'eager'; view.append(p); }

  // the header is clear glass over the pot and gets a ground of its own once text runs under it
  const tool = document.querySelector('.tool'), bar = document.querySelector('header');
  const top = () => { root.classList.toggle('solid', tool.getBoundingClientRect().top < bar.offsetHeight); hero.classList.toggle('past', scrollY > innerHeight * .1); if (!root.classList.contains('ready')) KL.mark(KL.at()); };
  addEventListener('scroll', top, { passive: true }); addEventListener('resize', () => { size(); top(); }); size(); top();

  // the browser may have kept another tea checked after a reload
  pick(); show(tea.closest('.kind').id.slice(2)); KL.n = 0;
})();
