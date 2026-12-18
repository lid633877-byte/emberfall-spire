// Emberfall Spire — card pool, enemy roster, relics.
// Three suits: Ember (damage + burn), Tide (block + draw), Thorn (debuffs + thorns).
// Playing one card of each suit in a single turn triggers TRINITY.

export const SUITS = {
  ember: { name: 'Ember', color: '#ff7a3c', dark: '#8a2f12', light: '#ffd9a8' },
  tide:  { name: 'Tide',  color: '#2fc4c9', dark: '#0d5a66', light: '#c8f6f2' },
  thorn: { name: 'Thorn', color: '#8ed94f', dark: '#38631c', light: '#e6ffc8' },
  prism: { name: 'Prism', color: '#c99aff', dark: '#5b3590', light: '#f0e2ff' },
};

// fx fields: dmg, hits, all, block, draw, energy, burn, weak, vuln, heal,
// strength, thorns, power, exhaust, consumeBurn, selfDmg
export const CARDS = [
  // ---- starter ----
  { id: 'slash',    name: 'Ember Slash',  suit: 'ember', type: 'Attack', rarity: 'starter', cost: 1, fx: { dmg: 7 }, up: { dmg: 10 }, text: 'Deal {dmg} damage.' },
  { id: 'guard',    name: 'Tide Guard',   suit: 'tide',  type: 'Skill',  rarity: 'starter', cost: 1, fx: { block: 6 }, up: { block: 9 }, text: 'Gain {block} Block.' },
  { id: 'jab',      name: 'Thorn Jab',    suit: 'thorn', type: 'Attack', rarity: 'starter', cost: 1, fx: { dmg: 5, weak: 1 }, up: { dmg: 7, weak: 2 }, text: 'Deal {dmg} damage. Apply {weak} Weak.' },
  { id: 'spark',    name: 'Kindle Spark', suit: 'ember', type: 'Attack', rarity: 'starter', cost: 0, fx: { dmg: 3, burn: 2 }, up: { dmg: 5, burn: 3 }, text: 'Deal {dmg} damage. Apply {burn} Burn.' },
  // ---- ember ----
  { id: 'flurry',   name: 'Cinder Flurry', suit: 'ember', type: 'Attack', rarity: 'common', cost: 1, fx: { dmg: 4, hits: 2 }, up: { dmg: 5 }, text: 'Deal {dmg} damage {hits} times.' },
  { id: 'pyre',     name: 'Pyrebrand',     suit: 'ember', type: 'Attack', rarity: 'common', cost: 2, fx: { dmg: 13, burn: 3 }, up: { dmg: 17, burn: 4 }, text: 'Deal {dmg} damage. Apply {burn} Burn.' },
  { id: 'wildfire', name: 'Wildfire',      suit: 'ember', type: 'Attack', rarity: 'uncommon', cost: 2, fx: { dmg: 9, burn: 2, all: true }, up: { dmg: 12, burn: 3 }, text: 'Deal {dmg} damage to ALL enemies. Apply {burn} Burn.' },
  { id: 'detonate', name: 'Detonate',      suit: 'ember', type: 'Attack', rarity: 'uncommon', cost: 1, fx: { consumeBurn: 3 }, up: { consumeBurn: 4 }, text: 'Consume all Burn. Deal {consumeBurn} damage per Burn consumed.' },
  { id: 'meteor',   name: 'Meteor Call',   suit: 'ember', type: 'Attack', rarity: 'rare', cost: 3, fx: { dmg: 24, burn: 4 }, up: { dmg: 32, burn: 5 }, text: 'Deal {dmg} damage. Apply {burn} Burn.' },
  { id: 'emberheart', name: 'Ember Heart', suit: 'ember', type: 'Power', rarity: 'rare', cost: 1, fx: { power: 'emberheart' }, up: { power: 'emberheart2' }, text: 'Ember cards deal +{p} damage.', p: 2, pup: 3 },
  { id: 'stoke',    name: 'Stoke the Coals', suit: 'ember', type: 'Skill', rarity: 'common', cost: 0, fx: { energy: 1, selfDmg: 2, exhaust: true }, up: { energy: 2 }, text: 'Gain {energy} Energy. Lose {selfDmg} HP. Exhaust.' },
  // ---- tide ----
  { id: 'tidewall', name: 'Tidewall',      suit: 'tide', type: 'Skill', rarity: 'common', cost: 1, fx: { block: 9 }, up: { block: 13 }, text: 'Gain {block} Block.' },
  { id: 'undertow', name: 'Undertow',      suit: 'tide', type: 'Attack', rarity: 'common', cost: 1, fx: { dmg: 6, draw: 1 }, up: { dmg: 9 }, text: 'Deal {dmg} damage. Draw {draw} card.' },
  { id: 'breath',   name: 'Deep Breath',   suit: 'tide', type: 'Skill', rarity: 'common', cost: 1, fx: { draw: 2, block: 3 }, up: { draw: 3 }, text: 'Draw {draw} cards. Gain {block} Block.' },
  { id: 'secondwind', name: 'Second Wind', suit: 'tide', type: 'Skill', rarity: 'uncommon', cost: 0, fx: { energy: 1, draw: 1, exhaust: true }, up: { energy: 2 }, text: 'Gain {energy} Energy. Draw {draw} card. Exhaust.' },
  { id: 'maelstrom', name: 'Maelstrom',    suit: 'tide', type: 'Skill', rarity: 'uncommon', cost: 2, fx: { block: 12, weak: 2, all: true }, up: { block: 16, weak: 3 }, text: 'Gain {block} Block. Apply {weak} Weak to ALL enemies.' },
  { id: 'rain',     name: 'Healing Rain',  suit: 'tide', type: 'Skill', rarity: 'uncommon', cost: 1, fx: { heal: 6, exhaust: true }, up: { heal: 10 }, text: 'Heal {heal} HP. Exhaust.' },
  { id: 'tidalrhythm', name: 'Tidal Rhythm', suit: 'tide', type: 'Power', rarity: 'rare', cost: 1, fx: { power: 'tidalrhythm' }, up: { power: 'tidalrhythm2' }, text: 'At the start of your turn, gain {p} Block.', p: 4, pup: 6 },
  { id: 'frostbite', name: 'Frostbite',    suit: 'tide', type: 'Attack', rarity: 'common', cost: 1, fx: { dmg: 5, vuln: 1 }, up: { dmg: 8, vuln: 2 }, text: 'Deal {dmg} damage. Apply {vuln} Vulnerable.' },
  // ---- thorn ----
  { id: 'vinelash', name: 'Vine Lash',     suit: 'thorn', type: 'Attack', rarity: 'common', cost: 1, fx: { dmg: 7, vuln: 1 }, up: { dmg: 10, vuln: 2 }, text: 'Deal {dmg} damage. Apply {vuln} Vulnerable.' },
  { id: 'bramble',  name: 'Bramble Armor', suit: 'thorn', type: 'Skill', rarity: 'common', cost: 1, fx: { block: 6, thorns: 3 }, up: { block: 8, thorns: 5 }, text: 'Gain {block} Block and {thorns} Thorns.' },
  { id: 'seedbomb', name: 'Seed Bomb',     suit: 'thorn', type: 'Attack', rarity: 'common', cost: 0, fx: { dmg: 5, exhaust: true }, up: { dmg: 8 }, text: 'Deal {dmg} damage. Exhaust.' },
  { id: 'nightshade', name: 'Nightshade',  suit: 'thorn', type: 'Attack', rarity: 'uncommon', cost: 1, fx: { dmg: 4, burn: 3, weak: 1 }, up: { dmg: 6, burn: 4, weak: 2 }, text: 'Deal {dmg} damage. Apply {burn} Burn and {weak} Weak.' },
  { id: 'overgrowth', name: 'Overgrowth',  suit: 'thorn', type: 'Power', rarity: 'uncommon', cost: 1, fx: { strength: 2 }, up: { strength: 3 }, text: 'Gain {strength} Strength.' },
  { id: 'thorncrown', name: 'Thorn Crown', suit: 'thorn', type: 'Power', rarity: 'rare', cost: 2, fx: { power: 'thorncrown' }, up: { power: 'thorncrown2' }, text: 'Whenever you gain Block, gain {p} Thorns.', p: 2, pup: 3 },
  { id: 'strangle', name: 'Strangle Vines', suit: 'thorn', type: 'Attack', rarity: 'uncommon', cost: 2, fx: { dmg: 10, weak: 2, vuln: 1 }, up: { dmg: 14, weak: 3 }, text: 'Deal {dmg} damage. Apply {weak} Weak and {vuln} Vulnerable.' },
  // ---- prism ----
  { id: 'sigil',    name: 'Trinity Sigil', suit: 'prism', type: 'Skill', rarity: 'rare', cost: 1, fx: { draw: 2, trinityBonus: true }, up: { draw: 3 }, text: 'Draw {draw} cards. Counts as EVERY suit for Trinity.' },
  { id: 'prismblade', name: 'Prism Blade', suit: 'prism', type: 'Attack', rarity: 'rare', cost: 2, fx: { dmg: 9, block: 6, burn: 2 }, up: { dmg: 13, block: 9 }, text: 'Deal {dmg} damage. Gain {block} Block. Apply {burn} Burn. Counts as every suit.' },
  { id: 'lantern',  name: 'Lantern Flare', suit: 'prism', type: 'Skill', rarity: 'uncommon', cost: 1, fx: { block: 5, draw: 1, heal: 2 }, up: { block: 8, heal: 4 }, text: 'Gain {block} Block. Draw {draw} card. Heal {heal} HP.' },
  // ---- v3 expansion: chain builders ----
  { id: 'backdraft', name: 'Backdraft',    suit: 'ember', type: 'Attack', rarity: 'uncommon', cost: 2, fx: { dmg: 8, draw: 1, burn: 2 }, up: { dmg: 11, burn: 3 }, text: 'Deal {dmg} damage. Draw {draw} card. Apply {burn} Burn.' },
  { id: 'phoenix',   name: 'Phoenix Dive', suit: 'ember', type: 'Attack', rarity: 'rare', cost: 2, fx: { dmg: 14, heal: 4, exhaust: true }, up: { dmg: 19, heal: 6 }, text: 'Deal {dmg} damage. Heal {heal} HP. Exhaust.' },
  { id: 'riptide',   name: 'Riptide',      suit: 'tide',  type: 'Attack', rarity: 'uncommon', cost: 1, fx: { dmg: 7, block: 5 }, up: { dmg: 10, block: 8 }, text: 'Deal {dmg} damage. Gain {block} Block.' },
  { id: 'kelpsnare', name: 'Kelp Snare',   suit: 'tide',  type: 'Skill',  rarity: 'common', cost: 1, fx: { block: 5, weak: 2 }, up: { block: 8, weak: 3 }, text: 'Gain {block} Block. Apply {weak} Weak.' },
  { id: 'bloomguard', name: 'Bloomguard',  suit: 'thorn', type: 'Skill',  rarity: 'rare', cost: 2, fx: { block: 14, thorns: 4, draw: 1 }, up: { block: 18, thorns: 6 }, text: 'Gain {block} Block and {thorns} Thorns. Draw {draw} card.' },
  { id: 'sunspike',  name: 'Sunspike',     suit: 'prism', type: 'Attack', rarity: 'uncommon', cost: 2, fx: { dmg: 12, heal: 3 }, up: { dmg: 16, heal: 5 }, text: 'Deal {dmg} damage. Heal {heal} HP. Counts as every suit.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export function cardFx(card, upgraded) {
  return upgraded ? { ...card.fx, ...(card.up || {}) } : { ...card.fx };
}
export function cardText(card, upgraded) {
  const fx = cardFx(card, upgraded);
  return card.text.replace(/\{(\w+)\}/g, (_, k) => {
    if (k === 'p') return String(upgraded ? card.pup : card.p);
    return String(fx[k] ?? '');
  });
}

export const STARTER_DECK = ['slash', 'slash', 'slash', 'slash', 'guard', 'guard', 'guard', 'guard', 'jab', 'spark'];

// Enemy intent patterns cycle. kind: atk | atkMulti | block | buff | debuff | charge | heal
export const ENEMIES = {
  imp:      { name: 'Cinder Imp',     hp: 34,  art: 'imp',    scale: 0.82, pattern: [{ kind: 'atk', v: 7 }, { kind: 'atk', v: 9 }, { kind: 'debuff', weak: 1, label: 'Hex' }] },
  hound:    { name: 'Ash Hound',      hp: 42,  art: 'hound',  scale: 0.9,  pattern: [{ kind: 'atkMulti', v: 4, hits: 2 }, { kind: 'atk', v: 11 }, { kind: 'buff', str: 2, label: 'Snarl' }] },
  boar:     { name: 'Thornback Boar', hp: 56,  art: 'boar',   scale: 1.0,  pattern: [{ kind: 'charge', label: 'Pawing…' }, { kind: 'atk', v: 18 }, { kind: 'block', v: 10 }] },
  wraith:   { name: 'Tide Wraith',    hp: 48,  art: 'wraith', scale: 0.95, pattern: [{ kind: 'atk', v: 8, vuln: 1 }, { kind: 'debuff', weak: 2, label: 'Drown' }, { kind: 'atk', v: 13 }] },
  bat:      { name: 'Gloom Bat',      hp: 28,  art: 'bat',    scale: 0.7,  pattern: [{ kind: 'atk', v: 6 }, { kind: 'atkMulti', v: 3, hits: 3 }] },
  witch:    { name: 'Thorn Witch',    hp: 64,  art: 'witch',  scale: 1.0,  pattern: [{ kind: 'debuff', weak: 1, vuln: 1, label: 'Curse' }, { kind: 'atk', v: 12 }, { kind: 'heal', v: 8, label: 'Brew' }, { kind: 'atk', v: 15 }] },
  knight:   { name: 'Ember Knight',   hp: 92,  art: 'knight', scale: 1.12, elite: true, pattern: [{ kind: 'atk', v: 13 }, { kind: 'block', v: 14, str: 1, label: 'Raise Shield' }, { kind: 'atkMulti', v: 6, hits: 2 }, { kind: 'atk', v: 17 }] },
  golem:    { name: 'Magma Golem',    hp: 118, art: 'golem',  scale: 1.2,  elite: true, pattern: [{ kind: 'charge', label: 'Rumbling…' }, { kind: 'atk', v: 24 }, { kind: 'block', v: 16 }, { kind: 'atk', v: 14 }] },
  warden:   { name: 'THE EMBER WARDEN', hp: 185, art: 'warden', scale: 1.38, boss: true, pattern: [{ kind: 'atk', v: 15 }, { kind: 'debuff', weak: 2, label: 'Ashen Gaze' }, { kind: 'atkMulti', v: 7, hits: 3 }, { kind: 'buff', str: 3, label: 'Stoke' }, { kind: 'charge', label: 'Gathering flame…' }, { kind: 'atk', v: 30 }] },
};

export const RELICS = [
  { id: 'coalheart', name: 'Coal Heart',   icon: 'heart', desc: 'Heal 4 HP after every battle.' },
  { id: 'brasskey',  name: 'Brass Key',    icon: 'key',   desc: 'Gain 25 extra gold from battles.' },
  { id: 'tidepearl', name: 'Tide Pearl',   icon: 'pearl', desc: 'Start each battle with 8 Block.' },
  { id: 'emberfang', name: 'Ember Fang',   icon: 'fang',  desc: 'Enemies start each battle with 3 Burn.' },
  { id: 'thornring', name: 'Thorn Ring',   icon: 'ring',  desc: 'Start each battle with 3 Thorns.' },
  { id: 'prismshard', name: 'Prism Shard', icon: 'shard', desc: 'Trinity also deals 8 damage to ALL enemies.' },
  { id: 'lanternoil', name: 'Lantern Oil', icon: 'oil',   desc: 'Draw 1 extra card on turn 1.' },
  { id: 'ironboots', name: 'Iron Boots',   icon: 'boots', desc: '+12 Max HP. Heal 12 now.' },
];

export const EVENTS = [
  { id: 'shrine', title: 'A Drowned Shrine', body: 'A stone lantern still burns under black water. Something glints below.', choices: [
    { label: 'Reach in (-6 HP, gain a relic)', act: 'shrineRelic' },
    { label: 'Pray (heal 12 HP)', act: 'shrineHeal' },
    { label: 'Leave it be', act: 'leave' } ] },
  { id: 'peddler', title: 'The Ash Peddler', body: '"Cards for coin, coin for cards. The spire provides, friend."', choices: [
    { label: 'Buy a mystery card (40 gold)', act: 'peddlerCard' },
    { label: 'Sell a memory (+60 gold, lose 4 Max HP)', act: 'peddlerSell' },
    { label: 'Walk on', act: 'leave' } ] },
  { id: 'forge', title: 'A Cold Forge', body: 'The bellows still work. One card could be reforged brighter.', choices: [
    { label: 'Reforge a random card (upgrade it)', act: 'forgeUpgrade' },
    { label: 'Melt a card down (remove a random card)', act: 'forgeRemove' },
    { label: 'Leave the forge cold', act: 'leave' } ] },
];

export const DIFFICULTIES = [
  { id: 'story', name: 'STORY', desc: 'Enemy HP -20%, damage -2. Learn the spire.', hpMul: 0.8, dmgAdd: -2, scoreMul: 0.7 },
  { id: 'normal', name: 'NORMAL', desc: 'The climb as intended.', hpMul: 1, dmgAdd: 0, scoreMul: 1 },
  { id: 'ember', name: 'EMBER+', desc: 'Enemy HP +25%, damage +3. Score x1.6.', hpMul: 1.25, dmgAdd: 3, scoreMul: 1.6 },
];
