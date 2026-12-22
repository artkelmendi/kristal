(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LANGS = ['sq', 'en', 'de'];
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  let lang = 'sq';
  const T = k => I18N[lang][k];

  /* Dishes */
  const feast = $('#feast');
  DISHES.forEach(d => {
    const li = document.createElement('li'), im = new Image(900, 900), p = document.createElement('p');
    im.loading = 'lazy'; im.draggable = false; im.src = `img/${d[0]}.webp`; im.alt = '';
    li.append(im, p); feast.append(li);
  });
  const step = n => feast.scrollBy({ left: n * feast.firstElementChild.offsetWidth, behavior: still ? 'auto' : 'smooth' });
  const arrows = $$('.feast-nav button');
  arrows.forEach(b => b.addEventListener('click', () => step(+b.dataset.step)));
  const ends = () => { arrows[0].disabled = feast.scrollLeft < 4; arrows[1].disabled = feast.scrollLeft > feast.scrollWidth - feast.clientWidth - 4; };
  feast.addEventListener('scroll', ends, { passive: true });
  // Drag with a mouse. Touch and trackpads already scroll natively.
  let drag = null;
  feast.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) drag = { x: e.clientX, l: feast.scrollLeft }; });
  addEventListener('pointermove', e => { if (drag) { feast.classList.add('drag'); feast.scrollLeft = drag.l - (e.clientX - drag.x); } });
  const drop = () => { if (drag) { drag = null; feast.classList.remove('drag'); } };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);

  /* Opening status, in Kosovo time */
  const live = $('#live');
  const tick = () => {
    const t = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Belgrade', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
    const h = +t.slice(0, 2), open = h >= 6 && h < 23;
    live.dataset.open = open;
    $('span', live).textContent = T(open ? 'liveOpen' : 'liveClosed').replace('{t}', t);
  };

  /* Language */
  const setLang = (l, save) => {
    lang = l; document.documentElement.lang = l; document.title = T('title');
    $$('[data-i18n]').forEach(e => e.textContent = T(e.dataset.i18n));
    $$('[data-i18n-aria]').forEach(e => e.setAttribute('aria-label', T(e.dataset.i18nAria)));
    $$('[data-i18n-alt]').forEach(e => e.alt = T(e.dataset.i18nAlt));
    $$('li', feast).forEach((li, i) => $('p', li).textContent = DISHES[i][1 + LANGS.indexOf(l)]);
    $$('.lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === l));
    $$('.err').forEach(e => { if (e.textContent) e.textContent = T(e.dataset.key); });
    tick(); if (save) store.set('kristal-lang', l);
    document.dispatchEvent(new Event('langchange'));
  };
  let swap;
  $$('.lang button').forEach(b => b.addEventListener('click', () => {
    const l = b.dataset.lang, root = document.documentElement.classList;
    clearTimeout(swap);
    if (still) return setLang(l, true);
    $$('.lang button').forEach(x => x.setAttribute('aria-pressed', x === b));
    if (l === lang) return root.remove('lang-out');
    root.remove('lang-in'); root.add('lang-out');
    swap = setTimeout(() => { setLang(l, true); root.replace('lang-out', 'lang-in'); }, 400);
  }));

  /* The sun travels along the day as you scroll, and the bar takes the colour of the hour */
  const bar = $('.bar'), sun = $('.day-sun'), links = $$('.day a'), stops = links.map(a => $(a.hash)), toned = $$('main [data-tone]');
  let queued = false;
  const track = () => {
    queued = false;
    const y = bar.offsetHeight + innerHeight * .25;
    const tops = stops.map(s => s.getBoundingClientRect().top - y);
    let i = tops.findLastIndex(t => t <= 0), p = 0;
    if (i >= 0) p = i + (i < tops.length - 1 ? -tops[i] / (tops[i + 1] - tops[i]) : 0);
    const mid = a => a.offsetLeft + a.offsetWidth / 2, a = links[Math.max(0, Math.floor(p))], b = links[Math.min(links.length - 1, Math.floor(p) + 1)];
    sun.style.transform = `translateX(${mid(a) + (mid(b) - mid(a)) * (p % 1)}px)`;
    bar.style.setProperty('--p', i < 0 ? 0 : (p + 1) / links.length);
    links.forEach((l, n) => n === i ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'));
    const now = toned.findLast(s => s.getBoundingClientRect().top <= bar.offsetHeight + 2);
    document.body.dataset.tone = now ? now.dataset.tone : (scrollY > innerHeight * .3 ? 'pan' : 'hero');
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(track); } };
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', () => { queue(); ends(); });

  /* The hall: one choice changes the photo, the hanging lights and the reservation */
  const hall = $('.hall'), form = $('#form'), RGB = { gold: [255, 200, 88], violet: [206, 104, 255], blue: [92, 124, 255] };
  const cv = $('#strands'), cx = cv.getContext('2d');
  let strands = [], from = RGB.gold, to = RGB.gold, since = -9, CW = 0, CH = 0, inView = false, looping = false, px = -999, py = -999;
  const build = () => {
    const d = Math.min(devicePixelRatio || 1, 1.5); CW = cv.clientWidth; CH = cv.clientHeight;
    cv.width = CW * d; cv.height = CH * d; cx.setTransform(d, 0, 0, d, 0, 0);
    const gap = CW < 700 ? 11 : 12, n = Math.ceil(CW / gap); let r = 7;
    const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
    strands = Array.from({ length: n }, (_, i) => {
      const u = i / (n - 1), len = CH * (.42 + .5 * Math.pow(Math.abs(u - .5) * 2, 1.6)) * (.72 + .28 * rnd());
      return { x: i * gap + rnd() * 6, u, len, ph: rnd() * 6.28, beads: Array.from({ length: Math.ceil(len / 11) }, (_, k) => ({ y: k * 11 + rnd() * 7, s: rnd() < .22 ? 2.8 : 1.6, a: rnd() })) };
    });
  };
  const draw = ms => {
    const t = ms / 1000, { drop, kick } = window.MOTION || { drop: 1, kick: 0 }; cx.clearRect(0, 0, CW, CH);
    for (const s of strands) {
      const k = Math.min(Math.max((t - since) * 1.5 - s.u, 0) * 2.5, 1), c = from.map((v, i) => Math.round(v + (to[i] - v) * k));
      const flash = k > 0 && k < 1 ? 1.5 : 1, near = Math.exp(-((s.x - px) ** 2) / 9000);
      cx.fillStyle = `rgb(${c})`;
      const end = s.len * Math.min(1, drop * 1.35 - .35 * Math.abs(s.u - .5) * 2), run = s.ph - t * (.22 + .03 * s.ph);
      for (const b of s.beads) {
        if (b.y > end) break;
        // Swings gently, and harder while the page is moving. A bright drop of light runs down each strand.
        const f = b.y / CH, sway = still ? 0 : (Math.sin(t * .8 + s.u * 7 + f * 2) * 9 + kick * Math.sin(t * 2 + s.u * 11) * 46) * f, fall = still ? 0 : (((f * 1.8 + run) % 1 + 1) % 1) ** 9 * 1.3, push = near * f * (s.x < px ? -16 : 16);
        const tw = still ? .75 : .45 + .55 * Math.sin(t * (1 + 2 * b.a) + b.a * 40), glow = near * Math.exp(-((b.y - py) ** 2) / 9000);
        cx.globalAlpha = Math.min(1, (Math.max(.12, tw) * (1 - f * .72) + glow + fall) * flash);
        const x = s.x + sway + push;
        cx.fillRect(x, b.y, b.s, b.s * 1.4);
        if (b.s > 2 || fall > .5) { cx.globalAlpha *= .28; cx.fillRect(x - 2, b.y - 2, b.s + 4, b.s * 1.4 + 4); }
      }
    }
    cx.globalAlpha = 1;
    looping = inView && !still && !document.hidden;
    if (looping) requestAnimationFrame(draw);
  };
  const wake = () => { if (!looping) { looping = true; requestAnimationFrame(draw); } };
  new ResizeObserver(() => { build(); wake(); }).observe(cv);
  new IntersectionObserver(e => { inView = e[0].isIntersecting; if (inView) wake(); }).observe(cv);
  document.addEventListener('visibilitychange', () => { if (inView && !document.hidden) wake(); });
  hall.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const r = cv.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; } }, { passive: true });
  hall.addEventListener('pointerleave', () => { px = py = -999; });

  const setLight = l => {
    if (hall.dataset.light !== l) { from = RGB[hall.dataset.light]; to = RGB[l]; since = still ? -9 : performance.now() / 1000; }
    hall.dataset.light = l; $(`input[name=light][value=${l}]`).checked = true; form.tint.value = l; wake();
  };
  $$('input[name=light]').forEach(r => r.addEventListener('change', () => setLight(r.value)));
  form.tint.addEventListener('change', () => { if (form.tint.value) setLight(form.tint.value); });

  /* Reservation: checks the details, then opens WhatsApp with the message written */
  const setMode = m => {
    form.mode.value = m;
    $$('[data-for]', form).forEach(f => f.hidden = f.dataset.for !== m);
  };
  $$('input[name=mode]').forEach(r => r.addEventListener('change', () => setMode(r.value)));
  $$('a[data-mode]').forEach(a => a.addEventListener('click', () => setMode(a.dataset.mode)));
  const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  form.date.min = today();
  ['date', 'time', 'guests', 'name'].forEach(n => form.elements[n].addEventListener('input', () => { $(`#e-${n}`).textContent = ''; form.elements[n].removeAttribute('aria-invalid'); }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const f = form.elements, m = f.mode.value, bad = [];
    const check = (n, key, ok) => {
      const el = f[n], msg = $(`#e-${n}`);
      if (ok) { msg.textContent = ''; el.removeAttribute('aria-invalid'); }
      else { msg.dataset.key = key; msg.textContent = T(key); el.setAttribute('aria-invalid', 'true'); bad.push(el); }
    };
    check('date', 'eDate', f.date.value && f.date.value >= today());
    check('time', 'eTime', m !== 'table' || (f.time.value >= '06:00' && f.time.value <= '23:00'));
    check('guests', 'eGuests', +f.guests.value >= 1);
    check('name', 'eName', f.name.value.trim());
    if (bad.length) return bad[0].focus();
    const lines = [T(m === 'table' ? 'mTable' : 'mHall'), `${T('mDate')}: ${f.date.value.split('-').reverse().join('.')}`];
    if (m === 'table') lines.push(`${T('mTime')}: ${f.time.value}`);
    lines.push(`${T('mGuests')}: ${f.guests.value}`);
    if (m === 'hall' && f.tint.value) lines.push(`${T('mLight')}: ${f.tint.selectedOptions[0].textContent}`);
    lines.push(`${T('mName')}: ${f.name.value.trim()}`);
    open(`${form.action}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
  });

  setLang(LANGS.includes(store.get('kristal-lang')) ? store.get('kristal-lang') : 'sq');
  setMode('table'); ends(); track();
  setInterval(tick, 20000);
  document.fonts && document.fonts.ready.then(track);
})();
