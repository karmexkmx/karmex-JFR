// The KARMEX hall: a dark round room, a ring lamp, a turning platform and the four products, drawn in three.js.
// Every part is built here from its real construction (no model files), so it can also be taken apart.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

/* ── materials ── */
const metal = (color, roughness = .24) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness });
const M = {
  steel: metal(0xd6d9de, .2), satin: metal(0xa9adb4, .38), dark: metal(0x4a4e55, .42), ball: metal(0xf2f4f7, .08),
  rubber: new THREE.MeshPhysicalMaterial({ color: 0x034c92, roughness: .5, clearcoat: .3, clearcoatRoughness: .4 }),
  black: new THREE.MeshPhysicalMaterial({ color: 0x17191c, roughness: .55, clearcoat: .25, clearcoatRoughness: .5 }),
  paint: new THREE.MeshPhysicalMaterial({ color: 0x03458a, metalness: .15, roughness: .32, clearcoat: 1, clearcoatRoughness: .1 }),
  paper: new THREE.MeshStandardMaterial({ color: 0xe9e2cf, roughness: .9, side: THREE.DoubleSide }),
};

/* ── geometry helpers ── */
// Softens the corners of a closed [radius, z] outline, so edges catch the lamp the way machined parts do.
function soften(pts, r) {
  const out = [];
  pts.forEach((p, i) => {
    const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length];
    const toward = q => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(r, L * .4) / L; return [mix(p[0], q[0], k), mix(p[1], q[1], k)]; };
    const s = toward(a), t = toward(b);
    for (let j = 0; j <= 4; j++) { const k = j / 4, u = 1 - k; out.push([0, 1].map(n => u * u * s[n] + 2 * u * k * p[n] + k * k * t[n])); }
  });
  return out;
}
// Turns a closed outline of [radius, z] points round the z axis. Normals are worked out from the outline itself:
// corners sharper than the crease angle stay sharp, everything else is smooth.
function turned(pts, mat, r = .012, crease = .6) {
  const o = soften(pts, r), n = o.length, N = 160;
  let area = 0; o.forEach((p, i) => { const q = o[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; });
  const side = Math.sign(area), face = o.map((p, i) => { const q = o[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [side * (q[1] - p[1]) / L, -side * (q[0] - p[0]) / L]; });
  const blend = (a, b) => { if (a[0] * b[0] + a[1] * b[1] < Math.cos(crease)) return a; const x = a[0] + b[0], y = a[1] + b[1], L = Math.hypot(x, y); return [x / L, y / L]; };
  const pos = [], nor = [], idx = [];
  for (let i = 0; i < n; i++) {
    const p = o[i], q = o[(i + 1) % n], np = blend(face[i], face[(i + n - 1) % n]), nq = blend(face[i], face[(i + 1) % n]), base = pos.length / 3;
    for (let k = 0; k <= N; k++) { const a = k / N * TAU, c = Math.cos(a), s = Math.sin(a); for (const [v, m] of [[p, np], [q, nq]]) { pos.push(v[0] * c, v[0] * s, v[1]); nor.push(m[0] * c, m[0] * s, m[1]); } }
    for (let k = 0; k < N; k++) { const b = base + k * 2; side > 0 ? idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3) : idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return new THREE.Mesh(g, mat);
}
const ringOf = (ri, ro, z0, z1) => [[ri, z0], [ro, z0], [ro, z1], [ri, z1]];
function disc(r, z, mat, x = 0, y = 0) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48), mat); m.position.set(x, y, z); return m; }
const part = (g, mesh, from, to) => { g.add(mesh); (g.userData.parts ||= []).push([mesh, from, to]); return mesh; };

/* ── the four products: each returns a group about one unit in radius; parts carry [closed, open] offsets ── */
function seal() {
  const g = new THREE.Group(), w = .4, v = .36;
  const at = ([u, k]) => [1 - k * v, -w / 2 + u * w];
  const lip = [[0, 0], [1, 0], [1, .27], [.3, .27], [.3, .55], [.5, .6], [.56, .42], [.84, .42], [.88, .7], [.62, 1], [.44, .82], [.24, .82], [.08, 1], [0, .8]].map(at);
  part(g, turned(lip, M.rubber, .02), [0, 0, 0], [0, 0, 0]);
  // steel case: an L-shaped ring, bonded inside the rubber
  part(g, turned([[.985, -w * .34], [.985, w * .44], [.955, w * .44], [.955, -w * .27], [.77, -w * .27], [.77, -w * .34]], M.steel, .008), [0, 0, 0], [0, 0, -.62]);
  // garter spring
  const N = 150, pts = [];
  for (let i = 0; i <= N * 10; i++) { const a = i / (N * 10) * TAU, c = i / 10 * TAU, r = .795 + .036 * Math.cos(c); pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, .036 * Math.sin(c))); }
  const spring = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'centripetal'), N * 10, .0105, 5, true), M.ball);
  part(g, spring, [0, 0, w * .13], [0, 0, .55]);
  // the shaft it seals
  const shaft = new THREE.Group();
  shaft.add(turned([[0, -.5], [.625, -.5], [.625, .22], [.595, .25], [0, .25]], M.satin, .01));
  shaft.add(turned(ringOf(0, .1, .245, .254), M.dark, .002));
  const key = new THREE.Mesh(new THREE.BoxGeometry(.13, .12, .3), M.black); key.position.set(0, .54, .105); shaft.add(key);
  part(g, shaft, [0, 0, 0], [0, 0, -1.25]);
  g.userData.tags = [['spring', spring, .8], ['lip', g.children[0], 1], ['case', g.children[1], .985], ['shaft', shaft, .62]];
  g.userData.spin = dt => { shaft.rotation.z -= dt * .9; };
  return g;
}
function bearing() {
  const g = new THREE.Group(), w = .46, rb = .148, pr = .715, n = 9;
  const groove = (r0, sign) => Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - .5) * 1.9; return [pr + sign * Math.cos(a) * (rb + .006), Math.sin(a) * (rb + .006)]; });
  const h = w / 2;
  const outer = part(g, turned([[1, h], [1, -h], [.845, -h], ...groove(0, 1), [.845, h]], M.steel, .012, .5), [0, 0, 0], [0, 0, -.55]);
  const inner = part(g, turned([[.44, -h], [.44, h], [.585, h], ...groove(0, -1).reverse(), [.585, -h]], M.steel, .012, .5), [0, 0, 0], [0, 0, .35]);
  const train = new THREE.Group();
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(rb, 40, 28), M.ball, n), m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) balls.setMatrixAt(i, m4.makeTranslation(Math.cos(i * TAU / n) * pr, Math.sin(i * TAU / n) * pr, 0));
  train.add(balls);
  // cage: two wavy steel strips riveted between the balls
  for (const s of [-1, 1]) {
    const K = 360, pos = [], idx = [];
    for (let i = 0; i <= K; i++) {
      const a = i / K * TAU, d = Math.abs(((a * n / TAU + .5) % 1) - .5) * TAU / n * pr; // distance to the nearest ball
      const z = s * (d < rb + .012 ? Math.sqrt(Math.max((rb + .014) ** 2 - d * d, 0)) : 0) + s * .008;
      for (const r of [pr - .062, pr + .062]) pos.push(Math.cos(a) * r, Math.sin(a) * r, z);
      if (i < K) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const strip = M.satin.clone(); strip.side = THREE.DoubleSide; train.add(new THREE.Mesh(geo, strip));
  }
  part(g, train, [0, 0, 0], [0, 0, -.1]);
  // 2RS: a rubber seal on each side
  for (const s of [-1, 1]) {
    const cover = part(g, turned([[.592, s * (h - .035)], [.838, s * (h - .035)], [.838, s * (h - .008)], [.8, s * (h - .008)], [.79, s * (h - .018)], [.64, s * (h - .018)], [.63, s * (h - .008)], [.592, s * (h - .008)]], M.rubber, .006), [0, 0, 0], [0, 0, s > 0 ? .95 : -1.05]);
    cover.name = 'cover'; cover.userData.front = s > 0;
  }
  g.userData.tags = [['cover', g.children.find(m => m.name === 'cover' && m.userData.front), .83], ['inner', inner, .58], ['balls', train, .86], ['outer', outer, 1]];
  g.userData.spin = dt => { inner.rotation.z -= dt * 1.1; train.rotation.z -= dt * .45; };
  return g;
}
function belt() {
  const g = new THREE.Group(), r1 = .56, r2 = .34, x1 = -.44, x2 = .66, W = .5, D = x2 - x1, al = Math.acos((r1 - r2) / D);
  // the path of the belt: two arcs and two straight runs
  const path = [], add = (x, y, nx, ny) => path.push([x, y, nx, ny]);
  const arc = (cx, r, a0, a1, k) => { for (let i = 0; i <= k; i++) { const a = mix(a0, a1, i / k); add(cx + Math.cos(a) * r, Math.sin(a) * r, Math.cos(a), Math.sin(a)); } };
  const run = (a, k, back) => { for (let i = 1; i < k; i++) { const t = back ? 1 - i / k : i / k, c = Math.cos(a), s = Math.sin(a); add(mix(x1 + c * r1, x2 + c * r2, t), mix(s * r1, s * r2, t), c, s); } };
  arc(x2, r2, -al, al, 48); run(al, 24, true); arc(x1, r1, al, TAU - al, 72); run(-al, 24, false);
  // section: flat back outside, six ribs inside
  const sec = [[.062, -W / 2], [.062, W / 2]], n = 6, p = W / n;
  for (let i = n - 1; i >= 0; i--) { const z = -W / 2 + i * p; sec.push([.012, z + p * .96], [-.036, z + p * .68], [-.036, z + p * .32], [.012, z + p * .04]); }
  const L = path.length, S = sec.length, pos = [], idx = [];
  for (const [x, y, nx, ny] of path) for (const [o, z] of sec) pos.push(x + nx * o, y + ny * o, z);
  for (let i = 0; i < L; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S, c = ((i + 1) % L) * S + j, d = ((i + 1) % L) * S + (j + 1) % S; idx.push(a, c, b, b, c, d); }
  let geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  const both = M.black.clone(); both.side = THREE.DoubleSide;
  const loop = new THREE.Group(); loop.add(new THREE.Mesh(toCreasedNormals(geo, .4), both));
  // the printed back, which shows the belt moving
  const dist = [0]; for (let i = 1; i <= L; i++) { const a = path[i - 1], b = path[i % L]; dist.push(dist[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.font = '700 84px "Barlow Semi Condensed",Arial'; x.textBaseline = 'middle'; x.fillText('6PK1200', 40, 68); x.fillStyle = '#2f8fe0'; x.fillRect(430, 56, 540, 20);
  const print = new THREE.CanvasTexture(c); print.wrapS = THREE.RepeatWrapping; print.colorSpace = THREE.SRGBColorSpace; print.anisotropy = 8;
  const bp = [], buv = [], bi = [], reps = 3;
  for (let i = 0; i <= L; i++) { const [px, py, nx, ny] = path[i % L]; for (const s of [-1, 1]) { bp.push(px + nx * .0635, py + ny * .0635, s * W * .24); buv.push(-dist[i] / dist[L] * reps, s < 0 ? 1 : 0); } if (i < L) { const q = i * 2; bi.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
  geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(buv, 2)); geo.setIndex(bi); geo.computeVertexNormals();
  loop.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: print, transparent: true, roughness: .7, side: THREE.DoubleSide, depthWrite: false })));
  part(g, loop, [0, 0, 0], [0, 0, .62]);
  const wheel = (r, holes) => {
    const q = new THREE.Group(), pr = r - .045, o = [[.1, -.2], [pr + .03, -.31], [pr + .03, -.265]];
    for (let i = 0; i < 6; i++) { const z = -W / 2 + i * p; o.push([pr + .012, z + p * .06], [pr - .034, z + p * .34], [pr - .034, z + p * .66], [pr + .012, z + p * .94]); }
    o.push([pr + .03, .265], [pr + .03, .31], [pr - .05, .31], [pr - .08, .16], [.2, .16], [.18, .26], [.1, .26]);
    q.add(turned(o, M.steel, .008, .45));
    for (let i = 0; i < holes; i++) { const a = i / holes * TAU, R = (pr - .08 + .2) / 2; q.add(disc((pr - .28) * .34, .163, M.black, Math.cos(a) * R, Math.sin(a) * R)); }
    q.add(turned(ringOf(.01, .1, -.2, .2), M.dark, .01)); return q;
  };
  const a = wheel(r1, 5), b = wheel(r2, 0); a.position.x = x1; b.position.x = x2;
  part(g, a, [x1, 0, 0], [x1, 0, -.35]); part(g, b, [x2, 0, 0], [x2, 0, -.35]);
  g.userData.tags = [['loop', loop, .62, -.44], ['wheel', b, .36, 0]];
  const v = .62; g.userData.spin = dt => { a.rotation.z -= v * dt / r1; b.rotation.z -= v * dt / r2; print.offset.x += v * dt / dist[L] * reps * -1; };
  g.scale.setScalar(1.12); g.userData.low = .69;
  return g;
}
function filter() {
  const g = new THREE.Group(), up = m => { m.rotation.x = -Math.PI / 2; return m; }; // turned parts stand on z: stand them up
  const can = new THREE.Group();
  can.add(up(turned([[0, -.8], [.42, -.8], [.53, -.74], [.565, -.64], [.565, .7], [.6, .72], [.6, .78], [.54, .78], [.54, -.62], [0, -.72]], M.paint, .02, .5)));
  const flutes = 24; for (let i = 0; i < flutes; i++) { const a = i / flutes * TAU, f = new THREE.Mesh(new THREE.CapsuleGeometry(.026, .22, 4, 10), M.paint); f.position.set(Math.sin(a) * .562, -.52, Math.cos(a) * .562); can.add(f); }
  // plain white band with the type of thread
  const c = document.createElement('canvas'); c.width = 2048; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#F4F3F1'; x.fillRect(0, 0, 2048, 256); x.fillStyle = '#0865B4'; x.fillRect(0, 214, 2048, 16); x.fillStyle = '#080707'; x.font = '700 130px "Barlow Semi Condensed",Arial'; x.textBaseline = 'middle';
  for (let i = 0; i < 2; i++) x.fillText('OIL FILTER', 230 + i * 1024, 112);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.5675, .5675, .44, 96, 1, true), new THREE.MeshPhysicalMaterial({ map: t, roughness: .45, clearcoat: .6 })); band.position.y = .2; band.rotation.y = -.85; can.add(band);
  part(g, can, [0, 0, 0], [0, -.1, 0]);
  // pleated paper element between two steel caps
  const el = new THREE.Group(), P = 44, pos = [], idx = [];
  for (let i = 0; i <= P * 2; i++) { const a = i / (P * 2) * TAU, r = i % 2 ? .47 : .26; for (const y of [-.52, .46]) pos.push(Math.sin(a) * r, y, Math.cos(a) * r); if (i < P * 2) { const q = i * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
  let pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setIndex(idx); pg = pg.toNonIndexed(); pg.computeVertexNormals(); el.add(new THREE.Mesh(pg, M.paper));
  el.add(up(turned(ringOf(.2, .49, .45, .49), M.satin, .01)), up(turned(ringOf(0, .49, -.56, -.52), M.satin, .01)), up(turned(ringOf(.19, .21, -.52, .5), M.dark, .004)));
  part(g, el, [0, 0, 0], [0, .86, 0]);
  const top = new THREE.Group();
  top.add(up(turned([[.17, .72], [.55, .72], [.55, .79], [.2, .79], [.2, .84], [.17, .84]], M.steel, .012)));
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, h = disc(.045, 0, M.black); h.rotation.x = -Math.PI / 2; h.position.set(Math.sin(a) * .33, .7935, Math.cos(a) * .33); top.add(h); }
  for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.17, .008, 6, 48), M.dark); r.rotation.x = Math.PI / 2; r.position.y = .74 + i * .022; top.add(r); }
  part(g, top, [0, 0, 0], [0, 1.0, 0]);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.47, .034, 16, 96), M.black); ring.rotation.x = Math.PI / 2; part(g, ring, [0, .8, 0], [0, 2.12, 0]);
  g.userData.tags = [['gasket', ring, 0, .5], ['plate', top, .76, .55], ['paper', el, .1, .47], ['can', can, .55, .57]];
  g.userData.low = .8; g.userData.upright = true; g.userData.spin = () => {};
  return g;
}
const BUILD = { seal, bearing, belt, filter };

/* ── the room ── */
function room(scene) {
  const rib = document.createElement('canvas'); rib.width = 1024; rib.height = 256; const x = rib.getContext('2d'), im = x.createImageData(1024, 256);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 1024; i++) {
    const f = .5 + .5 * Math.cos(i / 1024 * 32 * TAU), y = 1 - j / 255, v = (.25 + .75 * f ** .7) * (.12 + .88 * Math.exp(-1 * ((y - .3) / .22) ** 2)) * (.94 + .06 * Math.random()) * 255, k = (j * 1024 + i) * 4;
    im.data[k] = v; im.data[k + 1] = v; im.data[k + 2] = v; im.data[k + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  const tex = new THREE.CanvasTexture(rib); tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = 7; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const wall = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide }), H = 10;
  const w = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, H, 128, 1, true), wall); w.position.y = H / 2; scene.add(w);
  // the KARMEX line, as a band of light round the room
  const line = new THREE.MeshBasicMaterial({ color: 0x1f8df0 }), band = new THREE.Mesh(new THREE.CylinderGeometry(8.9, 8.9, .085, 160, 1, true), line); line.side = THREE.BackSide; band.position.y = 1.02; scene.add(band);
  // ring lamp
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), lamp = new THREE.Group();
  const face = new THREE.Mesh(new THREE.RingGeometry(1.95, 2.3, 128), lampMat); face.rotation.x = Math.PI / 2;
  const edge = new THREE.Mesh(new THREE.CylinderGeometry(2.31, 2.31, .05, 128, 1, true), lampMat);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(2.33, 2.33, .12, 128, 1, true), new THREE.MeshBasicMaterial({ color: 0x050505, side: THREE.DoubleSide })); body.position.y = .085;
  lamp.add(face, edge, body); lamp.position.y = 3.15; scene.add(lamp);
  return { wall, line, lampMat, lamp };
}
function environment(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x060708);
  const add = (geo, k, px, py, pz, tint = [1, 1, 1]) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(...tint.map(v => v * k)), side: THREE.DoubleSide })); m.position.set(px, py, pz); m.lookAt(0, 0, 0); s.add(m); };
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.7, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 14, 13.6), side: THREE.DoubleSide })); ring.rotation.x = Math.PI / 2; ring.position.y = 2.2; s.add(ring);
  add(new THREE.PlaneGeometry(1.6, 5), 5, -5, 1.2, 3.2); add(new THREE.PlaneGeometry(.7, 5), 7, 5.2, 1, 2); add(new THREE.PlaneGeometry(6, .5), 3, 0, .2, 6); add(new THREE.PlaneGeometry(5, 3), .7, 1.5, 3, 5.5);
  add(new THREE.PlaneGeometry(9, .5), 2.6, 0, -.5, -6, [.1, .5, 1]); add(new THREE.PlaneGeometry(.5, 4), 2.2, -6, 0, -2, [.1, .5, 1]);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .02).texture; p.dispose(); return t;
}
const floorShader = {
  name: 'KmxFloor', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uP: { value: 0 }, uTurn: { value: 0 } },
  vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW; void main(){ vUv=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uP,uTurn; varying vec4 vUv; varying vec3 vW;
    void main(){ float r=length(vW.xz); vec2 uv=vUv.xy/vUv.w; vec3 re=vec3(0.); float s=.0016+.004*smoothstep(1.9,4.,r);
      for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++) re+=texture2D(tDiffuse,uv+vec2(float(i),float(j))*s).rgb; re/=25.;
      float plat=1.-smoothstep(2.04,2.05,r), V=normalize(cameraPosition-vW).y, F=.12+.88*pow(1.-V,4.);
      float pool=exp(-r*r*.13);
      vec3 col=mix(vec3(.05),vec3(.022),plat)*pool*uP*1.6 + re*F*mix(.42,.8,plat);
      col*=1.-.8*smoothstep(.022,.0,abs(r-2.05));
      float a=(atan(vW.x,vW.z)-uTurn)/6.2831853, big=step(abs(fract(a*12.+.5)-.5),.07), tk=abs(fract(a*72.+.5)-.5)*6.2831853*r/72.;
      col+=vec3(.42)*smoothstep(.011,.004,tk)*smoothstep(0.,.01,r-mix(1.88,1.8,big))*smoothstep(0.,.01,1.96-r)*(.15+.85*uP);
      gl_FragColor=vec4(col*smoothstep(9.,5.,r),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

/* ── one hall per page view ── */
async function start(root) {
  const fonts = Promise.all([...[600, 700].flatMap(n => [document.fonts.load(`${n} 100px "Barlow Semi Condensed"`), document.fonts.load(`${n} 100px "Cairo"`, 'ق')])]);
  await Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]).catch(() => {}); // lettering is drawn on the parts and the wall
  const canvas = root.querySelector('.hall canvas'), box = canvas.parentElement, rtl = root.dir === 'rtl';
  const q = s => box.querySelector(s), tab = [...box.querySelectorAll('[data-go]')], abouts = [...box.querySelectorAll('[data-about]')], opener = q('.open'), says = [opener.textContent, opener.dataset.close]; let openNow = false;
  const names = JSON.parse(box.dataset.names), order = Object.keys(BUILD);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { root.classList.add('no3d'); return; } // the drawing under the canvas stays
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x030303);
  scene.environment = environment(renderer);
  const R = room(scene), cam = new THREE.PerspectiveCamera(30, 1, .1, 40);
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-2, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0x5fb0ff, .8); rim.position.set(3, 2, -5); scene.add(rim);
  const small = Math.min(innerWidth, innerHeight) < 700;
  const floor = new Reflector(new THREE.CircleGeometry(9, 96), { textureWidth: small ? 512 : 1024, textureHeight: small ? 512 : 1024, clipBias: .002, multisample: small ? 0 : 4, shader: floorShader });
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const FU = floor.material.uniforms;

  // names written large in the room, behind the part
  const letters = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0 }), sign = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), letters); scene.add(sign);
  const signs = {};
  const write = k => signs[k] ||= (() => {
    const c = document.createElement('canvas'), x = c.getContext('2d'), font = `700 300px ${rtl ? '"Cairo",' : ''}"Barlow Semi Condensed","Arial Narrow",Arial`;
    x.font = font; const text = rtl ? names[k] : names[k].toLocaleUpperCase(root.lang); c.width = Math.min(4096, Math.ceil(x.measureText(text).width) + 60); c.height = 440;
    x.font = font; x.direction = root.dir; x.fillStyle = '#F4F3F1'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, c.width / 2, 225, c.width - 40);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { t, ratio: c.width / c.height };
  })();
  const mirror = floor.onBeforeRender; floor.onBeforeRender = function (...a) { const v = sign.visible; sign.visible = false; mirror.apply(this, a); sign.visible = v; };

  const table = new THREE.Group(); scene.add(table);
  const items = order.map(k => { const g = BUILD[k](); g.position.y = g.userData.low * g.scale.y || 1; g.visible = false; table.add(g); return g; });
  const S = { i: 0, open: 1, turn: -.62, vel: 0, power: 0, phi: 0, touched: 0, sign: 0, intro: 0, at: 0, goal: 0 };
  // The scroll drives one timeline. After a short opening each product gets a stretch: it opens, holds with its parts
  // named, closes, and the camera swings round in the dark to the next one. Scrolling back plays it in reverse.
  const HEAD = .3, SPAN = 1.12, END = HEAD + SPAN * (order.length - 1) + .74, tour = box.parentElement;
  const soft = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const readScroll = () => { const r = tour.getBoundingClientRect(), len = r.height - box.offsetHeight; S.goal = len > 0 ? clamp(-r.top / len, 0, 1) * END : 0; };
  function follow() {
    const k = clamp(Math.floor((S.at - HEAD) / SPAN), 0, order.length - 1), v = S.at - HEAD - k * SPAN, lastOne = k === order.length - 1;
    let i = k, open = soft(0, .36, v) * (lastOne ? 1 : 1 - soft(.68, .84, v)), power = 1, phi = 0;
    if (!lastOne && v > .84) { phi = calm ? 0 : soft(.84, SPAN, v) * TAU; power = v < .98 ? 1 - soft(.84, .97, v) : soft(.99, SPAN, v); if (v >= .98) i = k + 1; }
    if (i !== S.i) { S.i = i; S.turn = -.62; S.vel = 0; items.forEach((g, n) => { g.visible = n === i; }); place(); labels(); }
    S.open = Math.max(open, 1 - S.intro); S.power = power * ease(clamp(S.intro * 1.4, 0, 1)); S.phi = phi; S.named = open; S.sign = power * ease(S.intro) * (1 - soft(.1, .7, open));
    // copy: the headline first, then each product's own words
    const say = 1 - soft(-.12, .1, S.at - HEAD), about = S.at < HEAD ? 0 : soft(.04, .24, k ? v + .16 : v) * (i === k ? (lastOne ? 1 : 1 - soft(.8, .92, v)) : 0) + (i !== k ? soft(1.02, SPAN, v) * .4 : 0);
    fade(q('.say'), say); abouts.forEach((m, n) => fade(m, n === i ? Math.min(1, about) : 0)); fade(q('.hint'), 1 - soft(.02, .2, S.at));
    if (openNow !== open > .5) { openNow = open > .5; opener.classList.toggle('on', openNow); opener.textContent = says[+openNow]; }
  }
  const fade = (el, v) => { v = v.toFixed(2); if (el.dataset.v === v) return; el.dataset.v = v; el.style.opacity = v; el.style.visibility = v > .01 ? 'visible' : 'hidden'; };
  // Where the part goes on screen, worked out from the text around it: between the two columns on a wide window, above
  // the copy on a phone. There is one framing for the closed part and one for the open part; the scroll blends them.
  // (The camera stands 1.55 high and looks at 1.2; the middle of a part is at 1.)
  let wide = true, low = false, known = 0, dims = [1, 1], shut, spread, aside = 0, head = 26, step = 34;
  function framing(top, bottom, room, units, cx, lean = 0) {
    const [w, h] = dims, unit = Math.max(24, Math.min((bottom - top) / 2.2, room / units)), d = clamp(h / (unit * (wide ? .536 : .612)), 6, 10.5), half = h / (2 * d * unit); cx += lean * unit;
    const y = h / 2 * (1 - Math.tan(Math.atan(-.55 / d) + Math.atan(.35 / d)) / half);
    return { d, half, cx, unit, top: (top + bottom) / 2 - unit, ox: w / 2 - cx, oy: y - (top + bottom) / 2 };
  }
  // the height in the room that shows at screen line sy, at distance D from the camera
  const heightAt = (sy, f, D) => 1.55 + D * Math.tan(Math.atan((1 - 2 * (sy + f.oy) / dims[1]) * f.half) - Math.atan(.35 / f.d));
  // Making the tour longer or shorter, or hiding the product list, must not move what the visitor is looking at:
  // the same moment of the tour, or the first section on screen after it.
  function steady(change) {
    const place = e => e.getBoundingClientRect(), t = place(tour), at = S.goal; if (t.top > -innerHeight / 2) return change();
    const seen = t.bottom < innerHeight && [...root.querySelectorAll('main > section, footer')].map(e => [e, place(e)]).filter(([, r]) => r.height && r.bottom > 0);
    change();
    const keep = seen && seen.find(([e]) => e.offsetHeight), now = place(tour);
    const move = keep ? place(keep[0]).top - keep[1].top : now.top + at / END * Math.max(0, now.height - box.offsetHeight);
    if (Math.abs(move) > 1) scrollBy({ top: move, behavior: 'instant' });
  }
  // The keyboard and the address bar of a phone change the height alone: there, only a new width starts a new plan.
  // A window too low for the tour (a phone on its side) keeps a plain opening, and the product list instead.
  function plan() {
    const w = box.clientWidth; if (!w || (known === w && matchMedia('(pointer:coarse)').matches)) return;
    known = w;
    steady(() => {
      low = innerHeight < 480; root.classList.add('has3d'); root.classList.toggle('low', low); tour.style.height = '';
      if (!low) tour.style.height = `${Math.round(box.offsetHeight * (w > 860 ? 4.7 : 4.3))}px`;
    });
  }
  const pose = () => {
    const g = items[S.i], k = ease(S.open);
    for (const [m, a, b] of g.userData.parts) m.position.set(...a.map((v, n) => mix(v, b[n], k)));
    // an opened filter grows upward: shrink it so it stays under the lamp
    const u = g.userData.upright ? mix(1.12, .7, k) : g.scale.x; if (g.userData.upright) { g.scale.setScalar(u); g.position.y = u * (.8 + .1 * k); }
  };
  function light() {
    const p = S.power; R.lampMat.color.setScalar(.03 + 2.6 * p); R.wall.color.setScalar(.008 + .1 * p); R.line.color.setRGB(.006 * (.25 + p), .14 * (.25 + p), .62 * (.25 + p));
    scene.environmentIntensity = .02 + 1.0 * p; key.intensity = 1.6 * p; rim.intensity = 1.4 - .6 * p; FU.uP.value = p;
    letters.opacity = S.sign * .95;
  }
  // Sharpness steps down on a device that cannot keep up: smooth motion matters more here than fine pixels.
  const LEVELS = small ? [[1.5, 512], [1.15, 384], [.85, 256]] : [[1.75, 1024], [1.25, 512], [1, 384], [.75, 256]];
  let level = 0, frames = 0, spent = 0;
  const sharpness = () => { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, LEVELS[level][0])); renderer.setSize(...dims, false); floor.getRenderTarget().setSize(LEVELS[level][1], LEVELS[level][1]); };
  function watch(ms) {
    if (ms > 250) { frames = spent = 0; return; }
    spent += ms; if (++frames < 45) return;
    if (spent / frames > 38 && level < LEVELS.length - 1) { level++; sharpness(); }
    frames = spent = 0;
  }
  function size() {
    plan();
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    dims = [w, h]; wide = w > 860; cam.aspect = w / h; svg.setAttribute('viewBox', `0 0 ${w} ${h}`); sharpness();
    for (const k in tags) tags[k].w = 0;
    // the filter keeps its names beside it: on a phone the two are centred together
    aside = wide ? 0 : (34 + Math.max(...items.find(g => g.userData.upright).userData.tags.map(([k]) => tag(k).el.offsetWidth))) / (rtl ? -2 : 2);
    const from = box.getBoundingClientRect(), at = el => { const r = el.getBoundingClientRect(); return { l: r.left - from.left, r: r.right - from.left, t: r.top - from.top }; };
    const nav = root.querySelector('.top').offsetHeight, words = abouts.map(at), tabs = at(q('.tabs')).t, desk = at(q('.desk'));
    R.lamp.visible = wide && !low && h >= 680;
    step = wide ? (h < 640 ? 29 : 34) : (h < 600 ? 23 : 27); head = R.lamp.visible ? 90 : 26;
    const stairs = head + 3 * step + (wide ? 34 : 22);
    if (low) shut = spread = framing(nav + 4, h - (wide ? 24 : 84), w * .4, 2.3, w * (rtl ? .32 : .68));
    else if (wide) {
      const l = rtl ? desk.r : Math.max(...words.map(r => r.r)), r = rtl ? Math.min(...words.map(r => r.l)) : desk.l, cx = (l + r) / 2;
      shut = framing(nav + 30, tabs - 44, Math.min(r - l, h * .6), 2.3, cx); spread = framing(stairs, tabs - 40, r - l + 6, 3.1, cx, .09); // opened parts reach a little further to the left
    } else {
      shut = framing(nav + 34, at(q('.say')).t - 12, w * .9, 2.3, w / 2); spread = framing(stairs, Math.min(...words.map(r => r.t)) - 10, w * .97, 3.15, w / 2, .09);
    }
    // the lamp hangs just inside the top of the picture once a part is open, and never behind the menu
    R.lamp.position.y = Math.max(heightAt(58, spread, spread.d + 2.3), heightAt(-14, shut, shut.d + 2.3));
    place();
  }
  const lens = () => {
    const [w, h] = dims, k = ease(S.named); cam.fov = Math.atan(mix(shut.half, spread.half, k)) * 360 / Math.PI;
    cam.setViewOffset(w, h, mix(shut.ox, spread.ox + (items[S.i].userData.upright ? aside : 0), k), mix(shut.oy, spread.oy, k), w, h); cam.updateProjectionMatrix();
  };
  // names on leader lines: a staircase above parts that open along their axis, a column beside the filter
  const parts = JSON.parse(box.dataset.parts), marks = q('.marks'), svg = marks.querySelector('svg'), tags = {}, V = new THREE.Vector3();
  const tag = k => tags[k] ||= (() => {
    const el = document.createElement('span'); el.textContent = parts[k]; marks.append(el);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path'), dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); dot.setAttribute('r', 3.5); svg.append(line, dot);
    return { el, line, dot, w: 0 };
  })();
  function name() {
    const g = items[S.i], a = soft(.7, 1, S.named), mine = new Set(), [w, h] = dims;
    if (a > .01) {
      const pts = g.userData.tags.map(([k, m, up, out = 0]) => {
        const t = tag(k); t.w ||= t.el.offsetWidth; mine.add(k);
        if (g.userData.upright) { V.set(0, m.position.y + up, 0); table.updateMatrixWorld(); g.localToWorld(V); const r = out * g.scale.x * (rtl ? -1 : 1); V.x += Math.cos(S.phi) * r; V.z -= Math.sin(S.phi) * r; }
        else { V.set(m.position.x + (k === 'loop' ? out : 0), m.position.y + up, m.position.z); table.updateMatrixWorld(); g.localToWorld(V); }
        V.project(cam); return { t, x: (V.x / 2 + .5) * w, y: (.5 - V.y / 2) * h };
      });
      if (g.userData.upright) {
        const x = rtl ? Math.min(...pts.map(p => p.x)) - (wide ? 70 : 24) : Math.max(...pts.map(p => p.x)) + (wide ? 70 : 24);
        // from the top down; names that would touch move apart, and their lines slant to follow
        const gap = wide ? 29 : 24, half = wide ? 13 : 11, bend = x - (rtl ? -14 : 14); let floorY = 1e9;
        pts.sort((p, q) => q.y - p.y).forEach(p => { const y = floorY = Math.min(p.y, floorY - gap); set(p, `M${p.x} ${p.y}L${bend} ${y}H${x}`, rtl ? x - 10 - p.t.w : x + 10, y - half, a); });
      } else {
        // the name furthest from the reading direction sits highest, so no line crosses a word
        pts.sort((p, q) => rtl ? q.x - p.x : p.x - q.x);
        const low = Math.min(...pts.map(p => p.y)) - (wide ? 30 : 16), top = Math.max(head, low - step * (pts.length - 1));
        pts.forEach((p, n) => { const y = top + n * step, left = clamp(rtl ? p.x - 9 - p.t.w : p.x + 9, 12, w - p.t.w - 12); set(p, `M${p.x} ${p.y}V${y - (wide ? 12 : 10)}`, left, y - (wide ? 13 : 11), a); });
      }
    }
    for (const k in tags) if (!mine.has(k)) { const t = tags[k]; t.el.style.opacity = 0; t.line.style.opacity = t.dot.style.opacity = 0; }
  }
  const set = ({ t, x, y }, d, left, top, a) => { t.el.style.transform = `translate(${left.toFixed(1)}px,${top.toFixed(1)}px)`; t.line.setAttribute('d', d); t.dot.setAttribute('cx', x); t.dot.setAttribute('cy', y); t.el.style.opacity = t.line.style.opacity = t.dot.style.opacity = a; };
  function place() {
    const { t, ratio } = write(order[S.i]), [w, h] = dims, far = shut.d + 3, unit = h / (2 * shut.half * far); letters.map = t; letters.needsUpdate = true;
    const W = Math.min(w * (wide ? .62 : .9), 1.9 * Math.min(shut.cx, w - shut.cx), Math.min(wide ? 190 : 124, h * .24) * ratio) / unit;
    sign.scale.set(W, W / ratio, 1); sign.userData.y = heightAt(shut.top + 4, shut, far);
  }
  let raf = 0, last = 0, on = false; const jobs = new Set();
  const tween = (ms, fn) => new Promise(res => { if (calm) { fn(1); return res(); } const j = { t: 0, ms, fn, res }; jobs.add(j); wake(); });
  function frame(now) {
    raf = 0; const ms = now - last || 0, dt = Math.min(ms / 1000, .05); last = now; watch(ms);
    for (const j of jobs) { j.t += dt * 1000; const k = Math.min(1, j.t / j.ms); j.fn(k); if (k >= 1) { jobs.delete(j); j.res(); } }
    const still = calm || root.classList.contains('still');
    if (!drag) { S.turn += S.vel * dt; const idle = !still && now - S.touched > 2500 ? .16 * Math.cos(now / 2600) : 0; S.vel += (idle - S.vel) * (1 - Math.exp(-dt * 2.2)); }
    S.at = calm || Math.abs(S.goal - S.at) < 1e-4 ? S.goal : S.at + (S.goal - S.at) * (1 - Math.exp(-dt * 6)); follow(); lens();
    table.rotation.y = S.turn; FU.uTurn.value = S.turn;
    if (!still) items[S.i].userData.spin(dt * (1 - .75 * S.open));
    pose(); light();
    const a = S.phi, far = mix(shut.d, spread.d, ease(S.named)) * (1 + .12 * ease(1 - S.intro)); cam.position.set(Math.sin(a) * far, 1.55, Math.cos(a) * far); cam.lookAt(0, 1.2, 0);
    sign.position.set(-Math.sin(a) * 3, sign.userData.y + .15 * (1 - S.sign), -Math.cos(a) * 3); sign.rotation.y = a; sign.visible = S.sign > .01 && !low;
    cam.updateMatrixWorld(); name(); renderer.render(scene, cam);
    if (on && (!still || S.at !== S.goal || jobs.size || drag || Math.abs(S.vel) > .002)) raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const paint = () => { if (!raf) { last = performance.now(); frame(last); } };

  /* interface: every control only moves the page, so the scroll stays the single source of truth */
  const labels = () => {
    tab.forEach((b, i) => b.setAttribute('aria-pressed', i === S.i));
    box.querySelectorAll('[data-card]').forEach(c => { c.hidden = c.dataset.card !== order[S.i]; });
  };
  const jump = at => { const r = tour.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + at / END * (r.height - box.offsetHeight), behavior: calm ? 'auto' : 'smooth' }); };
  const go = i => jump(HEAD + clamp(i, 0, order.length - 1) * SPAN + .5);
  tab.forEach((b, i) => b.addEventListener('click', () => go(i)));
  q('.prevp').addEventListener('click', () => go(S.i - 1)); q('.nextp').addEventListener('click', () => S.i === order.length - 1 ? jump(END * 1.0 + .9) : go(S.at < HEAD ? 0 : S.i + 1));
  opener.addEventListener('click', () => jump(HEAD + S.i * SPAN + (openNow ? -.02 : .5)));
  root.querySelectorAll('a[href^="#products"]').forEach(a => a.addEventListener('click', e => { if (root.querySelector('.products').offsetHeight) return; e.preventDefault(); go(0); }));
  addEventListener('scroll', () => { readScroll(); if (S.at !== S.goal) wake(); }, { passive: true });
  root.querySelectorAll('.motion').forEach(b => b.addEventListener('click', () => setTimeout(wake)));
  let drag = null;
  canvas.addEventListener('pointerdown', e => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); canvas.classList.add('grab'); wake(); });
  canvas.addEventListener('pointermove', e => { if (drag === null) return; const d = (e.clientX - drag) * .008; drag = e.clientX; S.turn += d; S.vel = d * 50; S.touched = performance.now(); });
  const up = () => { drag = null; canvas.classList.remove('grab'); wake(); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  // phones may drop the picture while the browser is in the background: build the lighting again when it returns
  canvas.addEventListener('webglcontextrestored', () => { scene.environment = environment(renderer); size(); paint(); wake(); });
  new ResizeObserver(() => { size(); paint(); }).observe(box);
  new IntersectionObserver(es => { on = es.at(-1).isIntersecting && !document.hidden; if (on) wake(); }).observe(box);
  document.addEventListener('visibilitychange', () => { const r = box.getBoundingClientRect(); on = !document.hidden && r.bottom > 0 && r.top < innerHeight; if (on) wake(); });

  (async () => {
    document.documentElement.style.overflowAnchor = 'none';
    if (tour.getBoundingClientRect().bottom < 0) root.classList.add('keep'); // already reading further down: the product list stays
    size(); labels(); items.forEach(g => { g.visible = true; }); renderer.compile(scene, cam); items.forEach((g, i) => { g.visible = i === S.i; });
    readScroll(); S.at = S.goal; on = true; box.classList.add('ready');
    // the first part comes together as the lamp lights up
    await tween(1600, k => { S.intro = k; }); paint(); box.dataset.ready = '1';
  })();
}
// A view starts its hall when it is on screen or about to be, so nothing moves in sight. Someone who arrives by a link
// to a section further down gets there first.
const near = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { near.unobserve(x.target); start(x.target.closest('.site')); } }), { rootMargin: '100% 0px' });
const begin = () => document.querySelectorAll('.hall').forEach(h => near.observe(h));
location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))) ? setTimeout(begin, 1500) : begin();
