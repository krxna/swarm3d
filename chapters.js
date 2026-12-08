// One 3D scene per concept. Each build(ctx) adds to ctx.scene and returns update(dt, t).
{
const {V, clamp, lerp} = H;
const CC = ['#2f5d3a', '#3f6d96', '#7d6a8f', '#e09a1e', '#d9532c', '#8a5a33']; // site palette: go, spare, plum, task, head, brown
const CN = ['Battery left', 'Memory free', 'Chance of staying online', 'Control lag', 'Work in line', 'Flight time left'];
const CK = ['E', 'ME', 'R', 'D', 'WL', 'T'];
const BEN = [true, true, true, false, false, true];
const tube = (pts, r, c, o) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, pts.length * 2), r, 6), c instanceof THREE.Material ? c : H.mat(c, o));
const setTube = (m, pts, r) => { m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, pts.length * 2), r, 6); };
const ribbon = (lo, hi) => {
  const pos = [], idx = [];
  lo.forEach((p, i) => { pos.push(p.x, p.y, p.z, hi[i].x, hi[i].y, hi[i].z); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
};
const flights = S => {
  const L = [];
  return {
    add(from, to, dur, mesh, lift = 10, done) { S.add(mesh); L.push({from, to, dur, mesh, lift, done, t: 0}); },
    update(dt) {
      for (let i = L.length - 1; i >= 0; i--) {
        const f = L[i]; f.t += dt; const k = Math.min(1, f.t / f.dur);
        f.mesh.position.copy(H.arc(f.from.isVector3 ? f.from : f.from.position, f.to.isVector3 ? f.to : f.to.position, k, f.lift));
        if (k >= 1) { S.remove(f.mesh); L.splice(i, 1); f.done && f.done(); }
      }
    },
  };
};
const fall = (d, dt, floor = 1.2) => { d.position.y = Math.max(floor, d.position.y - dt * 14); d.rotation.z = Math.min(0.5, d.rotation.z + dt); };
const axisLabel = (S, text, x, y, z, o) => S.add(H.at(H.label(text, o), x, y, z));

// ======================= THE SYSTEM =======================
CH.push({
  id: 'fog', group: 'How the swarm works', short: 'Computing nearby', title: 'Why do the computing nearby? (Fog computing)',
  simple: 'A sensor or camera can collect data, but it might not have enough computing power to process it on its own. Normally, it could send the data to a cloud server. Here, it has another option: send it to one of the drones flying nearby.',
  analogy: 'If there’s a computer right above you that can do the job, why send the data all the way to a distant server?',
  why: 'The data has a shorter trip to make, which can help the answer come back sooner. And because these computers can fly, they can move closer to the areas where demand is highest.',
  tech: 'Fog computing brings an intermediate layer of computing between IoT devices and the cloud. In this setup, 20 UAVs act as mobile fog nodes across four IoT hotspots, shortening the upload path and reducing round-trip delay.',
  see: ['Watch the device in the middle send the same job along two paths.', 'The <b>orange-red</b> packet takes the short trip to a drone and back.', 'The <b>brown</b> packet goes up to the cloud and takes much longer to get back.'],
  links: [['What fog computing means (Wikipedia)', 'https://en.wikipedia.org/wiki/Fog_computing', 'Start here'], ['How fog computing fits into IoT (Bonomi et al., 2012)', 'https://doi.org/10.1145/2342509.2342513', 'Research paper']],
  cam: [75, 40, 85], target: [0, 20, -30], dur: 14,
  build({scene: S, out}) {
    const P = H.pal; S.add(H.ground(260));
    const devs = Array.from({length: 14}, (_, i) => { const a = i / 14 * Math.PI * 2, r = 6 + (i % 3) * 4; return S.add(H.at(H.box(1.6, 1.4, 1.6, P.brown), Math.cos(a) * r, 0.7, Math.sin(a) * r)), V(Math.cos(a) * r, 1, Math.sin(a) * r); });
    const cloud = new THREE.Group();
    [[0, 0, 0, 9], [8, -1, 2, 7], [-8, -1, 1, 7], [3, 4, -1, 7], [-4, 3, 2, 6]].forEach(([x, y, z, r]) => cloud.add(H.at(H.sph(r, H.isDark() ? '#2c4652' : '#ffffff'), x, y, z)));
    cloud.position.set(0, 48, -90); S.add(cloud);
    axisLabel(S, 'Faraway cloud data centre', 0, 63, -90, {size: 3});
    const drones = [0, 1, 2].map(i => { const d = H.drone(P.ink); const a = i / 3 * Math.PI * 2; d.position.set(Math.cos(a) * 22, 18, Math.sin(a) * 22); return S.add(d), d; });
    axisLabel(S, 'Nearby fog drone', drones[0].position.x, 24, drones[0].position.z, {size: 2.2});
    const F = flights(S);
    let next = 0, tFog = null, tCloud = null, start = 0;
    return (dt, t) => {
      drones.forEach(d => d.spin(dt));
      F.update(dt);
      if (t > next) {
        next = t + 9; start = t; tFog = tCloud = null;
        const src = devs[Math.floor(H.rnd() * devs.length)];
        const near = drones.reduce((a, b) => a.position.distanceTo(src) < b.position.distanceTo(src) ? a : b);
        F.add(src.clone(), near, 0.5, H.sph(1.1, P.mag), 6, () => F.add(near.position.clone(), src, 0.5, H.sph(1.1, P.mag), 6, () => tFog = t - start));
        F.add(src.clone(), cloud, 3, H.sph(1.3, P.brown), 30, () => F.add(cloud.position.clone(), src, 3, H.sph(1.3, P.brown), 30, () => tCloud = t - start));
      }
      const el = x => x == null ? `${(t - start).toFixed(1)} s\u2026` : `${x.toFixed(1)} s \u2713`;
      out(`<b>Round-trip time</b><br>Nearby drone ${el(tFog)} &nbsp;\u00b7&nbsp; Cloud ${el(tCloud)}<br><small>Both trips are slowed down for the animation. Compare the time each one takes.</small>`);
    };
  },
});

CH.push({
  id: 'tiers', group: 'How the swarm works', short: 'Tier 1 and Tier 2', title: 'How do drones get sorted into tiers?',
  simple: 'Not all the drones carry the same hardware. We rank them by their computing capability and divide the swarm into two groups. The more powerful half forms Tier 1, and the other half forms Tier 2.',
  analogy: 'Two drones can look identical in the air and still take very different amounts of time to run the same computation.',
  why: 'The tier tells us something about how quickly a drone can process a task. It’s a useful piece of information when we’re deciding where to send work.',
  tech: 'Each UAV has its own processor clock speed (1.5–3.0 GHz), throughput (12–24k MIPS), RAM (2–8 GB) and storage (4–8 GB). After ranking the drones, we divide them into two tiers. Stage 2 uses the resulting hardware-tier feature H_j when making task assignments.',
  eq: 'H_j = η_j / 2      (η_j = hardware tier, 2 tiers by rank)',
  see: ['Each drone gets a column. The taller it is, the faster the drone computes.', 'Watch the row shuffle and then line up from tallest to shortest.', 'The first 10 go dark for Tier 1. The rest turn blue for Tier 2.'],
  links: [['How to count instructions per second (Wikipedia)', 'https://en.wikipedia.org/wiki/Instructions_per_second', 'Start here']],
  cam: [0, 40, 85], target: [0, 10, 0], dur: 12,
  build({scene: S, ui, out}) {
    const P = H.pal; S.add(H.ground(200));
    const q = Array.from({length: 20}, () => 0.25 + 0.75 * H.rnd());
    const sortedIdx = q.map((v, i) => i).sort((a, b) => q[b] - q[a]);
    const tierOf = i => sortedIdx.indexOf(i) < 10 ? 1 : 2;
    const items = q.map((v, i) => {
      const col = H.box(2.4, 1, 2.4, P.dim); col.scale.y = v * 20; S.add(col);
      const d = H.drone(P.dim, 0.45); S.add(d);
      return {col, d, slot: i, x: 0};
    });
    let order = items.map((_, i) => i), phase = 0, timer = 0, sorted = false;
    const shuffle = () => { order = order.map(v => [H.rnd(), v]).sort((a, b) => a[0] - b[0]).map(p => p[1]); sorted = false; timer = 0; };
    ui([{type: 'button', label: 'Reshuffle drones', primary: true, on: shuffle}]);
    shuffle();
    axisLabel(S, 'Top 10 · Tier 1', -21, 26, 0, {color: P.ink}); axisLabel(S, 'Rest · Tier 2', 21, 26, 0, {color: P.t2});
    return (dt, t) => {
      timer += dt;
      if (!sorted && timer > 2) { order = sortedIdx.slice(); sorted = true; }
      if (sorted && timer > 9) shuffle();
      order.forEach((idx, pos) => {
        const it = items[idx], tx = (pos - 9.5) * 4.2;
        it.x = lerp(it.x, tx, Math.min(1, dt * 3));
        const h = q[idx] * 20; it.col.position.set(it.x, h / 2, 0);
        const c = sorted && timer > 3 ? (tierOf(idx) === 1 ? P.ink : P.t2) : P.dim;
        it.col.material.color.set(c); it.d.bodyMat.color.set(c);
        it.d.position.set(it.x, h + 2, 0); it.d.spin(dt);
      });
      out(sorted && timer > 3 ? 'Ranked by computing speed. <b>Top 10 are Tier 1</b>, bottom 10 are Tier 2.' : 'The drones are shuffled…');
    };
  },
});

CH.push({
  id: 'channel', group: 'How the swarm works', short: 'Signal & upload time', title: 'Why jobs upload faster over a stronger signal',
  simple: 'Before a drone can compute anything, the device has to send it the data. In our radio model, the farther the drone is from the device, the weaker the received signal becomes. That reduces the data rate and makes the upload take longer.',
  analogy: 'Imagine trying to hold a conversation with someone who keeps walking farther away. Communicating gets harder as the distance grows.',
  why: 'The time spent uploading is time we no longer have for computing. So even a powerful drone may be a poor choice if it’s too far away.',
  tech: 'We model the air-to-ground link as line of sight, with a path-loss exponent of 2.3 and a carrier frequency of 2 GHz. Shannon capacity gives us the data rate for a 30 MHz band with thermal noise kTB at 290 K. Once we know that rate, upload time is simply the payload size in bits divided by the rate.',
  eq: 'g = \u03c5\u2081 \u00b7 d^(\u22122.3)     TR = B \u00b7 log\u2082(1 + g\u00b7P_tx / N\u2080)     T_up = size / TR',
  see: ['Try the slider to move the drone farther from the device.', 'The rings spread out and fade as the signal gets weaker.', 'The tall column shows the data rate. When it goes up, the little cubes carrying data move faster.'],
  links: [['How Shannon–Hartley gives the channel rate (Wikipedia)', 'https://en.wikipedia.org/wiki/Shannon%E2%80%93Hartley_theorem', 'Start here'], ['How signals fade in free space (Wikipedia)', 'https://en.wikipedia.org/wiki/Free-space_path_loss', 'Start here']],
  cam: [10, 35, 95], target: [20, 12, 0], dur: 15,
  build({scene: S, ui, out, v}) {
    const P = H.pal; S.add(H.ground(220));
    ui([{type: 'range', id: 'd', label: 'Distance along the ground', min: 0, max: 600, step: 10, value: 200, fmt: x => x + ' m'}]);
    const dev = S.add(H.at(H.box(2.4, 2, 2.4, P.brown), 0, 1, 0)) && V(0, 2, 0);
    const drone = H.drone(P.ink); S.add(drone);
    const rateCol = H.box(3, 1, 3, P.mag); S.add(rateCol);
    const rateLbl = H.label('', {size: 2}); S.add(rateLbl);
    const ups1 = (0.15 / (4 * Math.PI)) ** 2, N0 = 1.380649e-23 * 290 * 30e6, Ptx = 10 ** (0.4);
    const rate = dm => 30e6 * Math.log2(1 + ups1 * dm ** -2.3 * Ptx / N0);
    const rings = Array.from({length: 6}, (_, i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 32), H.basic(P.t2, {transparent: true})); S.add(r); return {r, k: i / 6}; });
    const bits = Array.from({length: 10}, (_, i) => ({m: S.add(H.box(0.8, 0.8, 0.8, P.mag)) && S.children[S.children.length - 1], k: i / 10}));
    return dt => {
      const dx = v.d / 10, top = V(dx, 12, 0);   // 120 m altitude, 1 unit = 10 m
      drone.position.copy(top); drone.spin(dt);
      const slant = Math.hypot(v.d, 120), tr = rate(slant), snr = ups1 * slant ** -2.3 * Ptx / N0;
      const h = tr / 5e8 * 30; rateCol.scale.y = h; rateCol.position.set(-10, h / 2, 0);
      rateLbl.set(`${(tr / 1e6).toFixed(0)} Mbit/s`); rateLbl.position.set(-10, h + 2.5, 0);
      const dir = top.clone().sub(dev), len = dir.length(); dir.normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir);
      rings.forEach(o => { o.k = (o.k + dt * 0.35) % 1; o.r.position.copy(dev).addScaledVector(dir, o.k * len); o.r.quaternion.copy(q); o.r.scale.setScalar(1 + o.k * 4); o.r.material.opacity = (1 - o.k) * clamp(1.4 - slant / 600, 0.15, 1); });
      bits.forEach(b => { b.k = (b.k + dt * tr / 1.2e9) % 1; b.m.position.copy(dev).addScaledVector(dir, b.k * len); });
      out(`Straight-line distance <b>${slant.toFixed(0)} m</b>\u00b7 signal-to-noise ratio ${(10 * Math.log10(snr)).toFixed(1)} dB \u00b7 data rate <b>${(tr / 1e6).toFixed(0)} Mbit/s</b><br>Time to upload a 500 KB job <b>${(500 * 1024 * 8 / tr * 1000).toFixed(1)} ms</b>`);
    };
  },
});

CH.push({
  id: 'energy', group: 'How the swarm works', short: 'Power in the air', title: 'What does flight cost, and how long can you stay up?',
  simple: 'A drone spends energy just staying in the air. Interestingly, under the flight model we use, flying slowly can actually use less power than hovering. Fly much faster, though, and the power needed starts climbing again.',
  analogy: 'Staying in one spot isn’t necessarily the cheapest way for a rotorcraft to stay airborne. The power curve below shows why that matters.',
  why: 'A drone might have enough charge for a task but not enough to keep coordinating the swarm for long. We account for that using energy coverage time: how much longer it can serve at its current rate of energy use. It’s one of the six criteria for choosing a Fog Head.',
  tech: 'We use the rotary-wing power model from Zeng et al. (2019), which accounts for blade-profile, induced and parasitic power. With the parameters in our paper, a drone consumes P₀ + Pᵢ = 870.5 W while hovering and about 779 W at 12 m/s. Computing consumes just 10 W, so flight accounts for most of the energy budget.',
  eq: 'P(V) = P\u2080(1 + 3V\u00b2/U\u00b2) + P\u1d62(\u221a(1 + V\u2074/4v\u2080\u2074) \u2212 V\u00b2/2v\u2080\u00b2)^\u00bd + \u00bd\u00b7d\u2080\u03c1A\u00b7V\u00b3     ECT = E / P',
  see: ['Speed runs across the chart and power runs up it.', 'The drone circles at the speed you set. The dot shows how much power that takes.', 'Turn up the power and the battery drains faster. You\'re seeing that happen at 60× speed.'],
  links: [['Using less energy in rotary-wing flight (Zeng et al., 2019)', 'https://doi.org/10.1109/TWC.2019.2902559', 'Research paper']],
  cam: [30, 35, 90], target: [25, 12, -5], dur: 15,
  build({scene: S, ui, out, v}) {
    const P = H.pal; S.add(H.ground(220));
    ui([{type: 'range', id: 'V', label: 'How fast to fly', min: 0, max: 30, step: 0.5, value: 0, fmt: x => x + ' m/s'}]);
    const pw = V => 79.85 * (1 + 3 * V * V / 4e4) + 790.67 * Math.sqrt(Math.sqrt(1 + (V * V / (2 * 51.84)) ** 2) - V * V / (2 * 51.84)) + 0.5 * 0.3 * 1.225 * 0.7854 * V ** 3;
    const X = V => V * 2, Y = p => 2 + p / 120, Z = -20;
    const pts = []; for (let s = 0; s <= 30; s += 0.5) pts.push(V(X(s), Y(pw(s)), Z));
    S.add(tube(pts, 0.35, P.mag));
    S.add(H.line([V(0, 2, Z), V(62, 2, Z)], P.ink)); S.add(H.line([V(0, 2, Z), V(0, 38, Z)], P.ink));
    axisLabel(S, 'how fast →', 60, 0.5, Z); axisLabel(S, 'power used ↑', 0, 40, Z);
    let best = 0; for (let s = 0; s <= 30; s += 0.1) if (pw(s) < pw(best)) best = s;
    axisLabel(S, `lowest power ≈ ${best.toFixed(0)} m/s`, X(best), Y(pw(best)) - 3, Z, {size: 1.6});
    axisLabel(S, 'hovering', X(0) + 3, Y(pw(0)) + 2.5, Z, {size: 1.6});
    const dot = S.add(H.sph(1, P.gold)) && S.children[S.children.length - 1];
    const d = H.drone(P.ink); S.add(d);
    const bat = H.battery(10, 2); bat.position.set(-12, 0, 10); S.add(bat);
    axisLabel(S, 'battery left', -12, 13, 10, {size: 1.6});
    let soc = 1, ang = 0;
    return dt => {
      const p = pw(v.V);
      dot.position.set(X(v.V), Y(p), Z);
      ang += dt * (0.15 + v.V * 0.06); d.position.set(30 + Math.cos(ang) * 16, 14, 28 + Math.sin(ang) * 8); d.rotation.y = -ang; d.rotation.z = -v.V * 0.008; d.spin(dt);
      soc -= dt * 60 * p / 234000; if (soc <= 0) soc = 1; bat.set(soc);
      out(`At ${v.V} m/s it takes <b>${p.toFixed(0)} W</b>. Hovering takes ${pw(0).toFixed(0)} W.<br>Air time on a full 234 kJ battery <b>${(234000 / p / 60).toFixed(1)} min</b>`);
    };
  },
});

CH.push({
  id: 'reliability', group: 'How the swarm works', short: 'Odds of finishing', title: 'What if a drone breaks down mid-job?',
  simple: 'What are the chances that a drone can finish its task without its computer or radio link failing? That’s what we call reliability. The more time a task spends uploading and computing, the longer it’s exposed to potential failures.',
  analogy: 'A spare key is useful because losing the first one doesn’t necessarily leave you locked out.',
  why: 'Reliability is one of the criteria for selecting the Fog Head. We also give every task a separate backup drone in Stage 2, so a single failure doesn’t have to mean losing the task.',
  tech: 'We model compute failures at rate λ_j and link failures at rate μ_j, with rates that vary from one UAV to another. Reliability decreases exponentially with the time spent computing (l_k / F_j) and uploading (B_k / TR).',
  eq: 'R_k,j = exp(−λ_j · l_k / F_j − μ_j · B_k / TR_i,j)',
  see: ['There are 12 pairs. In each, the main drone is on the left and its backup is on the right.', 'Drones drop out at random. A pair\'s link only goes red when both drones are down.', 'Dark shows the odds for one drone. Orange-red shows the odds with a backup.'],
  links: [['How the exponential distribution works (Wikipedia)', 'https://en.wikipedia.org/wiki/Exponential_distribution', 'Start here'], ['How engineers build in redundancy (Wikipedia)', 'https://en.wikipedia.org/wiki/Redundancy_(engineering)', 'Start here']],
  cam: [25, 55, 95], target: [12, 8, 0], dur: 16,
  build({scene: S, ui, out, v}) {
    const P = H.pal; S.add(H.ground(240));
    ui([{type: 'range', id: 'lam', label: 'How often drones fail', min: 0.02, max: 0.3, step: 0.01, value: 0.12, fmt: x => x.toFixed(2) + ' / s', on: () => reset()},
        {type: 'button', label: 'Start over', primary: true, on: () => reset()}]);
    const pairs = Array.from({length: 12}, (_, i) => {
      const cx = (i % 4) * 13 - 28, cz = Math.floor(i / 4) * 13 - 13;
      const a = H.drone(P.ink, 0.6), b = H.drone(P.t2, 0.6); S.add(a, b);
      const rod = H.rod(0.2, P.good); S.add(rod);
      return {cx, cz, a, b, rod};
    });
    const T = 12, cx0 = 30, w = 30, hh = 22;
    const chartPt = (tt, r) => V(cx0 + tt / T * w, 2 + r * hh, -10);
    S.add(H.line([chartPt(0, 0), chartPt(T, 0)], P.ink)); S.add(H.line([chartPt(0, 0), chartPt(0, 1)], P.ink));
    const single = tube([...Array(25)].map((_, k) => chartPt(k / 24 * T, 1)), 0.25, P.ink), pair = tube([...Array(25)].map((_, k) => chartPt(k / 24 * T, 1)), 0.25, P.mag);
    S.add(single, pair); axisLabel(S, 'odds of still working ↑', cx0 + 4, 2 + hh + 3, -10, {size: 1.5}); axisLabel(S, 'time passing →', cx0 + w, 0.5, -10, {size: 1.5});
    const cursor = H.rod(0.12, P.gold); S.add(cursor);
    let t0 = 0, fa = [], fb = [];
    function reset() {
      t0 = 0; fa = pairs.map(() => -Math.log(H.rnd()) / v.lam); fb = pairs.map(() => -Math.log(H.rnd()) / v.lam);
      pairs.forEach(p => [p.a, p.b].forEach(d => { d.rotation.z = 0; }));
      setTube(single, [...Array(25)].map((_, k) => chartPt(k / 24 * T, Math.exp(-v.lam * k / 24 * T))), 0.25);
      setTube(pair, [...Array(25)].map((_, k) => chartPt(k / 24 * T, 1 - (1 - Math.exp(-v.lam * k / 24 * T)) ** 2)), 0.25);
    }
    reset();
    return dt => {
      t0 += dt; if (t0 > T + 2) reset();
      let aliveS = 0, aliveP = 0;
      pairs.forEach((p, i) => {
        const da = t0 > fa[i], db = t0 > fb[i];
        [[p.a, da, -3], [p.b, db, 3]].forEach(([d, dead, off]) => {
          if (dead) { fall(d, dt, 0.8); d.bodyMat.color.set(P.dim); } else { d.position.set(p.cx + off, 12 + Math.sin(t0 * 2 + i) * 0.3, p.cz); d.bodyMat.color.set(off < 0 ? P.ink : P.t2); d.spin(dt); }
          if (!dead) d.position.x = p.cx + off;
        });
        if (!da) aliveS++; if (!da || !db) aliveP++;
        p.rod.material.color.set(da && db ? P.bad : P.good); H.setRod(p.rod, p.a.position, p.b.position);
      });
      const tt = Math.min(t0, T); H.setRod(cursor, chartPt(tt, 0), chartPt(tt, 1.05));
      out(`At ${tt.toFixed(1)} s, <b>${aliveS}/12</b> main drones are still going, and <b>${aliveP}/12</b> jobs are still covered with backups.<br>Predicted odds · one drone ${(Math.exp(-v.lam * tt) * 100).toFixed(0)}% \u00b7 pair ${((1 - (1 - Math.exp(-v.lam * tt)) ** 2) * 100).toFixed(0)}%`);
    };
  },
});

CH.push({
  id: 'workload', group: 'How the swarm works', short: 'Jobs & free memory', title: 'How much work is waiting, and how much room is left?',
  simple: 'A drone has two practical limits: how much work it already has waiting, and how much memory it has available. Workload measures the former; memory efficiency describes the latter. Both change as tasks arrive and finish.',
  analogy: 'Think of two checkout counters getting the same number of customers. If one cashier works faster, the queue at that counter is likely to stay shorter.',
  why: 'Sending more work to a drone with a long queue and little memory left can make delays worse. We wouldn’t want that drone coordinating the rest of the swarm either.',
  tech: 'Workload W_j is the sum of the CPU cycles queued on drone j. A higher workload counts against it. Memory efficiency ME_j combines available primary memory and storage, using weights α and β. We normalise the result and clip it to the range [0, 1].',
  eq: 'W_j = Σ queued cycles     ME_j = clip([α(MP_tot − MP_occ) + β(MS_tot − MS_occ)] / ME_norm, 0, 1)',
  see: ['Both drones get the very same jobs.', 'The stacks are their queues. Each block is a job.', 'The flat bar shows memory, dark for used and light for free. Watch the weaker drone on the right fall behind.'],
  links: [['How queues behave (Wikipedia)', 'https://en.wikipedia.org/wiki/Queueing_theory', 'Start here']],
  cam: [0, 40, 80], target: [0, 12, 0], dur: 14,
  build({scene: S, ui, out, v}) {
    const P = H.pal; S.add(H.ground(200));
    ui([{type: 'range', id: 'rate', label: 'Jobs coming in', min: 0.2, max: 2.5, step: 0.1, value: 1.1, fmt: x => x.toFixed(1) + ' / s'}]);
    const mk = (x, speed, mem, name, col) => {
      const d = H.drone(col); d.position.set(x, 30, 0); S.add(d);
      axisLabel(S, name, x, 35, 0, {size: 1.8});
      const shelf = H.box(mem * 2, 1.2, 3, P.grid); shelf.position.set(x, 0.6, 8); S.add(shelf);
      const used = H.box(1, 1.3, 3.1, col); S.add(used);
      return {x, d, speed, mem, q: [], used};
    };
    const A = mk(-15, 1.6, 8, 'Tier 1 · fast · 8 GB', P.ink), B = mk(15, 0.7, 4, 'Tier 2 · slow · 4 GB', P.t2);
    let next = 0, tt = 0;
    return dt => {
      tt += dt;
      if (tt > next) { next = tt + 1 / v.rate * (0.5 + H.rnd()); const c = 1 + H.rnd() * 2, m = 0.3 + H.rnd() * 0.6; for (const n of [A, B]) { const b = H.box(4, c, 4, P.brown); S.add(b); n.q.push({b, c, left: c, m, y: 40}); } }
      for (const n of [A, B]) {
        n.d.spin(dt);
        if (n.q.length) { const j = n.q[0]; j.left -= dt * n.speed; if (j.left <= 0) { S.remove(j.b); n.q.shift(); } }
        let y = 0, mem = 0;
        n.q.forEach((j, i) => { const h = Math.max(0.1, i ? j.c : j.left); j.y = Math.max(y + h / 2, j.y - dt * 40); j.b.scale.y = h / j.c; j.b.position.set(n.x, j.y, 0); y += h + 0.15; mem += j.m; });
        n.mem_used = Math.min(mem, n.mem); n.wl = n.q.reduce((s, j) => s + j.left, 0);
        const w = Math.max(0.05, n.mem_used * 2); n.used.scale.x = w; n.used.position.set(n.x - n.mem + w / 2, 0.65, 8);
      }
      const me = n => clamp((n.mem - n.mem_used) / 8, 0, 1);
      out(`<b>Faster drone</b> · ${A.q.length} jobs in line, workload ${A.wl.toFixed(1)} units, ME ${me(A).toFixed(2)}<br><b>Slower drone</b> · ${B.q.length} jobs in line, workload ${B.wl.toFixed(1)} units, ME ${me(B).toFixed(2)}`);
    };
  },
});

// ======================= STAGE 1 =======================
CH.push({
  id: 'criteria', group: 'Stage 1 · Electing the Fog Head', short: 'The six readings', title: 'What the swarm asks each drone',
  simple: 'If you had to choose one drone to coordinate the swarm, what would you want to know about it? We ask each drone for six readings. For four of them, including remaining energy, higher is better. For delay and workload, we want lower values.',
  analogy: 'A full battery is useful, but it doesn’t tell you whether the drone is reliable, responsive or already overloaded. We need the full picture.',
  why: 'The Fog Head has to handle requests from the entire swarm. We want a drone that can respond quickly, has resources to spare, is reliable and can stay airborne long enough to do the job.',
  tech: 'We use six criteria: residual energy E_res (+), memory efficiency ME (+), reliability R (+), controller-service delay D_ctrl (−), workload W (−) and energy coverage time ECT (+). Each available UAV contributes one row to the decision matrix X(t). The plus and minus signs indicate whether higher or lower values are preferable.',
  eq: 'x_j(t) = [E_res, ME, R, D_ctrl, W, ECT]      X(t) = one row per available UAV',
  see: ['Look for six coloured bars around each drone, one for each criterion.', 'The bars move as the battery runs down and jobs come and go.', 'The key tells you what each colour means.'],
  links: [['How to weigh several criteria (Wikipedia)', 'https://en.wikipedia.org/wiki/Multiple-criteria_decision_analysis', 'Start here']],
  cam: [0, 45, 75], target: [0, 8, 0], dur: 12,
  build({scene: S, out}) {
    const P = H.pal; S.add(H.ground(200));
    const ds = Array.from({length: 5}, (_, i) => {
      const x = (i - 2) * 18, d = H.drone(P.ink, 0.8); d.position.set(x, 18, 0); S.add(d);
      const vals = CC.map(() => 0.2 + 0.7 * H.rnd());
      const bars = CC.map((c, j) => { const b = H.box(1.8, 1, 1.8, c); const a = j / 6 * Math.PI * 2; b.userData = {x: x + Math.cos(a) * 4, z: Math.sin(a) * 4}; S.add(b); return b; });
      return {d, vals, bars, ph: H.rnd() * 6};
    });
    CK.forEach((k, j) => { const a = j / 6 * Math.PI * 2; axisLabel(S, k, -36 + Math.cos(a) * 7.5, 2, Math.sin(a) * 7.5, {size: 1.4, color: CC[j]}); });
    out('<div class="key">' + [true, false].map(b => `<div><strong>${b ? 'Higher is better' : 'Lower is better'}</strong>` + CN.map((n, j) => BEN[j] === b ? `<span><i style="background:${CC[j]}"></i>${CK[j]} \u00b7 ${n}</span>` : '').join('') + '</div>').join('') + '</div>');
    return (dt, t) => ds.forEach(o => {
      o.d.spin(dt);
      o.bars.forEach((b, j) => { const val = clamp(o.vals[j] + Math.sin(t * 0.7 + o.ph + j) * 0.12, 0.05, 1), h = val * 12; b.scale.y = h; b.position.set(b.userData.x, h / 2, b.userData.z); });
    });
  },
});

CH.push({
  id: 'kalman', group: 'Stage 1 · Electing the Fog Head', short: 'Smoothing with Kalman', title: 'How a Kalman filter settles jumpy readings',
  simple: 'The readings we get from the drones aren’t perfectly stable. They fluctuate as the drones move and their workload changes. A Kalman filter maintains an estimate of each reading. With a fixed gain, it updates that estimate by moving a fraction of the way toward each new measurement.',
  analogy: 'Think of stepping on a bathroom scale that gives you a slightly different number each time. You probably wouldn’t take one unusual reading at face value.',
  why: 'We don’t want a momentary fluctuation to make an otherwise suitable Fog Head look like a bad choice. Filtering helps us avoid reacting too strongly to individual readings.',
  tech: 'The paper applies a steady-state Kalman filter separately to every criterion of every drone, with a fixed gain K_q for each criterion. For a newly available drone, the first measurement becomes the initial estimate. Subsequent estimates are clamped to the criterion’s operating bounds [x⁻, x⁺]. The interactive example shows the textbook filter approaching that steady-state gain.',
  eq: 'x̂(t) = x̂(t − Δt) + K_q · [x(t) − x̂(t − Δt)]      x̃ = min(max(x̂, x⁻), x⁺)',
  see: ['The brown dots coming in from the right are noisy readings.', 'The thin line shows the true value, which the filter can\'t see directly.', 'Follow the orange-red tube for the filter\'s guess. The gold rod at the right shows its latest correction.'],
  links: [['A look inside the Kalman filter, in pictures', 'https://www.bzarg.com/p/how-a-kalman-filter-works-in-pictures/', 'Start here'], ['Kalman’s original paper on linear filtering (1960)', 'https://doi.org/10.1115/1.3662552', 'Research paper']],
  cam: [6, 24, 100], target: [6, 15, 0], dur: 16,
  build({scene: S, ui, out, v}) {
    const P = H.pal; S.add(H.ground(200));
    ui([{type: 'range', id: 'noise', label: 'How noisy the readings are', min: 0.5, max: 6, step: 0.5, value: 3},
        {type: 'range', id: 'R', label: 'How uncertain each reading is (R)', min: 0.2, max: 40, step: 0.2, value: 6}]);
    const N = 130, dx = 0.62, Q = 0.05;
    const pool = Array.from({length: N}, () => { const m = H.sph(0.38, P.brown); S.add(m); m.visible = false; return m; });
    const zs = [], xs = [], tr = [];
    let xh = 15, Pv = 1, acc = 0, tt = 0, last = {prior: 15, z: 15, k: 0};
    const est = tube([V(-40, 15, 0), V(40, 15, 0)], 0.3, P.mag); S.add(est);
    const truth = H.line([V(-40, 15, 0), V(40, 15, 0)], P.ink, 0.6); S.add(truth);
    const corr = H.rod(0.25, P.gold); S.add(corr); const miss = H.rod(0.08, P.dim); S.add(miss);
    const kBar = H.box(3, 1, 3, P.gold); S.add(kBar); axisLabel(S, 'K (weight on new reading)', 48, 21, 0, {size: 1.4});
    S.add(H.at(H.box(3.4, 0.2, 3.4, P.grid), 48, 2, 0));
    return dt => {
      tt += dt; acc += dt;
      while (acc > 0.12) {
        acc -= 0.12;
        const truthV = 15 + Math.sin(tt * 0.5) * 6 + Math.sin(tt * 1.3) * 2;
        const z = truthV + H.gauss() * v.noise;
        const prior = xh; Pv += Q; const K = Pv / (Pv + v.R); xh += K * (z - xh); Pv *= 1 - K;
        last = {prior, z, k: K};
        zs.push(z); xs.push(xh); tr.push(truthV); if (zs.length > N) { zs.shift(); xs.shift(); tr.shift(); }
        const X = i => 40 - (zs.length - 1 - i) * dx;
        pool.forEach((m, i) => { m.visible = i < zs.length; if (m.visible) m.position.set(X(i), zs[i], 0); });
        if (xs.length > 2) { setTube(est, xs.map((y, i) => V(X(i), y, 0)), 0.3); H.setLine(truth, tr.map((y, i) => V(X(i), y, 0.5))); }
        H.setRod(corr, V(40.8, last.prior, 0), V(40.8, xh, 0)); H.setRod(miss, V(41.6, xh, 0), V(41.6, last.z, 0));
        kBar.scale.y = Math.max(0.1, K * 18); kBar.position.set(48, 2 + kBar.scale.y / 2, 0);
      }
      out(`With a gain of <b>K = ${last.k.toFixed(2)}</b>, the guess moves ${(last.k * 100).toFixed(0)}% of the way toward each new reading.<br>${last.k > 0.5 ? 'High K tracks readings closely, so the guess jumps around.' : last.k < 0.15 ? 'Low K keeps the guess smooth and takes longer to catch up.' : 'Here the guess stays smooth and still catches up.'}`);
    };
  },
});

CH.push({
  id: 'merec', group: 'Stage 1 · Electing the Fog Head', short: 'Weighting with MEREC', title: 'How MEREC works out what matters most',
  simple: 'We know which six criteria to look at. But should we care equally about all of them? MEREC helps answer that by leaving out one criterion at a time and measuring how much the overall scores change. A criterion gets more weight when removing it makes a bigger difference.',
  analogy: 'Imagine comparing laptops without looking at their battery life. If that barely changes your evaluation, battery life probably wasn’t doing much to distinguish them in the first place.',
  why: 'Instead of assigning the six criteria fixed weights by hand, we let the data help determine their relative importance. Those weights can change as the swarm’s conditions change.',
  tech: 'MEREC stands for Method based on the Removal Effects of Criteria. We first normalise each criterion using its distance from the ideal, n = |x̃ − x*| / (x⁺ − x⁻). We calculate a score for each drone using all six criteria, then calculate it again without criterion q. The total change across the drones determines q’s relative weight. Criteria with very little variation between drones are neutralised first.',
  eq: 'S_j = ln(1 + ⅙ Σ |ln n_j,q|)     e_q = Σ_j |S_j^(−q) − S_j|     w_q = e_q / Σ e',
  see: ['The grid has 5 drones and 6 criteria. Height shows the value.', 'Watch a criterion column lift out. On the right, dark bars show the original scores and orange-red outlines show the scores without that criterion.', 'A wider gap makes that criterion\'s weight bar grow taller at the front.'],
  links: [['How MEREC works (Symmetry, 2021)', 'https://doi.org/10.3390/sym13040525', 'Research paper'], ['How to weigh several criteria (Wikipedia)', 'https://en.wikipedia.org/wiki/Multiple-criteria_decision_analysis', 'Start here']],
  cam: [10, 45, 70], target: [4, 5, 4], dur: 22,
  build({scene: S, out, ui}) {
    const P = H.pal; S.add(H.ground(200));
    const nR = 5, m = 6, sx = 5, sz = 5, x0 = -12.5, z0 = -10;
    const grid = [], Scol = [], Sg = [], wb = [];
    for (let i = 0; i < nR; i++) {
      grid.push(CC.map((c, j) => { const b = H.box(3.4, 1, 3.4, H.mat(c, {transparent: true})); S.add(b); return b; }));
      Scol.push(S.add(H.box(2.4, 1, 3.4, P.ink)) && S.children[S.children.length - 1]);
      Sg.push(S.add(H.box(2.4, 1, 3.4, H.mat(P.mag, {transparent: true, opacity: 0.6}))) && S.children[S.children.length - 1]);
    }
    for (let j = 0; j < m; j++) { wb.push(S.add(H.box(3.4, 1, 3.4, CC[j])) && S.children[S.children.length - 1]); axisLabel(S, CK[j], x0 + j * sx, 1, 17, {size: 1.4, color: CC[j]}); }
    axisLabel(S, 'score for each drone', 23, 1, z0 - 4, {size: 1.4}); axisLabel(S, 'factor weights', -22, 1, 14, {size: 1.6});
    let X, S0, Sp, w, step = 0, tt = 0;
    const fresh = () => {
      X = [...Array(nR)].map(() => [...Array(m)].map(() => 0.15 + 0.85 * H.rnd()));
      const nrm = X.map(r => r.map((x, j) => { const col = X.map(rr => rr[j]); return BEN[j] ? Math.min(...col) / x : x / Math.max(...col); }));
      const Sf = r => Math.log(1 + r.reduce((s, x) => s + Math.abs(Math.log(x)), 0) / m);
      S0 = nrm.map(Sf); Sp = nrm.map(r => r.map((_, j) => Sf(r.filter((_, k) => k !== j))));
      const E = [...Array(m)].map((_, j) => S0.reduce((s, s0, i) => s + Math.abs(Sp[i][j] - s0), 0)), tot = E.reduce((a, b) => a + b);
      w = E.map(e => e / tot); step = 0; tt = 0;
    };
    fresh();
    ui([{type: 'button', label: 'Try new readings', primary: true, on: fresh}]);
    return dt => {
      tt += dt;
      const j = Math.floor(tt / 2.6), k = (tt % 2.6) / 2.6;
      if (tt > 2.6 * m + 4) fresh();
      const lift = j < m ? Math.sin(Math.min(1, k * 1.6) * Math.PI) : 0;
      for (let i = 0; i < nR; i++) {
        for (let c = 0; c < m; c++) {
          const b = grid[i][c], h = X[i][c] * 10, up = c === j ? lift * 10 : 0;
          b.scale.y = h; b.position.set(x0 + c * sx, h / 2 + up, z0 + i * sz); b.material.opacity = c === j ? 1 - lift * 0.7 : 1;
        }
        const h0 = S0[i] * 25 + 0.2; Scol[i].scale.y = h0; Scol[i].position.set(22, h0 / 2, z0 + i * sz);
        const show = j < m; const hp = show ? Sp[i][j] * 25 + 0.2 : 0.01; Sg[i].visible = show && lift > 0.05;
        Sg[i].scale.y = hp; Sg[i].position.set(25, hp / 2, z0 + i * sz);
      }
      wb.forEach((b, c) => { const g = c < j ? 1 : c === j ? Math.min(1, k * 1.5) : 0; const h = Math.max(0.05, w[c] * 40 * g); b.scale.y = h; b.position.set(x0 + c * sx, h / 2, 13); });
      out(j < m ? `Leave out <b style="color:${CC[j]}">${CN[j]}</b> and you get <b>${(w[j]).toFixed(3)}</b> of the total shift in scores. That gives it a weight of ${(w[j] * 100).toFixed(0)}%`
        : 'Here are the weights · ' + w.map((x, c) => `<b style="color:${CC[c]}">${CK[c]}</b> ${(x * 100).toFixed(0)}%`).join(' \u00b7 '));
    };
  },
});

CH.push({
  id: 'kl', group: 'Stage 1 · Electing the Fog Head', short: 'When to re-rank', title: 'When does the KL gate open?',
  simple: 'We check the criteria every 100 ms, but that doesn’t mean we need to rank the entire swarm every time. The KL gate asks whether the weights have changed enough to justify doing it again. If not, we can keep the current ranking and Fog Head.',
  analogy: 'You wouldn’t recalculate your route every time traffic slows for a second. You would if the conditions had changed substantially.',
  why: 'Avoiding unnecessary rankings helps keep the selection process lightweight. As the swarm grows from 10 to 80 drones, the selector takes just 0.061 to 0.087 ms per 100 ms control period.',
  tech: 'Since the MEREC weights are non-negative and sum to 1, we can treat them as a probability distribution. Kullback–Leibler (KL) divergence measures the change between this period’s weights and the previous ones. The ranking runs when D_KL > 0.05, at start-up, or if the Fog Head becomes unavailable or falls below its minimum charge.',
  eq: 'D_KL(w_k \u2016 w_k\u22121) = \u03a3_n w_n,k \u00b7 ln(w_n,k / w_n,k\u22121)  >  0.05  \u2192  open',
  see: ['The back row shows the previous weights. The front row shows the new ones.', 'The left meter shows the KL difference. The gold ring marks 0.05.', 'Cross that ring and the doors open. The SPOTIS box lights up to rank the drones again.'],
  links: [['How to think about KL divergence (Count Bayesie)', 'https://www.countbayesie.com/blog/2017/5/9/kullback-leibler-divergence-explained', 'Start here'], ['What KL divergence measures (Wikipedia)', 'https://en.wikipedia.org/wiki/Kullback%E2%80%93Leibler_divergence', 'Reference guide']],
  cam: [5, 35, 75], target: [3, 8, 0], dur: 16,
  build({scene: S, ui, out, v}) {
    const P = H.pal; S.add(H.ground(200));
    let big = false;
    ui([{type: 'range', id: 'drift', label: 'How far weights move each check', min: 0, max: 0.4, step: 0.02, value: 0.08},
        {type: 'button', label: 'Make a big change', primary: true, on: () => big = true}]);
    const prevB = [], nowB = [];
    for (let j = 0; j < 6; j++) {
      prevB.push(S.add(H.box(2.4, 1, 2.4, H.mat(CC[j], {transparent: true, opacity: 0.35}))) && S.children[S.children.length - 1]);
      nowB.push(S.add(H.box(2.4, 1, 2.4, CC[j])) && S.children[S.children.length - 1]);
    }
    axisLabel(S, 'previous weights', -4, 1, -9, {size: 1.4}); axisLabel(S, 'current weights', -4, 1, 9, {size: 1.4});
    const meter = H.cyl(1.6, 1.6, 20, P.ink, {transparent: true, opacity: 0.12}); meter.position.set(-24, 10, 0); S.add(meter);
    const fill = H.cyl(1.3, 1.3, 1, P.mag); S.add(fill);
    const th = new THREE.Mesh(new THREE.TorusGeometry(2, 0.25, 8, 30), H.basic(P.gold)); th.rotation.x = Math.PI / 2; th.position.set(-24, 20 * 0.05 / 0.15, 0); S.add(th);
    axisLabel(S, 'KL difference', -24, 22.5, 0); axisLabel(S, '0.05', -19.5, th.position.y, 0, {size: 1.3, color: P.gold});
    const box = H.box(8, 8, 8, H.mat(P.ink, {emissive: new THREE.Color(P.mag), emissiveIntensity: 0})); box.position.set(26, 4, 0); S.add(box);
    axisLabel(S, 'Rank again with SPOTIS', 26, 11, 0, {size: 1.6});
    const doors = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.set(20, 0, s * 4.5); const d = H.box(0.5, 9, 4.4, P.brown); d.position.set(0, 4.5, -s * 2.2); pv.add(d); S.add(pv); return {pv, s}; });
    let w = [...Array(6)].map(() => 1 / 6), prev = w.slice(), shown = w.slice(), shownP = w.slice(), klv = 0, open = 0, n = 0, shut = 0, acc = 0;
    return dt => {
      acc += dt;
      if (acc > 1.2) {
        acc = 0; prev = w.slice();
        const amt = big ? 0.9 : v.drift; big = false;
        w = w.map(x => x * Math.exp(H.gauss() * amt)); const s = w.reduce((a, b) => a + b); w = w.map(x => x / s);
        klv = w.reduce((a, x, i) => a + x * Math.log(x / prev[i]), 0);
        n++; if (klv > 0.05) open = 1.5; else shut++;
      }
      open = Math.max(0, open - dt);
      for (let j = 0; j < 6; j++) {
        shown[j] = lerp(shown[j], w[j], dt * 5); shownP[j] = lerp(shownP[j], prev[j], dt * 5);
        const x = (j - 2.5) * 3.4, h1 = shownP[j] * 40, h2 = shown[j] * 40;
        prevB[j].scale.y = h1; prevB[j].position.set(x, h1 / 2, -5); nowB[j].scale.y = h2; nowB[j].position.set(x, h2 / 2, 5);
      }
      const fh = Math.max(0.1, Math.min(klv / 0.15, 1) * 20); fill.scale.y = fh; fill.position.set(-24, fh / 2, 0);
      fill.material.color.set(klv > 0.05 ? P.mag : P.t2);
      const k = open > 0 ? 1 : 0;
      doors.forEach(d => d.pv.rotation.y = lerp(d.pv.rotation.y, d.s * k * 1.4, dt * 6));
      box.material.emissiveIntensity = open > 0 ? 0.6 * Math.min(1, open) : 0;
      out(`KL for this check <b>${klv.toFixed(3)}</b> ${klv > 0.05 ? '→ <b>open</b>, rank the drones again' : '→ closed, keep the Fog Head'}<br>The gate stayed closed on <b>${n ? (shut / n * 100).toFixed(0) : 0}%</b> of ${n} checks so far.`);
    };
  },
});

CH.push({
  id: 'spotis', group: 'Stage 1 · Electing the Fog Head', short: 'Ranking with SPOTIS', title: 'How SPOTIS scores each drone',
  simple: 'What would an ideal Fog Head look like? It would have a full battery, excellent reliability, plenty of memory, low delay and no work waiting. SPOTIS gives each drone a score based on how far it is from that ideal. The smaller the score, the better.',
  analogy: 'It’s like marking answers against the same answer key. Adding another student’s paper doesn’t change the key you’re using to mark the others.',
  why: 'With fixed criterion bounds and weights, adding or removing a drone doesn’t change the relative ranking of the others. That’s how SPOTIS avoids rank reversal.',
  tech: 'SPOTIS stands for Stable Preference Ordering Towards Ideal Solution. We specify fixed [min, max] bounds for each criterion. The ideal value is the maximum for a benefit criterion and the minimum for a cost criterion. Each score is a weighted, normalised Manhattan (L1) distance from that ideal. The drone with the lowest score is ranked first.',
  eq: 'S_x = \u03a3_n w_n \u00b7 |x\u0302_n \u2212 s*_n| / (max_n \u2212 min_n)       head = argmin_x S_x',
  see: ['The box shows the fixed scorecard with one direction per criterion. It shows 3 of the 6 so it fits in 3D.', 'The gold star is the ideal. Each drone follows the three axes toward it. The coloured stretches show how far it travels.', 'Move the weights and the stretches get thicker or thinner. Add or remove a drone and the other scores stay put.'],
  links: [['How the authors rank with SPOTIS (FUSION 2020)', 'https://doi.org/10.1109/FUSION45008.2020.9190347', 'Research paper'], ['How rankings can reverse (Wikipedia)', 'https://en.wikipedia.org/wiki/Rank_reversals_in_decision-making', 'Start here']],
  cam: [55, 45, 60], target: [0, 15, 0], dur: 18,
  build({scene: S, ui, out, v}) {
    const P = H.pal; S.add(H.ground(200));
    const L = 30, o = V(-15, 0, 15);   // x: battery \u2191, y: reliability \u2191, z: workload \u2193 (ideal at back)
    const pos = (e, r, wl) => V(o.x + e * L, o.y + r * L, o.z - (1 - wl) * L);
    const cube = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(L, L, L)), H.lineMat(P.ink, 0.4)); cube.position.set(0, L / 2, 0); S.add(cube);
    const ideal = pos(1, 1, 0);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(2.2), H.mat(P.gold, {emissive: new THREE.Color(P.gold), emissiveIntensity: 0.4})); star.position.copy(ideal); S.add(star);
    axisLabel(S, 'ideal Fog Head', ideal.x, ideal.y + 4, ideal.z, {size: 1.6, color: P.gold});
    axisLabel(S, 'more charge →', 0, -1 + 1.5, 17, {size: 1.5, color: CC[0]}); axisLabel(S, 'more reliable ↑', -18, L / 2, 15, {size: 1.5, color: CC[2]}); axisLabel(S, 'less work (farther back)', 22, 1.5, 0, {size: 1.5, color: CC[4]});
    ui([{type: 'range', id: 'wE', label: 'How much battery matters', min: 0, max: 1, step: 0.05, value: 0.4},
        {type: 'range', id: 'wR', label: 'How much reliability matters', min: 0, max: 1, step: 0.05, value: 0.3},
        {type: 'range', id: 'wW', label: 'How much workload matters', min: 0, max: 1, step: 0.05, value: 0.3},
        {type: 'button', label: 'Bring in a drone', primary: true, on: () => add()},
        {type: 'button', label: 'Take out the top drone', on: () => { const b = ranked()[0]; if (b && cands.length > 2) { b.parts.forEach(p => S.remove(p)); cands.splice(cands.indexOf(b), 1); } }}]);
    const cands = []; let nameN = 0;
    function add() {
      if (cands.length >= 9) return;
      const c = {e: 0.15 + 0.8 * H.rnd(), r: 0.1 + 0.85 * H.rnd(), wl: 0.05 + 0.9 * H.rnd(), name: 'U' + (++nameN)};
      c.d = H.drone(P.ink, 0.45); c.p = pos(c.e, c.r, c.wl); c.d.position.copy(c.p);
      c.seg = [CC[0], CC[2], CC[4]].map(col => H.rod(1, col, {transparent: true, opacity: 0.85}));
      c.lbl = H.label('', {size: 1.3});
      c.parts = [c.d, ...c.seg, c.lbl]; c.parts.forEach(p => S.add(p)); cands.push(c);
    }
    for (let i = 0; i < 6; i++) add();
    const ws = () => { const s = v.wE + v.wR + v.wW || 1; return [v.wE / s, v.wR / s, v.wW / s]; };
    const score = c => { const [a, b, d] = ws(); return a * (1 - c.e) + b * (1 - c.r) + d * c.wl; };
    const ranked = () => cands.slice().sort((a, b) => score(a) - score(b));
    return dt => {
      const [a, b, d] = ws(), rk = ranked();
      cands.forEach(c => {
        const p1 = V(ideal.x, c.p.y, c.p.z), p2 = V(ideal.x, ideal.y, c.p.z);
        [[c.p, p1, a], [p1, p2, b], [p2, ideal, d]].forEach(([s, e, wt], k) => { H.setRod(c.seg[k], s, e); c.seg[k].scale.x = c.seg[k].scale.z = 0.08 + wt * 0.7; });
        const r = rk.indexOf(c); c.d.bodyMat.color.set(r === 0 ? P.mag : P.ink); c.d.spin(dt);
        c.lbl.set(`${r === 0 ? '\u2605 ' : ''}${c.name}  ${score(c).toFixed(2)}`); c.lbl.position.copy(c.p).add(V(0, 3, 0));
      });
      star.rotation.y += dt;
      out('Closest to the ideal first · ' + rk.map((c, i) => `${i === 0 ? '<b>' : ''}${c.name} ${score(c).toFixed(2)}${i === 0 ? '</b>' : ''}`).join(' \u00b7 '));
    };
  },
});

CH.push({
  id: 'handover', group: 'Stage 1 · Electing the Fog Head', short: 'When to hand over', title: 'When is a handover worth it?',
  simple: 'Even if another drone gets a better score, we might be better off keeping the current Fog Head. A handover requires setting up the new controller and synchronising it with the rest of the swarm. The time saved by switching needs to be greater than the time the switch itself costs.',
  analogy: 'Imagine changing checkout lines to save two seconds when walking to the other line would take five. You’re better off staying where you are.',
  why: 'A swarm that keeps changing its coordinator creates unnecessary control traffic and disrupts service. Avoiding low-value handovers makes the system more stable.',
  tech: 'A newly elected Fog Head must serve for a minimum tenure. After that, we switch only if the gain G (the controller delay saved over a look-ahead horizon) exceeds the cost C of setup and state synchronisation with the other N − 1 drones. If the head becomes unavailable or falls below its charge threshold, the next drone in the ranking takes over immediately. In this demo, a simple score margin illustrates the handover principle.',
  eq: 'switch  ⇔  G > C,    C = T_setup + (N − 1) · L_sync / R      (or Fog Head unavailable / low charge)',
  see: ['Follow each drone\'s score over time. Lower is better.', 'The shaded band sits just under the Fog Head\'s line. A challenger has to go below the band to take over.', 'Each gold post marks a handover. See how many you get with the band and how many you get without it.'],
  links: [],
  cam: [0, 30, 85], target: [0, 18, 0], dur: 16,
  build({scene: S, ui, out, v}) {
    const P = H.pal; S.add(H.ground(200));
    ui([{type: 'range', id: 'm', label: 'Lead needed to take over', min: 0, max: 0.15, step: 0.01, value: 0.06}]);
    const N = 120, dx = 0.66, Y = s => 4 + s * 60;
    const A = [], B = [], heads = [], posts = [];
    const la = tube([V(-40, 10, 0), V(40, 10, 0)], 0.3, P.mag), lb = tube([V(-40, 12, 0), V(40, 12, 0)], 0.3, P.t2);
    const band = new THREE.Mesh(new THREE.BufferGeometry(), H.basic(P.gold, {transparent: true, opacity: 0.25, side: THREE.DoubleSide}));
    S.add(la, lb, band);
    const da = H.drone(P.mag, 0.7), db = H.drone(P.t2, 0.7); da.position.set(-8, 44, 0); db.position.set(8, 44, 0); S.add(da, db);
    axisLabel(S, 'Drone A', -8, 48, 0, {size: 1.4}); axisLabel(S, 'Drone B', 8, 48, 0, {size: 1.4});
    const crown = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 8, 30), H.basic(P.gold)); crown.rotation.x = Math.PI / 2; S.add(crown);
    axisLabel(S, 'lower score wins ↓', -40, 40, 0, {size: 1.3});
    let a = 0.3, b = 0.32, head = 0, headNo = 0, sw = 0, swNo = 0, acc = 0, tt = 0;
    return dt => {
      tt += dt; acc += dt;
      while (acc > 0.1) {
        acc -= 0.1;
        a = clamp(0.3 + Math.sin(tt * 0.31) * 0.06 + H.gauss() * 0.018, 0.05, 0.6); b = clamp(0.3 + Math.sin(tt * 0.31 + 2.5) * 0.06 + H.gauss() * 0.018, 0.05, 0.6);
        const sc = [a, b], other = 1 - head;
        let switched = false;
        if (sc[other] < sc[head] - v.m) { head = other; sw++; switched = true; }
        if (sc[1 - headNo] < sc[headNo]) { headNo = 1 - headNo; swNo++; }
        A.push(a); B.push(b); heads.push(head); if (A.length > N) { A.shift(); B.shift(); heads.shift(); posts.forEach(p => p.i--); }
        if (switched) posts.push({i: A.length - 1});
        while (posts.length && posts[0].i < 0) { S.remove(posts[0].m); posts.shift(); }
        const X = i => 40 - (A.length - 1 - i) * dx;
        if (A.length > 2) {
          setTube(la, A.map((s, i) => V(X(i), Y(s), 0)), 0.3); setTube(lb, B.map((s, i) => V(X(i), Y(s), 0)), 0.3);
          const hs = A.map((s, i) => heads[i] ? B[i] : s);
          band.geometry.dispose(); band.geometry = ribbon(hs.map((s, i) => V(X(i), Y(s), -0.5)), hs.map((s, i) => V(X(i), Y(Math.max(0, s - v.m)), -0.5)));
        }
        posts.forEach(p => { if (!p.m) { p.m = H.box(0.4, 30, 0.4, P.gold); S.add(p.m); } p.m.position.set(X(p.i), 15, -1); });
      }
      da.spin(dt); db.spin(dt);
      crown.position.copy(head ? db.position : da.position).add(V(0, -2, 0));
      out(`With a margin, <b>${sw}</b> handovers · without it, <b>${swNo}</b><br>Holding the radio now · <b>Drone ${head ? 'B' : 'A'}</b>`);
    };
  },
});

// ======================= STAGE 2 =======================
CH.push({
  id: 'features', group: 'Stage 2 · Routing every task', short: 'The 16 task features', title: 'What matters about a drone for this job?',
  simple: 'A drone that’s a great fit for one task may be a poor fit for the next. Whenever a new task arrives, we build a fresh description of each drone using 16 features. They tell us about its battery and workload, where it is, how long the task would take and how much time would remain before the deadline.',
  analogy: 'The closest taxi for one passenger could be too far away to pick up another. It depends on who needs the ride.',
  why: 'We’re not looking for the best drone in general. We’re looking for a good drone for the particular task we need to process right now.',
  tech: 'Each task–drone pair has 16 features: battery, queued workload, task workload, queue occupancy, queueing delay, projected utilisation, hardware tier, memory efficiency, task reliability, distance, uplink delay, execution delay, predicted completion, deadline slack, normalised slack and predicted energy. We standardise each feature using a running mean and standard deviation.',
  eq: 'x_k,j ∈ ℝ¹⁶ = [energy & load | timing | deadline & risk | node & link]      x̃ = (x − μ) / (σ + ε)',
  see: ['The brown cube is the job moving around.', 'Each drone gets a column of 16 cells in four groups. Bright orange-red means a high value.', 'Notice how the distance and delay cells follow the job while the battery cells stay put.'],
  links: [['How FODAS schedules jobs (FMEC 2024)', 'https://doi.org/10.1109/FMEC62297.2024.10710250', 'Research paper']],
  cam: [0, 40, 80], target: [0, 10, 0], dur: 14,
  build({scene: S, out}) {
    const P = H.pal; S.add(H.ground(200));
    const groups = [[0, 4, 'energy & load'], [4, 8, 'timing'], [8, 12, 'deadline & risk'], [12, 16, 'node & link']];
    const low = new THREE.Color(P.land), high = new THREE.Color(P.mag);
    const ds = [-25, 0, 25].map((x, k) => {
      const d = H.drone(k === 0 ? P.ink : P.t2, 0.8); d.position.set(x, 30, -8); S.add(d);
      const st = {soc: [0.9, 0.5, 0.25][k], q: [0.2, 0.6, 0.1][k], tier: k ? 0.5 : 1, me: [0.8, 0.3, 0.7][k]};
      const cells = []; let y = 1;
      for (let f = 0; f < 16; f++) { if (groups.some(g => g[0] === f && f)) y += 0.6; const c = H.box(2.6, 1.1, 2.6, H.mat(P.land)); c.position.set(x + 5, y, -8); y += 1.25; S.add(c); cells.push(c); }
      const link = H.rod(0.15, P.brown, {transparent: true, opacity: 0.5}); S.add(link);
      return {d, st, cells, link, x};
    });
    let y = 1; groups.forEach(([a, b, n]) => { const mid = y + (b - a) * 1.25 / 2; axisLabel(S, n, -40, mid, -8, {size: 1.2}); y += (b - a) * 1.25 + 0.6; });
    const job = H.box(3, 3, 3, P.brown); S.add(job);
    return (dt, t) => {
      job.position.set(Math.cos(t * 0.35) * 35, 1.5, 12 + Math.sin(t * 0.35) * 10);
      const size = 0.5 + 0.5 * Math.sin(t * 0.2);
      ds.forEach(o => {
        o.d.spin(dt);
        const dist = clamp(job.position.distanceTo(o.d.position) / 80, 0, 1), up = dist * (1.2 - size * 0.4), ex = size * (1.2 - o.st.tier * 0.5), tot = clamp(o.st.q * 0.6 + up * 0.5 + ex * 0.5, 0, 1);
        const f = [o.st.soc, o.st.q, size, o.st.q * 0.8, o.st.q, up, ex, tot, 1 - tot, clamp(1 - tot, 0, 1), 1 - dist * 0.2, size * (1.3 - o.st.tier * 0.4), clamp(o.st.q + size * 0.2, 0, 1), o.st.tier, o.st.me, dist];
        o.cells.forEach((c, i) => c.material.color.copy(low).lerp(high, clamp(f[i], 0, 1)));
        H.setRod(o.link, job.position, o.d.position);
      });
      out(`This job is ${(size * 100).toFixed(0)}% of the max size. As it moves, distance and delay change (timing, slack and distance). The drone-state cells stay put.`);
    };
  },
});

CH.push({
  id: 'admission', group: 'Stage 2 · Routing every task', short: 'Who makes the cut?', title: 'How the admission mask narrows the field',
  simple: 'There’s no point asking the policy to choose a primary drone that’s almost out of battery or is already predicted to miss the deadline. We remove those drones first, leaving a safety margin of 25 ms, and pass the three best eligible candidates to the policy.',
  analogy: 'If you need a ride in five minutes, there’s no point comparing drivers who can’t get to you in time.',
  why: 'The policy doesn’t have to spend time learning to avoid choices we already know are unsuitable. Screening candidates simplifies training and provides explicit constraints during deployment.',
  tech: 'A drone is eligible as the primary only if its state of charge is at least 30% and its predicted completion time is no later than the deadline minus 25 ms. We score the eligible drones using G, favouring slack and reliability and penalising utilisation, queueing and energy. The three highest-ranked candidates form the primary candidate set. The backup may be any other drone with at least 15% charge.',
  eq: 'eligible_j = [SOC_j ≥ 0.30] ∧ [D_k,j ≤ d_k − 25 ms]     C_k = top-3 by G_k,j     backup: SOC_j ≥ 0.15',
  see: ['Eight drones line up with their battery levels and predicted delays.', 'Move the deadline and watch the drones that need too much time get ruled out.', 'Drones that miss the cut sink and turn grey. The rest get a green ring and a line to the job.'],
  links: [['How admission control works (Wikipedia)', 'https://en.wikipedia.org/wiki/Admission_control', 'Start here']],
  cam: [0, 35, 75], target: [0, 8, 5], dur: 14,
  build({scene: S, ui, out, v}) {
    const P = H.pal; S.add(H.ground(200));
    ui([{type: 'range', id: 'dl', label: 'Time to finish the job', min: 20, max: 120, step: 5, value: 70, fmt: x => x + ' ms'}]);
    const socs = [0.85, 0.22, 0.6, 0.95, 0.4, 0.15, 0.7, 0.55], dls = [45, 30, 95, 60, 80, 40, 110, 25];
    const job = H.box(3, 3, 3, P.brown); job.position.set(0, 1.5, 28); S.add(job);
    axisLabel(S, 'job to send', 0, 5, 28, {size: 1.5});
    const gate = new THREE.Mesh(new THREE.PlaneGeometry(76, 22), H.basic(P.mag, {transparent: true, opacity: 0.08, side: THREE.DoubleSide})); gate.position.set(0, 11, 10); S.add(gate);
    const ds = socs.map((s, i) => {
      const x = (i - 3.5) * 9.5, d = H.drone(P.ink, 0.6); d.position.set(x, 14, 0); S.add(d);
      const bat = H.battery(5, 1.1); bat.position.set(x, 0, -6); bat.set(s); S.add(bat);
      const lbl = H.label('', {size: 1.2}); S.add(lbl);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3, 0.3, 8, 24), H.basic(P.good)); ring.rotation.x = Math.PI / 2; S.add(ring);
      const link = H.rod(0.15, P.good); S.add(link);
      return {d, s, dl: dls[i], lbl, ring, link, x, y: 14};
    });
    return dt => {
      let n = 0;
      ds.forEach(o => {
        const lowBat = o.s < 0.3, slow = o.dl > v.dl, ok = !lowBat && !slow; if (ok) n++;
        o.y = lerp(o.y, ok ? 14 : 6, dt * 4); o.d.position.set(o.x, o.y, 0); o.d.spin(dt, ok ? 1 : 0.2);
        o.d.bodyMat.color.set(ok ? P.ink : P.dim);
        o.lbl.set(`${(o.s * 100).toFixed(0)}% \u00b7 ${o.dl} ms${ok ? '' : lowBat ? '\n✗ low charge' : '\n✗ needs more time'}`); o.lbl.position.set(o.x, o.y + 4.5, 0);
        o.ring.visible = o.link.visible = ok; o.ring.position.set(o.x, o.y - 1.5, 0); if (ok) H.setRod(o.link, job.position, o.d.position);
      });
      out(`<b>${n} of 8</b> drones make the cut. They need at least 30% battery and a predicted delay of ${v.dl} ms or less.`);
    };
  },
});

CH.push({
  id: 'attention', group: 'Stage 2 · Routing every task', short: 'Putting drones in context', title: 'How self-attention lets drones size up the field',
  simple: 'A drone with a five-millisecond queue might be a good choice, but that depends on the queues of the other drones. Self-attention lets the network build a representation of each drone using information about the rest of the candidates.',
  analogy: 'Five people ahead of you at a checkout might sound like a lot, until you notice that every other queue has ten.',
  why: 'The suitability of a candidate is relative to the alternatives. Attention lets the network compare them without relying on the order they appear in, and it can process sets of different sizes.',
  tech: 'We project each 16-feature row to 128 dimensions, then pass the sequence through 3 Transformer encoder layers, each with 8 attention heads and a feed-forward dimension of 256. We omit positional encodings so the order of the candidates doesn’t matter. Mean pooling produces a shared context vector for the actor and critic.',
  eq: 'Attention(Q, K, V) = softmax(QK\u1d40 / \u221ad) \u00b7 V',
  see: ['Six drones form a ring, with a vector of 4 bars under each.', 'The gold ring marks the drone we\'re looking at. Thicker lines get more attention, and all the percentages add up to 100%.', 'The bars above that drone mix the others’ values, weighted by how much attention each gets.'],
  links: [['See inside a Transformer (Jay Alammar)', 'https://jalammar.github.io/illustrated-transformer/', 'Start here'], ['The original Transformer paper (2017)', 'https://arxiv.org/abs/1706.03762', 'Research paper'], ['Learning to route with attention (2019)', 'https://arxiv.org/abs/1803.08475', 'Research paper']],
  cam: [0, 55, 70], target: [0, 10, 0], dur: 18,
  build({scene: S, ui, out}) {
    const P = H.pal; S.add(H.ground(200));
    const n = 6, d = 4, R = 22;
    const vec = () => [...Array(d)].map(() => H.gauss());
    const toks = [...Array(n)].map((_, i) => {
      const a = i / n * Math.PI * 2, p = V(Math.cos(a) * R, 12, Math.sin(a) * R);
      const dr = H.drone(P.ink, 0.7); dr.position.copy(p); S.add(dr);
      const val = [...Array(d)].map(() => 0.2 + 0.8 * H.rnd());
      const bars = val.map((x, k) => { const b = H.box(1.2, 1, 1.2, CC[k]); S.add(b); return b; });
      val.forEach((x, k) => { const h = x * 6; bars[k].scale.y = h; bars[k].position.set(p.x + (k - 1.5) * 1.5, h / 2, p.z); });
      const lbl = H.label('', {size: 1.4}); S.add(lbl);
      const rod = H.rod(1, P.mag, {transparent: true, opacity: 0.8}); S.add(rod);
      return {p, dr, q: vec(), k: vec(), val, lbl, rod, name: 'U' + (i + 1)};
    });
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) S.add(H.line([toks[i].p, toks[j].p], P.ink, 0.12));
    const outBars = [...Array(d)].map((_, k) => { const b = H.box(1.4, 1, 1.4, CC[k]); S.add(b); return b; });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4, 0.35, 8, 30), H.basic(P.gold)); ring.rotation.x = Math.PI / 2; S.add(ring);
    let focus = 0, tt = 0, w = [];
    ui([{type: 'button', label: 'Focus on the next drone', primary: true, on: () => { focus = (focus + 1) % n; tt = 0; }}]);
    const pulses = [...Array(n)].map(() => { const m = H.sph(0.6, P.mag); S.add(m); return m; });
    return dt => {
      tt += dt; if (tt > 4.5) { tt = 0; focus = (focus + 1) % n; }
      const f = toks[focus];
      const s = toks.map(o => f.q.reduce((a, x, k) => a + x * o.k[k], 0) / Math.sqrt(d)), mx = Math.max(...s);
      const e = s.map(x => Math.exp(x - mx)), z = e.reduce((a, b) => a + b); w = e.map(x => x / z);
      toks.forEach((o, i) => {
        o.dr.spin(dt); o.dr.bodyMat.color.set(i === focus ? P.mag : P.ink);
        o.rod.visible = i !== focus; if (i !== focus) { H.setRod(o.rod, f.p, o.p); o.rod.scale.x = o.rod.scale.z = 0.08 + w[i] * 1.6; }
        o.lbl.set(`${o.name}${i === focus ? ' (selected)' : ''}  ${(w[i] * 100).toFixed(0)}%`); o.lbl.position.copy(o.p).add(V(0, 4, 0));
        const k = (tt * 0.6 + i * 0.1) % 1; pulses[i].visible = i !== focus; pulses[i].position.lerpVectors(o.p, f.p, k); pulses[i].scale.setScalar(0.4 + w[i] * 2.5);
      });
      ring.position.copy(f.p).add(V(0, -2, 0));
      const mix = [...Array(d)].map((_, k) => toks.reduce((a, o, i) => a + w[i] * o.val[k], 0));
      mix.forEach((x, k) => { const h = x * 6; outBars[k].scale.y = h; outBars[k].position.set(f.p.x + (k - 1.5) * 1.7, 17 + h / 2, f.p.z); });
      out(`<b>${f.name}</b> pays most attention to <b>${toks[w.indexOf(Math.max(...w.filter((_, i) => i !== focus)))].name}</b>. The bars above it blend everyone’s values, giving more weight to the drones it pays more attention to.`);
    };
  },
});

CH.push({
  id: 'actorcritic', group: 'Stage 2 · Routing every task', short: 'Picking & judging', title: 'The actor picks and the critic weighs in',
  simple: 'The actor and critic have two different jobs. The actor decides which drone to assign as the primary, then which one to keep as its backup. The critic estimates the return we can expect from the current situation.',
  analogy: 'Think of chess. The player decides which move to make. A coach can help them understand how promising the current position is.',
  why: 'During training, the critic provides a baseline. Comparing what actually happens with what the critic expected helps the actor learn which decisions to make more or less often.',
  tech: 'The actor makes the decisions sequentially. First, π_p selects a primary from the top three candidates. Then π_b selects a different drone with at least 15% charge, conditioned on the chosen primary. The critic estimates V(s) from the shared context. During training, we sample actions from the policy; during evaluation, we select them greedily.',
  eq: '\u03c0(p, b | s) = \u03c0(p | s) \u00b7 \u03c0(b | s, p)        V(s) \u2248 E[return | s]',
  see: ['The drones on the left feed the network in the middle. Dots are neurons and pulses are signals.', 'Up top, the actor\'s bars show one probability per drone. It picks a primary (P), rules it out, then picks a backup (B).', 'The critic\'s gauge at the bottom shows how good the situation looks.'],
  links: [['How actors, critics and policy updates work (Spinning Up)', 'https://spinningup.openai.com/en/latest/spinningup/rl_intro2.html', 'Start here'], ['A guide to policy gradient methods (Lilian Weng)', 'https://lilianweng.github.io/posts/2018-04-08-policy-gradient/', 'Reference guide']],
  cam: [-4, 38, 118], target: [-6, 14, 0], dur: 16,
  build({scene: S, out}) {
    const P = H.pal; S.add(H.ground(220));
    const n = 6, layers = [[-28, 6], [-12, 8], [2, 8]], nodes = [];
    layers.forEach(([x, cnt]) => nodes.push([...Array(cnt)].map((_, i) => { const p = V(x, 6 + (i - (cnt - 1) / 2) * 3.4 + 12, 0); S.add(H.at(H.sph(0.9, P.ink), p.x, p.y, p.z)); return p; })));
    const actorOut = [...Array(n)].map((_, i) => V(18, 20 + (i - 2.5) * 2.6, 0)), critic = V(18, 5, 0);
    actorOut.forEach(p => S.add(H.at(H.sph(0.9, P.mag), p.x, p.y, p.z))); S.add(H.at(H.sph(1.2, P.t2), critic.x, critic.y, critic.z));
    const edges = [];
    for (let l = 0; l < 2; l++) nodes[l].forEach(a => nodes[l + 1].forEach(b => edges.push([a, b])));
    nodes[2].forEach(a => { actorOut.forEach(b => edges.push([a, b])); edges.push([a, critic]); });
    edges.forEach(([a, b]) => S.add(H.line([a, b], P.ink, 0.15)));
    const drones = [...Array(n)].map((_, i) => { const d = H.drone(P.ink, 0.45); d.position.set(-44, 6 + i * 4.5, 0); S.add(d); const l = H.label('', {size: 1.3}); S.add(l); return {d, l}; });
    drones.forEach((o, i) => S.add(H.line([o.d.position, nodes[0][i]], P.ink, 0.25)));
    const bars = actorOut.map((p, i) => { const b = H.box(1, 1.8, 1.8, P.mag); S.add(b); const l = H.label('', {size: 1.1}); S.add(l); return {b, l, p}; });
    axisLabel(S, 'actor picks the drone', 32, 30, 0, {size: 1.5}); axisLabel(S, 'critic estimates the return', 32, 11, 0, {size: 1.5});
    const gShell = H.cyl(1.5, 1.5, 8, P.ink, {transparent: true, opacity: 0.15}); gShell.position.set(26, 4, 0); S.add(gShell);
    const gFill = H.cyl(1.2, 1.2, 1, P.t2); S.add(gFill);
    const pulses = [...Array(24)].map(() => { const m = H.sph(0.45, P.gold); S.add(m); return {m, e: edges[0], k: 1}; });
    let logits, prim = -1, back = -1, val = 0, tt = 99;
    return dt => {
      tt += dt;
      if (tt > 8) { tt = 0; logits = [...Array(n)].map(() => H.gauss() * 1.3); prim = back = -1; val = H.rnd(); }
      const masked = tt > 3 ? logits.map((x, i) => i === prim ? -Infinity : x) : logits;
      const mx = Math.max(...masked), e = masked.map(x => Math.exp(x - mx)), z = e.reduce((a, b) => a + b), p = e.map(x => x / z);
      if (tt > 1.5 && prim < 0) prim = p.indexOf(Math.max(...p));
      if (tt > 4.5 && back < 0) back = p.indexOf(Math.max(...p));
      bars.forEach((o, i) => { const L = Math.max(0.05, p[i] * 22); o.b.scale.x = L; o.b.position.set(o.p.x + 3 + L / 2, o.p.y, 0); o.b.material.color.set(i === prim && tt > 3 ? P.dim : P.mag); o.l.set(i === prim && tt > 3 ? 'ruled out' : (p[i] * 100).toFixed(0) + '%'); o.l.position.set(o.p.x + 6 + L, o.p.y, 0); });
      drones.forEach((o, i) => { o.d.spin(dt); o.d.bodyMat.color.set(i === prim ? P.mag : i === back ? P.t2 : P.ink); o.l.set(i === prim ? 'P' : i === back ? 'B' : ''); o.l.position.copy(o.d.position).add(V(-4, 0, 0)); });
      const gv = tt > 6 ? val : 0.05; const gh = Math.max(0.1, gv * 8); gFill.scale.y = gh; gFill.position.set(26, gh / 2, 0);
      pulses.forEach(o => { o.k += dt * 1.8; if (o.k >= 1) { o.k = 0; o.e = edges[Math.floor(H.rnd() * edges.length)]; } o.m.position.lerpVectors(o.e[0], o.e[1], o.k); });
      out(tt < 1.5 ? 'The network takes in the swarm…' : tt < 3 ? `The actor picks <b>main drone U${prim + 1}</b>.` : tt < 6 ? `The main drone is out of the running. The actor picks <b>backup ${back >= 0 ? 'U' + (back + 1) : '\u2026'}</b>.` : `The critic expects <b>${(val * 2 - 0.5).toFixed(2)}</b> in future reward.`);
    };
  },
});

CH.push({
  id: 'reward', group: 'Stage 2 · Routing every task', short: 'Scoring the job', title: 'How a job earns or loses points',
  simple: 'How does the policy know if it made a good decision? We give it a reward based on what happened. Finishing on time earns a bonus; missing the deadline costs points. Finishing with time to spare adds to the reward, while queueing, wasted computation and slow uploads reduce it.',
  analogy: 'A delivery arriving on time is good. Getting it there earlier, without making someone wait around unnecessarily, is even better.',
  why: 'The reward is what the policy learns to maximise. So it has to reflect what we actually want from the system, rather than just rewarding a task for getting done eventually.',
  tech: 'The outcome determines the base reward. Deadline slack contributes positively, and queueing delay, wasted computation and uplink delay contribute negatively. Their weights are represented in the paper by α_s, α_q, α_w and α_u. The sliders in this example use illustrative values.',
  eq: 'r_k = rᵒ_k + α_s·S_k − α_q·Q_k − α_w·W_k − α_u·U_k',
  see: ['Each coloured block is one part of the reward. Above the sheet, it adds points. Below, it takes them away.', 'The gold bar adds it all up.', 'Switch between on time and late, or move the sliders, to see what happens to the total.'],
  links: [['Getting started with reinforcement learning (Spinning Up)', 'https://spinningup.openai.com/en/latest/spinningup/rl_intro.html', 'Start here']],
  cam: [30, 20, 55], target: [0, 0, 0], dur: 14,
  build({scene: S, ui, out, v}) {
    const P = H.pal;
    let onTime = true;
    ui([{type: 'button', label: 'Switch between on time and late', primary: true, on: () => onTime = !onTime},
        {type: 'range', id: 'slack', label: 'Time to spare (slack)', min: -1, max: 1, step: 0.05, value: 0.4},
        {type: 'range', id: 'queue', label: 'Time in line', min: 0, max: 1, step: 0.05, value: 0.3},
        {type: 'range', id: 'waste', label: 'Work that went to waste', min: 0, max: 1, step: 0.05, value: 0},
        {type: 'range', id: 'up', label: 'Time to upload', min: 0, max: 1, step: 0.05, value: 0.3}]);
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), H.basic(P.ink, {transparent: true, opacity: 0.08, side: THREE.DoubleSide})); sheet.rotation.x = -Math.PI / 2; S.add(sheet);
    const names = ['met deadline?', 'slack', 'waiting', 'waste', 'upload time'], cols = [P.good, CC[1], CC[3], CC[4], CC[2]];
    const blocks = names.map((nm, i) => { const b = H.box(6, 1, 6, cols[i]); S.add(b); const l = H.label(nm, {size: 1.3}); S.add(l); return {b, l}; });
    const total = H.box(3, 1, 3, P.gold); S.add(total); const tl = H.label('', {size: 1.8}); S.add(tl);
    const k = 4;
    return () => {
      const terms = [onTime ? 2 : -3, 1.5 * v.slack, -0.75 * v.queue, -0.75 * v.waste, -0.25 * v.up];
      blocks[0].b.material.color.set(onTime ? P.good : P.bad);
      let up = 0, dn = 0;
      terms.forEach((x, i) => {
        const h = Math.max(0.05, Math.abs(x) * k), o = blocks[i];
        o.b.scale.y = h;
        if (x >= 0) { o.b.position.set(-6, up + h / 2, 0); up += h + 0.1; } else { o.b.position.set(-6, -dn - h / 2, 0); dn += h + 0.1; }
        o.l.position.set(-16, o.b.position.y, 0);
      });
      const tot = terms.reduce((a, b) => a + b), th = Math.max(0.05, Math.abs(tot) * k);
      total.scale.y = th; total.position.set(6, tot >= 0 ? th / 2 : -th / 2, 0);
      tl.set(`reward total ${tot >= 0 ? '+' : ''}${tot.toFixed(2)}`); tl.position.set(12, total.position.y, 0);
      out(`Reward r = ${terms.map(x => (x >= 0 ? '+' : '') + x.toFixed(2)).join(' ')} = <b>${tot.toFixed(2)}</b>`);
    };
  },
});

CH.push({
  id: 'gae', group: 'Stage 2 · Routing every task', short: 'Estimating advantage (GAE)', title: 'Advantage measures how things turned out',
  simple: 'A reward tells us what happened. Advantage tells us whether it was better or worse than we expected. Generalised Advantage Estimation (GAE) looks at the current step and subsequent steps to make that estimate, giving more weight to the nearer ones.',
  analogy: 'If you expected a B on an exam and got an A, you did better than expected. The difference between your expectation and the result is useful feedback.',
  why: 'Comparing outcomes with a baseline can make policy learning more stable than learning from raw rewards alone. GAE also lets us control how much information from later steps contributes to that estimate.',
  tech: 'GAE starts with the one-step temporal-difference (TD) error, δ = r + γV(s′) − V(s). It then sums future TD errors, using weights that decay by a factor of γλ per step. Here, γ is the discount factor and λ is the GAE parameter.',
  eq: '\u03b4_t = r_t + \u03b3\u00b7V(s_t+1) \u2212 V(s_t)        A_t = \u03a3_k (\u03b3\u03bb)^k \u00b7 \u03b4_t+k',
  see: ['Follow ten steps of an episode from left to right.', 'At the back, rewards point up in green or down in red. Gold beads show the critic\'s prediction V.', 'The middle row shows the surprises δ. The highlighted step adds up those surprises with less weight farther ahead to get its advantage in the front row.'],
  links: [['How GAE estimates advantage (Schulman et al., 2015)', 'https://arxiv.org/abs/1506.02438', 'Research paper'], ['How PPO uses GAE (Spinning Up)', 'https://spinningup.openai.com/en/latest/algorithms/ppo.html', 'Start here']],
  cam: [5, 35, 70], target: [0, 4, 4], dur: 18,
  build({scene: S, ui, out, v}) {
    const P = H.pal;
    S.add(H.at(new THREE.Mesh(new THREE.PlaneGeometry(70, 40), H.basic(P.ink, {transparent: true, opacity: 0.06, side: THREE.DoubleSide})), 0, 0, 4)).children;
    S.children[S.children.length - 1].rotation.x = -Math.PI / 2;
    ui([{type: 'range', id: 'lam', label: 'How much later steps count (λ)', min: 0, max: 1, step: 0.05, value: 0.95},
        {type: 'button', label: 'Try another episode', primary: true, on: () => fresh()}]);
    const T = 10, g = 0.99, X = i => (i - 4.5) * 6.2;
    const rB = [], dB = [], aB = [], vS = [];
    for (let i = 0; i < T; i++) { rB.push(S.add(H.box(3, 1, 3, P.good)) && S.children[S.children.length - 1]); dB.push(S.add(H.box(3, 1, 3, H.mat(CC[2], {transparent: true}))) && S.children[S.children.length - 1]); aB.push(S.add(H.box(3, 1, 3, P.mag)) && S.children[S.children.length - 1]); vS.push(S.add(H.sph(0.8, P.gold)) && S.children[S.children.length - 1]); }
    const vLine = H.line([V(0, 0, 0), V(1, 0, 0)], P.gold); S.add(vLine);
    axisLabel(S, 'points earned (r)', -38, 1, -6, {size: 1.3}); axisLabel(S, 'surprise (δ)', -38, 1, 4, {size: 1.3}); axisLabel(S, 'advantage (A)', -38, 1, 14, {size: 1.3});
    const sweep = H.box(6, 0.2, 30, H.basic(P.gold, {transparent: true, opacity: 0.18})); S.add(sweep);
    let r, Vv, focus = 0, tt = 0;
    function fresh() { r = [...Array(T)].map(() => H.gauss() * 0.8 + 0.2); Vv = [...Array(T + 1)].map((_, i) => i === T ? 0 : 0.5 + H.gauss() * 0.6); }
    fresh();
    return dt => {
      tt += dt; if (tt > 2.2) { tt = 0; focus = (focus + 1) % T; }
      const d = r.map((x, i) => x + g * Vv[i + 1] - Vv[i]);
      const A = d.map((_, i) => { let s = 0; for (let k = i; k < T; k++) s += (g * v.lam) ** (k - i) * d[k]; return s; });
      const bar = (b, x, z, val, k) => { const h = Math.max(0.05, Math.abs(val) * k); b.scale.y = h; b.position.set(x, val >= 0 ? h / 2 : -h / 2, z); };
      for (let i = 0; i < T; i++) {
        bar(rB[i], X(i), -6, r[i], 4); rB[i].material.color.set(r[i] >= 0 ? P.good : P.bad);
        bar(dB[i], X(i), 4, d[i], 4); dB[i].material.opacity = i < focus ? 0.15 : clamp((g * v.lam) ** (i - focus), 0.15, 1);
        bar(aB[i], X(i), 14, A[i], 3); aB[i].material.color.set(i === focus ? P.mag : P.dim);
        vS[i].position.set(X(i), 4 + Vv[i] * 4, -6);
      }
      H.setLine(vLine, vS.map(s => s.position));
      sweep.position.set(X(focus), 0.2, 4);
      out(`Step ${focus + 1} · advantage <b>${A[focus] >= 0 ? '+' : ''}${A[focus].toFixed(2)}</b>. The choice went ${A[focus] >= 0 ? '<b>better</b>' : '<b>worse</b>'} than the critic expected.<br>What a surprise 3 steps later counts for · (\u03b3\u03bb)\u00b3 = ${((g * v.lam) ** 3).toFixed(2)}`);
    };
  },
});

CH.push({
  id: 'ppo', group: 'Stage 2 · Routing every task', short: 'Learning with PPO', title: 'How PPO keeps training steps small',
  simple: 'When a decision turns out better than expected, we want the policy to make it more often. When it turns out worse, we want the opposite. PPO encourages those changes without rewarding excessive ones: in this example, the clipping threshold is 20% in either direction, depending on the sign of the advantage.',
  analogy: 'One good game is a reason to adjust your strategy. It probably isn’t a reason to throw away everything you’ve learned so far.',
  why: 'Large policy updates can undo useful behaviour the network has already learned. PPO’s clipped objective discourages overly aggressive updates and helps make training more stable.',
  tech: 'Proximal Policy Optimisation maximises a clipped surrogate objective using the joint primary–backup action probability. With ε = 0.20, the clipping interval for the new-to-old probability ratio is [0.8, 1.2]. The objective stops rewarding changes beyond the upper bound for positive advantages and below the lower bound for negative advantages. The value-loss and entropy weights are 0.50 and 0.01. We use Adam with a learning rate of 3 × 10⁻⁴ and clip the gradient norm at 0.5.',
  eq: 'L = min( r\u00b7A ,  clip(r, 1\u2212\u03b5, 1+\u03b5)\u00b7A )',
  see: ['The surface shows the PPO objective. Across is the change in likelihood (r), depth is how well the action went (A), and height is the objective.', 'Blue slopes still push the update. The flat brown areas show where clipping stops the push.', 'Each ball is an update. A good action rolls right and a bad one rolls left. Both stop at their clip line.'],
  links: [['A walkthrough of PPO (Spinning Up)', 'https://spinningup.openai.com/en/latest/algorithms/ppo.html', 'Start here'], ['The original PPO paper (2017)', 'https://arxiv.org/abs/1707.06347', 'Research paper']],
  cam: [30, 40, 60], target: [0, 8, 0], dur: 18,
  build({scene: S, ui, out, v}) {
    const P = H.pal;
    ui([{type: 'range', id: 'eps', label: 'How far to let it move (ε)', min: 0.05, max: 0.5, step: 0.05, value: 0.2, on: () => rebuild()}]);
    const W = 40, D = 30, X = r => (r - 1) * W / 2, Z = a => -a * D / 2, Y = L => 8 + L * 6;
    const Lf = (r, a, e) => Math.min(r * a, clamp(r, 1 - e, 1 + e) * a);
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.9})); S.add(mesh);
    const lines = [H.rod(0.15, P.gold), H.rod(0.15, P.gold)]; lines.forEach(l => S.add(l));
    axisLabel(S, 'new ÷ old probability (r) →', 6, 1, D / 2 + 4, {size: 1.4}); axisLabel(S, 'went well (A > 0)', -W / 2 - 6, Y(0.8), Z(0.9), {size: 1.3}); axisLabel(S, 'went poorly (A < 0)', -W / 2 - 6, Y(-0.5), Z(-0.9), {size: 1.3});
    const lbl1 = H.label('r = 1 \u2212 \u03b5', {size: 1.3, color: P.gold}), lbl2 = H.label('r = 1 + \u03b5', {size: 1.3, color: P.gold}); S.add(lbl1, lbl2);
    function rebuild() {
      const e = v.eps, nx = 60, nz = 30, pos = [], col = [], idx = [], ca = new THREE.Color(P.t2), cb = new THREE.Color(P.brown);
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        const r = 2 * i / nx, a = -1 + 2 * j / nz, L = Lf(r, a, e);
        pos.push(X(r), Y(L), Z(a)); const flat = (a > 0 && r > 1 + e) || (a < 0 && r < 1 - e); const c = flat ? cb : ca; col.push(c.r, c.g, c.b);
        if (i < nx && j < nz) { const k = j * (nx + 1) + i; idx.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
      mesh.geometry.dispose(); mesh.geometry = g;
      [1 - e, 1 + e].forEach((r, k) => { H.setRod(lines[k], V(X(r), Y(0) - 8, Z(1)), V(X(r), Y(0) - 8, Z(-1))); });
      lbl1.position.set(X(1 - e), 0, Z(-1) - 2); lbl2.position.set(X(1 + e), 0, Z(1) + 2);
    }
    rebuild();
    const ballG = H.sph(1.1, P.mag), ballB = H.sph(1.1, P.bad); S.add(ballG, ballB);
    let rg = 1, rb = 1, hold = 0;
    return dt => {
      const e = v.eps;
      if (hold > 0) { hold -= dt; if (hold <= 0) { rg = rb = 1; } }
      else { rg += dt * 0.25 * (rg < 1 + e ? 1 : 0); rb -= dt * 0.25 * (rb > 1 - e ? 1 : 0); if (rg >= 1 + e && rb <= 1 - e) hold = 2; }
      ballG.position.set(X(rg), Y(Lf(rg, 0.7, e)) + 1.1, Z(0.7)); ballB.position.set(X(rb), Y(Lf(rb, -0.7, e)) + 1.1, Z(-0.7));
      out(`Good action’s odds \u00d7${rg.toFixed(2)}${rg >= 1 + e ? '→ <b>clipped</b>, so it stops here this round' : '→ still going up'}<br>Bad action’s odds \u00d7${rb.toFixed(2)}${rb <= 1 - e ? '→ <b>clipped</b>' : '→ still going down'}`);
    };
  },
});

CH.push({
  id: 'backup', group: 'Stage 2 · Routing every task', short: 'Backup on standby', title: 'What a cold backup does while it waits',
  simple: 'We choose the backup at the same time as the primary, not after something has gone wrong. If the primary’s computer fails or its radio link drops, the task can be sent to the backup instead.',
  analogy: 'Think of a substitute who is ready to play if someone on the field gets injured.',
  why: 'A single failure doesn’t have to mean losing the task. Having a backup already assigned avoids spending precious time choosing a replacement after the failure.',
  tech: 'The backup must be distinct from the primary and have at least 15% charge. The primary executes the task under normal conditions. If its computation or communication fails, the cold backup provides an alternative execution path and starts the task from scratch.',
  eq: 'success \u21d0 primary completes  \u2228  (primary fails \u2227 backup completes)',
  see: ['The dark drone runs the job. The bar below it shows how far along it is.', 'The backup on the right is dim with its rotors idle.', 'Try "Simulate main drone failure". The main drone drops, the device sends the job again and the backup wakes up to start from scratch.'],
  links: [['How engineers build in redundancy (Wikipedia)', 'https://en.wikipedia.org/wiki/Redundancy_(engineering)', 'Start here']],
  cam: [0, 30, 70], target: [0, 10, 5], dur: 16,
  build({scene: S, ui, out}) {
    const P = H.pal; S.add(H.ground(200));
    const dev = V(0, 1, 25); S.add(H.at(H.box(2.4, 2, 2.4, P.brown), 0, 1, 25)); axisLabel(S, 'device sending jobs', 0, 4.5, 25, {size: 1.4});
    const pri = H.drone(P.ink), bak = H.drone(P.dim); S.add(pri, bak);
    const pl = H.label('main drone', {size: 1.4}), bl = H.label('backup waiting', {size: 1.4}); S.add(pl, bl);
    const prog = H.box(1, 0.8, 1.2, P.good); S.add(prog);
    const F = flights(S);
    let state = 'run', p = 0, onB = false, cycle = 0;
    const reset = () => { state = 'send'; p = 0; onB = false; pri.rotation.z = 0; pri.position.set(-14, 16, 0); F.add(dev.clone(), pri, 1, H.sph(1, P.mag), 6, () => state = 'run'); };
    const fail = () => { if (state !== 'run' || onB) return; state = 'fail'; F.add(dev.clone(), bak, 1.2, H.sph(1, P.mag), 8, () => { state = 'run'; onB = true; p = 0; }); };
    ui([{type: 'button', label: 'Simulate main drone failure', primary: true, on: fail}]);
    reset();
    return dt => {
      F.update(dt);
      if (!(state === 'fail' || (onB && state !== 'send'))) pri.position.set(-14, 16, 0);
      if (state === 'fail' || onB) fall(pri, dt, 1); else pri.spin(dt);
      bak.position.set(14, 16, 0); bak.spin(dt, onB ? 1 : 0.15); bak.bodyMat.color.set(onB ? P.t2 : P.dim);
      pri.bodyMat.color.set(state === 'fail' || onB ? P.dim : P.ink);
      bl.set(onB ? 'backup on the job' : 'backup waiting'); bl.position.set(14, 21, 0); pl.set(state === 'fail' || onB ? 'main drone down' : 'main drone'); pl.position.set(pri.position.x, pri.position.y + 5, 0);
      if (state === 'run') { p += dt / 5; if (cycle % 2 === 0 && !onB && p > 0.5) fail(); if (p >= 1) { cycle++; reset(); } }
      const host = onB ? bak : pri; const w = Math.max(0.05, Math.min(1, p) * 8);
      prog.scale.x = w; prog.position.set(host.position.x - 4 + w / 2, host.position.y - 3, 0); prog.visible = state === 'run';
      out(state === 'fail' ? 'The main drone went down. Sending the job again to the backup…' : onB ? `The backup starts from scratch · ${(Math.min(p, 1) * 100).toFixed(0)}%` : `The main drone is on the job · ${(Math.min(p, 1) * 100).toFixed(0)}%. The backup is waiting.`);
    };
  },
});
}
