// Emberfall Spire — screens, input, animation. Rules live in engine.js.
import { CARDS, CARD_BY_ID, SUITS, RELICS, EVENTS, DIFFICULTIES } from './data.js';
import {
  inst, cardOf, newRun, startBattle, startPlayerTurn, playCard, endPlayerTurn,
  intentOf, rewardChoices, battleGold, randomRelic, gainRelic, finalScore, FLOORS,
} from './engine.js';
import { drawBackground, drawHero, drawEnemy, drawSuitIcon, drawRelicIcon, rr, circle } from './art.js';
import { text, textShadow, wrap, panel, button, hpBar, drawCard, statusPills, FONT } from './ui.js';
import { sfx, setMuted, isMuted } from './audio.js';

const W = 1280, H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let view = { scale: 1, ox: 0, oy: 0 };
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  const s = Math.min(innerWidth / W, innerHeight / H);
  view = { scale: s * dpr, ox: (innerWidth - W * s) / 2 * dpr, oy: (innerHeight - H * s) / 2 * dpr };
}
addEventListener('resize', resize); resize();

// ---------- persistent profile ----------
const SAVE_KEY = 'emberfall-spire-save-v1';
let profile = { bestScore: 0, wins: 0, runs: 0, bestFloor: 0, discovered: [], muted: false, shake: true };
try { Object.assign(profile, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch { /* fresh */ }
setMuted(profile.muted);
function saveProfile() {
  if (state.run) {
    const merged = new Set([...profile.discovered, ...state.run.discovered]);
    profile.discovered = [...merged];
  }
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(profile)); } catch { /* private mode */ }
}

// ---------- game state ----------
const state = {
  screen: 'title', // title | map | battle | reward | shop | rest | event | victory | defeat
  overlay: null,   // null | codex | deck | help | menu | pickCard
  pickMode: null,  // {title, filter, onPick}
  run: null, battle: null,
  reward: null, shop: null, event: null, restDone: false,
  difficulty: DIFFICULTIES[1],
  mouse: { x: -99, y: -99 },
  hoverCard: -1, selectedCard: -1,
  floaters: [], particles: [], banner: null,
  trauma: 0, heroHurt: 0, flyCard: null,
  log: [], lastScore: 0, wonRun: false,
  busyUntil: 0,
};
let hitboxes = [];
function hit(x, y, w, h, action, disabled = false) {
  hitboxes.push({ x, y, w, h, action, disabled });
  return !disabled && state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + h;
}
const now = () => performance.now() / 1000;

// ---------- run flow ----------
function startRun(diff = state.difficulty, seed = (Math.random() * 1e9) | 0) {
  state.run = newRun(diff, seed);
  state.run.discovered = new Set([...state.run.discovered, ...profile.discovered]);
  state.battle = null;
  state.overlay = null;
  profile.runs++;
  saveProfile();
  state.screen = 'map';
  banner('CHOOSE YOUR PATH', '#ffd166');
}
function enterNode(node) {
  const run = state.run;
  run.floor++;
  run.nodeType = node.type;
  profile.bestFloor = Math.max(profile.bestFloor, run.floor + 1);
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    state.battle = startBattle(run, node.type);
    state.screen = 'battle';
    state.selectedCard = -1;
    const events = [];
    startPlayerTurn(run, state.battle, events);
    applyEvents(events);
    banner(node.type === 'boss' ? 'THE EMBER WARDEN' : node.type === 'elite' ? 'ELITE!' : `FLOOR ${run.floor + 1}`, node.type === 'battle' ? '#ffd166' : '#ff5c4a');
    sfx.play();
  } else if (node.type === 'rest') {
    state.screen = 'rest'; state.restDone = false;
  } else if (node.type === 'shop') {
    state.shop = makeShop();
    state.screen = 'shop';
  } else if (node.type === 'treasure') {
    const relic = randomRelic(run);
    gainRelic(run, relic);
    const gold = 55 + Math.floor(run.rng() * 30);
    run.gold += gold;
    state.reward = { treasure: true, relic, gold, choices: [] };
    state.screen = 'reward';
    sfx.coin();
  } else if (node.type === 'event') {
    state.event = { def: EVENTS[Math.floor(run.rng() * EVENTS.length)], result: null };
    state.screen = 'event';
  }
  saveProfile();
}
function makeShop() {
  const run = state.run;
  const ids = rewardChoices(run, 'elite').concat(rewardChoices(run, 'battle')[0]);
  const cards = [...new Set(ids)].slice(0, 4).map((id) => {
    const c = CARD_BY_ID[id];
    return { id, price: c.rarity === 'rare' ? 150 : c.rarity === 'uncommon' ? 95 : 55, sold: false };
  });
  return { cards, relic: randomRelic(run), relicPrice: 160, relicSold: false, removePrice: 75, removeUsed: false, healPrice: 45 };
}
function afterBattle() {
  const run = state.run, battle = state.battle;
  if (!battle.won) { finishRun(false); return; }
  if (run.relics.includes('coalheart')) run.hp = Math.min(run.maxHp, run.hp + 4);
  const gold = battleGold(run, battle.nodeType);
  run.gold += gold;
  const relic = battle.nodeType === 'elite' ? randomRelic(run) : null;
  if (relic) gainRelic(run, relic);
  state.reward = { gold, relic, choices: rewardChoices(run, battle.nodeType), boss: battle.nodeType === 'boss' };
  state.screen = 'reward';
  sfx.coin();
  saveProfile();
}
function finishRun(won) {
  const run = state.run;
  state.wonRun = won;
  state.lastScore = finalScore(run, won);
  profile.bestScore = Math.max(profile.bestScore, state.lastScore);
  if (won) profile.wins++;
  state.screen = won ? 'victory' : 'defeat';
  if (won) sfx.victory(); else sfx.defeat();
  saveProfile();
}
function claimReward(cardId) {
  const run = state.run;
  if (cardId) {
    run.deck.push(inst(cardId));
    run.discovered.add(cardId);
    sfx.play();
  }
  const wasBoss = state.reward && state.reward.boss;
  state.reward = null;
  state.battle = null;
  if (wasBoss) finishRun(true);
  else state.screen = 'map';
  saveProfile();
}

// ---------- battle actions ----------
function enemyPos(i) {
  const n = state.battle.enemies.length;
  if (n === 1) return { x: 905, y: 438 };
  return { x: i === 0 ? 770 : 1055, y: 438 };
}
const HERO_POS = { x: 248, y: 438 };
function tryPlayCard(index, targetEnemy = null) {
  const { run, battle } = state;
  if (!battle || battle.over || now() < state.busyUntil) return false;
  const ci = battle.hand[index];
  if (!ci) return false;
  const card = cardOf(ci);
  if (card.cost > battle.energy) { sfx.denied(); floater(HERO_POS.x, 300, 'NOT ENOUGH ENERGY', '#ff8a7a', 24); return false; }
  const alive = battle.enemies.filter((e) => !e.dead);
  const needsTarget = card.type === 'Attack' && alive.length > 1 && !targetEnemy;
  if (needsTarget) { state.selectedCard = index; sfx.click(); return true; }
  const rect = handRects()[index];
  state.flyCard = { ci, x: rect.x, y: rect.y, w: rect.w, h: rect.h, t: 0 };
  const events = playCard(run, battle, index, targetEnemy);
  state.selectedCard = -1;
  if (events) applyEvents(events);
  if (battle.over) state.busyUntil = now() + 1.15;
  return true;
}
function tryEndTurn() {
  const { run, battle } = state;
  if (!battle || battle.over || now() < state.busyUntil) return;
  state.selectedCard = -1;
  const events = endPlayerTurn(run, battle);
  applyEvents(events);
  state.busyUntil = now() + (battle.over ? 1.15 : 0.55);
}

// ---------- event -> juice ----------
function floater(x, y, str, color = '#fff', size = 30) {
  state.floaters.push({ x: x + (Math.random() - 0.5) * 36, y, str, color, size, t: 0 });
}
function burst(x, y, color, n = 16, speed = 260) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.9);
    state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, life: 0.55 + Math.random() * 0.5, t: 0, color, r: 2.5 + Math.random() * 4 });
  }
}
function banner(str, color = '#ffd166') { state.banner = { str, color, t: 0 }; }
function shake(amount) { if (profile.shake) state.trauma = Math.min(1, state.trauma + amount); }
function logLine(s) { state.log.unshift(s); state.log = state.log.slice(0, 5); }

function applyEvents(events) {
  for (const ev of events) {
    const ePos = ev.enemy ? enemyPos(state.battle.enemies.indexOf(ev.enemy)) : null;
    switch (ev.type) {
      case 'play': sfx.play(); logLine(`Played ${ev.card.name}`); break;
      case 'enemyHit':
        if (ev.dmg > 0) {
          floater(ePos.x, ePos.y - 300, `-${ev.dmg}`, ev.crit ? '#ffd166' : '#ffffff', ev.crit ? 52 : 40);
          burst(ePos.x, ePos.y - 170, '#ffb066', ev.crit ? 30 : 16);
          shake(ev.crit ? 0.45 : 0.22);
          if (ev.crit) sfx.bigHit(); else sfx.hit();
        } else { floater(ePos.x, ePos.y - 300, 'BLOCKED', '#9adfe8', 26); sfx.block(); }
        break;
      case 'enemyDeath':
        floater(ePos.x, ePos.y - 330, 'SLAIN!', '#ffd166', 44);
        burst(ePos.x, ePos.y - 170, '#ff7a3c', 46, 380);
        burst(ePos.x, ePos.y - 170, '#ffd166', 26, 300);
        shake(0.5); sfx.death();
        logLine(`${ev.enemy.name} slain`);
        break;
      case 'playerHit':
        if (ev.dmg > 0) {
          floater(HERO_POS.x, 270, `-${ev.dmg}`, '#ff6a5c', 44);
          burst(HERO_POS.x + 30, 380, '#ff6a5c', 18);
          state.heroHurt = 1; shake(0.4); sfx.hurt();
        } else { floater(HERO_POS.x, 270, 'BLOCKED', '#9adfe8', 26); sfx.block(); }
        break;
      case 'block': floater(HERO_POS.x, 320, `+${ev.amount} BLOCK`, '#6fe3ea', 30); sfx.block(); break;
      case 'burn': floater(ePos.x, ePos.y - 340, `BURN ${ev.total}`, '#ff9a3c', 28); sfx.burn(); break;
      case 'burnTick':
        floater(ePos.x, ePos.y - 310, `-${ev.dmg} BURN`, '#ff9a3c', 34);
        burst(ePos.x, ePos.y - 180, '#ff7a3c', 22, 220); sfx.burn();
        break;
      case 'debuff': floater(ePos.x, ePos.y - 340, ev.label.toUpperCase(), '#c99aff', 26); break;
      case 'playerDebuff': floater(HERO_POS.x, 300, ev.weak ? `WEAK ${ev.weak}` : `VULNERABLE ${ev.vuln}`, '#c99aff', 28); break;
      case 'heal': if (ev.amount > 0) { floater(HERO_POS.x, 300, `+${ev.amount} HP`, '#8ed94f', 34); sfx.heal(); } break;
      case 'energy': floater(96, 540, `+${ev.amount} ENERGY`, '#ffe9a8', 26); break;
      case 'strength': floater(HERO_POS.x, 320, `+${ev.amount} STRENGTH`, '#ffd166', 28); break;
      case 'thorns': floater(HERO_POS.x, 350, `THORNS +${ev.amount}`, '#8ed94f', 24); break;
      case 'thornsHit': floater(ePos.x, ePos.y - 280, 'THORNS!', '#8ed94f', 24); break;
      case 'power': banner(ev.card.name.toUpperCase() + '!', SUITS[ev.card.suit].color); sfx.trinity(); break;
      case 'chainArmed': floater(640, 215, 'CHAIN ARMED! Next Attack +50%', '#ffd166', 30); logLine('CHAIN armed — next Attack +50%'); sfx.trinity(); break;
      case 'chainStrike': floater(640, 215, 'CHAIN STRIKE +50%!', '#ffd166', 34); logLine(`CHAIN STRIKE: ${ev.card.name} +50%`); shake(0.35); break;
      case 'trinity':
        banner('TRINITY! +1 ENERGY, DRAW 1', '#e6c8ff');
        burst(640, 300, '#c99aff', 40, 420);
        burst(640, 300, '#ffd166', 24, 320);
        shake(0.3); sfx.trinity();
        logLine('TRINITY triggered');
        break;
      case 'enemyBlock': floater(ePos.x, ePos.y - 320, `+${ev.amount} BLOCK`, '#9adfe8', 28); sfx.block(); break;
      case 'enemyBuff': floater(ePos.x, ePos.y - 320, `+${ev.amount} STRENGTH`, '#ff8a7a', 28); break;
      case 'enemyHeal': floater(ePos.x, ePos.y - 320, `+${ev.amount} HP`, '#8ed94f', 30); break;
      case 'enemyCharge': floater(ePos.x, ePos.y - 340, 'CHARGING…', '#ff5c4a', 32); break;
      case 'fizzle': floater(ePos.x, ePos.y - 320, 'NO BURN!', '#b8a8b8', 26); break;
      case 'turn': if (ev.turn > 1) banner(`TURN ${ev.turn}`, '#fff3d6'); break;
      case 'victory': banner('VICTORY!', '#ffd166'); break;
      case 'defeat': banner('YOU FALL…', '#ff5c4a'); shake(0.8); break;
      default: break;
    }
  }
}

// ---------- shared chrome ----------
function topBar(t) {
  const run = state.run;
  ctx.fillStyle = 'rgba(16,8,20,0.88)';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = 'rgba(255,190,110,0.4)';
  ctx.fillRect(0, 56, W, 2);
  textShadow(ctx, 'EMBERFALL SPIRE', 24, 29, 24, '#ffb066', 'left');
  if (run) {
    text(ctx, `FLOOR ${Math.min(run.floor + 1, FLOORS)} / ${FLOORS}`, 320, 29, 21, '#fff3d6', 'left');
    // hp
    circle(ctx, 492, 28, 11, '#e8452c');
    text(ctx, `${Math.ceil(run.hp)} / ${run.maxHp}`, 512, 29, 22, '#ffffff', 'left');
    circle(ctx, 640, 28, 11, '#ffd166');
    text(ctx, '¢', 640, 29, 15, '#7a4a00');
    text(ctx, String(run.gold), 660, 29, 22, '#ffe9a8', 'left');
    // relics
    run.relics.slice(0, 8).forEach((id, i) => {
      const relic = RELICS.find((r) => r.id === id);
      const x = 740 + i * 40;
      circle(ctx, x, 28, 17, 'rgba(255,240,215,0.14)');
      if (relic) drawRelicIcon(ctx, relic.icon, x, 28, 11);
      if (hit(x - 18, 8, 36, 40, () => {}) && relic) {
        panel(ctx, x - 130, 62, 260, 74);
        text(ctx, relic.name, x, 84, 19, '#ffd166');
        wrap(ctx, relic.desc, x, 108, 238, 15, '#fff3d6', 18, 'center', 600);
      }
    });
  }
  const deckHover = hit(1052, 8, 92, 40, () => { state.overlay = 'deck'; sfx.click(); });
  button(ctx, 1052, 8, 92, 40, `DECK ${run ? run.deck.length : ''}`, { fill: '#3a5a8a', hover: deckHover, size: 17 });
  const codexHover = hit(1152, 8, 56, 40, () => { state.overlay = 'codex'; sfx.click(); });
  button(ctx, 1152, 8, 56, 40, 'CARDS', { fill: '#5b3590', hover: codexHover, size: 15 });
  const muteHover = hit(1216, 8, 52, 40, () => toggleMute());
  button(ctx, 1216, 8, 52, 40, isMuted() ? 'MUTE' : 'SOUND', { fill: '#4a4048', hover: muteHover, size: 13 });
}
function toggleMute() {
  setMuted(!isMuted());
  profile.muted = isMuted();
  saveProfile();
}

// ---------- title ----------
function drawTitle(t) {
  drawBackground(ctx, W, H, 4, t);
  drawEnemy(ctx, 'warden', 1020, 560, 1.02, t);
  drawHero(ctx, 235, 575, 1.45, t);
  textShadow(ctx, 'EMBERFALL', 640, 118, 96, '#ffb066');
  textShadow(ctx, 'SPIRE', 640, 208, 96, '#fff3d6');
  textShadow(ctx, 'Build your deck. Chain Ember · Tide · Thorn. Slay the Warden.', 640, 272, 25, '#ffe9c8');
  // trinity explainer chips
  const suits = ['ember', 'tide', 'thorn'];
  suits.forEach((s, i) => {
    const x = 500 + i * 140;
    panel(ctx, x - 62, 296, 124, 52, 'rgba(16,8,20,0.75)', SUITS[s].color);
    drawSuitIcon(ctx, s, x - 34, 322, 15);
    text(ctx, SUITS[s].name.toUpperCase(), x + 14, 322, 20, SUITS[s].light);
  });
  textShadow(ctx, 'Play one of each suit in a turn → TRINITY: +1 energy, draw 1', 640, 372, 21, '#e6c8ff');
  // difficulty picker
  DIFFICULTIES.forEach((d, i) => {
    const x = 356 + i * 196, y = 404;
    const selected = state.difficulty.id === d.id;
    const hov = hit(x, y, 180, 74, () => { state.difficulty = d; sfx.click(); });
    button(ctx, x, y, 180, 74, d.name, { fill: selected ? '#c63d2a' : '#4a3566', hover: hov, size: 24, sub: d.id === 'story' ? 'gentler foes' : d.id === 'ember' ? 'score ×1.6' : 'as intended' });
  });
  const startHov = hit(490, 500, 300, 78, () => startRun());
  button(ctx, 490, 500, 300, 78, 'START THE CLIMB', { fill: '#c63d2a', hover: startHov, size: 30 });
  const helpHov = hit(490, 592, 144, 50, () => { state.overlay = 'help'; sfx.click(); });
  button(ctx, 490, 592, 144, 50, 'HOW TO PLAY', { fill: '#3a5a8a', hover: helpHov, size: 16 });
  const codexHov = hit(646, 592, 144, 50, () => { state.overlay = 'codex'; sfx.click(); });
  button(ctx, 646, 592, 144, 50, `CODEX ${profile.discovered.length}/${CARDS.length}`, { fill: '#5b3590', hover: codexHov, size: 16 });
  if (profile.runs > 0) {
    textShadow(ctx, `Best score ${profile.bestScore} · Wins ${profile.wins} · Best floor ${profile.bestFloor}/${FLOORS} · Runs ${profile.runs}`, 640, 678, 19, 'rgba(255,240,215,0.9)');
  }
  text(ctx, 'Mouse or keys 1-9 play cards · Enter ends turn · D deck · C codex · M mute', 640, 704, 15, 'rgba(255,240,215,0.55)', 'center', 600);
}

// ---------- map ----------
const NODE_STYLE = {
  battle: { label: 'BATTLE', color: '#c63d2a', icon: '⚔' },
  elite: { label: 'ELITE', color: '#8a2be2', icon: '★' },
  boss: { label: 'WARDEN', color: '#ff2a4a', icon: '♛' },
  rest: { label: 'REST', color: '#2e8a5a', icon: '♥' },
  shop: { label: 'SHOP', color: '#c9930a', icon: '¢' },
  event: { label: 'MYSTERY', color: '#3a7ac9', icon: '?' },
  treasure: { label: 'TREASURE', color: '#c96a0a', icon: '◆' },
};
function drawMap(t) {
  const run = state.run;
  drawBackground(ctx, W, H, run.floor + 1, t);
  topBar(t);
  textShadow(ctx, 'THE SPIRE', 400, 92, 38, '#ffb066');
  text(ctx, run.floor < 0 ? 'Pick a door on floor 1' : `Floor ${run.floor + 1} cleared — choose floor ${run.floor + 2}`, 400, 126, 20, '#ffe9c8', 'center', 600);
  const mapX = 130, mapW = 540, topY = 168, rowH = 40;
  const nodeXY = (f, node) => ({ x: mapX + node.x * mapW, y: topY + (FLOORS - 1 - f) * rowH });
  // paths
  ctx.strokeStyle = 'rgba(255,220,170,0.16)'; ctx.lineWidth = 3;
  for (let f = 0; f < FLOORS - 1; f++) {
    for (const a of run.map[f]) for (const b of run.map[f + 1]) {
      const pa = nodeXY(f, a), pb = nodeXY(f + 1, b);
      ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
    }
  }
  for (let f = 0; f < FLOORS; f++) {
    text(ctx, String(f + 1), mapX - 34, topY + (FLOORS - 1 - f) * rowH, 17, f === run.floor + 1 ? '#ffd166' : 'rgba(255,240,215,0.5)');
    for (const node of run.map[f]) {
      const { x, y } = nodeXY(f, node);
      const st = NODE_STYLE[node.type];
      const reachable = f === run.floor + 1;
      const done = f <= run.floor;
      const r = node.type === 'boss' ? 27 : 21;
      const hov = reachable && hit(x - 44, y - 26, 88, 52, () => enterNode(node));
      if (reachable) {
        const pulse = 1 + Math.sin(t * 4) * 0.12;
        circle(ctx, x, y, r * 1.45 * pulse, 'rgba(255,209,102,0.22)');
      }
      circle(ctx, x, y, hov ? r * 1.18 : r, done ? '#4a4048' : st.color);
      ctx.beginPath(); ctx.arc(x, y, hov ? r * 1.18 : r, 0, Math.PI * 2);
      ctx.strokeStyle = reachable ? '#ffe9a8' : 'rgba(255,255,255,0.35)';
      ctx.lineWidth = reachable ? 3.5 : 2; ctx.stroke();
      text(ctx, done ? '✓' : st.icon, x, y + 1, node.type === 'boss' ? 28 : 22, '#ffffff');
      if (reachable) textShadow(ctx, st.label, x, y + r + 13, 15, '#ffe9a8');
    }
  }
  drawHero(ctx, 118, 712, 0.52, t);
  // right summary panel
  panel(ctx, 760, 84, 472, 592);
  text(ctx, 'YOUR CLIMB', 996, 118, 28, '#ffb066');
  hpBar(ctx, 816, 140, 360, 34, run.hp, run.maxHp);
  text(ctx, `Gold ${run.gold}   ·   Deck ${run.deck.length} cards   ·   ${run.difficulty.name}`, 996, 200, 20, '#ffe9c8', 'center', 700);
  // suit composition
  const counts = { ember: 0, tide: 0, thorn: 0, prism: 0 };
  run.deck.forEach((c) => counts[cardOf(c).suit]++);
  Object.keys(counts).forEach((s, i) => {
    const x = 856 + i * 96;
    drawSuitIcon(ctx, s, x - 26, 244, 15);
    text(ctx, `${counts[s]}`, x + 8, 244, 26, SUITS[s].light, 'left');
    text(ctx, SUITS[s].name, x - 2, 270, 14, 'rgba(255,240,215,0.7)', 'center', 600);
  });
  text(ctx, 'RELICS', 996, 308, 20, '#ffd166');
  if (!run.relics.length) text(ctx, 'None yet — elites and treasure hold relics.', 996, 338, 17, 'rgba(255,240,215,0.75)', 'center', 600);
  run.relics.forEach((id, i) => {
    const relic = RELICS.find((r) => r.id === id);
    const y = 338 + i * 44;
    if (y > 540) return;
    circle(ctx, 824, y, 18, 'rgba(255,240,215,0.14)');
    drawRelicIcon(ctx, relic.icon, 824, y, 12);
    text(ctx, relic.name, 852, y - 9, 18, '#fff3d6', 'left');
    text(ctx, relic.desc, 852, y + 12, 14.5, 'rgba(255,240,215,0.72)', 'left', 600);
  });
  const deckHov = hit(816, 596, 200, 56, () => { state.overlay = 'deck'; sfx.click(); });
  button(ctx, 816, 596, 200, 56, 'VIEW DECK', { fill: '#3a5a8a', hover: deckHov, size: 21 });
  const helpHov = hit(1032, 596, 144, 56, () => { state.overlay = 'help'; sfx.click(); });
  button(ctx, 1032, 596, 144, 56, 'HELP', { fill: '#4a3566', hover: helpHov, size: 21 });
}

// ---------- battle ----------
const ART_HEIGHT = { imp: 222, hound: 198, boar: 198, wraith: 248, bat: 188, witch: 300, knight: 300, golem: 292, warden: 420 };
function handRects() {
  const hand = state.battle ? state.battle.hand : [];
  const w = 164, h = 228;
  const spacing = Math.min(160, hand.length > 1 ? 900 / (hand.length - 1) : 160);
  const totalW = spacing * (hand.length - 1) + w;
  const startX = 640 - totalW / 2;
  return hand.map((ci, i) => {
    const lift = i === state.hoverCard || i === state.selectedCard ? 52 : 0;
    return { x: startX + i * spacing, y: H - h - 16 - lift, w, h, rot: (i - (hand.length - 1) / 2) * 0.035 };
  });
}
function intentLabel(intent) {
  switch (intent.kind) {
    case 'atk': return { icon: '⚔', big: String(intent.v), sub: intent.vuln ? `+${intent.vuln} Vulnerable` : 'ATTACK', color: '#ff5c4a' };
    case 'atkMulti': return { icon: '⚔', big: `${intent.v}×${intent.hits}`, sub: 'ATTACK', color: '#ff5c4a' };
    case 'block': return { icon: '🛡', big: String(intent.v), sub: intent.label || 'BLOCK', color: '#6fe3ea' };
    case 'buff': return { icon: '▲', big: `+${intent.str}`, sub: (intent.label || 'BUFF').toUpperCase(), color: '#ffb347' };
    case 'debuff': return { icon: '☠', big: intent.label || 'Hex', sub: [intent.weak ? `Weak ${intent.weak}` : '', intent.vuln ? `Vuln ${intent.vuln}` : ''].filter(Boolean).join(' · '), color: '#c99aff' };
    case 'heal': return { icon: '♥', big: String(intent.v), sub: (intent.label || 'HEAL').toUpperCase(), color: '#8ed94f' };
    case 'charge': return { icon: '!', big: '…', sub: (intent.label || 'CHARGING').toUpperCase(), color: '#ff2a4a' };
    default: return { icon: '?', big: '', sub: '', color: '#fff' };
  }
}
function drawBattle(t) {
  const run = state.run, battle = state.battle;
  drawBackground(ctx, W, H, run.floor + 1, t);
  topBar(t);
  // trinity meter
  if (battle.trinityDone) { ctx.save(); ctx.shadowColor = '#c99aff'; ctx.shadowBlur = 26 + Math.sin(t * 6) * 8; }
  panel(ctx, 476, 66, 328, 54, 'rgba(16,8,20,0.82)', battle.trinityDone ? '#c99aff' : 'rgba(201,154,255,0.55)');
  if (battle.trinityDone) ctx.restore();
  text(ctx, battle.trinityDone ? 'TRINITY!' : 'TRINITY', 548, 93, battle.trinityDone ? 22 : 19, battle.trinityDone ? '#8ed94f' : '#e6c8ff');
  ['ember', 'tide', 'thorn'].forEach((s, i) => {
    const x = 632 + i * 56;
    const lit = battle.suits.includes(s);
    circle(ctx, x, 93, 21, lit ? SUITS[s].dark : 'rgba(255,255,255,0.10)');
    if (lit) { ctx.beginPath(); ctx.arc(x, 93, 21, 0, Math.PI * 2); ctx.strokeStyle = SUITS[s].color; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.globalAlpha = lit ? 1 : 0.4;
    drawSuitIcon(ctx, s, x, 93, 13);
    ctx.globalAlpha = 1;
  });
  text(ctx, `TURN ${battle.turn}`, 640, 140, 18, 'rgba(255,240,215,0.75)');
  // chain meter: 3 cards in a turn arm the next Attack (+50%)
  {
    const armed = battle.chainArmed;
    const label = armed ? 'CHAIN ARMED — next Attack +50%!' : `CHAIN ${'●'.repeat(battle.chain)}${'○'.repeat(Math.max(0, 3 - battle.chain))}  3 cards = next Attack +50%`;
    ctx.font = `800 17px ${FONT}`;
    const cw2 = ctx.measureText(label).width + 36;
    if (armed) { ctx.save(); ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 18 + Math.sin(t * 7) * 6; }
    panel(ctx, 640 - cw2 / 2, 152, cw2, 34, armed ? 'rgba(80,44,4,0.92)' : 'rgba(16,8,20,0.78)', armed ? '#ffd166' : 'rgba(255,209,102,0.45)');
    if (armed) ctx.restore();
    text(ctx, label, 640, 170, 17, armed ? '#ffd166' : 'rgba(255,233,200,0.92)');
  }

  // hero
  drawHero(ctx, HERO_POS.x, HERO_POS.y, 1.28, t, state.heroHurt);
  textShadow(ctx, 'LANTERN KEEPER', HERO_POS.x, 104, 21, '#ffe9c8');
  hpBar(ctx, HERO_POS.x - 118, 448, 236, 36, run.hp, run.maxHp, battle.block);
  const heroPills = [];
  if (battle.strength) heroPills.push({ label: `Strength ${battle.strength}`, color: '#c96a0a' });
  if (battle.thorns) heroPills.push({ label: `Thorns ${battle.thorns}`, color: '#38631c' });
  if (battle.weak) heroPills.push({ label: `Weak ${battle.weak}`, color: '#5b3590' });
  if (battle.vuln) heroPills.push({ label: `Vulnerable ${battle.vuln}`, color: '#8a2a4a' });
  if (battle.powers.emberheart) heroPills.push({ label: 'Ember Heart', color: '#8a2f12' });
  if (battle.powers.tidalrhythm) heroPills.push({ label: 'Tidal Rhythm', color: '#0d5a66' });
  if (battle.powers.thorncrown) heroPills.push({ label: 'Thorn Crown', color: '#38631c' });
  if (heroPills.length) statusPills(ctx, heroPills, HERO_POS.x, 404);

  // enemies
  battle.enemies.forEach((e, i) => {
    const pos = enemyPos(i);
    if (e.dead) return;
    const targetH = battle.enemies.length > 1 ? 285 : e.boss ? 405 : 345;
    const s = targetH / (ART_HEIGHT[e.art] || 300);
    const lungeX = e.lunge > 0 ? -Math.sin(Math.min(1, e.lunge) * Math.PI) * 46 : 0;
    const selectable = state.selectedCard >= 0;
    if (selectable) {
      const pulse = 1 + Math.sin(t * 6) * 0.05;
      ctx.beginPath(); ctx.ellipse(pos.x, pos.y - 170, 128 * pulse, 185 * pulse, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.setLineDash([12, 9]); ctx.stroke(); ctx.setLineDash([]);
    }
    if (selectable) hit(pos.x - 130, pos.y - 380, 260, 400, () => tryPlayCard(state.selectedCard, e));
    drawEnemy(ctx, e.art, pos.x + lungeX, pos.y, s, t, e.flash > 0.55 ? 1 : 0);
    // intent bubble
    const intent = intentOf(e);
    const lab = intentLabel(intent);
    const iw = 172, ih = 86;
    const ix = Math.min(W - iw - 14, pos.x + 92), iy = Math.max(66, pos.y - targetH - 58);
    ctx.save();
    ctx.shadowColor = lab.color; ctx.shadowBlur = 16;
    panel(ctx, ix, iy, iw, ih, 'rgba(18,8,22,0.92)', lab.color);
    ctx.restore();
    text(ctx, lab.icon, ix + 34, iy + 34, 34, lab.color);
    textShadow(ctx, lab.big, ix + iw / 2 + 22, iy + 34, lab.big.length > 4 ? 30 : 42, '#ffffff');
    text(ctx, lab.sub, ix + iw / 2, iy + 68, 15, 'rgba(255,240,215,0.9)', 'center', 700);
    text(ctx, 'NEXT', ix + 34, iy + 68, 13, 'rgba(255,240,215,0.6)', 'center', 700);
    // name + hp
    textShadow(ctx, e.name, pos.x, Math.max(128, pos.y - targetH - 24), e.boss ? 26 : 24, e.elite || e.boss ? '#ffb3c8' : '#ffe9c8');
    hpBar(ctx, pos.x - 132, 448, 264, 36, e.hp, e.maxHp, e.block);
    const pills = [];
    if (e.burn) pills.push({ label: `Burn ${e.burn}`, color: '#c64a12' });
    if (e.weak) pills.push({ label: `Weak ${e.weak}`, color: '#5b3590' });
    if (e.vuln) pills.push({ label: `Vulnerable ${e.vuln}`, color: '#8a2a4a' });
    if (e.strength) pills.push({ label: `Strength ${e.strength}`, color: '#c96a0a' });
    if (pills.length) statusPills(ctx, pills, pos.x, 404);
  });

  // energy orb
  const ex = 92, ey = 622;
  const eg = ctx.createRadialGradient(ex - 14, ey - 16, 8, ex, ey, 54);
  eg.addColorStop(0, '#7ab8ff'); eg.addColorStop(1, '#1d3a8a');
  circle(ctx, ex, ey, 52, eg);
  ctx.beginPath(); ctx.arc(ex, ey, 52, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 4; ctx.stroke();
  textShadow(ctx, `${battle.energy}/${battle.maxEnergy}`, ex, ey - 6, 38, '#ffffff');
  text(ctx, 'ENERGY', ex, ey + 28, 15, '#cfe4ff', 'center', 800);

  // piles
  const pile = (x, y, count, label, color) => {
    rr(ctx, x, y, 62, 86, 9);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,168,0.8)'; ctx.lineWidth = 2.5; ctx.stroke();
    drawSuitIcon(ctx, 'prism', x + 31, y + 34, 16);
    textShadow(ctx, String(count), x + 31, y + 64, 26, '#ffffff');
    text(ctx, label, x + 31, y + 100, 13, 'rgba(255,240,215,0.85)', 'center', 700);
  };
  pile(158, 566, battle.drawPile.length, 'DRAW', '#3a2a5c');
  pile(1062, 452, battle.discard.length, 'DISCARD', '#4a2c3a');
  if (battle.exhaust.length) pile(1144, 452, battle.exhaust.length, 'EXHAUST', '#2c2c34');

  // end turn
  const canEnd = !battle.over && now() >= state.busyUntil;
  const endHov = hit(1046, 590, 206, 76, () => tryEndTurn(), !canEnd);
  button(ctx, 1046, 590, 206, 76, 'END TURN', { fill: '#2e8a5a', hover: endHov, size: 30, disabled: !canEnd, sub: 'Enter' });

  // combat log
  if (state.log.length) {
    panel(ctx, 14, 192, 252, 22 + state.log.length * 24, 'rgba(14,8,18,0.66)', 'rgba(255,190,110,0.22)');
    state.log.forEach((line, i) => {
      ctx.globalAlpha = 0.92 - i * 0.15;
      const s = line.length > 30 ? line.slice(0, 29) + '…' : line;
      text(ctx, s, 26, 216 + i * 24, 15.5, '#ffe9c8', 'left', 600);
    });
    ctx.globalAlpha = 1;
  }

  if (state.selectedCard >= 0) {
    textShadow(ctx, 'Choose a target!', 640, 452, 30, '#ffd166');
  }

  // hand
  const rects = handRects();
  state.hoverCard = -1;
  rects.forEach((r, i) => {
    if (state.mouse.x >= r.x && state.mouse.x <= r.x + r.w && state.mouse.y >= r.y && state.mouse.y <= H) state.hoverCard = i;
  });
  rects.forEach((r, i) => {
    const ci = battle.hand[i];
    const card = cardOf(ci);
    const affordable = card.cost <= battle.energy;
    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h);
    ctx.rotate(i === state.hoverCard || i === state.selectedCard ? 0 : r.rot);
    ctx.translate(-r.w / 2, -r.h);
    drawCard(ctx, ci, 0, 0, r.w, r.h, { dim: !affordable, glow: i === state.selectedCard || (i === state.hoverCard && affordable), t });
    ctx.restore();
    hit(r.x, r.y, r.w, r.h, () => tryPlayCard(i));
  });
  if (!battle.hand.length && !battle.over) textShadow(ctx, 'No cards in hand — end your turn', 640, 620, 26, '#ffe9c8');
}

// ---------- reward / shop / rest / event ----------
function drawReward(t) {
  const run = state.run, reward = state.reward;
  drawBackground(ctx, W, H, run.floor + 1, t);
  topBar(t);
  drawHero(ctx, 170, 620, 1.05, t);
  textShadow(ctx, reward.treasure ? 'TREASURE!' : reward.boss ? 'THE WARDEN FALLS!' : 'VICTORY!', 640, 108, 58, '#ffd166');
  textShadow(ctx, `+${reward.gold} gold`, 640, 156, 30, '#ffe9a8');
  if (reward.relic) {
    panel(ctx, 440, 178, 400, 76, 'rgba(24,14,32,0.9)', '#ffd166');
    drawRelicIcon(ctx, reward.relic.icon, 492, 216, 24);
    text(ctx, `RELIC: ${reward.relic.name}`, 678, 200, 23, '#ffd166');
    wrap(ctx, reward.relic.desc, 678, 224, 308, 15.5, '#fff3d6', 18, 'center', 600);
  }
  if (reward.choices.length) {
    textShadow(ctx, 'Choose a card for your deck', 640, reward.relic ? 292 : 212, 28, '#fff3d6');
    const cw = 196, ch = 272, gap = 34;
    const startX = 640 - (cw * 3 + gap * 2) / 2;
    const y = reward.relic ? 322 : 242;
    reward.choices.forEach((id, i) => {
      const x = startX + i * (cw + gap);
      const hov = hit(x, y, cw, ch, () => claimReward(id));
      ctx.save();
      if (hov) ctx.translate(0, -14);
      drawCard(ctx, inst(id), x, y, cw, ch, { glow: hov, t });
      ctx.restore();
    });
    const skipHov = hit(540, y + ch + 22, 200, 56, () => claimReward(null));
    button(ctx, 540, y + ch + 22, 200, 56, 'SKIP', { fill: '#4a4048', hover: skipHov, size: 24 });
  } else {
    const hov = hit(520, 420, 240, 70, () => claimReward(null));
    button(ctx, 520, 420, 240, 70, 'CONTINUE', { fill: '#2e8a5a', hover: hov, size: 27 });
  }
}

function drawShop(t) {
  const run = state.run, shop = state.shop;
  drawBackground(ctx, W, H, run.floor + 1, t);
  topBar(t);
  textShadow(ctx, 'THE ASH PEDDLER’S STALL', 640, 104, 44, '#ffd166');
  text(ctx, `"Coin for cards, friend. You carry ${run.gold} gold."`, 640, 142, 21, '#ffe9c8', 'center', 600);
  const cw = 186, ch = 258, gap = 26;
  const startX = 640 - (cw * 4 + gap * 3) / 2;
  shop.cards.forEach((item, i) => {
    const x = startX + i * (cw + gap), y = 168;
    const afford = run.gold >= item.price && !item.sold;
    const hov = hit(x, y, cw, ch + 52, () => {
      if (!afford) { sfx.denied(); return; }
      run.gold -= item.price; item.sold = true;
      run.deck.push(inst(item.id)); run.discovered.add(item.id);
      sfx.coin(); saveProfile();
    });
    drawCard(ctx, inst(item.id), x, y, cw, ch, { dim: !afford, glow: hov && afford, t });
    button(ctx, x + 18, y + ch + 8, cw - 36, 44, item.sold ? 'SOLD' : `${item.price} GOLD`, { fill: '#c9930a', hover: hov, size: 20, disabled: !afford });
  });
  const by = 540;
  if (shop.relic && !shop.relicSold) {
    const afford = run.gold >= shop.relicPrice;
    const hov = hit(180, by, 300, 84, () => {
      if (!afford) { sfx.denied(); return; }
      run.gold -= shop.relicPrice; shop.relicSold = true;
      gainRelic(run, shop.relic); sfx.coin(); saveProfile();
    });
    panel(ctx, 180, by, 300, 84, 'rgba(24,14,32,0.92)', afford ? '#ffd166' : 'rgba(255,255,255,0.25)');
    drawRelicIcon(ctx, shop.relic.icon, 222, by + 42, 22);
    text(ctx, shop.relic.name, 350, by + 26, 21, '#ffd166');
    text(ctx, `${shop.relicPrice} gold`, 350, by + 56, 18, afford ? '#ffe9a8' : '#ff8a7a', 'center', 700);
    if (hov) wrap(ctx, shop.relic.desc, 330, by - 22, 300, 16, '#fff3d6', 19, 'center', 600);
  }
  const removeAfford = run.gold >= shop.removePrice && !shop.removeUsed && run.deck.length > 5;
  const remHov = hit(506, by, 268, 84, () => {
    if (!removeAfford) { sfx.denied(); return; }
    state.pickMode = {
      title: 'Remove a card from your deck',
      onPick: (ci) => {
        run.deck = run.deck.filter((c) => c.uid !== ci.uid);
        run.gold -= shop.removePrice; shop.removeUsed = true;
        sfx.coin(); saveProfile();
      },
    };
    state.overlay = 'pickCard';
  }, false);
  button(ctx, 506, by, 268, 84, shop.removeUsed ? 'REMOVED' : 'REMOVE A CARD', { fill: '#8a2a4a', hover: remHov, size: 22, sub: `${shop.removePrice} gold`, disabled: !removeAfford });
  const healAfford = run.gold >= shop.healPrice && run.hp < run.maxHp;
  const healHov = hit(800, by, 220, 84, () => {
    if (!healAfford) { sfx.denied(); return; }
    run.gold -= shop.healPrice;
    run.hp = Math.min(run.maxHp, run.hp + 20);
    sfx.heal(); saveProfile();
  });
  button(ctx, 800, by, 220, 84, 'HEAL 20 HP', { fill: '#2e8a5a', hover: healHov, size: 22, sub: `${shop.healPrice} gold`, disabled: !healAfford });
  const leaveHov = hit(1046, by, 160, 84, () => { state.screen = 'map'; sfx.click(); });
  button(ctx, 1046, by, 160, 84, 'LEAVE', { fill: '#4a4048', hover: leaveHov, size: 24 });
}

function drawRest(t) {
  const run = state.run;
  drawBackground(ctx, W, H, run.floor + 1, t);
  topBar(t);
  drawHero(ctx, 330, 600, 1.3, t);
  // campfire
  const fx = 560, fy = 600;
  for (let i = 0; i < 3; i++) drawSuitIcon(ctx, 'ember', fx + (i - 1) * 34, fy - 40 - Math.sin(t * 5 + i * 2) * 8, 34 - i * 6);
  ctx.strokeStyle = '#5c3d1e'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fx - 62, fy); ctx.lineTo(fx + 62, fy - 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx + 62, fy); ctx.lineTo(fx - 62, fy - 14); ctx.stroke();
  textShadow(ctx, 'A QUIET LANDING', 640, 130, 52, '#ffd166');
  text(ctx, 'The spire holds its breath. Rest, or sharpen your deck.', 640, 176, 22, '#ffe9c8', 'center', 600);
  hpBar(ctx, 470, 206, 340, 36, run.hp, run.maxHp);
  if (!state.restDone) {
    const healAmt = Math.round(run.maxHp * 0.3);
    const healHov = hit(330, 320, 290, 110, () => {
      run.hp = Math.min(run.maxHp, run.hp + healAmt);
      state.restDone = true; sfx.heal(); saveProfile();
    });
    button(ctx, 330, 320, 290, 110, 'REST', { fill: '#2e8a5a', hover: healHov, size: 34, sub: `Heal ${healAmt} HP` });
    const upHov = hit(660, 320, 290, 110, () => {
      state.pickMode = {
        title: 'Upgrade a card',
        filter: (ci) => !ci.up,
        onPick: (ci) => { ci.up = true; state.restDone = true; sfx.trinity(); saveProfile(); },
      };
      state.overlay = 'pickCard';
    });
    button(ctx, 660, 320, 290, 110, 'REFORGE', { fill: '#c63d2a', hover: upHov, size: 34, sub: 'Upgrade one card' });
  } else {
    textShadow(ctx, 'You feel ready.', 640, 360, 30, '#8ed94f');
    const hov = hit(520, 420, 240, 70, () => { state.screen = 'map'; sfx.click(); });
    button(ctx, 520, 420, 240, 70, 'CLIMB ON', { fill: '#2e8a5a', hover: hov, size: 27 });
  }
}

function drawEvent(t) {
  const run = state.run, ev = state.event;
  drawBackground(ctx, W, H, run.floor + 1, t);
  topBar(t);
  panel(ctx, 290, 110, 700, 500);
  textShadow(ctx, ev.def.title.toUpperCase(), 640, 168, 42, '#ffd166');
  wrap(ctx, ev.def.body, 640, 224, 600, 23, '#fff3d6', 32, 'center', 600);
  if (!ev.result) {
    ev.def.choices.forEach((choice, i) => {
      const y = 330 + i * 84;
      const hov = hit(390, y, 500, 66, () => resolveEvent(choice.act));
      button(ctx, 390, y, 500, 66, choice.label, { fill: i === 0 ? '#c63d2a' : '#4a3566', hover: hov, size: 21 });
    });
  } else {
    wrap(ctx, ev.result, 640, 350, 600, 25, '#ffe9c8', 34, 'center', 700);
    const hov = hit(520, 470, 240, 70, () => {
      if (run.hp <= 0) finishRun(false);
      else { state.screen = 'map'; sfx.click(); }
    });
    button(ctx, 520, 470, 240, 70, 'CLIMB ON', { fill: '#2e8a5a', hover: hov, size: 27 });
  }
}
function resolveEvent(act) {
  const run = state.run;
  let result = 'You climb on.';
  if (act === 'shrineRelic') {
    run.hp -= 6;
    const relic = randomRelic(run);
    if (relic) { gainRelic(run, relic); result = `The water bites, but your hand closes on the ${relic.name}. ${relic.desc}`; }
    else { run.gold += 80; result = 'The water bites. You surface with 80 gold.'; }
    sfx.hurt();
  } else if (act === 'shrineHeal') {
    run.hp = Math.min(run.maxHp, run.hp + 12);
    result = 'Warmth spreads from the lantern light. Heal 12 HP.';
    sfx.heal();
  } else if (act === 'peddlerCard') {
    if (run.gold >= 40) {
      run.gold -= 40;
      const id = rewardChoices(run, 'elite')[0];
      run.deck.push(inst(id)); run.discovered.add(id);
      result = `The peddler grins and hands you ${CARD_BY_ID[id].name}.`;
      sfx.coin();
    } else result = '"No coin, no card, friend."';
  } else if (act === 'peddlerSell') {
    run.gold += 60; run.maxHp -= 4; run.hp = Math.min(run.hp, run.maxHp);
    result = 'You remember a little less of home. +60 gold, -4 Max HP.';
    sfx.coin();
  } else if (act === 'forgeUpgrade') {
    const options = run.deck.filter((c) => !c.up);
    if (options.length) {
      const c = options[Math.floor(run.rng() * options.length)];
      c.up = true;
      result = `Sparks fly. ${cardOf(c).name} is reforged brighter!`;
    } else result = 'Every card already gleams.';
    sfx.trinity();
  } else if (act === 'forgeRemove') {
    if (run.deck.length > 5) {
      const i = Math.floor(run.rng() * run.deck.length);
      const [gone] = run.deck.splice(i, 1);
      result = `${cardOf(gone).name} melts into slag. Your deck is leaner.`;
    } else result = 'Your deck is too lean to melt.';
    sfx.burn();
  }
  state.event.result = result;
  saveProfile();
}

// ---------- end screens ----------
function drawEnd(t, won) {
  const run = state.run;
  drawBackground(ctx, W, H, won ? 12 : run.floor + 1, t);
  if (won) {
    drawHero(ctx, 300, 620, 1.5, t);
    for (let i = 0; i < 40; i++) {
      const x = (i * 173 + t * 60) % W;
      const y = (i * 97 + t * (40 + (i % 5) * 18)) % H;
      circle(ctx, x, y, 3.5, ['#ffd166', '#ff7a3c', '#6fe3ea', '#8ed94f'][i % 4]);
    }
  } else {
    drawEnemy(ctx, state.battle && state.battle.enemies[0] ? state.battle.enemies[0].art : 'warden', 980, 600, 1.1, t);
    ctx.fillStyle = 'rgba(60,6,16,0.45)'; ctx.fillRect(0, 0, W, H);
  }
  textShadow(ctx, won ? 'THE SPIRE IS LIT!' : 'THE LANTERN GOES OUT', 640, 120, won ? 72 : 62, won ? '#ffd166' : '#ff8a7a');
  textShadow(ctx, won ? 'The Ember Warden falls. Dawn reaches the top floor.' : `You fell on floor ${run.floor + 1} of ${FLOORS}. The spire keeps your light.`, 640, 176, 24, '#fff3d6');
  panel(ctx, 440, 212, 400, 300);
  const rows = [
    ['SCORE', String(state.lastScore)],
    ['Best score', String(profile.bestScore)],
    ['Floor reached', `${run.floor + 1} / ${FLOORS}`],
    ['Enemies slain', String(run.kills)],
    ['Trinities', String(run.trinities)],
    ['Cards in deck', String(run.deck.length)],
    ['Codex', `${profile.discovered.length} / ${CARDS.length} cards`],
    ['Difficulty', run.difficulty.name],
  ];
  rows.forEach(([k, v], i) => {
    const y = 248 + i * 34;
    text(ctx, k, 486, y, 20, 'rgba(255,240,215,0.8)', 'left', 600);
    text(ctx, v, 794, y, 22, '#ffffff', 'right');
  });
  const againHov = hit(400, 548, 220, 68, () => startRun(run.difficulty));
  button(ctx, 400, 548, 220, 68, 'CLIMB AGAIN', { fill: '#c63d2a', hover: againHov, size: 24 });
  const codexHov = hit(640, 548, 180, 68, () => { state.overlay = 'codex'; sfx.click(); });
  button(ctx, 640, 548, 180, 68, 'CODEX', { fill: '#5b3590', hover: codexHov, size: 24 });
  const titleHov = hit(840, 548, 160, 68, () => { state.screen = 'title'; state.run = null; state.battle = null; sfx.click(); });
  button(ctx, 840, 548, 160, 68, 'TITLE', { fill: '#4a4048', hover: titleHov, size: 24 });
}

// ---------- overlays ----------
function overlayShell(title) {
  ctx.fillStyle = 'rgba(10,5,14,0.82)';
  ctx.fillRect(0, 0, W, H);
  textShadow(ctx, title, 640, 52, 40, '#ffd166');
  const hov = hit(1150, 24, 104, 52, () => { state.overlay = null; state.pickMode = null; sfx.click(); });
  button(ctx, 1150, 24, 104, 52, 'CLOSE ✕', { fill: '#8a2a4a', hover: hov, size: 18 });
}
function drawCodex(t) {
  overlayShell(`CARD CODEX — ${profile.discovered.length} / ${CARDS.length} DISCOVERED`);
  const cols = 10, cw = 116, ch = 162, gap = 8;
  const startX = 640 - (cols * cw + (cols - 1) * gap) / 2;
  CARDS.forEach((card, i) => {
    const x = startX + (i % cols) * (cw + gap);
    const y = 92 + Math.floor(i / cols) * (ch + 14);
    const known = profile.discovered.includes(card.id) || (state.run && state.run.discovered.has(card.id));
    if (known) drawCard(ctx, inst(card.id), x, y, cw, ch, { t });
    else {
      rr(ctx, x, y, cw, ch, 12);
      ctx.fillStyle = '#241430'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.stroke();
      drawSuitIcon(ctx, card.suit, x + cw / 2, y + 58, 26);
      text(ctx, '???', x + cw / 2, y + 112, 26, 'rgba(255,240,215,0.6)');
      text(ctx, `${card.cost} energy`, x + cw / 2, y + 140, 15, 'rgba(255,240,215,0.5)', 'center', 600);
    }
  });
  text(ctx, 'Discover cards by drafting, buying and playing them. Prism cards count as every suit.', 640, 682, 18, 'rgba(255,240,215,0.85)', 'center', 600);
}
function drawDeckGrid(title, cards, onPick, filter) {
  overlayShell(title);
  const cols = Math.min(8, Math.max(1, cards.length));
  const cw = 138, ch = 192, gap = 12;
  const rows = Math.ceil(cards.length / cols);
  const scale = rows > 3 ? 0.78 : 1;
  const startX = 640 - (cols * cw * scale + (cols - 1) * gap) / 2;
  cards.forEach((ci, i) => {
    const x = startX + (i % cols) * (cw * scale + gap);
    const y = 96 + Math.floor(i / cols) * (ch * scale + 12);
    const pickable = onPick && (!filter || filter(ci));
    const hov = pickable && hit(x, y, cw * scale, ch * scale, () => {
      onPick(ci);
      state.overlay = null; state.pickMode = null;
    });
    ctx.save();
    if (hov) ctx.translate(0, -8);
    drawCard(ctx, ci, x, y, cw * scale, ch * scale, { dim: onPick && !pickable, glow: hov });
    ctx.restore();
  });
}
function drawHelp() {
  overlayShell('HOW TO PLAY');
  panel(ctx, 240, 92, 800, 560);
  const lines = [
    ['Goal', 'Climb 12 floors and slay the Ember Warden. Pick a door each floor: battles, elites, rest, shops, mysteries.'],
    ['Your turn', 'You have 3 energy and draw 5 cards. Click a card (or press 1-9) to play it. Attack cards ask for a target when two enemies stand. Enter ends your turn.'],
    ['Enemy intent', 'The big bubble shows exactly what each enemy will do next. Block before a heavy hit; debuff before a multi-hit.'],
    ['Suits & Trinity', 'Ember burns, Tide blocks and draws, Thorn weakens and stings. Play one card of EACH suit in a turn to trigger TRINITY: +1 energy and draw 1. Prism cards count as every suit.'],
    ['Chain', 'Every 3rd card you play in a turn arms CHAIN: your next Attack deals +50% damage. Cheap cards first, then the finisher.'],
    ['Statuses', 'Burn ticks at the start of the enemy turn. Weak: deal 25% less. Vulnerable: take 50% more. Block absorbs damage, then fades. Thorns sting attackers.'],
    ['Build your deck', 'After each battle choose 1 of 3 cards (or skip — a lean deck is a strong deck). Rest to heal or upgrade, shop to buy, remove and heal. Elites drop relics.'],
    ['Keys', '1-9 play card · Enter end turn · D deck · C codex · M mute · Esc menu'],
  ];
  let y = 140;
  for (const [head, body] of lines) {
    text(ctx, head, 290, y, 23, '#ffb066', 'left');
    const n = wrap(ctx, body, 470, y, 520, 18.5, '#fff3d6', 25, 'left', 600);
    y += Math.max(44, n * 25 + 20);
  }
}
function drawMenu() {
  overlayShell('PAUSED');
  panel(ctx, 440, 150, 400, 430);
  const items = [
    ['RESUME', '#2e8a5a', () => { state.overlay = null; }],
    [isMuted() ? 'SOUND: OFF' : 'SOUND: ON', '#3a5a8a', () => toggleMute()],
    [profile.shake ? 'SCREEN SHAKE: ON' : 'SCREEN SHAKE: OFF', '#3a5a8a', () => { profile.shake = !profile.shake; saveProfile(); }],
    ['HOW TO PLAY', '#5b3590', () => { state.overlay = 'help'; }],
    ['ABANDON RUN', '#8a2a4a', () => { state.overlay = null; state.screen = 'title'; state.run = null; state.battle = null; }],
  ];
  items.forEach(([label, fill, act], i) => {
    const y = 196 + i * 74;
    const hov = hit(500, y, 280, 60, () => { act(); sfx.click(); });
    button(ctx, 500, y, 280, 60, label, { fill, hover: hov, size: 22 });
  });
}

// ---------- input ----------
function toGame(e) {
  const rect = canvas.getBoundingClientRect();
  const sx = (e.clientX - rect.left) * (canvas.width / rect.width);
  const sy = (e.clientY - rect.top) * (canvas.height / rect.height);
  return { x: (sx - view.ox) / view.scale, y: (sy - view.oy) / view.scale };
}
canvas.addEventListener('pointermove', (e) => { state.mouse = toGame(e); });
canvas.addEventListener('pointerdown', (e) => {
  state.mouse = toGame(e);
  // topmost hitbox wins: search in reverse draw order
  for (let i = hitboxes.length - 1; i >= 0; i--) {
    const b = hitboxes[i];
    if (!b.disabled && state.mouse.x >= b.x && state.mouse.x <= b.x + b.w && state.mouse.y >= b.y && state.mouse.y <= b.y + b.h) {
      b.action();
      return;
    }
  }
  if (state.selectedCard >= 0) state.selectedCard = -1;
});
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'escape') {
    if (state.overlay) { state.overlay = null; state.pickMode = null; }
    else if (state.screen !== 'title') state.overlay = 'menu';
    else if (state.selectedCard >= 0) state.selectedCard = -1;
    return;
  }
  if (k === 'm') { toggleMute(); return; }
  if (state.overlay) return;
  if (k === 'd' && state.run) { state.overlay = 'deck'; return; }
  if (k === 'c') { state.overlay = 'codex'; return; }
  if (state.screen === 'battle') {
    if (k === 'enter' || k === ' ') { e.preventDefault(); tryEndTurn(); }
    const n = parseInt(k, 10);
    if (n >= 1 && n <= 9) tryPlayCard(n - 1);
  } else if (state.screen === 'title' && (k === 'enter' || k === ' ')) {
    startRun();
  }
});

// ---------- staged screenshots (?shot=...) ----------
function stageShot(name, seed) {
  const diff = DIFFICULTIES[1];
  startRun(diff, seed);
  const run = state.run;
  run.discovered = new Set(CARDS.map((c) => c.id));
  profile.discovered = CARDS.map((c) => c.id);
  if (name === 'battle') {
    run.floor = 6; run.hp = 54; run.maxHp = 72; run.gold = 132;
    run.deck = ['slash', 'slash', 'guard', 'guard', 'jab', 'spark', 'pyre', 'tidewall', 'vinelash', 'wildfire', 'breath', 'bramble', 'detonate', 'frostbite', 'overgrowth']
      .map((id, i) => inst(id, i === 6));
    run.relics = ['coalheart', 'tidepearl', 'emberfang'];
    state.battle = startBattle(run, 'elite');
    const b = state.battle;
    b.turn = 3; b.energy = 3; b.block = 11; b.thorns = 3; b.strength = 2;
    b.suits = ['ember', 'tide', 'thorn']; b.trinityDone = true;
    b.hand = [inst('meteor'), inst('vinelash', true), inst('riptide'), inst('flurry'), inst('sigil')];
    b.chainArmed = true; b.chain = 0;
    b.drawPile = run.deck.slice(0, 6).map((c) => ({ ...c }));
    b.discard = run.deck.slice(6, 10).map((c) => ({ ...c }));
    const e = b.enemies[0];
    e.hp = 58; e.burn = 6; e.vuln = 2; e.intentIdx = 2; // multi-hit intent
    state.screen = 'battle';
    state.log = ['CHAIN armed: Attack +50%', 'TRINITY triggered', 'Played Vine Lash+'];
    floater(905, 215, '-17', '#ffd166', 60);
    state.floaters.forEach((f) => { f.t = 0.18; f.x = 905; });
    burst(640, 300, '#c99aff', 44, 430);
    burst(640, 300, '#ffd166', 26, 330);
    state.particles.forEach((pt) => { pt.t = pt.life * 0.35; pt.x += pt.vx * 0.22; pt.y += pt.vy * 0.22; });
    banner('TRINITY! +1 ENERGY, DRAW 1', '#e6c8ff');
    state.banner.t = 0.35;
  } else if (name === 'reward') {
    run.floor = 4; run.hp = 47; run.gold = 168;
    run.relics = ['emberfang'];
    state.reward = { gold: 71, relic: RELICS.find((r) => r.id === 'prismshard'), choices: ['phoenix', 'bloomguard', 'sunspike'] };
    run.relics.push('prismshard');
    state.screen = 'reward';
  } else if (name === 'map') {
    run.floor = 5; run.hp = 51; run.gold = 143;
    run.deck = ['slash', 'slash', 'slash', 'guard', 'guard', 'guard', 'jab', 'spark', 'pyre', 'tidewall', 'vinelash', 'wildfire', 'breath', 'bramble', 'frostbite', 'overgrowth', 'detonate']
      .map((id, i) => inst(id, i === 8));
    run.relics = ['coalheart', 'emberfang', 'tidepearl'];
    state.screen = 'map';
  } else if (name === 'victory') {
    run.floor = 11; run.hp = 23; run.gold = 214; run.kills = 17; run.trinities = 9; run.battlesWon = 11;
    run.deck = Array.from({ length: 19 }, (_, i) => inst(CARDS[i % CARDS.length].id));
    state.lastScore = finalScore(run, true);
    profile.bestScore = Math.max(profile.bestScore, state.lastScore);
    state.wonRun = true;
    state.screen = 'victory';
  }
  if (name !== 'battle') state.banner = null;
}

// ---------- main loop ----------
let lastT = performance.now() / 1000;
function frame() {
  const t = performance.now() / 1000;
  const dt = Math.min(0.05, t - lastT);
  lastT = t;
  // battle auto-advance after victory/defeat animation
  if (state.screen === 'battle' && state.battle && state.battle.over && t >= state.busyUntil && state.busyUntil > 0) {
    state.busyUntil = 0;
    afterBattle();
  }
  // decay juice
  state.trauma = Math.max(0, state.trauma - dt * 2.4);
  state.heroHurt = Math.max(0, state.heroHurt - dt * 3);
  if (state.battle) for (const e of state.battle.enemies) {
    e.flash = Math.max(0, e.flash - dt * 4);
    e.lunge = Math.max(0, e.lunge - dt * 2.6);
  }
  state.floaters = state.floaters.filter((f) => (f.t += dt) < 1.15);
  state.particles = state.particles.filter((p) => {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
    return p.t < p.life;
  });
  if (state.banner && (state.banner.t += dt) > 1.5) state.banner = null;
  if (state.flyCard && (state.flyCard.t += dt * 2.6) >= 1) state.flyCard = null;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#140b12';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const shakeAmp = state.trauma * state.trauma * 16;
  const shX = (Math.random() - 0.5) * 2 * shakeAmp;
  const shY = (Math.random() - 0.5) * 2 * shakeAmp;
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox + shX * view.scale, view.oy + shY * view.scale);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();

  hitboxes = [];
  switch (state.screen) {
    case 'title': drawTitle(t); break;
    case 'map': drawMap(t); break;
    case 'battle': drawBattle(t); break;
    case 'reward': drawReward(t); break;
    case 'shop': drawShop(t); break;
    case 'rest': drawRest(t); break;
    case 'event': drawEvent(t); break;
    case 'victory': drawEnd(t, true); break;
    case 'defeat': drawEnd(t, false); break;
    default: drawTitle(t);
  }
  // flying card animation
  if (state.flyCard) {
    const f = state.flyCard;
    const k = Math.min(1, f.t);
    const ease = 1 - Math.pow(1 - k, 3);
    const x = f.x + (560 - f.x) * ease;
    const y = f.y + (240 - f.y) * ease;
    ctx.save();
    ctx.globalAlpha = 1 - k * 0.85;
    ctx.translate(x + f.w / 2, y + f.h / 2);
    ctx.rotate(k * 0.5);
    ctx.scale(1 - k * 0.35, 1 - k * 0.35);
    drawCard(ctx, f.ci, -f.w / 2, -f.h / 2, f.w, f.h, { glow: true, t });
    ctx.restore();
  }
  // particles + floaters
  for (const p of state.particles) {
    ctx.globalAlpha = 1 - p.t / p.life;
    circle(ctx, p.x, p.y, p.r, p.color);
  }
  ctx.globalAlpha = 1;
  for (const f of state.floaters) {
    ctx.globalAlpha = f.t < 0.12 ? f.t / 0.12 : Math.max(0, 1 - (f.t - 0.55) / 0.6);
    textShadow(ctx, f.str, f.x, f.y - f.t * 64, f.size, f.color);
  }
  ctx.globalAlpha = 1;
  // banner
  if (state.banner) {
    const b = state.banner;
    const a = b.t < 0.15 ? b.t / 0.15 : Math.max(0, 1 - (b.t - 1.05) / 0.45);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(12,6,16,0.72)';
    ctx.fillRect(0, 300, W, 92);
    textShadow(ctx, b.str, 640, 347, 54, b.color);
    ctx.globalAlpha = 1;
  }
  // overlays draw last; their hitboxes must win, so clear earlier ones
  if (state.overlay) {
    hitboxes = [];
    if (state.overlay === 'codex') drawCodex(t);
    else if (state.overlay === 'deck') drawDeckGrid(`YOUR DECK — ${state.run ? state.run.deck.length : 0} CARDS`, state.run ? state.run.deck : [], null);
    else if (state.overlay === 'pickCard' && state.pickMode) drawDeckGrid(state.pickMode.title.toUpperCase(), state.run.deck, state.pickMode.onPick, state.pickMode.filter);
    else if (state.overlay === 'help') drawHelp();
    else if (state.overlay === 'menu') drawMenu();
  }
  ctx.restore();
  requestAnimationFrame(frame);
}

const params = new URLSearchParams(location.search);
if (params.get('shot')) stageShot(params.get('shot'), parseInt(params.get('seed') || '7', 10));
requestAnimationFrame(frame);

// Test hooks for the automated playtest (read-only state + same actions as clicks).
window.__ember = {
  state,
  startRun: (diffId, seed) => startRun(DIFFICULTIES.find((d) => d.id === diffId) || DIFFICULTIES[1], seed),
  enterNode: (i) => { const row = state.run.map[state.run.floor + 1]; enterNode(row[i]); },
  playCard: (i, target) => tryPlayCard(i, target),
  endTurn: () => tryEndTurn(),
  claimReward: (id) => claimReward(id),
  summary: () => ({
    screen: state.screen,
    overlay: state.overlay,
    floor: state.run ? state.run.floor : null,
    hp: state.run ? state.run.hp : null,
    gold: state.run ? state.run.gold : null,
    deck: state.run ? state.run.deck.length : null,
    hand: state.battle ? state.battle.hand.map((c) => c.id) : null,
    energy: state.battle ? state.battle.energy : null,
    chain: state.battle ? state.battle.chain : null,
    chainArmed: state.battle ? state.battle.chainArmed : null,
    enemies: state.battle ? state.battle.enemies.map((e) => ({ name: e.name, hp: e.hp, dead: e.dead })) : null,
    battleOver: state.battle ? state.battle.over : null,
    won: state.battle ? state.battle.won : null,
  }),
};
