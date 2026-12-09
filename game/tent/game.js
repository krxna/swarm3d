// Fog Head — the console game, v2: one job at a time, no clock while you choose.
// A sensor needs an answer before its deadline. Drones overhead do the computing.
// You stand in for the Fog Head: pick a MAIN drone to compute and a BACKUP in case the main fails.
// Then watch the job play out (slowed down) and see what the real Fog Head's rule would have picked.

export const W = 640, H = 400, JOBS = 5, COST = .25;   // each job uses 25% of a drone's battery
const MAP = { x: 12, y: 40, w: 400, h: 290 };
export const SENSORS = [[.08,.3],[.15,.82],[.3,.55],[.42,.9],[.6,.7],[.75,.88],[.9,.6],[.88,.3],[.22,.2],[.5,.45],[.68,.4],[.35,.25]];
export const HEAD = [.5, .07];                                   // you, the Fog Head
const DETECT = 30;                                       // ms for the sensor to notice no reply and resend to the backup
export const PLAY_RATE = 100;                            // playback: 100 ms of swarm time per real second (10x slower)

const link = (g, d) => { const s = SENSORS[g.job.sensor]; return Math.round(15 + 170 * Math.hypot(d.x - s[0], (d.y - s[1]) * .72)); };
const cpu = d => 40 + 45 * d.load;
export const reply = (g, d) => 2 * link(g, d) + cpu(d);  // data up + compute + answer down
const failAt = (g, d) => link(g, d) + Math.round(cpu(d) / 2);   // a failing main drops out halfway through computing
// Finish time if the main fails and backup b takes over (null: b has no battery either).
export const viaBackup = (g, m, b) => b.bat < COST ? null : failAt(g, m) + DETECT + reply(g, b);
export const parts = (g, d) => ({ radio: 2 * link(g, d), cpu: cpu(d) });

export function newGame(rng = Math.random) {
  const drones = [];
  for (let i = 0; i < 6; i++) drones.push({ id: i, x: 0, y: 0, load: 0, bat: .4 + .6 * rng() });
  const g = { rng, n: 0, drones, results: [], phase: 'pick', main: null, backup: null, plan: null, t: 0 };
  nextJob(g);
  return g;
}

function nextJob(g) {
  const r = g.rng;
  g.n++; g.main = g.backup = null; g.plan = null; g.t = 0; g.phase = 'pick';
  const bats = g.drones.map(d => d.bat);
  do {                                                   // re-roll the rare layout that pushes a deadline past 550 ms
  g.drones.forEach((d, i) => d.bat = bats[i]);
  for (const d of g.drones) {                            // drones drift to new spots and take on other work
    do { d.x = .06 + .88 * r(); d.y = .22 + .72 * r(); } while (g.drones.some(o => o !== d && o.x && Math.hypot(o.x - d.x, o.y - d.y) < .16));
    d.load = Math.floor(r() * 4);
  }
  g.job = { sensor: Math.floor(r() * SENSORS.length), linkLoss: g.n === 3 || g.n === 5, note: '' };
  const order = [...g.drones].sort((a, b) => reply(g, a) - reply(g, b));
  if (g.n === 2 || (g.n > 3 && r() < .5)) {                 // the fastest drone is nearly flat: a trap
    order[0].bat = .15; g.job.note = `D${order[0].id + 1} JUST GOT BACK FROM PATROL. ITS BATTERY IS LOW`;
  }
  const ok = order.filter(d => d.bat >= COST);
  g.job.deadline = g.job.linkLoss   // link-loss job: the rule's pick still makes it via a fast backup; a slow backup won't
    ? Math.ceil((failAt(g, ok[0]) + DETECT + reply(g, ok[1])) / 10) * 10
    : Math.max(Math.ceil((reply(g, ok[1] ?? order[1]) + 20) / 10) * 10, 220 + Math.floor(r() * 9) * 20);
  } while (g.job.deadline > 550);
  g.log = g.n === 1 ? 'CHOOSE A MAIN DRONE WITH A FAST REPLY AND ENOUGH BATTERY' : 'CHOOSE A MAIN DRONE';
}

// The Fog Head's own rule: fastest drone with enough battery as main, next fastest as backup.
export function fogPick(g) {
  const ok = g.drones.filter(d => d.bat >= COST).sort((a, b) => reply(g, a) - reply(g, b));
  return [ok[0]?.id, ok[1]?.id];
}

// Plan the job as timed segments (ms): data up, compute, answer down, with failover if the main fails.
export function simulate(g) {
  const m = g.drones[g.main], b = g.drones[g.backup], s = { sensor: g.job.sensor };
  const why = m.bat < COST ? 'BATTERY' : g.job.linkLoss ? 'LINK' : null;
  const segs = [];
  let t = 0;
  const run = (d, half) => {
    const L = link(g, d), C = cpu(d);
    segs.push({ kind: 'up', d: d.id, a: t, b: t += L });
    if (half) { segs.push({ kind: 'cpu', d: d.id, a: t, b: t += Math.round(C / 2) }); return; }
    segs.push({ kind: 'cpu', d: d.id, a: t, b: t += C });
    segs.push({ kind: 'down', d: d.id, a: t, b: t += L });
  };
  run(m, !!why);
  let usedBackup = false, lost = false;
  if (why) {
    segs.push({ kind: 'fail', d: m.id, a: t, b: t += DETECT });
    usedBackup = true;
    if (b.bat < COST) { lost = true; segs.push({ kind: 'fail', d: b.id, a: t, b: t += 1 }); }
    else run(b, false);
  }
  return { ...s, segs, why, usedBackup, lost, total: t, onTime: !lost && t <= g.job.deadline };
}

export function pick(g, id) {
  if (g.phase !== 'pick' || !g.drones[id]) return false;
  if (g.main == null) { g.main = id; g.log = 'NOW CHOOSE A BACKUP IN CASE THE FIRST DRONE FAILS'; return true; }
  if (id === g.main) return false;
  g.backup = id; g.plan = simulate(g); g.phase = 'run'; g.t = 0;
  g.log = `S${g.job.sensor + 1} SENDS ITS DATA TO D${g.main + 1}`;
  return true;
}

export function step(g, dt) {
  if (g.phase !== 'run') return;
  g.t += dt * PLAY_RATE;
  const p = g.plan, seg = p.segs.find(s => g.t >= s.a && g.t < s.b);
  if (seg) g.log = {
    up: `S${p.sensor + 1} SENDS ITS DATA TO D${seg.d + 1}`, cpu: `D${seg.d + 1} COMPUTES THE ANSWER`, down: `D${seg.d + 1} SENDS THE ANSWER BACK`,
    fail: seg.d === g.main ? `D${seg.d + 1} ${p.why === 'BATTERY' ? 'RAN OUT OF BATTERY' : 'LOST ITS RADIO LINK'}. SWITCHING TO BACKUP D${g.backup + 1}` : `BACKUP D${seg.d + 1} DOESN’T HAVE ENOUGH BATTERY EITHER`,
  }[seg.kind];
  if (g.t >= p.total) finish(g);
}

function finish(g) {
  const p = g.plan, m = g.drones[g.main], b = g.drones[g.backup];
  const [fm, fb] = fogPick(g);
  g.results.push({ onTime: p.onTime, matched: fm === g.main && fb === g.backup, swapped: fm === g.backup && fb === g.main,
    fog: [fm, fb], total: p.total, why: p.why, lost: p.lost });
  for (const d of g.drones) d.bat = Math.min(1, d.bat + .1);           // everyone recharges a little
  m.bat = p.why === 'BATTERY' ? 0 : Math.max(0, m.bat - .1 - (p.why ? COST / 2 : COST));
  if (p.usedBackup && !p.lost) b.bat = Math.max(0, b.bat - .1 - COST);
  g.t = p.total; g.phase = 'result';
  g.log = 'TAP FOR THE NEXT JOB';
}

// Skip the rest of the playback.
export function skip(g) { if (g.phase === 'run') { g.t = g.plan.total; finish(g); } }

// Plain-words result of the last job: [headline, what happened, what the Fog Head's rule picks].
export function explain(g) {
  const r = g.results.at(-1), p = g.plan, M = `D${g.main + 1}`, B = `D${g.backup + 1}`;
  const head = r.lost ? '\u2715 NO ANSWER: BOTH DRONES FAILED' : r.onTime ? `\u2713 ANSWERED IN ${r.total} ms` : `\u2715 TOO LATE: ${r.total} ms (DEADLINE ${g.job.deadline})`;
  let what = '';
  if (p.why) {
    const tf = p.segs.find(s => s.kind === 'fail').a;
    what = `${M} ${p.why === 'BATTERY' ? 'RAN OUT OF BATTERY' : 'LOST ITS RADIO LINK'} AFTER ${tf} ms. THE SWITCH TOOK ${DETECT} ms, ` +
      (p.lost ? `AND BACKUP ${B} DIDN’T HAVE ENOUGH BATTERY EITHER.` : `AND BACKUP ${B} NEEDED ANOTHER ${reply(g, g.drones[g.backup])} ms.`) +
      (p.why === 'LINK' ? ' THAT LINK FAILURE WAS UNPREDICTABLE. THAT’S WHY WE CHOOSE A BACKUP IN ADVANCE, AND WHY IT NEEDS TO BE FAST TOO.' : '') +
      ' ' + otherBackup(g, r.onTime);
  } else what = `${M} SENT THE ANSWER BACK ON ITS OWN. BACKUP ${B} WASN’T NEEDED.`;
  what += ' DRONES THAT DIDN’T WORK ON THIS JOB RECOVERED 10% BATTERY (A GAME SIMPLIFICATION).';
  const verdict = r.matched ? 'SAME PICKS AS YOU.' : r.swapped ? 'SAME DRONES, OPPOSITE ROLES.' : r.onTime ? 'YOUR PICKS WORKED TOO.' : 'DIFFERENT PICKS THIS TIME.';
  const fog = `A SIMPLE RULE WOULD PICK D${r.fog[0] + 1} AS MAIN AND D${r.fog[1] + 1} AS BACKUP (THE FASTEST DRONE WITH ENOUGH BATTERY, FOLLOWED BY THE NEXT FASTEST ELIGIBLE DRONE). ${verdict}`;
  return [head, what, fog];
}

// What a different backup would have done on this failover job.
function otherBackup(g, onTime) {
  const m = g.drones[g.main], dl = g.job.deadline;
  const others = g.drones.filter(d => d !== m && d.id !== g.backup);
  const alts = others.map(d => ({ d, t: viaBackup(g, m, d) })).filter(a => a.t != null).sort((a, b) => a.t - b.t);
  if (onTime) {
    const w = alts.at(-1), flat = others.find(d => d.bat < COST);
    return w?.t > dl ? `WITH D${w.d.id + 1} AS BACKUP IT WOULD HAVE TAKEN ${w.t} ms: TOO LATE.`
      : flat ? `WITH D${flat.id + 1} AS BACKUP (${Math.round(flat.bat * 100)}% BATTERY) THERE WOULD HAVE BEEN NO ANSWER AT ALL.` : '';
  }
  if (!alts.length) return '';
  const best = alts[0];
  return best.t <= dl ? `WITH D${best.d.id + 1} AS BACKUP IT WOULD HAVE ARRIVED IN ${best.t} ms: ON TIME.`
    : `NO BACKUP COULD HAVE MADE THE DEADLINE. EVEN D${best.d.id + 1} WOULD HAVE NEEDED ${best.t} ms.`;
}

export function next(g) {
  if (g.phase !== 'result') return;
  if (g.n >= JOBS) g.phase = 'end'; else nextJob(g);
}

// Canvas pixel -> drone id under it (map dot or table row), or null.
export function hit(g, px, py) {
  for (const d of g.drones) { const [x, y] = toPx([d.x, d.y]); if (Math.hypot(px - x, py - y) < 18) return d.id; }
  if (px > 424 && py > 62 && py < 62 + 6 * 44) return Math.floor((py - 62) / 44);
  return null;
}

// ---------- drawing ----------
const toPx = ([x, y]) => [MAP.x + x * MAP.w, MAP.y + y * MAP.h];
const AMB = '#ffb347', DIM = 'rgba(255,179,71,.45)', FAINT = 'rgba(255,179,71,.14)', RED = '#ff5a3c', BLUE = '#7cc4ff', BG = '#120c05';
const font = (w, s) => `${w} ${s}px ui-monospace,Menlo,monospace`;
const lerp = (a, b, k) => a + (b - a) * k;

export function draw(ctx, g, mode) {
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H); ctx.textBaseline = 'middle';
  if (mode === 'title') return title(ctx);
  if (g.phase === 'end') return end(ctx, g);
  const sel = new Set([g.main, g.backup]);

  // header
  ctx.textAlign = 'left'; ctx.font = font(700, 15); ctx.fillStyle = AMB; ctx.fillText('FOG HEAD', 14, 20);
  ctx.font = font(500, 13); ctx.fillStyle = DIM;
  ctx.fillText(`JOB ${g.n}/${JOBS}  ON TIME ${g.results.filter(r => r.onTime).length}`, 110, 20);
  ctx.fillStyle = AMB; ctx.fillText(`DEADLINE ${g.job.deadline} ms`, 300, 20);
  ctx.textAlign = 'right'; ctx.fillStyle = DIM; ctx.fillText(g.phase === 'pick' ? 'CLOCK PAUSED' : g.phase === 'run' ? '10\u00d7 SLOWER \u00b7 TAP TO SKIP' : '', 628, 20);

  // map
  ctx.strokeStyle = FAINT; ctx.lineWidth = 1; ctx.strokeRect(MAP.x, MAP.y, MAP.w, MAP.h);
  SENSORS.forEach(s => { const [x, y] = toPx(s); ctx.fillStyle = FAINT; ctx.fillRect(x - 3, y - 3, 6, 6); });
  const [sx, sy] = toPx(SENSORS[g.job.sensor]);
  const pulse = 1 + .25 * Math.sin(performance.now() / 180);
  ctx.strokeStyle = AMB; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, 13 * (g.phase === 'pick' ? pulse : 1), 0, 7); ctx.stroke();
  ctx.fillStyle = AMB; ctx.fillRect(sx - 4, sy - 4, 8, 8);

  // links from the sensor to the chosen drones
  for (const [id, col, dash] of [[g.main, AMB, []], [g.backup, BLUE, [4, 4]]]) if (id != null) {
    const [x, y] = toPx([g.drones[id].x, g.drones[id].y]);
    ctx.strokeStyle = col; ctx.setLineDash(dash); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]);
  }
  // you, the Fog Head
  const [hx, hy] = toPx(HEAD);
  ctx.fillStyle = AMB; ctx.beginPath(); ctx.moveTo(hx, hy - 9); ctx.lineTo(hx + 9, hy + 7); ctx.lineTo(hx - 9, hy + 7); ctx.fill();
  ctx.font = font(600, 10); ctx.textAlign = 'left'; ctx.fillText('FOG HEAD (YOUR SEAT)', hx + 14, hy);

  // drones
  const failed = new Set(g.phase !== 'pick' ? g.plan.segs.filter(s => s.kind === 'fail' && g.t >= s.a).map(s => s.d) : []);
  for (const d of g.drones) {
    const [x, y] = toPx([d.x, d.y]);
    const col = d.id === g.main ? AMB : d.id === g.backup ? BLUE : DIM;
    ctx.strokeStyle = col; ctx.fillStyle = BG; ctx.lineWidth = sel.has(d.id) ? 2.5 : 1.5;
    ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.font = font(700, 11); ctx.textAlign = 'center'; ctx.fillText(d.id + 1, x, y + 1);
    if (failed.has(d.id)) { ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 9, y - 9); ctx.lineTo(x + 9, y + 9); ctx.moveTo(x + 9, y - 9); ctx.lineTo(x - 9, y + 9); ctx.stroke(); }
  }

  // sensor label last, on a backing box, so no drone can cover the deadline
  {
    const right = sx > MAP.x + MAP.w / 2, lx = sx + (right ? -20 : 20), t2 = `NEEDS AN ANSWER IN ${g.job.deadline} ms`;
    ctx.font = font(600, 11); const w = ctx.measureText(t2).width + 10;
    ctx.fillStyle = 'rgba(18,12,5,.88)'; ctx.fillRect(right ? lx - w + 5 : lx - 5, sy - 17, w, 34);
    ctx.textAlign = right ? 'right' : 'left'; ctx.font = font(600, 12); ctx.fillStyle = AMB;
    ctx.fillText(`SENSOR S${g.job.sensor + 1}`, lx, sy - 8);
    ctx.font = font(600, 11); ctx.fillText(t2, lx, sy + 8);
  }

  // the data packet / computing ring during playback
  if (g.phase === 'run') {
    const s = g.plan.segs.find(q => g.t >= q.a && g.t < q.b);
    if (s) {
      const d = g.drones[s.d], [dx, dy] = toPx([d.x, d.y]), k = (g.t - s.a) / (s.b - s.a);
      if (s.kind === 'up' || s.kind === 'down') {
        const [a, b] = s.kind === 'up' ? [[sx, sy], [dx, dy]] : [[dx, dy], [sx, sy]];
        ctx.fillStyle = s.kind === 'up' ? '#fff3dc' : AMB; ctx.fillRect(lerp(a[0], b[0], k) - 5, lerp(a[1], b[1], k) - 5, 10, 10);
        ctx.font = font(600, 10); ctx.textAlign = 'center'; ctx.fillText(s.kind === 'up' ? 'DATA' : 'ANSWER', lerp(a[0], b[0], k), lerp(a[1], b[1], k) - 13);
      } else if (s.kind === 'cpu') {
        ctx.strokeStyle = AMB; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(dx, dy, 17, -Math.PI / 2, -Math.PI / 2 + k * 6.283); ctx.stroke();
      }
    }
  }

  // drone table
  ctx.textAlign = 'left'; ctx.font = font(600, 11); ctx.fillStyle = DIM;
  ctx.fillText('DRONE', 432, 50); ctx.fillText('REPLY ms', 486, 50); ctx.fillText('BATTERY', 552, 50);
  for (const d of g.drones) {
    const y = 62 + d.id * 44, r = reply(g, d), slow = r > g.job.deadline, low = d.bat < COST;
    const col = d.id === g.main ? AMB : d.id === g.backup ? BLUE : null;
    ctx.strokeStyle = col || FAINT; ctx.lineWidth = col ? 2 : 1; ctx.strokeRect(424, y, 204, 40);
    ctx.font = font(700, 14); ctx.fillStyle = col || AMB; ctx.fillText(`D${d.id + 1}`, 432, y + 14);
    ctx.font = font(600, 11); ctx.fillStyle = col || DIM;
    ctx.fillText(d.id === g.main ? 'MAIN' : d.id === g.backup ? 'BACKUP' : '', 432, y + 30);
    ctx.font = font(700, 14); ctx.fillStyle = slow ? RED : AMB; ctx.fillText(`${r} ms`, 486, y + 14);
    const pt = parts(g, d); ctx.font = font(500, 10); ctx.fillStyle = slow ? RED : DIM; ctx.fillText(`${pt.radio}+${pt.cpu}`, 486, y + 30);
    ctx.fillStyle = FAINT; ctx.fillRect(552, y + 9, 66, 9);
    ctx.fillStyle = low ? RED : AMB; ctx.fillRect(552, y + 9, 66 * d.bat, 9);
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(552 + 66 * COST, y + 6, 1, 15);   // the 25% a job needs
    ctx.font = font(500, 10); ctx.fillStyle = low ? RED : DIM; ctx.fillText(low ? `${Math.round(d.bat * 100)}% · TOO LOW` : `${Math.round(d.bat * 100)}%`, 552, y + 30);
  }

  // clock during playback / result
  if (g.phase !== 'pick') {
    const p = g.plan, k = Math.min(1, g.t / Math.max(p.total, g.job.deadline));
    ctx.fillStyle = FAINT; ctx.fillRect(14, 340, 398, 8);
    ctx.fillStyle = g.t > g.job.deadline || p.lost && g.phase === 'result' ? RED : AMB; ctx.fillRect(14, 340, 398 * k, 8);
    const dl = 14 + 398 * g.job.deadline / Math.max(p.total, g.job.deadline);
    ctx.fillStyle = '#fff'; ctx.fillRect(dl, 335, 2, 18);
    ctx.font = font(600, 11); ctx.textAlign = 'left'; ctx.fillStyle = AMB; ctx.fillText(`${Math.round(g.t)} ms`, 14, 360);
    ctx.textAlign = 'center'; ctx.fillStyle = DIM; ctx.fillText(`DEADLINE ${g.job.deadline} ms`, dl, 360);
  }

  // guidance / result
  ctx.textAlign = 'left';
  if (g.phase === 'result') {
    const [hd, what, fog] = explain(g), r = g.results.at(-1);
    ctx.fillStyle = 'rgba(18,12,5,.94)'; ctx.fillRect(14, 196, 398, 134); ctx.strokeStyle = r.onTime ? AMB : RED; ctx.lineWidth = 1.5; ctx.strokeRect(14, 196, 398, 134);
    ctx.font = font(700, 15); ctx.fillStyle = r.onTime ? AMB : RED; ctx.fillText(hd, 24, 214);
    ctx.font = font(500, 11); let y = wrap(ctx, what, 24, 236, 380, 15, '#e8c79a');
    wrap(ctx, fog, 24, y + 6, 380, 15, AMB);
    ctx.textAlign = 'right'; ctx.fillStyle = AMB; ctx.font = font(700, 13); ctx.fillText('TAP \u25b6 NEXT JOB', 628, 384);
  } else {
    ctx.font = font(600, 14); ctx.fillStyle = AMB; ctx.fillText('> ' + g.log, 14, g.phase === 'pick' ? 352 : 382);
    if (g.phase === 'pick') {
      ctx.font = font(500, 11); ctx.fillStyle = DIM;
      ctx.fillText(g.job.note || 'REPLY TIME = RADIO TIME (DISTANCE) + COMPUTE TIME (HOW MUCH WORK THE DRONE HAS).', 14, 374);
      ctx.fillText('EACH JOB USES 25% BATTERY. BELOW THAT, THE DRONE RUNS OUT MID-JOB. TAP A DRONE OR PRESS 1\u20136.', 14, 390);
    }
  }
  scan(ctx);
}

function wrap(ctx, text, x, y, w, lh, col) {
  ctx.fillStyle = col; ctx.textAlign = 'left'; let line = '';
  for (const word of text.split(' ')) {
    if (ctx.measureText(line + word).width > w) { ctx.fillText(line.trim(), x, y); y += lh; line = ''; }
    line += word + ' ';
  }
  if (line.trim()) { ctx.fillText(line.trim(), x, y); y += lh; }
  return y;
}

function title(ctx) {
  ctx.textAlign = 'center'; ctx.fillStyle = AMB; ctx.font = font(700, 42); ctx.fillText('FOG HEAD', W / 2, 70);
  ctx.font = font(500, 14);
  ['SENSORS ON THE GROUND NEED ANSWERS FAST.', 'THE DRONES OVERHEAD CAN DO THE COMPUTING', 'INSTEAD OF A DISTANT CLOUD. THAT’S FOG COMPUTING.',
   'THE FOG HEAD COORDINATES THE SWARM.', 'YOU’RE IN CHARGE: CHOOSE A MAIN DRONE FOR EACH JOB', 'AND A BACKUP IN CASE IT FAILS.', '',
   '5 JOBS. TAKE YOUR TIME.', 'THE CLOCK WAITS UNTIL YOU CHOOSE.']
    .forEach((s, i) => { ctx.fillStyle = i >= 3 && i <= 5 ? AMB : '#e8c79a'; ctx.fillText(s, W / 2, 115 + i * 24); });
  ctx.fillStyle = AMB; ctx.font = font(700, 16); ctx.fillText('▶ TAP TO START', W / 2, 345);
  scan(ctx);
}

function end(ctx, g) {
  const on = g.results.filter(r => r.onTime).length, same = g.results.filter(r => r.matched).length;
  ctx.textAlign = 'center'; ctx.fillStyle = AMB;
  ctx.font = font(700, 30); ctx.fillText(`${on} OF ${JOBS} ANSWERED ON TIME`, W / 2, 110);
  ctx.font = font(500, 14); ctx.fillStyle = '#e8c79a';
  ctx.fillText(`YOU MADE THE SAME PICKS AS THE FOG HEAD’S RULE ${same} OUT OF ${JOBS} TIMES.`, W / 2, 160);
  ctx.font = font(500, 14);
  ['A BACKUP GIVES THE JOB ANOTHER CHANCE, BUT', 'SWITCHING TAKES TIME. THE BACKUP NEEDS TO BE FAST TOO.', '',
   'IN THE ACTUAL SWARM, THE FOG HEAD MAKES THESE', 'DECISIONS AUTOMATICALLY FOR EVERY JOB, IN MILLISECONDS.']
    .forEach((s, i) => ctx.fillText(s, W / 2, 205 + i * 23));
  ctx.fillStyle = AMB; ctx.font = font(700, 15); ctx.fillText('▶ TAP TO PLAY AGAIN', W / 2, 345);
  scan(ctx);
}

function scan(ctx) { ctx.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1); }
