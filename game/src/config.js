// Inkbound Ascent — all tuning in one place: cards, foes, charms, the tower.
// A card is data; engine.js interprets the fields. Fields: cost, kind
// (attack/skill/power), dmg (per hit), hits, block, draw, energy, ink
// (poison), vuln, weak, str, heal, exhaust, retainBlock, blockDmg (damage
// equal to current block), all (hits every foe), plus{} = upgraded values.

export const VIEW = { w: 1280, h: 720 };
export const FLOORS = 12; // floor 12 is the boss
export const PLAYER = { hp: 72, energy: 3, draw: 5 };

export const CARDS = {
  // starter deck
  slash:    { name: 'Ink Slash', cost: 1, kind: 'attack', dmg: 6, text: 'Deal 6 damage.', plus: { dmg: 9, text: 'Deal 9 damage.' } },
  guard:    { name: 'Paper Guard', cost: 1, kind: 'skill', block: 5, text: 'Gain 5 Block.', plus: { block: 8, text: 'Gain 8 Block.' } },
  jab:      { name: 'Quill Jab', cost: 0, kind: 'attack', dmg: 3, text: 'Deal 3 damage.', plus: { dmg: 5, text: 'Deal 5 damage.' } },
  // ink (poison) line — ink ticks at the start of the foe's turn, then fades by 1
  blot:     { name: 'Ink Blot', cost: 1, kind: 'skill', ink: 4, text: 'Apply 4 Ink.', plus: { ink: 6, text: 'Apply 6 Ink.' } },
  splatter: { name: 'Splatter', cost: 1, kind: 'attack', dmg: 4, ink: 2, all: true, text: 'Deal 4 damage and apply 2 Ink to ALL foes.', plus: { dmg: 6, ink: 3, text: 'Deal 6 damage and apply 3 Ink to ALL foes.' } },
  dissolve: { name: 'Dissolve', cost: 2, kind: 'attack', dmg: 8, inkDouble: true, text: 'Deal 8 damage. Double the target\'s Ink.', plus: { dmg: 11, text: 'Deal 11 damage. Double the target\'s Ink.' } },
  seep:     { name: 'Slow Seep', cost: 1, kind: 'power', power: 'seep', text: 'Power: at the start of your turn, apply 2 Ink to ALL foes.', plus: { text: 'Power: at the start of your turn, apply 3 Ink to ALL foes.', powerN: 3 } },
  // block line — block is also a weapon
  wall:     { name: 'Folded Wall', cost: 2, kind: 'skill', block: 12, text: 'Gain 12 Block.', plus: { block: 16, text: 'Gain 16 Block.' } },
  riposte:  { name: 'Riposte', cost: 1, kind: 'attack', blockDmg: true, text: 'Deal damage equal to your Block.', plus: { cost: 0, text: 'Deal damage equal to your Block.' } },
  brace:    { name: 'Brace', cost: 1, kind: 'skill', block: 6, retainBlock: true, text: 'Gain 6 Block. Your Block does not fade next turn.', plus: { block: 9, text: 'Gain 9 Block. Your Block does not fade next turn.' } },
  aegis:    { name: 'Aegis Script', cost: 2, kind: 'power', power: 'aegis', text: 'Power: at the start of your turn, gain 4 Block.', plus: { text: 'Power: at the start of your turn, gain 6 Block.', powerN: 6 } },
  // strength / multi-hit line
  hone:     { name: 'Hone Edge', cost: 1, kind: 'power', str: 2, text: 'Gain 2 Strength.', plus: { str: 3, text: 'Gain 3 Strength.' } },
  flurry:   { name: 'Flurry', cost: 1, kind: 'attack', dmg: 3, hits: 3, text: 'Deal 3 damage 3 times.', plus: { dmg: 4, text: 'Deal 4 damage 3 times.' } },
  cleave:   { name: 'Cleave', cost: 2, kind: 'attack', dmg: 9, all: true, text: 'Deal 9 damage to ALL foes.', plus: { dmg: 12, text: 'Deal 12 damage to ALL foes.' } },
  heavy:    { name: 'Falling Tome', cost: 2, kind: 'attack', dmg: 16, text: 'Deal 16 damage.', plus: { dmg: 21, text: 'Deal 21 damage.' } },
  // tempo / control
  sketch:   { name: 'Quick Sketch', cost: 0, kind: 'skill', draw: 2, exhaust: true, text: 'Draw 2 cards. Exhaust.', plus: { draw: 3, text: 'Draw 3 cards. Exhaust.' } },
  surge:    { name: 'Surge', cost: 0, kind: 'skill', energy: 2, exhaust: true, text: 'Gain 2 Energy. Exhaust.', plus: { energy: 3, text: 'Gain 3 Energy. Exhaust.' } },
  expose:   { name: 'Expose', cost: 1, kind: 'skill', vuln: 2, text: 'Apply 2 Vulnerable (takes +50% damage).', plus: { vuln: 3, text: 'Apply 3 Vulnerable (takes +50% damage).' } },
  dampen:   { name: 'Dampen', cost: 1, kind: 'skill', weak: 2, block: 4, text: 'Apply 2 Weak (deals -25% damage). Gain 4 Block.', plus: { weak: 3, block: 6, text: 'Apply 3 Weak (deals -25% damage). Gain 6 Block.' } },
  siphon:   { name: 'Siphon Ink', cost: 1, kind: 'attack', dmg: 5, draw: 1, text: 'Deal 5 damage. Draw 1 card.', plus: { dmg: 8, text: 'Deal 8 damage. Draw 1 card.' } },
  mend:     { name: 'Mend Page', cost: 1, kind: 'skill', heal: 6, exhaust: true, text: 'Heal 6 HP. Exhaust.', plus: { heal: 10, text: 'Heal 10 HP. Exhaust.' } },
  gamble:   { name: 'Bold Draft', cost: 1, kind: 'skill', draw: 3, energy: 1, text: 'Draw 3 cards. Gain 1 Energy.', plus: { cost: 0, text: 'Draw 3 cards. Gain 1 Energy.' } },
  finisher: { name: 'Final Draft', cost: 3, kind: 'attack', dmg: 24, exhaust: true, text: 'Deal 24 damage. Exhaust.', plus: { dmg: 32, text: 'Deal 32 damage. Exhaust.' } },
  ward:     { name: 'Ward Sigil', cost: 1, kind: 'skill', block: 7, draw: 1, text: 'Gain 7 Block. Draw 1 card.', plus: { block: 10, text: 'Gain 10 Block. Draw 1 card.' } },
};

export const STARTER_DECK = ['slash', 'slash', 'slash', 'slash', 'guard', 'guard', 'guard', 'guard', 'jab', 'blot'];
export const REWARD_POOL = Object.keys(CARDS).filter((id) => !['slash', 'guard'].includes(id));
export const RARE = new Set(['finisher', 'seep', 'aegis', 'dissolve', 'gamble']);

// Foes: hp range, a looping intent pattern. Intent kinds: atk (dmg x hits),
// block, buff (+str), debuff (weak/vuln on you), inkYou. shape picks the
// drawing in render.js; hue is its ink colour.
export const FOES = {
  mite:   { name: 'Paper Mite', hp: [14, 18], shape: 'mite', hue: '#c98a4b', moves: [{ k: 'atk', d: 5 }, { k: 'atk', d: 4, hits: 2 }] },
  blotling: { name: 'Blotling', hp: [18, 24], shape: 'blob', hue: '#5b7fb8', moves: [{ k: 'atk', d: 6 }, { k: 'block', n: 7 }, { k: 'atk', d: 8 }] },
  folder: { name: 'Folder', hp: [24, 30], shape: 'fold', hue: '#7fae7a', moves: [{ k: 'block', n: 9 }, { k: 'atk', d: 9 }, { k: 'buff', n: 2 }] },
  smudge: { name: 'Smudge', hp: [20, 26], shape: 'blob', hue: '#9a7bb8', moves: [{ k: 'debuff', weak: 1 }, { k: 'atk', d: 7 }, { k: 'atk', d: 5, hits: 2 }] },
  quill:  { name: 'Rogue Quill', hp: [26, 32], shape: 'quill', hue: '#b85b6e', moves: [{ k: 'atk', d: 4, hits: 3 }, { k: 'atk', d: 11 }] },
  warden: { name: 'Shelf Warden', hp: [38, 46], shape: 'fold', hue: '#4b8a8f', moves: [{ k: 'atk', d: 10 }, { k: 'block', n: 12 }, { k: 'atk', d: 7, hits: 2 }, { k: 'buff', n: 2 }] },
  moth:   { name: 'Index Moth', hp: [30, 38], shape: 'moth', hue: '#c2a15c', moves: [{ k: 'debuff', vuln: 1 }, { k: 'atk', d: 12 }, { k: 'block', n: 8 }] },
  // elites
  binder: { name: 'The Binder', hp: [68, 76], shape: 'fold', hue: '#a03d3d', elite: true, moves: [{ k: 'atk', d: 12 }, { k: 'buff', n: 3 }, { k: 'atk', d: 6, hits: 3 }, { k: 'block', n: 14 }] },
  widow:  { name: 'Ink Widow', hp: [58, 66], shape: 'moth', hue: '#3d3d6e', elite: true, moves: [{ k: 'debuff', weak: 2 }, { k: 'atk', d: 9, hits: 2 }, { k: 'atk', d: 16 }, { k: 'block', n: 10 }] },
  // boss: below half HP the pattern tightens (phase 2)
  archivist: { name: 'The Archivist', hp: [150, 150], shape: 'archivist', hue: '#2e2a4a', boss: true,
    moves: [{ k: 'atk', d: 13 }, { k: 'debuff', vuln: 1, weak: 1 }, { k: 'atk', d: 7, hits: 3 }, { k: 'block', n: 16 }, { k: 'buff', n: 2 }],
    moves2: [{ k: 'atk', d: 16 }, { k: 'atk', d: 8, hits: 3 }, { k: 'buff', n: 2 }, { k: 'atk', d: 20 }] },
};

export const CHARMS = {
  nib:    { name: 'Brass Nib', text: 'Start each combat with 1 Strength.' },
  well:   { name: 'Deep Inkwell', text: 'Draw 1 extra card on turn 1 of each combat.' },
  cover:  { name: 'Leather Cover', text: 'Start each combat with 8 Block.' },
  ribbon: { name: 'Red Ribbon', text: 'Heal 4 HP after each combat.' },
  lens:   { name: 'Reading Lens', text: 'Card rewards offer 4 cards instead of 3.' },
  stamp:  { name: 'Wax Stamp', text: 'Elites and the boss take 2 Vulnerable at combat start.' },
  quiver: { name: 'Quill Quiver', text: 'The first Attack each combat costs 0.' },
  heart:  { name: 'Pressed Flower', text: '+12 Max HP (and heal 12).' },
};

export const EVENTS = [
  { id: 'fountain', title: 'A Fountain of Ink', body: 'Black water, perfectly still. Your reflection is holding a card you do not own.',
    choices: [
      { label: 'Drink deep — heal 14 HP', fx: { heal: 14 } },
      { label: 'Dip your deck — upgrade a random card, lose 6 HP', fx: { upgradeRandom: true, hurt: 6 } },
    ] },
  { id: 'scribe', title: 'The Retired Scribe', body: '“I can cross out one of your mistakes,” she says, “for a price.”',
    choices: [
      { label: 'Pay 40 gold — remove a random basic card', fx: { gold: -40, removeBasic: true } },
      { label: 'Ask for a lesson — gain a random card', fx: { gainCard: true } },
      { label: 'Walk on', fx: {} },
    ] },
  { id: 'altar', title: 'Altar of Margins', body: 'Notes crowd the stone. Something in the margin is watching back.',
    choices: [
      { label: 'Offer blood — lose 8 HP, gain a charm', fx: { hurt: 8, charm: true } },
      { label: 'Copy the notes — gain 50 gold', fx: { gold: 50 } },
    ] },
  { id: 'press', title: 'The Old Press', body: 'It still turns. One more page could come out stronger — or torn.',
    choices: [
      { label: 'Print — upgrade 2 random cards', fx: { upgradeRandom: 2 } },
      { label: 'Rest in the warm room — heal 10 HP', fx: { heal: 10 } },
    ] },
];

export const NODE_LABEL = { battle: 'Battle', elite: 'Elite', rest: 'Rest', event: '? Event', treasure: 'Treasure', shop: 'Shop', boss: 'The Archivist' };
export const NODE_GLYPH = { battle: 'X', elite: 'E', rest: 'R', event: '?', treasure: 'T', shop: '$', boss: 'B' };
