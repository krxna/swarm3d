// Line-art flyover over the forest valley, drawn on a 2D canvas.
// night = the wildfire (hero); dawn = the same valley after it (ending). Each instance stops drawing when off screen.
// Every prop sits at a fixed spot on a loop of length D, so it re-enters seamlessly.
// mode 'night' = the fire (hero); 'dawn' = the same valley after it, handled (ending)
function flyover(cv, mode = 'night') {
const DAWN = mode === 'dawn', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cx = cv.getContext('2d');
const D = 110, SPD = DAWN ? 3.2 : 7, TAU = Math.PI * 2;
let rs = 11; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
// river is periodic in D so it lines up with the prop loop
const riverW = w => 5 * Math.sin(TAU * w / D * 2) + 2.2 * Math.sin(TAU * w / D * 5 + 1);
const RW = 2.1;
const props = [];
const add = (k, z, o) => props.push({k, z, ...o});
const worldOf = z => (D - z) % D;
// burn sites in the valley; trees near them become charred snags
const fires = [[16, 1, 9], [52, -1, 12], [88, 1, 7]].map(([z, side, off]) => ({z, x: riverW(worldOf(z)) + side * (RW + off), r: 5 + off * .25}));
const nearFire = (z, x, pad = 0) => fires.find(f => { const dz = Math.abs(((z - f.z) % D + D * 1.5) % D - D / 2); return Math.hypot(dz, (x - f.x) * .8) < f.r + pad; });
fires.forEach((f, i) => add('fire', f.z, {x: f.x, r: f.r, seed: i * 7.3}));
for (let i = 0; i < 300; i++) { const z = rnd() * D, side = rnd() < .5 ? -1 : 1, x = riverW(worldOf(z)) + side * (RW + 2.2 + Math.pow(rnd(), .7) * 34);
  const burnt = nearFire(z, x, 2.5);
  if (burnt) { if (rnd() < .7) add('snag', z, {x, h: 2.5 + rnd() * 3, br: Array.from({length: 3 + (rnd() * 3 | 0)}, () => [.3 + rnd() * .6, (rnd() - .5) * 1.2, rnd()])}); continue; }
  add('pine', z, {x, h: 3 + rnd() * 5, n: 5 + (rnd() * 3 | 0), lean: (rnd() - .5) * .06}); }
for (let i = 0; i < 46; i++) { const z = rnd() * D, side = rnd() < .5 ? -1 : 1, x = riverW(worldOf(z)) + side * (RW + .4 + rnd() * (rnd() < .5 ? 1.2 : 16));
  add('rock', z, {x, s: .25 + rnd() * .6, pts: Array.from({length: 6}, (_, k) => [Math.cos(k / 6 * TAU) * (.7 + rnd() * .4), -Math.abs(Math.sin(k / 6 * TAU)) * (.5 + rnd() * .5)])}); }
for (let i = 0; i < 260; i++) { const z = rnd() * D, x = (rnd() - .5) * 60; if (Math.abs(x - riverW(worldOf(z))) < RW + .5) continue; add('tuft', z, {x, s: .5 + rnd() * .6, ph: rnd() * TAU}); }
for (let i = 0, z = 5; z < D; z += 12, i++) { const side = i % 2 ? 1 : -1; const x = riverW(worldOf(z)) + side * (RW + 1.6 + rnd() * 2); add('sensor', z, {x, side, ph: rnd() * 4, id: i, alarm: !DAWN && !!nearFire(z, x, 9)}); }
for (let z = 8; z < D; z += 22) add('fog', z, {ph: rnd() * TAU, w: 30 + rnd() * 20});
for (let i = 0; i < 18; i++) add('drone', i / 18 * D + rnd() * 3, {x: (rnd() - .5) * 30, y: 5 + rnd() * 3, ph: rnd() * TAU, head: i === 4, spin: 26 + rnd() * 8});
for (let i = 0; i < 40; i++) add('mote', rnd() * D, {x: (rnd() - .5) * 24, y: .4 + rnd() * 2.2, ph: rnd() * TAU});
const stars = Array.from({length: 190}, () => ({x: rnd(), y: rnd() * .5, r: rnd() < .12 ? 1.4 : .8, ph: rnd() * TAU}));
const wisps = Array.from({length: 6}, (_, i) => ({y: .1 + i * .06 + rnd() * .03, x: rnd(), len: .25 + rnd() * .3, sp: .004 + rnd() * .006}));
let W, Hh, dpr, treeline = [];
const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; Hh = cv.clientHeight; cv.width = W * dpr; cv.height = Hh * dpr;
  rs = 99; treeline = []; for (let x = -6; x <= W + 6; x += 3 + rnd() * 4) treeline.push([x, 6 + rnd() * 12]); };
new ResizeObserver(() => { size(); if (still) requestAnimationFrame(frame); }).observe(cv); size();
const HZ = () => Hh * .6; let CAMY = 3.6;
const P = (x, y, z) => { const f = Hh * .55 / Math.max(z, .4); return [W / 2 + x * f, HZ() + (CAMY - y) * f, f]; };
const line = (a, b, c, d) => { cx.beginPath(); cx.moveTo(a, b); cx.lineTo(c, d); cx.stroke(); };
const glow = (x, y, r, c, a) => { const g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); cx.fillStyle = g; cx.fillRect(x - r, y - r, r * 2, r * 2); };
const fade = z => Math.max(0, Math.min(1, (1 - z / D) * 1.5)) * Math.min(1, z / 2.5);
const INK = 'rgba(214,218,205,', FILL = '#121512';
let travel = 0;
const riverX = z => riverW(((z + travel) % D + D) % D);

function sky(t, hz) {
  let g = cx.createLinearGradient(0, 0, 0, hz);
  if (DAWN) { g.addColorStop(0, '#161b24'); g.addColorStop(.5, '#353643'); g.addColorStop(.82, '#8c6450'); g.addColorStop(1, '#d9a070'); } else { g.addColorStop(0, '#0d0f10'); g.addColorStop(.7, '#15161a'); g.addColorStop(1, '#2b1d13'); }
  cx.fillStyle = g; cx.fillRect(0, 0, W, hz);
  if (DAWN) sunrise(t, hz); else glow(W * .72, hz, W * .34, '210,110,40', .3);
  for (const s of stars) { if (DAWN && s.y > .3) continue; cx.globalAlpha = (DAWN ? .25 : 1) * (.35 + .45 * (.5 + .5 * Math.sin(t * 1.7 + s.ph))); cx.fillStyle = '#e9e4d8'; cx.fillRect(s.x * W, s.y * hz, s.r, s.r); }
  // crescent moon, hatched
  const mx = W * .16, my = Hh * .17, mr = Hh * .045; cx.globalAlpha = 1; glow(mx, my, mr * 4, '230,225,210', .08);
  cx.save(); cx.beginPath(); cx.arc(mx, my, mr, 0, TAU); cx.clip(); cx.fillStyle = DAWN ? '#6d6c70' : '#d9d4c6'; cx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
  cx.strokeStyle = 'rgba(80,75,65,.35)'; cx.lineWidth = 1; for (let k = -mr; k < mr; k += 3) line(mx + k, my - mr, mx + k + mr * .6, my + mr);
  cx.fillStyle = DAWN ? '#1a1e27' : '#121316'; cx.beginPath(); cx.arc(mx + mr * .45, my - mr * .2, mr * .92, 0, TAU); cx.fill(); cx.restore(); cx.globalAlpha = 1;
  // drifting wisps
  cx.strokeStyle = 'rgba(220,210,190,.07)'; cx.lineWidth = 1.2;
  for (const w of wisps) { const x0 = (((w.x + t * w.sp) % 1.4) - .2) * W, y0 = w.y * hz; cx.beginPath(); cx.moveTo(x0, y0); cx.bezierCurveTo(x0 + W * w.len * .3, y0 - 4, x0 + W * w.len * .6, y0 + 3, x0 + W * w.len, y0 - 1); cx.stroke(); }
}
function ridges(hz) {
  for (const [k, amp, col] of [[0, .07, DAWN ? '#2a2a32' : '#191b19'], [1, .045, DAWN ? '#1f2027' : '#161816']]) {
    cx.fillStyle = col; cx.beginPath(); cx.moveTo(0, hz); const pts = [];
    for (let x = 0; x <= W; x += 8) { const y = hz - Hh * (amp + .025 * Math.sin(x * .005 + k * 2) + .012 * Math.sin(x * .019 + k) + .005 * Math.sin(x * .07)); pts.push([x, y]); cx.lineTo(x, y); }
    cx.lineTo(W, hz); cx.fill(); cx.strokeStyle = `rgba(200,195,180,${.18 - k * .06})`; cx.beginPath(); pts.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.stroke();
    cx.fillStyle = col; cx.strokeStyle = `rgba(200,205,190,${.16 - k * .05})`;
    for (let i = 0; i < pts.length; i++) { const [x, y] = pts[i], h = (k ? 9 : 6) + ((i * 37) % 7); cx.beginPath(); cx.moveTo(x - h * .35, y + 2); cx.lineTo(x, y - h); cx.lineTo(x + h * .35, y + 2); cx.fill(); cx.stroke(); }
  }
}
function sunrise(t, hz) {
  // a line-art sun just clearing the far ridge, hatched, with faint rays
  const sx = W * .72, sy = hz - Hh * .07, r = Hh * .065;
  glow(sx, sy, W * .4, '255,190,130', .32); glow(sx, sy, r * 3, '255,225,180', .45);
  cx.save(); cx.beginPath(); cx.arc(sx, sy, r, 0, TAU); cx.clip(); cx.fillStyle = '#f6d9a8'; cx.fillRect(sx - r, sy - r, r * 2, r * 2);
  cx.strokeStyle = 'rgba(205,125,75,.35)'; cx.lineWidth = 1; for (let y = sy - r; y < sy + r; y += 4) line(sx - r, y, sx + r, y); cx.restore();
  cx.strokeStyle = 'rgba(255,215,170,.16)'; for (let k = 0; k < 18; k++) { const a = Math.PI + k / 17 * Math.PI + Math.sin(t * .2) * .02; line(sx + Math.cos(a) * r * 1.4, sy + Math.sin(a) * r * 1.4, sx + Math.cos(a) * r * (2.6 + (k % 3) * .5), sy + Math.sin(a) * r * (2.6 + (k % 3) * .5)); }
}
function ridgeFire(t, hz) {
  if (DAWN) { smoke(W * .73, hz - Hh * .08, Hh * .03, t, 4, Hh * .32, .14); return; }
  // a fire line along the far ridge with a big smoke plume leaning in the wind
  const cxp = W * .73, span = W * .16, base = hz - Hh * .075;
  glow(cxp, base, W * .22, '255,110,35', .28 + .05 * Math.sin(t * 3));
  for (let i = 0; i < 26; i++) { const u = i / 25, x = cxp - span / 2 + u * span, y = base + Math.sin(u * 9) * Hh * .006, h = Hh * (.012 + .016 * Math.abs(Math.sin(i * 3.7))) * (.75 + .35 * Math.sin(t * 8 + i * 2.1));
    cx.globalAlpha = .9; flame(x, y, h, h * .28, t, i); }
  cx.globalAlpha = 1; smoke(cxp, base - Hh * .01, Hh * .045, t, 9, Hh * .5, .42);
}
function flame(x, y, h, w, t, seed) {
  const sw = Math.sin(t * 7 + seed) * w * .6;
  const g = cx.createLinearGradient(0, y, 0, y - h); g.addColorStop(0, 'rgba(255,120,40,.95)'); g.addColorStop(1, 'rgba(255,200,90,.1)');
  cx.fillStyle = g; cx.beginPath(); cx.moveTo(x - w, y); cx.quadraticCurveTo(x - w * .6, y - h * .55, x + sw, y - h); cx.quadraticCurveTo(x + w * .6, y - h * .55, x + w, y); cx.closePath(); cx.fill();
  cx.strokeStyle = 'rgba(255,220,150,.55)'; cx.lineWidth = 1; cx.stroke();
  cx.fillStyle = 'rgba(255,235,170,.8)'; cx.beginPath(); cx.moveTo(x - w * .4, y); cx.quadraticCurveTo(x, y - h * .5, x + sw * .5, y - h * .55); cx.quadraticCurveTo(x + w * .2, y - h * .3, x + w * .4, y); cx.fill();
}
function smoke(x, y, unit, t, strands, rise, alpha) {
  // soft volume first, then hand-drawn strands on top
  for (let j = 0; j < 9; j++) { const q = j / 8, px = x + q * q * unit * 7 + Math.sin(t * .4 + j) * unit * .5, py = y - q * rise, r = unit * (1 + q * 3.5);
    cx.globalAlpha = alpha * .5 * (1 - q * .6); glow(px, py, r, '150,140,130', .55); }
  cx.lineWidth = 1;
  for (let k = 0; k < strands; k++) { cx.globalAlpha = alpha * (1 - k / strands * .5); cx.strokeStyle = k % 3 ? 'rgba(205,198,188,.55)' : 'rgba(255,170,110,.35)';
    cx.beginPath(); for (let j = 0; j <= 22; j++) { const q = j / 22, px = x + (k - strands / 2) * unit * .12 * (1 + q * 3) + q * q * unit * 7 + Math.sin(t * .9 + j * .45 + k * 1.7) * unit * .35 * (.3 + q * 2), py = y - q * rise;
      j ? cx.lineTo(px, py) : cx.moveTo(px, py); } cx.stroke(); }
  cx.globalAlpha = 1;
}
function ground(ph, hz) {
  cx.fillStyle = FILL; cx.strokeStyle = 'rgba(200,205,190,.2)'; cx.lineWidth = 1;
  for (const [x, h] of treeline) { cx.beginPath(); cx.moveTo(x - h * .32, hz + 1); cx.lineTo(x - h * .2, hz - h * .45); cx.lineTo(x - h * .26, hz - h * .45); cx.lineTo(x, hz - h); cx.lineTo(x + h * .26, hz - h * .45); cx.lineTo(x + h * .2, hz - h * .45); cx.lineTo(x + h * .32, hz + 1); cx.fill(); cx.stroke(); }
  const g = cx.createLinearGradient(0, hz, 0, Hh); g.addColorStop(0, DAWN ? '#1b1d1f' : '#141613'); g.addColorStop(1, DAWN ? '#101112' : '#0c0d0c'); cx.fillStyle = g; cx.fillRect(0, hz, W, Hh - hz);
  cx.lineWidth = 1;
  for (let gx = -60; gx <= 60; gx += 5) { cx.strokeStyle = 'rgba(210,190,160,.13)'; const [a, b] = P(gx, 0, D), [c, d] = P(gx, 0, .5); line(a, b, c, d); }
  for (let gz = 0; gz < D; gz += 3) { const z = D - ((gz + ph) % D); if (z < .5) continue; cx.strokeStyle = `rgba(225,205,170,${.28 * fade(z) + .03})`; const [, y] = P(0, 0, z); line(0, y, W, y); }
}
function river(t, ph) {
  for (let z = D; z > .6;) {
    const st = Math.max(.3, z * .03), z2 = Math.max(.6, z - st), c1 = riverX(z), c2 = riverX(z2);
    const [a1, y1] = P(c1 - RW, 0, z), [b1] = P(c1 + RW, 0, z), [a2, y2] = P(c2 - RW, 0, z2), [b2] = P(c2 + RW, 0, z2);
    const fz = fade(z); cx.globalAlpha = .4 + .6 * fz;
    const tint = Math.min(1, z / D * 2.2); cx.fillStyle = DAWN ? `rgb(${40 + tint * 120},${50 + tint * 80},${62 + tint * 40})` : `rgb(${24 + tint * 26},${36 + tint * 10},${42 - tint * 8})`;
    cx.beginPath(); cx.moveTo(a1, y1); cx.lineTo(b1, y1); cx.lineTo(b2, y2); cx.lineTo(a2, y2); cx.fill();
    cx.strokeStyle = 'rgba(170,205,215,.45)'; line(a1, y1, a2, y2); line(b1, y1, b2, y2);
    const [e1] = P(c1 - RW - .45, 0, z), [e2] = P(c2 - RW - .45, 0, z2), [f1] = P(c1 + RW + .45, 0, z), [f2] = P(c2 + RW + .45, 0, z2);
    cx.strokeStyle = 'rgba(200,200,185,.14)'; line(e1, y1, e2, y2); line(f1, y1, f2, y2);
    z = z2;
  }
  // ripples drift downstream a bit faster than the ground
  cx.lineWidth = 1;
  for (let k = 0; k < 90; k++) { const z = D - ((k * 1.23 + ph * 1.35) % D); if (z < .9) continue; const u = Math.sin(k * 12.9898) * .8, [x, y, f] = P(riverX(z) + u * RW, 0, z), w = f * (.25 + (k % 3) * .12);
    cx.globalAlpha = fade(z) * .55; cx.strokeStyle = DAWN ? (k % 5 ? '#e3c39b' : '#fff1d8') : (k % 5 ? '#9fc4cf' : '#e8f2f4'); cx.beginPath(); cx.moveTo(x - w, y); cx.quadraticCurveTo(x, y - f * .05, x + w, y); cx.stroke(); }
}
function pine(o, z) {
  const a = fade(z); if (a <= 0) return; const [bx, by, f] = P(o.x, 0, z), H = o.h * f, W0 = H * .3; if (H < 2) return;
  cx.globalAlpha = a; cx.lineWidth = 1;
  // shadow on the ground
  cx.fillStyle = 'rgba(0,0,0,.35)'; cx.beginPath(); cx.ellipse(bx + W0 * .3, by, W0 * .9, W0 * .18, 0, 0, TAU); cx.fill();
  cx.strokeStyle = INK + '.5)'; cx.fillStyle = '#1b1712'; cx.fillRect(bx - f * .06, by - H * .14, f * .12, H * .14); cx.strokeRect(bx - f * .06, by - H * .14, f * .12, H * .14);
  for (let k = 0; k < o.n; k++) {
    const y0 = by - H * (.1 + k * .86 / o.n), th = H * (.34 - k * .015), w = W0 * (1 - k / o.n * .78), sx = bx + o.lean * H * k / o.n;
    cx.fillStyle = FILL; cx.strokeStyle = INK + '.55)'; cx.beginPath(); cx.moveTo(sx - w, y0);
    for (let i = 1; i <= 7; i++) cx.lineTo(sx - w + 2 * w * i / 7, y0 + (i % 2 ? th * .1 : 0));
    cx.lineTo(sx, y0 - th); cx.closePath(); cx.fill(); cx.stroke();
    if (H > 40) { cx.strokeStyle = INK + '.18)'; for (let j = 1; j <= 4; j++) line(sx + w * j / 5, y0 - 1, sx + w * j / 5 * .25, y0 - th * .8); }
  }
  line(bx + o.lean * H, by - H * .96, bx + o.lean * H, by - H * 1.04);
}
function rock(o, z) {
  const a = fade(z); if (a <= 0) return; const [bx, by, f] = P(o.x, 0, z), s = f * o.s; if (s < 1) return;
  cx.globalAlpha = a; cx.fillStyle = '#1a1b19'; cx.strokeStyle = INK + '.4)'; cx.beginPath();
  o.pts.forEach(([px, py], i) => i ? cx.lineTo(bx + px * s, by + py * s) : cx.moveTo(bx + px * s, by + py * s)); cx.closePath(); cx.fill(); cx.stroke();
  if (s > 8) { cx.strokeStyle = INK + '.15)'; line(bx - s * .2, by - s * .1, bx + s * .3, by - s * .45); line(bx, by - s * .05, bx + s * .45, by - s * .35); }
}
function tuft(o, z, t) {
  if (z > 45) return; const a = fade(z); const [bx, by, f] = P(o.x, 0, z), s = f * o.s * .5; if (s < 1.5) return;
  cx.globalAlpha = a * .6; cx.strokeStyle = INK + '.45)'; cx.lineWidth = 1; const sw = Math.sin(t * 1.3 + o.ph) * s * .15;
  for (const d of [-.5, -.15, .2, .5]) { cx.beginPath(); cx.moveTo(bx + d * s * .4, by); cx.quadraticCurveTo(bx + d * s * .6, by - s * .5, bx + d * s + sw, by - s * (.8 + Math.abs(d) * .3 * -1 + .3)); cx.stroke(); }
}
function snag(o, z) {
  const a = fade(z); if (a <= 0) return; const [bx, by, f] = P(o.x, 0, z), H = o.h * f; if (H < 2) return;
  cx.globalAlpha = a; cx.strokeStyle = 'rgba(120,110,100,.8)'; cx.lineWidth = Math.max(1, f * .09);
  line(bx, by, bx + f * .05, by - H); cx.lineWidth = Math.max(1, f * .04);
  for (const [hy, dx, up] of o.br) { const y = by - H * hy; line(bx, y, bx + dx * f, y - up * f * .6); }
  cx.fillStyle = 'rgba(255,110,40,.9)'; cx.fillRect(bx - 1, by - H * .15, 2, 2);
}
function fire(o, z, t) {
  const a = fade(z); if (a <= 0) return; const [bx, by, f] = P(o.x, 0, z);
  cx.globalAlpha = a;
  // charred scar with glowing embers in it
  cx.fillStyle = 'rgba(8,6,5,.75)'; cx.beginPath(); cx.ellipse(bx, by, f * o.r, f * o.r * .2, 0, 0, TAU); cx.fill();
  if (DAWN) { for (let i = 0; i < 7; i++) { const u = Math.sin(i * 12.99 + o.seed) * .8, v = Math.cos(i * 7.31 + o.seed) * .8; cx.globalAlpha = a * (.3 + .3 * Math.sin(t * 1.5 + i)); cx.fillStyle = '#c8552a'; cx.fillRect(bx + u * f * o.r, by + v * f * o.r * .18, 2, 2); }
    cx.globalAlpha = 1; smoke(bx, by - f * .3, f * .35, t + o.seed, 3, Math.min(f * 9, Hh * .5), .3 * a); cx.globalAlpha = 1; return; }
  glow(bx, by - f * .5, f * o.r * 1.4, '255,110,35', (.28 + .08 * Math.sin(t * 5 + o.seed)) * a);
  for (let i = 0; i < 24; i++) { const u = Math.sin(i * 12.99 + o.seed) * .9, v = Math.cos(i * 7.31 + o.seed) * .9, on = Math.sin(t * 3 + i) > -.2;
    cx.fillStyle = on ? 'rgba(255,140,60,.9)' : 'rgba(120,40,20,.8)'; cx.fillRect(bx + u * f * o.r, by + v * f * o.r * .18, 2, 2); }
  // flames, back row first
  const n = 16; for (let i = 0; i < n; i++) { const u = (i / (n - 1) - .5) * 1.5, row = i % 3, h = f * (.6 + 1.4 * Math.abs(Math.sin(i * 2.3 + o.seed))) * (.8 + .25 * Math.sin(t * 9 + i * 1.7) + .1 * Math.sin(t * 23 + i));
    flame(bx + u * f * o.r * .7, by + (row - 1) * f * .12, h, f * (.16 + .08 * (i % 2)), t, i + o.seed); }
  // smoke column
  smoke(bx, by - f * 1.8, f * .6, t + o.seed, 8, Math.min(f * 14, Hh * .7), .6 * a);
  // embers riding the heat up
  for (let i = 0; i < 28; i++) { const q = (t * .45 + i / 28 + o.seed) % 1, ex = bx + (Math.sin(i * 3.1) * o.r * .5 + q * q * 3 + Math.sin(t * 2 + i) * .3) * f, ey = by - q * f * 7;
    cx.globalAlpha = a * (1 - q); cx.fillStyle = q < .5 ? '#ffd27a' : '#ff7a3a'; cx.fillRect(ex, ey, 1.6, 1.6); }
  cx.globalAlpha = 1;
}
const lampPos = {};
function sensor(o, z, t) {
  const a = fade(z); if (a <= 0) return; const [bx, by, f] = P(o.x, 0, z); if (f < 1) return;
  const pt = (dx, y) => P(o.x + dx, y, z); cx.globalAlpha = a; cx.lineWidth = Math.max(1, f * .045); cx.strokeStyle = '#9b958d';
  const [, ty] = pt(0, 2), [lx, ly] = pt(-o.side * .55, 2.05);
  // light pool + cone on the ground first (lamps are off at dawn)
  if (!DAWN) {
  const [gx, gy] = pt(-o.side * .55, 0);
  cx.fillStyle = 'rgba(255,160,70,.13)'; cx.beginPath(); cx.ellipse(gx, gy, f * 1.3, f * .22, 0, 0, TAU); cx.fill();
  const cg = cx.createLinearGradient(lx, ly, lx, gy); cg.addColorStop(0, 'rgba(255,190,110,.22)'); cg.addColorStop(1, 'rgba(255,170,80,0)'); cx.fillStyle = cg;
  cx.beginPath(); cx.moveTo(lx - f * .08, ly); cx.lineTo(lx + f * .08, ly); cx.lineTo(gx + f * .8, gy); cx.lineTo(gx - f * .8, gy); cx.fill();
  }
  line(bx, by, bx, ty); line(bx, ty, lx, ly);
  // junction box with status led
  const [kx, ky] = pt(-.17, .85); cx.fillStyle = '#2d2a27'; cx.fillRect(kx, ky, f * .34, f * .3); cx.strokeRect(kx, ky, f * .34, f * .3);
  if ((t + o.ph) % 1.8 < .15) { cx.fillStyle = '#7dff9c'; glow(kx + f * .26, ky + f * .08, f * .25, '125,255,156', .8); } else cx.fillStyle = '#2f5d3a'; cx.fillRect(kx + f * .24, ky + f * .06, f * .05, f * .05);
  // solar panel, tilted, gridded
  const [p1x, p1y] = pt(-.32, 1.55), [p2x, p2y] = pt(.32, 1.55), [p3x, p3y] = pt(.38, 1.85), [p4x, p4y] = pt(-.26, 1.85);
  cx.fillStyle = '#1d2a3a'; cx.beginPath(); cx.moveTo(p1x, p1y); cx.lineTo(p2x, p2y); cx.lineTo(p3x, p3y); cx.lineTo(p4x, p4y); cx.closePath(); cx.fill(); cx.strokeStyle = 'rgba(150,180,215,.6)'; cx.stroke();
  if (f > 14) { cx.strokeStyle = 'rgba(150,180,215,.3)'; for (const q of [.33, .66]) line(p1x + (p2x - p1x) * q, p1y, p4x + (p3x - p4x) * q, p4y); line((p1x + p4x) / 2, (p1y + p4y) / 2, (p2x + p3x) / 2, (p2y + p3y) / 2); }
  // antenna whip
  cx.strokeStyle = '#9b958d'; cx.lineWidth = 1; const [, ay] = pt(0, 2.9); line(bx, ty, bx + f * .03, ay); cx.fillStyle = '#d9532c'; cx.fillRect(bx, ay - 1, 2, 2);
  // lamp head
  const al = o.alarm && (t * 2 + o.ph) % 1 < .5; if (DAWN) { glow(lx, ly, Math.min(f * .5, 18), '150,235,175', .55); cx.fillStyle = '#c4ecd0'; } else glow(lx, ly, Math.min(f * (al ? 1.8 : 1.2), 60), al ? '255,70,40' : '255,175,80', .85); if (!DAWN) cx.fillStyle = al ? '#ff7a5a' : '#ffe2b0'; cx.fillRect(lx - f * .13, ly - f * .02, f * .26, f * .07);
  lampPos[o.id] = [lx, ly, z];
}
function fogBank(o, z, t) {
  const a = fade(z); if (a <= 0) return; const [x, y, f] = P(riverX(z) + Math.sin(t * .15 + o.ph) * 6, .5, z);
  cx.globalAlpha = a * .9; const rw = f * o.w, rh = f * 1.1, g = cx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, DAWN ? 'rgba(240,222,200,.24)' : 'rgba(215,215,205,.10)'); g.addColorStop(1, 'rgba(240,222,200,0)');
  cx.save(); cx.translate(x, y); cx.scale(rw, rh); cx.fillStyle = g; cx.fillRect(-1, -1, 2, 2); cx.restore();
}
const dronePos = [];
function drone(o, z, t) {
  const a = fade(z); if (a <= 0) return; const y3 = o.y + Math.sin(t * 1.4 + o.ph) * .25, [x, y, f] = P(o.x, y3, z), s = f * .55; if (s < 1.5) return;
  const [sx, sy] = P(o.x, 0, z);
  cx.globalAlpha = a * .35; cx.fillStyle = '#000'; cx.beginPath(); cx.ellipse(sx, sy, s * .9, s * .18, 0, 0, TAU); cx.fill();
  if (s > 18) { cx.globalAlpha = a; const g = cx.createLinearGradient(x, y, x, sy); g.addColorStop(0, o.head ? 'rgba(255,140,80,.12)' : 'rgba(190,215,240,.08)'); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = g;
    cx.beginPath(); cx.moveTo(x - s * .1, y); cx.lineTo(x + s * .1, y); cx.lineTo(sx + s * .8, sy); cx.lineTo(sx - s * .8, sy); cx.fill(); }
  cx.globalAlpha = a; cx.lineWidth = Math.max(1, s * .06); cx.strokeStyle = '#d8d5cf';
  const M = [[-1, -.3], [1, -.3], [-1, .3], [1, .3]];
  for (const [dx, dy] of M) line(x + dx * s * .2, y + dy * s * .3, x + dx * s, y + dy * s);
  // skids + gimbal
  if (s > 6) { cx.lineWidth = Math.max(1, s * .035); for (const d of [-1, 1]) { line(x + d * s * .18, y + s * .08, x + d * s * .3, y + s * .32); line(x + d * s * .5, y + s * .32, x + d * s * .1, y + s * .32); }
    cx.fillStyle = '#2a2c2e'; cx.beginPath(); cx.arc(x, y + s * .17, s * .07, 0, TAU); cx.fill(); cx.stroke(); }
  // body
  cx.fillStyle = o.head ? '#5a2a18' : '#1d2124'; cx.lineWidth = Math.max(1, s * .05);
  cx.beginPath(); cx.moveTo(x - s * .26, y); cx.lineTo(x - s * .15, y - s * .13); cx.lineTo(x + s * .15, y - s * .13); cx.lineTo(x + s * .26, y); cx.lineTo(x + s * .15, y + s * .13); cx.lineTo(x - s * .15, y + s * .13); cx.closePath(); cx.fill(); cx.stroke();
  cx.fillStyle = o.head ? '#ff8a50' : '#8fa9c4'; cx.fillRect(x - s * .07, y - s * .05, s * .14, s * .1);
  // motors + spinning props
  for (const [i, [dx, dy]] of M.entries()) { const mx = x + dx * s, my = y + dy * s; cx.fillStyle = '#2a2c2e'; cx.beginPath(); cx.arc(mx, my, s * .07, 0, TAU); cx.fill(); cx.stroke();
    cx.globalAlpha = a * .2; cx.beginPath(); cx.ellipse(mx, my, s * .42, s * .11, 0, 0, TAU); cx.stroke(); cx.globalAlpha = a;
    const ang = t * o.spin * (i % 2 ? 1 : -1) + i; line(mx - Math.cos(ang) * s * .42, my - Math.sin(ang) * s * .11, mx + Math.cos(ang) * s * .42, my + Math.sin(ang) * s * .11); }
  // nav lights
  const bl = (t * 1.2 + o.ph) % 1 < .5; cx.fillStyle = bl ? '#ff4a3a' : '#5a1d18'; cx.fillRect(x - s - 1, y - s * .3 - 1, 2.5, 2.5); cx.fillStyle = bl ? '#2a6a3a' : '#5dff8a'; cx.fillRect(x + s - 1, y - s * .3 - 1, 2.5, 2.5);
  if (o.head) {
    cx.lineWidth = 1; line(x, y - s * .13, x, y - s * .45); glow(x, y - s * .45, s * .3, '255,120,60', .9);
    for (let k = 0; k < 3; k++) { const q = (t * .7 + k / 3) % 1; cx.globalAlpha = a * (1 - q) * .8; cx.strokeStyle = '#ff8a50'; cx.beginPath(); cx.ellipse(x, y, s * (1.3 + q * 4), s * (1.3 + q * 4) * .42, 0, 0, TAU); cx.stroke(); }
    cx.globalAlpha = a; glow(x, y, s * 2.4, '255,130,70', .22);
  }
  dronePos.push({x: o.x, y: y3, z, sx: x, sy: y, head: o.head, a});
}
function mote(o, z, t) {
  if (DAWN || z > 40) return; const [x, y, f] = P(o.x + Math.sin(t * .5 + o.ph) * .6, o.y + Math.sin(t * .8 + o.ph * 2) * .3, z);
  const b = .5 + .5 * Math.sin(t * 2.4 + o.ph * 3); cx.globalAlpha = fade(z) * b; glow(x, y, Math.min(6 + f * .08, 14), '255,200,110', .7); cx.fillStyle = '#ffe9b8'; cx.fillRect(x - .8, y - .8, 1.6, 1.6);
}
let glitchAt = 3, onScreen = true;
new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (still && onScreen) requestAnimationFrame(frame); }).observe(cv);
function frame(ms) {
  if (!still) requestAnimationFrame(frame);
  if (!onScreen) return;
  const t = still ? 0 : ms / 1000, ph = (t * SPD) % D, hz = HZ(); travel = t * SPD; CAMY = DAWN ? 5.6 + 1.3 * Math.sin(t * .07) : 3.6;
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.globalAlpha = 1; cx.lineWidth = 1;
  sky(t, hz); ridges(hz); ridgeFire(t, hz); ground(ph, hz); river(t, ph);
  cx.globalAlpha = 1; dronePos.length = 0;
  const vis = props.map(p => ({p, z: D - ((p.z + ph) % D)})).filter(o => o.z > .6).sort((a, b) => b.z - a.z);
  for (const {p, z} of vis) ({pine, snag, fire, rock, tuft, sensor, fog: fogBank, drone, mote})[p.k](p, z, t);
  // Fog Head coordinates the three nearest drones: dotted orange threads with a travelling bead
  const head = dronePos.find(d => d.head);
  if (head) { cx.setLineDash([2, 4]); cx.lineWidth = 1;
    dronePos.filter(d => !d.head).map(d => ({d, dd: Math.hypot(d.x - head.x, d.z - head.z)})).sort((a, b) => a.dd - b.dd).slice(0, 3).forEach(({d}, i) => {
      cx.globalAlpha = Math.min(head.a, d.a) * .5; cx.strokeStyle = '#ff9a60'; line(head.sx, head.sy, d.sx, d.sy);
      const q = (t * .6 + i / 3) % 1; cx.fillStyle = '#ffc49a'; cx.fillRect(head.sx + (d.sx - head.sx) * q - 1.5, head.sy + (d.sy - head.sy) * q - 1.5, 3, 3); }); }
  // sensors ping the nearest drone with a packet
  cx.setLineDash([4, 5]); cx.lineWidth = 1.2;
  for (const p of props) { if (p.k !== 'sensor') continue; const L = lampPos[p.id]; const z = D - ((p.z + ph) % D); if (!L || Math.abs(L[2] - z) > .01 || z < 2) continue;
    const q = ((t + p.ph) % (p.alarm ? 1.1 : 3.2)) / (p.alarm ? .7 : 1.1); if (q > 1) continue;
    let best = null; for (const d of dronePos) { const dd = Math.abs(d.z - z) + Math.abs(d.x - p.x) * .5; if (!best || dd < best.dd) best = {...d, dd}; } if (!best) continue;
    cx.globalAlpha = fade(z) * (1 - q * .5); cx.strokeStyle = DAWN ? '#9fe0b0' : p.alarm ? '#ff6a4a' : '#ffb067'; line(L[0], L[1], best.sx, best.sy);
    cx.setLineDash([]); glow(L[0] + (best.sx - L[0]) * q, L[1] + (best.sy - L[1]) * q, 6, DAWN ? '190,255,210' : '255,200,130', .9); cx.setLineDash([4, 5]); }
  cx.setLineDash([]); cx.globalAlpha = 1;
  // horizon haze + vignette
  let g = cx.createLinearGradient(0, hz - Hh * .05, 0, hz + Hh * .06); g.addColorStop(0, 'rgba(200,170,140,0)'); g.addColorStop(.5, DAWN ? 'rgba(255,210,170,.14)' : 'rgba(200,170,140,.07)'); g.addColorStop(1, 'rgba(200,170,140,0)'); cx.fillStyle = g; cx.fillRect(0, hz - Hh * .05, W, Hh * .11);
  g = cx.createRadialGradient(W / 2, Hh * .55, Hh * .3, W / 2, Hh * .55, W * .75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, DAWN ? 'rgba(0,0,0,.4)' : 'rgba(0,0,0,.55)'); cx.fillStyle = g; cx.fillRect(0, 0, W, Hh);
  // tape pass
  if (!still && t > glitchAt) {
    const k = (t - glitchAt) / 1.1;
    if (k > 1) glitchAt = t + 4 + Math.random() * 4;
    else {
      const by = (k * 1.3 - .15) * Hh, bh = Hh * .1;
      for (let y = by; y < by + bh; y += 5) cx.drawImage(cv, 0, y * dpr, W * dpr, 5 * dpr, (Math.random() - .5) * 30, y, W, 5);
      cx.globalCompositeOperation = 'screen'; cx.fillStyle = 'rgba(255,80,60,.08)'; cx.fillRect(0, by, W, bh); cx.fillStyle = 'rgba(60,140,255,.07)'; cx.fillRect(0, by + 3, W, bh); cx.globalCompositeOperation = 'source-over';
      cx.fillStyle = 'rgba(255,255,255,.22)'; cx.fillRect(0, by + bh - 1, W, 1);
    }
  }
}
requestAnimationFrame(frame);
}
