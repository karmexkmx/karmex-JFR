// The label in the hero: a KMX box label that builds itself out of tiles, stays to be read, breaks apart, and comes back
// as the next product family. Two clocks draw everything: a = seconds since the tiles set off, z = seconds since the
// label was told to leave (negative while it stays). Lengths are label units (420 across); U is one unit in pixels.
{
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const clip = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const ease = x => 1 - (1 - clip(x)) ** 3, settle = x => 1 - (1 - clip(x)) ** 5, pull = x => clip(x) ** 3;
const turn = x => (x = clip(x)) < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2;
const bell = (x, w) => Math.exp(-((x / w) ** 2));
// the same scatter of tiles on every visit
const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const LOCK = 2.2;               // the tiles are in place and the printed label takes over
const READ = 10.5, ASKED = 18;  // how long a label stays: by itself, or when the visitor picked it
const LEAVE = .4, EMPTY = 1.72; // after the order to leave: the print has faded and the tiles go, then the bench is empty

function setup(root) {
  const $ = q => root.querySelector(q), all = (q, from = root) => [...from.querySelectorAll(q)];
  const tag = $('.tag'), rig = $('.rig'), floor = $('.floor'), tiles = $('.tiles'), sheet = $('.sheet'), sheen = $('.sheen'), ask = $('.ask');
  const mark = $('.mark>div'), perf = $('.perf'), chat = all('.chat .clip>*'), qr = $('.qr'), corners = all('.corner'), rtl = root.dir === 'rtl';
  const picks = all('[data-pick]');
  const faces = all('.face').map(f => ({ f, pic: f.querySelector('.pic'), kind: f.querySelector('.kind p'), reels: all('.reel', f), feet: all('.mean', f), bars: all('.bars rect', f) }));

  // the QR modules, each on its own, with their distance from the middle
  const whole = $('.code .all'), half = 12, modules = [];
  for (const [, x, y] of whole.getAttribute('d').matchAll(/M(\d+) (\d+)/g)) {
    const m = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    for (const [k, v] of Object.entries({ x: -.5, y: -.5, width: 1, height: 1, rx: .22 })) m.setAttribute(k, v);
    modules.push({ m, at: `translate(${+x + .5} ${+y + .5})`, d: Math.hypot(x - half, y - half) });
  }
  whole.replaceWith(...modules.map(o => o.m));

  let U = 1, W = 0, H = 0, cells = [], keep = {}, blurs = true;
  let cur = 0, next = null, a = 0, z = -1, stay = READ, held = false, seen = false, raf = 0, last = 0, printed = false;

  // Cut the label into tiles for the present format (7 rows, or 6 on a phone), and note where the words are: a tile on
  // its way in or out fades before it crosses them.
  function cut() {
    const w = tag.offsetWidth, h = tag.offsetHeight; if (!w || (w === W && h === H)) return;
    W = w; H = h; U = W / 420; blurs = innerWidth > 860;
    const rows = Math.round(H / U / 84), tear = +getComputedStyle(tag).getPropertyValue('--p'), R = dice(7), far = Math.hypot(168, rows * 42 - 42);
    if (rows !== cells.rows) {
      cells = []; cells.rows = rows; tiles.textContent = '';
      for (let r = 0; r < rows; r++) for (let c = 0; c < 5; c++) {
        const el = document.createElement('div'), X = c * 84 + 42 - 210, Y = r * 84 + 42 - rows * 42, off = Math.hypot(X, Y) / far;
        const way = Math.atan2(Y, X) + (R() - .5) * 1.2, long = 420 + R() * 360, u = n => `calc(var(--u)*${n})`;
        el.className = 'tile'; el.style.cssText = `left:${u(c * 84)};top:${u(r * 84)}`; el.innerHTML = '<b></b><i></i>';
        const [slice, flash] = el.children; slice.style.backgroundPosition = `${u(-c * 84)} ${u(-r * 84)}`;
        if ((c === 0 || c === 4) && (r * 84 === tear || (r + 1) * 84 === tear)) for (const p of [slice, flash]) p.style.mask = p.style.webkitMask = `radial-gradient(circle at ${c ? '100%' : 0} ${r * 84 === tear ? 0 : '100%'},transparent ${u(14)},#000 ${u(15)})`;
        tiles.append(el);
        cells.push({ el, flash, X, Y, x: Math.cos(way) * long, y: Math.sin(way) * long, d: R() * 900 - 500, rx: (R() - .5) * 200, ry: (R() - .5) * 240, rz: (R() - .5) * 120,
          on: .1 + off * .76 + R() * .18, off: (1 - off) * .28 + R() * .12, wave: 1.62 + (c + r) / (rows + 3) * .5 });
      }
    }
    const t = tag.getBoundingClientRect(), h1 = $('.bench h1').getBoundingClientRect(), side = h1.right <= t.left || h1.left >= t.right;
    const words = side ? [h1, ...all('.lead,.acts,.picks', $('.bench')).map(e => e.getBoundingClientRect())] : [h1];
    keep = side ? rtl ? { right: Math.min(...words.map(r => r.left)) - t.right } : { left: t.left - Math.max(...words.map(r => r.right)) } : { top: t.top - h1.bottom };
  }

  function fly() {
    for (const t of cells) {
      const home = settle(a - t.on) * (1 - pull((z - LEAVE - t.off) / .9)), q = 1 - home, s = 1800 / (1800 - t.d * q);
      // where the tile shows on screen, near enough, to keep it off the words
      const x = 210 + (t.X + t.x * q) * s, y = cells.rows * 42 + (t.Y + t.y * q) * s;
      let clear = 1;
      if (keep.left !== undefined) clear = clip(((x - 42 * s) * U + keep.left - 6) / 80);
      if (keep.right !== undefined) clear = clip((W - (x + 42 * s) * U + keep.right - 6) / 80);
      if (keep.top !== undefined) clear = clip(((y - 42 * s) * U + keep.top - 2) / 44);
      const st = t.el.style;
      st.opacity = clip(home * 2.2) * Math.max(clear, 1 - q * 9); // at home it is always solid
      st.transform = q < .0005 ? 'none' : `translate3d(${t.x * q * U}px,${t.y * q * U}px,${t.d * q * U}px) rotateX(${t.rx * q}deg) rotateY(${t.ry * q}deg) rotateZ(${t.rz * q}deg) scale(${.96 + .04 * home})`;
      st.filter = blurs && q > .05 ? `blur(${(q * q * 6 * U).toFixed(1)}px)` : '';
      t.flash.style.opacity = z < 0 ? (bell(a - t.on - .62, .1) * .85 + bell(a - t.wave, .08) * .6).toFixed(3) : 0;
    }
  }

  // What is printed on the label, c seconds into the printing; g = 1 … 0 as it fades out
  function print(c, g) {
    const f = faces[cur], rise = (el, k) => { el.style.transform = `translateY(${(1 - ease(k)) * 110}%)`; el.style.opacity = clip(k * 3) * g; };
    rise(mark, c / .5);
    const p = ease((c - .1) / .5); f.pic.style.transform = `scale(${.86 + .14 * p})`; f.pic.style.opacity = p * g;
    rise(f.kind, (c - .25) / .4);
    f.reels.forEach((el, i) => {
      const k = turn((c - .3 - i * .09) / 1.1);
      el.style.transform = `translateY(${(1 - k) * (el.children.length - 1) * 100}%)`; el.style.opacity = clip((c - .3) * 4) * g;
      el.style.filter = k > 0 && k < 1 ? `blur(${(Math.sin(k * Math.PI) * 2.4 * U).toFixed(1)}px)` : '';
    });
    f.feet.forEach((el, i) => { const k = ease((c - .9 - i * .08) / .5); el.style.opacity = k * g; el.style.transform = `translateY(${(1 - k) * 12 * U}px)`; });
    const cut = (1 - ease((c - 1.1) / .7)) * 100; perf.style.clipPath = rtl ? `inset(0 0 0 ${cut}%)` : `inset(0 ${cut}% 0 0)`; perf.style.opacity = g;
    rise(chat[0], (c - 1.25) / .4); rise(chat[1], (c - 1.35) / .45);
    f.bars.forEach((el, i) => { const k = ease((c - 1.45 - i * .012) / .3); el.setAttribute('transform', `translate(0 ${(1 - k) * 42}) scale(1 ${k})`); el.style.opacity = k * g; });
    qr.style.opacity = ease((c - 1.2) / .4) * g;
    if (!qr.offsetWidth) return;
    corners.forEach((el, i) => { const k = ease((c - 1.4 - i * .08) / .45); el.setAttribute('transform', `translate(${el.dataset.at}) translate(3.5 3.5) scale(${.4 + .6 * k}) rotate(${(1 - k) * -90}) translate(-3.5 -3.5)`); el.style.opacity = k; });
    for (const o of modules) { const k = ease((c - 1.6 - o.d * .05) / .3); o.m.setAttribute('transform', `${o.at} scale(${k})`); }
  }

  function draw() {
    const up = a >= LOCK && z < LEAVE, c = a - LOCK;
    tiles.style.visibility = up ? 'hidden' : 'visible'; sheet.style.visibility = up ? 'visible' : 'hidden';
    if (!up) { fly(); printed = false; }
    else if (c < 3.2 || z >= 0 || !printed) { print(c, 1 - clip(z / .35)); printed = c >= 3.2 && z < 0; }
    const gleam = c > 6.4 ? (c - 6.4) / 1.1 : (c - 2.5) / 1.1, lit = up && z < 0 && gleam > 0 && gleam < 1.2;
    sheen.style.visibility = lit ? 'visible' : 'hidden'; if (lit) sheen.style.transform = `translateX(${(gleam - .6) * (rtl ? -100 : 100)}%)`;
    const sway = clip((a - 1.2) / 1.2) * (1 - clip((z - LEAVE) / .9)), yaw = Math.sin((a - 1.2) * .9) * 7 * sway, pitch = (Math.cos((a - 1.2) * .7) * 4 + 2) * sway;
    pose(yaw, pitch, ease((a - .6) / 1.4) * (1 - ease((z - LEAVE) / .8)));
  }
  function pose(yaw, pitch, dark) {
    rig.style.transform = `rotateX(${pitch}deg) rotateY(${yaw}deg)`;
    floor.style.opacity = dark; floor.style.transform = `translateX(${-yaw * 3 * U}px) scaleX(${1 - Math.abs(yaw) / 60})`;
  }

  const press = i => picks.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  function show(i) {
    cur = i; faces.forEach((o, k) => o.f.hidden = k !== i);
    ask.dataset.ask = faces[i].f.dataset.face; tag.setAttribute('aria-label', faces[i].f.dataset.say); press(i); printed = false;
  }
  const frozen = () => calm.matches || root.classList.contains('still');
  // no movement: the finished label, slightly turned
  function rest() {
    cancelAnimationFrame(raf); raf = 0; if (next !== null) { show(next); next = null; }
    a = LOCK + 4; z = -1; stay = READ;
    tiles.style.visibility = 'hidden'; sheet.style.visibility = 'visible'; sheen.style.visibility = 'hidden'; print(99, 1); pose(rtl ? 7 : -7, 2, 1);
  }
  function tick(now) {
    raf = 0; const dt = Math.min((now - last) / 1000 || 0, .05); last = now; a += dt;
    if (z >= 0) {
      z += dt;
      if (z > EMPTY) { show(next); next = null; a = 0; z = -1; }
    } else if (held) a = Math.min(a, stay - 1); // under the pointer it waits: to be read, scanned or clicked
    else if (a > stay) { stay = READ; z = 0; next = (cur + 1) % faces.length; press(next); }
    draw(); wake();
  }
  const wake = () => { if (seen && !raf && !frozen()) raf = requestAnimationFrame(t => { if (t - last > 500) last = t; tick(t); }); };
  const change = () => { cut(); tag.classList.add('ready'); if (frozen()) rest(); else { draw(); wake(); } };

  picks.forEach((b, i) => b.addEventListener('click', () => {
    if (i === (next ?? cur)) return;
    press(i); next = i; stay = ASKED;
    if (frozen()) return rest();
    if (z < 0) z = a >= LOCK ? 0 : LEAVE; // still in pieces: turn round at once
    wake();
  }));
  tag.addEventListener('pointerenter', e => { held = e.pointerType === 'mouse'; });
  tag.addEventListener('pointerleave', () => { held = false; });
  new MutationObserver(change).observe(root, { attributes: true, attributeFilter: ['class'] });
  calm.addEventListener('change', change);
  const fonts = [600, 700].map(n => document.fonts.load(`${n} 90px "Barlow Semi Condensed"`)).concat(rtl ? document.fonts.load('600 90px "Cairo"', 'ق') : []);
  let open = false;
  Promise.race([Promise.all(fonts).catch(() => 0), new Promise(r => setTimeout(r, 1500))]).then(() => {
    open = true; last = performance.now(); change();
    new ResizeObserver(change).observe(tag);
  });
  new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; tag.classList.toggle('on', seen); if (open && seen) wake(); }, { threshold: .15 }).observe(tag);
}
document.querySelectorAll('.site').forEach(setup);
}
