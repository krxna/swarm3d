// One 3D scene per concept. Each build(ctx) adds to ctx.scene and returns update(dt, t).
{
const {V, clamp, lerp} = H;
const CC = ['#2a8c55', '#3f8ea6', '#7a5cc2', '#e0a100', '#c63b2b', '#a8551b'];
const CN = ['Battery', 'Free memory', 'Reliability', 'Control delay', 'Workload', 'Flight time'];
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
  id: 'fog', group: 'The system', short: 'Fog computing', title: 'Fog computing with drones',
  simple: 'Small devices like sensors and cameras can\'t do heavy work themselves. Instead of sending it to a data centre far away (the cloud), they hand it to a drone hovering nearby.',
  analogy: 'Like asking a friend in the room instead of mailing a letter to head office.',
  why: 'The trip is shorter, so answers come back sooner. Drones can also fly to wherever the devices are busiest.',
  tech: 'Fog computing places compute between IoT devices and the cloud. Here 20 UAVs act as mobile fog nodes over four IoT demand hotspots, so uplink distance and round-trip latency drop.',
  see: ['A device at the centre sends the same job two ways.', 'The <b>orange-red</b> packet goes to a nearby drone and comes back quickly.', 'The <b>brown</b> packet travels up to the cloud and back, which takes much longer.'],
  links: [['Fog computing (Wikipedia)', 'https://en.wikipedia.org/wiki/Fog_computing', 'Beginner'], ['Bonomi et al., Fog computing and its role in the IoT (2012)', 'https://doi.org/10.1145/2342509.2342513', 'Paper']],
  cam: [75, 40, 85], target: [0, 20, -30], dur: 14,
  build({scene: S, out}) {
    const P = H.pal; S.add(H.ground(260));
    const devs = Array.from({length: 14}, (_, i) => { const a = i / 14 * Math.PI * 2, r = 6 + (i % 3) * 4; return S.add(H.at(H.box(1.6, 1.4, 1.6, P.brown), Math.cos(a) * r, 0.7, Math.sin(a) * r)), V(Math.cos(a) * r, 1, Math.sin(a) * r); });
    const cloud = new THREE.Group();
    [[0, 0, 0, 9], [8, -1, 2, 7], [-8, -1, 1, 7], [3, 4, -1, 7], [-4, 3, 2, 6]].forEach(([x, y, z, r]) => cloud.add(H.at(H.sph(r, H.isDark() ? '#2c4652' : '#ffffff'), x, y, z)));
    cloud.position.set(0, 48, -90); S.add(cloud);
    axisLabel(S, 'Cloud data centre (far away)', 0, 63, -90, {size: 3});
    const drones = [0, 1, 2].map(i => { const d = H.drone(P.ink); const a = i / 3 * Math.PI * 2; d.position.set(Math.cos(a) * 22, 18, Math.sin(a) * 22); return S.add(d), d; });
    axisLabel(S, 'Fog drone (nearby)', drones[0].position.x, 24, drones[0].position.z, {size: 2.2});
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
      out(`<b>Round trip in this animation</b><br>Nearby drone: ${el(tFog)} &nbsp;\u00b7&nbsp; Cloud: ${el(tCloud)}<br><small>Times are slowed down to be visible; the ratio is the point.</small>`);
    };
  },
});

CH.push({
  id: 'tiers', group: 'The system', short: 'Drone tiers', title: 'Strong and basic drones (tiers)',
  simple: 'Not every drone has the same computer on board. We measure how fast each one can work, line them up from fastest to slowest, and call the top half Tier 1 and the rest Tier 2.',
  analogy: 'Like sorting runners by their finishing time, not by the shirt they wear.',
  why: 'Tiers are measured, not handed out, so a "strong" drone really is strong.',
  tech: 'Each UAV draws a hardware profile from a latent quality q. Computational efficiency CE_eff = f / (\u03c2\u00b7C) is computed, the swarm is ranked descending by CE_eff, and ranks set the tiers: TIER_COUNTS = [10, 10]. CE_eff is used only to form tiers, not as an election criterion.',
  eq: 'CE_eff = f_clock / (\u03c2 \u00b7 C_mips)   \u2192   sort \u2193   \u2192   top 10 = Tier 1',
  see: ['Each column is one drone; its height is how fast it computes.', 'The row shuffles, then sorts itself from tallest to shortest.', 'The top 10 turn dark (Tier 1), the rest blue (Tier 2).'],
  links: [['Instructions per second (Wikipedia)', 'https://en.wikipedia.org/wiki/Instructions_per_second', 'Beginner']],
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
    ui([{type: 'button', label: 'Shuffle again', primary: true, on: shuffle}]);
    shuffle();
    axisLabel(S, 'Tier 1 (top 10)', -21, 26, 0, {color: P.ink}); axisLabel(S, 'Tier 2', 21, 26, 0, {color: P.t2});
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
      out(sorted && timer > 3 ? 'Sorted by compute speed. <b>Top 10 \u2192 Tier 1</b>, bottom 10 \u2192 Tier 2.' : 'Drones in random order\u2026');
    };
  },
});

CH.push({
  id: 'channel', group: 'The system', short: 'Signal & delay', title: 'Signal strength and upload delay',
  simple: 'A device sends its job to a drone over radio. The farther apart they are, the weaker the signal, and a weaker signal means a slower upload.',
  analogy: 'Like shouting to a friend across a field: the farther away, the more you have to repeat yourself.',
  why: 'Upload time is part of every job\'s total delay, so where a drone hovers matters.',
  tech: 'Air-to-ground LoS channel with path-loss exponent 2.3 at a 2 GHz carrier. Shannon capacity over a 30 MHz band with thermal noise kTB at 290 K. Upload delay is payload bits divided by the rate.',
  eq: 'g = \u03c5\u2081 \u00b7 d^(\u22122.3)     TR = B \u00b7 log\u2082(1 + g\u00b7P_tx / N\u2080)     T_up = size / TR',
  see: ['Drag the slider to move the drone away from the device.', 'Rings show the signal spreading and fading with distance.', 'The tall column is the data rate. The small cubes are data, moving faster when the rate is high.'],
  links: [['Shannon\u2013Hartley theorem (Wikipedia)', 'https://en.wikipedia.org/wiki/Shannon%E2%80%93Hartley_theorem', 'Beginner'], ['Free-space path loss (Wikipedia)', 'https://en.wikipedia.org/wiki/Free-space_path_loss', 'Beginner']],
  cam: [10, 35, 95], target: [20, 12, 0], dur: 15,
  build({scene: S, ui, out, v}) {
    const P = H.pal; S.add(H.ground(220));
    ui([{type: 'range', id: 'd', label: 'Ground distance', min: 0, max: 600, step: 10, value: 200, fmt: x => x + ' m'}]);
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
      out(`Slant distance <b>${slant.toFixed(0)} m</b> \u00b7 signal-to-noise ${(10 * Math.log10(snr)).toFixed(1)} dB \u00b7 rate <b>${(tr / 1e6).toFixed(0)} Mbit/s</b><br>Upload of a 500 KB job: <b>${(500 * 1024 * 8 / tr * 1000).toFixed(1)} ms</b>`);
    };
  },
});

CH.push({
  id: 'energy', group: 'The system', short: 'Flight energy', title: 'Flight energy and flight time left',
  simple: 'A drone burns battery just to stay in the air. Oddly, drifting forward slowly costs less than hovering still, and flying fast costs a lot more.',
  analogy: 'Like treading water: staying in one place is tiring, gliding gently is easier, sprinting wears you out.',
  why: 'Battery decides how long a drone can keep working. "Flight time left" is one of the six things the swarm uses to pick its radio holder.',
  tech: 'Rotary-wing propulsion power from Zeng et al. (2019): blade-profile, induced and parasitic terms. Hover power P(0) \u2248 870 W. Energy coverage time (ECT) is residual energy divided by power.',
  eq: 'P(V) = P\u2080(1 + 3V\u00b2/U\u00b2) + P\u1d62(\u221a(1 + V\u2074/4v\u2080\u2074) \u2212 V\u00b2/2v\u2080\u00b2)^\u00bd + \u00bd\u00b7d\u2080\u03c1A\u00b7V\u00b3     ECT = E / P',
  see: ['The curve is power (up) against speed (right).', 'The drone circles at the speed you pick; the dot on the curve shows its power.', 'The battery drains faster when power is higher (sped up 60\u00d7).'],
  links: [['Zeng et al., Energy minimization with rotary-wing UAV (2019)', 'https://doi.org/10.1109/TWC.2019.2902559', 'Paper']],
  cam: [30, 35, 90], target: [25, 12, -5], dur: 15,
  build({scene: S, ui, out, v}) {
    const P = H.pal; S.add(H.ground(220));
    ui([{type: 'range', id: 'V', label: 'Flight speed', min: 0, max: 30, step: 0.5, value: 0, fmt: x => x + ' m/s'}]);
    const pw = V => 79.85 * (1 + 3 * V * V / 4e4) + 790.67 * Math.sqrt(Math.sqrt(1 + (V * V / (2 * 51.84)) ** 2) - V * V / (2 * 51.84)) + 0.5 * 0.3 * 1.225 * 0.7854 * V ** 3;
    const X = V => V * 2, Y = p => 2 + p / 120, Z = -20;
    const pts = []; for (let s = 0; s <= 30; s += 0.5) pts.push(V(X(s), Y(pw(s)), Z));
    S.add(tube(pts, 0.35, P.mag));
    S.add(H.line([V(0, 2, Z), V(62, 2, Z)], P.ink)); S.add(H.line([V(0, 2, Z), V(0, 38, Z)], P.ink));
    axisLabel(S, 'speed \u2192', 60, 0.5, Z); axisLabel(S, 'power \u2191', 0, 40, Z);
    let best = 0; for (let s = 0; s <= 30; s += 0.1) if (pw(s) < pw(best)) best = s;
    axisLabel(S, `cheapest \u2248 ${best.toFixed(0)} m/s`, X(best), Y(pw(best)) - 3, Z, {size: 1.6});
    axisLabel(S, 'hover', X(0) + 3, Y(pw(0)) + 2.5, Z, {size: 1.6});
    const dot = S.add(H.sph(1, P.gold)) && S.children[S.children.length - 1];
    const d = H.drone(P.ink); S.add(d);
    const bat = H.battery(10, 2); bat.position.set(-12, 0, 10); S.add(bat);
    axisLabel(S, 'battery', -12, 13, 10, {size: 1.6});
    let soc = 1, ang = 0;
    return dt => {
      const p = pw(v.V);
      dot.position.set(X(v.V), Y(p), Z);
      ang += dt * (0.15 + v.V * 0.06); d.position.set(30 + Math.cos(ang) * 16, 14, 28 + Math.sin(ang) * 8); d.rotation.y = -ang; d.rotation.z = -v.V * 0.008; d.spin(dt);
      soc -= dt * 60 * p / 234000; if (soc <= 0) soc = 1; bat.set(soc);
      out(`Power at ${v.V} m/s: <b>${p.toFixed(0)} W</b> (hover is ${pw(0).toFixed(0)} W)<br>Flight time on a full 234 kJ battery: <b>${(234000 / p / 60).toFixed(1)} min</b>`);
    };
  },
});

CH.push({
  id: 'reliability', group: 'The system', short: 'Reliability', title: 'Reliability, and why a backup helps',
  simple: 'Sometimes a drone breaks down mid-job. Reliability is the chance a job finishes before that happens. Giving each job a second drone makes it much safer: the job is only lost if both break.',
  analogy: 'Like carrying a spare key. Losing one key is annoying; losing both at once is rare.',
  why: 'Reliability is one of the radio-holder election criteria, and Stage 2 picks a primary and a backup for every job.',
  tech: 'Failures follow independent exponential (Poisson) processes for compute (\u03bb) and link (\u03bc). A head\'s availability over its 10 s tenure is exp(\u2212(\u03bb+\u03bc)\u00b710 s). A primary/backup pair succeeds if at least one survives.',
  eq: 'R\u2080 = e^(\u2212\u03bb\u00b7t_exec \u2212 \u03bc\u00b7t_comm)     R_pair = 1 \u2212 (1 \u2212 R_p)(1 \u2212 R_b)',
  see: ['12 pairs of drones. Left one is the primary, right one the backup.', 'Drones fail at random and drop. The link turns red only when both in a pair are down.', 'The chart compares one drone (dark) with a pair (orange-red).'],
  links: [['Exponential distribution (Wikipedia)', 'https://en.wikipedia.org/wiki/Exponential_distribution', 'Beginner'], ['Redundancy in engineering (Wikipedia)', 'https://en.wikipedia.org/wiki/Redundancy_(engineering)', 'Beginner']],
  cam: [25, 55, 95], target: [12, 8, 0], dur: 16,
  build({scene: S, ui, out, v}) {
    const P = H.pal; S.add(H.ground(240));
    ui([{type: 'range', id: 'lam', label: 'Failure rate', min: 0.02, max: 0.3, step: 0.01, value: 0.12, fmt: x => x.toFixed(2) + ' / s', on: () => reset()},
        {type: 'button', label: 'Restart', primary: true, on: () => reset()}]);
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
    S.add(single, pair); axisLabel(S, 'chance still working \u2191', cx0 + 4, 2 + hh + 3, -10, {size: 1.5}); axisLabel(S, 'time \u2192', cx0 + w, 0.5, -10, {size: 1.5});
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
      out(`After ${tt.toFixed(1)} s: <b>${aliveS}/12</b> primaries still working, but <b>${aliveP}/12</b> jobs still safe thanks to backups.<br>Theory: one drone ${(Math.exp(-v.lam * tt) * 100).toFixed(0)}% \u00b7 pair ${((1 - (1 - Math.exp(-v.lam * tt)) ** 2) * 100).toFixed(0)}%`);
    };
  },
});

CH.push({
  id: 'workload', group: 'The system', short: 'Workload & memory', title: 'Workload and free memory',
  simple: 'Workload is how full a drone\'s to-do list is. Memory efficiency is how much free space it has left to hold new jobs. Both change all the time as jobs arrive and finish.',
  analogy: 'Like two cashiers with the same queue of customers: the faster one keeps the line short, the slower one falls behind.',
  why: 'A busy drone with no free memory makes a poor radio holder and a poor choice for the next job.',
  tech: 'WL_j is the total CPU cycles waiting in node j\'s queue (a cost criterion). ME_j combines free RAM and free storage: both capacity and current occupancy, normalised to 8 GB, recomputed every tick from resident tasks.',
  eq: 'WL_j = \u03a3 queued cycles     ME_j = clip([\u03b1(MP_tot \u2212 MP_occ) + \u03b2(MS_tot \u2212 MS_occ)] / 8 GB, 0, 1)',
  see: ['Two drones get exactly the same jobs.', 'The tower under each drone is its queue; each block is one job.', 'The flat bar is memory: dark = used, light = free. The weaker drone (right) falls behind.'],
  links: [['Queueing theory (Wikipedia)', 'https://en.wikipedia.org/wiki/Queueing_theory', 'Beginner']],
  cam: [0, 40, 80], target: [0, 12, 0], dur: 14,
  build({scene: S, ui, out, v}) {
    const P = H.pal; S.add(H.ground(200));
    ui([{type: 'range', id: 'rate', label: 'Jobs arriving', min: 0.2, max: 2.5, step: 0.1, value: 1.1, fmt: x => x.toFixed(1) + ' / s'}]);
    const mk = (x, speed, mem, name, col) => {
      const d = H.drone(col); d.position.set(x, 30, 0); S.add(d);
      axisLabel(S, name, x, 35, 0, {size: 1.8});
      const shelf = H.box(mem * 2, 1.2, 3, P.grid); shelf.position.set(x, 0.6, 8); S.add(shelf);
      const used = H.box(1, 1.3, 3.1, col); S.add(used);
      return {x, d, speed, mem, q: [], used};
    };
    const A = mk(-15, 1.6, 8, 'Tier 1: fast, 8 GB', P.ink), B = mk(15, 0.7, 4, 'Tier 2: slow, 4 GB', P.t2);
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
      out(`<b>Fast drone</b>: ${A.q.length} jobs waiting, workload ${A.wl.toFixed(1)} units, ME ${me(A).toFixed(2)}<br><b>Slow drone</b>: ${B.q.length} jobs waiting, workload ${B.wl.toFixed(1)} units, ME ${me(B).toFixed(2)}`);
    };
  },
});

// ======================= STAGE 1 =======================
CH.push({
  id: 'criteria', group: 'Stage 1 \u00b7 pick the radio holder', short: 'Six criteria', title: 'The six things every drone reports',
  simple: 'To choose a radio holder, every drone reports six numbers about itself. Some are better when high (battery), some are better when low (workload).',
  analogy: 'Like a job application with six boxes to fill in.',
  why: 'The radio holder coordinates everyone, so it should be healthy, fast to respond, not overloaded, and able to stay in the air.',
  tech: 'Five fixed criteria plus energy coverage time: E_res(+), ME(+), R(+), D_ctrl(\u2212), WL(\u2212), ECT(+). Each is scaled to fixed a-priori bounds so scores don\'t depend on which other drones are present.',
  eq: 'x_j = [E_res, ME, R, D_ctrl, WL, ECT]   (+ = higher is better, \u2212 = lower is better)',
  see: ['Each drone has a ring of six coloured bars, one per criterion.', 'The bars change as battery drains and jobs come and go.', 'The colour key is listed below.'],
  links: [['Multiple-criteria decision analysis (Wikipedia)', 'https://en.wikipedia.org/wiki/Multiple-criteria_decision_analysis', 'Beginner']],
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
    out('<div class="key">' + CN.map((n, j) => `<span><i style="background:${CC[j]}"></i>${CK[j]} \u00b7 ${n} ${BEN[j] ? '\u2191' : '\u2193'}</span>`).join('') + '</div>');
    return (dt, t) => ds.forEach(o => {
      o.d.spin(dt);
      o.bars.forEach((b, j) => { const val = clamp(o.vals[j] + Math.sin(t * 0.7 + o.ph + j) * 0.12, 0.05, 1), h = val * 12; b.scale.y = h; b.position.set(b.userData.x, h / 2, b.userData.z); });
    });
  },
});

CH.push({
  id: 'kalman', group: 'Stage 1 \u00b7 pick the radio holder', short: 'Kalman filter', title: 'Kalman filter: smoothing noisy readings',
  simple: 'Sensor readings jump around. The Kalman filter keeps a best guess and nudges it toward each new reading, by just the right amount, without overreacting.',
  analogy: 'A jumpy bathroom scale: you don\'t panic at one odd number. You blend it with what you already believed.',
  why: 'Without smoothing, one noisy reading could make the swarm swap its radio holder for no real reason.',
  tech: 'A scalar Kalman filter runs per node per criterion. Predict: P\u207b = P + Q. Gain K = P\u207b / (P\u207b + R). Update: x\u0302 \u2190 x\u0302 + K(z \u2212 x\u0302), P = (1 \u2212 K)P\u207b. The MEREC weights are smoothed the same way (Q = 1e-4, R = 1e-2).',
  eq: 'K = P\u207b / (P\u207b + R)      x\u0302 \u2190 x\u0302 + K \u00b7 (z \u2212 x\u0302)',
  see: ['Brown dots are the noisy readings, arriving from the right.', 'The thin line is the true value nobody can see directly.', 'The orange-red tube is the filter\'s guess. The gold rod at the right edge is the correction it just made.'],
  links: [['How a Kalman filter works, in pictures', 'https://www.bzarg.com/p/how-a-kalman-filter-works-in-pictures/', 'Beginner'], ['Kalman, A New Approach to Linear Filtering (1960)', 'https://doi.org/10.1115/1.3662552', 'Paper']],
  cam: [6, 24, 100], target: [6, 15, 0], dur: 16,
  build({scene: S, ui, out, v}) {
    const P = H.pal; S.add(H.ground(200));
    ui([{type: 'range', id: 'noise', label: 'Sensor noise', min: 0.5, max: 6, step: 0.5, value: 3},
        {type: 'range', id: 'R', label: 'How little we trust each reading (R)', min: 0.2, max: 40, step: 0.2, value: 6}]);
    const N = 130, dx = 0.62, Q = 0.05;
    const pool = Array.from({length: N}, () => { const m = H.sph(0.38, P.brown); S.add(m); m.visible = false; return m; });
    const zs = [], xs = [], tr = [];
    let xh = 15, Pv = 1, acc = 0, tt = 0, last = {prior: 15, z: 15, k: 0};
    const est = tube([V(-40, 15, 0), V(40, 15, 0)], 0.3, P.mag); S.add(est);
    const truth = H.line([V(-40, 15, 0), V(40, 15, 0)], P.ink, 0.6); S.add(truth);
    const corr = H.rod(0.25, P.gold); S.add(corr); const miss = H.rod(0.08, P.dim); S.add(miss);
    const kBar = H.box(3, 1, 3, P.gold); S.add(kBar); axisLabel(S, 'K (trust in new reading)', 48, 21, 0, {size: 1.4});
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
      out(`Gain <b>K = ${last.k.toFixed(2)}</b>: each new reading moves the guess ${(last.k * 100).toFixed(0)}% of the way toward it.<br>${last.k > 0.5 ? 'High K: follows readings closely, but jittery.' : last.k < 0.15 ? 'Low K: very smooth, but slow to react.' : 'Balanced: smooth and still responsive.'}`);
    };
  },
});

CH.push({
  id: 'merec', group: 'Stage 1 \u00b7 pick the radio holder', short: 'MEREC weights', title: 'MEREC: how much does each factor matter?',
  simple: 'Six factors, but which ones matter most right now? MEREC takes each factor away in turn and measures how much the drones\' overall scores change. A big change means that factor is important.',
  analogy: 'To find the key ingredient in a recipe, cook it once without each ingredient and see which absence you notice most.',
  why: 'The weights come from the data, not from someone\'s guess, and they shift as conditions change.',
  tech: 'Method based on the Removal Effects of Criteria. Normalise the matrix (n = min/x for benefit, x/max for cost), compute each alternative\'s overall performance S_i, recompute with criterion j removed (S\u2032_ij), and set the weight from the total absolute change.',
  eq: 'S_i = ln(1 + \u215fm \u03a3_j |ln n_ij|)     E_j = \u03a3_i |S\u2032_ij \u2212 S_i|     w_j = E_j / \u03a3_k E_k',
  see: ['The grid is 5 drones \u00d7 6 criteria; bar height is the value.', 'One criterion column lifts out. The dark columns on the right are each drone\'s overall score; the orange-red ghosts are the score without that criterion.', 'The bigger the gap, the taller that criterion\'s weight bar grows at the front.'],
  links: [['MEREC paper (Symmetry, 2021)', 'https://doi.org/10.3390/sym13040525', 'Paper'], ['Multiple-criteria decision analysis (Wikipedia)', 'https://en.wikipedia.org/wiki/Multiple-criteria_decision_analysis', 'Beginner']],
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
    axisLabel(S, 'overall score', 23, 1, z0 - 4, {size: 1.4}); axisLabel(S, 'weights', -22, 1, 14, {size: 1.6});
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
    ui([{type: 'button', label: 'New data', primary: true, on: fresh}]);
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
      out(j < m ? `Removing <b style="color:${CC[j]}">${CN[j]}</b>: total change in scores = <b>${(w[j]).toFixed(3)}</b> of all change \u2192 weight ${(w[j] * 100).toFixed(0)}%`
        : 'Final weights: ' + w.map((x, c) => `<b style="color:${CC[c]}">${CK[c]}</b> ${(x * 100).toFixed(0)}%`).join(' \u00b7 '));
    };
  },
});

CH.push({
  id: 'kl', group: 'Stage 1 \u00b7 pick the radio holder', short: 'KL gate', title: 'KL gate: only re-elect when things really changed',
  simple: 'Ranking all drones takes effort. So each period we first ask one cheap question: have the factor weights changed enough to matter? If not, the gate stays shut and we keep the current radio holder.',
  analogy: 'You don\'t re-plan your whole road trip every time one car changes lanes, only when there\'s a real traffic jam.',
  why: 'In the paper the gate stays shut on about 98% of periods at 80 drones, so the expensive ranking step is mostly skipped.',
  tech: 'Because MEREC weights are non-negative and sum to 1, they form a distribution. Kullback\u2013Leibler divergence between this period\'s and last period\'s weights is compared with \u03b8 = 0.05 nats. An unsafe incumbent (failed, or battery under 30%) also opens the gate.',
  eq: 'D_KL(w_k \u2016 w_k\u22121) = \u03a3_n w_n,k \u00b7 ln(w_n,k / w_n,k\u22121)  >  0.05  \u2192  open',
  see: ['Back row: last period\'s weights. Front row: this period\'s.', 'The meter on the left fills with the KL difference; the gold ring is the 0.05 threshold.', 'When it crosses, the doors open and the SPOTIS box lights up to re-rank.'],
  links: [['KL divergence explained (Count Bayesie)', 'https://www.countbayesie.com/blog/2017/5/9/kullback-leibler-divergence-explained', 'Beginner'], ['Kullback\u2013Leibler divergence (Wikipedia)', 'https://en.wikipedia.org/wiki/Kullback%E2%80%93Leibler_divergence', 'Reference']],
  cam: [5, 35, 75], target: [3, 8, 0], dur: 16,
  build({scene: S, ui, out, v}) {
    const P = H.pal; S.add(H.ground(200));
    let big = false;
    ui([{type: 'range', id: 'drift', label: 'How much things change each period', min: 0, max: 0.4, step: 0.02, value: 0.08},
        {type: 'button', label: 'Big change now', primary: true, on: () => big = true}]);
    const prevB = [], nowB = [];
    for (let j = 0; j < 6; j++) {
      prevB.push(S.add(H.box(2.4, 1, 2.4, H.mat(CC[j], {transparent: true, opacity: 0.35}))) && S.children[S.children.length - 1]);
      nowB.push(S.add(H.box(2.4, 1, 2.4, CC[j])) && S.children[S.children.length - 1]);
    }
    axisLabel(S, 'last period', -4, 1, -9, {size: 1.4}); axisLabel(S, 'this period', -4, 1, 9, {size: 1.4});
    const meter = H.cyl(1.6, 1.6, 20, P.ink, {transparent: true, opacity: 0.12}); meter.position.set(-24, 10, 0); S.add(meter);
    const fill = H.cyl(1.3, 1.3, 1, P.mag); S.add(fill);
    const th = new THREE.Mesh(new THREE.TorusGeometry(2, 0.25, 8, 30), H.basic(P.gold)); th.rotation.x = Math.PI / 2; th.position.set(-24, 20 * 0.05 / 0.15, 0); S.add(th);
    axisLabel(S, 'KL', -24, 22.5, 0); axisLabel(S, '0.05', -19.5, th.position.y, 0, {size: 1.3, color: P.gold});
    const box = H.box(8, 8, 8, H.mat(P.ink, {emissive: new THREE.Color(P.mag), emissiveIntensity: 0})); box.position.set(26, 4, 0); S.add(box);
    axisLabel(S, 'SPOTIS re-rank', 26, 11, 0, {size: 1.6});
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
      out(`KL this period: <b>${klv.toFixed(3)}</b> ${klv > 0.05 ? '\u2192 <b>gate open</b>, re-rank' : '\u2192 gate shut, keep the radio holder'}<br>Gate shut on <b>${n ? (shut / n * 100).toFixed(0) : 0}%</b> of ${n} periods so far.`);
    };
  },
});

CH.push({
  id: 'spotis', group: 'Stage 1 \u00b7 pick the radio holder', short: 'SPOTIS', title: 'SPOTIS: distance from the perfect radio holder',
  simple: 'Picture a "perfect radio holder": full battery, never fails, nothing to do. Each drone is scored by how far it is from that perfect point. Shortest distance wins.',
  analogy: 'Like grading every essay against the same fixed answer key, instead of grading on a curve.',
  why: 'Because the scorecard is fixed in advance, a drone joining or leaving never changes how the others compare. That problem is called rank reversal, and SPOTIS avoids it.',
  tech: 'Stable Preference Ordering Towards Ideal Solution. Each criterion has fixed a-priori bounds [min, max]; the ideal is max for benefit criteria and min for cost criteria. The score is a weighted, normalised Manhattan (L1) distance to the ideal. The lowest score wins.',
  eq: 'S_x = \u03a3_n w_n \u00b7 |x\u0302_n \u2212 s*_n| / (max_n \u2212 min_n)       head = argmin_x S_x',
  see: ['The box is the fixed scorecard: three criteria as three directions (only 3 of the 6 so it fits in 3D).', 'The gold star is the perfect radio holder. Each drone walks to it along the three axes; the coloured segments are that drone\'s distance.', 'Change the weights and the segments get thicker or thinner. Add or remove a drone: the others\' scores don\'t move.'],
  links: [['SPOTIS paper (FUSION 2020)', 'https://doi.org/10.1109/FUSION45008.2020.9190347', 'Paper'], ['Rank reversal in decision-making (Wikipedia)', 'https://en.wikipedia.org/wiki/Rank_reversals_in_decision-making', 'Beginner']],
  cam: [55, 45, 60], target: [0, 15, 0], dur: 18,
  build({scene: S, ui, out, v}) {
    const P = H.pal; S.add(H.ground(200));
    const L = 30, o = V(-15, 0, 15);   // x: battery \u2191, y: reliability \u2191, z: workload \u2193 (ideal at back)
    const pos = (e, r, wl) => V(o.x + e * L, o.y + r * L, o.z - (1 - wl) * L);
    const cube = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(L, L, L)), H.lineMat(P.ink, 0.4)); cube.position.set(0, L / 2, 0); S.add(cube);
    const ideal = pos(1, 1, 0);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(2.2), H.mat(P.gold, {emissive: new THREE.Color(P.gold), emissiveIntensity: 0.4})); star.position.copy(ideal); S.add(star);
    axisLabel(S, 'perfect radio holder', ideal.x, ideal.y + 4, ideal.z, {size: 1.6, color: P.gold});
    axisLabel(S, 'battery \u2192', 0, -1 + 1.5, 17, {size: 1.5, color: CC[0]}); axisLabel(S, 'reliability \u2191', -18, L / 2, 15, {size: 1.5, color: CC[2]}); axisLabel(S, 'less workload (toward back)', 22, 1.5, 0, {size: 1.5, color: CC[4]});
    ui([{type: 'range', id: 'wE', label: 'Weight: battery', min: 0, max: 1, step: 0.05, value: 0.4},
        {type: 'range', id: 'wR', label: 'Weight: reliability', min: 0, max: 1, step: 0.05, value: 0.3},
        {type: 'range', id: 'wW', label: 'Weight: workload', min: 0, max: 1, step: 0.05, value: 0.3},
        {type: 'button', label: 'Add a drone', primary: true, on: () => add()},
        {type: 'button', label: 'Remove the winner', on: () => { const b = ranked()[0]; if (b && cands.length > 2) { b.parts.forEach(p => S.remove(p)); cands.splice(cands.indexOf(b), 1); } }}]);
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
      out('Ranking (lower = closer to perfect): ' + rk.map((c, i) => `${i === 0 ? '<b>' : ''}${c.name} ${score(c).toFixed(2)}${i === 0 ? '</b>' : ''}`).join(' \u00b7 '));
    };
  },
});

CH.push({
  id: 'hysteresis', group: 'Stage 1 \u00b7 pick the radio holder', short: 'Hysteresis', title: 'Hysteresis: don\'t swap radio holders over tiny differences',
  simple: 'Changing the radio holder has a cost: everyone has to be told. So a new drone only takes over if it is clearly better, not just a hair better for a moment.',
  analogy: 'Like a thermostat that waits until the room is properly cold before switching the heater on, so it doesn\'t click on and off all day.',
  why: 'Fewer pointless handovers mean less control traffic and steadier service.',
  tech: 'A safe incumbent serves at least one period. A switch proceeds only if the challenger\'s controller-time advantage over the 10 s availability horizon beats the 25 ms LEACH-style setup stall plus the state-broadcast airtime. An unsafe incumbent is replaced regardless. This scene uses a simple score margin to show the same idea.',
  eq: 'switch  \u21d4  (T_ctrl,inc \u2212 T_ctrl,chal) \u00b7 10 s  >  25 ms + T_broadcast     (or incumbent unsafe)',
  see: ['Two lines over time: each drone\'s score (lower is better).', 'The shaded band hangs just below the current radio holder\'s line. A challenger must drop below the band to take over.', 'Gold posts mark handovers. Compare the counts with and without the band.'],
  links: [['Hysteresis (Wikipedia)', 'https://en.wikipedia.org/wiki/Hysteresis', 'Beginner']],
  cam: [0, 30, 85], target: [0, 18, 0], dur: 16,
  build({scene: S, ui, out, v}) {
    const P = H.pal; S.add(H.ground(200));
    ui([{type: 'range', id: 'm', label: 'Required margin', min: 0, max: 0.15, step: 0.01, value: 0.06}]);
    const N = 120, dx = 0.66, Y = s => 4 + s * 60;
    const A = [], B = [], heads = [], posts = [];
    const la = tube([V(-40, 10, 0), V(40, 10, 0)], 0.3, P.mag), lb = tube([V(-40, 12, 0), V(40, 12, 0)], 0.3, P.t2);
    const band = new THREE.Mesh(new THREE.BufferGeometry(), H.basic(P.gold, {transparent: true, opacity: 0.25, side: THREE.DoubleSide}));
    S.add(la, lb, band);
    const da = H.drone(P.mag, 0.7), db = H.drone(P.t2, 0.7); da.position.set(-8, 44, 0); db.position.set(8, 44, 0); S.add(da, db);
    axisLabel(S, 'Drone A', -8, 48, 0, {size: 1.4}); axisLabel(S, 'Drone B', 8, 48, 0, {size: 1.4});
    const crown = new THREE.Mesh(new THREE.TorusGeometry(3, 0.35, 8, 30), H.basic(P.gold)); crown.rotation.x = Math.PI / 2; S.add(crown);
    axisLabel(S, 'score (lower is better) \u2193', -40, 40, 0, {size: 1.3});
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
      out(`Handovers with the margin: <b>${sw}</b> \u00b7 without it: <b>${swNo}</b><br>Current radio holder: <b>Drone ${head ? 'B' : 'A'}</b>`);
    };
  },
});

// ======================= STAGE 2 =======================
CH.push({
  id: 'features', group: 'Stage 2 \u00b7 route each job', short: '18 features', title: 'Describing each drone for this particular job',
  simple: 'For every new job, each drone gets a fresh description of 18 numbers: how charged it is, how busy, how far from the job, how long the job would take there, and so on.',
  analogy: 'Like checking a ride-share app: the same car looks different depending on where you are standing.',
  why: 'A drone that is perfect for a tiny nearby job might be a bad choice for a big job from far away.',
  tech: 'One 18-dimensional row per (task, UAV) pair, standardised by running EMA statistics. Groups: node state (0\u20133), reliability and geometry (4\u20137), delay and slack (8\u201310), energy and queue damage (11\u201313), tier and memory (14\u201315), FODAS anchor signals (16\u201317).',
  eq: 'x_ij \u2208 \u211d\u00b9\u2078 = [node state | geometry | delay & slack | energy | tier & memory | FODAS hints]',
  see: ['The brown cube is a job moving around the area.', 'Each drone has a column of 18 cells. Bright orange-red = high value.', 'Watch the distance and delay cells change as the job moves, while battery cells stay put.'],
  links: [['FODAS paper (FMEC 2024)', 'https://doi.org/10.1109/FMEC62297.2024.10710250', 'Paper']],
  cam: [0, 40, 80], target: [0, 10, 0], dur: 14,
  build({scene: S, out}) {
    const P = H.pal; S.add(H.ground(200));
    const groups = [[0, 4, 'node state'], [4, 8, 'geometry'], [8, 11, 'delay & slack'], [11, 14, 'energy'], [14, 16, 'tier & memory'], [16, 18, 'FODAS hints']];
    const low = new THREE.Color(P.land), high = new THREE.Color(P.mag);
    const ds = [-25, 0, 25].map((x, k) => {
      const d = H.drone(k === 0 ? P.ink : P.t2, 0.8); d.position.set(x, 30, -8); S.add(d);
      const st = {soc: [0.9, 0.5, 0.25][k], q: [0.2, 0.6, 0.1][k], tier: k ? 0.5 : 1, me: [0.8, 0.3, 0.7][k]};
      const cells = []; let y = 1;
      for (let f = 0; f < 18; f++) { if (groups.some(g => g[0] === f && f)) y += 0.6; const c = H.box(2.6, 1.1, 2.6, H.mat(P.land)); c.position.set(x + 5, y, -8); y += 1.25; S.add(c); cells.push(c); }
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
        const f = [o.st.soc, o.st.q, o.st.q * 0.8, o.st.q, 1 - dist * 0.2, dist, up, ex, tot, 1 - tot, clamp(1 - tot, 0, 1), size * (1.3 - o.st.tier * 0.4), o.st.q * size, o.st.q + size * 0.2, o.st.tier, o.st.me, tot < 0.7 ? 1 : 0, 1 - tot];
        o.cells.forEach((c, i) => c.material.color.copy(low).lerp(high, clamp(f[i], 0, 1)));
        H.setRod(o.link, job.position, o.d.position);
      });
      out(`Job size ${(size * 100).toFixed(0)}% of max. Distance and delay cells (geometry, delay & slack groups) change as the job moves; node-state cells don't.`);
    };
  },
});

CH.push({
  id: 'admission', group: 'Stage 2 \u00b7 route each job', short: 'Admission mask', title: 'Admission mask: the bouncer',
  simple: 'Before any clever choosing, rule out the drones that clearly can\'t do the job: too little battery, or too slow to finish before the deadline.',
  analogy: 'A bouncer at the door: only those who meet the rules get in, then you pick among them.',
  why: 'The learning part never wastes a choice on an impossible option, which makes it faster to train and safer to run.',
  tech: 'Physics-guided admission masks candidates whose state of charge is under 30% (primary) or 15% (backup), or whose predicted total delay exceeds the deadline. Masked logits are set to \u2212\u221e before the softmax, followed by a top-3 heuristic pre-filter.',
  eq: 'mask_j = [SoC_j \u2265 0.30] \u2227 [T\u0302_total,ij \u2264 deadline_i]     logit_j \u2190 \u2212\u221e if mask_j = 0',
  see: ['Eight drones line up, each with its battery and predicted delay.', 'Move the deadline slider: drones too slow for it get rejected.', 'Rejected drones sink and turn grey; accepted ones get a green ring and a line to the job.'],
  links: [['Admission control (Wikipedia)', 'https://en.wikipedia.org/wiki/Admission_control', 'Beginner']],
  cam: [0, 35, 75], target: [0, 8, 5], dur: 14,
  build({scene: S, ui, out, v}) {
    const P = H.pal; S.add(H.ground(200));
    ui([{type: 'range', id: 'dl', label: 'Job deadline', min: 20, max: 120, step: 5, value: 70, fmt: x => x + ' ms'}]);
    const socs = [0.85, 0.22, 0.6, 0.95, 0.4, 0.15, 0.7, 0.55], dls = [45, 30, 95, 60, 80, 40, 110, 25];
    const job = H.box(3, 3, 3, P.brown); job.position.set(0, 1.5, 28); S.add(job);
    axisLabel(S, 'new job', 0, 5, 28, {size: 1.5});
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
        o.lbl.set(`${(o.s * 100).toFixed(0)}% \u00b7 ${o.dl} ms${ok ? '' : lowBat ? '\n\u2717 battery' : '\n\u2717 too slow'}`); o.lbl.position.set(o.x, o.y + 4.5, 0);
        o.ring.visible = o.link.visible = ok; o.ring.position.set(o.x, o.y - 1.5, 0); if (ok) H.setRod(o.link, job.position, o.d.position);
      });
      out(`<b>${n} of 8</b> drones allowed in. Rules: battery \u2265 30% and predicted delay \u2264 ${v.dl} ms.`);
    };
  },
});

CH.push({
  id: 'attention', group: 'Stage 2 \u00b7 route each job', short: 'Self-attention', title: 'Self-attention: judge each drone against the others',
  simple: 'Instead of scoring each drone on its own, every drone "looks at" all the others and pulls in the information that matters most. Its description is updated with that context.',
  analogy: 'In a supermarket, a queue of five people looks long until you notice every other queue has ten.',
  why: 'The best choice depends on the whole swarm, not one drone in isolation. Attention also works for any number of drones, in any order.',
  tech: 'A set encoder (Transformer-style, D_MODEL = 128, 8 heads, no positional encoding so it is permutation-invariant). Each candidate forms a query, key and value; attention weights are a softmax of scaled query\u2013key dot products, and the output is the weighted sum of values.',
  eq: 'Attention(Q, K, V) = softmax(QK\u1d40 / \u221ad) \u00b7 V',
  see: ['Six drones in a ring, each with a small vector of 4 bars under it.', 'The focus drone (gold ring) sends lines to the others; thicker line = more attention. Percentages add to 100%.', 'The bars above the focus drone are its new description: a mix of the others, weighted by attention.'],
  links: [['The Illustrated Transformer (Jay Alammar)', 'https://jalammar.github.io/illustrated-transformer/', 'Beginner'], ['Attention Is All You Need (2017)', 'https://arxiv.org/abs/1706.03762', 'Paper'], ['Attention, Learn to Solve Routing Problems! (2019)', 'https://arxiv.org/abs/1803.08475', 'Paper']],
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
    ui([{type: 'button', label: 'Next drone', primary: true, on: () => { focus = (focus + 1) % n; tt = 0; }}]);
    const pulses = [...Array(n)].map(() => { const m = H.sph(0.6, P.mag); S.add(m); return m; });
    return dt => {
      tt += dt; if (tt > 4.5) { tt = 0; focus = (focus + 1) % n; }
      const f = toks[focus];
      const s = toks.map(o => f.q.reduce((a, x, k) => a + x * o.k[k], 0) / Math.sqrt(d)), mx = Math.max(...s);
      const e = s.map(x => Math.exp(x - mx)), z = e.reduce((a, b) => a + b); w = e.map(x => x / z);
      toks.forEach((o, i) => {
        o.dr.spin(dt); o.dr.bodyMat.color.set(i === focus ? P.mag : P.ink);
        o.rod.visible = i !== focus; if (i !== focus) { H.setRod(o.rod, f.p, o.p); o.rod.scale.x = o.rod.scale.z = 0.08 + w[i] * 1.6; }
        o.lbl.set(`${o.name}${i === focus ? ' (focus)' : ''}  ${(w[i] * 100).toFixed(0)}%`); o.lbl.position.copy(o.p).add(V(0, 4, 0));
        const k = (tt * 0.6 + i * 0.1) % 1; pulses[i].visible = i !== focus; pulses[i].position.lerpVectors(o.p, f.p, k); pulses[i].scale.setScalar(0.4 + w[i] * 2.5);
      });
      ring.position.copy(f.p).add(V(0, -2, 0));
      const mix = [...Array(d)].map((_, k) => toks.reduce((a, o, i) => a + w[i] * o.val[k], 0));
      mix.forEach((x, k) => { const h = x * 6; outBars[k].scale.y = h; outBars[k].position.set(f.p.x + (k - 1.5) * 1.7, 17 + h / 2, f.p.z); });
      out(`<b>${f.name}</b> pays most attention to <b>${toks[w.indexOf(Math.max(...w.filter((_, i) => i !== focus)))].name}</b>. Its new description (bars above it) is the attention-weighted mix of everyone's values.`);
    };
  },
});

CH.push({
  id: 'actorcritic', group: 'Stage 2 \u00b7 route each job', short: 'Actor & critic', title: 'Actor and critic: a player and a coach',
  simple: 'Two small neural networks share the job. The actor is the player: it gives each drone a probability and picks a main drone, then a backup. The critic is the coach: it says how good the current situation looks.',
  analogy: 'A chess player makes the moves; a coach watching says "this position looks good" or "you\'re in trouble".',
  why: 'The coach\'s opinion tells the player whether a choice turned out better or worse than expected, which is how it learns.',
  tech: 'Autoregressive actor: \u03c0(primary | s) over admitted candidates, then \u03c0(backup | s, primary) with the primary masked out. Critic: V(s), a scalar estimate of expected return, used as the baseline for advantage estimation.',
  eq: '\u03c0(p, b | s) = \u03c0(p | s) \u00b7 \u03c0(b | s, p)        V(s) \u2248 E[return | s]',
  see: ['Drones on the left feed the network in the middle (dots are neurons, pulses are signals).', 'Top output: the actor\'s probability bars, one per drone. It picks a primary (P), masks it, then picks a backup (B).', 'Bottom output: the critic\'s gauge, how good things look.'],
  links: [['Actor-critic and policy optimisation (Spinning Up)', 'https://spinningup.openai.com/en/latest/spinningup/rl_intro2.html', 'Beginner'], ['Policy gradient algorithms (Lilian Weng)', 'https://lilianweng.github.io/posts/2018-04-08-policy-gradient/', 'Reference']],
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
    axisLabel(S, 'actor: who should do it?', 32, 30, 0, {size: 1.5}); axisLabel(S, 'critic: how good is this?', 32, 11, 0, {size: 1.5});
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
      bars.forEach((o, i) => { const L = Math.max(0.05, p[i] * 22); o.b.scale.x = L; o.b.position.set(o.p.x + 3 + L / 2, o.p.y, 0); o.b.material.color.set(i === prim && tt > 3 ? P.dim : P.mag); o.l.set(i === prim && tt > 3 ? 'masked' : (p[i] * 100).toFixed(0) + '%'); o.l.position.set(o.p.x + 6 + L, o.p.y, 0); });
      drones.forEach((o, i) => { o.d.spin(dt); o.d.bodyMat.color.set(i === prim ? P.mag : i === back ? P.t2 : P.ink); o.l.set(i === prim ? 'P' : i === back ? 'B' : ''); o.l.position.copy(o.d.position).add(V(-4, 0, 0)); });
      const gv = tt > 6 ? val : 0.05; const gh = Math.max(0.1, gv * 8); gFill.scale.y = gh; gFill.position.set(26, gh / 2, 0);
      pulses.forEach(o => { o.k += dt * 1.8; if (o.k >= 1) { o.k = 0; o.e = edges[Math.floor(H.rnd() * edges.length)]; } o.m.position.lerpVectors(o.e[0], o.e[1], o.k); });
      out(tt < 1.5 ? 'Network reads the swarm\u2026' : tt < 3 ? `Actor picks <b>primary U${prim + 1}</b>.` : tt < 6 ? `Primary masked; actor picks <b>backup ${back >= 0 ? 'U' + (back + 1) : '\u2026'}</b>.` : `Critic: this situation is worth <b>${(val * 2 - 0.5).toFixed(2)}</b> (expected future reward).`);
    };
  },
});

CH.push({
  id: 'reward', group: 'Stage 2 \u00b7 route each job', short: 'Reward', title: 'Reward: the score after each job',
  simple: 'After each job finishes, the system gets points: a bonus for finishing on time, a penalty for being late, plus small extras for spare time and small charges for waiting, wasted work and slow uploads.',
  analogy: 'Like a delivery app rating: on time with time to spare earns stars; late, or making the customer wait, loses them.',
  why: 'The reward is the only thing the learner tries to maximise, so it has to describe exactly what "a good choice" means.',
  tech: 'Reward is assembled after the engine classifies the outcome, so it pays for results, not predictions. Slack is clipped to [\u22121, 1]; queue, waste and upload terms are normalised. The waste term makes a doomed dispatch worse than none.',
  eq: 'r = (+2 on time | \u22123 late) + 1.5\u00b7slack \u2212 0.75\u00b7queue \u2212 0.75\u00b7waste \u2212 0.25\u00b7upload',
  see: ['Each coloured block is one part of the reward. Blocks above the sheet add points; blocks below take them away.', 'The gold bar is the total.', 'Flip on-time/late and drag the sliders to see how each part moves the total.'],
  links: [['Key concepts in RL (Spinning Up)', 'https://spinningup.openai.com/en/latest/spinningup/rl_intro.html', 'Beginner']],
  cam: [30, 20, 55], target: [0, 0, 0], dur: 14,
  build({scene: S, ui, out, v}) {
    const P = H.pal;
    let onTime = true;
    ui([{type: 'button', label: 'Toggle on time / late', primary: true, on: () => onTime = !onTime},
        {type: 'range', id: 'slack', label: 'Spare time (slack)', min: -1, max: 1, step: 0.05, value: 0.4},
        {type: 'range', id: 'queue', label: 'Time spent waiting in queue', min: 0, max: 1, step: 0.05, value: 0.3},
        {type: 'range', id: 'waste', label: 'Wasted work', min: 0, max: 1, step: 0.05, value: 0},
        {type: 'range', id: 'up', label: 'Upload delay', min: 0, max: 1, step: 0.05, value: 0.3}]);
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), H.basic(P.ink, {transparent: true, opacity: 0.08, side: THREE.DoubleSide})); sheet.rotation.x = -Math.PI / 2; S.add(sheet);
    const names = ['on time / late', 'slack', 'queue', 'waste', 'upload'], cols = [P.good, CC[1], CC[3], CC[4], CC[2]];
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
      tl.set(`total ${tot >= 0 ? '+' : ''}${tot.toFixed(2)}`); tl.position.set(12, total.position.y, 0);
      out(`r = ${terms.map(x => (x >= 0 ? '+' : '') + x.toFixed(2)).join(' ')} = <b>${tot.toFixed(2)}</b>`);
    };
  },
});

CH.push({
  id: 'gae', group: 'Stage 2 \u00b7 route each job', short: 'Advantage (GAE)', title: 'Advantage: better or worse than the coach expected?',
  simple: 'After each choice, we ask: did things go better or worse than the coach (critic) predicted? We look a few steps ahead, trusting nearer steps more than distant ones.',
  analogy: 'You expected a B on a test and got an A: that surprise, not the grade itself, tells you what worked.',
  why: 'Learning from surprises is much steadier than learning from raw scores, which are noisy.',
  tech: 'Generalised Advantage Estimation. The one-step surprise (TD error) is \u03b4_t = r_t + \u03b3V(s_t+1) \u2212 V(s_t). The advantage is an exponentially weighted sum of future TD errors with decay \u03b3\u03bb. Here \u03b3 = 0.99 and \u03bb = 0.95.',
  eq: '\u03b4_t = r_t + \u03b3\u00b7V(s_t+1) \u2212 V(s_t)        A_t = \u03a3_k (\u03b3\u03bb)^k \u00b7 \u03b4_t+k',
  see: ['Ten steps of one episode, left to right.', 'Back row: reward at each step (green up, red down). Gold beads: the critic\'s prediction V.', 'Middle row: the surprises \u03b4. The highlighted step gathers future surprises (fading with distance) into its advantage in the front row.'],
  links: [['GAE paper (Schulman et al., 2015)', 'https://arxiv.org/abs/1506.02438', 'Paper'], ['PPO with GAE (Spinning Up)', 'https://spinningup.openai.com/en/latest/algorithms/ppo.html', 'Beginner']],
  cam: [5, 35, 70], target: [0, 4, 4], dur: 18,
  build({scene: S, ui, out, v}) {
    const P = H.pal;
    S.add(H.at(new THREE.Mesh(new THREE.PlaneGeometry(70, 40), H.basic(P.ink, {transparent: true, opacity: 0.06, side: THREE.DoubleSide})), 0, 0, 4)).children;
    S.children[S.children.length - 1].rotation.x = -Math.PI / 2;
    ui([{type: 'range', id: 'lam', label: '\u03bb: how far ahead to look', min: 0, max: 1, step: 0.05, value: 0.95},
        {type: 'button', label: 'New episode', primary: true, on: () => fresh()}]);
    const T = 10, g = 0.99, X = i => (i - 4.5) * 6.2;
    const rB = [], dB = [], aB = [], vS = [];
    for (let i = 0; i < T; i++) { rB.push(S.add(H.box(3, 1, 3, P.good)) && S.children[S.children.length - 1]); dB.push(S.add(H.box(3, 1, 3, H.mat(CC[2], {transparent: true}))) && S.children[S.children.length - 1]); aB.push(S.add(H.box(3, 1, 3, P.mag)) && S.children[S.children.length - 1]); vS.push(S.add(H.sph(0.8, P.gold)) && S.children[S.children.length - 1]); }
    const vLine = H.line([V(0, 0, 0), V(1, 0, 0)], P.gold); S.add(vLine);
    axisLabel(S, 'reward r', -38, 1, -6, {size: 1.3}); axisLabel(S, 'surprise \u03b4', -38, 1, 4, {size: 1.3}); axisLabel(S, 'advantage A', -38, 1, 14, {size: 1.3});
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
      out(`Step ${focus + 1}: advantage <b>${A[focus] >= 0 ? '+' : ''}${A[focus].toFixed(2)}</b> \u2192 this choice turned out ${A[focus] >= 0 ? '<b>better</b>' : '<b>worse</b>'} than the critic expected.<br>Weight on a surprise 3 steps later: (\u03b3\u03bb)\u00b3 = ${((g * v.lam) ** 3).toFixed(2)}`);
    };
  },
});

CH.push({
  id: 'ppo', group: 'Stage 2 \u00b7 route each job', short: 'PPO', title: 'PPO: learn in small, safe steps',
  simple: 'When a choice turned out well, the learner makes it a bit more likely next time. PPO puts a speed limit on that: once a choice has become about 20% more (or less) likely than before, it stops pushing further in this round.',
  analogy: 'Don\'t rewrite your whole game plan after one lucky win. Adjust a little, play again, adjust again.',
  why: 'Big jumps can wreck a policy that was working. Small capped steps keep training stable.',
  tech: 'Proximal Policy Optimization maximises a clipped surrogate. r = \u03c0_new(a|s) / \u03c0_old(a|s). With A > 0 the objective is flat once r > 1 + \u03b5; with A < 0 once r < 1 \u2212 \u03b5, so the gradient vanishes outside the trust region. \u03b5 = 0.2 here.',
  eq: 'L = min( r\u00b7A ,  clip(r, 1\u2212\u03b5, 1+\u03b5)\u00b7A )',
  see: ['The surface is the PPO objective. Across: how much more likely the action became (r). Depth: how good it was (A). Height: the objective.', 'Sloped (blue) areas still push; flat (brown) areas are where clipping stops the push.', 'The two balls are updates: one for a good action (rolls right), one for a bad action (rolls left). Both stop at the clip line.'],
  links: [['PPO explained (Spinning Up)', 'https://spinningup.openai.com/en/latest/algorithms/ppo.html', 'Beginner'], ['Proximal Policy Optimization Algorithms (2017)', 'https://arxiv.org/abs/1707.06347', 'Paper']],
  cam: [30, 40, 60], target: [0, 8, 0], dur: 18,
  build({scene: S, ui, out, v}) {
    const P = H.pal;
    ui([{type: 'range', id: 'eps', label: '\u03b5 (clip range)', min: 0.05, max: 0.5, step: 0.05, value: 0.2, on: () => rebuild()}]);
    const W = 40, D = 30, X = r => (r - 1) * W / 2, Z = a => -a * D / 2, Y = L => 8 + L * 6;
    const Lf = (r, a, e) => Math.min(r * a, clamp(r, 1 - e, 1 + e) * a);
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.9})); S.add(mesh);
    const lines = [H.rod(0.15, P.gold), H.rod(0.15, P.gold)]; lines.forEach(l => S.add(l));
    axisLabel(S, 'r = new / old probability \u2192', 6, 1, D / 2 + 4, {size: 1.4}); axisLabel(S, 'good action (A > 0)', -W / 2 - 6, Y(0.8), Z(0.9), {size: 1.3}); axisLabel(S, 'bad action (A < 0)', -W / 2 - 6, Y(-0.5), Z(-0.9), {size: 1.3});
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
      out(`Good action: probability \u00d7${rg.toFixed(2)}${rg >= 1 + e ? ' \u2192 <b>clipped</b>, no more push this round' : ' \u2192 still being pushed up'}<br>Bad action: probability \u00d7${rb.toFixed(2)}${rb <= 1 - e ? ' \u2192 <b>clipped</b>' : ' \u2192 still being pushed down'}`);
    };
  },
});

CH.push({
  id: 'bc', group: 'Stage 2 \u00b7 route each job', short: 'Behaviour cloning', title: 'Behaviour cloning: copy a teacher first, then practise',
  simple: 'Learning from zero is slow and makes many bad choices at the start. So the learner first copies an existing method\'s choices (the teacher), then improves on its own with PPO practice.',
  analogy: 'Watching a driving instructor for a few lessons before taking the wheel yourself.',
  why: 'It starts from a sensible policy instead of random guessing, so training is faster and the early behaviour is safe.',
  tech: 'Supervised pre-training on 4,000 FODAS-style (state, action) examples (cross-entropy on the teacher\'s choice), then PPO fine-tuning in the simulator. The two FODAS anchor features in the 18-feature row give cloning something to imitate.',
  eq: 'Phase 1: minimise \u2212log \u03c0(a_FODAS | s)        Phase 2: PPO on the clipped objective',
  see: ['The orange-red line is the learner\'s skill over training time. The brown line is the teacher (FODAS).', 'Phase 1: the student drone mirrors the teacher drone\'s moves and the line climbs toward the teacher.', 'Phase 2: the student flies its own path, learning from rewards. The curve shape is illustrative, not measured.'],
  links: [['Imitation learning (Wikipedia)', 'https://en.wikipedia.org/wiki/Imitation_learning', 'Beginner'], ['FODAS paper (FMEC 2024)', 'https://doi.org/10.1109/FMEC62297.2024.10710250', 'Paper']],
  cam: [0, 30, 80], target: [0, 14, 0], dur: 16,
  build({scene: S, out}) {
    const P = H.pal; S.add(H.ground(200));
    const X = k => -35 + k * 70, Y = s => 2 + s * 1.6, teach = 12;
    S.add(H.line([V(X(0), Y(teach), 0), V(X(1), Y(teach), 0)], P.brown)); axisLabel(S, 'teacher (FODAS)', X(1) + 2, Y(teach) + 1.5, 0, {size: 1.4, color: P.brown});
    S.add(H.at(H.box(0.3, 30, 0.3, P.grid), X(0.4), 15, 0)); axisLabel(S, 'copying \u2190 | \u2192 practising', X(0.4), 32, 0, {size: 1.4});
    const curve = tube([V(X(0), Y(1), 0), V(X(0.01), Y(1), 0)], 0.35, P.mag); S.add(curve);
    const dot = H.sph(0.8, P.gold); S.add(dot);
    const T = H.drone(P.brown, 0.7), St = H.drone(P.mag, 0.7); S.add(T, St);
    const pts = []; let k = 0;
    const skill = k => k < 0.4 ? 1 + (teach - 1) * (1 - Math.exp(-k * 9)) : teach - 0.4 + 4.5 * (1 - Math.exp(-(k - 0.4) * 4)) + Math.sin(k * 60) * 0.35;
    return (dt, t) => {
      k += dt / 14; if (k > 1.15) { k = 0; pts.length = 0; }
      const kk = Math.min(k, 1);
      if (k <= 1) { pts.push(V(X(kk), Y(skill(kk)), 0)); if (pts.length > 2) setTube(curve, pts, 0.35); }
      dot.position.set(X(kk), Y(skill(kk)), 0);
      const tp = V(-12 + Math.cos(t * 1.2) * 6, 40 + Math.sin(t * 2.4) * 2, -15 + Math.sin(t * 1.2) * 6);
      T.position.copy(tp); T.spin(dt);
      if (kk < 0.4) St.position.set(tp.x + 24, tp.y, tp.z); else St.position.set(12 + Math.cos(t * 0.9) * 8, 40 + Math.sin(t * 1.7) * 3, -15 + Math.sin(t * 1.4) * 5);
      St.spin(dt);
      out(kk < 0.4 ? '<b>Phase 1, behaviour cloning:</b> the student copies the teacher\'s choices.' : '<b>Phase 2, PPO practice:</b> the student learns from its own rewards.');
    };
  },
});

CH.push({
  id: 'backup', group: 'Stage 2 \u00b7 route each job', short: 'Cold backup', title: 'Cold backup: a substitute on the bench',
  simple: 'Every job has a backup drone, but the backup does nothing unless the main drone fails. Only then does the job get sent to it.',
  analogy: 'A substitute player who sits on the bench and only comes on if someone is injured.',
  why: 'No duplicate work and no wasted battery in the normal case, with a safety net when something breaks.',
  tech: 'Failure-triggered (cold) standby: the actor\'s backup is reserved but idle. If the primary fails before completion, the task is re-dispatched to the backup and restarts there, paying a second upload and full execution.',
  eq: 'success \u21d0 primary completes  \u2228  (primary fails \u2227 backup completes)',
  see: ['The main drone (dark) works on the job; the bar under it is progress.', 'The backup (right) is dim and its rotors idle.', 'Press "Fail the main drone": it drops, the job is re-sent from the device, and the backup wakes up and starts over.'],
  links: [['Redundancy in engineering (Wikipedia)', 'https://en.wikipedia.org/wiki/Redundancy_(engineering)', 'Beginner']],
  cam: [0, 30, 70], target: [0, 10, 5], dur: 16,
  build({scene: S, ui, out}) {
    const P = H.pal; S.add(H.ground(200));
    const dev = V(0, 1, 25); S.add(H.at(H.box(2.4, 2, 2.4, P.brown), 0, 1, 25)); axisLabel(S, 'device', 0, 4.5, 25, {size: 1.4});
    const pri = H.drone(P.ink), bak = H.drone(P.dim); S.add(pri, bak);
    const pl = H.label('main', {size: 1.4}), bl = H.label('backup (idle)', {size: 1.4}); S.add(pl, bl);
    const prog = H.box(1, 0.8, 1.2, P.good); S.add(prog);
    const F = flights(S);
    let state = 'run', p = 0, onB = false, cycle = 0;
    const reset = () => { state = 'send'; p = 0; onB = false; pri.rotation.z = 0; pri.position.set(-14, 16, 0); F.add(dev.clone(), pri, 1, H.sph(1, P.mag), 6, () => state = 'run'); };
    const fail = () => { if (state !== 'run' || onB) return; state = 'fail'; F.add(dev.clone(), bak, 1.2, H.sph(1, P.mag), 8, () => { state = 'run'; onB = true; p = 0; }); };
    ui([{type: 'button', label: 'Fail the main drone', primary: true, on: fail}]);
    reset();
    return dt => {
      F.update(dt);
      if (!(state === 'fail' || (onB && state !== 'send'))) pri.position.set(-14, 16, 0);
      if (state === 'fail' || onB) fall(pri, dt, 1); else pri.spin(dt);
      bak.position.set(14, 16, 0); bak.spin(dt, onB ? 1 : 0.15); bak.bodyMat.color.set(onB ? P.t2 : P.dim);
      pri.bodyMat.color.set(state === 'fail' || onB ? P.dim : P.ink);
      bl.set(onB ? 'backup (took over)' : 'backup (idle)'); bl.position.set(14, 21, 0); pl.set(state === 'fail' || onB ? 'main (failed)' : 'main'); pl.position.set(pri.position.x, pri.position.y + 5, 0);
      if (state === 'run') { p += dt / 5; if (cycle % 2 === 0 && !onB && p > 0.5) fail(); if (p >= 1) { cycle++; reset(); } }
      const host = onB ? bak : pri; const w = Math.max(0.05, Math.min(1, p) * 8);
      prog.scale.x = w; prog.position.set(host.position.x - 4 + w / 2, host.position.y - 3, 0); prog.visible = state === 'run';
      out(state === 'fail' ? 'Main drone failed. Re-sending the job to the backup\u2026' : onB ? `Backup running the job from the start: ${(Math.min(p, 1) * 100).toFixed(0)}%` : `Main drone working: ${(Math.min(p, 1) * 100).toFixed(0)}%. Backup is resting.`);
    };
  },
});
}
