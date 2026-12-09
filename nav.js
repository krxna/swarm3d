// Site chrome around the 3D app: navbar (flashlight + status terminal), the terminal's machine-readable view,
// the ☰ menu sheet, the hero / intro buttons and the end-card links. Talks to core.js only through APP.
// No links here change location.hash: core.js treats every hash change as a route.
{
  const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const app = $('#app'), body = document.body;
  // smooth, eased wheel/trackpad scrolling (Lenis); touch stays native, reduced motion skips it.
  // allowNestedScroll lets the story panels scroll on their own; autoToggle pauses it while body.playing hides overflow.
  // same feel as the abassociates site: duration 1.2 with Lenis's default expo-out ease.
  // Section pager: one wheel/trackpad gesture = glide to the next (or previous) section and stop there, never skipping one.
  // A section taller than the window (short laptop, narrow window) scrolls inside itself first and stops at its edge.
  // A panel that can still scroll that way (story text, concept index) keeps the wheel; momentum is swallowed until it dies down.
  const secs = ['#hero', '#game', '#bridge', '#app'].map(s => $(s));
  const canScroll = (n, dy) => { const o = getComputedStyle(n).overflowY; return (o === 'auto' || o === 'scroll') && (dy > 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : n.scrollTop > 0); };
  let mode = '', quiet = 0, last = 0;  // per gesture: 'free' (scrolling inside a tall section) or 'page' (gliding to a section edge)
  const page = ({deltaY: dy, event: e}) => {
    if (e.type !== 'wheel' || e.ctrlKey || lenis.isStopped || body.classList.contains('overlay')) return true;
    if (e.composedPath().some(n => n instanceof HTMLElement && n !== document.documentElement && n !== body && canScroll(n, dy))) return true;
    e.preventDefault();
    clearTimeout(quiet); quiet = setTimeout(() => mode = '', 200);  // 200ms without wheel input = the gesture is over
    // or: the glide has settled and the deltas jump back up. Momentum only decays, so a rise is a fresh swipe that
    // began before the last one's momentum died; without this, quick repeated swipes are swallowed indefinitely.
    const a = Math.abs(dy); if (mode && !lenis.isScrolling && a > last * 1.5 + 2) mode = ''; last = a;
    if (mode === 'page' || !dy) return false;
    const vh = innerHeight, y = lenis.targetScroll, tops = secs.map(s => s.offsetTop), bots = secs.map(s => s.offsetTop + s.offsetHeight);
    const i = Math.max(0, tops.findLastIndex(t => t <= y + 2)), lo = tops[i], hi = Math.max(lo, bots[i] - vh);  // [lo, hi]: scroll range that shows section i
    if (mode === 'free' || hi > lo + 2 && (dy > 0 ? y < hi - 2 : y > lo + 2)) {
      mode = 'free'; lenis.scrollTo(Math.min(hi, Math.max(lo, y + dy)), {duration: 1.2}); return false;
    }
    mode = 'page';
    const to = dy > 0 ? tops[i + 1] : y > lo + 2 ? lo : i > 0 ? Math.max(tops[i - 1], bots[i - 1] - vh) : null;
    if (to != null) lenis.scrollTo(to, {duration: 1.2, lock: true, force: true});
    return false;
  };
  const lenis = !still && matchMedia('(pointer: fine)').matches && window.Lenis ? new Lenis({autoRaf: true, duration: 1.2, allowNestedScroll: true, autoToggle: true, virtualScroll: d => page(d)}) : null;
  const go = (t, smooth = true) => lenis ? lenis.scrollTo(t, {immediate: !smooth, force: true}) : t === 0 ? scrollTo({top: 0, behavior: still || !smooth ? 'auto' : 'smooth'}) : t.scrollIntoView({behavior: still || !smooth ? 'auto' : 'smooth', block: 'start'});
  const toApp = () => go(app);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  // ---- overlays (menu, machine view): one open at a time; body.overlay tells core.js to ignore arrow keys
  let openEl = null, returnTo = null;
  const open = (box, focus) => { close(); openEl = box; returnTo = document.activeElement; box.classList.add('open'); box.setAttribute('aria-hidden', 'false'); body.classList.add('overlay', box.id + '-open'); setTimeout(() => focus && focus.focus({preventScroll: true}), 300); };
  const close = () => { if (!openEl) return; openEl.classList.remove('open'); openEl.setAttribute('aria-hidden', 'true'); body.classList.remove('overlay', openEl.id + '-open'); openEl = null; returnTo && returnTo.focus({preventScroll: true}); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && openEl) close(); });

  // ---- navigation targets shared by navbar, menu, machine view and footer
  const beat = k => { close(); APP.story(k); toApp(); };
  const concepts = () => { close(); $('#index').hidden = false; };
  const concept = id => { close(); APP.concept(CH.findIndex(c => c.id === id)); toApp(); };
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-beat],[data-concepts],[data-concept],[data-top]'); if (!t) return;
    e.preventDefault();
    if (t.dataset.beat != null) beat(+t.dataset.beat);
    else if (t.dataset.concept) concept(t.dataset.concept);
    else if (t.dataset.concepts != null) concepts();
    else { close(); go(0); }
  });
  $('#toStory').addEventListener('click', toApp);
  $('#toIndex').addEventListener('click', close);
  $('#bridgeHint').onclick = toApp;
  $('#scrollHint').onclick = () => go($('#game'));
  addEventListener('message', e => {
    if (e.source !== $('#game iframe').contentWindow) return;
    if (e.data === 'start-story') { document.body.classList.remove('playing'); beat(0); }
    if (e.data === 'skip-game') go($('#bridge'));
    if (e.data.state) { const on = e.data.state !== 'tent'; if (on) go($('#game'), false); document.body.classList.toggle('playing', on); }
  });

  // ---- which section is on screen (drives the terminal and the active link)
  let where = 'hero';
  const ratios = {};
  const io = new IntersectionObserver(es => { es.forEach(e => ratios[e.target.id] = e.intersectionRatio); where = Object.keys(ratios).sort((a, b) => ratios[b] - ratios[a])[0]; }, {threshold: [0, .25, .5, .75, 1]});
  ['hero', 'game', 'app'].forEach(id => io.observe(document.getElementById(id)));

  // ---- navbar: cursor flashlight + active link
  const bar = $('#bar');
  bar.addEventListener('pointermove', e => { const r = bar.getBoundingClientRect(); bar.style.setProperty('--mx', e.clientX - r.left + 'px'); bar.style.setProperty('--my', e.clientY - r.top + 'px'); });
  bar.addEventListener('pointerleave', () => bar.style.setProperty('--mx', '-999px'));
  const links = [...document.querySelectorAll('#bar .center button')];
  const markActive = s => { const c = s.chapter == null ? s.cur : s.chapter, k = c === 1 ? 1 : c === 2 ? 2 : s.view === 'concept' && c !== 0 ? 3 : 0; links.forEach((a, i) => a.classList.toggle('active', where === 'app' && i === k)); };

  // ---- status terminal: says what the swarm is doing in the part of the page you're looking at
  const BEAT_STATUS = {problem: 'sensors checking in', 'stage-1': 'ranking 80 drones', 'stage-2': 'assigning tasks', failure: 'backup taking over', results: 'checking results'};
  let lastInput = performance.now();
  ['pointermove', 'keydown', 'scroll', 'wheel', 'touchstart'].forEach(ev => addEventListener(ev, () => lastInput = performance.now(), {passive: true}));
  const want = () => {
    const s = APP.state ? APP.state() : {view: 'story', cur: 0, ended: false};
    markActive(s);
    if (openEl === $('#crt')) return ['raw view', 0];
    if (performance.now() - lastInput > 25000) return ['idle', 0];
    if (where === 'hero') return [['fire detected', 1], ['sensors checking in', 1], ['head steady', 0]][Math.floor(performance.now() / 5200) % 3];
    if (where === 'game') return ['you’re the head', 1];
    if (s.ended) return ['fire’s out', 0];
    const b = BEATS[s.chapter == null ? s.cur : s.chapter];
    if (s.view === 'concept') return [(b ? b.id : 'concepts') + ' / ' + CH[s.cur].id, 0]; return [b && BEAT_STATUS[b.id] || 'online', 1];
  };
  {
    const ty = $('#ty'), term = $('#term'), wait = ms => new Promise(r => setTimeout(r, ms));
    (async () => {
      for (;;) {
        const [w, busy] = want();
        if (ty.textContent !== w) {
          if (still) ty.textContent = w;
          else { for (let k = ty.textContent.length; k >= 0; k--) { ty.textContent = ty.textContent.slice(0, k); await wait(20); }
            for (let k = 1; k <= w.length; k++) { ty.textContent = w.slice(0, k); await wait(42); } }
        }
        term.classList.toggle('busy', !!busy);
        await wait(300);
      }
    })();
  }

  // ---- terminal click: the machine-readable view, a plain-text mirror built from the same data as the site
  const crt = $('#crt'), crtBody = $('#crtBody');
  const build = () => {
    const out = [], line = (cls, text) => { const d = el('div', 'ln ' + (cls || ''), text); out.push(d); return d; };
    const rule = t => line('rule', '—— ' + t + ' ');
    const kv = (k, v) => line('kv', k.padEnd(12, '.') + ' ' + v);
    const chip = (text, attrs) => { const b = el('button', 'chip', '[' + text + ']'); Object.assign(b.dataset, attrs); return b; };
    const nav = line('nav'); [['/story', {beat: 0}], ...BEATS.slice(1).map((b, k) => ['/' + b.id, {beat: k + 1}]), ['/concepts', {concepts: ''}]].forEach(([t, a]) => nav.append(chip(t, a)));
    line('title', 'fogswarm :: machine-readable index');
    line('dim', '# plain-text version of the explainer for agents, crawlers and anyone who prefers reading it this way.');
    rule('about');
    kv('name', 'fog swarm');
    kv('paper', 'a unified uav selection and task distribution framework');
    BEATS.filter(b => b.steps).forEach(b => kv(b.short.split(' · ')[0], (b.method ? b.method + ' :: ' : '') + b.steps.map(s => s.name.toLowerCase() + ' (' + s.chip + ')').join(' → ')));
    kv('note', 'scenes, timing and interactive examples are illustrative. research parameters and reported results come from the paper.');
    rule('story');
    BEATS.forEach((b, k) => {
      const h = line('head'); h.append(chip('step ' + (k + 1) + ' · ' + b.short, {beat: k}));
      line('', b.head + ' ' + b.body);
      const c = line('chips'); b.deeper.ids.forEach(id => { const ch = CH.find(x => x.id === id); if (ch) c.append(chip(ch.short, {concept: id})); });
    });
    rule('concepts');
    CH.forEach(c => { const d = line('item', '- '); d.append(chip(c.short, {concept: c.id}), document.createTextNode(' — ' + c.simple)); });
    const p = line('prompt', 'fog-head@swarm:~$ '); p.append(el('i', 'cur'));
    crtBody.replaceChildren(...out);
    // print line by line, like a slow terminal
    out.forEach((d, i) => still ? d.classList.add('on') : setTimeout(() => d.classList.add('on'), Math.min(i, 60) * 18));
  };
  $('#term').onclick = () => { build(); crtBody.scrollTop = 0; open(crt, $('#crtClose')); };
  $('#crtClose').onclick = close;

  // ---- ☰ menu: a glass sheet you can drag to turn and hover to light
  const sheet = $('#sheet');
  $('#sheetNav').replaceChildren(...BEATS.map((b, k) => { const a = el('a', '', b.short); a.href = '#'; a.dataset.beat = k; return a; }), Object.assign(el('a', '', 'All concepts'), {href: '#'}));
  $('#sheetNav').lastChild.dataset.concepts = '';
  let ry = 0, vy = 0, dragging = false, lastX = 0, raf = 0;
  const pose = () => sheet.style.setProperty('--t', `rotateY(${ry}deg) skewY(${Math.max(-6, Math.min(6, vy * -.35))}deg)`);
  const settle = () => { if (dragging) return; vy *= .9; ry += vy; vy += -ry * .035; pose(); if (Math.abs(ry) > .05 || Math.abs(vy) > .05) raf = requestAnimationFrame(settle); else { ry = vy = 0; pose(); } };
  $('#menuBtn').onclick = () => { ry = vy = 0; pose(); open($('#menu'), sheet.querySelector('a')); };
  $('#menuClose').onclick = close;
  sheet.addEventListener('pointerdown', e => { if (e.target.closest('a')) return; dragging = true; lastX = e.clientX; vy = 0; cancelAnimationFrame(raf); sheet.classList.add('drag'); sheet.setPointerCapture(e.pointerId); });
  sheet.addEventListener('pointermove', e => {
    const r = sheet.getBoundingClientRect();
    sheet.style.setProperty('--lx', e.clientX - r.left + 'px'); sheet.style.setProperty('--ly', e.clientY - r.top + 'px'); sheet.style.setProperty('--l', 1);
    if (!dragging) return; vy = (e.clientX - lastX) * .45; lastX = e.clientX; ry = Math.max(-85, Math.min(85, ry + vy)); pose();
  });
  const up = () => { if (!dragging) return; dragging = false; sheet.classList.remove('drag'); if (still) { ry = vy = 0; pose(); } else raf = requestAnimationFrame(settle); };
  sheet.addEventListener('pointerup', up); sheet.addEventListener('pointercancel', up);
  sheet.addEventListener('pointerleave', () => sheet.style.setProperty('--l', 0));

  // ---- the two flyovers: night wildfire in the hero, the same valley at dawn behind the end card
  flyover($('#heroFly')); flyover($('#fly'), 'dawn');

  // ---- a deep link to a beat or concept skips the hero
  const h = location.hash.slice(1);
  if (h && (BEATS.some(b => b.id === h) || CH.some(c => c.id === h))) go(app, false);
}
