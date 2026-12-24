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
pick(); show(tea.closest('.kind').id.slice(2));
})();
// The change: steam rises from below until nothing else is to be seen, and clears off the next picture.
const PV = {
  d: 1700, w: .56,
  puffs: [[.12, .9, 0], [.86, 1, .02], [.46, 1.15, .05], [.2, 1.1, .1], [.74, .95, .13], [.98, 1.1, .17], [.04, 1, .2], [.55, 1.2, .24], [.32, .9, .28]],
  swap({ box, b, W, H, mv, el, till }) {
    till(.5);
    const fog = el('fxh', box, 'background:#f1f4f1');
    mv(fog, [{ opacity: 0, offset: 0, easing: 'ease-in' }, { opacity: .1, offset: .14, easing: 'cubic-bezier(.5,0,.7,1)' }, { opacity: 1, offset: .45 }, { opacity: 1, offset: .54, easing: 'cubic-bezier(.3,0,.5,1)' }, { opacity: 0, offset: .96 }, { opacity: 0, offset: 1 }]);
    for (const [x, z, t] of PV.puffs) {
      const d = Math.max(W, H * .8) * .62 * z, e = el('fxl', box, `left:${x * W - d / 2}px;top:0;width:${d}px;height:${d}px;background:radial-gradient(closest-side,rgba(255,255,255,.96),rgba(253,254,253,.7) 38%,rgba(248,251,249,.24) 70%,transparent)`), s = x < .5 ? 1 : -1;
      const at = (y, k, u, o) => ({ transform: `translate(${(s * k * d).toFixed(0)}px,${(H * y).toFixed(0)}px) scale(${u})`, opacity: o });
      mv(e, [{ ...at(1.05, 0, .55, 1), offset: 0 }, { ...at(1.05, 0, .55, 1), offset: t, easing: 'cubic-bezier(.3,.2,.5,1)' }, { ...at(.2, .12, 1.15, 1), offset: t + .4, easing: 'cubic-bezier(.4,0,.6,1)' }, { ...at(-.75, -.1, 1.7, 0), offset: Math.min(1, t + .72) }, { ...at(-.75, -.1, 1.7, 0), offset: 1 }]);
    }
    return b;
  }
};
// Photo version: one full-screen photograph per stop. Scrolling, the buttons, a sideways swipe or a tap on the picture bring the next one.
// How it changes is the site's own PV.swap: it puts the moving pieces into box and returns the scene that lies underneath; going back plays the same thing backwards.
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], { min, max, abs, round } = Math;
  const RM = matchMedia('(prefers-reduced-motion:reduce)').matches, show = $('.pv'), wall = $('.pw', show), SC = $$('.ps', wall), SAY = $$('.py>*', show), TB = $$('[data-go]', show);
  const N = SC.length - 1, D = PV.d || 1100, EZ = 'cubic-bezier(.66,0,.2,1)';
  let cur = 0, want = 0, busy = false, hold = null, ht = 0, drift = [];
  const el = (c, p, css = '', html = '') => { const e = document.createElement('div'); e.className = c; e.style.cssText = css; e.innerHTML = html; p?.append(e); return e; };
  const poly = P => `polygon(${P.map(p => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',')})`;

  function prep(a, b, back) {
    const W = wall.clientWidth, H = wall.clientHeight, A = [], box = el('fx');
    box.setAttribute('aria-hidden', 'true');
    // a second copy of a whole scene, in the state it is in now
    const copy = (s, p, x = 0, y = 0) => {
      const c = s.cloneNode(true), t = getComputedStyle($('img', s)).transform;
      c.classList.add('on'); c.style.cssText += `;inset:auto;left:${x}px;top:${y}px;width:${W}px;height:${H}px`;
      $$('img', c).forEach(i => { i.style.transform = t; }); p?.append(c); return c;
    };
    // mv(piece, from, to, start 0..1, end 0..1, easing) or mv(piece, whole list of keyframes)
    const mv = (e, f, to, t0 = 0, t1 = 1, ez = EZ) => {
      let K = f;
      if (!Array.isArray(f)) { K = [{ ...f, offset: 0 }]; if (t0) K.push({ ...f, offset: t0 }); K.at(-1).easing = ez; K.push({ ...to, offset: t1 }); if (t1 < 1) K.push({ ...to, offset: 1 }); }
      A.push(e.animate(K, { duration: D, fill: 'both', direction: back ? 'reverse' : 'normal' })); return e;
    };
    // a window of radius R (css gives its shape) that moves and grows over the picture while scene b stands still behind it; f(0..1) gives x, y from the middle and the scale
    const iris = (R, css, f, t0 = 0, t1 = 1) => {
      const k0 = 2 * R / min(W, H), w = el('fxl', box, `left:${W / 2 - R}px;top:${H / 2 - R}px;width:${2 * R}px;height:${2 * R}px;${css}`), i = el('fxh', w), n = 44, K = [], L = [];
      copy(b, i, W / 2 * -1 + R, H / 2 * -1 + R);
      for (let j = 0; j <= n; j++) {
        const { x = 0, y = 0, s } = f(j / n), g = min(1, s * k0), o = t0 + (t1 - t0) * j / n;
        K.push({ transform: `translate(${x}px,${y}px) scale(${s})`, offset: o }); L.push({ transform: `scale(${min(k0, 1 / s)}) translate(${-x * g}px,${-y * g}px)`, offset: o });
      }
      [K, L].forEach(q => { if (t0) q.unshift({ ...q[0], offset: 0 }); if (t1 < 1) q.push({ ...q.at(-1), offset: 1 }); });
      mv(w, K); mv(i, L); return w;
    };
    // for coverings: scene a is there until the middle, then it is gone
    const till = (t = .5) => mv(copy(a, box), [{ opacity: 1, offset: 0 }, { opacity: 1, offset: t }, { opacity: 0, offset: t }, { opacity: 0, offset: 1 }]);
    const under = PV.swap({ box, a, b, W, H, P: W < H, copy, mv, el, poly, till, iris });
    if (!back && under == b) {
      $$('img', b).forEach(i => mv(i, { transform: 'scale(1.12)' }, { transform: 'none' }, .1, 1, 'cubic-bezier(.2,.6,.2,1)'));
      $$('.pt', b).forEach((e, i) => mv(e, { translate: '0 .4em', opacity: 0 }, { translate: '0 0', opacity: 1 }, min(.6, (PV.w ?? .4) + .08 * i), 1, 'cubic-bezier(.2,.7,.2,1)'));
    }
    return { box, A, under };
  }
  async function swing(a, b, back) {
    const { box, A, under } = prep(a, b, back);
    under.classList.add('on'); wall.append(box); (under == b ? a : b).classList.remove('on');
    await Promise.all(A.map(x => x.finished));
    (back ? a : b).classList.add('on'); (back ? b : a).classList.remove('on'); A.forEach(x => x.cancel()); box.remove();
  }
  const ready = s => Promise.race([Promise.all($$('img', s).map(m => { m.loading = 'eager'; return m.decode().catch(() => { }); })), new Promise(r => setTimeout(r, 900))]);
  const ui = i => {
    show.dataset.i = i;
    const s = SC[i].style;
    document.documentElement.style.setProperty('--hk', s.getPropertyValue('--h') || s.getPropertyValue('--k'));
    SAY.forEach((e, k) => e.classList.toggle('on', k == i));
    TB.forEach(e => e.setAttribute('aria-pressed', e.dataset.go == i));
    dispatchEvent(new CustomEvent('stop', { detail: i }));
  };
  // while a picture stands still the camera moves in a little
  const live = () => { drift.forEach(d => d.cancel()); if (!RM) drift = $$('img', SC[cur]).map(i => i.animate([{ transform: 'none' }, { transform: 'scale(1.05)' }], { duration: 9000, easing: 'cubic-bezier(.35,0,.65,1)', fill: 'forwards' })); };
  async function go(i) {
    want = i; ui(i); if (busy) return; busy = true;
    while (cur != want) {
      const a = cur, b = want;
      await ready(SC[b]);
      if (!RM) await swing(SC[min(a, b)], SC[max(a, b)], b < a);
      cur = b; SC.forEach((s, k) => s.classList.toggle('on', k == b)); live();
    }
    busy = false;
  }
  const span = () => show.offsetHeight - innerHeight, at = () => round(min(1, max(0, (scrollY - show.offsetTop) / span())) * N);
  // a button goes straight to its picture; the scroll position follows without playing the ones in between
  const jump = i => {
    hold = show.offsetTop + span() * i / N; clearTimeout(ht); ht = setTimeout(() => { hold = null; }, 1800);
    scrollTo({ top: hold, behavior: RM ? 'instant' : 'smooth' }); go(i);
  };
  addEventListener('scroll', () => {
    if (hold != null) { if (abs(scrollY - hold) < 3) hold = null; return; }
    const i = at(); if (i != want) go(i);
  }, { passive: true });
  ['wheel', 'touchstart'].forEach(e => addEventListener(e, () => { hold = null; }, { passive: true }));
  TB.forEach(b => b.addEventListener('click', () => jump(+b.dataset.go)));
  let x0 = 0, y0 = 0;
  wall.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; });
  wall.addEventListener('pointerup', e => {
    if (e.button || e.target.closest('a,button,label')) return;
    const x = e.clientX - x0, y = e.clientY - y0, i = abs(x) > 44 && abs(x) > 1.4 * abs(y) ? want - Math.sign(x) : abs(x) + abs(y) < 9 ? want + 1 : want;
    if (i != want && i >= 0 && i <= N) jump(i);
  });
  // the first time such layers are drawn costs a hitch: draw the middle of one change once, almost transparent, right after loading
  addEventListener('load', async () => {
    for (const s of SC) await ready(s);
    if (RM || busy || cur) return;
    const { box, A } = prep(SC[0], SC[1]);
    box.style.opacity = .004;
    A.forEach(x => { if (box.contains(x.effect.target)) { x.pause(); x.currentTime = D * .45; } else x.cancel(); });
    wall.append(box); setTimeout(() => { A.forEach(x => x.cancel()); box.remove(); }, 250);
  });
  ui(0); live(); if (at()) go(at());
})();
