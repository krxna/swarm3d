// Final chapter: everything running together on the full 20-UAV swarm.
{
const {V, clamp, gauss, rnd} = H;
const BEN = [true, true, true, false, false, true];
CH.push({
  id: 'live', group: 'Putting it together', short: 'Try the swarm', title: 'See the whole swarm at work',
  simple: 'Here’s what all of this looks like together: 20 drones following 4 busy IoT areas. In this demo, the swarm checks once a second which drone should coordinate it. Every new task gets a primary and a backup. Try taking the Fog Head offline and see how the others respond.',
  analogy: null,
  why: 'This is where the two stages come together. You can see how choosing a stable coordinator affects the way the swarm handles incoming tasks and failures.',
  tech: 'At each check, Stage 1 applies a per-node Kalman filter to the noisy readings and also smooths the MEREC weights with Kalman filtering. The KL gate (θ = 0.05) is followed by fixed-bound SPOTIS ranking and a simple score margin that approximates the paper’s gain-versus-cost handover rule. For Stage 2, this browser demo uses a weighted approximation of the trained attention-PPO policy implemented in Python (neural.py). It demonstrates candidate screening, control messages to the Fog Head and cold-backup failover, rather than running the trained neural network itself.',
  eq: null,
  see: ['The orange-red drone with the beacon is the Fog Head. Tier 1 drones are dark, Tier 2 drones are blue and failed drones turn grey.', 'The brown rings mark IoT hotspots. They drift slowly and the swarm follows.', 'The small brown dots are control messages travelling to the Fog Head. Orange-red packets carry the actual task data to the selected drone.'],
  links: [],
  cam: [170, 150, 200], target: [0, 0, 0], dur: 24,
  build({scene: S, ui, out}) {
    const P = H.pal;
    S.add(H.ground(320)); S.fog = new THREE.Fog(P.bg, 380, 900);
    const N = 20, NH = 4, RING = 25;
    const hotspots = [[-70, -50], [65, -60], [-55, 65], [70, 55]].map(([x, z]) => ({x, z, vx: 0, vz: 0}));
    const hs = hotspots.map(() => {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.RingGeometry(RING - 1, RING, 64), H.basic(P.brown, {transparent: true, opacity: 0.6, side: THREE.DoubleSide}));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.2; g.add(ring);
      const pulse = ring.clone(); pulse.material = ring.material.clone(); g.add(pulse);
      for (let k = 0; k < 9; k++) g.add(H.at(H.box(1.6, 1.2, 1.6, P.brown), gauss() * 9, 0.6, gauss() * 9));
      S.add(g); return {g, pulse};
    });
    const qs = Array.from({length: N}, rnd).sort((a, b) => b - a);
    const nodes = qs.map((q, i) => {
      const d = H.drone(P.ink); S.add(d);
      const sh = new THREE.Mesh(new THREE.CircleGeometry(2.6, 20), H.basic('#000', {transparent: true, opacity: 0.12})); sh.rotation.x = -Math.PI / 2; S.add(sh);
      return {id: i, h: i % NH, slot: Math.floor(i / NH), q, tier: i < 10 ? 1 : 2, soc: 0.35 + 0.65 * rnd(), memTot: 4 + 12 * q, lam: (1 - q) * 4e-3 + 1e-3, wh: 300 + 200 * q,
        queue: [], failed: false, xh: null, Pk: Array(6).fill(1), pos: V(0, 0, 0), d, sh};
    });
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 3, 1, 16, 1, true), H.basic(P.mag, {transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false}));
    const halo = new THREE.Mesh(new THREE.TorusGeometry(6, 0.45, 8, 40), H.basic(P.mag)); halo.rotation.x = Math.PI / 2;
    const headLbl = H.label('', {size: 3, color: '#fff', bg: P.mag}); S.add(beacon, halo, headLbl);

    const criteria = n => {
      const alive = nodes.filter(m => !m.failed && m !== n);
      const avgD = alive.reduce((s, m) => s + n.pos.distanceTo(m.pos), 0) / Math.max(1, alive.length);
      const memOcc = n.queue.reduce((s, t) => s + t.mem, 0), wl = n.queue.reduce((s, t) => s + t.left, 0);
      return [n.soc, clamp((n.memTot - memOcc) / 16, 0, 1), clamp((Math.exp(-n.lam * 10) - 0.95) / 0.05, 0, 1), clamp(avgD / 200 * (2 - n.q), 0, 1), clamp(wl / 40, 0, 1), clamp(n.soc * n.wh / 900 * 60 / 40, 0, 1)];
    };
    const merec = X => {
      const m = 6, eps = 1e-3;
      const nrm = X.map(r => r.map((v, j) => { const col = X.map(rr => rr[j]); return BEN[j] ? (Math.min(...col) + eps) / (v + eps) : (v + eps) / (Math.max(...col) + eps); }));
      const Sf = r => Math.log(1 + r.reduce((s, v) => s + Math.abs(Math.log(v)), 0) / m);
      const E = BEN.map((_, j) => nrm.reduce((s, r) => s + Math.abs(Sf(r.filter((_, k) => k !== j)) - Sf(r)), 0)), t = E.reduce((a, b) => a + b) || 1;
      return E.map(e => e / t);
    };
    const S1 = {period: 0, w: Array(6).fill(1 / 6), wP: Array(6).fill(1), prev: null, kl: 0, open: true, shut: 0, head: null, reason: ''};
    const stage1 = () => {
      S1.period++;
      const alive = nodes.filter(n => !n.failed);
      for (const n of alive) {
        const z = criteria(n).map(v => clamp(v + gauss() * 0.04, 0, 1)); if (!n.xh) n.xh = z.slice();
        for (let j = 0; j < 6; j++) { n.Pk[j] += 5e-4; const K = n.Pk[j] / (n.Pk[j] + 1e-2); n.xh[j] += K * (z[j] - n.xh[j]); n.Pk[j] *= 1 - K; }
      }
      const wr = merec(alive.map(n => n.xh));
      S1.w = S1.w.map((v, j) => { S1.wP[j] += 1e-4; const K = S1.wP[j] / (S1.wP[j] + 1e-2); S1.wP[j] *= 1 - K; return v + K * (wr[j] - v); });
      const s = S1.w.reduce((a, b) => a + b); S1.w = S1.w.map(v => v / s);
      const head = S1.head == null ? null : nodes[S1.head], unsafe = !head || head.failed || head.soc < 0.3;
      S1.kl = S1.prev ? S1.w.reduce((a, v, i) => a + v * Math.log((v + 1e-9) / (S1.prev[i] + 1e-9)), 0) : Infinity;
      S1.open = !S1.prev || S1.kl > 0.05 || unsafe;
      S1.reason = !S1.prev ? 'first check' : unsafe ? 'holder unsafe' : S1.open ? 'weights changed enough' : '';
      S1.prev = S1.w.slice();
      if (!S1.open) { S1.shut++; return; }
      const sc = alive.map(n => ({id: n.id, s: n.xh.reduce((a, v, j) => a + S1.w[j] * Math.abs(v - (BEN[j] ? 1 : 0)), 0)})).sort((a, b) => a.s - b.s);
      const inc = sc.find(o => o.id === S1.head);
      if (unsafe || !inc || sc[0].s < inc.s - 0.02) S1.head = sc[0].id;
    };

    const S2 = {done: 0, fail: 0, rej: 0};
    const flights = [];
    const sendTask = () => {
      const h = hotspots[Math.floor(rnd() * NH)], dev = V(h.x + gauss() * 10, 0.5, h.z + gauss() * 10);
      const task = {cycles: 2 + rnd() * 6, mem: 0.5 + rnd() * 1.5, deadline: 30 + rnd() * 60}; task.left = task.cycles;
      const est = n => dev.distanceTo(n.pos) * 0.08 + n.queue.reduce((s, t) => s + t.left, 0) / (0.5 + n.q) + task.cycles / (0.5 + n.q) * 4;
      const pass = nodes.filter(n => !n.failed && n.soc >= 0.3 && est(n) <= task.deadline);
      if (!pass.length) { S2.rej++; return; }
      const score = n => 0.5 * est(n) / task.deadline + 0.3 * (1 - n.soc) + 0.2 * (1 - (n.xh ? n.xh[2] : 1));
      pass.sort((a, b) => score(a) - score(b));
      const backup = pass.slice(1).find(n => n.soc >= 0.15) || null;
      const head = S1.head != null && !nodes[S1.head].failed ? nodes[S1.head] : null;
      if (head) flights.push({from: dev.clone(), to: head, t: 0, dur: 0.6, ctrl: true});
      flights.push({from: dev, to: pass[0], backup, task, t: head ? -0.6 : 0, dur: 1.4});
    };
    ui([{type: 'button', label: 'Send one job', primary: true, on: sendTask},
        {type: 'button', label: 'Send 10 jobs', on: () => { for (let i = 0; i < 10; i++) setTimeout(sendTask, i * 150); }},
        {type: 'button', label: 'Fail the lead drone', on: () => { if (S1.head == null) return; nodes[S1.head].failed = true; nodes[S1.head].xh = null; stage1(); }},
        {type: 'button', label: 'Repair all drones', on: () => nodes.forEach(n => { n.failed = false; n.d.rotation.z = 0; n.soc = Math.max(n.soc, 0.6); })}]);
    const pktG = new THREE.SphereGeometry(1.1, 12, 8), ctlG = new THREE.SphereGeometry(0.6, 8, 6), pktM = H.basic(P.mag), ctlM = H.basic(P.brown);
    let simT = 0, nextP = 0, nextAuto = 2;
    stage1();
    return dt => {
      simT += dt;
      for (const h of hotspots) { h.vx = clamp(h.vx + gauss() * 0.4 * dt, -2, 2); h.vz = clamp(h.vz + gauss() * 0.4 * dt, -2, 2); h.x = clamp(h.x + h.vx * dt, -110, 110); h.z = clamp(h.z + h.vz * dt, -110, 110); }
      for (const n of nodes) {
        if (n.failed) {
          for (const t of n.queue) if (t.backup && !t.backup.failed) { flights.push({from: t.dev, to: t.backup, task: t, t: 0, dur: 1.4, re: true}); S2.fail++; }
          n.queue = []; continue;
        }
        n.soc = Math.max(0, n.soc - dt * 0.0015 * (1 + n.queue.length * 0.3));
        if (n.queue.length) { const t = n.queue[0]; t.left -= dt * (0.5 + n.q) * 2; if (t.left <= 0) { n.queue.shift(); S2.done++; } }
      }
      if (simT >= nextP) { stage1(); nextP = simT + 1; }
      if (simT >= nextAuto) { sendTask(); nextAuto = simT + 1.5 + rnd() * 2; }
      for (const n of nodes) {
        const h = hotspots[n.h], ang = n.slot / 5 * Math.PI * 2 + simT * 0.05 + n.h;
        n.pos.set(h.x + Math.cos(ang) * RING, n.failed ? Math.max(1, n.pos.y - dt * 14) : 16 + n.slot * 3.5, h.z + Math.sin(ang) * RING);
        n.d.position.copy(n.pos); if (n.failed) n.d.rotation.z = 0.5; else n.d.spin(dt);
        n.d.bodyMat.color.set(n.failed ? P.dim : n.id === S1.head ? P.mag : n.tier === 1 ? P.ink : P.t2);
        n.sh.position.set(n.pos.x, 0.3, n.pos.z);
      }
      const hd = S1.head != null && !nodes[S1.head].failed ? nodes[S1.head] : null;
      beacon.visible = halo.visible = headLbl.visible = !!hd;
      if (hd) { halo.position.copy(hd.pos); beacon.position.set(hd.pos.x, hd.pos.y / 2, hd.pos.z); beacon.scale.y = hd.pos.y; headLbl.set('Radio holder · U' + (hd.id + 1)); headLbl.position.copy(hd.pos).add(V(0, 8, 0)); }
      hotspots.forEach((h, i) => { hs[i].g.position.set(h.x, 0, h.z); const p = (simT * 0.4 + i * 0.25) % 1; hs[i].pulse.scale.setScalar(1 + p * 0.6); hs[i].pulse.material.opacity = 0.5 * (1 - p); });
      for (let i = flights.length - 1; i >= 0; i--) {
        const f = flights[i]; f.t += dt;
        if (!f.mesh) { f.mesh = new THREE.Mesh(f.ctrl ? ctlG : pktG, f.ctrl ? ctlM : pktM); S.add(f.mesh); }
        const k = clamp(f.t / f.dur, 0, 1); f.mesh.visible = f.t > 0;
        f.mesh.position.copy(H.arc(f.from, f.to.pos, k, 18));
        if (k >= 1) {
          S.remove(f.mesh); flights.splice(i, 1);
          if (f.task) {
            if (f.to.failed) { const b = f.backup && !f.backup.failed && !f.re ? f.backup : null; if (b) { flights.push({from: f.from, to: b, task: f.task, t: 0, dur: 1.4, re: true}); S2.fail++; } else S2.rej++; }
            else { f.task.dev = f.from; f.task.backup = f.re ? null : f.backup; f.to.queue.push(f.task); }
          }
        }
      }
      const shutPct = S1.period > 1 ? S1.shut / (S1.period - 1) * 100 : 0;
      out(`On the radio <b>${hd ? 'U' + (hd.id + 1) : '\u2014'}</b> \u00b7 KL gate ${S1.open ? '<b>open</b> (' + S1.reason + ')' : 'closed'} \u00b7 closed for ${shutPct.toFixed(0)}% of ${S1.period} checks<br>Jobs finished <b>${S2.done}</b> \u00b7 jobs sent to backup <b>${S2.fail}</b> \u00b7 jobs turned away ${S2.rej}`);
    };
  },
});
}
