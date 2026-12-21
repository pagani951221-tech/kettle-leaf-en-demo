// Kettle & Leaf motion: intro (once per session), slow reveals, pinned "leaf to cup" story,
// lightbox, desktop cursor + magnetic buttons. Scroll work writes only transform/opacity in one rAF.
(() => {
  const R = document.documentElement;
  R.classList.add('js');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => t * t * (3 - 2 * t); // smoothstep: soft in, soft out

  /* ---------- lightbox (works with or without motion) ---------- */
  const lb = $('#lightbox'), lbImg = $('#lb-img');
  $$('.zoomable').forEach(b => b.addEventListener('click', () => {
    lbImg.src = b.dataset.full; lbImg.alt = b.getAttribute('aria-label').replace('Enlarge photo: ', '');
    lb.showModal();
  }));
  $('.lb-close').addEventListener('click', () => lb.close());
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });

  const heroIn = () => $$('.hero .lines, .hero .reveal').forEach(e => e.classList.add('in'));
  const reveals = $$('.lines, .reveal');
  if (RM || !('IntersectionObserver' in window)) { reveals.forEach(e => e.classList.add('in')); R.classList.remove('pre'); return; }

  /* ---------- intro: only the first visit in this tab session ---------- */
  if (!R.classList.contains('seen')) {
    try { sessionStorage.setItem('kl-intro', '1'); } catch (e) {}
    setTimeout(() => {
      R.classList.add('go');
      setTimeout(heroIn, 500);
      setTimeout(() => R.classList.remove('pre', 'go'), 1300);
    }, 2700);
  } else { R.classList.remove('pre'); heroIn(); }

  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting || e.target.closest('.hero')) return;
    e.target.classList.add('in'); io.unobserve(e.target);
  }), { rootMargin: '0px 0px -10% 0px' });
  reveals.forEach(e => io.observe(e));

  /* ---------- scroll scenes ---------- */
  const bar = $('.progress i'), nav = $('.nav'), heroImg = $('.hero-img img');
  const jr = $('.journey'), jLine = $('.j-line i'), stages = $$('.stage'), ticks = $$('.j-ticks li'), jps = $$('.jp');
  const N = jps.length;
  let M = {}, cur = 0, queued = false;

  const measure = () => {
    const y = scrollY, vh = innerHeight, r = jr.getBoundingClientRect();
    M = { vh, max: R.scrollHeight - vh, jt: r.top + y, jh: jr.offsetHeight - vh };
    frame();
  };

  const setStage = st => {
    if (st === cur) return;
    [stages, ticks, jps].forEach(list => { list[cur].classList.remove('on'); list[st].classList.add('on'); });
    jr.classList.toggle('steep', st === N - 1);
    cur = st;
  };

  const frame = () => {
    queued = false;
    const y = scrollY, vh = M.vh;
    bar.style.transform = `scaleX(${clamp(y / M.max)})`;
    nav.classList.toggle('scrolled', y > 8);
    if (y < vh * 1.3) heroImg.style.transform = `translate3d(0,${y * .05}px,0) scale(${1.1 - clamp(y / vh) * .1})`;

    // journey: four stages, each photo fades in and slowly pushes in across its own quarter
    const t = y - M.jt;
    if (t > -vh && t < M.jh + vh) {
      const p = clamp(t / M.jh);
      jLine.style.transform = `scaleY(${p})`;
      setStage(Math.min(N - 1, Math.floor(p * N)));
      jps.forEach((el, i) => {
        const a = i ? ease(clamp((p - i / N + .07) / .14)) : 1;       // crossfade window around the stage edge
        const push = clamp((p - (i - .3) / N) / (1.3 / N));            // 0 → 1 while it's on screen
        el.style.opacity = a;
        el.style.transform = `scale(${1.16 - .16 * push})`;
      });
    }
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => requestAnimationFrame(measure));
  addEventListener('load', measure);
  measure();

  /* ---------- desktop only: cursor + magnetic buttons ---------- */
  if (!FINE) return;
  const curEl = $('.cursor'), dot = $('.c-dot'), ring = $('.c-ring');
  let mx = -100, my = -100, rx = -100, ry = -100, running = false;
  const loop = () => {
    rx += (mx - rx) * .14; ry += (my - ry) * .14;
    ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
    if (Math.abs(mx - rx) + Math.abs(my - ry) > .3) requestAnimationFrame(loop); else running = false;
  };
  addEventListener('pointermove', e => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate3d(${mx}px,${my}px,0)`;
    curEl.classList.remove('hide');
    if (!running) { running = true; requestAnimationFrame(loop); }
  }, { passive: true });
  document.addEventListener('pointerleave', () => curEl.classList.add('hide'));
  $$('.zoomable').forEach(el => {
    el.addEventListener('pointerenter', () => curEl.classList.add('big'));
    el.addEventListener('pointerleave', () => curEl.classList.remove('big'));
  });
  $$('.mag, .chip').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.transition = 'background-color .5s, color .5s, transform .3s';
      b.style.transform = `translate3d(${(e.clientX - r.left - r.width / 2) * .2}px,${(e.clientY - r.top - r.height / 2) * .3}px,0)`;
    });
    b.addEventListener('pointerleave', () => { b.style.transition = 'background-color .5s, color .5s, transform 1s cubic-bezier(.22,1,.36,1)'; b.style.transform = ''; });
  });
})();
