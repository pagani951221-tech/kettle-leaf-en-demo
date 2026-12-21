// Brew guide: pick a tea → water, leaf, steep time; a real countdown with pause/reset.
// Progress is shown by rotating the hand (transform) and a scaleX bar. Time is wall-clock based, so it stays right in a background tab.
(() => {
  const TEAS = {
    green:  { name: 'green tea',  c: 80,  f: 176, water: 'just off the boil, rested 2 minutes', g: 3, leaf: 'per 150 ml · about 1 tsp',            s: 120, more: 'refill 2–3 times, add 30 s each', tip: 'Too hot and green tea turns bitter. If in doubt, cooler and shorter.' },
    oolong: { name: 'oolong',     c: 90,  f: 194, water: 'small bubbles, not a full boil',       g: 5, leaf: 'per 150 ml · about 2 tsp of rolled leaf', s: 180, more: 'refill up to 5 times, add 30 s each', tip: 'Rolled leaves open slowly. The second pot is often the best one.' },
    black:  { name: 'black tea',  c: 95,  f: 203, water: 'a rolling boil, poured straight away',  g: 3, leaf: 'per 150 ml · about 1 tsp',            s: 240, more: 'one long steep, or two shorter ones', tip: 'Pour every drop out when the timer ends, so the pot doesn’t stew.' },
    herbal: { name: 'herbal tea', c: 100, f: 212, water: 'fully boiling',                       g: 2, leaf: 'per 150 ml · about 1 tbsp of flowers',  s: 300, more: 'steep longer for a stronger cup', tip: 'No caffeine and hard to over-steep. Cover the pot to keep the aroma in.' }
  };
  const $ = id => document.getElementById(id);
  const fmt = sec => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  const box = document.querySelector('.bg-timer'), facts = document.querySelector('.bg-facts');
  const hand = document.querySelector('.hand'), barI = document.querySelector('.bar i');
  const leftEl = $('bg-left'), stateEl = $('bg-state'), startBtn = $('bg-start'), live = $('bg-live');

  let tea = TEAS.green, dur = 0, left = 0, endAt = 0, running = false, shown = -1;

  const draw = () => {
    const done = 1 - left / dur, sec = Math.ceil(left / 1000);
    hand.style.transform = `rotate(${done * 360}deg)`;
    barI.style.transform = `scaleX(${done})`;
    if (sec !== shown) { leftEl.textContent = fmt(sec); shown = sec; }
  };
  const tick = () => {
    if (!running) return;
    left = Math.max(0, endAt - Date.now());
    draw();
    if (left === 0) {
      running = false; box.classList.add('done');
      stateEl.textContent = 'ready'; startBtn.textContent = 'Start';
      live.textContent = `Your ${tea.name} is ready. Pour it all out now.`;
      return;
    }
    requestAnimationFrame(tick);
  };
  const reset = say => {
    running = false; dur = left = tea.s * 1000; shown = -1;
    box.classList.remove('done'); stateEl.textContent = 'ready'; startBtn.textContent = 'Start';
    draw();
    if (say) live.textContent = say;
  };
  const pick = key => {
    tea = TEAS[key];
    document.querySelectorAll('#bg-tea .chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === key));
    $('bg-temp').textContent = `${tea.c}°C`; $('bg-tempf').textContent = `${tea.f}°F · ${tea.water}`;
    $('bg-leaf').textContent = `${tea.g} g`; $('bg-leafn').textContent = tea.leaf;
    $('bg-steep').textContent = fmt(tea.s); $('bg-steepn').textContent = `then ${tea.more}`;
    $('bg-tip').textContent = tea.tip;
    facts.classList.remove('swap'); void facts.offsetWidth; facts.classList.add('swap');
    reset(`${key[0].toUpperCase() + key.slice(1)}: water ${tea.c}°C, ${tea.g} g of leaf, steep ${fmt(tea.s)}.`);
  };

  document.getElementById('bg-tea').addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) pick(c.dataset.v); });
  startBtn.addEventListener('click', () => {
    if (running) {
      running = false; left = Math.max(0, endAt - Date.now());
      stateEl.textContent = 'paused'; startBtn.textContent = 'Resume';
      live.textContent = `Paused at ${fmt(Math.ceil(left / 1000))}.`;
      return;
    }
    if (left === 0) reset();
    running = true; endAt = Date.now() + left;
    box.classList.remove('done'); stateEl.textContent = 'steeping'; startBtn.textContent = 'Pause';
    live.textContent = `Timer started, ${fmt(Math.ceil(left / 1000))} to go.`;
    requestAnimationFrame(tick);
  });
  $('bg-reset').addEventListener('click', () => reset(`Timer reset to ${fmt(tea.s)}.`));
  pick('green');
  live.textContent = '';
})();
