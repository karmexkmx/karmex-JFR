// Price request. No server: the message opens in WhatsApp or the mail app.
{
const WA = '213770779901', MAIL = 'karmex.kmx@gmail.com';
const store = {
  get() { try { return JSON.parse(sessionStorage.getItem('kmx') || '{}'); } catch { return {}; } },
  set(v) { try { sessionStorage.setItem('kmx', JSON.stringify(v)); } catch {} }
};
const calm = matchMedia('(prefers-reduced-motion:reduce)');

for (const root of document.querySelectorAll('.site')) {
  const $ = q => root.querySelector(q), F = n => root.querySelector(`[data-f="${n}"]`);
  const t = JSON.parse($('script[type="application/json"]').textContent);
  const saved = store.get();
  const people = ['who', 'city', 'tel'].map(F), note = F('note'), words = [...people, note];
  const box = $('.items'), blank = $('.item').cloneNode(true);
  const lines = () => [...box.querySelectorAll('.item')];
  const I = (line, n) => line.querySelector(`[data-i="${n}"]`);
  const MAKES = JSON.parse(box.dataset.makes), picks = line => [...line.querySelectorAll('.makes button')], on = b => b.getAttribute('aria-pressed') === 'true';
  const read = line => ({ family: I(line, 'family').value, ref: I(line, 'ref').value.trim(), qty: I(line, 'qty').value.trim(), brand: picks(line).filter(on).map(b => b.textContent) });
  // Each family has its own brands and its own example. Choosing another family keeps only the brands that exist there.
  const makes = (line, chosen = []) => {
    I(line, 'ref').placeholder = I(line, 'family').selectedOptions[0].dataset.ph;
    picks(line).forEach(b => b.remove());
    for (const m of MAKES[I(line, 'family').value]) {
      const b = document.createElement('button');
      b.type = 'button'; b.dir = 'ltr'; b.textContent = m; b.setAttribute('aria-pressed', chosen.includes(m));
      line.querySelector('.makes').append(b);
    }
  };
  const fill = (line, { brand, ...v }) => {
    for (const n in v) if (v[n] !== undefined) I(line, n).value = v[n];
    makes(line, brand || read(line).brand);
  };
  const addLine = v => { const line = blank.cloneNode(true); box.append(line); fill(line, v || {}); return line; };
  const show = line => { line.classList.remove('new'); void line.offsetWidth; line.classList.add('new'); };

  for (const e of words) if (saved[e.dataset.f]) e.value = saved[e.dataset.f];
  if (Array.isArray(saved.items)) saved.items.forEach((v, i) => i ? addLine(v) : fill(lines()[0], v));

  const msg = () => {
    const all = lines(), L = [t.hi], rtl = root.dir === 'rtl', mark = rtl ? '\u200e' : '', sep = rtl ? '،\u200f ' : ', '; // the marks keep numbers and Latin names in place in an Arabic message
    all.forEach((line, i) => {
      const v = read(line);
      L.push((all.length > 1 ? `${i + 1}. ` : '') + [I(line, 'family').selectedOptions[0].text, v.brand.join(' / '), v.ref && mark + v.ref, v.qty && `${t.qty}: ${v.qty}`].filter(Boolean).join(sep));
    });
    const who = people.map(e => e.value.trim() && (e === people[2] ? mark : '') + e.value.trim()).filter(Boolean).join(sep);
    for (const x of [note.value.trim(), who]) if (x) L.push('', x);
    const m = L.join('\n');
    box.classList.toggle('many', all.length > 1);
    $('.prev pre').textContent = m;
    $('[data-wa]').href = `https://wa.me/${WA}?text=${encodeURIComponent(m)}`;
    $('[data-mail]').href = `mailto:${MAIL}?subject=${encodeURIComponent(t.sub)}&body=${encodeURIComponent(m)}`;
  };
  const update = () => {
    msg();
    const o = { ...store.get(), items: lines().map(read) };
    for (const e of words) o[e.dataset.f] = e.value;
    store.set(o);
  };
  // A product or a brand goes on a line of its family that still waits for a reference, or on an empty one, or on a new one.
  const go = (family, brand) => {
    const open = lines().filter(x => !read(x).ref);
    const line = open.find(x => read(x).family === family) || open.find(x => !read(x).brand.length) || addLine(), had = read(line);
    fill(line, { family, brand: brand && [...new Set([...(had.family === family ? had.brand : []), brand])] });
    show(line);
    update();
    $('.quote').scrollIntoView();
    I(line, 'ref').focus({ preventScroll: true });
  };
  $('.form').addEventListener('input', e => { if (e.target.dataset.i === 'family') makes(e.target.closest('.item'), read(e.target.closest('.item')).brand); update(); });
  $('[data-add]').addEventListener('click', () => { const line = addLine({ family: read(lines().at(-1)).family }); show(line); update(); I(line, 'ref').focus(); });
  box.addEventListener('click', e => {
    const m = e.target.closest('.makes button'), x = e.target.closest('[data-rem]');
    if (m) { m.setAttribute('aria-pressed', !on(m)); return update(); }
    if (!x) return;
    x.closest('.item').remove(); update(); $('[data-add]').focus();
  });
  root.querySelectorAll('[data-brand]').forEach(x => x.addEventListener('click', () => go(x.dataset.brand, x.dataset.name)));
  root.querySelectorAll('[data-ask]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(a.dataset.ask); }));

  // The story: every part arrives the way it is fitted in real life. A seal is pressed in, a bearing rolls, a belt goes round its pulleys, a filter is screwed on.
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => 1 - (1 - x) ** 3;
  const hero = $('.hero'), scene = $('.scene'), eye0 = $('.hero .z'), bore = $('.bore'), foot = $('.foot'), look = $('.look'), top = $('.top');
  const chaps = [...root.querySelectorAll('.chap')].map(s => ({ s, k: s.dataset.chap, z: [...s.querySelectorAll('.z')], belt: s.querySelector('.strap') }));
  const marks = [...root.querySelectorAll('.none .z')], tones = [...root.querySelectorAll('main>section,.end')];
  const extra = new WeakMap(), turned = z => extra.get(z)?.a || 0;
  let at, due, big, still;
  const measure = () => { // where the first zero stands, and how far to go through it
    scene.style.transform = 'none';
    const a = scene.getBoundingClientRect(), b = eye0.getBoundingClientRect();
    at = { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, w: a.width, h: a.height };
    big = Math.log(Math.hypot(a.width, a.height) / (b.width * .42));
    scene.style.transformOrigin = `${at.x}px ${at.y}px`;
  };
  const arrive = ({ k, z, belt, s }, q, y, vw) => {
    s.style.setProperty('--told', clamp((q - .8) * 5));
    z.forEach((el, i) => {
      const into = el.firstElementChild, spin = y * .1 + turned(el);
      if (k === 'seal') { const p = clamp((q - i * .3) / .7), e = ease(p); into.style.cssText = `opacity:${clamp(p * 5)};transform:scale(${2.2 - 1.2 * e})`; }
      if (k === 'bearing') { const x = (1 - ease(q)) * vw, b = x / (el.offsetWidth / 2); into.style.transform = `translateX(${x}px)`; el.style.setProperty('--b', `${b}rad`); el.style.setProperty('--a', `${b * 23 + spin}deg`); }
      if (k === 'belt') { const e = ease(clamp(q / .5)); into.style.cssText = `opacity:${clamp(q * 6)};transform:scale(${.3 + .7 * e})`; el.style.setProperty('--a', `${spin * 2}deg`); }
      if (k === 'filter') { const e = ease(q); into.style.cssText = `opacity:${clamp(q * 5)};transform:scale(${2.6 - 1.6 * e})`; el.style.setProperty('--a', `${(e - 1) * 640 + turned(el)}deg`); }
    });
    if (belt) { const p = clamp((q - .45) / .55); belt.style.cssText = `--run:${-y * .06 - turned(z[0]) * .12}`; belt.firstElementChild.style.cssText = `stroke-dasharray:${p * 100} 100`; belt.lastElementChild.style.opacity = p === 1 ? 1 : 0; }
  };
  const frame = () => {
    due = 0;
    if (root.hidden) return;
    if (!at) measure();
    const vh = innerHeight, vw = innerWidth, h = hero.getBoundingClientRect();
    let tone = tones.find(s => s.getBoundingClientRect().bottom > 40) || tones.at(-1), name = tone.dataset.tone || 'black';
    if (h.bottom > -50) {
      const p = clamp(-h.top / Math.max(1, h.height - vh)), q = clamp(p / .74), e = q * q * (3 - 2 * q), m = ease(q);
      scene.style.willChange = 'transform'; clearTimeout(still); still = setTimeout(() => { scene.style.willChange = 'auto'; }, 180); // smooth while it moves, sharp when it stops
      scene.style.transform = q ? `translate(${(at.w / 2 - at.x) * m}px,${(at.h / 2 - at.y) * m}px) scale(${Math.exp(big * e)})` : 'none';
      bore.style.opacity = clamp(p * 6); foot.style.opacity = 1 - clamp(p * 5); foot.inert = p > .2; look.style.opacity = clamp((p - .68) * 9); look.style.transform = `scale(${.9 + .1 * ease(clamp((p - .66) * 4))})`;
      top.classList.toggle('away', p > .05 && p < .62); // the giant letters pass where the menu stands
      eye0.style.setProperty('--a', `${-h.top * .16 + turned(eye0)}deg`);
      if (tone === hero && q > .72) name = 'black';
    }
    for (const c of chaps) {
      const r = c.s.getBoundingClientRect();
      if (r.bottom > -60 && r.top < vh + 60) arrive(c, clamp((vh * .5 - r.top) / (vh * .95)), vh - r.top, vw);
    }
    for (const z of marks) { const r = z.getBoundingClientRect(); if (r.bottom > 0 && r.top < vh) z.style.setProperty('--a', `${(vh - r.top) * .12}deg`); }
    top.dataset.tone = name; top.classList.toggle('solid', !tone.querySelector('.stage') || tone.getBoundingClientRect().bottom < vh - 2); // and while a screen leaves, so nothing shows through the menu
  };
  const ask = () => { due ||= requestAnimationFrame(frame); };
  // A touch sends a part spinning; it slows down by itself.
  const spin = z => {
    const o = extra.get(z) || { a: 0, v: 0 }, run = !o.v; extra.set(z, o); o.v = Math.min(o.v + 13, 26);
    const on = () => { o.a += o.v; o.v *= .982; if (o.v < .04) o.v = 0; ask(); if (o.v) requestAnimationFrame(on); };
    if (run) requestAnimationFrame(on);
  };
  if (!calm.matches) {
    root.classList.add('live');
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', () => { at = 0; ask(); });
    document.fonts?.ready.then(() => { at = 0; ask(); });
    root.querySelectorAll('.hero .z,.chap .z').forEach(z => z.addEventListener('click', () => { if (z.closest('.loop')) z.closest('.loop').querySelectorAll('.z').forEach(spin); else spin(z); }));
    ask();
  } else addEventListener('scroll', () => requestAnimationFrame(() => { const t = tones.find(s => s.getBoundingClientRect().bottom > 40) || tones.at(-1); top.dataset.tone = t.dataset.tone || 'black'; top.classList.toggle('solid', !t.querySelector('.stage')); }), { passive: true });
  root.querySelectorAll('.menu a').forEach(a => a.addEventListener('click', () => { $('.menu').open = false; }));
  // The phone bar steps aside while the request form or the end of the page is on screen.
  const seen = new Set(), io = new IntersectionObserver(es => {
    es.forEach(x => x.isIntersecting ? seen.add(x.target) : seen.delete(x.target));
    $('.bar').classList.toggle('off', seen.size > 0);
  });
  io.observe($('.quote')); io.observe($('.end'));
  msg();
}
}
