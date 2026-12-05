// ANVIL short: "How much did you actually lift?" (voice: Jessica)
const PUSH_DAY = [
  ['BENCH PRESS', '3 × 8 × 60', 1440], ['INCLINE DB', '3 × 10 × 2×22', 1320], ['OVERHEAD PRESS', '3 × 8 × 40', 960],
  ['DIPS', '3 × 10 × 80', 2400], ['CABLE FLY', '3 × 12 × 20', 720], ['PUSHDOWN', '3 × 12 × 30', 1080],
];
const DAY_TOTAL = PUSH_DAY.reduce((s, r) => s + r[2], 0); // 7,920 kg ≈ 8 t
const SESSIONS = 12, MONTH_T = SESSIONS * DAY_TOTAL / 1000; // 95 t

function build() {
  const end = TL.duration + 5;
  PK = [[0, 0.3], [end, 0.3 + end / 2.2]];
  CAMKEYS = [[0, 'A'], [T('v_month') - 0.15, 'duo']];
  cue(0.35, 'pop', 0.8);
  cue(T('v_set') + 0.05, 'pop');
  cue(WT('v_set2', 'FORTY'), 'ding');
  cue(T('v_day') - 0.05, 'whoosh', 0.7);
  PUSH_DAY.forEach((_, i) => cue(lerp(T('v_day') + 0.1, WT('v_day2', 'KILOS'), i / (PUSH_DAY.length - 1)), 'tick', 0.7));
  cue(WT('v_day2', 'KILOS'), 'ding', 0.9);
  for (let i = 0; i < 5; i++) cue(WT('v_cars', 'FIVE') + i * 0.12, 'pop', 0.65);
  cue(T('v_month') - 0.15, 'whoosh', 0.8);
  for (let i = 0; i < SESSIONS; i++) cue(lerp(T('v_month') + 0.3, WT('v_month', 'TONS'), (i + 1) / SESSIONS), 'tick', 0.45);
  cue(WT('v_month', 'TONS'), 'ding');
  cue(T('v_whale') - 0.1, 'rise', 0.9);
  cue(WT('v_whale', 'WHALE'), 'hit', 0.8);
  cue(T('v_never') + 0.05, 'pop', 0.8);
  cue(T('v_anvil') - 0.35, 'rise', 0.9);
  cue(WT('v_anvil', 'ANVIL'), 'clang', 0.8);
  cue(WT('v_anvil', 'GROW') - 0.1, 'ding', 0.8);
  ctaCues();
  CUES.sort((a, b) => a.t - b.t);
}

function render(t) {
  performanceT = t;
  CAMNOW = camAt(t);
  background(CAMNOW);
  drawLifter(LIFT.A, t, { muscle: 0.65 });
  drawLifter(LIFT.B, t, { muscle: 0.65 });

  const tDay = T('v_day'), tMonth = T('v_month'), tWhale = T('v_whale'), tNever = T('v_never'), tApp = T('v_anvil');
  // world dims as the numbers take over
  dimWorld(0.55 * prog(t, tDay, tDay + 0.3) + 0.33 * prog(t, tMonth - 0.2, tMonth + 0.2));
  screenSpace();

  // hook
  tag('HOW MUCH DID YOU LIFT?', null, W / 2, 300, { bg: 'white', size: 60, a: prog(t, 0.35, 0.65) * (1 - prog(t, T('v_set') - 0.2, T('v_set'))) });

  // one exercise: 3 x 8 x 60
  const setA = prog(t, T('v_set'), T('v_set') + 0.3) * (1 - prog(t, tDay - 0.15, tDay + 0.05));
  tag('3 SETS × 8 REPS × 60 KG', null, W / 2, 290, { bg: 'dark', size: 46, a: setA });

  // counter (kg) for set + push day
  const cIn = prog(t, T('v_set') + 0.2, T('v_set') + 0.5), cOut = prog(t, tMonth - 0.25, tMonth);
  let kg = 1440 * eOut(prog(t, T('v_set') + 0.4, WT('v_set2', 'FORTY') + 0.25));
  // push day: exercises tick in, counter adds up
  const nEx = PUSH_DAY.length;
  const exT = i => lerp(tDay + 0.1, WT('v_day2', 'KILOS'), i / (nEx - 1));
  if (t > tDay) {
    kg = 1440;
    PUSH_DAY.forEach((r, i) => { if (i > 0) kg += r[2] * eOut(prog(t, exT(i), exT(i) + 0.25)); });
  }
  bigCounter(t > tDay ? 'PUSH DAY TOTAL' : 'TOTAL MOVED', fmt(kg), 'KG', 470, cIn * (1 - cOut));

  // exercise list
  const listOut = prog(t, WT('v_cars', 'FIVE') - 0.2, WT('v_cars', 'FIVE') + 0.1);
  PUSH_DAY.forEach((r, i) => {
    const a = prog(t, exT(i) - 0.05, exT(i) + 0.2) * (1 - listOut) * (1 - cOut);
    if (a <= 0) return;
    const y = 600 + i * 74;
    ctx.save(); ctx.globalAlpha = clamp(a * 2); ctx.translate((1 - eOut(clamp(a))) * 60, 0);
    ctx.fillStyle = '#141518'; rrect(150, y - 30, 780, 60, 14); ctx.fill();
    ctx.strokeStyle = i === 0 ? C.blue : '#2A2B31'; ctx.lineWidth = 2; ctx.stroke();
    txt(r[0], 178, y + 11, { font: '800 32px BarlowC', color: '#F4F4F2', ls: 1 });
    txt(r[1], 560, y + 10, { font: '600 26px Barlow', color: C.grey, align: 'center' });
    txt(fmt(r[2]) + ' kg', 902, y + 11, { font: '800 32px BarlowC', color: C.blue, align: 'right', ls: 1 });
    ctx.restore();
  });

  // five cars
  const carT = WT('v_cars', 'FIVE');
  const carOut = prog(t, tMonth - 0.25, tMonth);
  for (let i = 0; i < 5; i++) carIcon(170 + i * 185, 820, 170, prog(t, carT + i * 0.12, carT + i * 0.12 + 0.3) * (1 - carOut));
  tag('≈ 5 CARS', '1 car ≈ 1,500 kg', W / 2, 1000, { bg: 'blue', size: 64, a: prog(t, carT + 0.5, carT + 0.8) * (1 - carOut) });

  // month: 12 sessions grid + tons counter
  const mA = prog(t, tMonth, tMonth + 0.3), mOut = prog(t, tWhale - 0.2, tWhale + 0.1);
  const fillN = SESSIONS * prog(t, tMonth + 0.3, WT('v_month', 'TONS'));
  bigCounter('THIS MONTH', (MONTH_T * fillN / SESSIONS).toFixed(0), 't', 470, mA * (1 - prog(t, tApp - 0.4, tApp - 0.1)));
  if (mA * (1 - mOut) > 0) {
    ctx.save(); ctx.globalAlpha = mA * (1 - mOut);
    const cw = 92, ch = 62, gap = 14, gx = (W - (7 * cw + 6 * gap)) / 2, gy = 620;
    txt('3 SESSIONS A WEEK · 4 WEEKS', W / 2, gy - 26, { font: '600 24px Archivo', color: C.grey, align: 'center', ls: 4 });
    ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((d, c) => txt(d, gx + c * (cw + gap) + cw / 2, gy + 14, { font: '600 20px Archivo', color: C.dim, align: 'center' }));
    let n = 0;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
      const train = c === 0 || c === 2 || c === 4;
      const on = train ? clamp(fillN - n) : 0; if (train) n++;
      ctx.fillStyle = '#1C1D22'; rrect(gx + c * (cw + gap), gy + 34 + r * (ch + gap), cw, ch, 12); ctx.fill();
      if (on > 0) { ctx.save(); ctx.globalAlpha *= on; ctx.fillStyle = '#2F4F8F'; rrect(gx + c * (cw + gap), gy + 34 + r * (ch + gap), cw, ch, 12); ctx.fill();
        txt('7.9 t', gx + c * (cw + gap) + cw / 2, gy + 34 + r * (ch + gap) + 40, { font: '700 22px BarlowC', color: '#DCE8FF', align: 'center' }); ctx.restore(); }
    }
    ctx.restore();
  }

  // whale
  const wA = prog(t, tWhale - 0.1, tWhale + 0.6) * (1 - prog(t, tApp - 0.4, tApp - 0.1));
  const wx = lerp(W + 500, W / 2 + 20, eOut(prog(t, tWhale - 0.1, tWhale + 0.9)));
  whale(wx, 860, 940, wA, t);
  tag('≈ 1 BLUE WHALE', 'adult blue whale ≈ 100+ tons', W / 2, 1110, { bg: 'blue', size: 64, a: prog(t, WT('v_whale', 'WHALE'), WT('v_whale', 'WHALE') + 0.3) * (1 - prog(t, tNever - 0.15, tNever)) });
  tag('MOST PEOPLE NEVER SEE THIS NUMBER', null, W / 2, 1110, { bg: 'white', size: 50, a: prog(t, tNever, tNever + 0.3) * (1 - prog(t, tApp - 0.4, tApp - 0.1)) });

  // phone: ANVIL Progress screen
  dimWorld(0.6 * prog(t, tApp - 0.35, tApp));
  const g = prog(t, tApp + 0.2, WT('v_anvil', 'GROW') + 0.2);
  phoneFrame(t, tApp - 0.35, T('cta') - 0.25, () => screenProgress(t, eOut(g), MONTH_T, SESSIONS, SESSIONS * 15));
  const cA = prog(t, WT('v_anvil', 'COUNTS'), WT('v_anvil', 'COUNTS') + 0.3) * (1 - prog(t, T('cta') - 0.35, T('cta') - 0.1));
  calloutCard(cA, 300, 190, false, () => {
    anvilGlyph(-310, -72, 40, C.blue);
    txt('ANVIL · TOTAL VOLUME', -260, -40, { font: '700 24px Archivo', color: C.blue, ls: 3.5 });
    txt((MONTH_T * eOut(g)).toFixed(1) + ' TONS THIS MONTH', -310, 26, { font: '800 64px BarlowC', color: '#fff', ls: 1 });
    txt('every rep counted automatically', -310, 70, { font: '500 26px Archivo', color: C.grey });
  });

  dimWorld(0.5 * prog(t, T('cta') - 0.3, T('cta')));
  drawCTA(t);
  finishFrame(t);
}
