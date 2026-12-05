// Shared helpers for the short ANVIL videos (loaded after engine.js, before a scene file).

// Phone that rises in at t0 and drops out at t1; drawScreen(k) draws in 390-pt screen coordinates.
function phoneFrame(t, t0, t1, drawScreen) {
  const inA = eOut(prog(t, t0, t0 + 0.55)), outA = eInOut(prog(t, t1, t1 + 0.4));
  if (inA <= 0 || outA >= 1) return null;
  const pw = 600, phh = 1230, x = (W - pw) / 2, y = 380 + (1 - inA) * 1500 + outA * 1400;
  screenSpace();
  ctx.save();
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
  txt('9:41', 34, 34, { font: '700 16px Archivo', color: '#fff' });
  ctx.fillStyle = '#000'; rrect(140, 12, 110, 32, 16); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; rrect(326, 24, 26, 12, 4); ctx.stroke(); ctx.fillStyle = '#fff'; rrect(328.5, 26.5, 18, 7, 2); ctx.fill();
  drawScreen();
  ctx.fillStyle = 'rgba(16,17,20,0.96)'; ctx.fillRect(0, 760, 390, 80);
  ctx.lineWidth = 2;
  [55, 125, 195, 265, 335].forEach((xx, i) => { ctx.strokeStyle = i === 3 ? C.blue : '#55575E'; ctx.beginPath(); ctx.arc(xx, 790, 9, 0, 7); ctx.stroke(); });
  ctx.restore();
  ctx.restore();
  return { x, y };
}

// Card that pops in above the phone. inner(ctx) draws relative to the card centre.
function calloutCard(a, y, h, light, inner) {
  if (a <= 0) return;
  screenSpace();
  ctx.save(); ctx.globalAlpha = clamp(a * 2); ctx.translate(W / 2, y); const s = eBack(clamp(a)); ctx.scale(s, s);
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
  ctx.fillStyle = light ? '#F4F4F2' : '#121620'; rrect(-340, -h / 2, 680, h, 26); ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.strokeStyle = light ? C.blue : blueGrad(-340, 340); ctx.lineWidth = 4; ctx.stroke();
  inner();
  ctx.restore();
}

// ANVIL "Progress" screen (matches the app's dark Progress page). g: 0..1 growth.
function screenProgress(t, g, tons, sessions, sets) {
  txt('Progress', 24, 100, { font: '850 34px Archivo', color: '#fff', stretch: 'semi-expanded' });
  txt('What the training added up to', 24, 126, { font: '500 16px Archivo', color: C.grey });
  ctx.fillStyle = '#141518'; rrect(16, 146, 358, 250, 20); ctx.fill();
  txt('THIS MONTH', 32, 178, { font: '600 12px Archivo', color: C.grey, ls: 2.4 });
  txt((tons * g).toFixed(1) + ' t', 32, 228, { font: '850 44px Archivo', color: '#fff', stretch: 'semi-expanded' });
  txt('total volume', 190, 226, { font: '500 15px Archivo', color: C.grey });
  // weekly bars
  const bars = [0.78, 0.92, 0.97, 1.0];
  bars.forEach((b, i) => {
    const bh = 120 * b * clamp(g * 1.4 - i * 0.12);
    ctx.fillStyle = '#5B8DEF'; rrect(40 + i * 82, 376 - bh, 60, bh, 6); ctx.fill();
    txt('W' + (i + 1), 70 + i * 82, 392, { font: '600 11px Archivo', color: C.dim, align: 'center' });
  });
  ctx.fillStyle = '#141518'; rrect(16, 412, 358, 100, 20); ctx.fill();
  [['SESSIONS', String(Math.round(sessions * g))], ['SETS', String(Math.round(sets * g))], ['VOLUME', (tons * g).toFixed(0) + ' t']].forEach(([l, v], i) => {
    txt(l, 32 + i * 118, 444, { font: '600 11px Archivo', color: C.grey, ls: 2 });
    txt(v, 32 + i * 118, 488, { font: '850 30px Archivo', color: '#fff', stretch: 'semi-expanded' });
  });
  // calendar (3 sessions a week)
  ctx.fillStyle = '#141518'; rrect(16, 528, 358, 200, 20); ctx.fill();
  txt('THIS MONTH', 32, 558, { font: '600 12px Archivo', color: C.grey, ls: 2.4 });
  txt(`${Math.round(sessions * g)} sessions`, 358, 558, { font: '500 14px Archivo', color: C.grey, align: 'right' });
  let n = 0;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
    const on = (c === 0 || c === 2 || c === 4) && (n++ < sessions * g);
    ctx.fillStyle = on ? '#2F4F8F' : '#1C1D22'; rrect(32 + c * 47, 576 + r * 36, 40, 26, 7); ctx.fill();
  }
}

// Side-view car icon centred at (x, y), width w.
function carIcon(x, y, w, a) {
  if (a <= 0) return;
  ctx.save(); ctx.translate(x, y); const s = w / 200 * eBack(clamp(a)); ctx.scale(s, s); ctx.globalAlpha = clamp(a * 2);
  ctx.fillStyle = '#E9E9EA';
  ctx.beginPath();
  ctx.moveTo(-95, 20); ctx.lineTo(-95, -5); ctx.quadraticCurveTo(-92, -18, -70, -20);
  ctx.lineTo(-45, -22); ctx.lineTo(-22, -46); ctx.quadraticCurveTo(-15, -52, 0, -52);
  ctx.lineTo(38, -52); ctx.quadraticCurveTo(50, -52, 58, -40); ctx.lineTo(72, -22);
  ctx.quadraticCurveTo(95, -18, 97, -2); ctx.lineTo(97, 20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5B8DEF';
  ctx.beginPath(); ctx.moveTo(-34, -24); ctx.lineTo(-17, -42); ctx.lineTo(8, -42); ctx.lineTo(8, -24); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(16, -24); ctx.lineTo(16, -42); ctx.lineTo(38, -42); ctx.quadraticCurveTo(46, -42, 51, -34); ctx.lineTo(58, -24); ctx.closePath(); ctx.fill();
  [-55, 58].forEach(wx => { circle(wx, 20, 20, '#1A1B1F'); circle(wx, 20, 9, '#8C9099'); });
  ctx.restore();
}

// Stylised blue whale centred at (x, y), width w.
function whale(x, y, w, a, t) {
  if (a <= 0) return;
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2.2) * 8); const s = w / 900; ctx.scale(s, s); ctx.globalAlpha = clamp(a);
  ctx.rotate(Math.sin(t * 1.7) * 0.02);
  let g = ctx.createLinearGradient(0, -120, 0, 120);
  g.addColorStop(0, '#6E9BF2'); g.addColorStop(0.55, '#3F6FD6'); g.addColorStop(1, '#22417F');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-430, 10);
  ctx.bezierCurveTo(-420, -90, -260, -125, -80, -112);
  ctx.bezierCurveTo(120, -100, 260, -60, 330, -18);
  ctx.bezierCurveTo(360, 0, 380, 8, 400, 6);
  ctx.bezierCurveTo(380, 30, 330, 40, 280, 44);
  ctx.bezierCurveTo(100, 70, -180, 100, -330, 80);
  ctx.bezierCurveTo(-400, 70, -435, 50, -430, 10); ctx.closePath(); ctx.fill();
  // tail fluke
  const fl = Math.sin(t * 3) * 14;
  ctx.beginPath(); ctx.moveTo(390, 6); ctx.bezierCurveTo(430, -10 + fl, 470, -60 + fl, 500, -80 + fl);
  ctx.bezierCurveTo(480, -30 + fl, 470, 0, 455, 12); ctx.bezierCurveTo(475, 30, 490, 70 - fl, 505, 95 - fl);
  ctx.bezierCurveTo(465, 80 - fl, 430, 40, 390, 6); ctx.fill();
  // belly grooves
  ctx.strokeStyle = 'rgba(220,232,255,0.35)'; ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-390 + i * 8, 40 + i * 7); ctx.quadraticCurveTo(-200, 70 + i * 8, -60 + i * 20, 72 + i * 4); ctx.stroke(); }
  // flipper + eye
  ctx.fillStyle = '#2C4F98'; ctx.beginPath(); ctx.moveTo(-200, 60); ctx.quadraticCurveTo(-150, 140, -90, 150); ctx.quadraticCurveTo(-130, 100, -150, 58); ctx.closePath(); ctx.fill();
  circle(-300, 0, 9, '#0B0B0C');
  ctx.restore();
}

// Big counter: label above, value + unit.
function bigCounter(label, value, unit, y, a) {
  if (a <= 0) return;
  screenSpace();
  ctx.save(); ctx.globalAlpha = clamp(a * 2);
  txt(label, W / 2, y - 92, { font: '600 26px Archivo', color: C.grey, align: 'center', ls: 5 });
  const vf = '800 150px BarlowC', uf = '800 64px BarlowC';
  const vw = tw(value, vf, 1), uw = tw(unit, uf, 1);
  const x0 = W / 2 - (vw + 16 + uw) / 2;
  txt(value, x0, y + 40, { font: vf, color: '#F4F4F2', ls: 1 });
  txt(unit, x0 + vw + 16, y + 40, { font: uf, color: C.blue, ls: 1 });
  ctx.restore();
}

const fmt = n => Math.round(n).toLocaleString('en-US');

function ctaCues() {
  cue(T('cta') - 0.15, 'hit');
  cue(WT('cta', 'COMMENT') + 0.02, 'clang', 1.0);
  cue(WT('cta', 'SEND'), 'pop');
  cue(WT('cta', 'APP'), 'pop', 0.7);
}

function finishFrame(t) {
  screenSpace();
  const g = ctx.createRadialGradient(W / 2, H * 0.47, H * 0.32, W / 2, H * 0.47, H * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  drawLogo(40, 112, 1);
  drawCaption(t);
}

function dimWorld(a) {
  if (a <= 0) return;
  screenSpace(); ctx.fillStyle = `rgba(8,8,9,${a})`; ctx.fillRect(0, 0, W, H);
}
