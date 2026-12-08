// Layer 1: the five-beat story. Each beat is one camera move and one thing happening.
// Scene is a museum diorama: forest terrain on a wooden plinth, model drones on brass rods.
// The forest and all timings are illustrative; numbers in the copy come from paper/NUMBERS.md.
{
const {V, clamp, lerp, ease} = H;
let terrainTex = null;
const tex = () => terrainTex || (terrainTex = new THREE.TextureLoader().load('img/terrain.webp'));

// camera path from keyframes [t, [px,py,pz], [tx,ty,tz]] with eased segments
const path = keys => t => {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [t0, p0, g0] = keys[i], [t1, p1, g1] = keys[Math.min(i + 1, keys.length - 1)];
  const k = t1 > t0 ? ease(clamp((t - t0) / (t1 - t0), 0, 1)) : 1;
  return {p: p0.map((v, j) => lerp(v, p1[j], k)), t: g0.map((v, j) => lerp(v, g1[j], k))};
};
// run each event once when time passes it
const timeline = evs => { let k = 0; return t => { while (k < evs.length && t >= evs[k][0]) evs[k++][1](); }; };

// in-scene label: one style, constant on-screen size
const TAG = text => { const l = H.label(text, {size: 1, color: '#fff', bg: '#191c17'}); l.material.sizeAttenuation = false; l.material.depthTest = false; const k = l.scale.y; l.scale.multiplyScalar(0.03 / k); l.center.set(0.5, 0); return l; };
const LEGEND = '<span class="lg"><i class="r"></i>Fog Head</span><span class="lg"><i class="a"></i>Primary</span><span class="lg"><i class="s"></i>Backup</span><span class="lg"><i class="d"></i>Out or failed</span>';
// one hero angle for every beat; overview shows the whole board, focus frames one hotspot
const AZ = 0.95, EL = 0.62;
const orbit = (c, dist, az = AZ) => [c[0] + Math.cos(az) * Math.cos(EL) * dist, c[1] + Math.sin(EL) * dist, c[2] + Math.sin(az) * Math.cos(EL) * dist];
const OV = [0, 0, 0], OVD = 400, FD = 235;
const HOT = [[-62, -38], [48, -58], [-40, 56], [62, 40]];
const HEAD = [-48, 22, -26], U8 = [50, 22, 30], MID = [0, 20, 1]; // just inboard of HOT[0] (Fog Head U5) and HOT[3] (U8, Stage 2 sensor), so the close-ups stay full of board

const IDLE = '#7a6a52';
function world(S, {n = 12, cloud = false} = {}) {
  const P = H.pal;
  S.background = null;
  S.fog = new THREE.Fog(P.bg, 600, 1300);
  S.add(new THREE.HemisphereLight(0xfff6ea, 0x3a3328, H.isDark() ? 0.5 : 0.8));
  const spot = new THREE.SpotLight(0xffe3c2, H.isDark() ? 0.95 : 0.75, 0, Math.PI / 5, 0.6, 0);
  spot.position.set(-160, 260, 140); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048);
  spot.shadow.camera.near = 100; spot.shadow.camera.far = 700; S.add(spot);
  // plinth + terrain
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshLambertMaterial({map: tex(), color: H.isDark() ? '#8c8a82' : '#cfccc3'}));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; S.add(ground);
  const plinth = H.box(246, 14, 246, P.wood); plinth.position.y = -7.6; // top 0.6 under the terrain: closer z-fights (brown flicker) S.add(plinth);
  const base = H.box(256, 60, 256, H.isDark() ? '#0b0c0a' : '#b9bdb2'); base.position.y = -44; S.add(base);
  // sensors: posts with amber lamps around each hotspot
  const sensors = [];
  HOT.forEach(([x, z], h) => { for (let k = 0; k < 4; k++) {
    const a = k / 4 * Math.PI * 2 + h, r = 7 + k * 3, p = V(x + Math.cos(a) * r, 0, z + Math.sin(a) * r);
    const post = H.cyl(0.35, 0.45, 3.2, '#3b3a35'); post.position.set(p.x, 1.6, p.z); post.castShadow = true; S.add(post);
    const lamp = H.sph(0.75, IDLE, {emissive: IDLE, emissiveIntensity: 0.15}); lamp.position.set(p.x, 3.6, p.z); S.add(lamp);
    sensors.push({p: V(p.x, 3.6, p.z), lamp, h});
  } });
  // drones on brass rods
  const drones = Array.from({length: n}, (_, i) => {
    const g = H.drone(P.bone, 1.4); g.traverse(m => { if (m.isMesh) m.castShadow = true; });
    const rod = H.cyl(0.08, 0.08, 1, P.brass, {transparent: true, opacity: 0.28}); S.add(rod);
    const h = i % HOT.length, slot = Math.floor(i / HOT.length);
    const d = {i, g, rod, h, a0: slot / Math.ceil(n / HOT.length) * Math.PI * 2 + h * 0.7, r: 17 + slot * 4, alt: 24 + slot * 4 + (i % 2) * 2, failed: false, y: 0, work: 0, pos: V(0, 0, 0)};
    S.add(g); return d;
  });
  const radio = new THREE.Group();
  const mast = H.cyl(0.22, 0.22, 8, '#2b2a26'); mast.position.y = 4.5; radio.add(mast);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2), H.basic(P.mag, {side: THREE.DoubleSide})); flag.position.set(3, 6.8, 0); radio.add(flag);
  S.add(radio);
  const ring = new THREE.Mesh(new THREE.RingGeometry(7, 8.2, 48), H.basic(P.mag, {transparent: true, opacity: 0.85, side: THREE.DoubleSide}));
  ring.rotation.x = -Math.PI / 2; ring.visible = false;
  const spareTag = new THREE.Mesh(new THREE.TorusGeometry(8, 0.5, 8, 40), H.basic(P.t2)); spareTag.rotation.x = Math.PI / 2; spareTag.visible = false; S.add(spareTag);
  const ripples = [], flights = [], threads = [], tags = [];
  const W = {S, drones, sensors, holder: -1, spare: -1, t: 0, frozen: false};
  W.posOf = i => drones[i].pos;
  W.setRadio = i => { W.holder = i; if (i >= 0) W.ripple(drones[i].pos, P.mag); };
  W.setSpare = i => { W.spare = i; };
  W.ripple = (p, c, r = 14) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.18, 6, 48), H.basic(c, {transparent: true})); m.rotation.x = Math.PI / 2; m.position.copy(p); S.add(m); ripples.push({m, t: 0, r}); };
  W.tag = (text, i, life = 3) => { const l = TAG(text), ln = H.line([V(0, 0, 0), V(0, 1, 0)], P.ink, 1); S.add(l, ln); tags.push({l, ln, i, t: 0, life}); return l; };
  W.fail = i => { drones[i].failed = true; if (W.holder === i) W.holder = -1; };
  // a packet flying along an arc; `to` may be a drone index or a vector
  W.fly = (from, to, dur, {color = P.amber, size = 1.1, lift = 10, done} = {}) => {
    const m = H.sph(size, color, {emissive: color, emissiveIntensity: 0.5}); S.add(m);
    flights.push({m, from: from.clone(), to, dur, lift, done, t: 0});
  };
  W.thread = (a, b, c, life = 2) => { const r = H.rod(0.22, c); S.add(r); threads.push({r, a, b, t: 0, life}); };
  const at = x => typeof x === 'number' ? drones[x].pos : x;
  if (cloud) {
    const c = new THREE.Group(), m = H.mat(H.isDark() ? '#7d837b' : '#aeb3a8');
    [[0, 0, 0, 26, 18, 26], [30, -4, 6, 22, 10, 20], [-28, -5, 0, 20, 8, 24]].forEach(([x, y, z, w, h, d]) => c.add(H.at(H.box(w, h, d, m), x, y, z)));
    c.position.set(-250, 40, -300); S.add(c); W.cloud = c;
    S.add(H.at(TAG('Faraway data centre'), -250, 50, -300));
  }
  W.update = dt => {
    W.t += dt;
    drones.forEach(d => {
      const [hx, hz] = HOT[d.h], a = d.a0 + W.t * 0.06 * (d.i % 2 ? 1 : -1);
      if (d.fixed) d.pos.copy(d.fixed);
      else if (!d.failed) d.pos.set(hx + Math.cos(a) * d.r, d.alt + Math.sin(W.t * 0.8 + d.i) * 0.4, hz + Math.sin(a) * d.r);
      if (d.failed) { d.pos.y = Math.max(2.2, d.pos.y - dt * 18); d.g.rotation.z = Math.min(0.9, d.g.rotation.z + dt * 2); d.g.bodyMat.color.set('#33352f'); d.g.rotors.forEach(r => r.visible = false); }
      else { d.g.spin(dt); d.g.bodyMat.color.set(d.work > 0 ? P.amber : d.grey ? P.dim : P.bone); d.work = Math.max(0, d.work - dt); }
      d.g.position.copy(d.pos);
      d.rod.visible = !d.failed; d.rod.scale.y = Math.max(0.01, d.pos.y - 0.5); d.rod.position.set(d.pos.x, d.pos.y / 2, d.pos.z);
    });
    const hd = W.holder >= 0 ? drones[W.holder] : null;
    radio.visible = !!hd;
    if (hd) { radio.position.copy(hd.pos); flag.rotation.y = Math.sin(W.t * 3) * 0.25;  }
    spareTag.visible = W.spare >= 0; if (W.spare >= 0) spareTag.position.copy(drones[W.spare].pos);
    for (let k = ripples.length - 1; k >= 0; k--) { const r = ripples[k]; r.t += dt; const f = r.t / 0.9; r.m.scale.setScalar(1 + f * r.r); r.m.material.opacity = 1 - f; if (f >= 1) { S.remove(r.m); ripples.splice(k, 1); } }
    for (let k = flights.length - 1; k >= 0; k--) {
      const f = flights[k]; f.t += dt; const q = Math.min(1, f.t / f.dur);
      f.m.position.copy(H.arc(f.from, at(f.to), q, f.lift));
      if (q >= 1) { S.remove(f.m); flights.splice(k, 1); f.done && f.done(); }
    }
    for (let k = tags.length - 1; k >= 0; k--) { const g = tags[k]; g.t += dt; const p = at(g.i); g.l.position.copy(p).add(V(0, 16, 0)); H.setLine(g.ln, [p.clone().add(V(0, 3, 0)), p.clone().add(V(0, 14.5, 0))]); if (g.t > g.life) { S.remove(g.l, g.ln); tags.splice(k, 1); } }
    for (let k = threads.length - 1; k >= 0; k--) { const th = threads[k]; th.t += dt; H.setRod(th.r, at(th.a).clone(), at(th.b).clone()); if (th.t > th.life) { S.remove(th.r); threads.splice(k, 1); } }
  };
  W.lamp = (s, on) => { const c = on ? P.amber : IDLE; s.lamp.material.color.set(c); s.lamp.material.emissive.set(c); s.lamp.material.emissiveIntensity = on ? 1.4 : 0.15; s.lamp.scale.setScalar(on ? 1.8 : 1); };
  return W;
}
const nearest = (W, p, skip = []) => W.drones.filter(d => !d.failed && !d.grey && !skip.includes(d.i)).sort((a, b) => a.pos.distanceTo(p) - b.pos.distanceTo(p))[0].i;

// ---------------- 1. the problem ----------------
BEATS.push({
  id: 'problem', short: 'Why use drones?',
  head: 'What if the drones overhead could take over when the ground network goes down?',
  body: 'Imagine a health sensor that needs an answer within 150 to 550 ms. By the time its data travels to a distant data centre and back, it could already be too late. Watch what happens when we do the computing on a drone nearby instead.',
  clever: 'Now we have two problems to solve. First, which drone should coordinate the swarm? That’s our Fog Head, the one carrying the flag. We don’t want it changing every time a reading fluctuates because each handover costs time. Second, which drones should actually do the work? Earlier methods addressed one of these problems at a time. This framework brings the two together.',
  path: ['fog'],
  deeper: {label: 'Why nearby is faster \u2192', ids: ['fog', 'channel', 'tiers', 'workload']},
  img: 'img/beat1.webp', dur: 18, key: 11,
  cam: path([[0, orbit(OV, OVD, AZ - 0.12), OV], [18, orbit(OV, OVD - 30, AZ + 0.08), OV]]),
  build({scene: S}) {
    const W = world(S, {cloud: true}), P = H.pal, s = W.sensors[5];
    const send = () => {
      W.lamp(s, true);
      W.fly(s.p, W.cloud.position, 3.4, {lift: 70, size: 1.6, done: () => W.fly(W.cloud.position, s.p, 3.4, {lift: 70, size: 1.6, done: () => W.lamp(s, false)})});
      const d = nearest(W, s.p);
      W.fly(s.p, d, 0.45, {done: () => { W.drones[d].work = 0.4; W.fly(W.posOf(d), s.p, 0.45); }});
    };
    let flick = 6;
    const tl = timeline([[0.4, send], [2.2, () => { const d = nearest(W, s.p); W.fly(s.p, d, 0.45, {done: () => W.fly(W.posOf(d), s.p, 0.45)}); }], [5.5, () => W.setRadio(3)]]);
    return (dt, t) => {
      tl(t); W.update(dt);
      if (t > flick) { flick = t + 0.75; let k; do k = Math.floor(H.rnd() * W.drones.length); while (k === W.holder); W.setRadio(k); W.tag("Head changes again", k, 0.7); }
    };
  },
});

// ---------------- 2. Stage 1 ----------------
// The overview runs one real election on five candidate drones and prints every intermediate number in the panel.
// Readings are illustrative (normalised 0..1); MEREC, KL and SPOTIS are computed from them as in the paper.
const COLS = [['Battery', 1], ['Memory', 1], ['Reliab.', 1], ['Delay', 0], ['Load', 0], ['Flight', 1]]; // 1 = higher is better
const CAND = [[4, 'U5', [0.72, 0.60, 0.93, 0.30, 0.35, 0.62]], [1, 'U2', [0.85, 0.40, 0.90, 0.45, 0.20, 0.75]],
  [7, 'U8', [0.80, 0.75, 0.95, 0.22, 0.30, 0.70]], [9, 'U10', [0.35, 0.80, 0.85, 0.35, 0.55, 0.30]], [11, 'U12', [0.60, 0.30, 0.70, 0.60, 0.70, 0.50]]];
const merecW = X => {
  const e = 1e-3, nrm = X.map(r => r.map((v, j) => { const c = X.map(q => q[j]); return COLS[j][1] ? (Math.min(...c) + e) / (v + e) : (v + e) / (Math.max(...c) + e); }));
  const Sf = r => Math.log(1 + r.reduce((a, v) => a + Math.abs(Math.log(v)), 0) / 6);
  const E = COLS.map((_, j) => nrm.reduce((a, r) => a + Math.abs(Sf(r.filter((_, k) => k !== j)) - Sf(r)), 0)), t = E.reduce((a, b) => a + b);
  return E.map(x => x / t);
};
const spotis = (x, w) => x.reduce((a, v, j) => a + w[j] * Math.abs(v - COLS[j][1]), 0);
const bar = (v, raw) => `<td><i class="mb" style="--v:${v.toFixed(2)}">${raw == null ? '' : `<u style="--r:${raw.toFixed(2)}"></u>`}</i></td>`;
BEATS.push({
  id: 'stage-1', short: 'Stage 1 · Fog Head',
  head: 'Stage 1: how do we choose which drone coordinates the swarm?',
  body: 'Every 100 ms, each drone sends six readings. The challenge is making a good decision from numbers that are constantly changing. Here’s how we do it in six steps. You can follow the numbers in the panel on the right.',
  clever: '',
  method: 'Hybrid MCDM · every 100 ms',
  steps: [
    {at: 0, name: 'Report', chip: '6 readings', id: 'criteria', note: 'Each drone reports its remaining battery, free memory, reliability, controller delay, workload and remaining flight time.'},
    {at: 3, name: 'Filter', chip: 'Kalman', id: 'kalman', note: 'Smooth the readings so a sudden spike doesn’t throw off the decision.'},
    {at: 6, name: 'Weight', chip: 'MEREC', id: 'merec', note: 'Use the readings themselves to work out which criteria matter most right now.'},
    {at: 9, name: 'Gate', chip: 'KL > 0.05', id: 'kl', note: 'Re-rank when the weights have changed enough to matter.'},
    {at: 12, name: 'Rank', chip: 'SPOTIS', id: 'spotis', note: 'Compare each drone with an ideal drone. The one with the lowest score is closest to that ideal.'},
    {at: 15, name: 'Hand over', chip: 'Gain > cost', id: 'handover', note: 'Change the Fog Head only when the benefit outweighs the time spent setting up and syncing the new one.'},
  ],
  path: ['criteria', 'kalman', 'merec', 'kl', 'spotis', 'handover'],
  deeper: {label: 'Walk through each step →', ids: ['criteria', 'kalman', 'merec', 'kl', 'spotis', 'handover', 'energy', 'reliability', 'workload']},
  img: 'img/beat2.webp', dur: 19, key: 13,
  // follow the step: reports land on the head, gate fires at the head, ranks are board-wide, handover spans head and U8
  cam: path([[0, orbit(OV, OVD), OV], [2, orbit(HEAD, FD - 85), HEAD], [8.6, orbit(HEAD, FD - 70, AZ + 0.25), HEAD], [9.4, orbit(HEAD, FD - 100, AZ + 0.2), HEAD], [11.8, orbit(HEAD, FD - 100, AZ + 0.3), HEAD],
    [12.8, orbit(OV, OVD - 40), OV], [14.6, orbit(OV, OVD - 40, AZ + 0.06), OV], [15.6, orbit(MID, OVD - 90), MID], [19, orbit(MID, OVD - 110, AZ + 0.1), MID]]),
  build({scene: S, fig}) {
    const W = world(S), P = H.pal;
    W.setRadio(4);
    CAND.forEach(([i, n]) => W.tag(i === 4 ? `${n} · Fog Head` : n, i, 12)); // name the drones the panel rows talk about, until scores replace them
    const X = CAND.map(c => c[2]), w = merecW(X), wPrev = [0.30, 0.12, 0.10, 0.20, 0.14, 0.14];
    const kl = w.reduce((a, v, j) => a + v * Math.log(v / wPrev[j]), 0);
    const sc = CAND.map((c, k) => spotis(X[k], w)), order = sc.map((_, k) => k).sort((a, b) => sc[a] - sc[b]);
    const best = order[0], cur = 0; // CAND[0] is the current Fog Head
    let raw = X.map(r => r.slice()), next = 0, phase = -1, tagged = 0;
    const draw = t => {
      const ph = t < 3 ? 0 : t < 6 ? 1 : t < 9 ? 2 : t < 12 ? 3 : t < 15 ? 4 : 5;
      const rows = (ph >= 4 ? order : CAND.map((_, k) => k)).map(k => {
        const [, n] = CAND[k], cells = COLS.map((_, j) => ph === 0 ? bar(raw[k][j]) : bar(X[k][j], ph === 1 ? raw[k][j] : null)).join('');
        const tag = k === cur ? '<em class="hd">Head</em>' : '';
        return `<tr class="${ph >= 4 && k === best ? 'win' : ''}"><th>${n}${tag}</th>${cells}<td class="sc">${ph >= 4 ? sc[k].toFixed(3) : ''}</td></tr>`;
      }).join('');
      const wrow = ph >= 2 ? `<tr class="w"><th>weight</th>${w.map(v => `<td>${Math.round(v * 100)}%</td>`).join('')}<td></td></tr>` : '';
      const say = [
        'Each drone reports six readings. Notice how much they can change between reports.',
        'Kalman filter: the bar is our smoothed estimate, and the tick is the latest reading. Notice how little a single spike changes the estimate.',
        `MEREC: leave out one criterion at a time and see how much the overall scores change. Right now, ${COLS[w.indexOf(Math.max(...w))][0]} carries the most weight (${Math.round(Math.max(...w) * 100)}%).`,
        `KL gate: the weights have changed by ${kl.toFixed(3)} since the last ranking. That’s ${kl > 0.05 ? 'above 0.05, so we open the gate and rank the drones again.' : 'below 0.05, so we keep the existing ranking.'}`,
        `SPOTIS: each score tells us how far the drone is from the ideal, taking the weights into account. The lowest score belongs to <b>${CAND[best][1]}</b> (${sc[best].toFixed(3)}).`,
        best === cur ? `${CAND[cur][1]} is already our Fog Head. There’s no need to switch.` : `${CAND[best][1]} now has a better score than the current head, ${CAND[cur][1]} (${sc[best].toFixed(3)} vs ${sc[cur].toFixed(3)}). Gain: ${CAND[best][1]} would answer the swarm about 1.8 ms faster. Cost: setting up the new head and syncing with the 11 other drones takes about 3.2 ms. Since 1.8 < 3.2, we’re better off keeping <b>${CAND[cur][1]} as Fog Head</b>.`,
      ][ph];
      fig(`<div class="pan"><div class="pan-h"><span>The election, step ${ph + 1} of 6</span><span>${ph === 0 ? 'raw' : ph === 1 ? 'smoothed' : 'smoothed + weighted'}</span></div><table><tr><th></th>${COLS.map(([c, b]) => `<td class="ch">${c}<b>${b ? 'high = good' : 'low = good'}</b></td>`).join('')}<td class="ch">${ph >= 4 ? 'score' : ''}</td></tr>${wrow}${rows}</table><p>${say}</p><small>Readings are illustrative; the steps and thresholds are the paper’s.</small></div>`);
      return ph;
    };
    return (dt, t) => {
      W.update(dt);
      if (t > next) {
        next = t + 0.35;
        raw = X.map(r => r.map(v => clamp(v + (H.rnd() - 0.5) * 0.5, 0.03, 1)));
        if (t < 6) CAND.forEach(([i]) => i !== 4 && W.fly(W.posOf(i), 4, 0.3, {color: P.ink, size: 0.45, lift: 4}));
      }
      const ph = draw(t);
      if (ph !== phase) {
        phase = ph;
        if (ph === 3) W.ripple(W.posOf(4), P.mag, 30);
        if (ph === 4 && !tagged) { tagged = 1; CAND.forEach(([i, n], k) => W.tag(`${n}  ${sc[k].toFixed(2)}`, i, 6)); }
        if (ph === 5) { W.thread(CAND[cur][0], CAND[best][0], P.mag, 3.5); W.tag('Gain < cost: head stays', CAND[cur][0], 3.5); }
      }
    };
  },
});

// ---------------- 3. Stage 2 ----------------
// One task, slowed right down. Candidate numbers and the policy's odds are illustrative; the rules are the paper's.
const TASK = [[1, 'U2', 64, 98], [2, 'U3', 22, 90], [6, 'U7', 81, 140], [7, 'U8', 55, 88], [8, 'U9', 47, 112], [10, 'U11', 38, 119]]; // [drone, name, battery %, finish ms]
const ODDS = {U8: 0.58, U2: 0.30, U9: 0.12};
BEATS.push({
  id: 'stage-2', short: 'Stage 2 · Tasks',
  head: 'Stage 2: every task gets a primary drone and a backup.',
  body: 'When a sensor needs something computed, it sends a request to the Fog Head. The head looks at how suitable each drone is for that particular task, rules out unsuitable candidates, and lets a trained policy choose the pair. The actual task data goes straight to the primary drone.',
  clever: '',
  method: 'Attention actor–critic · PPO',
  steps: [
    {at: 0, name: 'Describe', chip: '16 features', id: 'features', note: 'Build a 16-feature description of each drone for this task, including its battery, queue, delays and remaining time before the deadline.'},
    {at: 4, name: 'Filter', chip: 'Battery ≥ 30%', id: 'admission', note: 'For the primary, rule out drones below 30% battery or predicted to finish less than 25 ms before the deadline. Keep the three best eligible candidates.'},
    {at: 8, name: 'Compare', chip: 'Self-attention', id: 'attention', note: 'Compare the three candidates in the context of one another.'},
    {at: 11, name: 'Pick', chip: 'Actor', id: 'actorcritic', note: 'Choose a primary drone, then choose a different drone with at least 15% battery as its backup.'},
    {pre: true, name: 'Trained beforehand', chip: 'PPO', id: 'ppo', note: 'The policy learns offline in simulation. During a mission it simply uses what it learned to make decisions.'},
  ],
  path: ['features', 'admission', 'attention', 'actorcritic', 'ppo'],
  deeper: {label: 'Walk through each step →', ids: ['features', 'admission', 'attention', 'actorcritic', 'ppo', 'tiers', 'reward', 'gae']},
  img: 'img/beat3.webp', dur: 19, key: 12,
  // request travels sensor -> head, rejections are board-wide, the pick happens at the head, data lands on U8
  cam: path([[0, orbit(MID, OVD - 90), MID], [3, orbit(HEAD, FD - 80), HEAD], [4.6, orbit(OV, OVD - 40), OV], [7.6, orbit(OV, OVD - 40, AZ + 0.06), OV],
    [8.6, orbit(HEAD, FD - 85), HEAD], [10.6, orbit(HEAD, FD - 85, AZ + 0.2), HEAD], [11.6, orbit(MID, OVD - 90), MID], [14, orbit(MID, OVD - 100), MID], [15, orbit(U8, FD - 80), U8], [19, orbit(U8, FD - 95, AZ + 0.15), U8]]),
  build({scene: S, fig}) {
    const W = world(S), P = H.pal, s = W.sensors[12], DL = 150, ADM = DL - 25;
    W.setRadio(4);
    const why = ([, , b, f]) => b < 30 ? 'battery < 30%' : f > ADM ? `too slow (> ${ADM} ms)` : '';
    const ok = TASK.filter(r => !why(r)), top = ok.slice().sort((a, b) => a[3] - b[3]).slice(0, 3).map(r => r[1]);
    const prim = 'U8', back = 'U2', idx = n => TASK.find(r => r[1] === n)[0];
    let phase = -1, ret = 0;
    const draw = t => {
      const ph = t < 4 ? 0 : t < 8 ? 1 : t < 11 ? 2 : t < 14 ? 3 : 4;
      const rows = TASK.map(r => {
        const [, n, b, f] = r, out = ph >= 1 && why(r), cut = ph >= 1 && !out && !top.includes(n);
        const role = ph >= 3 && n === prim ? '<em class="pr">Main</em>' : ph >= 3 && n === back ? '<em class="bk">Backup</em>' : '';
        const last = ph >= 2 && ODDS[n] ? `${Math.round(ODDS[n] * 100)}%` : out ? `✗ ${out}` : cut ? '✗ not in top 3' : '';
        return `<tr class="${out || cut ? 'out' : ''}${role ? ' win' : ''}"><th>${n}${role}</th><td>${b}%</td><td>${f} ms</td><td class="sc">${last}</td></tr>`;
      }).join('');
      const say = [
        `U5, the Fog Head we kept in Stage 1, receives a task request with a deadline of ${DL} ms. It calculates 16 features for each drone specifically for this task. We’re showing just two of them here.`,
        `Admission: for the primary, we rule out any drone below 30% battery or predicted to finish later than ${ADM} ms. That leaves a 25 ms safety margin. The best three remaining candidates move on.`,
        'Self-attention lets the candidates be compared in context. The actor uses those representations to assign a probability to each candidate.',
        `The actor picks ${prim} as the primary. It then chooses a different drone with at least 15% battery as the backup: ${back}.`,
        `The sensor sends its task data directly to ${prim}. All the Fog Head had to do was decide where it should go. If ${prim} fails, ${back} takes over.`,
      ][ph];
      fig(`<div class="pan"><div class="pan-h"><span>Inside the Fog Head · one task</span><span>deadline ${DL} ms</span></div><table class="t2"><tr><th></th><td class="ch">Battery</td><td class="ch">Finishes at</td><td class="ch">${ph >= 2 ? 'Policy odds' : ''}</td></tr>${rows}</table><p>${say}</p><small>Drone numbers and odds are illustrative; the rules are the paper’s.</small></div>`);
      return ph;
    };
    return (dt, t) => {
      W.update(dt);
      const ph = draw(t);
      // reasons one at a time so the tags don't pile up
      TASK.filter(r => why(r) || !top.includes(r[1])).forEach((r, k) => { const at = 4.2 + k * 1.2; if (t >= at && t - dt < at) W.tag(`${r[1]}: ${why(r) || 'not in top 3'}`, r[0], 1.3); });
      if (t > 17.6 && !ret) { ret = 1; W.fly(W.posOf(idx(prim)), s.p, 0.8, {done: () => W.lamp(s, false)}); }
      if (ph === phase) return;
      phase = ph;
      if (ph === 0) { W.lamp(s, true); W.fly(s.p, 4, 0.8, {color: P.ink, size: 0.6, lift: 8}); W.tag('Task request → Fog Head', 4, 3.5); }
      if (ph === 1) TASK.forEach(r => { const o = why(r) || (!top.includes(r[1]) && 'not in top 3'); if (o) W.drones[r[0]].grey = true; });
      if (ph === 3) { W.thread(4, idx(prim), P.amber, 3); W.thread(4, idx(back), P.t2, 3); W.setSpare(idx(back)); W.tag(`${prim}: main`, idx(prim), 3); W.tag(`${back}: backup`, idx(back), 3); }
      if (ph === 4) { W.tag('Data goes straight to the main drone', idx(prim), 4.5); W.fly(s.p, idx(prim), 1, {size: 1.3, done: () => { W.drones[idx(prim)].work = 2.5; }}); }
    };
  },
});

// ---------------- 4. failure ----------------
BEATS.push({
  id: 'failure', short: 'When a drone goes down',
  head: 'What happens if one of the drones fails?',
  body: 'If the Fog Head fails or its battery drops too low, the next drone in the SPOTIS ranking takes over. If the drone processing a task fails, the backup assigned to that task takes over instead.',
  clever: 'In both cases, we already know which drone to turn to. There’s no need to start the selection process from scratch in the middle of a failure; the replacement is a lookup away.',
  path: ['backup'],
  deeper: {label: 'What the backup does while it waits \u2192', ids: ['backup', 'reliability']},
  img: 'img/beat4.webp', dur: 18, key: 10.4,
  cam: path([[0, orbit([-62, 20, -38], FD), [-62, 20, -38]], [4.2, orbit([-62, 20, -38], FD), [-62, 20, -38]], [7, orbit([62, 20, 40], FD + 10), [62, 20, 40]], [18, orbit([62, 20, 40], FD - 10, AZ + 0.12), [62, 20, 40]]]),
  build({scene: S, fig}) {
    const W = world(S), P = H.pal, s = W.sensors[13];
    fig(LEGEND);
    W.setRadio(4);
    const tl = timeline([
      [2.0, () => { W.fail(4); W.tag('Fog Head down', 4, 3); }],
      [3.1, () => { W.setRadio(8); W.tag('Next in ranking takes over', 8, 2.8); }],
      [6.0, () => { W.lamp(s, true); W.fly(s.p, 8, 0.6, {color: P.ink, size: 0.6, lift: 8}); }],
      [6.8, () => { W.job = {m: 3, b: 11}; W.thread(8, 3, P.amber, 1); W.thread(8, 11, P.t2, 1); W.setSpare(11); }],
      [7.6, () => W.fly(s.p, 3, 0.7, {size: 1.3, done: () => { W.drones[3].work = 30; }})],
      [9.2, () => { W.drones[3].work = 0; W.fail(3); W.tag('Primary down', 3, 3.2); }],
      [9.8, () => { W.setSpare(-1); W.tag('Backup takes over', 11, 4); W.fly(s.p, 11, 0.8, {size: 1.3, done: () => { W.drones[11].work = 2.2; }}); }],
      [12.8, () => W.fly(W.posOf(11), s.p, 0.7, {done: () => W.lamp(s, false)})],
    ]);
    return (dt, t) => { tl(t); W.update(dt); };
  },
});

// ---------------- 5. results ----------------
const ROWS = [['This framework', 45, 'me'], ['ReLIEF', 39], ['FODAS', 22], ['No Fog Head', 19]];
BEATS.push({
  id: 'results', short: 'How it did',
  head: 'More tasks finished on time, with less delay and energy.',
  body: 'Tasks have deadlines ranging from 150 ms for the urgent ones to 550 ms. By the time the first 150 ms had passed, our framework had already completed 45% of all tasks. None of the other methods we tested completed as many in that time (paper, Fig. 4a).',
  clever: 'Average delay came down to 143.1 ms, an improvement of 8–40%. Average energy use was 156.5 J per task, 11–52% lower. We compared the framework with two existing learning-based schedulers, ReLIEF and FODAS, as well as a baseline with no coordinating Fog Head.',
  path: ['live'],
  deeper: {label: 'Run the whole swarm yourself →', ids: ['live', 'energy', 'reward', 'gae']},
  img: 'img/beat5.webp', dur: 18, key: 10,
  cam: path([[0, orbit(OV, OVD), OV], [18, orbit(OV, OVD - 40, AZ + 0.1), OV]]),
  build({scene: S, fig}) {
    const W = world(S), P = H.pal;
    W.setRadio(4);
    fig(`<div class="bars" role="img" aria-label="Share of all tasks finished by 150 ms">${ROWS.map(([n, v, c]) => `<div class="row ${c || ''}"><span>${n}</span><i style="--w:${v}"></i><b>${v}%</b></div>`).join('')}</div><small>Share of all tasks finished within 150 ms.</small>`);
    let next = 0.5;
    return (dt, t) => {
      W.update(dt);
      if (t > next) { next = t + 0.9; const s = W.sensors[Math.floor(H.rnd() * W.sensors.length)], d = nearest(W, s.p); W.lamp(s, true); W.fly(s.p, d, 0.5, {done: () => { W.drones[d].work = 0.5; W.fly(W.posOf(d), s.p, 0.5, {done: () => W.lamp(s, false)}); }}); }
    };
  },
});
}
