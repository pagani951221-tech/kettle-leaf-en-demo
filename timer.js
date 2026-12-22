// Picks a tea from the list and counts down its first pot. Uses the wall clock, so it stays right in a background tab.
// The strip under the photo goes from clear water to the colour of that tea as it steeps.
(() => {
  const $ = id => document.getElementById(id);
  const list = $('list'), clock = $('t-clock'), start = $('t-start'), reset = $('t-reset'), msg = $('t-msg');
  const panel = document.querySelector('.timer'), brew = panel.querySelector('.cup i');
  const wide = matchMedia('(min-width:1000px)');
  const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  let tea, total, left, endAt, tick;

  const draw = () => {
    clock.textContent = fmt(Math.ceil(left / 1000));
    brew.style.opacity = left === total ? 1 : 1 - left / total;
  };
  const stop = () => { clearInterval(tick); tick = 0; };
  const pick = () => {
    stop();
    tea = list.querySelector(':checked');
    left = total = tea.dataset.s * 1000;
    panel.style.setProperty('--cup', tea.closest('.tea').style.getPropertyValue('--cup'));
    $('t-name').textContent = tea.value;
    $('t-how').textContent = `${tea.dataset.g} g of leaf, 250 ml of water at ${tea.dataset.c}\u00a0°C`;
    start.textContent = 'Start'; reset.hidden = true;
    msg.textContent = wide.matches ? 'The band under the photo is the colour it should reach in the cup.' : '';
    draw();
  };
  const step = () => {
    left = Math.max(0, endAt - Date.now());
    draw();
    if (left) return;
    stop();
    start.textContent = 'Again';
    msg.textContent = `${tea.value} is ready. Pour it all out so the leaves stop brewing.`;
  };

  list.addEventListener('change', pick);
  // a running pot is not thrown away by a stray tap on the list
  list.addEventListener('click', e => {
    if (!tick || !e.target.closest('.tea')) return;
    e.preventDefault();
    msg.textContent = `${tea.value} is still brewing. Pause or reset it to pick another tea.`;
  });
  list.addEventListener('keydown', e => { if (tick && e.key.startsWith('Arrow')) e.preventDefault(); });
  start.addEventListener('click', () => {
    if (tick) { stop(); left = Math.max(0, endAt - Date.now()); start.textContent = 'Resume'; msg.textContent = ''; return; }
    if (!left) left = total;
    endAt = Date.now() + left;
    tick = setInterval(step, 200);
    start.textContent = 'Pause'; reset.hidden = false; msg.textContent = '';
    step();
  });
  reset.addEventListener('click', () => { pick(); start.focus(); });
  pick();
})();
