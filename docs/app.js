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

  // Motion, all of it short: the bearing behind the opening turns with the page, a product drawing runs for three seconds when it comes into view.
  root.classList.add('live');
  const eye = new IntersectionObserver(es => es.forEach(x => {
    if (!x.isIntersecting) return;
    eye.unobserve(x.target); x.target.classList.add('on'); setTimeout(() => x.target.classList.remove('on'), 3000);
  }), { threshold: .6 });
  root.querySelectorAll('.row').forEach(x => eye.observe(x));
  const balls = $('.balls'); let due;
  if (!calm.matches) addEventListener('scroll', () => { due ??= requestAnimationFrame(() => { due = undefined; if (scrollY < innerHeight * 1.5) balls.style.rotate = scrollY * .09 + 'deg'; }); }, { passive: true });
  // The phone bar steps aside while the request form or the end of the page is on screen.
  const seen = new Set(), io = new IntersectionObserver(es => {
    es.forEach(x => x.isIntersecting ? seen.add(x.target) : seen.delete(x.target));
    $('.bar').classList.toggle('off', seen.size > 0);
  });
  io.observe($('.quote')); io.observe($('.end'));
  msg();
}
}
