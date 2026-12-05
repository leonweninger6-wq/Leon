// ---------------------------------------------------------------- setup
const W = 1080, H = 1920;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
let TL = null;

const C = {
  bg: '#0B0B0C', card: '#141518', card2: '#1B1C20', line: '#2A2B31',
  text: '#F4F4F2', grey: '#9A9BA1', dim: '#5E6068',
  blue: '#5B8DEF', blueD: '#3F6FD6', blueL: '#DCE8FF',
  red: '#E5483D', green: '#34C77B',
  skinL: '#F2F2F1', skinD: '#A6A8AE', skinFarL: '#B9BBC0', skinFarD: '#7C7F86',
};

// ---------------------------------------------------------------- math
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const eOut = x => 1 - Math.pow(1 - x, 3);
const eInOut = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eBack = x => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const frac = x => x - Math.floor(x);

// ---------------------------------------------------------------- timeline helpers
const line = id => TL.lines.find(l => l.id === id);
const T = id => line(id).t0;
const E = id => line(id).t1;
function WT(id, sub) {
  const l = line(id);
  const w = l.words.find(w => w.w.replace(/[^A-Z0-9.\-]/g, '').startsWith(sub));
  return w ? w.t0 : l.t0;
}

// ---------------------------------------------------------------- lifters
const LIFT = {
  A: { x: 0, U: 29, F: 26, label: 'SHORT ARMS' },
  B: { x: 136, U: 33, F: 30, label: 'LONG ARMS' },
};
const SH = [0, 13], CHEST_Y = 29.2, HX_BOT = 8, HX_TOP = 2;
for (const k of 'AB') {
  const L = LIFT[k];
  L.yLock = SH[1] + Math.sqrt(Math.pow(L.U + L.F - 0.8, 2) - 4);
  L.rom = L.yLock - CHEST_Y;
  L.eb = [SH[0] + 0.45 * L.U, SH[1] - 0.36 * L.U];
}

let PK = [], REP0 = 0, REP_W0 = 0, REP_W1 = 0;
function buildPhase() {
  REP_W0 = T('multiply') + 0.35; REP_W1 = E('longsum') - 0.25;
  REP0 = Math.max(1, Math.round(REP_W0 / 2.6));
  const hold = T('lever') - 0.2;
  PK = [[0, 0.3], [REP_W0, REP0], [REP_W1, REP0 + 10], [hold, REP0 + 10]];
  const end = TL.duration + 5;
  PK.push([end, REP0 + 10 + (end - hold) / 2.9]);
}
function phaseAt(t) {
  for (let i = 0; i < PK.length - 1; i++) {
    const [a, pa] = PK[i], [b, pb] = PK[i + 1];
    if (t <= b) return pa + (pb - pa) * prog(t, a, b);
  }
  return PK[PK.length - 1][1];
}
// bar progress 0 = on chest, 1 = lockout
function barP(ph) {
  const f = frac(ph);
  if (f < 0.07) return 1;
  if (f < 0.47) return 1 - eInOut((f - 0.07) / 0.40);
  if (f < 0.53) return 0;
  if (f < 0.93) return eInOut((f - 0.53) / 0.40);
  return 1;
}

function ik(S, Hh, U, F) {
  const dx = Hh[0] - S[0], dy = Hh[1] - S[1];
  let d = Math.hypot(dx, dy);
  d = Math.min(d, U + F - 0.01); d = Math.max(d, Math.abs(U - F) + 0.01);
  const a = (U * U - F * F + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, U * U - a * a));
  const ux = dx / Math.hypot(dx, dy), uy = dy / Math.hypot(dx, dy);
  const px = S[0] + a * ux, py = S[1] + a * uy;
  const e1 = [px + h * uy, py - h * ux], e2 = [px - h * uy, py + h * ux];
  return e1[0] > e2[0] ? e1 : e2;
}
function armPose(L, p, S = SH) {
  const Hh = [lerp(HX_BOT, HX_TOP, p), lerp(CHEST_Y, L.yLock, p)];
  const ub = Math.hypot(L.eb[0] - SH[0], L.eb[1] - SH[1]);
  const fb = Math.hypot(HX_BOT - L.eb[0], CHEST_Y - L.eb[1]);
  const Ue = lerp(ub, L.U, p), Fe = lerp(fb, L.F, p);
  const El = ik(S, Hh, Ue, Fe);
  return { S, E: El, H: Hh };
}

// ---------------------------------------------------------------- camera
const CAM = {
  duo: { cx: 104, cy: 20, s: 3.75, sy: 905 },
  A: { cx: LIFT.A.x + 38, cy: 18, s: 7.4, sy: 900 },
  B: { cx: LIFT.B.x + 38, cy: 18, s: 7.4, sy: 900 },
};
let CAMKEYS = [];
function camAt(t) {
  let i = 0;
  for (let k = 0; k < CAMKEYS.length; k++) if (CAMKEYS[k][0] <= t) i = k;
  const [t0, name] = CAMKEYS[i];
  const cur = CAM[name];
  const prev = i > 0 ? CAM[CAMKEYS[i - 1][1]] : cur;
  const q = eInOut(prog(t, t0, t0 + 0.38));
  const next = i + 1 < CAMKEYS.length ? CAMKEYS[i + 1][0] : TL.duration;
  const push = 1 + 0.035 * eInOut(prog(t, t0, next));
  return {
    cx: lerp(prev.cx, cur.cx, q), cy: lerp(prev.cy, cur.cy, q),
    s: lerp(prev.s, cur.s, q) * push, sy: lerp(prev.sy, cur.sy, q),
  };
}
let CAMNOW = CAM.duo;
function toScreen(L, x, y, cam = CAMNOW) {
  return [W / 2 + (L.x + x - cam.cx) * cam.s, cam.sy - (y - cam.cy) * cam.s];
}
function setWorld(L, cam = CAMNOW) {
  const ox = W / 2 + (L.x - cam.cx) * cam.s, oy = cam.sy + cam.cy * cam.s;
  ctx.setTransform(cam.s, 0, 0, -cam.s, ox, oy);
}
const screenSpace = () => ctx.setTransform(1, 0, 0, 1, 0, 0);

// ---------------------------------------------------------------- drawing primitives (world units)
function capsule(a, b, ra, rb, c1, c2) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1e-6, ang = Math.atan2(dy, dx);
  let ux = -dy / L, uy = dx / L; if (uy < 0) { ux = -ux; uy = -uy; }
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, r = Math.max(ra, rb);
  if (c2) {
    const g = ctx.createLinearGradient(mx + ux * r, my + uy * r, mx - ux * r, my - uy * r);
    g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g;
  } else ctx.fillStyle = c1;
  ctx.beginPath();
  ctx.arc(a[0], a[1], ra, ang + Math.PI / 2, ang + Math.PI * 1.5);
  ctx.arc(b[0], b[1], rb, ang - Math.PI / 2, ang + Math.PI / 2);
  ctx.closePath(); ctx.fill();
}
function circle(x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); }
function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

// ---------------------------------------------------------------- lifter
function drawLifter(L, t, o) {
  const ph = phaseAt(t);
  let p = barP(ph);
  const strain = o.strain || 0;
  const jit = strain * 0.35 * Math.sin(t * 61) * (1 - p * 0.6);
  setWorld(L);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  // floor light pool
  ctx.save(); ctx.scale(1, 0.09);
  let g = ctx.createRadialGradient(38, -45 / 0.09, 2, 38, -45 / 0.09, 85);
  g.addColorStop(0, 'rgba(91,141,239,0.16)'); g.addColorStop(1, 'rgba(91,141,239,0)');
  ctx.fillStyle = g; ctx.fillRect(-60, -45 / 0.09 - 90, 200, 180);
  g = ctx.createRadialGradient(35, -45 / 0.09, 2, 35, -45 / 0.09, 70);
  g.addColorStop(0, 'rgba(0,0,0,0.75)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(-40, -45 / 0.09 - 75, 160, 150);
  ctx.restore();

  // rack upright
  g = ctx.createLinearGradient(-10, 0, -4, 0);
  g.addColorStop(0, '#3A3D44'); g.addColorStop(0.5, '#6C707A'); g.addColorStop(1, '#2E3036');
  ctx.fillStyle = g; ctx.fillRect(-10, -45, 6, 148);
  ctx.fillStyle = '#1A1B1F';
  for (let y = -30; y < 100; y += 6) { ctx.beginPath(); ctx.arc(-7, y, 0.9, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#2B2D33'; rrect(-24, -45, 34, 3, 1); ctx.fill();
  // J-hook
  ctx.fillStyle = '#7C808A'; ctx.fillRect(-4, L.yLock + 4, 5, 2); ctx.fillRect(0, L.yLock + 4, 1.6, 5);

  const pose = armPose(L, p);
  const Hh = [pose.H[0], pose.H[1] + jit];
  const farS = [1.2, 14.6];
  const far = armPose(L, p, farS);
  far.H = [Hh[0] + 0.8, Hh[1] + 1.2];
  far.E = ik(farS, far.H, Math.hypot(far.E[0] - farS[0], far.E[1] - farS[1]), Math.hypot(far.H[0] - far.E[0], far.H[1] - far.E[1]) + 0.01);

  // far plate (behind body)
  const pc = [Hh[0] - 1, Hh[1] + 1.2];
  g = ctx.createRadialGradient(pc[0] - 4, pc[1] + 5, 2, pc[0], pc[1], 18);
  g.addColorStop(0, '#2C2E34'); g.addColorStop(1, '#151619');
  circle(pc[0], pc[1], 18, g);
  ctx.lineWidth = 1.3; ctx.strokeStyle = o.plateBlue ? C.blue : '#464952';
  ctx.beginPath(); ctx.arc(pc[0], pc[1], 17.4, 0, 7); ctx.stroke();
  ctx.lineWidth = 0.6; ctx.strokeStyle = '#34363D';
  ctx.beginPath(); ctx.arc(pc[0], pc[1], 11, 0, 7); ctx.stroke();
  circle(pc[0], pc[1], 3.6, '#8D919A'); circle(pc[0], pc[1], 1.6, '#4A4D55');

  // far arm
  capsule(far.S, far.E, 4.8, 4.0, C.skinFarL, C.skinFarD);
  capsule(far.E, far.H, 3.9, 3.2, C.skinFarL, C.skinFarD);
  circle(far.H[0], far.H[1], 3.9, C.skinFarD);

  // bench
  ctx.fillStyle = '#4A4E57';
  ctx.fillRect(-19, -45, 4, 40); ctx.fillRect(66, -45, 4, 40);
  ctx.fillStyle = '#33363C'; rrect(-27, -45, 20, 2.5, 1); ctx.fill(); rrect(58, -45, 20, 2.5, 1); ctx.fill();
  g = ctx.createLinearGradient(0, 0, 0, -7);
  g.addColorStop(0, '#3E414A'); g.addColorStop(0.25, '#2A2C32'); g.addColorStop(1, '#1C1D21');
  ctx.fillStyle = g; rrect(-30, -7, 112, 7.2, 2.2); ctx.fill();

  // far leg
  capsule([52, 10], [92, 19], 7.0, 5.6, C.skinFarL, C.skinFarD);
  capsule([92, 19], [92, -38], 5.0, 3.6, C.skinFarL, C.skinFarD);
  ctx.fillStyle = '#17181B'; rrect(86, -45, 15, 7.5, 3); ctx.fill();

  // torso
  g = ctx.createLinearGradient(0, 27, 0, 0);
  g.addColorStop(0, C.skinL); g.addColorStop(1, C.skinD);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-6, 0.5);
  ctx.bezierCurveTo(-9, 8, -8, 16, -3, 19);
  ctx.bezierCurveTo(4, 26, 14, 27.4, 21, 23.2);
  ctx.bezierCurveTo(28, 19.5, 38, 20, 47, 18.5);
  ctx.lineTo(55, 16.5); ctx.lineTo(57, 0.5); ctx.closePath(); ctx.fill();
  // pec (red working muscle)
  const mus = o.muscle == null ? 0.55 : o.muscle;
  if (mus > 0) {
    ctx.save(); ctx.globalAlpha = mus;
    ctx.translate(10, 22.2); ctx.rotate(-0.08); ctx.scale(1, 0.36);
    g = ctx.createRadialGradient(0, 0, 1, 0, 0, 11);
    g.addColorStop(0, '#E5483D'); g.addColorStop(0.75, 'rgba(200,52,44,0.85)'); g.addColorStop(1, 'rgba(200,52,44,0)');
    circle(0, 0, 11, g); ctx.restore();
    ctx.save(); ctx.globalAlpha = mus * 0.5;
    ctx.strokeStyle = '#B93A31'; ctx.lineWidth = 0.4;
    ctx.beginPath(); ctx.moveTo(3, 21.5); ctx.quadraticCurveTo(10, 19.5, 17, 21.5); ctx.stroke();
    ctx.restore();
  }
  // abs hint
  ctx.strokeStyle = 'rgba(120,122,128,0.35)'; ctx.lineWidth = 0.35;
  for (const x of [27, 32, 37]) { ctx.beginPath(); ctx.moveTo(x, 19.3); ctx.lineTo(x + 0.4, 16.8); ctx.stroke(); }

  // head + neck
  capsule([-10, 9.5], [-3, 11], 5.2, 5.6, C.skinL, C.skinD);
  g = ctx.createRadialGradient(-20, 15, 1, -18, 10, 11);
  g.addColorStop(0, '#FAFAF9'); g.addColorStop(1, '#9D9FA5');
  circle(-18, 10.5, 10.2, g);
  // strain marks
  if (strain > 0.05) {
    ctx.save(); ctx.globalAlpha = strain; ctx.strokeStyle = C.red; ctx.lineWidth = 0.9;
    for (let i = 0; i < 3; i++) {
      const a0 = 1.2 + i * 0.55 + 0.08 * Math.sin(t * 20 + i);
      const r = 14.5 + (i % 2) * 2 + 0.6 * Math.sin(t * 30 + i * 2);
      ctx.beginPath(); ctx.arc(-18, 10.5, r, a0, a0 + 0.28); ctx.stroke();
    }
    ctx.restore();
  }

  // near leg + shorts + shoe
  capsule([50, 9], [88, 20], 7.4, 5.8, C.skinL, C.skinD);
  capsule([88, 20], [84, -38], 5.3, 3.8, C.skinL, C.skinD);
  g = ctx.createLinearGradient(0, 20, 0, 0);
  g.addColorStop(0, '#2C2D32'); g.addColorStop(1, '#141518');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(43, 0.5); ctx.lineTo(43, 18.8); ctx.lineTo(55, 17.2);
  ctx.lineTo(66, 21); ctx.lineTo(69, 8.5); ctx.lineTo(58, 0.5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.4;
  ctx.beginPath(); ctx.moveTo(43, 18.8); ctx.lineTo(55, 17.2); ctx.lineTo(66, 21); ctx.stroke();
  ctx.fillStyle = '#1C1D21'; rrect(79, -45, 17, 8, 3.2); ctx.fill();
  ctx.fillStyle = '#3C3E45'; ctx.fillRect(79.5, -45, 16, 1.4);

  // near arm
  const armCol = o.armGlow;
  if (armCol) {
    ctx.save(); ctx.shadowColor = armCol; ctx.shadowBlur = 26 * o.armGlowA;
    ctx.globalAlpha = o.armGlowA;
    capsule(pose.S, pose.E, 6.6, 5.6, armCol); capsule(pose.E, Hh, 5.5, 4.6, armCol);
    ctx.restore();
  }
  capsule(pose.S, pose.E, 5.3, 4.4, C.skinL, C.skinD);
  // triceps / front delt red
  if (mus > 0) {
    ctx.save(); ctx.globalAlpha = mus * 0.9;
    const tE = [lerp(pose.S[0], pose.E[0], 0.85), lerp(pose.S[1], pose.E[1], 0.85)];
    const tS = [lerp(pose.S[0], pose.E[0], 0.25), lerp(pose.S[1], pose.E[1], 0.25)];
    capsule(tS, tE, 2.3, 1.6, 'rgba(229,72,61,0.9)');
    circle(pose.S[0] + 0.5, pose.S[1] + 2.0, 3.4, 'rgba(229,72,61,0.85)');
    ctx.restore();
  }
  capsule(pose.E, Hh, 4.3, 3.5, C.skinL, C.skinD);
  circle(Hh[0], Hh[1], 4.4, '#D7D8DB');
  // near sleeve + collar
  circle(Hh[0] + 0.6, Hh[1] - 0.6, 2.9, '#A9ADB5');
  ctx.strokeStyle = '#5A5E66'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.arc(Hh[0] + 0.6, Hh[1] - 0.6, 2.9, 0, 7); ctx.stroke();
  circle(Hh[0] + 0.6, Hh[1] - 0.6, 1.1, '#E8EAEE');

  return { pose: { ...pose, H: Hh }, p };
}

// torque arc around the shoulder
function drawTorque(L, pose, color, alpha, thick) {
  setWorld(L);
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.fillStyle = color;
  ctx.lineWidth = thick; ctx.lineCap = 'round';
  const r = L.U * 0.62;
  const a1 = Math.atan2(pose.E[1] - SH[1], pose.E[0] - SH[0]);
  const a0 = a1 + 0.9;
  ctx.beginPath(); ctx.arc(SH[0], SH[1], r, a0, a1, true); ctx.stroke();
  const ax = SH[0] + r * Math.cos(a1), ay = SH[1] + r * Math.sin(a1);
  const tx = Math.sin(a1), ty = -Math.cos(a1);
  ctx.beginPath(); ctx.moveTo(ax + tx * 3.4, ay + ty * 3.4);
  ctx.lineTo(ax + Math.cos(a1) * 2.4, ay + Math.sin(a1) * 2.4);
  ctx.lineTo(ax - Math.cos(a1) * 2.4, ay - Math.sin(a1) * 2.4); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// bar path + bracket
function drawPath(L, t, o) {
  const grow = eOut(prog(t, o.t0, o.t0 + 1.1));
  if (grow <= 0) return;
  screenSpace();
  const b = toScreen(L, HX_BOT + 0.6, CHEST_Y), tp = toScreen(L, HX_TOP + 0.6, L.yLock);
  const cur = [lerp(b[0], tp[0], grow), lerp(b[1], tp[1], grow)];
  ctx.save();
  ctx.setLineDash([10, 10]); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(244,244,242,0.55)';
  ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(cur[0], cur[1]); ctx.stroke(); ctx.setLineDash([]);
  circle(b[0], b[1], 8, 'rgba(244,244,242,0.9)');
  if (grow > 0.98) circle(tp[0], tp[1], 8, 'rgba(244,244,242,0.9)');
  // bracket
  const col = o.color;
  const bx = toScreen(L, 30, 0)[0];
  const y0 = b[1], y1 = lerp(b[1], tp[1], grow);
  ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(bx, y0); ctx.lineTo(bx, y1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx - 16, y0); ctx.lineTo(bx + 16, y0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx - 16, y1); ctx.lineTo(bx + 16, y1); ctx.stroke();
  ctx.strokeStyle = 'rgba(244,244,242,0.18)'; ctx.lineWidth = 2; ctx.setLineDash([4, 8]);
  ctx.beginPath(); ctx.moveTo(b[0], y0); ctx.lineTo(bx, y0); ctx.moveTo(tp[0], y1); ctx.lineTo(bx, y1); ctx.stroke();
  ctx.setLineDash([]);
  // compare band (short arms lockout reference)
  if (o.ref) {
    const ra = eOut(prog(t, o.ref.t0, o.ref.t0 + 0.5));
    if (ra > 0) {
      const yr = toScreen(L, 0, o.ref.y)[1];
      ctx.globalAlpha = ra;
      ctx.fillStyle = 'rgba(91,141,239,0.28)'; ctx.fillRect(bx - 16, tp[1], 32, yr - tp[1]);
      ctx.setLineDash([12, 8]); ctx.strokeStyle = 'rgba(244,244,242,0.6)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(toScreen(L, -14, 0)[0], yr); ctx.lineTo(bx + 250, yr); ctx.stroke(); ctx.setLineDash([]);
      txt('SHORT ARMS LOCKOUT', bx + 36, yr + 34, { font: '700 28px BarlowC', color: 'rgba(244,244,242,0.75)', ls: 1.5 });
      pill('+8 CM', bx + 36, (yr + tp[1]) / 2, { bg: 'blue', size: 34, pop: ra });
      ctx.globalAlpha = 1;
    }
  }
  // label
  if (o.label) {
    const la = prog(t, o.label.t0, o.label.t0 + 0.25);
    if (la > 0) pill(o.label.text, bx + 36, (y0 + y1) / 2, { bg: o.label.bg, size: 40, pop: eBack(la) });
  }
  ctx.restore();
}

// ---------------------------------------------------------------- UI primitives (screen space)
function txt(s, x, y, { font, color, align = 'left', base = 'alphabetic', ls = 0, stretch = 'normal' }) {
  ctx.font = font; ctx.fontStretch = stretch; ctx.letterSpacing = ls + 'px';
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = base; ctx.fillText(s, x, y);
  ctx.letterSpacing = '0px';
}
function tw(s, font, ls = 0, stretch = 'normal') {
  ctx.font = font; ctx.fontStretch = stretch; ctx.letterSpacing = ls + 'px';
  const w = ctx.measureText(s).width; ctx.letterSpacing = '0px'; return w;
}
function blueGrad(x0, x1) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, '#4D7EE0'); g.addColorStop(0.5, '#DCE8FF'); g.addColorStop(1, '#6FA3F6');
  return g;
}
const STYLES = {
  blue: { fg: '#0B0B0C', sub: 'rgba(11,11,12,0.72)' },
  green: { bg: C.green, fg: '#0B0B0C', sub: 'rgba(11,11,12,0.75)' },
  red: { bg: C.red, fg: '#FFFFFF', sub: 'rgba(255,255,255,0.85)' },
  white: { bg: '#F4F4F2', fg: '#0B0B0C', sub: 'rgba(11,11,12,0.65)' },
  dark: { bg: '#141518', fg: '#F4F4F2', sub: C.grey, border: '#2E3036' },
};
// left-anchored pill (vertically centred on y)
function pill(text, x, y, { bg = 'dark', size = 40, pop = 1 }) {
  const st = STYLES[bg];
  const font = `800 ${size}px BarlowC`;
  const w = tw(text, font, 1) + size * 0.8, h = size * 1.3;
  ctx.save(); ctx.translate(x, y); ctx.scale(pop, pop);
  ctx.fillStyle = bg === 'blue' ? blueGrad(0, w) : st.bg;
  rrect(0, -h / 2, w, h, 10); ctx.fill();
  if (st.border) { ctx.strokeStyle = st.border; ctx.lineWidth = 2; ctx.stroke(); }
  txt(text, w / 2, 1, { font, color: st.fg, align: 'center', base: 'middle', ls: 1 });
  ctx.restore();
}
// tag: title + optional subtitle. anchor: 'center' | 'right' | 'left'
function tag(title, sub, x, y, { bg = 'dark', size = 52, anchor = 'center', a = 1, rot = 0, shake = 0 }) {
  if (a <= 0) return;
  const st = STYLES[bg];
  const tf = `800 ${size}px BarlowC`, sf = `600 ${Math.round(size * 0.46)}px Barlow`;
  const w = Math.max(tw(title, tf, 1.5), sub ? tw(sub, sf) : 0) + size * 0.9;
  const h = size * 1.18 + (sub ? size * 0.62 : 0);
  const ox = anchor === 'center' ? -w / 2 : anchor === 'right' ? -w : 0;
  const sc = eBack(clamp(a));
  ctx.save();
  ctx.translate(x + (shake ? Math.sin(performanceT * 70) * shake : 0), y);
  ctx.rotate(rot); ctx.scale(sc, sc); ctx.globalAlpha = clamp(a * 3);
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
  ctx.fillStyle = bg === 'blue' ? blueGrad(ox, ox + w) : st.bg;
  rrect(ox, -h / 2, w, h, 14); ctx.fill();
  ctx.shadowColor = 'transparent';
  if (st.border) { ctx.strokeStyle = st.border; ctx.lineWidth = 2; ctx.stroke(); }
  const cx = ox + w / 2;
  if (sub) {
    txt(title, cx, -h / 2 + size * 0.98, { font: tf, color: st.fg, align: 'center', ls: 1.5 });
    txt(sub, cx, h / 2 - size * 0.36, { font: sf, color: st.sub, align: 'center' });
  } else txt(title, cx, 2, { font: tf, color: st.fg, align: 'center', base: 'middle', ls: 1.5 });
  ctx.restore();
}
let performanceT = 0;

// ---------------------------------------------------------------- logo
function anvilGlyph(x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 100, s / 100); ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(4, 30); ctx.quadraticCurveTo(18, 25, 30, 24); ctx.lineTo(96, 24); ctx.lineTo(96, 40);
  ctx.lineTo(82, 41); ctx.quadraticCurveTo(68, 46, 66, 56); ctx.lineTo(66, 64); ctx.lineTo(82, 74); ctx.lineTo(82, 84);
  ctx.lineTo(20, 84); ctx.lineTo(20, 74); ctx.lineTo(36, 64); ctx.lineTo(36, 56);
  ctx.quadraticCurveTo(34, 44, 26, 40); ctx.quadraticCurveTo(14, 37, 4, 30); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawLogo(x, y, a = 1, size = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(size, size);
  ctx.fillStyle = '#000'; rrect(0, 0, 66, 66, 16); ctx.fill();
  ctx.strokeStyle = '#2E3036'; ctx.lineWidth = 2; ctx.stroke();
  anvilGlyph(7, 7, 52, '#F4F4F2');
  const B = window.BRAND || { name: 'ANVIL' };
  txt(B.name, 84, 47, { font: '400 40px ArchivoBlack', color: '#F4F4F2', ls: 3 });
  if (B.sub) {
    const nw = tw(B.name, '400 40px ArchivoBlack', 3);
    ctx.fillStyle = C.blue; rrect(84 + nw + 16, 14, tw(B.sub, '700 22px Archivo', 1.5) + 24, 38, 10); ctx.fill();
    txt(B.sub, 84 + nw + 28, 41, { font: '700 22px Archivo', color: '#0B0B0C', ls: 1.5 });
  }
  ctx.restore();
}

// ---------------------------------------------------------------- top comparison cards
function compareCards(t, t0, a, left, right) {
  const k = eOut(prog(t, t0, t0 + 0.4));
  if (k <= 0 || a <= 0) return;
  const cards = [[left, 40, false], [right, 560, true]];
  cards.forEach(([c, x, hi], i) => {
    const kk = eOut(prog(t, t0 + i * 0.08, t0 + 0.4 + i * 0.08));
    ctx.save(); ctx.globalAlpha = a * kk; ctx.translate(x, 228 + (1 - kk) * -30);
    ctx.fillStyle = '#121316'; rrect(0, 0, 480, 128, 20); ctx.fill();
    ctx.strokeStyle = hi ? C.blue : '#2A2B31'; ctx.lineWidth = hi ? 3 : 2; ctx.stroke();
    txt(c.title, 28, 58, { font: '800 34px Archivo', color: C.text, stretch: 'semi-expanded' });
    txt(c.sub, 28, 98, { font: '500 25px Archivo', color: C.grey });
    const pf = '800 32px BarlowC';
    const pw = tw(c.pill, pf, 1) + 30;
    ctx.fillStyle = hi ? blueGrad(452 - pw, 452) : '#F4F4F2';
    rrect(452 - pw, 41, pw, 46, 10); ctx.fill();
    txt(c.pill, 452 - pw / 2, 65, { font: pf, color: '#0B0B0C', align: 'center', base: 'middle', ls: 1 });
    ctx.restore();
  });
}

// ---------------------------------------------------------------- captions
function drawCaption(t) {
  if (window.NO_CAPTION) return;
  if (t > T('cta') - 0.05) return;
  let cur = null;
  for (let i = 0; i < TL.lines.length; i++) {
    const l = TL.lines[i], nx = TL.lines[i + 1];
    if (t >= l.t0 - 0.06 && (!nx || t < nx.t0 - 0.06)) cur = l;
  }
  if (!cur) return;
  let ci = 0;
  cur.chunks.forEach((ch, i) => { if (t >= cur.words[ch[0]].t0 - 0.06) ci = i; });
  const ch = cur.chunks[ci];
  const words = ch.map(i => cur.words[i]);
  const font = '800 70px BarlowC';
  const space = tw(' ', font);
  const widths = words.map(w => tw(w.w, font, 0.5));
  const total = widths.reduce((a, b) => a + b, 0) + space * (words.length - 1);
  const padX = 26, h = 92, y = 1452;
  const appear = eBack(prog(t, words[0].t0 - 0.06, words[0].t0 + 0.1));
  ctx.save(); ctx.translate(W / 2, y); ctx.scale(lerp(0.9, 1, appear), lerp(0.9, 1, appear));
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#F4F4F2'; rrect(-total / 2 - padX, -h / 2, total + padX * 2, h, 12); ctx.fill();
  ctx.shadowColor = 'transparent';
  let x = -total / 2;
  words.forEach((w, i) => {
    const on = t >= w.t0 - 0.04;
    txt(w.w, x, 4, { font, color: on ? '#0B0B0C' : '#A3A5AB', base: 'middle', ls: 0.5 });
    x += widths[i] + space;
  });
  ctx.restore();
}

// ---------------------------------------------------------------- app UI (phone)
function thumb(x, y, s, kind) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#1C1D21'; rrect(0, 0, s, s, s * 0.2); ctx.fill();
  ctx.translate(s / 2, s / 2); const k = s / 60; ctx.scale(k, k);
  const sk = '#E9E9EA', red = '#D8443A', dark = '#6B6E75';
  if (kind === 'bench') {
    ctx.fillStyle = dark; ctx.fillRect(-22, 8, 44, 3); ctx.fillRect(-16, 11, 2, 9); ctx.fillRect(14, 11, 2, 9);
    ctx.fillStyle = '#9DA1A9'; ctx.fillRect(-2, -20, 2, 34); ctx.fillStyle = '#2E3036'; circle(-1, -14, 7, '#3A3D44');
    capsule([-16, 3], [12, 3], 3.6, 3.2, sk); circle(-20, 2, 4, sk);
    ctx.fillStyle = red; capsule([-10, 5], [-2, 5], 2.2, 2.2, red);
    capsule([-6, 4], [-4, -6], 1.8, 1.6, sk); capsule([-4, -6], [-1, -14], 1.6, 1.4, sk);
    capsule([12, 3], [20, 9], 2.6, 2.2, sk); capsule([20, 9], [19, 20], 2.0, 1.8, sk);
  } else {
    circle(0, -19, 5, sk);
    capsule([0, -12], [0, 4], 6.5, 5.5, sk);
    const arm = kind === 'press' ? [[-6, -10], [-10, -24]] : [[-6, -10], [-11, 2]];
    capsule([-7, -10], arm[1], 2.4, 2, sk); capsule([7, -10], [-arm[1][0], arm[1][1]], 2.4, 2, sk);
    capsule([-3, 5], [-4, 22], 2.8, 2.2, sk); capsule([3, 5], [4, 22], 2.8, 2.2, sk);
    if (kind === 'row') { ctx.fillStyle = red; capsule([0, -10], [0, 0], 5, 4.5, red); }
    if (kind === 'press') { circle(-7, -10, 3.4, red); circle(7, -10, 3.4, red); ctx.fillStyle = '#9DA1A9'; ctx.fillRect(-20, -26, 40, 2); }
    if (kind === 'lat') { ctx.fillStyle = '#9DA1A9'; ctx.fillRect(-14, -28, 2, 50); capsule([-5, -8], [-3, 2], 3, 2.5, red); capsule([5, -8], [3, 2], 3, 2.5, red); }
    if (kind === 'dead') { capsule([-2, 4], [-3, 14], 3.4, 3, red); capsule([2, 4], [3, 14], 3.4, 3, red); ctx.fillStyle = '#9DA1A9'; ctx.fillRect(-20, 12, 40, 2); }
  }
  ctx.restore();
}
function blueBtn(x, y, w, h, label, r = 14) {
  ctx.fillStyle = blueGrad(x, x + w); rrect(x, y, w, h, r); ctx.fill();
  txt(label, x + w / 2, y + h / 2 + 1, { font: '800 14px Archivo', color: '#0B0B0C', align: 'center', base: 'middle', ls: 2.2, stretch: 'semi-expanded' });
}
function screenToday(t, ph) {
  txt('26 October', 24, 96, { font: '850 34px Archivo', color: '#fff', stretch: 'semi-expanded' });
  txt('Monday', 24, 122, { font: '500 17px Archivo', color: C.grey });
  txt('TODAY', 24, 160, { font: '600 12px Archivo', color: C.grey, ls: 2.4 });
  ctx.fillStyle = '#141518'; rrect(16, 172, 358, 186, 20); ctx.fill();
  if (ph.cardHi > 0) { ctx.save(); ctx.globalAlpha = ph.cardHi; ctx.strokeStyle = C.blue; ctx.lineWidth = 2.5; rrect(16, 172, 358, 186, 20); ctx.stroke(); ctx.restore(); }
  txt('Upper A', 32, 214, { font: '850 27px Archivo', color: '#fff', stretch: 'semi-expanded' });
  ['bench', 'row', 'press', 'lat'].forEach((k, i) => thumb(32 + i * 68, 230, 58, k));
  txt('+3', 312, 266, { font: '500 18px Archivo', color: C.grey });
  blueBtn(32, 302, 326, 44, 'START UPPER A');
  if (ph.tap > 0 && ph.tap < 1) {
    ctx.save(); ctx.globalAlpha = 1 - ph.tap; ctx.fillStyle = 'rgba(255,255,255,0.6)';
    circle(195, 324, 8 + ph.tap * 70, 'rgba(255,255,255,0.45)'); ctx.restore();
  }
  ctx.strokeStyle = '#2A2B31'; ctx.lineWidth = 1.5; rrect(16, 372, 358, 50, 14); ctx.stroke();
  txt('+ Empty workout', 195, 398, { font: '700 15px Archivo', color: '#fff', align: 'center', base: 'middle' });
  txt('DO IT AGAIN', 24, 458, { font: '600 12px Archivo', color: C.grey, ls: 2.4 });
  ctx.fillStyle = '#141518'; rrect(16, 470, 358, 82, 18); ctx.fill();
  thumb(28, 482, 58, 'dead');
  txt('Lower B', 100, 508, { font: '800 17px Archivo', color: '#fff' });
  txt('Deadlift, Front Squat, +4', 100, 532, { font: '500 14px Archivo', color: C.grey });
}
function screenLog(t, ph) {
  txt('‹  Upper A', 22, 66, { font: '600 15px Archivo', color: C.grey });
  txt('12:48', 368, 66, { font: '700 15px Archivo', color: C.blue, align: 'right' });
  txt('Bench Press', 24, 112, { font: '850 30px Archivo', color: '#fff', stretch: 'semi-expanded' });
  txt('Chest · Triceps · Front delts', 24, 136, { font: '500 14px Archivo', color: C.grey });
  thumb(312, 76, 58, 'bench');
  const cols = [[30, 'SET'], [78, 'LAST'], [196, 'KG'], [262, 'REPS']];
  cols.forEach(([x, l]) => txt(l, x, 176, { font: '600 11px Archivo', color: C.dim, ls: 2 }));
  for (let i = 0; i < 3; i++) {
    const y = 188 + i * 58, done = ph.done[i];
    ctx.fillStyle = done > 0 ? `rgba(40,62,110,${0.25 + 0.55 * done})` : '#141518';
    rrect(16, y, 358, 48, 13); ctx.fill();
    txt(String(i + 1), 34, y + 25, { font: '800 17px Archivo', color: '#fff', base: 'middle' });
    txt('80 × 8', 78, y + 25, { font: '500 15px Archivo', color: C.grey, base: 'middle' });
    txt('82.5', 196, y + 25, { font: '800 18px Archivo', color: '#fff', base: 'middle' });
    txt('8', 270, y + 25, { font: '800 18px Archivo', color: '#fff', base: 'middle' });
    const cx = 346, cy = y + 24;
    if (done > 0) {
      ctx.save(); ctx.translate(cx, cy); ctx.scale(eBack(done), eBack(done));
      ctx.fillStyle = blueGrad(-14, 14); circle(0, 0, 14, ctx.fillStyle);
      ctx.strokeStyle = '#0B0B0C'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-1.5, 4.5); ctx.lineTo(6.5, -4.5); ctx.stroke(); ctx.restore();
    } else { ctx.strokeStyle = '#3A3C43'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 13, 0, 7); ctx.stroke(); }
  }
  // coach card
  const y = 376;
  ctx.fillStyle = '#121620'; rrect(16, y, 358, 112, 18); ctx.fill();
  ctx.strokeStyle = ph.coachHi > 0 ? `rgba(91,141,239,${0.35 + 0.65 * ph.coachHi})` : 'rgba(91,141,239,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  anvilGlyph(30, y + 14, 22, C.blue);
  txt('ANVIL COACH', 58, y + 31, { font: '700 11px Archivo', color: C.blue, ls: 2.2 });
  txt('Next: 82.5 kg × 8', 30, y + 68, { font: '850 23px Archivo', color: '#fff', stretch: 'semi-expanded' });
  txt('+2.5 kg · you hit every set last time', 30, y + 94, { font: '500 14px Archivo', color: C.grey });
  blueBtn(16, 508, 358, 48, 'FINISH SET');
}
function drawPhone(t) {
  const t0 = T('built') - 0.3, t1 = T('cta') - 0.25;
  const inA = eOut(prog(t, t0, t0 + 0.55)), outA = eInOut(prog(t, t1, t1 + 0.4));
  if (inA <= 0 || outA >= 1) return;
  const pw = 600, phh = 1230, x = (W - pw) / 2, y = 380 + (1 - inA) * 1500 + outA * 1400;
  screenSpace();
  ctx.save();
  // glow
  let g = ctx.createRadialGradient(W / 2, y + 500, 50, W / 2, y + 500, 700);
  g.addColorStop(0, 'rgba(91,141,239,0.22)'); g.addColorStop(1, 'rgba(91,141,239,0)');
  ctx.fillStyle = g; ctx.fillRect(0, y - 300, W, 1600);
  ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 30;
  ctx.fillStyle = '#1E1F23'; rrect(x, y, pw, phh, 86); ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#4A4C53'; ctx.lineWidth = 3; ctx.stroke();
  const sx = x + 15, sy = y + 15, sw = pw - 30, sh = phh - 30;
  ctx.fillStyle = '#0A0A0B'; rrect(sx, sy, sw, sh, 72); ctx.fill();
  ctx.save(); rrect(sx, sy, sw, sh, 72); ctx.clip();
  const k = sw / 390;
  ctx.translate(sx, sy); ctx.scale(k, k);
  // status bar
  txt('9:41', 34, 34, { font: '700 16px Archivo', color: '#fff' });
  ctx.fillStyle = '#000'; rrect(140, 12, 110, 32, 16); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; rrect(326, 24, 26, 12, 4); ctx.stroke(); ctx.fillStyle = '#fff'; rrect(328.5, 26.5, 18, 7, 2); ctx.fill();
  // screens
  const tapT = WT('plans', 'LOGS') - 0.45;
  const push = eInOut(prog(t, tapT + 0.25, tapT + 0.6));
  const ph = {
    cardHi: prog(t, T('plans') + 0.05, T('plans') + 0.3) * (1 - prog(t, tapT - 0.1, tapT + 0.1)),
    tap: prog(t, tapT, tapT + 0.45),
    done: [0, 1, 2].map(i => prog(t, WT('plans', 'EVERY') + 0.05 + i * 0.32, WT('plans', 'EVERY') + 0.3 + i * 0.32)),
    coachHi: prog(t, T('next'), T('next') + 0.3),
  };
  if (push < 1) { ctx.save(); ctx.translate(-390 * push, 0); screenToday(t, ph); ctx.restore(); }
  if (push > 0) { ctx.save(); ctx.translate(390 * (1 - push), 0); screenLog(t, ph); ctx.restore(); }
  // tab bar
  ctx.fillStyle = 'rgba(16,17,20,0.96)'; ctx.fillRect(0, 760, 390, 80);
  ctx.strokeStyle = '#3A3C43'; ctx.lineWidth = 2;
  [55, 125, 195, 265, 335].forEach((xx, i) => {
    ctx.strokeStyle = i === 2 ? C.blue : '#55575E';
    ctx.beginPath(); ctx.arc(xx, 790, 9, 0, 7); ctx.stroke();
  });
  ctx.restore();
  ctx.restore();
  return { x, y, k, sx, sy };
}
function callouts(t, phone) {
  if (!phone) return;
  const out = prog(t, T('cta') - 0.35, T('cta') - 0.1);
  // 1: planned workout
  const c1 = prog(t, T('plans') + 0.1, T('plans') + 0.4) * (1 - prog(t, WT('plans', 'LOGS') - 0.3, WT('plans', 'LOGS') - 0.05));
  if (c1 > 0) {
    ctx.save(); ctx.globalAlpha = clamp(c1 * 2) * (1 - out); ctx.translate(W / 2, 300); ctx.scale(eBack(c1), eBack(c1));
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#141518'; rrect(-340, -95, 680, 190, 26); ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.strokeStyle = C.blue; ctx.lineWidth = 3; ctx.stroke();
    txt('TODAY · PLANNED FOR YOU', -308, -46, { font: '600 22px Archivo', color: C.grey, ls: 3 });
    txt('Upper A', -308, 10, { font: '850 50px Archivo', color: '#fff', stretch: 'semi-expanded' });
    txt('7 exercises · 18 sets', -308, 56, { font: '500 26px Archivo', color: C.grey });
    ['bench', 'row', 'press'].forEach((k, i) => thumb(68 + i * 90, -40, 80, k));
    ctx.restore();
  }
  // 2: coach next
  const c2 = prog(t, T('next') + 0.05, T('next') + 0.35) * (1 - prog(t, T('beat') - 0.15, T('beat') + 0.05));
  if (c2 > 0) {
    ctx.save(); ctx.globalAlpha = clamp(c2 * 2); ctx.translate(W / 2, 300); ctx.scale(eBack(c2), eBack(c2));
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#121620'; rrect(-340, -100, 680, 200, 26); ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.strokeStyle = blueGrad(-340, 340); ctx.lineWidth = 4; ctx.stroke();
    anvilGlyph(-310, -78, 40, C.blue);
    txt('ANVIL COACH', -260, -46, { font: '700 24px Archivo', color: C.blue, ls: 3.5 });
    txt('NEXT: 82.5 KG × 8', -310, 22, { font: '800 72px BarlowC', color: '#fff', ls: 1 });
    txt('+2.5 kg · you hit every set last time', -310, 70, { font: '500 26px Archivo', color: C.grey });
    ctx.restore();
  }
  // 3: what to beat
  const c3 = prog(t, T('beat') + 0.0, T('beat') + 0.3);
  if (c3 > 0 && out < 1) {
    ctx.save(); ctx.globalAlpha = clamp(c3 * 2) * (1 - out); ctx.translate(W / 2, 300); ctx.scale(eBack(c3), eBack(c3));
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#F4F4F2'; rrect(-340, -110, 680, 220, 26); ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.strokeStyle = C.blue; ctx.lineWidth = 4; ctx.stroke();
    txt('Set 1', -306, -42, { font: '850 50px Archivo', color: '#0B0B0C', stretch: 'semi-expanded' });
    const lf = '600 28px Archivo', lt = 'Last time 80 kg × 8', lw = tw(lt, lf) + 28;
    ctx.strokeStyle = C.blue; ctx.lineWidth = 3; rrect(-306 + 150, -78, lw, 50, 10); ctx.stroke();
    txt(lt, -306 + 164, -44, { font: lf, color: '#3B4A66' });
    ctx.fillStyle = '#E4E5E8'; rrect(-306, 2, 612, 84, 14); ctx.fill();
    txt('TO BEAT', -280, 52, { font: '700 22px Archivo', color: '#6B6E76', ls: 3 });
    txt('82.5 kg', 280, 60, { font: '800 64px BarlowC', color: '#0B0B0C', align: 'right' });
    ctx.restore();
  }
}

// ---------------------------------------------------------------- CTA
function drawCTA(t) {
  const t0 = T('cta') - 0.15;
  if (t < t0) return;
  screenSpace();
  // FREE
  const a1 = prog(t, t0, t0 + 0.28);
  const a2 = prog(t, WT('cta', 'COMMENT') + 0.02, WT('cta', 'COMMENT') + 0.3);
  const a3 = prog(t, WT('cta', 'SEND'), WT('cta', 'SEND') + 0.3);
  const a4 = prog(t, WT('cta', 'APP'), WT('cta', 'APP') + 0.3);
  const cy = 860;
  if (a1 > 0) {
    ctx.save(); ctx.translate(W / 2, cy - 190); ctx.rotate(-0.035); const s = lerp(1.8, 1, eOut(a1)); ctx.scale(s, s); ctx.globalAlpha = clamp(a1 * 2.5);
    const f = '800 84px BarlowC', w = tw('FREE', f, 3) + 64;
    ctx.fillStyle = '#F4F4F2'; rrect(-w / 2, -58, w, 116, 14); ctx.fill();
    ctx.strokeStyle = C.blue; ctx.lineWidth = 6; ctx.stroke();
    txt('FREE', 0, 4, { font: f, color: C.blueD, align: 'center', base: 'middle', ls: 3 });
    ctx.restore();
  }
  if (a2 > 0) {
    ctx.save(); ctx.translate(W / 2, cy); const s = lerp(1.6, 1, eOut(a2)); ctx.scale(s, s); ctx.globalAlpha = clamp(a2 * 2.5);
    const f = '800 128px BarlowC';
    const w1 = tw('COMMENT ', f, 2), w2 = tw('LIFT', f, 2), w = w1 + w2 + 80;
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 16;
    ctx.fillStyle = '#F4F4F2'; rrect(-w / 2, -88, w, 176, 18); ctx.fill(); ctx.shadowColor = 'transparent';
    txt('COMMENT ', -w / 2 + 40, 6, { font: f, color: '#0B0B0C', base: 'middle', ls: 2 });
    ctx.save();
    const gx = -w / 2 + 40 + w1;
    const g = ctx.createLinearGradient(gx, 0, gx + w2, 0);
    g.addColorStop(0, '#3F6FD6'); g.addColorStop(0.5, '#7FA9F8'); g.addColorStop(1, '#3F6FD6');
    txt('LIFT', gx, 6, { font: f, color: g, base: 'middle', ls: 2 });
    ctx.restore();
    ctx.restore();
  }
  if (a3 > 0) {
    ctx.save(); ctx.translate(W / 2, cy + 160); ctx.scale(eBack(a3), eBack(a3));
    const f = '800 50px BarlowC', s = "WE'LL SEND YOU THE APP", w = tw(s, f, 2) + 60;
    ctx.fillStyle = '#0B0B0C'; rrect(-w / 2, -40, w, 80, 12); ctx.fill();
    ctx.strokeStyle = C.blue; ctx.lineWidth = 3; ctx.stroke();
    txt(s, 0, 3, { font: f, color: '#F4F4F2', align: 'center', base: 'middle', ls: 2 });
    ctx.restore();
  }
  if (a4 > 0) {
    [['App Store', -170], ['Google Play', 170]].forEach(([s, dx], i) => {
      const aa = eBack(prog(t, WT('cta', 'APP') + i * 0.08, WT('cta', 'APP') + 0.3 + i * 0.08));
      ctx.save(); ctx.translate(W / 2 + dx, cy + 280); ctx.scale(aa, aa);
      ctx.fillStyle = '#000'; rrect(-150, -42, 300, 84, 16); ctx.fill();
      ctx.strokeStyle = '#5A5C63'; ctx.lineWidth = 2; ctx.stroke();
      // generic download glyph
      ctx.strokeStyle = '#F4F4F2'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-104, -18); ctx.lineTo(-104, 12); ctx.moveTo(-116, 2); ctx.lineTo(-104, 14); ctx.lineTo(-92, 2); ctx.moveTo(-118, 22); ctx.lineTo(-90, 22); ctx.stroke();
      txt('Download on', -70, -10, { font: '500 20px Archivo', color: C.grey });
      txt(s, -70, 22, { font: '800 30px Archivo', color: '#F4F4F2' });
      ctx.restore();
    });
  }
}

// ---------------------------------------------------------------- SFX cue list
let CUES = [];
function cue(t, type, gain = 1) { CUES.push({ t: +t.toFixed(3), type, gain }); }

// ---------------------------------------------------------------- scene build
function build() {
  buildPhase();
  CAMKEYS = [
    [0, 'duo'], [T('easier') - 0.12, 'A'], [T('harder') - 0.12, 'B'], [T('exact') - 0.12, 'duo'],
    [T('watch') - 0.15, 'A'], [T('long') - 0.15, 'B'], [T('multiply') - 0.15, 'duo'],
  ];
  CAMKEYS.slice(1).forEach(k => cue(k[0], 'whoosh', 0.8));
  cue(0.15, 'pop', 0.7); cue(0.25, 'pop', 0.7);
  cue(WT('same', 'SAME'), 'pop');
  cue(T('easier') + 0.05, 'pop'); cue(T('harder') + 0.05, 'pop'); cue(T('exact') + 0.05, 'pop');
  cue(WT('simple', 'NOT'), 'hit');
  cue(T('watch') + 0.1, 'pop', 0.7);
  cue(T('watch') + 0.6, 'rise', 0.6);
  cue(WT('short', 'THIRTY'), 'ding');
  cue(T('long') + 0.1, 'pop', 0.7); cue(T('long') + 0.3, 'rise', 0.6);
  cue(WT('long2', 'FORTY'), 'ding');
  cue(WT('pct', 'TWENTY'), 'ding', 0.9);
  cue(T('multiply') + 0.2, 'pop', 0.7);
  for (let i = 1; i <= 10; i++) {
    // rep i completes when phase hits REP0 + i
    const tt = REP_W0 + (REP_W1 - REP_W0) * (i / 10);
    cue(tt, 'tick', 0.8);
  }
  cue(T('extra') + 0.05, 'ding');
  cue(0.4, 'pop', 0.8);
  cue(T('weeks') - 0.05, 'whoosh', 0.7);
  cue(WT('weeks', 'THREE'), 'pop', 0.8); cue(WT('weeks', 'TWICE'), 'pop', 0.8); cue(WT('weeks', 'TWELVE'), 'pop', 0.8);
  for (let i = 0; i < 12; i++) cue(lerp(WT('weeks', 'THREE'), E('weeks') + 0.1, (i + 1) / 12), 'tick', 0.45);
  cue(E('weeks') + 0.15, 'pop', 0.9);
  cue(T('building') - 0.05, 'rise', 1.0);
  cue(T('building') + 2.1, 'ding', 1.0);
  cue(WT('building', 'TWENTY'), 'hit', 0.8);
  cue(T('lever') - 0.15, 'whoosh', 0.7);
  cue(T('lever') + 0.05, 'pop', 0.7); cue(T('lever') + 0.13, 'pop', 0.7);
  cue(WT('weaker', 'NOT'), 'pop');
  cue(T('compare') + 0.05, 'pop', 0.8);
  cue(T('built') - 0.3, 'rise', 0.9);
  cue(WT('built', 'ANVIL'), 'clang', 0.8);
  cue(T('plans') + 0.1, 'pop', 0.8);
  cue(WT('plans', 'LOGS') - 0.45, 'tap');
  for (let i = 0; i < 3; i++) cue(WT('plans', 'EVERY') + 0.05 + i * 0.32, 'tick', 0.9);
  cue(T('next') + 0.05, 'ding', 0.9);
  cue(T('beat'), 'pop');
  cue(T('cta') - 0.15, 'hit');
  cue(WT('cta', 'COMMENT') + 0.02, 'clang', 1.0);
  cue(WT('cta', 'SEND'), 'pop');
  cue(WT('cta', 'APP'), 'pop', 0.7);
  CUES.sort((a, b) => a.t - b.t);
}

// ---------------------------------------------------------------- frame
function background(cam) {
  screenSpace();
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  let g = ctx.createRadialGradient(W / 2, 760, 40, W / 2, 760, 1000);
  g.addColorStop(0, '#22262F'); g.addColorStop(0.55, '#121318'); g.addColorStop(1, '#0B0B0C');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const fy = cam.sy - (-45 - cam.cy) * cam.s;
  g = ctx.createLinearGradient(0, fy, 0, H);
  g.addColorStop(0, '#17191E'); g.addColorStop(0.4, '#0F1013'); g.addColorStop(1, '#0B0B0C');
  ctx.fillStyle = g; ctx.fillRect(0, fy, W, H - fy);
  g = ctx.createLinearGradient(0, fy - 2, 0, fy + 2);
  ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(0, fy - 1, W, 2);
  return fy;
}

function render(t) {
  performanceT = t;
  CAMNOW = camAt(t);
  const fy = background(CAMNOW);

  // ---- per-scene lifter options
  const optA = {}, optB = {};
  const inS = (a, b) => t >= a && t < b;
  if (inS(T('harder') - 0.12, T('exact') - 0.12)) optB.strain = prog(t, T('harder'), T('harder') + 0.3), optB.muscle = 0.95;
  if (inS(WT('simple', 'NOT'), T('watch'))) optB.strain = 0.7;
  if (inS(T('long') - 0.15, T('multiply'))) optB.plateBlue = true;
  if (inS(T('lever'), T('weaker'))) {
    const a = prog(t, T('lever') + 0.1, T('lever') + 0.5);
    optA.armGlow = 'rgba(244,244,242,0.9)'; optA.armGlowA = a * 0.55;
    optB.armGlow = C.blue; optB.armGlowA = a; optB.muscle = 0.95;
    optB.strain = prog(t, T('bottom'), T('bottom') + 0.3);
  }
  if (t >= T('weaker')) { optB.muscle = 0.75; }

  const rA = drawLifter(LIFT.A, t, optA);
  const rB = drawLifter(LIFT.B, t, optB);

  // torque arcs
  if (inS(T('lever'), T('weaker') + 0.2)) {
    const a = prog(t, T('lever') + 0.2, T('lever') + 0.6) * (1 - prog(t, T('weaker'), T('weaker') + 0.2));
    drawTorque(LIFT.A, rA.pose, '#F4F4F2', a * 0.7, 1.4);
    drawTorque(LIFT.B, rB.pose, C.blue, a, 2.4);
  }

  // bar path overlays
  if (inS(T('watch') - 0.15, T('long') - 0.1))
    drawPath(LIFT.A, t, { t0: T('watch') + 0.6, color: '#F4F4F2', label: { t0: WT('short', 'THIRTY'), text: '38 CM', bg: 'white' } });
  if (inS(T('long') - 0.15, T('multiply') - 0.1))
    drawPath(LIFT.B, t, {
      t0: T('long') + 0.3, color: C.blue, label: { t0: WT('long2', 'FORTY'), text: '46 CM', bg: 'blue' },
      ref: { t0: WT('pct', 'TWENTY'), y: LIFT.A.yLock },
    });

  screenSpace();
  // ---- distance meters (multiply scene)
  if (inS(T('multiply') - 0.1, T('weeks') + 0.2)) {
    const a = prog(t, T('multiply'), T('multiply') + 0.35) * (1 - prog(t, T('weeks') - 0.1, T('weeks') + 0.15));
    const ph = phaseAt(t);
    const done = clamp(ph - REP0, 0, 10);
    const comp = Math.floor(done), f = frac(done);
    const pressPart = done >= 10 ? 0 : (f < 0.53 ? 0 : (f < 0.93 ? eInOut((f - 0.53) / 0.4) : 1));
    const reps = Math.min(10, comp + pressPart);
    [['A', '#F4F4F2'], ['B', C.blue]].forEach(([k, col]) => {
      const L = LIFT[k];
      const d = reps * L.rom / 100;
      const left = toScreen(L, -26, 0)[0], right = toScreen(L, 100, 0)[0];
      const bw = right - left, y = fy + 70;
      ctx.save(); ctx.globalAlpha = a;
      txt(k === 'A' ? 'SHORT ARMS' : 'LONG ARMS', left, y - 22, { font: '700 28px BarlowC', color: C.grey, ls: 2 });
      const hl = k === 'A' ? prog(t, T('shortsum'), T('shortsum') + 0.2) * (1 - prog(t, T('longsum'), T('longsum') + 0.2))
        : prog(t, T('longsum'), T('longsum') + 0.2);
      txt(d.toFixed(1) + ' m', right, y - 18, { font: `800 ${Math.round(46 + 14 * hl)}px BarlowC`, color: k === 'B' ? C.blue : '#F4F4F2', align: 'right' });
      ctx.fillStyle = '#1A1B20'; rrect(left, y, bw, 22, 11); ctx.fill();
      const fw = bw * d / 4.6;
      if (fw > 2) { ctx.fillStyle = k === 'B' ? blueGrad(left, left + bw) : '#F4F4F2'; rrect(left, y, fw, 22, 11); ctx.fill(); }
      ctx.restore();
    });
    const rep = Math.max(1, Math.min(10, comp + (done < 10 ? 1 : 0)));
    tag(`REP ${rep} / 10`, 'total bar travel', W - 40, 270, { bg: 'dark', size: 50, anchor: 'right', a: a });
    // banner
    const ba = prog(t, T('extra') + 0.05, T('extra') + 0.35) * (1 - prog(t, T('weeks') - 0.1, T('weeks') + 0.15));
    tag('+0.8 METERS', '≈ 2 EXTRA REPS NOBODY COUNTS', W / 2, 520, { bg: 'blue', size: 74, a: ba });
  }

  // ---- top cards
  const cardsA = (1 - prog(t, T('easier') - 0.15, T('easier') - 0.05)) + prog(t, T('exact') - 0.1, T('exact')) * (1 - prog(t, T('watch') - 0.2, T('watch') - 0.1)) * 0.5;
  if (t < T('watch')) compareCards(t, t < T('easier') ? 0.15 : T('exact') - 0.1, clamp(cardsA),
    { title: 'SHORT ARMS', sub: '1.72 m wingspan', pill: '80 KG' }, { title: 'LONG ARMS', sub: '1.98 m wingspan', pill: '80 KG' });
  if (inS(T('lever') - 0.1, T('weaker')))
    compareCards(t, T('lever'), 1 - prog(t, T('weaker') - 0.2, T('weaker')),
      { title: 'SHORT LEVER', sub: '80 kg · less torque', pill: 'LESS' }, { title: 'LONG LEVER', sub: '80 kg · MORE torque', pill: 'MORE' });

  // ---- tags
  tag('LONG ARMS = WEAK BENCH?', null, W / 2, 520, { bg: 'white', size: 58, a: prog(t, 0.35, 0.65) * (1 - prog(t, WT('same', 'SAME') - 0.1, WT('same', 'SAME'))) });
  tag('SAME 80 KG', null, W / 2, 520, { bg: 'blue', size: 62, a: prog(t, WT('same', 'SAME'), WT('same', 'SAME') + 0.28) * (1 - prog(t, T('easier') - 0.2, T('easier') - 0.1)) });
  tag('EASIER?', 'short arms · 80 kg', W - 40, 280, { bg: 'green', size: 60, anchor: 'right', a: prog(t, T('easier'), T('easier') + 0.28) * (1 - prog(t, T('harder') - 0.15, T('harder') - 0.1)) });
  tag('HARDER?', 'long arms · 80 kg', W - 40, 280, { bg: 'red', size: 60, anchor: 'right', a: prog(t, T('harder'), T('harder') + 0.28) * (1 - prog(t, T('exact') - 0.15, T('exact') - 0.1)) });
  tag('EXACT SAME?', null, W / 2, 500, { bg: 'white', size: 62, a: prog(t, T('exact'), T('exact') + 0.28) * (1 - prog(t, WT('simple', 'NOT') - 0.05, WT('simple', 'NOT'))) });
  tag('NOT THAT SIMPLE', null, W / 2, 500, {
    bg: 'red', size: 66, rot: -0.04, shake: 4 * (1 - prog(t, WT('simple', 'NOT'), WT('simple', 'NOT') + 0.5)),
    a: prog(t, WT('simple', 'NOT'), WT('simple', 'NOT') + 0.25) * (1 - prog(t, T('watch') - 0.2, T('watch') - 0.1)),
  });
  // solo chips
  const sa = prog(t, T('watch') + 0.05, T('watch') + 0.3) * (1 - prog(t, T('long') - 0.2, T('long') - 0.1));
  tag('SHORT ARMS · 80 KG', 'lockout → chest', W - 40, 270, { bg: 'dark', size: 46, anchor: 'right', a: sa });
  tag('38 CM / REP', null, W - 40, 390, { bg: 'white', size: 50, anchor: 'right', a: prog(t, WT('short', 'THIRTY'), WT('short', 'THIRTY') + 0.28) * (1 - prog(t, T('long') - 0.2, T('long') - 0.1)) });
  const sb = prog(t, T('long') + 0.05, T('long') + 0.3) * (1 - prog(t, T('multiply') - 0.2, T('multiply') - 0.1));
  tag('LONG ARMS · 80 KG', 'same bar weight', W - 40, 270, { bg: 'dark', size: 46, anchor: 'right', a: sb });
  const pctT = WT('pct', 'TWENTY');
  tag('46 CM / REP', null, W - 40, 390, { bg: 'blue', size: 50, anchor: 'right', a: prog(t, WT('long2', 'FORTY'), WT('long2', 'FORTY') + 0.28) * (1 - prog(t, pctT - 0.1, pctT)) });
  tag('46 CM · +21%', 'further on every single rep', W - 40, 400, { bg: 'blue', size: 50, anchor: 'right', a: prog(t, pctT, pctT + 0.28) * (1 - prog(t, T('multiply') - 0.2, T('multiply') - 0.1)) });
  // not weaker / compare
  const nw = prog(t, WT('weaker', 'NOT'), WT('weaker', 'NOT') + 0.28) * (1 - prog(t, T('built') - 0.35, T('built') - 0.2));
  tag('NOT WEAKER', "you're doing more work", W - 40, 280, { bg: 'blue', size: 60, anchor: 'right', a: nw });

  tag('YOU  VS.  YOUR LAST TIME', null, W / 2, 520, { bg: 'white', size: 56, a: prog(t, T('compare') + 0.05, T('compare') + 0.3) * (1 - prog(t, T('built') - 0.35, T('built') - 0.2)) });
  // ---- dim world for weeks/building, phone / CTA
  const dimW = prog(t, T('weeks') - 0.1, T('weeks') + 0.25) * (1 - prog(t, T('lever') - 0.3, T('lever') - 0.05));
  const dim = Math.max(dimW * 0.9, prog(t, T('built') - 0.35, T('built') + 0.1));
  if (dim > 0) {
    ctx.fillStyle = `rgba(8,8,9,${0.8 * dim})`; ctx.fillRect(0, 0, W, H);
  }
  drawWeeks(t);
  const phone = drawPhone(t);
  screenSpace();
  callouts(t, phone);
  drawCTA(t);

  // ---- vignette
  const g = ctx.createRadialGradient(W / 2, H * 0.47, H * 0.32, W / 2, H * 0.47, H * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // ---- logo + captions on top
  const logoBig = prog(t, T('cta') + 0.0, T('cta') + 0.5);
  drawLogo(40, 112, 1);
  drawCaption(t);
}

// ---------------------------------------------------------------- 12 weeks grid + building
function drawWeeks(t) {
  const t0 = T('weeks') - 0.05, t1 = T('lever') - 0.25;
  if (t < t0 || t > t1 + 0.3) return;
  screenSpace();
  const out = prog(t, t1, t1 + 0.3);
  // chips: 3 SETS × 2 / WEEK × 12 WEEKS = 72 SETS
  const chips = [['3 SETS', WT('weeks', 'THREE'), 'dark'], ['× 2 / WEEK', WT('weeks', 'TWICE'), 'dark'], ['× 12 WEEKS', WT('weeks', 'TWELVE'), 'dark'], ['= 72 SETS', E('weeks') + 0.15, 'blue']];
  const font = '800 40px BarlowC';
  const ws = chips.map(c => tw(c[0], font, 1) + 34);
  let x = W / 2 - (ws.reduce((a, b) => a + b, 0) + 12 * 3) / 2;
  ctx.save(); ctx.globalAlpha = 1 - out;
  chips.forEach((c, i) => {
    const a = prog(t, c[1], c[1] + 0.25);
    if (a > 0) pill(c[0], x, 290, { bg: c[2], size: 40, pop: eBack(a) });
    x += ws[i] + 12;
  });
  ctx.restore();
  // grid (like ANVIL's calendar) -> fades as the building rises
  const tb = T('building') - 0.05;
  const gOut = prog(t, tb, tb + 0.35);
  if (gOut < 1) {
    const cw = 62, ch = 40, gap = 12, gw = 12 * cw + 11 * gap, gx = (W - gw) / 2, gy = 620;
    const fill0 = WT('weeks', 'THREE'), fill1 = E('weeks') + 0.1;
    const nFill = 72 * prog(t, fill0, fill1);
    ctx.save(); ctx.globalAlpha = (1 - gOut) * prog(t, t0, t0 + 0.25);
    ctx.translate(W / 2, gy + 180); ctx.scale(1 - 0.15 * gOut, 1 - 0.15 * gOut); ctx.translate(-W / 2, -(gy + 180));
    txt('12 WEEKS · 2 SESSIONS · 3 SETS', W / 2, gy - 34, { font: '600 26px Archivo', color: C.grey, align: 'center', ls: 4 });
    ctx.fillStyle = '#121316'; rrect(gx - 28, gy - 10, gw + 56, 6 * ch + 5 * gap + 20 + 50, 26); ctx.fill();
    for (let c = 0; c < 12; c++) for (let r = 0; r < 6; r++) {
      const idx = c * 6 + r;
      const on = clamp(nFill - idx);
      ctx.fillStyle = '#1C1D22'; rrect(gx + c * (cw + gap), gy + 10 + r * (ch + gap), cw, ch, 10); ctx.fill();
      if (on > 0) {
        ctx.save(); ctx.globalAlpha *= on;
        ctx.fillStyle = '#2F4F8F'; rrect(gx + c * (cw + gap), gy + 10 + r * (ch + gap), cw, ch, 10); ctx.fill();
        ctx.restore();
      }
    }
    txt(`+${(0.8 * Math.floor(nFill)).toFixed(1)} m extra`, W / 2, gy + 6 * (ch + gap) + 50, { font: '800 40px BarlowC', color: C.blue, align: 'center', ls: 1 });
    ctx.restore();
  }
  // building
  const bIn = prog(t, tb + 0.1, tb + 2.2);
  if (bIn > 0) {
    const g = eInOut(bIn);
    const bw = 300, fullH = 760, baseY = 1290, floors = 20, fh = fullH / floors;
    const bx = W / 2 - bw / 2 + 40, hNow = fullH * g, top = baseY - hNow;
    ctx.save(); ctx.globalAlpha = 1 - out;
    // ground line
    ctx.fillStyle = '#2A2C33'; ctx.fillRect(140, baseY, 800, 4);
    // glow
    let gr = ctx.createRadialGradient(bx + bw / 2, baseY - hNow / 2, 20, bx + bw / 2, baseY - hNow / 2, 520);
    gr.addColorStop(0, 'rgba(91,141,239,0.20)'); gr.addColorStop(1, 'rgba(91,141,239,0)');
    ctx.fillStyle = gr; ctx.fillRect(0, top - 400, W, hNow + 600);
    // body
    ctx.fillStyle = '#14161C'; ctx.fillRect(bx, top, bw, hNow);
    ctx.strokeStyle = C.blue; ctx.lineWidth = 3; ctx.strokeRect(bx, top, bw, hNow);
    const litFloors = floors * g;
    for (let f = 0; f < floors; f++) {
      const fy = baseY - (f + 1) * fh;
      if (fy + fh < top - 0.5) break;
      const lit = clamp(litFloors - f);
      for (let w = 0; w < 5; w++) {
        const wx = bx + 22 + w * 54, wy = fy + 9;
        if (wy < top) continue;
        ctx.fillStyle = lit > 0.5 ? (((f * 7 + w * 3) % 5) ? '#9DB9F5' : '#5B8DEF') : '#22252D';
        ctx.fillRect(wx, wy, 36, fh - 18);
      }
    }
    // roof cap
    ctx.fillStyle = C.blue; ctx.fillRect(bx - 8, top - 6, bw + 16, 8);
    // tiny person for scale
    ctx.fillStyle = '#F4F4F2';
    const px = bx - 60;
    circle(px, baseY - 30, 6, '#F4F4F2'); ctx.fillRect(px - 4, baseY - 24, 8, 14); ctx.fillRect(px - 4, baseY - 10, 3, 10); ctx.fillRect(px + 1, baseY - 10, 3, 10);
    txt('YOU', px, baseY + 40, { font: '700 26px BarlowC', color: C.grey, align: 'center', ls: 2 });
    // height ruler + counter
    const rx = bx - 30;
    ctx.strokeStyle = 'rgba(244,244,242,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(rx, baseY); ctx.lineTo(rx, top); ctx.stroke();
    for (let m = 0; m <= 57.6; m += 10) {
      const yy = baseY - fullH * m / 57.6; if (yy < top) break;
      ctx.beginPath(); ctx.moveTo(rx - 10, yy); ctx.lineTo(rx, yy); ctx.stroke();
      if (m > 0) txt(m + ' m', rx - 18, yy + 9, { font: '600 24px Barlow', color: C.grey, align: 'right' });
    }
    pill(`${(57.6 * g).toFixed(1)} M`, bx + bw + 24, Math.max(top, 300), { bg: 'blue', size: 52, pop: 1 });
    ctx.restore();
    const lab = prog(t, WT('building', 'TWENTY'), WT('building', 'TWENTY') + 0.28) * (1 - out);
    tag('≈ 20-STORY BUILDING', null, W / 2, 420, { bg: 'white', size: 58, a: lab });
  }
}

// ---------------------------------------------------------------- boot
window.ready = (async () => {
  TL = await (await fetch(window.TIMELINE_URL || 'out/timeline.json')).json();
  const fams = ['800 70px BarlowC', '700 20px BarlowC', '600 20px BarlowC', '500 20px Barlow', '600 20px Barlow', '700 20px Barlow',
    '800 20px Archivo', '500 20px Archivo', '400 20px ArchivoBlack'];
  await Promise.all(fams.map(f => document.fonts.load(f)));
  await document.fonts.ready;
  build();
  const q = new URLSearchParams(location.search);
  render(q.has('t') ? parseFloat(q.get('t')) : 1);
  return { duration: TL.duration, cues: CUES };
})();
window.renderFrame = (t, q = 0.93) => { render(t); return cv.toDataURL('image/jpeg', q); };
