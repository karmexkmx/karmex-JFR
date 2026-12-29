// Seal drawing + price request. No server: the message opens in WhatsApp or the mail app.
{
const WA = '213770779901', MAIL = 'karmex.kmx@gmail.com';
const store = {
  get() { try { return JSON.parse(sessionStorage.getItem('kmx') || '{}'); } catch { return {}; } },
  set(v) { try { sessionStorage.setItem('kmx', JSON.stringify(v)); } catch {} }
};

function sealSVG(d, D, b) {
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
    `<path d="M${cx - 14} ${cy}h28M${cx} ${cy - 14}v28" stroke="#8A8F98" stroke-width="2"/>` +
    `<path d="M${x - 34} ${cy - r}H${x + w + 34}V${cy + r}H${x - 34}Z" fill="${G}" stroke="${W}" stroke-width="3"/>` +
    half + `<g transform="matrix(1 0 0 -1 0 ${2 * cy})">${half}</g>` +
    `<path d="M${x} ${cy - R - 6}V${yb - 8}M${x + w} ${cy - R - 6}V${yb - 8}M${x} ${yb}H${x + w}" stroke="#8A8F98" stroke-width="2"/>` +
    `<text x="500" y="${yb - 14}" text-anchor="middle">${b}</text>` + dimV(xd, r, d) + dimV(xD, R, D);
}

for (const root of document.querySelectorAll('.site')) {
  const $ = q => root.querySelector(q), F = n => root.querySelector(`[data-f="${n}"]`);
  const t = JSON.parse($('script[type="application/json"]').textContent);
  const saved = store.get();
  const dims = ['d', 'D', 'b'].map(F), fields = ['family', 'ref', 'qty', 'who', 'city'].map(F);
  for (const e of [...dims, ...fields]) if (saved[e.dataset.f]) e.value = saved[e.dataset.f];

  const save = () => { const o = store.get(); for (const e of [...dims, ...fields]) o[e.dataset.f] = e.value; store.set(o); };
  const draw = () => {
    const [d, D, b] = dims.map(e => +e.value), ok = d > 0 && b > 0 && D > d;
    $('.err').hidden = ok;
    if (ok) $('.draw svg').innerHTML = sealSVG(d, D, b);
    return ok;
  };
  const msg = () => {
    const L = [t.hi];
    for (const e of fields) {
      const v = e.tagName === 'SELECT' ? e.selectedOptions[0].text : e.value.trim();
      if (v) L.push(`${e.dataset.l}: ${e.dataset.f === 'ref' && root.dir === 'rtl' ? '\u200e' : ''}${v}`);
    }
    const m = L.join('\n');
    $('.prev pre').textContent = m;
    $('[data-wa]').href = `https://wa.me/${WA}?text=${encodeURIComponent(m)}`;
    $('[data-mail]').href = `mailto:${MAIL}?subject=${encodeURIComponent(t.sub)}&body=${encodeURIComponent(m)}`;
  };
  const go = (family, ref) => {
    F('family').value = family;
    if (ref !== undefined) F('ref').value = ref;
    msg(); save();
    $('.quote').scrollIntoView();
    F(ref ? 'qty' : 'ref').focus({ preventScroll: true });
  };
  dims.forEach(e => e.addEventListener('input', () => { draw(); save(); }));
  fields.forEach(e => e.addEventListener('input', () => { msg(); save(); }));
  $('[data-seal]').addEventListener('click', () => { if (draw()) go('seal', dims.map(e => +e.value).join('x')); });
  root.querySelectorAll('[data-ask]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(a.dataset.ask); }));
  draw(); msg();
}
}
