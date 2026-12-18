// All art is drawn in code: the spire, the lantern-keeper fox, every enemy.
import { SUITS } from './data.js';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

// Deterministic pseudo-random for scenery so frames don't shimmer.
function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

export function drawBackground(ctx, W, H, floor = 1, t = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  const heat = Math.min(1, floor / 12);
  g.addColorStop(0, heat > 0.7 ? '#2b0f1e' : '#1b1230');
  g.addColorStop(0.55, heat > 0.7 ? '#47182a' : '#2c1a3e');
  g.addColorStop(1, '#170d18');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // giant moon / ember sun behind the spire window
  const mx = W * 0.72, my = H * 0.30, mr = 150;
  const mg = ctx.createRadialGradient(mx, my, 10, mx, my, mr * 2.4);
  mg.addColorStop(0, 'rgba(255,190,110,0.55)');
  mg.addColorStop(0.4, 'rgba(255,120,60,0.18)');
  mg.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = mg; ctx.fillRect(mx - mr * 2.4, my - mr * 2.4, mr * 4.8, mr * 4.8);
  circle(ctx, mx, my, mr, '#ffb066');
  circle(ctx, mx - 42, my - 30, 26, 'rgba(230,120,60,0.5)');
  circle(ctx, mx + 55, my + 44, 18, 'rgba(230,120,60,0.45)');
  circle(ctx, mx + 20, my - 70, 13, 'rgba(230,120,60,0.4)');
  // stars / ash
  const r = rng(1234 + floor * 77);
  ctx.fillStyle = 'rgba(255,230,200,0.8)';
  for (let i = 0; i < 90; i++) {
    const x = r() * W, y = r() * H * 0.62, s = r() * 2 + 0.6;
    ctx.globalAlpha = 0.25 + r() * 0.6;
    ctx.fillRect(x, y, s, s);
  }
  ctx.globalAlpha = 1;
  // distant spire silhouettes
  ctx.fillStyle = '#241430';
  const towers = [[40, 300, 90], [150, 210, 64], [1010, 250, 80], [1130, 340, 110], [900, 180, 52]];
  for (const [x, h, w] of towers) {
    ctx.fillRect(x, H * 0.72 - h, w, h);
    poly(ctx, [[x - 8, H * 0.72 - h], [x + w / 2, H * 0.72 - h - 74], [x + w + 8, H * 0.72 - h]], '#241430');
    ctx.fillStyle = 'rgba(255,180,90,0.85)';
    for (let wy = H * 0.72 - h + 26; wy < H * 0.72 - 24; wy += 34) ctx.fillRect(x + w / 2 - 4, wy, 8, 12);
    ctx.fillStyle = '#241430';
  }
  // arched window frame
  ctx.strokeStyle = 'rgba(20,10,24,0.9)'; ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(60, H); ctx.lineTo(60, 240); ctx.quadraticCurveTo(W / 2, -140, W - 60, 240); ctx.lineTo(W - 60, H);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,170,90,0.20)'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(76, H); ctx.lineTo(76, 248); ctx.quadraticCurveTo(W / 2, -118, W - 76, 248); ctx.lineTo(W - 76, H);
  ctx.stroke();
  // stone floor
  const fg = ctx.createLinearGradient(0, H * 0.70, 0, H);
  fg.addColorStop(0, '#3a2233'); fg.addColorStop(1, '#1d101d');
  ctx.fillStyle = fg; ctx.fillRect(0, H * 0.72, W, H * 0.28);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.moveTo(i * (W / 8), H * 0.72); ctx.lineTo(i * (W / 8) - 90, H); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, H * 0.80); ctx.lineTo(W, H * 0.80); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, H * 0.90); ctx.lineTo(W, H * 0.90); ctx.stroke();
  // drifting embers
  for (let i = 0; i < 26; i++) {
    const seed = i * 137.5;
    const x = ((seed * 7.3) % W + Math.sin(t * 0.7 + seed) * 22 + W) % W;
    const y = H - ((t * (14 + (i % 5) * 6) + seed * 3.1) % (H * 0.85));
    ctx.globalAlpha = 0.35 + 0.4 * Math.sin(t * 3 + seed);
    circle(ctx, x, y, 2.2, '#ffb066');
  }
  ctx.globalAlpha = 1;
}

export function drawSuitIcon(ctx, suit, x, y, s) {
  const c = SUITS[suit];
  ctx.save(); ctx.translate(x, y);
  if (suit === 'ember') {
    poly(ctx, [[0, -s], [s * 0.72, s * 0.35], [s * 0.4, s], [-s * 0.4, s], [-s * 0.72, s * 0.35]], c.color);
    poly(ctx, [[0, -s * 0.35], [s * 0.36, s * 0.45], [s * 0.18, s * 0.85], [-s * 0.18, s * 0.85], [-s * 0.36, s * 0.45]], '#ffe3a3');
  } else if (suit === 'tide') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.85, s * 0.1, s * 0.62, s * 0.55);
    ctx.quadraticCurveTo(s * 0.4, s, 0, s);
    ctx.quadraticCurveTo(-s * 0.4, s, -s * 0.62, s * 0.55);
    ctx.quadraticCurveTo(-s * 0.85, s * 0.1, 0, -s);
    ctx.fillStyle = c.color; ctx.fill();
    ellipse(ctx, -s * 0.22, s * 0.35, s * 0.16, s * 0.3, 'rgba(255,255,255,0.65)', 0.4);
  } else if (suit === 'thorn') {
    ctx.strokeStyle = c.color; ctx.lineWidth = s * 0.34; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, s); ctx.quadraticCurveTo(s * 0.15, 0, 0, -s); ctx.stroke();
    poly(ctx, [[0, -s * 0.55], [s * 0.85, -s * 0.95], [s * 0.2, -s * 0.1]], c.color);
    poly(ctx, [[0, s * 0.05], [-s * 0.85, -s * 0.35], [-s * 0.2, s * 0.5]], c.color);
    poly(ctx, [[0, s * 0.6], [s * 0.8, s * 0.25], [s * 0.18, s * 0.95]], c.color);
  } else {
    poly(ctx, [[0, -s], [s * 0.7, -s * 0.1], [0, s], [-s * 0.7, -s * 0.1]], c.color);
    poly(ctx, [[0, -s], [s * 0.7, -s * 0.1], [0, s * 0.15]], c.light);
  }
  ctx.restore();
}

// Mini scene painted inside each card's art window.
export function drawCardArt(ctx, card, x, y, w, h, t = 0) {
  const c = SUITS[card.suit];
  ctx.save();
  rr(ctx, x, y, w, h, 8); ctx.clip();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, c.dark); g.addColorStop(1, '#1a0f22');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  circle(ctx, x + w * 0.78, y + h * 0.3, h * 0.2, 'rgba(255,240,210,0.9)');
  // rolling hills / waves / briars by suit
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.moveTo(x, y + h);
  for (let i = 0; i <= 6; i++) ctx.lineTo(x + (w / 6) * i, y + h * (0.72 + 0.14 * Math.sin(i * 1.7 + card.id.length)));
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  const cx = x + w / 2, cy = y + h * 0.52;
  if (card.type === 'Attack') {
    // crossed blades / claw slash
    ctx.strokeStyle = c.light; ctx.lineWidth = Math.max(4, w * 0.045); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - w * 0.3, cy + h * 0.3); ctx.lineTo(cx + w * 0.28, cy - h * 0.34); ctx.stroke();
    ctx.strokeStyle = c.color;
    ctx.beginPath(); ctx.moveTo(cx + w * 0.3, cy + h * 0.3); ctx.lineTo(cx - w * 0.28, cy - h * 0.34); ctx.stroke();
    drawSuitIcon(ctx, card.suit, cx, cy - h * 0.05, h * 0.24);
  } else if (card.type === 'Power') {
    const pulse = 1 + Math.sin(t * 3) * 0.06;
    circle(ctx, cx, cy, h * 0.36 * pulse, 'rgba(255,255,255,0.14)');
    circle(ctx, cx, cy, h * 0.27 * pulse, 'rgba(255,255,255,0.12)');
    drawSuitIcon(ctx, card.suit, cx, cy, h * 0.3);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + t * 0.8;
      circle(ctx, cx + Math.cos(a) * h * 0.42, cy + Math.sin(a) * h * 0.42, 3, c.light);
    }
  } else {
    // shield
    ctx.beginPath();
    ctx.moveTo(cx, cy - h * 0.4);
    ctx.quadraticCurveTo(cx + w * 0.3, cy - h * 0.3, cx + w * 0.28, cy);
    ctx.quadraticCurveTo(cx + w * 0.24, cy + h * 0.34, cx, cy + h * 0.44);
    ctx.quadraticCurveTo(cx - w * 0.24, cy + h * 0.34, cx - w * 0.28, cy);
    ctx.quadraticCurveTo(cx - w * 0.3, cy - h * 0.3, cx, cy - h * 0.4);
    ctx.fillStyle = c.color; ctx.fill();
    ctx.strokeStyle = c.light; ctx.lineWidth = 3; ctx.stroke();
    drawSuitIcon(ctx, card.suit, cx, cy, h * 0.2);
  }
  ctx.restore();
}

function shadow(ctx, x, y, rx) { ellipse(ctx, x, y, rx, rx * 0.22, 'rgba(0,0,0,0.45)'); }
function eyes(ctx, x, y, gap, r, color = '#fff3d6') {
  circle(ctx, x - gap, y, r, color); circle(ctx, x + gap, y, r, color);
}

// The hero: a lantern-keeper fox in a teal cloak. (x,y) = feet centre, s = height scale.
export function drawHero(ctx, x, y, s, t = 0, hurt = 0) {
  const bob = Math.sin(t * 2.2) * 4 * s;
  shadow(ctx, x, y + 6, 74 * s);
  ctx.save(); ctx.translate(x, y + bob);
  if (hurt > 0) ctx.translate(-hurt * 14, 0);
  // tail
  ctx.beginPath();
  ctx.moveTo(-30 * s, -70 * s);
  ctx.quadraticCurveTo(-120 * s, -60 * s, -108 * s, -140 * s);
  ctx.quadraticCurveTo(-70 * s, -120 * s, -38 * s, -120 * s);
  ctx.closePath(); ctx.fillStyle = '#e8763a'; ctx.fill();
  poly(ctx, [[-108 * s, -140 * s], [-88 * s, -104 * s], [-64 * s, -122 * s]], '#fff1dc');
  // cloak
  ctx.beginPath();
  ctx.moveTo(-52 * s, 0); ctx.quadraticCurveTo(-58 * s, -120 * s, -26 * s, -168 * s);
  ctx.lineTo(30 * s, -168 * s); ctx.quadraticCurveTo(58 * s, -110 * s, 52 * s, 0);
  ctx.closePath(); ctx.fillStyle = '#14666e'; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-52 * s, 0); ctx.quadraticCurveTo(0, -26 * s, 52 * s, 0);
  ctx.lineTo(52 * s, -14 * s); ctx.quadraticCurveTo(0, -40 * s, -52 * s, -14 * s);
  ctx.closePath(); ctx.fillStyle = '#0d4a52'; ctx.fill();
  // belt + satchel
  ctx.fillStyle = '#7a4a22'; ctx.fillRect(-40 * s, -86 * s, 82 * s, 12 * s);
  rr(ctx, 18 * s, -78 * s, 34 * s, 30 * s, 6 * s); ctx.fillStyle = '#9a5f2c'; ctx.fill();
  circle(ctx, 35 * s, -62 * s, 5 * s, '#ffd166');
  // scarf
  ctx.fillStyle = '#ffcf5c';
  ctx.beginPath(); ctx.ellipse(2 * s, -162 * s, 36 * s, 15 * s, 0, 0, Math.PI * 2); ctx.fill();
  poly(ctx, [[24 * s, -158 * s], [58 * s, -108 * s], [34 * s, -100 * s], [10 * s, -146 * s]], '#f5b93f');
  // head
  poly(ctx, [[-38 * s, -196 * s], [-46 * s, -252 * s], [-8 * s, -222 * s]], '#e8763a');
  poly(ctx, [[40 * s, -196 * s], [50 * s, -252 * s], [12 * s, -222 * s]], '#e8763a');
  poly(ctx, [[-36 * s, -208 * s], [-40 * s, -238 * s], [-16 * s, -218 * s]], '#7a3420');
  poly(ctx, [[38 * s, -208 * s], [44 * s, -238 * s], [18 * s, -218 * s]], '#7a3420');
  ellipse(ctx, 2 * s, -196 * s, 46 * s, 40 * s, '#f08a44');
  ellipse(ctx, 16 * s, -176 * s, 28 * s, 20 * s, '#fff1dc');
  circle(ctx, 40 * s, -184 * s, 7 * s, '#2b1620'); // nose
  eyes(ctx, 12 * s, -206 * s, 17 * s, 5.5 * s, '#2b1620');
  circle(ctx, 14 * s, -208 * s, 2 * s, '#fff');
  // arm + lantern staff
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 8 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(66 * s, -6 * s); ctx.lineTo(76 * s, -216 * s); ctx.stroke();
  ctx.strokeStyle = '#14666e'; ctx.lineWidth = 17 * s;
  ctx.beginPath(); ctx.moveTo(34 * s, -140 * s); ctx.lineTo(68 * s, -118 * s); ctx.stroke();
  circle(ctx, 70 * s, -116 * s, 10 * s, '#f08a44');
  // lantern glow
  const lg = ctx.createRadialGradient(76 * s, -232 * s, 4, 76 * s, -232 * s, 84 * s);
  lg.addColorStop(0, 'rgba(255,214,120,0.85)'); lg.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = lg; ctx.fillRect(76 * s - 90 * s, -232 * s - 90 * s, 180 * s, 180 * s);
  rr(ctx, 58 * s, -254 * s, 36 * s, 44 * s, 7 * s); ctx.fillStyle = '#3a2a1c'; ctx.fill();
  rr(ctx, 64 * s, -248 * s, 24 * s, 32 * s, 5 * s); ctx.fillStyle = '#ffd166'; ctx.fill();
  drawSuitIcon(ctx, 'ember', 76 * s, -232 * s, 10 * s);
  // feet
  ellipse(ctx, -26 * s, -2 * s, 18 * s, 8 * s, '#2b1620');
  ellipse(ctx, 30 * s, -2 * s, 18 * s, 8 * s, '#2b1620');
  ctx.restore();
}

export function drawEnemy(ctx, art, x, y, s, t = 0, flash = 0) {
  const bob = Math.sin(t * 1.8 + x) * 5 * s;
  shadow(ctx, x, y + 6, 86 * s);
  ctx.save(); ctx.translate(x, y + bob);
  const F = (c) => (flash > 0 ? '#ffffff' : c);
  if (art === 'imp') {
    ellipse(ctx, 0, -86 * s, 58 * s, 66 * s, F('#c63d2a'));
    ellipse(ctx, 0, -62 * s, 36 * s, 40 * s, F('#f2a65a'));
    poly(ctx, [[-44 * s, -140 * s], [-78 * s, -196 * s], [-14 * s, -156 * s]], F('#8a2418'));
    poly(ctx, [[44 * s, -140 * s], [78 * s, -196 * s], [14 * s, -156 * s]], F('#8a2418'));
    eyes(ctx, 0, -118 * s, 22 * s, 9 * s, F('#ffe9a8'));
    circle(ctx, -22 * s, -118 * s, 4 * s, '#2b0f0f'); circle(ctx, 22 * s, -118 * s, 4 * s, '#2b0f0f');
    ctx.strokeStyle = F('#5c160d'); ctx.lineWidth = 5 * s;
    ctx.beginPath(); ctx.arc(0, -88 * s, 22 * s, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    poly(ctx, [[-14 * s, -76 * s], [-6 * s, -76 * s], [-10 * s, -60 * s]], '#fff');
    poly(ctx, [[8 * s, -76 * s], [16 * s, -76 * s], [12 * s, -60 * s]], '#fff');
    drawSuitIcon(ctx, 'ember', 0, -196 * s, 26 * s);
    ellipse(ctx, -34 * s, -4 * s, 20 * s, 9 * s, F('#8a2418'));
    ellipse(ctx, 34 * s, -4 * s, 20 * s, 9 * s, F('#8a2418'));
  } else if (art === 'hound') {
    ellipse(ctx, -6 * s, -78 * s, 86 * s, 48 * s, F('#4a3a4a'));
    ellipse(ctx, 66 * s, -118 * s, 42 * s, 34 * s, F('#5c475c'));
    poly(ctx, [[40 * s, -142 * s], [30 * s, -196 * s], [66 * s, -152 * s]], F('#3a2c3a'));
    poly(ctx, [[84 * s, -146 * s], [96 * s, -198 * s], [104 * s, -140 * s]], F('#3a2c3a'));
    ellipse(ctx, 100 * s, -102 * s, 26 * s, 16 * s, F('#6e5870'));
    circle(ctx, 122 * s, -108 * s, 8 * s, '#1c101c');
    eyes(ctx, 72 * s, -128 * s, 15 * s, 6 * s, F('#ffb347'));
    for (let i = 0; i < 4; i++) poly(ctx, [[(88 + i * 9) * s, -90 * s], [(94 + i * 9) * s, -90 * s], [(91 + i * 9) * s, -72 * s]], '#fff');
    ctx.strokeStyle = F('#ff7a3c'); ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-84 * s, -96 * s); ctx.quadraticCurveTo(-130 * s, -130 * s, -118 * s, -176 * s); ctx.stroke();
    drawSuitIcon(ctx, 'ember', -118 * s, -192 * s, 20 * s);
    for (const lx of [-56, -24, 34, 62]) { ctx.fillStyle = F('#3a2c3a'); ctx.fillRect((lx - 9) * s, -52 * s, 18 * s, 52 * s); }
    ctx.fillStyle = F('#ff7a3c');
    for (let i = 0; i < 5; i++) poly(ctx, [[(-60 + i * 26) * s, -118 * s], [(-46 + i * 26) * s, -148 * s], [(-34 + i * 26) * s, -116 * s]], F('#ff7a3c'));
  } else if (art === 'boar') {
    ellipse(ctx, 0, -88 * s, 96 * s, 64 * s, F('#5d6b35'));
    ellipse(ctx, 72 * s, -96 * s, 44 * s, 38 * s, F('#71823f'));
    ellipse(ctx, 108 * s, -84 * s, 20 * s, 16 * s, F('#d9a0a0'));
    circle(ctx, 102 * s, -84 * s, 4 * s, '#7a4a4a'); circle(ctx, 114 * s, -84 * s, 4 * s, '#7a4a4a');
    eyes(ctx, 76 * s, -116 * s, 14 * s, 6 * s, F('#ffe9a8'));
    poly(ctx, [[88 * s, -66 * s], [128 * s, -92 * s], [96 * s, -48 * s]], '#fff6e0');
    poly(ctx, [[70 * s, -60 * s], [104 * s, -70 * s], [78 * s, -44 * s]], '#fff6e0');
    // thorn bristles
    for (let i = 0; i < 9; i++) {
      const bx = -84 + i * 20;
      poly(ctx, [[bx * s, -138 * s], [(bx + 8) * s, -(176 + (i % 3) * 16) * s], [(bx + 18) * s, -136 * s]], F('#38631c'));
    }
    for (const lx of [-62, -30, 38, 66]) { ctx.fillStyle = F('#47542a'); ctx.fillRect((lx - 10) * s, -46 * s, 20 * s, 46 * s); }
    drawSuitIcon(ctx, 'thorn', -30 * s, -196 * s, 22 * s);
  } else if (art === 'wraith') {
    ctx.beginPath();
    ctx.moveTo(-62 * s, 0);
    ctx.quadraticCurveTo(-78 * s, -150 * s, 0, -196 * s);
    ctx.quadraticCurveTo(78 * s, -150 * s, 62 * s, 0);
    for (let i = 0; i < 5; i++) ctx.quadraticCurveTo((48 - i * 24) * s, -34 * s, (36 - i * 24) * s, 0);
    ctx.closePath(); ctx.fillStyle = F('rgba(47,150,170,0.92)'); ctx.fill();
    ellipse(ctx, 0, -148 * s, 40 * s, 44 * s, F('#bfeef2'));
    eyes(ctx, 0, -152 * s, 16 * s, 8 * s, F('#0d3a4a'));
    ellipse(ctx, 0, -122 * s, 10 * s, 15 * s, F('#0d3a4a'));
    ctx.strokeStyle = F('rgba(191,238,242,0.8)'); ctx.lineWidth = 13 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-52 * s, -104 * s); ctx.quadraticCurveTo(-104 * s, -84 * s, -96 * s, -40 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(52 * s, -104 * s); ctx.quadraticCurveTo(104 * s, -84 * s, 96 * s, -40 * s); ctx.stroke();
    drawSuitIcon(ctx, 'tide', 0, -224 * s, 24 * s);
  } else if (art === 'bat') {
    const flap = Math.sin(t * 9) * 26 * s;
    poly(ctx, [[-16 * s, -120 * s], [-118 * s, -(168 * s) - flap], [-92 * s, -96 * s], [-58 * s, -118 * s], [-40 * s, -84 * s]], F('#4a3566'));
    poly(ctx, [[16 * s, -120 * s], [118 * s, -(168 * s) - flap], [92 * s, -96 * s], [58 * s, -118 * s], [40 * s, -84 * s]], F('#4a3566'));
    ellipse(ctx, 0, -104 * s, 40 * s, 48 * s, F('#5f4682'));
    poly(ctx, [[-30 * s, -140 * s], [-38 * s, -188 * s], [-6 * s, -152 * s]], F('#4a3566'));
    poly(ctx, [[30 * s, -140 * s], [38 * s, -188 * s], [6 * s, -152 * s]], F('#4a3566'));
    eyes(ctx, 0, -118 * s, 15 * s, 7 * s, F('#ff5c7a'));
    poly(ctx, [[-12 * s, -92 * s], [-4 * s, -92 * s], [-8 * s, -72 * s]], '#fff');
    poly(ctx, [[4 * s, -92 * s], [12 * s, -92 * s], [8 * s, -72 * s]], '#fff');
    ellipse(ctx, 0, -74 * s, 22 * s, 26 * s, F('#8a6fb0'));
  } else if (art === 'witch') {
    poly(ctx, [[-56 * s, 0], [-30 * s, -150 * s], [30 * s, -150 * s], [56 * s, 0]], F('#38631c'));
    poly(ctx, [[-56 * s, 0], [0, -34 * s], [56 * s, 0], [56 * s, -16 * s], [0, -50 * s], [-56 * s, -16 * s]], F('#2a4d14'));
    ellipse(ctx, 0, -172 * s, 34 * s, 38 * s, F('#a8c686'));
    poly(ctx, [[-64 * s, -196 * s], [64 * s, -196 * s], [18 * s, -286 * s], [44 * s, -300 * s], [-6 * s, -300 * s]], F('#2a4d14'));
    ctx.fillStyle = F('#8ed94f'); ctx.fillRect(-64 * s, -204 * s, 128 * s, 12 * s);
    eyes(ctx, 0, -176 * s, 14 * s, 6 * s, F('#ffe94f'));
    ctx.strokeStyle = F('#2a4d14'); ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.arc(0, -152 * s, 13 * s, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    circle(ctx, 20 * s, -158 * s, 5 * s, F('#38631c'));
    // staff with thorn orb
    ctx.strokeStyle = '#5c3d1e'; ctx.lineWidth = 8 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(78 * s, 0); ctx.lineTo(88 * s, -230 * s); ctx.stroke();
    circle(ctx, 90 * s, -248 * s, 24 * s, F('#8ed94f'));
    drawSuitIcon(ctx, 'thorn', 90 * s, -248 * s, 15 * s);
    ctx.strokeStyle = F('#38631c'); ctx.lineWidth = 15 * s;
    ctx.beginPath(); ctx.moveTo(28 * s, -128 * s); ctx.lineTo(76 * s, -112 * s); ctx.stroke();
  } else if (art === 'knight') {
    // legs, torso armor, plume helm, sword + shield
    ctx.fillStyle = F('#3c3f52');
    ctx.fillRect(-40 * s, -84 * s, 26 * s, 84 * s); ctx.fillRect(16 * s, -84 * s, 26 * s, 84 * s);
    rr(ctx, -58 * s, -196 * s, 116 * s, 124 * s, 20 * s); ctx.fillStyle = F('#565b78'); ctx.fill();
    rr(ctx, -58 * s, -196 * s, 116 * s, 30 * s, 14 * s); ctx.fillStyle = F('#6e7494'); ctx.fill();
    drawSuitIcon(ctx, 'ember', 0, -128 * s, 30 * s);
    ctx.fillStyle = F('#2c2f42'); ctx.fillRect(-58 * s, -92 * s, 116 * s, 14 * s);
    circle(ctx, 0, -85 * s, 9 * s, F('#ffd166'));
    // helm
    rr(ctx, -38 * s, -282 * s, 76 * s, 92 * s, 22 * s); ctx.fillStyle = F('#6e7494'); ctx.fill();
    ctx.fillStyle = F('#14121f'); ctx.fillRect(-30 * s, -240 * s, 60 * s, 14 * s);
    eyes(ctx, 0, -233 * s, 15 * s, 5 * s, F('#ffb347'));
    for (let i = 0; i < 4; i++) ctx.fillRect((-24 + i * 14) * s, -214 * s, 7 * s, 20 * s);
    ctx.fillStyle = F('#c63d2a');
    ctx.beginPath(); ctx.moveTo(0, -282 * s);
    ctx.quadraticCurveTo(66 * s, -300 * s, 78 * s, -238 * s);
    ctx.quadraticCurveTo(38 * s, -262 * s, 0, -258 * s); ctx.closePath(); ctx.fill();
    // shield
    ctx.beginPath();
    ctx.moveTo(-96 * s, -206 * s); ctx.lineTo(-44 * s, -206 * s); ctx.lineTo(-44 * s, -120 * s);
    ctx.quadraticCurveTo(-70 * s, -84 * s, -96 * s, -120 * s); ctx.closePath();
    ctx.fillStyle = F('#8a2f12'); ctx.fill();
    ctx.strokeStyle = F('#ffd166'); ctx.lineWidth = 5 * s; ctx.stroke();
    drawSuitIcon(ctx, 'ember', -70 * s, -152 * s, 22 * s);
    // sword
    ctx.strokeStyle = F('#dfe6f2'); ctx.lineWidth = 11 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(66 * s, -150 * s); ctx.lineTo(128 * s, -248 * s); ctx.stroke();
    ctx.strokeStyle = F('#ffd166'); ctx.lineWidth = 8 * s;
    ctx.beginPath(); ctx.moveTo(52 * s, -168 * s); ctx.lineTo(82 * s, -140 * s); ctx.stroke();
  } else if (art === 'golem') {
    rr(ctx, -78 * s, -220 * s, 156 * s, 150 * s, 30 * s); ctx.fillStyle = F('#4a3a3a'); ctx.fill();
    rr(ctx, -52 * s, -292 * s, 104 * s, 84 * s, 22 * s); ctx.fillStyle = F('#5c4747'); ctx.fill();
    eyes(ctx, 0, -252 * s, 24 * s, 10 * s, F('#ffb347'));
    ctx.fillStyle = F('#2b1a1a'); ctx.fillRect(-30 * s, -222 * s, 60 * s, 12 * s);
    // magma cracks
    ctx.strokeStyle = F('#ff7a3c'); ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
    const cracks = [[-60, -200, -30, -160], [-30, -160, -44, -110], [20, -210, 44, -168], [44, -168, 30, -120], [-8, -140, 16, -104]];
    for (const [x1, y1, x2, y2] of cracks) { ctx.beginPath(); ctx.moveTo(x1 * s, y1 * s); ctx.lineTo(x2 * s, y2 * s); ctx.stroke(); }
    circle(ctx, 0, -158 * s, 26 * s, F('#ff9a3c'));
    circle(ctx, 0, -158 * s, 15 * s, F('#ffd166'));
    // arms
    rr(ctx, -132 * s, -212 * s, 48 * s, 150 * s, 20 * s); ctx.fillStyle = F('#423232'); ctx.fill();
    rr(ctx, 84 * s, -212 * s, 48 * s, 150 * s, 20 * s); ctx.fill();
    circle(ctx, -108 * s, -52 * s, 34 * s, F('#5c4747'));
    circle(ctx, 108 * s, -52 * s, 34 * s, F('#5c4747'));
    ctx.fillStyle = F('#3a2c2c');
    ctx.fillRect(-62 * s, -76 * s, 44 * s, 76 * s); ctx.fillRect(20 * s, -76 * s, 44 * s, 76 * s);
  } else { // warden — the boss
    // great cloak of ash
    ctx.beginPath();
    ctx.moveTo(-96 * s, 0); ctx.quadraticCurveTo(-110 * s, -220 * s, -44 * s, -300 * s);
    ctx.lineTo(44 * s, -300 * s); ctx.quadraticCurveTo(110 * s, -220 * s, 96 * s, 0);
    for (let i = 0; i < 6; i++) ctx.quadraticCurveTo((80 - i * 32) * s, -40 * s, (64 - i * 32) * s, 0);
    ctx.closePath(); ctx.fillStyle = F('#33202e'); ctx.fill();
    rr(ctx, -56 * s, -268 * s, 112 * s, 150 * s, 24 * s); ctx.fillStyle = F('#4a2c3a'); ctx.fill();
    circle(ctx, 0, -196 * s, 34 * s, F('#ff7a3c'));
    circle(ctx, 0, -196 * s, 21 * s, F('#ffd166'));
    drawSuitIcon(ctx, 'ember', 0, -196 * s, 15 * s);
    // horned mask
    ellipse(ctx, 0, -322 * s, 44 * s, 52 * s, F('#e8dcc8'));
    poly(ctx, [[-40 * s, -352 * s], [-104 * s, -420 * s], [-66 * s, -330 * s], [-30 * s, -318 * s]], F('#8a7a5c'));
    poly(ctx, [[40 * s, -352 * s], [104 * s, -420 * s], [66 * s, -330 * s], [30 * s, -318 * s]], F('#8a7a5c'));
    eyes(ctx, 0, -330 * s, 18 * s, 8 * s, F('#ff5c2a'));
    ctx.strokeStyle = F('#8a7a5c'); ctx.lineWidth = 5 * s;
    ctx.beginPath(); ctx.moveTo(0, -318 * s); ctx.lineTo(0, -292 * s); ctx.stroke();
    for (let i = 0; i < 5; i++) ctx.fillRect((-24 + i * 12) * s, -292 * s, 6 * s, 16 * s);
    // crown of flame
    for (let i = 0; i < 5; i++) {
      const fx = (-44 + i * 22) * s;
      drawSuitIcon(ctx, 'ember', fx, (-392 - Math.sin(t * 4 + i) * 6) * s, 17 * s);
    }
    // greatsword planted
    ctx.strokeStyle = F('#dfe6f2'); ctx.lineWidth = 15 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(118 * s, -6 * s); ctx.lineTo(118 * s, -268 * s); ctx.stroke();
    ctx.strokeStyle = F('#ffd166'); ctx.lineWidth = 10 * s;
    ctx.beginPath(); ctx.moveTo(84 * s, -262 * s); ctx.lineTo(152 * s, -262 * s); ctx.stroke();
    circle(ctx, 118 * s, -284 * s, 13 * s, F('#ff7a3c'));
    ctx.strokeStyle = F('#4a2c3a'); ctx.lineWidth = 24 * s;
    ctx.beginPath(); ctx.moveTo(44 * s, -236 * s); ctx.lineTo(112 * s, -252 * s); ctx.stroke();
  }
  ctx.restore();
}

export function drawRelicIcon(ctx, icon, x, y, s) {
  ctx.save(); ctx.translate(x, y);
  if (icon === 'heart') { drawSuitIcon(ctx, 'ember', 0, 0, s); }
  else if (icon === 'key') {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = s * 0.32;
    ctx.beginPath(); ctx.arc(-s * 0.4, 0, s * 0.55, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.1, 0); ctx.lineTo(s, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.7, 0); ctx.lineTo(s * 0.7, s * 0.55); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(s, s * 0.7); ctx.stroke();
  } else if (icon === 'pearl') {
    circle(ctx, 0, 0, s * 0.85, '#c8f6f2'); circle(ctx, -s * 0.3, -s * 0.3, s * 0.28, '#ffffff');
  } else if (icon === 'fang') {
    poly(ctx, [[-s * 0.6, -s], [s * 0.6, -s], [0, s]], '#fff6e0');
    poly(ctx, [[-s * 0.6, -s], [0, -s], [0, s]], '#e8dcc8');
  } else if (icon === 'ring') {
    ctx.strokeStyle = '#8ed94f'; ctx.lineWidth = s * 0.4;
    ctx.beginPath(); ctx.arc(0, s * 0.15, s * 0.7, 0, Math.PI * 2); ctx.stroke();
    drawSuitIcon(ctx, 'thorn', 0, -s * 0.75, s * 0.5);
  } else if (icon === 'shard') { drawSuitIcon(ctx, 'prism', 0, 0, s); }
  else if (icon === 'oil') {
    rr(ctx, -s * 0.55, -s * 0.3, s * 1.1, s * 1.3, s * 0.25); ctx.fillStyle = '#7a4a22'; ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.fillRect(-s * 0.25, -s, s * 0.5, s * 0.7);
    drawSuitIcon(ctx, 'ember', 0, s * 0.35, s * 0.45);
  } else { // boots
    poly(ctx, [[-s * 0.7, -s], [-s * 0.05, -s], [-s * 0.05, s * 0.35], [s * 0.75, s * 0.55], [s * 0.75, s], [-s * 0.7, s]], '#8a8fa8');
    ctx.fillStyle = '#565b78'; ctx.fillRect(-s * 0.7, s * 0.72, s * 1.45, s * 0.28);
  }
  ctx.restore();
}
