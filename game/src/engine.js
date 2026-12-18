// Emberfall Spire — run / map / battle rules. Pure state transitions;
// every mutation returns animation events for the renderer to celebrate.
import { CARDS, CARD_BY_ID, STARTER_DECK, ENEMIES, RELICS, cardFx } from './data.js';

let uid = 1;
export const inst = (id, up = false) => ({ uid: uid++, id, up });
export const cardOf = (ci) => CARD_BY_ID[ci.id];

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const FLOORS = 12;

export function genMap(rng) {
  const rows = [];
  for (let f = 0; f < FLOORS; f++) {
    if (f === FLOORS - 1) { rows.push([{ type: 'boss', x: 0.5 }]); continue; }
    if (f === 0) { rows.push([{ type: 'battle', x: 0.28 }, { type: 'battle', x: 0.5 }, { type: 'battle', x: 0.72 }]); continue; }
    if (f === 5) { rows.push([{ type: 'treasure', x: 0.35 }, { type: 'rest', x: 0.65 }]); continue; }
    if (f === 10) { rows.push([{ type: 'rest', x: 0.3 }, { type: 'shop', x: 0.5 }, { type: 'elite', x: 0.72 }]); continue; }
    const n = 3;
    const pool = ['battle', 'battle', 'battle', 'elite', 'event', 'shop', 'rest'];
    const row = [];
    for (let i = 0; i < n; i++) {
      let type = pool[Math.floor(rng() * pool.length)];
      if (f < 2 && type === 'elite') type = 'battle';
      if (row.some((r) => r.type === type) && type !== 'battle') type = 'battle';
      row.push({ type, x: 0.22 + i * 0.28 + (rng() - 0.5) * 0.05 });
    }
    rows.push(row);
  }
  return rows;
}

export function newRun(difficulty, seed) {
  const rng = makeRng(seed);
  return {
    difficulty, seed, rng,
    floor: -1, // next row to pick is floor+1
    map: genMap(rng),
    hp: 72, maxHp: 72, gold: 60,
    deck: STARTER_DECK.map((id) => inst(id)),
    relics: [],
    score: 0, kills: 0, cardsPlayed: 0, trinities: 0, chainStrikes: 0, battlesWon: 0,
    discovered: new Set(STARTER_DECK),
    nodeType: null,
  };
}

const EARLY = ['imp', 'hound', 'bat'];
const MID = ['hound', 'boar', 'wraith', 'bat', 'witch'];
const LATE = ['boar', 'wraith', 'witch', 'hound'];

export function pickEnemies(run, nodeType) {
  const rng = run.rng, f = run.floor;
  if (nodeType === 'boss') return ['warden'];
  if (nodeType === 'elite') return [f < 7 ? 'knight' : 'golem'];
  const pool = f < 3 ? EARLY : f < 8 ? MID : LATE;
  const roll = rng();
  if (f >= 3 && roll < 0.28) return ['bat', 'bat'];
  if (f >= 6 && roll < 0.42) return [pool[Math.floor(rng() * pool.length)], 'bat'];
  return [pool[Math.floor(rng() * pool.length)]];
}

export function intentOf(enemy) {
  const base = ENEMIES[enemy.key].pattern[enemy.intentIdx % ENEMIES[enemy.key].pattern.length];
  return { ...base, v: base.v ? base.v + enemy.dmgAdd + enemy.strength : base.v };
}

export function startBattle(run, nodeType) {
  const diff = run.difficulty;
  const keys = pickEnemies(run, nodeType);
  const enemies = keys.map((key) => {
    const def = ENEMIES[key];
    const hp = Math.round(def.hp * diff.hpMul * (1 + run.floor * 0.012));
    return {
      key, name: def.name, art: def.art, scale: def.scale,
      hp, maxHp: hp, block: 0, strength: 0, burn: 0, weak: 0, vuln: 0,
      intentIdx: 0, dmgAdd: diff.dmgAdd, elite: !!def.elite, boss: !!def.boss,
      flash: 0, lunge: 0, dead: false,
    };
  });
  const battle = {
    nodeType, enemies,
    drawPile: shuffle(run.deck.map((c) => ({ ...c })), run.rng),
    hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, turn: 0,
    block: 0, weak: 0, vuln: 0, strength: 0, thorns: 0,
    powers: {}, suits: [], trinityDone: false, chain: 0, chainArmed: false,
    over: false, won: false,
  };
  if (run.relics.includes('tidepearl')) battle.block += 8;
  if (run.relics.includes('thornring')) battle.thorns += 3;
  if (run.relics.includes('emberfang')) enemies.forEach((e) => { e.burn += 3; });
  return battle;
}

export function drawCards(run, battle, n, events) {
  for (let i = 0; i < n; i++) {
    if (battle.hand.length >= 10) break;
    if (battle.drawPile.length === 0) {
      if (battle.discard.length === 0) break;
      battle.drawPile = shuffle(battle.discard, run.rng);
      battle.discard = [];
      events.push({ type: 'shuffle' });
    }
    battle.hand.push(battle.drawPile.pop());
    events.push({ type: 'draw' });
  }
}

export function startPlayerTurn(run, battle, events) {
  battle.turn++;
  battle.block = 0;
  battle.energy = battle.maxEnergy;
  battle.suits = [];
  battle.trinityDone = false;
  battle.chain = 0;
  battle.chainArmed = false;
  if (battle.powers.tidalrhythm) gainBlock(run, battle, battle.powers.tidalrhythm, events);
  let n = 5;
  if (battle.turn === 1 && run.relics.includes('lanternoil')) n += 1;
  drawCards(run, battle, n, events);
  if (battle.weak > 0) battle.weak--;
  if (battle.vuln > 0) battle.vuln--;
  events.push({ type: 'turn', turn: battle.turn });
}

function gainBlock(run, battle, amount, events) {
  battle.block += amount;
  events.push({ type: 'block', amount, total: battle.block });
  if (battle.powers.thorncrown) {
    battle.thorns += battle.powers.thorncrown;
    events.push({ type: 'thorns', amount: battle.powers.thorncrown });
  }
}

export function damageEnemy(run, battle, enemy, raw, events, opts = {}) {
  if (enemy.dead) return 0;
  let dmg = raw;
  if (!opts.pierce) {
    if (battle.weak > 0 && opts.fromPlayer) dmg = Math.floor(dmg * 0.75);
    if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  }
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  enemy.flash = 1;
  events.push({ type: 'enemyHit', enemy, dmg: dealt, blocked, crit: dealt >= 18 });
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true; enemy.hp = 0;
    run.kills++;
    events.push({ type: 'enemyDeath', enemy });
  }
  return dealt;
}

export function damagePlayer(run, battle, raw, events, source) {
  let dmg = raw;
  if (source && source.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (battle.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(battle.block, dmg);
  battle.block -= blocked;
  const dealt = dmg - blocked;
  run.hp -= dealt;
  events.push({ type: 'playerHit', dmg: dealt, blocked });
  if (source && battle.thorns > 0 && !source.dead) {
    damageEnemy(run, battle, source, battle.thorns, events, { pierce: true });
    events.push({ type: 'thornsHit', enemy: source, amount: battle.thorns });
  }
  return dealt;
}

export function checkBattleEnd(run, battle, events) {
  if (battle.over) return true;
  if (run.hp <= 0) {
    run.hp = 0; battle.over = true; battle.won = false;
    events.push({ type: 'defeat' });
    return true;
  }
  if (battle.enemies.every((e) => e.dead)) {
    battle.over = true; battle.won = true;
    run.battlesWon++;
    events.push({ type: 'victory' });
    return true;
  }
  return false;
}

// Play hand[index] at target enemy (or null). Returns events, or null if illegal.
export function playCard(run, battle, index, target) {
  const ci = battle.hand[index];
  if (!ci || battle.over) return null;
  const card = cardOf(ci);
  if (card.cost > battle.energy) return null;
  const fx = cardFx(card, ci.up);
  const events = [];
  battle.energy -= card.cost;
  battle.hand.splice(index, 1);
  run.cardsPlayed++;
  run.discovered.add(card.id);
  events.push({ type: 'play', card, ci });

  const alive = battle.enemies.filter((e) => !e.dead);
  const tgt = target && !target.dead ? target : alive[0];

  if (fx.selfDmg) { run.hp -= fx.selfDmg; events.push({ type: 'playerHit', dmg: fx.selfDmg, blocked: 0, self: true }); }
  if (fx.energy) { battle.energy += fx.energy; events.push({ type: 'energy', amount: fx.energy }); }
  if (fx.block) gainBlock(run, battle, fx.block, events);
  if (fx.thorns) { battle.thorns += fx.thorns; events.push({ type: 'thorns', amount: fx.thorns }); }
  if (fx.strength) { battle.strength += fx.strength; events.push({ type: 'strength', amount: fx.strength }); }
  if (fx.heal) {
    const healed = Math.min(fx.heal, run.maxHp - run.hp);
    run.hp += healed;
    events.push({ type: 'heal', amount: healed });
  }
  if (fx.power) {
    const p = fx.power;
    if (p.startsWith('emberheart')) battle.powers.emberheart = p.endsWith('2') ? 3 : 2;
    if (p.startsWith('tidalrhythm')) battle.powers.tidalrhythm = p.endsWith('2') ? 6 : 4;
    if (p.startsWith('thorncrown')) battle.powers.thorncrown = p.endsWith('2') ? 3 : 2;
    events.push({ type: 'power', card });
  }

  const targets = fx.all ? alive : (tgt ? [tgt] : []);
  const suitBonus = card.suit === 'ember' && battle.powers.emberheart ? battle.powers.emberheart : 0;
  // CHAIN: every 3rd card played in a turn arms the next Attack for +50% damage.
  const chainStrike = !!(fx.dmg && battle.chainArmed);
  if (chainStrike) {
    battle.chainArmed = false;
    run.chainStrikes++;
    events.push({ type: 'chainStrike', card });
  }
  if (fx.dmg) {
    const hits = fx.hits || 1;
    const base = fx.dmg + battle.strength + suitBonus;
    const perHit = chainStrike ? Math.floor(base * 1.5) : base;
    for (const e of targets) {
      for (let h = 0; h < hits; h++) {
        damageEnemy(run, battle, e, perHit, events, { fromPlayer: true });
        if (e.dead) break;
      }
    }
  }
  if (fx.consumeBurn && tgt && !tgt.dead) {
    const stacks = tgt.burn;
    tgt.burn = 0;
    if (stacks > 0) damageEnemy(run, battle, tgt, stacks * fx.consumeBurn, events, { pierce: true });
    else events.push({ type: 'fizzle', enemy: tgt });
  }
  for (const e of targets) {
    if (e.dead) continue;
    if (fx.burn) { e.burn += fx.burn; events.push({ type: 'burn', enemy: e, amount: fx.burn, total: e.burn }); }
    if (fx.weak) { e.weak += fx.weak; events.push({ type: 'debuff', enemy: e, label: `Weak ${e.weak}` }); }
    if (fx.vuln) { e.vuln += fx.vuln; events.push({ type: 'debuff', enemy: e, label: `Vulnerable ${e.vuln}` }); }
  }
  if (fx.draw) drawCards(run, battle, fx.draw, events);

  // Trinity: one card of each suit in a turn (prism counts as all three).
  const suits = card.suit === 'prism' ? ['ember', 'tide', 'thorn'] : [card.suit];
  for (const s of suits) if (!battle.suits.includes(s)) battle.suits.push(s);
  if (!battle.trinityDone && ['ember', 'tide', 'thorn'].every((s) => battle.suits.includes(s))) {
    battle.trinityDone = true;
    run.trinities++;
    battle.energy += 1;
    events.push({ type: 'trinity' });
    drawCards(run, battle, 1, events);
    if (run.relics.includes('prismshard')) {
      for (const e of battle.enemies.filter((x) => !x.dead)) damageEnemy(run, battle, e, 8, events, { pierce: true });
    }
  }

  battle.chain++;
  if (battle.chain >= 3 && !battle.chainArmed) {
    battle.chain = 0;
    battle.chainArmed = true;
    events.push({ type: 'chainArmed' });
  }
  if (card.type === 'Power' || fx.exhaust) battle.exhaust.push(ci);
  else battle.discard.push(ci);
  checkBattleEnd(run, battle, events);
  return events;
}

export function endPlayerTurn(run, battle) {
  const events = [];
  battle.discard.push(...battle.hand);
  battle.hand = [];
  events.push({ type: 'enemyTurn' });
  for (const e of battle.enemies) {
    if (e.dead) continue;
    e.block = 0;
    if (e.burn > 0) {
      const burnDmg = e.burn;
      e.hp -= burnDmg;
      e.flash = 1;
      events.push({ type: 'burnTick', enemy: e, dmg: burnDmg });
      e.burn = Math.max(0, e.burn - 1);
      if (e.hp <= 0) {
        e.dead = true; e.hp = 0; run.kills++;
        events.push({ type: 'enemyDeath', enemy: e });
        continue;
      }
    }
    const intent = intentOf(e);
    e.lunge = 1;
    events.push({ type: 'enemyAct', enemy: e, intent });
    if (intent.kind === 'atk') {
      damagePlayer(run, battle, intent.v, events, e);
      if (intent.vuln) battle.vuln += intent.vuln;
    } else if (intent.kind === 'atkMulti') {
      for (let h = 0; h < (intent.hits || 2); h++) {
        if (run.hp <= 0 || e.dead) break;
        damagePlayer(run, battle, intent.v, events, e);
      }
    } else if (intent.kind === 'block') {
      e.block += intent.v;
      if (intent.str) e.strength += intent.str;
      events.push({ type: 'enemyBlock', enemy: e, amount: intent.v });
    } else if (intent.kind === 'buff') {
      e.strength += intent.str || 2;
      events.push({ type: 'enemyBuff', enemy: e, amount: intent.str || 2 });
    } else if (intent.kind === 'debuff') {
      if (intent.weak) battle.weak += intent.weak;
      if (intent.vuln) battle.vuln += intent.vuln;
      events.push({ type: 'playerDebuff', weak: intent.weak || 0, vuln: intent.vuln || 0 });
    } else if (intent.kind === 'heal') {
      const healed = Math.min(intent.v, e.maxHp - e.hp);
      e.hp += healed;
      events.push({ type: 'enemyHeal', enemy: e, amount: healed });
    } else if (intent.kind === 'charge') {
      events.push({ type: 'enemyCharge', enemy: e });
    }
    if (e.weak > 0) e.weak--;
    if (e.vuln > 0) e.vuln--;
    e.intentIdx++;
    if (checkBattleEnd(run, battle, events)) return events;
  }
  if (!checkBattleEnd(run, battle, events)) startPlayerTurn(run, battle, events);
  return events;
}

export function rewardChoices(run, nodeType) {
  const rng = run.rng;
  const pool = CARDS.filter((c) => c.rarity !== 'starter');
  const picks = [];
  const rareChance = nodeType === 'elite' ? 0.22 : nodeType === 'boss' ? 0.5 : 0.09;
  while (picks.length < 3) {
    const roll = rng();
    const rarity = roll < rareChance ? 'rare' : roll < rareChance + 0.34 ? 'uncommon' : 'common';
    const options = pool.filter((c) => c.rarity === rarity && !picks.includes(c.id));
    if (!options.length) continue;
    picks.push(options[Math.floor(rng() * options.length)].id);
  }
  return picks;
}

export function battleGold(run, nodeType) {
  const base = nodeType === 'boss' ? 120 : nodeType === 'elite' ? 65 : 24 + Math.floor(run.rng() * 16);
  return base + (run.relics.includes('brasskey') ? 25 : 0);
}

export function randomRelic(run) {
  const left = RELICS.filter((r) => !run.relics.includes(r.id));
  if (!left.length) return null;
  return left[Math.floor(run.rng() * left.length)];
}

export function gainRelic(run, relic) {
  if (!relic || run.relics.includes(relic.id)) return;
  run.relics.push(relic.id);
  if (relic.id === 'ironboots') { run.maxHp += 12; run.hp += 12; }
}

export function finalScore(run, won) {
  const raw = (run.floor + 1) * 120 + run.kills * 45 + run.battlesWon * 60 +
    run.trinities * 35 + (run.chainStrikes || 0) * 25 + run.gold + (won ? 600 + run.hp * 6 : 0);
  return Math.round(raw * run.difficulty.scoreMul);
}
