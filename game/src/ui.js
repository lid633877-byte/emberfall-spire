// Card faces and HUD widgets — big type first, readable in a thumbnail.
import { SUITS, cardText } from './data.js';
import { cardOf } from './engine.js';
import { rr, circle, drawSuitIcon, drawCardArt } from './art.js';

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export function text(ctx, str, x, y, size, color = '#fff', align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
export function textShadow(ctx, str, x, y, size, color = '#fff', align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillText(str, x + 2, y + 3);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
export function wrap(ctx, str, x, y, maxW, size, color, lineH, align = 'center', weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineH, size, color, align, weight));
  return lines.length;
}

export function panel(ctx, x, y, w, h, fill = 'rgba(24,14,32,0.88)', stroke = 'rgba(255,190,110,0.35)') {
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke();
}

export function button(ctx, x, y, w, h, label, opts = {}) {
  const { fill = '#c63d2a', hover = false, size = 26, disabled = false, sub = null } = opts;
  ctx.save();
  if (hover && !disabled) { ctx.shadowColor = 'rgba(255,160,80,0.8)'; ctx.shadowBlur = 22; }
  rr(ctx, x, y, w, h, 14);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, disabled ? '#4a4048' : fill);
  g.addColorStop(1, disabled ? '#332c33' : shade(fill, -38));
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = disabled ? 'rgba(255,255,255,0.18)' : 'rgba(255,225,180,0.85)';
  ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();
  textShadow(ctx, label, x + w / 2, y + h / 2 - (sub ? 13 : 0), size, disabled ? '#9a8f96' : '#fff7e8');
  if (sub) text(ctx, sub, x + w / 2, y + h / 2 + 19, 15, 'rgba(255,240,215,0.85)', 'center', 600);
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}

export function hpBar(ctx, x, y, w, h, hp, maxHp, block = 0) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(10,6,14,0.82)'; ctx.fill();
  const frac = Math.max(0, Math.min(1, hp / maxHp));
  if (frac > 0) {
    rr(ctx, x + 2, y + 2, (w - 4) * frac, h - 4, (h - 4) / 2);
    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, frac > 0.35 ? '#e8452c' : '#ff2a4a');
    g.addColorStop(1, frac > 0.35 ? '#ff8a3c' : '#e8452c');
    ctx.fillStyle = g; ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,225,180,0.7)'; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, h / 2); ctx.stroke();
  textShadow(ctx, `${Math.ceil(hp)} / ${maxHp}`, x + w / 2, y + h / 2 + 1, Math.min(26, h * 0.72), '#ffffff');
  if (block > 0) {
    const bx = x - 6, by = y + h / 2;
    ctx.beginPath();
    ctx.moveTo(bx, by - h * 0.78);
    ctx.quadraticCurveTo(bx + h * 0.62, by - h * 0.6, bx + h * 0.58, by);
    ctx.quadraticCurveTo(bx + h * 0.5, by + h * 0.62, bx, by + h * 0.82);
    ctx.quadraticCurveTo(bx - h * 0.5, by + h * 0.62, bx - h * 0.58, by);
    ctx.quadraticCurveTo(bx - h * 0.62, by - h * 0.6, bx, by - h * 0.78);
    ctx.fillStyle = '#2fc4c9'; ctx.fill();
    ctx.strokeStyle = '#c8f6f2'; ctx.lineWidth = 2.5; ctx.stroke();
    textShadow(ctx, String(block), bx, by + 1, h * 0.66, '#ffffff');
  }
}

const RARITY_COLOR = { starter: '#b8a8b8', common: '#e8e2d8', uncommon: '#57c8ff', rare: '#ffd166' };

// Draw one card face. (x,y) is top-left before rotation; caller handles transforms.
export function drawCard(ctx, ci, x, y, w, h, opts = {}) {
  const card = cardOf(ci);
  const suit = SUITS[card.suit];
  const { dim = false, glow = false, t = 0 } = opts;
  ctx.save();
  if (glow) { ctx.shadowColor = suit.color; ctx.shadowBlur = 30; }
  rr(ctx, x, y, w, h, 16);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#fff6e3');
  g.addColorStop(0.55, '#f7e7c8');
  g.addColorStop(1, '#ecd3a4');
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = suit.dark; ctx.lineWidth = 4; ctx.stroke();
  rr(ctx, x + 6, y + 6, w - 12, h - 12, 12);
  ctx.strokeStyle = suit.color; ctx.lineWidth = 2.5; ctx.stroke();
  // header band
  rr(ctx, x + 6, y + 6, w - 12, h * 0.155, 10);
  ctx.fillStyle = suit.dark; ctx.fill();
  const label = card.name + (ci.up ? '+' : '');
  let nameSize = Math.min(23, w * 0.145);
  ctx.font = `800 ${nameSize}px ${FONT}`;
  const nameX = x + w * 0.32;
  const avail = x + w - 14 - nameX;
  while (ctx.measureText(label).width > avail && nameSize > 11) {
    nameSize -= 0.5;
    ctx.font = `800 ${nameSize}px ${FONT}`;
  }
  text(ctx, label, nameX, y + h * 0.085, nameSize, '#fff7e8', 'left');
  // cost orb
  const cr = w * 0.155;
  circle(ctx, x + cr * 0.95, y + cr * 0.95, cr, '#1d3a8a');
  ctx.beginPath(); ctx.arc(x + cr * 0.95, y + cr * 0.95, cr, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 3.5; ctx.stroke();
  textShadow(ctx, String(card.cost), x + cr * 0.95, y + cr * 0.98, cr * 1.25, '#ffffff');
  // art window
  drawCardArt(ctx, card, x + 12, y + h * 0.185, w - 24, h * 0.36, t);
  // type + suit line
  drawSuitIcon(ctx, card.suit, x + w * 0.16, y + h * 0.60, h * 0.035);
  text(ctx, `${suit.name} ${card.type}`, x + w * 0.55, y + h * 0.60, Math.min(19, w * 0.115), suit.dark);
  // rules text — shrink until it fits in 3 lines above the rarity gem
  {
    const txt = cardText(card, ci.up);
    let size = Math.min(19.5, w * 0.118);
    const countLines = (s) => {
      ctx.font = `700 ${s}px ${FONT}`;
      let lines = 1, line = '';
      for (const word of txt.split(' ')) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > w - 26 && line) { lines++; line = word; } else line = test;
      }
      return lines;
    };
    while (countLines(size) > 3 && size > 12) size -= 0.5;
    wrap(ctx, txt, x + w / 2, y + h * 0.672, w - 26, size, '#3a2430', h * 0.088, 'center', 700);
  }
  // rarity gem
  const gx = x + w / 2, gy = y + h - 15;
  ctx.beginPath();
  ctx.moveTo(gx, gy - 9); ctx.lineTo(gx + 8, gy); ctx.lineTo(gx, gy + 9); ctx.lineTo(gx - 8, gy);
  ctx.closePath();
  ctx.fillStyle = RARITY_COLOR[card.rarity]; ctx.fill();
  ctx.strokeStyle = 'rgba(58,36,48,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
  if (dim) {
    rr(ctx, x, y, w, h, 16);
    ctx.fillStyle = 'rgba(20,12,24,0.55)'; ctx.fill();
  }
  ctx.restore();
}

export function statusPills(ctx, items, cx, y) {
  // items: [{label, color}]
  ctx.font = `800 17px ${FONT}`;
  const widths = items.map((i) => ctx.measureText(i.label).width + 30);
  const total = widths.reduce((a, b) => a + b, 0) + (items.length - 1) * 8;
  let x = cx - total / 2;
  items.forEach((item, i) => {
    rr(ctx, x, y, widths[i], 30, 15);
    ctx.fillStyle = item.color; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.8; ctx.stroke();
    textShadow(ctx, item.label, x + widths[i] / 2, y + 16, 17, '#ffffff');
    x += widths[i] + 8;
  });
}
