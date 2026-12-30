// Seal drawing + price request. No server: the message opens in WhatsApp or the mail app.
{
const WA = '213770779901', MAIL = 'karmex.kmx@gmail.com';
const store = {
  get() { try { return JSON.parse(sessionStorage.getItem('kmx') || '{}'); } catch { return {}; } },
  set(v) { try { sessionStorage.setItem('kmx', JSON.stringify(v)); } catch {} }
};

const calm = matchMedia('(prefers-reduced-motion:reduce)');

// A window too low for the 3D tour (a phone on its side) gets a plain opening. The keyboard of a phone also makes the
// window low, so there only a new width counts. Once the 3D runs, hall.js looks after this itself.
let known = 0;
const fit = () => {
  if (known === innerWidth && matchMedia('(pointer:coarse)').matches) return;
  known = innerWidth; document.querySelectorAll('.site:not(.has3d)').forEach(s => s.classList.toggle('low', innerHeight < 480));
};
fit(); addEventListener('resize', fit);

// "say" holds the figures to print, so labels stay exact while the shape is moving.
function sealSVG(d, D, b, say) {
  const s = Math.min(340 / D, 130 / b), R = D * s / 2, r = d * s / 2, w = b * s, h = R - r;
  const cy = 250, cx = 190, x = 500 - w / 2, W = '#F4F3F1', B = '#0865B4', K = '#080707', G = '#1E2024';
  const p = (u, v) => `${(x + u * w).toFixed(1)} ${(cy - R + v * h).toFixed(1)}`;
  const poly = a => 'M' + a.map(q => p(...q)).join('L') + 'Z';
  const half =
    `<path d="${poly([[0,0],[1,0],[1,.27],[.3,.27],[.3,.55],[.5,.6],[.56,.42],[.84,.42],[.88,.7],[.62,1],[.44,.82],[.24,.82],[.08,1],[0,.8]])}" fill="${B}"/>` +
    `<path d="M${p(.92,.135)}L${p(.15,.135)}L${p(.15,.68)}" fill="none" stroke="${W}" stroke-width="${Math.max(3, Math.min(w, h) * .07).toFixed(1)}"/>` +
    `<circle cx="${x + .7 * w}" cy="${cy - R + .43 * h}" r="${Math.min(w, h) * .1}" fill="${K}" stroke="${W}" stroke-width="3"/>`;
  const ring = (q, extra) => `<circle cx="${cx}" cy="${cy}" r="${q.toFixed(1)}" ${extra}/>`;
  const xd = x + w + 62, xD = xd + 58, yb = cy - R - 26;
  const dimV = (X, q, t) => `<path d="M${x + w + 6} ${cy - q}H${X + 8}M${x + w + 6} ${cy + q}H${X + 8}M${X} ${cy - q}V${cy - 20}M${X} ${cy + 20}V${cy + q}" stroke="#8A8F98" stroke-width="2"/><text x="${X}" y="${cy + 10}" text-anchor="middle">${t}</text>`;
  return `<path d="M${cx} ${cy - R}H${x}M${cx} ${cy + R}H${x}" stroke="#4a4e55" stroke-width="2" stroke-dasharray="4 7"/>` +
    ring(R, `fill="${B}"`) +
    ring(R - h * .27, `fill="none" stroke="${K}" stroke-width="3"`) +
    ring(r + h * .5, `fill="none" stroke="${W}" stroke-width="${Math.max(3, h * .09).toFixed(1)}" stroke-dasharray="5 3"`) +
    ring(r + h * .24, `fill="none" stroke="${K}" stroke-width="3"`) +
    ring(r, `fill="${G}" stroke="${W}" stroke-width="3"`) +
    `<path d="M${x - 34} ${cy - r}H${x + w + 34}V${cy + r}H${x - 34}Z" fill="${G}" stroke="${W}" stroke-width="3"/>` +
    half + `<g transform="matrix(1 0 0 -1 0 ${2 * cy})">${half}</g>` +
    `<path d="M${x} ${cy - R - 6}V${yb - 8}M${x + w} ${cy - R - 6}V${yb - 8}M${x} ${yb}H${x + w}" stroke="#8A8F98" stroke-width="2"/>` +
    `<text x="500" y="${yb - 14}" text-anchor="middle">${say[2]}</text>` + dimV(xd, r, say[0]) + dimV(xD, R, say[1]);
}

for (const root of document.querySelectorAll('.site')) {
  const $ = q => root.querySelector(q), F = n => root.querySelector(`[data-f="${n}"]`);
  const t = JSON.parse($('script[type="application/json"]').textContent);
  const saved = store.get();
  const dims = ['d', 'D', 'b'].map(F), people = ['who', 'city'].map(F);
  const box = $('.items'), blank = $('.item').cloneNode(true);
  const lines = () => [...box.querySelectorAll('.item')];
  const I = (line, n) => line.querySelector(`[data-i="${n}"]`);
  const read = line => ({ family: I(line, 'family').value, ref: I(line, 'ref').value.trim(), qty: I(line, 'qty').value.trim() });
  const fill = (line, v) => { for (const n in v) if (v[n] !== undefined) I(line, n).value = v[n]; };
  const addLine = v => { const line = blank.cloneNode(true); box.append(line); fill(line, v || {}); return line; };
  const show = line => { line.classList.remove('new'); void line.offsetWidth; line.classList.add('new'); };

  for (const e of [...dims, ...people]) if (saved[e.dataset.f]) e.value = saved[e.dataset.f];
  if (Array.isArray(saved.items)) saved.items.forEach((v, i) => i ? addLine(v) : fill(lines()[0], v));

  let now, frame;
  const paint = (v, say) => {
    $('.fixed').innerHTML = sealSVG(...v, say);
    $('.shaft').setAttribute('transform', `translate(190 250) scale(${v[0] * Math.min(340 / v[1], 130 / v[2]) / 2})`);
  };
  // The drawing slides from the old dimensions to the new ones; the first time, the seal grows on its shaft.
  const morph = to => {
    cancelAnimationFrame(frame);
    if (calm.matches || document.hidden) { now = to; return paint(to, to); }
    const first = !now, from = now || [to[0], to[0] * 1.04, to[2] * .2], span = first ? 900 : 350;
    let t0;
    const step = ts => {
      t0 ??= ts;
      const k = Math.min(1, (ts - t0) / span), q = 1 - (1 - k) ** 3;
      now = from.map((x, i) => x + (to[i] - x) * q);
      paint(now, to);
      if (k < 1) frame = requestAnimationFrame(step);
    };
    paint(from, to);
    frame = requestAnimationFrame(step);
  };
  const draw = () => {
    const [d, D, b] = dims.map(e => +e.value), ok = d > 0 && b > 0 && D > d;
    $('.err').hidden = ok;
    if (ok) morph([d, D, b]);
    return ok;
  };
  const msg = () => {
    const all = lines(), L = [t.hi], rtl = root.dir === 'rtl', mark = rtl ? '\u200e' : '', sep = rtl ? '، ' : ', ';
    all.forEach((line, i) => {
      const v = read(line);
      L.push((all.length > 1 ? `${i + 1}. ` : '') + [I(line, 'family').selectedOptions[0].text, v.ref && mark + v.ref, v.qty && `${t.qty}: ${v.qty}`].filter(Boolean).join(sep));
    });
    const who = people.map(e => e.value.trim()).filter(Boolean).join(', ');
    if (who) L.push('', who);
    const m = L.join('\n');
    box.classList.toggle('many', all.length > 1);
    $('.prev pre').textContent = m;
    $('[data-wa]').href = `https://wa.me/${WA}?text=${encodeURIComponent(m)}`;
    $('[data-mail]').href = `mailto:${MAIL}?subject=${encodeURIComponent(t.sub)}&body=${encodeURIComponent(m)}`;
  };
  const save = () => {
    const o = { items: lines().map(read), still: root.classList.contains('still') };
    for (const e of [...dims, ...people]) o[e.dataset.f] = e.value;
    store.set(o);
  };
  const update = () => { msg(); save(); };
  // A product or a drawn seal goes on the first line without a reference, or on a new one.
  const go = (family, ref) => {
    const line = lines().find(x => !read(x).ref) || addLine();
    fill(line, { family, ref });
    show(line);
    update();
    $('.quote').scrollIntoView();
    I(line, ref ? 'qty' : 'ref').focus({ preventScroll: true });
  };
  dims.forEach(e => e.addEventListener('input', () => { draw(); save(); }));
  $('.form').addEventListener('input', update);
  $('[data-add]').addEventListener('click', () => { const line = addLine({ family: read(lines().at(-1)).family }); show(line); update(); I(line, 'ref').focus(); });
  box.addEventListener('click', e => {
    const x = e.target.closest('[data-rem]');
    if (!x) return;
    x.closest('.item').remove(); update(); $('[data-add]').focus();
  });
  $('[data-seal]').addEventListener('click', () => { if (draw()) go('seal', dims.map(e => +e.value).join('x')); });
  root.querySelectorAll('[data-brand]').forEach(x => x.addEventListener('click', () => {
    go(x.dataset.brand, x.textContent + ' ');
    const r = lines().map(l => I(l, 'ref')).filter(r => r.value === x.textContent + ' ').at(-1);
    r.focus({ preventScroll: true }); r.setSelectionRange(r.value.length, r.value.length);
  }));
  root.querySelectorAll('[data-ask]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(a.dataset.ask); }));
  // Drawings only move while they are on screen, and one button stops them all.
  root.classList.add('live');
  const eye = new IntersectionObserver(es => es.forEach(x => {
    x.target.classList.toggle('on', x.isIntersecting);
    if (x.isIntersecting) x.target.classList.add('met');
  }), { threshold: .35 });
  root.querySelectorAll('.row, .draw').forEach(x => eye.observe(x));
  const stop = $('.motion'), names = [stop.title, stop.dataset.off];
  const still = v => { root.classList.toggle('still', v); stop.title = names[+v]; stop.setAttribute('aria-label', names[+v]); };
  still(!!saved.still);
  stop.addEventListener('click', () => { still(!root.classList.contains('still')); save(); });
  // The phone bar steps aside while the request form or the contact block is on screen.
  const seen = new Set(), io = new IntersectionObserver(es => {
    es.forEach(x => x.isIntersecting ? seen.add(x.target) : seen.delete(x.target));
    $('.bar').classList.toggle('off', seen.size > 0);
  });
  io.observe($('.quote')); io.observe($('.contact'));
  draw(); msg();
}
}
