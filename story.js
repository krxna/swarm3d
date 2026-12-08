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
const LEGEND = '<span class="lg"><i class="r"></i>Holds the radio</span><span class="lg"><i class="a"></i>Runs the job</span><span class="lg"><i class="s"></i>Named spare</span><span class="lg"><i class="d"></i>Ruled out or failed</span>';
// one hero angle for every beat; overview shows the whole board, focus frames one hotspot
const AZ = 0.95, EL = 0.62;
const orbit = (c, dist, az = AZ) => [c[0] + Math.cos(az) * Math.cos(EL) * dist, c[1] + Math.sin(EL) * dist, c[2] + Math.sin(az) * Math.cos(EL) * dist];
const OV = [0, 0, 0], OVD = 400, FD = 235;
const HOT = [[-62, -38], [48, -58], [-40, 56], [62, 40]];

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
  const plinth = H.box(246, 14, 246, P.wood); plinth.position.y = -7.05; S.add(plinth);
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
    c.position.set(40, 30, -520); S.add(c); W.cloud = c;
    S.add(H.at(TAG('Distant data centre'), 40, 40, -520));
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
  id: 'problem', short: 'The problem',
  head: 'A swarm of drones does the computing, and one drone has to run the show.',
  body: 'Sensor jobs must finish within half a second, so drones overhead do them, not distant data centres. One drone coordinates, as if holding the radio.',
  clever: 'Older methods pass the radio around on every noisy reading, which wastes battery, and never plan for the radio holder failing.',
  deeper: {label: 'How the drones and jobs work \u2192', ids: ['fog', 'tiers', 'channel', 'workload']},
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
      if (t > flick) { flick = t + 0.75; let k; do k = Math.floor(H.rnd() * W.drones.length); while (k === W.holder); W.setRadio(k); W.tag("Radio handed over", k, 0.7); }
    };
  },
});

// ---------------- 2. Stage 1 ----------------
BEATS.push({
  id: 'stage-1', short: 'Who holds the radio',
  head: 'The swarm only re-picks its radio holder when something has really changed.',
  body: 'Every 100 ms the swarm runs a quick check. Each drone reports six readings, like battery and workload, and the swarm asks: has anything that matters changed?',
  clever: 'Usually nothing has, so the full re-ranking is skipped 98% of the time. In tests with 80 drones the radio never changed hands, and the fewest deadlines were missed.',
  deeper: {label: 'How does it pick? \u2192', ids: ['criteria', 'kalman', 'merec', 'kl', 'spotis', 'hysteresis']},
  img: 'img/beat2.webp', dur: 18, key: 9,
  cam: path([[0, orbit(OV, OVD), OV], [3.5, orbit([-62, 20, -38], FD), [-62, 20, -38]], [18, orbit([-62, 20, -38], FD - 20, AZ + 0.15), [-62, 20, -38]]]),
  build({scene: S, fig}) {
    const W = world(S), P = H.pal;
    W.setRadio(4);
    let next = 0.6, checks = 0, ranks = 0;
    const show = () => fig(`<div class="tallies"><span class="tally"><b>${checks}</b>quick checks</span><span class="tally"><b>${ranks}</b>full re-ranking${ranks === 1 ? '' : 's'}</span><span class="tally"><b>0</b>radio handovers</span></div><small>Slowed down: one check every 0.35 s here, every 100 ms in the paper.</small>`);
    show();
    return (dt, t) => {
      W.update(dt);
      if (t > next) {
        next = t + 0.35; checks++;
        const hp = W.posOf(4);
        if (checks % 40 === 12) { ranks++; W.drones.forEach(d => d.i !== 4 && W.thread(4, d.i, P.mag, 0.9)); W.ripple(hp, P.mag, 30); }
        else W.ripple(hp, P.mag, 5);
        show();
      }
    };
  },
});

// ---------------- 3. Stage 2 ----------------
BEATS.push({
  id: 'stage-2', short: 'Handing out jobs',
  head: 'For every job, the radio holder picks a drone to run it and a spare.',
  body: 'It rules out drones that can\u2019t make the deadline, weighs the rest against each other, then picks the main drone and a spare to go with it.',
  clever: 'The spare is just a name on a list. It reserves nothing and burns no battery unless the main drone actually fails.',
  deeper: {label: 'How does it route a job? \u2192', ids: ['features', 'admission', 'attention', 'actorcritic', 'reward', 'gae', 'ppo', 'bc']},
  img: 'img/beat3.webp', dur: 18, key: 3.6,
  cam: path([[0, orbit(OV, OVD), OV], [2.5, orbit([-55, 18, -38], FD + 10), [-55, 18, -38]], [18, orbit([-55, 18, -38], FD - 10, AZ + 0.12), [-55, 18, -38]]]),
  build({scene: S, fig}) {
    const W = world(S), P = H.pal;
    fig(LEGEND);
    W.setRadio(4);
    let cyc = -1, ev = () => {};
    return (dt, t) => {
      W.update(dt);
      const c = Math.floor(t / 6), u = t - c * 6;
      if (c !== cyc) {
        cyc = c;
        const s = W.sensors[[1, 2, 0][c % 3]];
        const bad = [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11].sort(() => H.rnd() - 0.5).slice(0, 4);
        ev = timeline([
          [0, () => { W.lamp(s, true); W.fly(s.p, 4, 0.7, {color: P.ink, size: 0.6, lift: 8}); }],
          [0.9, () => bad.forEach(i => W.drones[i].grey = true)],
          [1.7, () => { const m = nearest(W, s.p, [4]), b = nearest(W, s.p, [4, m]); W.job = {m, b}; W.thread(4, m, P.amber, 2.6); W.thread(4, b, P.t2, 2.6); W.setSpare(b); }],
          [2.6, () => W.fly(s.p, W.job.m, 0.8, {size: 1.3, done: () => { W.drones[W.job.m].work = 2; }})],
          [4.9, () => W.fly(W.posOf(W.job.m), s.p, 0.7, {done: () => W.lamp(s, false)})],
          [5.5, () => { W.setSpare(-1); bad.forEach(i => W.drones[i].grey = false); }],
        ]);
      }
      ev(u);
    };
  },
});

// ---------------- 4. failure ----------------
BEATS.push({
  id: 'failure', short: 'When drones fail',
  head: 'When a drone fails, another takes over its role within one 100 ms check.',
  body: 'If the radio holder goes down, the next-best drone picks up the radio. If a drone fails mid-job, its spare takes the job.',
  clever: 'It has one limit: a drone that is only running late keeps its job, so that job can still miss its deadline.',
  deeper: {label: 'How does the spare work? \u2192', ids: ['reliability', 'backup', 'live']},
  img: 'img/beat4.webp', dur: 18, key: 10.4,
  cam: path([[0, orbit([-62, 20, -38], FD), [-62, 20, -38]], [4.2, orbit([-62, 20, -38], FD), [-62, 20, -38]], [7, orbit([62, 20, 40], FD + 10), [62, 20, 40]], [18, orbit([62, 20, 40], FD - 10, AZ + 0.12), [62, 20, 40]]]),
  build({scene: S, fig}) {
    const W = world(S), P = H.pal, s = W.sensors[13];
    fig(LEGEND);
    W.setRadio(4);
    const tl = timeline([
      [2.0, () => { W.fail(4); W.tag('Radio holder fails', 4, 3); }],
      [3.1, () => { W.setRadio(8); W.tag('Picks up the radio', 8, 2.8); }],
      [6.0, () => { W.lamp(s, true); W.fly(s.p, 8, 0.6, {color: P.ink, size: 0.6, lift: 8}); }],
      [6.8, () => { W.job = {m: 3, b: 11}; W.thread(8, 3, P.amber, 1); W.thread(8, 11, P.t2, 1); W.setSpare(11); }],
      [7.6, () => W.fly(s.p, 3, 0.7, {size: 1.3, done: () => { W.drones[3].work = 30; }})],
      [9.2, () => { W.drones[3].work = 0; W.fail(3); W.tag('Main drone fails', 3, 3.2); }],
      [9.8, () => { W.setSpare(-1); W.tag('Spare takes the job', 11, 4); W.fly(s.p, 11, 0.8, {size: 1.3, done: () => { W.drones[11].work = 2.2; }}); }],
      [12.8, () => W.fly(W.posOf(11), s.p, 0.7, {done: () => W.lamp(s, false)})],
    ]);
    return (dt, t) => { tl(t); W.update(dt); };
  },
});

// ---------------- 5. results ----------------
const ROWS = [['This method', 56.5, 'me'], ['ReLIEF', 50.3], ['FODAS', 33.9], ['No radio holder', 27.7], ['Same method, drones wandering', 58.2, 'neg']];
BEATS.push({
  id: 'results', short: 'Results',
  head: 'It beat every rival on time and energy, but hovering near busy spots backfired.',
  body: 'Share of jobs finished on time. Energy per finished job was also up to 52% lower than the rivals.',
  clever: 'Drones were steered to hover over busy spots. Letting them wander did better, because hovering burns 4.8% more energy than cruising, so batteries ran low sooner.',
  deeper: {label: 'Why does hovering cost more? \u2192', ids: ['energy']},
  img: 'img/beat5.webp', dur: 18, key: 10,
  cam: path([[0, orbit(OV, OVD), OV], [18, orbit(OV, OVD - 40, AZ + 0.1), OV]]),
  build({scene: S, fig}) {
    const W = world(S, {n: 10}), P = H.pal;
    // left: five drones held still over one spot; right: five cruising a long loop
    W.drones.forEach((d, i) => { if (i < 5) d.fixed = V(52 + (i % 3) * 11, 24 + (i % 2) * 5, -40 + Math.floor(i / 3) * 12); });
    const loop = k => V(-25 + Math.cos(k) * 58, 24, 40 + Math.sin(k) * 38);
    const cr = W.drones.slice(5);
    S.add(H.line(Array.from({length: 97}, (_, k) => loop(k / 96 * Math.PI * 2)), P.brass, 0.7));
    W.tag('Hovering: +4.8% energy', 0, 1e9); W.tag('Cruising', 7, 1e9);
    fig(`<div class="bars" role="img" aria-label="Share of jobs finished before their deadline"><p class="cap">Jobs on time, with work arriving at about 93% of the swarm\u2019s capacity, so no method gets near 100%</p>${ROWS.map(([n, v, c]) => (c === 'neg' ? '<p class="sep">Our own variant without hovering did better:</p>' : '') + `<div class="row ${c || ''}"><span>${n}</span><i style="--w:${v}"></i><b>${v}%</b></div>`).join('')}</div>`);
    return (dt, t) => {
      cr.forEach((d, k) => { d.fixed = loop(t * 0.16 + k * 1.25); });
      W.update(dt);
    };
  },
});
}
