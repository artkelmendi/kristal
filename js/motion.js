// Scroll motion: the clock runs, the sun sets, the hall lights drop, photos slide and drift.
// Hidden starting states are only ever set from here, so without this file the page simply stands still.
(() => {
  const M = window.MOTION = { kick: 0, drop: 1 }; // read by the hanging lights in main.js
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), ease = v => 1 - Math.pow(1 - clamp(v), 3), mix = (a, b, k) => a + (b - a) * k;
  let vh = innerHeight, vw = innerWidth, small = false, sy = scrollY, last = 0, running = false;

  /* One-time entrances: .pre hides, .in plays */
  const waiting = [];
  const enter = (el, cls, delay = 0) => { el.classList.add(cls, 'pre'); el.style.setProperty('--d', delay + 's'); waiting.push({ el, cls, y: 0 }); };

  /* Headlines rise word by word */
  const heads = $$('h1, h2 > span, h3, .hero-bridge');
  const split = el => el.replaceChildren(...el.textContent.trim().split(/\s+/).flatMap((word, i) => {
    const w = document.createElement('span'), s = document.createElement('span');
    w.className = 'w'; s.textContent = word; s.style.setProperty('--i', i); w.append(s);
    return i ? [' ', w] : [w];
  }));
  heads.forEach(el => { split(el); enter(el, 'words', el.matches('h1') ? .35 : 0); });
  document.addEventListener('langchange', () => { heads.forEach(split); measure(); });

  /* Supporting text and controls follow */
  ['.hero-copy > p, .hero-copy > .actions', '.coffee-copy > p', '.table-head > p', '.party-copy > :not(h3)', '.garden-day > p', '.hall-head > p, .lights', '.nights-copy > :not(h3)', '#form > *', 'dl > div', 'footer > *']
    .forEach((s, g) => $$(s).forEach((el, i) => enter(el, 'rise', (g ? .15 : .9) + i * .1)));

  /* Everything tied to the scroll position. c: 0 as the element enters at the bottom, 1 as it leaves at the top */
  const items = [], on = (el, fn) => el && items.push({ el, fn, y: 0, h: 1, c: -1 });

  // Photos: the frame wipes open and slides, the picture inside drifts. "settle" ends on the full, uncropped photo.
  [['.coffee-facade', 'left'], ['.coffee-cup', 'bottom', 0, 130], ['.party-long', 'left'], ['.party-kitchen', 'bottom', 0, 110], ['.g-a', 'left', -16], ['.g-b', 'right', 16],
   ['.k-a', 'left', -12, 0, 'lamps'], ['.k-b', 'right', 12, 0, 'lamps'], ['.n-a', 'bottom', 0, 110, 'settle'], ['.n-b', 'bottom', 0, -90, 'settle'], ['.book-side figure', 'right', 0, 0, 'settle']]
    .forEach(([sel, from, slide = 0, drift = 0, kind]) => {
      const f = $(sel), im = f.querySelector('img'); f.dataset.from = from; enter(f, 'frame');
      on(f, c => {
        const k = 1 - ease(c / .5);
        if (slide || drift) f.style.transform = `translate3d(${slide * k}%, ${(.5 - c) * drift * (small ? .2 : 1)}px, 0)`;
        im.style.transform = kind === 'settle' ? `scale(${1 + .45 * k})` : `translate3d(0, ${(c - .5) * 15}%, 0) scale(1.18)`;
        if (kind === 'lamps') im.style.filter = `brightness(${mix(.22, 1, ease((c - .18) / .3))})`;
      });
    });

  // The clock in each heading runs from the previous hour to its own
  const hours = [5, 6, 12, 18, 20, 23];
  $$('h2 time').forEach((el, i) => {
    el.dateTime = el.textContent;
    on(el, (c, top) => {
      const m = Math.round(mix(hours[i] * 60, hours[i + 1] * 60, ease((.98 - top) / .42)));
      const s = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
      if (el.textContent !== s) el.textContent = s;
    });
  });

  // Plates slide in one after another as the table is set
  on($('.feast'), (c, top) => $$('#feast li').forEach((li, i) => {
    const x = (1 - ease((1 - top) / .8)) * Math.min(i + 1, 5) * vw * .16;
    li.style.transform = x > .5 ? `translate3d(${x}px, 0, 0)` : '';
  }));

  // The sun sets behind the garden photo
  const sky = document.createElement('div'); sky.className = 'sky'; sky.innerHTML = '<i></i>'; sky.setAttribute('aria-hidden', 'true');
  $('.dusk').prepend(sky);
  on($('.dusk'), c => {
    const sun = sky.firstChild, photo = $('.k-a'), low = photo.offsetTop + (photo.offsetHeight - sun.offsetHeight) / 2; // ends fully hidden by the photo
    sun.style.transform = `translate3d(0, ${mix(16, low, clamp(c / .55))}px, 0)`; sun.style.opacity = 1 - clamp((c - .45) / .15);
  });

  // The hall: strands of light drop as it arrives, and the photo grows towards you
  on($('.hall'), (c, top) => M.drop = ease((1.05 - top) / .95));
  on($('.stage'), c => $('.stage').style.transform = `scale(${mix(.72, 1, ease(c / .5))})`);

  const pageTop = el => { let y = 0; for (; el; el = el.offsetParent) y += el.offsetTop; return y; }; // ignores transforms
  const measure = () => {
    vh = innerHeight; vw = document.documentElement.clientWidth; small = vw < 760;
    items.forEach(i => { i.y = pageTop(i.el); i.h = i.el.offsetHeight; i.c = -1; });
    waiting.forEach(w => w.y = pageTop(w.el));
    wake();
  };

  const copy = $('.hero-copy');
  const frame = now => {
    const dt = Math.min((now - last) / 1000, .1), goal = scrollY; last = now;
    if (Math.abs(goal - sy) > vh * 2) sy = goal - Math.sign(goal - sy) * vh * .5; // after a jump from the menu, only animate the arrival
    sy += (goal - sy) * (1 - Math.exp(-dt * 9)); if (Math.abs(goal - sy) < .4) sy = goal;
    M.kick = clamp((goal - sy) / vh * 3, -1, 1);
    if (sy < vh * 1.3) {
      const o = clamp(1 - (sy / vh - .12) / .5);
      copy.style.transform = `translate3d(0, ${sy * .28}px, 0)`; copy.style.opacity = o; copy.style.pointerEvents = o < .2 ? 'none' : '';
    }
    for (const i of items) {
      const c = clamp((sy + vh - i.y) / (vh + i.h));
      if (c !== i.c) i.fn(i.c = c, 1 - c * (1 + i.h / vh));
    }
    const end = goal + vh >= document.documentElement.scrollHeight - 4;
    for (let n = waiting.length; n--;) {
      const { el, cls, y } = waiting[n];
      if (!end && y > Math.max(goal + vh * .9, vh)) continue; // the first screen always shows in full
      waiting.splice(n, 1); el.classList.add('in');
      if (cls === 'rise') setTimeout(() => el.classList.remove('rise', 'pre', 'in'), 2600); // hand transitions back to the element
    }
    running = sy !== goal;
    if (running) requestAnimationFrame(frame);
  };
  const wake = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
  addEventListener('scroll', wake, { passive: true });
  new ResizeObserver(measure).observe(document.body); addEventListener('resize', measure);
  measure();
})();
