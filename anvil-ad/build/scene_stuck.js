// ANVIL short: "Why your bench stopped going up" (voice: James)
const WK_A = [80, 80, 77.5, 80, 80, 80, 77.5, 80, 80, 80, 80, 80];        // guesses: stuck
const WK_B = [80, 80, 82.5, 82.5, 82.5, 85, 85, 85, 87.5, 87.5, 90, 90];  // knows: climbs

function build() {
  const end = TL.duration + 5;
  PK = [[0, 0.3], [end, 0.3 + end / 2.4]];
  CAMKEYS = [[0, 'duo'], [T('s_repeat') - 0.15, 'A'], [T('s_climb') - 0.15, 'B'], [T('s_built') - 0.25, 'duo']];
  CAMKEYS.slice(1).forEach(k => cue(k[0], 'whoosh', 0.75));
  cue(0.2, 'pop', 0.7); cue(0.3, 'pop', 0.7);
  cue(T('s_same') + 0.05, 'pop', 0.8);
  for (let w = 2; w <= 12; w++) cue(weekTime(w), 'tick', 0.45);
  cue(WT('s_weeks', 'NINETY'), 'ding');
  cue(WT('s_stuck', 'STUCK'), 'hit', 0.7);
  cue(T('s_diff') + 0.05, 'pop');
  cue(T('s_knows') + 0.1, 'pop', 0.8); cue(T('s_guess') + 0.05, 'pop', 0.8);
  for (let i = 0; i < 4; i++) cue(repeatTime(i), 'tick', 0.7);
  cue(WT('s_repeat', 'SAME'), 'hit', 0.6);
  for (let i = 0; i < 5; i++) cue(climbTime(i), 'pop', 0.65);
  cue(WT('s_climb', 'CLIMBING'), 'ding');
  cue(T('s_built') - 0.3, 'rise', 0.9);
  cue(WT('s_built', 'ANVIL'), 'clang', 0.8);
  cue(WT('s_remember', 'TELLS'), 'ding', 0.9);
  ctaCues();
  CUES.sort((a, b) => a.t - b.t);
}
const weekTime = w => lerp(T('s_weeks'), WT('s_weeks', 'NINETY') + 0.1, (w - 1) / 11);
const repeatTime = i => lerp(T('s_repeat') + 0.15, WT('s_repeat', 'WEIGHTS'), i / 3);
const climbTime = i => lerp(WT('s_climb', 'ADD'), WT('s_climb', 'CLIMBING'), i / 4);

function weekNow(t) { return 1 + 11 * prog(t, T('s_weeks'), WT('s_weeks', 'NINETY') + 0.1); }
function kgAt(arr, w) { return arr[Math.max(0, Math.min(11, Math.floor(w + 1e-6) - 1))]; }
const kgTxt = v => (v % 1 ? v.toFixed(1) : v.toFixed(0)) + ' KG';

function drawChart(t, a) {
  if (a <= 0) return;
  const x0 = 120, x1 = 960, y0 = 610, y1 = 430, lo = 76, hi = 92;
  const X = w => lerp(x0, x1, (w - 1) / 11), Y = v => lerp(y0, y1, (v - lo) / (hi - lo));
  const wNow = weekNow(t);
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(20,21,24,0.85)'; rrect(70, 390, 940, 270, 22); ctx.fill();
  ctx.strokeStyle = '#2A2B31'; ctx.lineWidth = 2; ctx.stroke();
  [80, 85, 90].forEach(v => {
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.beginPath(); ctx.moveTo(x0, Y(v)); ctx.lineTo(x1, Y(v)); ctx.stroke();
    txt(v + '', x0 - 14, Y(v) + 8, { font: '600 22px Barlow', color: C.dim, align: 'right' });
  });
  txt('WEEK ' + Math.floor(wNow), x1, 425, { font: '800 30px BarlowC', color: '#F4F4F2', align: 'right', ls: 1 });
  [[WK_A, '#8E9097', 4], [WK_B, C.blue, 6]].forEach(([arr, col, lw]) => {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let w = 1; w <= wNow + 1e-6; w += 0.05) {
      const i = Math.min(11, Math.floor(w) - 1), f = w - Math.floor(w);
      const v = i < 11 ? lerp(arr[i], arr[i + 1], eInOut(clamp(f * 3))) : arr[11];
      w === 1 ? ctx.moveTo(X(w), Y(v)) : ctx.lineTo(X(w), Y(v));
    }
    ctx.stroke();
    const v = kgAt(arr, wNow);
    circle(X(Math.min(12, wNow)), Y(v), lw + 3, col);
  });
  ctx.restore();
}

function render(t) {
  performanceT = t;
  CAMNOW = camAt(t);
  background(CAMNOW);
  const knows = t > T('s_knows');
  const optA = { muscle: 0.6 }, optB = { muscle: 0.6, plateBlue: knows };
  if (t > T('s_repeat') - 0.15 && t < T('s_climb')) optA.strain = 0.35;
  drawLifter(LIFT.A, t, optA);
  drawLifter(LIFT.B, t, optB);
  screenSpace();

  const wNow = weekNow(t);
  const kgA = kgAt(WK_A, wNow), kgB = kgAt(WK_B, wNow);
  // top cards (lifter A vs B)
  const cardsA = 1 - prog(t, T('s_diff') - 0.2, T('s_diff'));
  if (t < T('s_diff') + 0.1)
    compareCards(t, 0.15, cardsA, { title: 'LIFTER A', sub: 'same program', pill: kgTxt(kgA) }, { title: 'LIFTER B', sub: 'same program', pill: kgTxt(kgB) });
  tag('SAME PROGRAM · SAME 80 KG', null, W / 2, 520, { bg: 'white', size: 50, a: prog(t, T('s_same') + 0.05, T('s_same') + 0.35) * (1 - prog(t, T('s_weeks') - 0.2, T('s_weeks'))) });

  // 12-week chart
  drawChart(t, prog(t, T('s_weeks'), T('s_weeks') + 0.3) * (1 - prog(t, T('s_diff') - 0.2, T('s_diff'))));
  const stuckA = prog(t, WT('s_stuck', 'STUCK'), WT('s_stuck', 'STUCK') + 0.25) * (1 - prog(t, T('s_diff') - 0.2, T('s_diff')));
  tag('STILL 80 KG', null, toScreen(LIFT.A, 36, 0)[0], 720, { bg: 'red', size: 40, a: stuckA, rot: -0.03 });
  tag('90 KG  ↑', null, toScreen(LIFT.B, 36, 0)[0], 720, { bg: 'blue', size: 40, a: prog(t, WT('s_weeks', 'NINETY'), WT('s_weeks', 'NINETY') + 0.25) * (1 - prog(t, T('s_diff') - 0.2, T('s_diff'))) });

  // the difference
  tag('THE DIFFERENCE?', null, W / 2, 330, { bg: 'white', size: 64, a: prog(t, T('s_diff'), T('s_diff') + 0.25) * (1 - prog(t, T('s_repeat') - 0.25, T('s_repeat') - 0.1)) });
  const dOut = 1 - prog(t, T('s_repeat') - 0.25, T('s_repeat') - 0.1);
  tag('KNOWS', 'last time: 82.5 × 8', toScreen(LIFT.B, 36, 0)[0], 520, { bg: 'blue', size: 50, a: prog(t, T('s_knows') + 0.1, T('s_knows') + 0.35) * dOut });
  tag('GUESSES', '"eh… 80 again?"', toScreen(LIFT.A, 36, 0)[0], 520, { bg: 'dark', size: 50, a: prog(t, T('s_guess') + 0.05, T('s_guess') + 0.3) * dOut });

  // guessing = same weight every week (solo A)
  const rOut = 1 - prog(t, T('s_climb') - 0.25, T('s_climb') - 0.1);
  for (let i = 0; i < 4; i++) {
    const a = prog(t, repeatTime(i), repeatTime(i) + 0.25) * rOut;
    tag(`WEEK ${i + 1} · 80 KG`, null, W - 40, 270 + i * 92, { bg: 'dark', size: 40, anchor: 'right', a });
  }
  tag('SAME WEIGHT. AGAIN.', null, W - 40, 650, { bg: 'red', size: 46, anchor: 'right', rot: -0.03, a: prog(t, WT('s_repeat', 'SAME'), WT('s_repeat', 'SAME') + 0.25) * rOut });

  // knowing = small jumps (solo B): staircase
  const cOut = 1 - prog(t, T('s_built') - 0.3, T('s_built') - 0.1);
  for (let i = 0; i < 5; i++) {
    const a = prog(t, climbTime(i), climbTime(i) + 0.25) * cOut;
    tag(kgTxt(80 + 2.5 * i), null, 600 + i * 92, 760 - i * 96, { bg: i === 4 ? 'blue' : 'dark', size: 40, a });
  }
  tag('+2.5 KG  OR  +1 REP', 'every time you beat last time', W / 2, 300, { bg: 'blue', size: 56, a: prog(t, WT('s_climb', 'TWO'), WT('s_climb', 'TWO') + 0.3) * cOut });

  // phone: Bench Press log with coach
  const tB = T('s_built');
  dimWorld(0.78 * prog(t, tB - 0.35, tB + 0.1));
  const ph = {
    done: [0, 1, 2].map(i => prog(t, T('s_remember') + i * 0.3, T('s_remember') + 0.25 + i * 0.3)),
    coachHi: prog(t, WT('s_remember', 'TELLS'), WT('s_remember', 'TELLS') + 0.3),
  };
  phoneFrame(t, tB - 0.3, T('cta') - 0.25, () => screenLog(t, ph));
  const cA = prog(t, WT('s_remember', 'TELLS'), WT('s_remember', 'TELLS') + 0.3) * (1 - prog(t, T('cta') - 0.35, T('cta') - 0.1));
  calloutCard(cA, 300, 200, false, () => {
    anvilGlyph(-310, -78, 40, C.blue);
    txt('ANVIL COACH', -260, -46, { font: '700 24px Archivo', color: C.blue, ls: 3.5 });
    txt('BEAT THIS: 82.5 KG × 8', -310, 22, { font: '800 68px BarlowC', color: '#fff', ls: 1 });
    txt('last time 80 kg × 8 · all sets done', -310, 70, { font: '500 26px Archivo', color: C.grey });
  });

  dimWorld(0.5 * prog(t, T('cta') - 0.3, T('cta')));
  drawCTA(t);
  finishFrame(t);
}
