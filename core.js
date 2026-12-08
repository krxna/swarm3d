// Shared helpers (H), chapter registry (CH) and the app shell (APP).
const CH = [];
const H = {};
{
  let seed = 7;
  H.reseed = s => { seed = s; };
  H.rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  H.gauss = () => Math.sqrt(-2 * Math.log(H.rnd() + 1e-12)) * Math.cos(2 * Math.PI * H.rnd());
  H.clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  H.lerp = (a, b, k) => a + (b - a) * k;
  H.ease = k => k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
  H.V = (x, y, z) => new THREE.Vector3(x, y, z);

  const PAL = {
    light: {bg: '#f2ede1', land: '#fbf8f0', grid: '#e4dcc8', ink: '#191c17', t2: '#3f6d96', brown: '#8a5a33', mag: '#d4482a', good: '#2f7d4f', bad: '#b8342a', dim: '#9aa09a', gold: '#b88a14', amber: '#f0a43a', bone: '#ece8de', wood: '#4a2f20', brass: '#b8913f'},
    dark: {bg: '#121411', land: '#1b1f1a', grid: '#2b3129', ink: '#e9ebe4', t2: '#86acd2', brown: '#cf9461', mag: '#ff6a45', good: '#5cc48a', bad: '#ff6b5a', dim: '#596059', gold: '#e8b93a', amber: '#ffb347', bone: '#ece8de', wood: '#3a2418', brass: '#c9a24e'},
  };
  H.isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };
  H.setTheme = () => { H.pal = H.isDark() ? PAL.dark : PAL.light; };
  H.setTheme();

  H.mat = (c, o = {}) => new THREE.MeshLambertMaterial({color: c, ...o});
  H.basic = (c, o = {}) => new THREE.MeshBasicMaterial({color: c, ...o});
  H.box = (w, h, d, c, o) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), c instanceof THREE.Material ? c : H.mat(c, o));
  H.sph = (r, c, o) => new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), c instanceof THREE.Material ? c : H.mat(c, o));
  H.cyl = (rt, rb, h, c, o) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 24), c instanceof THREE.Material ? c : H.mat(c, o));
  H.at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  H.lineMat = (c, o = 1) => new THREE.LineBasicMaterial({color: c, transparent: o < 1, opacity: o});
  H.line = (pts, c, o) => new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), H.lineMat(c, o));
  H.setLine = (l, pts) => { l.geometry.dispose(); l.geometry = new THREE.BufferGeometry().setFromPoints(pts); };
  // thick 3D line between two points (cylinder)
  H.rod = (r, c, o) => { const m = H.cyl(r, r, 1, c, o); m.userData.rod = true; return m; };
  H.setRod = (m, a, b) => {
    const d = b.clone().sub(a), len = Math.max(d.length(), 1e-4);
    m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, len, 1);
    m.quaternion.setFromUnitVectors(H.V(0, 1, 0), d.divideScalar(len));
  };

  // text label sprite; .set(text) redraws
  H.label = (text, {size = 2.2, color, bg = null, bold = true} = {}) => {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({map: tex, depthWrite: false, transparent: true}));
    spr.renderOrder = 10;
    spr.set = t => {
      if (t === spr.userData.t) return spr; spr.userData.t = t;
      const fam = getComputedStyle(document.documentElement).getPropertyValue('--label').trim() || 'system-ui', font = `${bold ? 700 : 500} 64px ${fam}, system-ui, sans-serif`;
      g.font = font; const lines = String(t).split('\n');
      const w = Math.ceil(Math.max(...lines.map(l => g.measureText(l).width))) + 36, h = lines.length * 76 + 20;
      c.width = w; c.height = h; g.font = font; g.textBaseline = 'middle';
      if (bg) { g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, w, h, 18); g.fill(); }
      else { g.lineWidth = 12; g.strokeStyle = H.pal.land; lines.forEach((l, i) => g.strokeText(l, 18, 48 + i * 76)); }
      g.fillStyle = color || H.pal.ink; lines.forEach((l, i) => g.fillText(l, 18, 48 + i * 76));
      tex.needsUpdate = true; spr.scale.set(size * w / 76, size * h / 76, 1); return spr;
    };
    return spr.set(text);
  };

  // drone model
  const bodyGeo = new THREE.BoxGeometry(3, 0.9, 3), armGeo = new THREE.BoxGeometry(7, 0.3, 0.4), rotGeo = new THREE.CylinderGeometry(1.4, 1.4, 0.1, 20);
  H.drone = (color, s = 1) => {
    const g = new THREE.Group(), m = H.mat(color);
    g.add(new THREE.Mesh(bodyGeo, m));
    for (const r of [Math.PI / 4, -Math.PI / 4]) { const a = new THREE.Mesh(armGeo, m); a.rotation.y = r; g.add(a); }
    g.rotors = [[2.5, 2.5], [-2.5, 2.5], [2.5, -2.5], [-2.5, -2.5]].map(([x, z]) => {
      const r = new THREE.Mesh(rotGeo, H.basic(H.pal.ink, {transparent: true, opacity: 0.3})); r.position.set(x, 0.5, z); g.add(r); return r; });
    g.bodyMat = m; g.scale.setScalar(s);
    g.spin = (dt, k = 1) => g.rotors.forEach((r, i) => r.rotation.y += (i % 2 ? 1 : -1) * dt * 30 * k);
    return g;
  };
  H.ground = (size = 200, y = 0) => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = H.pal.bg; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = H.pal.grid; g.lineWidth = 2; for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(size / 40, size / 40);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), H.basic('#fff', {map: t})); // unlit: same cream as the page
    m.rotation.x = -Math.PI / 2; m.position.y = y; return m;
  };
  // battery tank: cylinder whose fill level is set(0..1)
  H.battery = (h = 8, r = 1.6) => {
    const g = new THREE.Group();
    const shell = H.cyl(r, r, h, H.pal.ink, {transparent: true, opacity: 0.15}); shell.position.y = h / 2; g.add(shell);
    const fill = H.cyl(r * 0.85, r * 0.85, 1, H.pal.good); g.add(fill);
    const cap = H.cyl(r * 0.4, r * 0.4, 0.5, H.pal.ink); cap.position.y = h + 0.25; g.add(cap);
    g.set = v => { v = H.clamp(v, 0.001, 1); fill.scale.y = h * v; fill.position.y = h * v / 2; fill.material.color.set(v < 0.3 ? H.pal.bad : v < 0.5 ? H.pal.gold : H.pal.good); };
    g.set(1); return g;
  };
  // a row of value bars (HTML-free 3D bar chart). returns {group, set(values)}
  H.bars = (n, {w = 2, gap = 0.8, maxH = 10, color} = {}) => {
    const g = new THREE.Group(), bars = [];
    for (let i = 0; i < n; i++) { const b = H.box(w, 1, w, color || H.pal.brown); b.position.x = (i - (n - 1) / 2) * (w + gap); g.add(b); bars.push(b); }
    g.bars = bars;
    g.set = vals => vals.forEach((v, i) => { const h = Math.max(0.05, v * maxH); bars[i].scale.y = h; bars[i].position.y = h / 2; });
    return g;
  };
  H.arc = (a, b, k, lift = 12) => H.V(0, 0, 0).lerpVectors(a, b, k).add(H.V(0, Math.sin(k * Math.PI) * lift, 0));
}


// ---------------- app shell ----------------
// Two views share one renderer: the 5-beat story (BEATS, scripted camera) and the concept scenes (CH, orbit camera).
const BEATS = [];
const APP = {};
{
  let renderer, camera, controls, view = 'story', cur = -1, built = {}, playing = true, paused = false, ended = false;
  let localT = 0, inView = true;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);
  const camFrom = new THREE.Vector3(), camTo = new THREE.Vector3(), tgFrom = new THREE.Vector3(), tgTo = new THREE.Vector3();
  let camK = 1;
  const seen = new Set();
  const beatOf = id => BEATS.findIndex(b => b.deeper.ids.includes(id));
  // the one linear path: each chapter is its overview beat followed by its concept pages (b.path)
  let SEQ = [];
  const pos = () => SEQ.findIndex(s => view === 'concept' ? s.c === cur : s.c == null && s.b === cur);
  const chapterOf = () => { const p = pos(); return p >= 0 ? SEQ[p].b : view === 'concept' ? beatOf(CH[cur] && CH[cur].id) : cur; };
  const visit = s => s.c == null ? story(s.b) : concept(s.c);
  const go = d => { const p = pos(), n = p + d; if (p < 0) return d > 0 ? visit(SEQ.find(s => s.b === chapterOf() + 1) || SEQ[0]) : visit(SEQ.find(s => s.b === chapterOf())); if (n >= SEQ.length) return end(); visit(SEQ[Math.max(0, n)]); };
  const nameOf = s => !s ? 'Finish' : s.c == null ? BEATS[s.b].short : CH[s.c].short;
  // lesson cards: highlight the chapter, fill = how far through its pages
  const progress = () => {
    const k = chapterOf(), pages = SEQ.filter(s => s.b === k), at = pages.indexOf(SEQ[pos()]);
    document.querySelectorAll('#prog button').forEach((el, j) => { el.setAttribute('aria-current', j === k ? 'step' : 'false'); el.style.setProperty('--f', j < k ? 1 : j > k ? 0 : (at + 1) / pages.length); });
  };
  const stripHTML = (b, now = -1) => (b.steps || []).map((s, k) => `<li data-c="${s.id}" class="${s.pre ? 'pre' : ''}${k < now ? ' on' : ''}${k === now ? ' now' : ''}"><span class="n">${s.pre ? '\u2713' : k + 1}</span><div><b>${s.name}</b><small>${s.note}</small></div><span class="chip">${s.chip}</span></li>`).join('');

  function lights(scene) {
    scene.add(new THREE.HemisphereLight(0xffffff, 0x887766, 0.8));
    const sun = new THREE.DirectionalLight(0xffffff, 0.65); sun.position.set(-60, 160, 80); scene.add(sun);
  }
  function buildConcept(i) {
    const ch = CH[i], scene = new THREE.Scene();
    lights(scene); // transparent: the page's blueprint grid shows through, as in the story
    H.reseed(11 + i * 97);
    const entry = {scene, ui: [], v: {}, out: ''};
    const ctx = {
      scene, v: entry.v, camera: () => camera, canvas: () => renderer.domElement,
      ui: defs => { entry.ui = defs; defs.forEach(d => { if (d.type === 'range') entry.v[d.id] = d.value; }); },
      out: html => { if (dry) return; if (html !== entry.out) { entry.out = html; if (view === 'concept' && cur === i) $('readout').innerHTML = html; } },
    };
    entry.update = ch.build(ctx) || (() => {});
    if (!dry) outline(scene);
    return entry;
  }
  // blueprint look: thin ink edges on solid boxes (fading ones are skipped so no ghost edges linger)
  function outline(scene) {
    const m = H.lineMat(H.pal.ink, 0.35), boxes = [];
    scene.traverse(o => { if (o.isMesh && o.geometry.type === 'BoxGeometry' && !o.material.transparent) boxes.push(o); });
    boxes.forEach(o => o.add(new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry), m)));
  }
  // frame each concept so the whole model is in view: dry-run the scene through its animation once,
  // take the union of everything it draws (minus the floor), then pull the camera back along the
  // scene's own viewing angle until every corner of that box is on screen
  let dry = false;
  const bounds = {};
  function boundsOf(i) {
    if (bounds[i]) return bounds[i];
    dry = true; const e = buildConcept(i); dry = false;
    const box = new THREE.Box3(), b = new THREE.Box3();
    const grow = () => { e.scene.updateMatrixWorld(true); e.scene.traverseVisible(o => {
      const g = o.geometry; if (!g || !(o.isMesh || o.isSprite || o.isLine)) return;
      if (g.type === 'PlaneGeometry' && g.parameters.width >= 100) return;
      if (!g.boundingBox) g.computeBoundingBox();
      b.copy(g.boundingBox).applyMatrix4(o.matrixWorld); if (isFinite(b.min.x) && b.max.x - b.min.x < 2000) box.union(b);
    }); };
    for (let t = 0.25; t <= CH[i].dur; t += 0.25) { e.update(0.25, t); grow(); }
    return bounds[i] = box;
  }
  function frame(i) {
    const box = boundsOf(i), c = box.getCenter(new THREE.Vector3()), ch = CH[i];
    const dir = new THREE.Vector3(...ch.cam).sub(new THREE.Vector3(...(ch.target || [0, 0, 0]))).normalize();
    const pts = [0, 1, 2, 3, 4, 5, 6, 7].map(k => new THREE.Vector3(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z));
    const cam = camera.clone(), p = new THREE.Vector3();
    cam.clearViewOffset(); cam.updateProjectionMatrix();
    const fits = d => { cam.position.copy(c).addScaledVector(dir, d); cam.lookAt(c); cam.updateMatrixWorld();
      return pts.every(q => { p.copy(q).applyMatrix4(cam.matrixWorldInverse); if (p.z > -1) return false; p.copy(q).project(cam); return Math.abs(p.x) < 0.94 && Math.abs(p.y) < 0.9; }); };
    let lo = 1, hi = 4000; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; fits(m) ? hi = m : lo = m; }
    return {pos: c.clone().addScaledVector(dir, hi), target: c};
  }
  // the scripted story cameras were tuned for one screen; scale every move by one factor so the
  // whole board (plinth, base and drones) fits the stage at the current aspect
  let SK = 1;
  function fitStory() {
    const c0 = BEATS[0].cam(0), t = new THREE.Vector3(...c0.t), p0 = new THREE.Vector3(...c0.p), base = p0.distanceTo(t), dir = p0.sub(t).normalize();
    const box = new THREE.Box3(new THREE.Vector3(-128, -74, -128), new THREE.Vector3(128, 50, 128));
    const pts = [0, 1, 2, 3, 4, 5, 6, 7].map(k => new THREE.Vector3(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z));
    const cam = camera.clone(), q = new THREE.Vector3();
    cam.clearViewOffset(); cam.updateProjectionMatrix();
    const fits = d => { cam.position.copy(t).addScaledVector(dir, d); cam.lookAt(t); cam.updateMatrixWorld(); return pts.every(v => { q.copy(v).project(cam); return Math.abs(q.x) < 0.95 && Math.abs(q.y) < 0.93; }); };
    let lo = 50, hi = 3000; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; fits(m) ? hi = m : lo = m; }
    SK = hi / base;
  }
  const storyCam = c => { const t = c.t; camera.position.set(t[0] + (c.p[0] - t[0]) * SK, t[1] + (c.p[1] - t[1]) * SK, t[2] + (c.p[2] - t[2]) * SK); return t; };
  function buildBeat(i) {
    const b = BEATS[i], scene = new THREE.Scene();
    H.reseed(5 + i * 31);
    const entry = {scene, fig: ''};
    const ctx = {scene, fig: html => { if (html !== entry.fig) { entry.fig = html; if (view === 'story' && cur === i) $('bfig').innerHTML = html; } }};
    entry.update = b.build(ctx) || (() => {});
    return entry;
  }
  const get = (v, i) => built[v + i] || (built[v + i] = v === 'story' ? buildBeat(i) : buildConcept(i));

  function renderUI(entry) {
    const box = $('controls');
    box.innerHTML = '';
    box.hidden = !entry.ui.length;
    for (const d of entry.ui) {
      if (d.type === 'range') {
        const wrap = document.createElement('label'); wrap.className = 'rng';
        const top = document.createElement('span'), val = document.createElement('b');
        top.textContent = d.label; const fmt = d.fmt || (x => x);
        val.textContent = fmt(entry.v[d.id]);
        const inp = Object.assign(document.createElement('input'), {type: 'range', min: d.min, max: d.max, step: d.step, value: entry.v[d.id], id: 'r-' + d.id});
        inp.oninput = () => { entry.v[d.id] = +inp.value; val.textContent = fmt(+inp.value); d.on && d.on(+inp.value); };
        top.append(val); wrap.append(top, inp); box.append(wrap);
      } else {
        const b = Object.assign(document.createElement('button'), {textContent: d.label, className: d.primary ? 'go' : ''});
        b.onclick = () => d.on(b); box.append(b);
      }
    }
  }

  function setView(v) {
    view = v; $('app').dataset.view = v;
    $('stageL').textContent = v === 'concept' ? 'Live model' : 'Simulation';
    $('stageR').textContent = v === 'concept' ? 'Drag to turn\u2003\u00b7\u2003Scroll to zoom' : '';
    $('reset').hidden = v !== 'concept';
    controls.enabled = v === "concept";
    APP.resize && APP.resize();
    $('end').hidden = true; ended = false;
  }

  // ---- story ----
  // fast-forward a fresh beat to time T in small steps (used for reduced motion and for jumping)
  function seek(i, T) {
    delete built['story' + i];
    const e = get('story', i);
    for (let t = 0; t < T; t += 1 / 30) e.update(1 / 30, t + 1 / 30);
    localT = T;
  }
  function story(i, fromHash) {
    i = Math.max(0, Math.min(BEATS.length - 1, i));
    setView('story'); cur = i;
    const b = BEATS[i];
    $('bh').textContent = b.head; $('bb').textContent = b.body;
    $('bc').innerHTML = b.clever; $('bc').hidden = !!b.steps; $('deeper').textContent = b.deeper.label; $('deeper').hidden = !(b.path || []).length; $('next').hidden = !$('deeper').hidden;
    $('bfig').innerHTML = '';
    $('stepname').innerHTML = `${String(i + 1).padStart(2, '0')}<span>${b.short}</span>`;
    $('kick').textContent = b.method || ''; $('kick').hidden = !b.method;
    $('strip').hidden = !b.steps;
    $('strip').innerHTML = stripHTML(b);
    seek(i, RM || paused ? b.key : 0);
    $('bfig').innerHTML = built['story' + i].fig;
    APP.resize();
    progress(); $('next').setAttribute('aria-label', 'Next: ' + nameOf(SEQ[pos() + 1]));
    const c = b.cam(localT); controls.target.set(...storyCam(c)); camK = 1;
    if (!fromHash) history.replaceState(null, '', location.hash === '#film' ? '#film' : '#' + b.id);
  }
  function end() {
    ended = true; $('end').hidden = false;
  }

  // ---- concepts ----
  function concept(i, fromHash) {
    i = (i + CH.length) % CH.length;
    const fromStory = view !== 'concept';
    setView('concept'); if (i === cur && !fromStory) return; cur = i;
    const ch = CH[i], entry = get('concept', i), bk = beatOf(ch.id);
    if (!seen.has(ch.id)) { seen.add(ch.id); $('seen').textContent = seen.size; $('seenbar').style.width = (seen.size / CH.length * 100) + '%'; $('toastname').textContent = ch.short; const tt = $('toast'); tt.classList.remove('show'); void tt.offsetWidth; tt.classList.add('show'); }
    $('title').textContent = ch.title;
    $('simple').textContent = ch.simple;
    $('analogy').textContent = ch.analogy || ''; $('analogy').hidden = !ch.analogy;
    $('why').textContent = ch.why;
    $('tech').textContent = ch.tech;
    $('eq').textContent = ch.eq || ''; $('eq').hidden = !ch.eq;
    $('see').innerHTML = ch.see.map(s => `<li>${s}</li>`).join('');
    $('links').innerHTML = ch.links.map(([t, u, kind]) => `<li><a href="${u}" target="_blank" rel="noopener">${t} \u2197</a><span>${kind}</span></li>`).join('');
    $('readout').innerHTML = entry.out;
    $('details').open = false;
    renderUI(entry);
    // chips: the concepts that belong to this beat
    const B = bk >= 0 ? BEATS[bk] : null, si = B && B.steps ? B.steps.findIndex(s => s.id === ch.id) : -1;
    if (si >= 0) $('chips').innerHTML = `<button class="beatname link" data-b="${bk}">\u2190 ${B.short} \u00b7 step ${si + 1} of ${B.steps.length}</button><ol class="crumbs">${B.steps.map((s, k) => `<li data-c="${s.id}" class="${k < si ? 'on' : ''}${k === si ? ' now' : ''}" title="${s.name}">${k === si ? `<b>${s.pre ? '\u2713' : k + 1}</b> ${s.name} \u00b7 <span>${s.chip}</span>` : s.pre ? '\u2713' : k + 1}</li>`).join('')}</ol>`;
    else { const ids = B ? B.deeper.ids : [ch.id]; $('chips').innerHTML = `<button class="beatname link" data-b="${Math.max(0, bk)}">\u2190 ${B ? B.short : ''}</button>` + ids.map(id => { const k = CH.findIndex(c => c.id === id); return `<button data-k="${k}" aria-current="${k === i}">${CH[k].short}</button>`; }).join(''); }
    progress();
    const nx = SEQ[pos() + 1]; $('cnext').innerHTML = pos() < 0 ? 'Back to the path \u2192' : `Next: ${nameOf(nx)} \u2192`;
    $('concept').scrollTop = 0; $('app').scrollIntoView({block: 'start'});
    camFrom.copy(camera.position); tgFrom.copy(controls.target);
    const f = frame(i); camTo.copy(f.pos); tgTo.copy(f.target); camK = fromStory ? 0.999 : 0;
    if (fromStory) { camera.position.copy(camTo); controls.target.copy(tgTo); camK = 1; }
    if (!fromHash) history.replaceState(null, '', '#' + ch.id);
  }

  function route(fromHash) {
    const h = location.hash.slice(1);
    const bi = BEATS.findIndex(b => b.id === h), ci = CH.findIndex(c => c.id === h);
    document.documentElement.classList.toggle('film', h === 'film');
    if (ci >= 0) concept(ci, fromHash);
    else story(bi >= 0 ? bi : 0, fromHash);
  }

  function buildIndex() {
    $('ilist').innerHTML = BEATS.map((b, k) => `<section class="ibeat"><img src="${b.img}" alt="" loading="lazy"><div><h3><button class="link" data-b="${k}">${b.short}</button></h3><p>${b.head}</p><div class="ichips">${b.deeper.ids.map(id => { const c = CH.find(x => x.id === id); return c ? `<button data-c="${id}">${c.short}</button>` : ''; }).join('')}</div></div></section>`).join('');
    $('ilist').onclick = e => {
      const t = e.target.closest('button'); if (!t) return;
      $('index').hidden = true;
      if (t.dataset.b) story(+t.dataset.b); else concept(CH.findIndex(c => c.id === t.dataset.c));
    };
  }

  APP.boot = () => {
    const canvas = $('c');
    renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true});
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    camera = new THREE.PerspectiveCamera(38, 1, 0.5, 4000);
    APP.camera = camera;
    camera.position.set(80, 70, 110);
    controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.49;
    const resize = APP.resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false);
      // decision card on the stage: frame the scene in the part left of the card, let it run on under the card
      const pan = view === 'story' && innerWidth > 800 && $('bfig').querySelector('.pan'), fw = pan ? Math.max(w / 2, $('bfig').getBoundingClientRect().left - canvas.getBoundingClientRect().left - 24) : w;
      camera.aspect = fw / h; if (pan) camera.setViewOffset(fw, h, 0, 0, w, h); else camera.clearViewOffset();
      camera.updateProjectionMatrix(); fitStory(); };
    const ro = new ResizeObserver(() => { resize(); if (view === 'concept' && camK >= 1) { const f = frame(cur); camera.position.copy(f.pos); controls.target.copy(f.target); } }); ro.observe(canvas); resize();
    // the app sits below the hero: hold the story clock and skip rendering while it's off screen
    new IntersectionObserver(([e]) => inView = e.isIntersecting, {threshold: .15}).observe($('app'));
    // tell the reader when a side card has more below
    ['placard', 'concept', 'bfig'].forEach(id => { const el = $(id), chk = () => el.classList.toggle('more', el.scrollHeight - el.scrollTop - el.clientHeight > 4);
      el.addEventListener('scroll', chk, {passive: true}); el.addEventListener('toggle', chk, true); new MutationObserver(chk).observe(el, {childList: true, subtree: true, characterData: true}); new ResizeObserver(chk).observe(el); });
    APP.story = story; APP.concept = concept; APP.state = () => ({view, cur, ended, chapter: chapterOf()});
    SEQ = BEATS.flatMap((b, k) => [{b: k}, ...(b.path || []).map(id => ({b: k, c: CH.findIndex(c => c.id === id)})).filter(s => s.c >= 0)]);

    $('prog').innerHTML = BEATS.map((b, k) => `<button data-k="${k}"><img src="${b.img}" alt=""><span><em>${String(k + 1).padStart(2, '0')}</em>${b.short}</span><i></i></button>`).join('');
    $('total').textContent = CH.length;
    $('strip').onclick = e => { const li = e.target.closest('li'); if (li) concept(CH.findIndex(c => c.id === li.dataset.c)); };
    $('prog').onclick = e => { const b = e.target.closest('button'); if (b) story(+b.dataset.k); };
    $('prev').onclick = () => go(-1);
    $('next').onclick = () => go(1);
    const setPause = p => { paused = p; $('pause').textContent = p ? 'Play' : 'Pause'; $('pause').setAttribute('aria-pressed', p); };
    setPause(RM);
    $('pause').onclick = () => { if (ended) { $('end').hidden = true; ended = false; story(0); setPause(false); return; } setPause(!paused); };
    $('deeper').onclick = () => go(1);
    $('again').onclick = () => { setPause(false); story(0); };
    $('explore').onclick = () => { $('index').hidden = false; };
    $('toStory').onclick = () => { if (view === 'concept') story(Math.max(0, beatOf(CH[cur] && CH[cur].id))); };
    $('toIndex').onclick = () => { $('index').hidden = false; };
    $('closeIndex').onclick = () => { $('index').hidden = true; };
    $('reset').onclick = () => { if (view !== 'concept') return; const f = frame(cur); camFrom.copy(camera.position); tgFrom.copy(controls.target); camTo.copy(f.pos); tgTo.copy(f.target); camK = 0; };
    $('cprev').onclick = () => go(-1); $('cnext').onclick = () => go(1);
    $('chips').onclick = e => { const t = e.target.closest('button,li'); if (!t) return; if (t.dataset.b) story(+t.dataset.b); else if (t.dataset.k) concept(+t.dataset.k); else if (t.dataset.c) concept(CH.findIndex(c => c.id === t.dataset.c)); };
    addEventListener('keydown', e => {
      if (e.target.closest('input')) return;
      if (e.key === 'Escape') $('index').hidden = true;
      if (!inView || document.body.classList.contains('overlay')) return;
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const d = e.key === 'ArrowRight' ? 1 : -1;
      go(d);
    });
    buildIndex();

    const retheme = () => { H.setTheme(); built = {}; const k = cur; cur = -1; view === 'concept' ? concept(k, true) : story(k, true); };
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', retheme);
    const mo = new MutationObserver(retheme); mo.observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
    addEventListener('hashchange', () => route(true));
    route(true);

    let last = performance.now(), t = 0;
    const loop = now => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
      if (!inView) { requestAnimationFrame(loop); return; }
      const e = get(view, cur);
      if (view === 'story') {
        const b = BEATS[cur];
        if (!paused && !ended) {
          localT += dt; e.update(dt, localT);
          if (localT > b.dur) seek(cur, 0);
        }
        camera.lookAt(...storyCam(b.cam(localT)));
        if (b.steps) { const tt = b.cycle ? localT % b.cycle : localT; let k = -1; b.steps.forEach((s, j) => { if (!s.pre && tt >= s.at) k = j; }); document.querySelectorAll('#strip li:not(.pre)').forEach((el, j) => { el.classList.toggle('on', j < k); el.classList.toggle('now', j === k); }); }
      } else {
        if (camK < 1) { camK = Math.min(1, camK + dt / 1.2); const k = H.ease(camK); camera.position.lerpVectors(camFrom, camTo, k); controls.target.lerpVectors(tgFrom, tgTo, k); }
        if (!RM) t += dt;
        e.update(RM ? 0 : dt, t);
        controls.update();
      }
      renderer.render(e.scene, camera);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  };
}
