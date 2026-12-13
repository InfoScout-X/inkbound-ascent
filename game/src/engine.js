// Inkbound Ascent rules engine: map, combat, rewards, events, autopilot.
// Pure state transitions, no DOM — render.js draws, input.js dispatches,
// and the Node test drives this same code through whole seeded runs.

import { CARDS, CHARMS, EVENTS, FLOORS, FOES, PLAYER, RARE, REWARD_POOL, STARTER_DECK } from './config.js';
import { makeRng } from './random.js';

let uid = 1;
const inst = (id, up = false) => ({ id, up, uid: uid++ });
export const cardDef = (c) => (c.up ? { ...CARDS[c.id], ...CARDS[c.id].plus } : CARDS[c.id]);
const has = (run, charm) => run.charms.includes(charm);

function log(run, line) {
  run.log.push(line);
  if (run.log.length > 40) run.log.shift();
}
function fx(run, x, y, text, color) {
  run.fx.push({ x, y, text, color, born: performance.now() });
  if (run.fx.length > 24) run.fx.shift();
}

// ---------- map ----------
function nodeType(rng, row) {
  if (row === 0) return 'battle';
  if (row === FLOORS - 1) return 'boss';
  if (row === FLOORS - 2) return 'rest';
  if (row === 5) return rng.pick(['treasure', 'event', 'battle']);
  const roll = rng.next();
  if (row >= 3 && roll < 0.15) return 'elite';
  if (roll < 0.31) return 'event';
  if (roll < 0.42 && row > 1) return 'shop';
  if (roll < 0.50 && row > 2) return 'rest';
  return 'battle';
}

export function makeMap(rng) {
  const rows = [];
  for (let row = 0; row < FLOORS; row++) {
    const cols = row === FLOORS - 1 ? [1] : [0, 1, 2];
    rows.push(cols.map((col) => ({ row, col, type: nodeType(rng, row), next: [] })));
  }
  for (let row = 0; row < FLOORS - 1; row++) {
    for (const node of rows[row]) {
      const targets = rows[row + 1].filter((n) => Math.abs(n.col - node.col) <= 1);
      node.next = targets.filter((n) => n.col === node.col || rng.chance(0.55)).map((n) => n.col);
      if (!node.next.length) node.next = [targets[0].col];
    }
    // no orphan rooms: every room above must be reachable from below
    for (const above of rows[row + 1]) {
      if (!rows[row].some((n) => n.next.includes(above.col))) {
        const below = rows[row].reduce((a, b) => (Math.abs(b.col - above.col) < Math.abs(a.col - above.col) ? b : a));
        below.next.push(above.col);
      }
    }
  }
  return rows;
}

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng, screen: 'title', overlay: null,
    hp: PLAYER.hp, maxHp: PLAYER.hp, gold: 60,
    deck: STARTER_DECK.map((id) => inst(id)),
    charms: [], map: makeMap(rng), pos: null, visited: [],
    combat: null, reward: null, event: null, treasure: null,
    log: [], fx: [], stats: { kills: 0, turns: 0, cards: 0, floors: 0 },
    message: '',
  };
}

export function startRun(run) {
  run.screen = 'map';
  log(run, 'The tower of paper opens. Choose a room on floor 1.');
}

export function availableNodes(run) {
  if (!run.pos) return run.map[0];
  const here = run.map[run.pos.row].find((n) => n.col === run.pos.col);
  return run.map[run.pos.row + 1].filter((n) => here.next.includes(n.col));
}

export function chooseNode(run, node) {
  run.pos = { row: node.row, col: node.col };
  run.visited.push(`${node.row}:${node.col}`);
  run.stats.floors = node.row + 1;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') startCombat(run, node.type);
  else if (node.type === 'rest') run.screen = 'rest';
  else if (node.type === 'shop') {
    const cards = [];
    while (cards.length < 3) {
      const id = run.rng.pick(REWARD_POOL);
      if (!cards.includes(id)) cards.push(id);
    }
    run.shop = [
      ...cards.map((id) => ({ kind: 'card', id, price: RARE.has(id) ? 85 : 50, sold: false })),
      { kind: 'remove', price: 75, sold: false },
      { kind: 'charm', price: 120, sold: false },
    ];
    run.screen = 'shop';
  }
  else if (node.type === 'treasure') {
    run.treasure = gainCharm(run);
    run.screen = 'treasure';
  } else {
    run.event = run.rng.pick(EVENTS);
    run.screen = 'event';
  }
}

function gainCharm(run) {
  const pool = Object.keys(CHARMS).filter((id) => !run.charms.includes(id));
  if (!pool.length) { run.gold += 75; return null; }
  const id = run.rng.pick(pool);
  run.charms.push(id);
  if (id === 'heart') { run.maxHp += 12; run.hp = Math.min(run.maxHp, run.hp + 12); }
  log(run, `Charm gained: ${CHARMS[id].name}.`);
  return id;
}

// ---------- combat ----------
function encounter(run, type) {
  const row = run.pos.row;
  if (type === 'boss') return ['archivist'];
  if (type === 'elite') return [run.rng.pick(['binder', 'widow'])];
  const early = ['mite', 'blotling', 'folder'];
  const mid = ['blotling', 'folder', 'smudge', 'quill'];
  const late = ['smudge', 'quill', 'warden', 'moth'];
  const pool = row < 3 ? early : row < 7 ? mid : late;
  const count = row === 0 ? 1 : run.rng.chance(row < 4 ? 0.45 : 0.65) ? 2 : 1;
  return Array.from({ length: count }, () => run.rng.pick(pool));
}

function makeFoe(run, id) {
  const def = FOES[id];
  const hp = run.rng.int(def.hp[0], def.hp[1]) + (def.elite || def.boss ? 0 : Math.floor(run.pos.row / 3));
  return {
    id, name: def.name, shape: def.shape, hue: def.hue, elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, block: 0, str: 0, ink: 0, vuln: 0, weak: 0, moveIdx: run.rng.int(0, def.moves.length - 1),
  };
}

export function foeIntent(foe) {
  const def = FOES[foe.id];
  const moves = foe.boss && foe.hp <= foe.maxHp / 2 ? def.moves2 : def.moves;
  return moves[foe.moveIdx % moves.length];
}

export function intentText(foe) {
  const m = foeIntent(foe);
  if (m.k === 'atk') {
    const each = Math.max(0, Math.floor((m.d + foe.str) * (foe.weak ? 0.75 : 1)));
    return `Attacks ${each}${m.hits ? ` x${m.hits}` : ''}`;
  }
  if (m.k === 'block') return `Blocks ${m.n}`;
  if (m.k === 'buff') return `Gains ${m.n} Strength`;
  const bits = [];
  if (m.weak) bits.push(`${m.weak} Weak`);
  if (m.vuln) bits.push(`${m.vuln} Vulnerable`);
  return `Hexes: ${bits.join(', ')}`;
}

export function incomingDamage(run) {
  if (!run.combat) return 0;
  return run.combat.foes.filter((f) => f.hp > 0).reduce((sum, f) => {
    const m = foeIntent(f);
    if (m.k !== 'atk') return sum;
    const each = Math.max(0, Math.floor((m.d + f.str) * (f.weak ? 0.75 : 1) * (run.combat.vuln ? 1.5 : 1)));
    return sum + each * (m.hits || 1);
  }, 0);
}

function startCombat(run, type) {
  const foes = encounter(run, type).map((id) => makeFoe(run, id));
  if (has(run, 'stamp')) foes.forEach((f) => { if (f.elite || f.boss) f.vuln += 2; });
  run.combat = {
    type, foes, target: 0, turn: 0, energy: PLAYER.energy,
    draw: run.rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhaust: [],
    block: has(run, 'cover') ? 8 : 0, str: has(run, 'nib') ? 1 : 0,
    weak: 0, vuln: 0, powers: {}, retain: false, freeAttackUsed: false,
  };
  run.screen = 'combat';
  log(run, type === 'boss' ? 'The Archivist rises from the final page.' : `Floor ${run.pos.row + 1}: ${foes.map((f) => f.name).join(' and ')}.`);
  beginTurn(run);
}

function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (!c.draw.length) {
      if (!c.discard.length) return;
      c.draw = run.rng.shuffle(c.discard);
      c.discard = [];
      log(run, 'Discard shuffled back into the deck.');
    }
    if (c.hand.length < 10) c.hand.push(c.draw.pop());
  }
}

function beginTurn(run) {
  const c = run.combat;
  c.turn++;
  run.stats.turns++;
  if (!c.retain) c.block = c.turn === 1 ? c.block : 0;
  c.retain = false;
  c.energy = PLAYER.energy;
  if (c.powers.seep) c.foes.filter((f) => f.hp > 0).forEach((f) => { f.ink += c.powers.seep; });
  if (c.powers.aegis) c.block += c.powers.aegis;
  drawCards(run, PLAYER.draw + (c.turn === 1 && has(run, 'well') ? 1 : 0));
  if (!c.foes[c.target] || c.foes[c.target].hp <= 0) c.target = c.foes.findIndex((f) => f.hp > 0);
}

function damageFoe(run, foe, raw, pierce = false) {
  if (foe.hp <= 0) return 0;
  let dmg = Math.max(0, Math.floor(raw * (foe.vuln ? 1.5 : 1)));
  if (!pierce && foe.block > 0) {
    const absorbed = Math.min(foe.block, dmg);
    foe.block -= absorbed;
    dmg -= absorbed;
  }
  foe.hp -= dmg;
  const i = run.combat.foes.indexOf(foe);
  fx(run, 730 + i * 205, 215, dmg > 0 ? `-${dmg}` : 'blocked', dmg > 0 ? '#b7791f' : '#5b7fb8');
  if (foe.hp <= 0) {
    run.stats.kills++;
    log(run, `${foe.name} dissolves into loose pages.`);
    if (run.combat.target === i) run.combat.target = run.combat.foes.findIndex((f) => f.hp > 0);
  }
  return dmg;
}

function damagePlayer(run, raw) {
  const c = run.combat;
  let dmg = Math.max(0, raw);
  const absorbed = Math.min(c.block, dmg);
  c.block -= absorbed;
  dmg -= absorbed;
  run.hp -= dmg;
  fx(run, 205, 275, dmg > 0 ? `-${dmg}` : 'blocked', dmg > 0 ? '#b03a3a' : '#5b7fb8');
  if (run.hp <= 0) {
    run.hp = 0;
    run.screen = 'over';
    log(run, 'Your last page tears. The tower keeps the story.');
  }
  return dmg;
}

export function cardCost(run, card) {
  const def = cardDef(card);
  if (def.kind === 'attack' && has(run, 'quiver') && !run.combat.freeAttackUsed) return 0;
  return def.cost;
}

export function playCard(run, handIdx) {
  const c = run.combat;
  if (!c || run.screen !== 'combat') return false;
  const card = c.hand[handIdx];
  if (!card) return false;
  const def = cardDef(card);
  const cost = cardCost(run, card);
  if (cost > c.energy) { run.message = 'Not enough Energy.'; return false; }
  const alive = c.foes.filter((f) => f.hp > 0);
  const target = c.foes[c.target]?.hp > 0 ? c.foes[c.target] : alive[0];
  c.energy -= cost;
  if (def.kind === 'attack') c.freeAttackUsed = true;
  c.hand.splice(handIdx, 1);
  run.stats.cards++;
  run.message = '';
  const targets = def.all ? alive : target ? [target] : [];
  if (def.dmg || def.blockDmg) {
    const base = def.blockDmg ? c.block : def.dmg + c.str;
    const per = Math.floor(base * (c.weak ? 0.75 : 1));
    for (const foe of targets) for (let h = 0; h < (def.hits || 1); h++) damageFoe(run, foe, per);
  }
  for (const foe of targets) {
    if (def.ink) foe.ink += def.ink;
    if (def.inkDouble) foe.ink *= 2;
    if (def.vuln) foe.vuln += def.vuln;
    if (def.weak) foe.weak += def.weak;
  }
  if (def.block) c.block += def.block;
  if (def.retainBlock) c.retain = true;
  if (def.str) c.str += def.str;
  if (def.power) c.powers[def.power] = def.powerN || (def.power === 'seep' ? 2 : 4);
  if (def.energy) c.energy += def.energy;
  if (def.heal) run.hp = Math.min(run.maxHp, run.hp + def.heal);
  if (def.draw) drawCards(run, def.draw);
  (def.exhaust || def.kind === 'power' ? c.exhaust : c.discard).push(card);
  log(run, `Played ${def.name}${targets.length && def.kind === 'attack' ? ` on ${targets.map((f) => f.name).join(', ')}` : ''}.`);
  if (c.foes.every((f) => f.hp <= 0)) winCombat(run);
  return true;
}

export function endTurn(run) {
  const c = run.combat;
  if (!c || run.screen !== 'combat') return;
  c.discard.push(...c.hand);
  c.hand = [];
  for (const foe of c.foes) {
    if (foe.hp <= 0 || run.screen !== 'combat') continue;
    if (foe.ink > 0) {
      damageFoe(run, foe, foe.ink, true);
      foe.ink = Math.max(0, foe.ink - 1);
      if (foe.hp <= 0) continue;
    }
    const m = foeIntent(foe);
    if (m.k === 'atk') {
      const each = Math.floor((m.d + foe.str) * (foe.weak ? 0.75 : 1) * (c.vuln ? 1.5 : 1));
      for (let h = 0; h < (m.hits || 1); h++) damagePlayer(run, each);
      log(run, `${foe.name} hits for ${each}${m.hits ? ` x${m.hits}` : ''}.`);
    } else if (m.k === 'block') { foe.block += m.n; log(run, `${foe.name} blocks ${m.n}.`); }
    else if (m.k === 'buff') { foe.str += m.n; log(run, `${foe.name} gains ${m.n} Strength.`); }
    else {
      if (m.weak) c.weak += m.weak;
      if (m.vuln) c.vuln += m.vuln;
      log(run, `${foe.name} hexes you (${intentText(foe)}).`);
    }
    foe.moveIdx++;
    if (foe.vuln) foe.vuln--;
    if (foe.weak) foe.weak--;
  }
  if (run.screen !== 'combat') return;
  if (c.foes.every((f) => f.hp <= 0)) { winCombat(run); return; }
  if (c.weak) c.weak--;
  if (c.vuln) c.vuln--;
  beginTurn(run);
}

function winCombat(run) {
  const c = run.combat;
  const gold = c.type === 'boss' ? 0 : run.rng.int(12, 22) + (c.type === 'elite' ? 25 : 0);
  run.gold += gold;
  if (has(run, 'ribbon')) run.hp = Math.min(run.maxHp, run.hp + 4);
  log(run, `Victory. +${gold} gold.`);
  if (c.type === 'boss') { run.screen = 'win'; return; }
  const n = has(run, 'lens') ? 4 : 3;
  const choices = [];
  while (choices.length < n) {
    const id = run.rng.pick(REWARD_POOL);
    if (!choices.includes(id)) choices.push(id);
  }
  run.reward = { choices, gold, charm: c.type === 'elite' ? gainCharm(run) : null };
  run.screen = 'reward';
}

export function pickReward(run, idx) {
  if (idx >= 0 && run.reward?.choices[idx]) {
    run.deck.push(inst(run.reward.choices[idx]));
    log(run, `Added ${CARDS[run.reward.choices[idx]].name} to the deck (${run.deck.length} cards).`);
  } else log(run, 'Skipped the card reward.');
  run.reward = null;
  run.combat = null;
  run.screen = 'map';
}

// ---------- rest / event / treasure ----------
export function restHeal(run) {
  const n = Math.floor(run.maxHp * 0.3);
  run.hp = Math.min(run.maxHp, run.hp + n);
  log(run, `Rested. Healed ${n} HP.`);
  run.screen = 'map';
}
export function restUpgrade(run, deckIdx) {
  const card = run.deck[deckIdx];
  if (!card || card.up) return false;
  card.up = true;
  log(run, `Upgraded ${CARDS[card.id].name}.`);
  run.screen = 'map';
  return true;
}
export function continueTreasure(run) { run.treasure = null; run.screen = 'map'; }

export function buyShop(run, idx) {
  const offer = run.shop?.[idx];
  if (!offer || offer.sold) return false;
  if (run.gold < offer.price) { run.message = 'Not enough gold.'; return false; }
  run.gold -= offer.price;
  offer.sold = true;
  run.message = '';
  if (offer.kind === 'card') { run.deck.push(inst(offer.id)); log(run, `Bought ${CARDS[offer.id].name}.`); }
  if (offer.kind === 'remove') {
    const i = run.deck.findIndex((c) => ['slash', 'guard', 'jab'].includes(c.id) && !c.up);
    if (i >= 0) log(run, `Removed ${CARDS[run.deck.splice(i, 1)[0].id].name} from the deck.`);
    else { run.gold += offer.price; offer.sold = false; run.message = 'No basic card to remove.'; return false; }
  }
  if (offer.kind === 'charm') { const id = gainCharm(run); if (id) log(run, `Bought the ${CHARMS[id].name}.`); }
  return true;
}
export function leaveShop(run) { run.shop = null; run.screen = 'map'; }

export function eventChoice(run, idx) {
  const choice = run.event?.choices[idx];
  if (!choice) return;
  const fxDef = choice.fx;
  const notes = [];
  if (fxDef.gold) {
    if (fxDef.gold < 0 && run.gold < -fxDef.gold) { run.message = 'Not enough gold.'; return; }
    run.gold += fxDef.gold;
    notes.push(`${fxDef.gold > 0 ? '+' : ''}${fxDef.gold} gold`);
  }
  if (fxDef.heal) { run.hp = Math.min(run.maxHp, run.hp + fxDef.heal); notes.push(`healed ${fxDef.heal}`); }
  if (fxDef.hurt) { run.hp -= fxDef.hurt; notes.push(`lost ${fxDef.hurt} HP`); }
  const upgrades = fxDef.upgradeRandom === true ? 1 : fxDef.upgradeRandom || 0;
  for (let i = 0; i < upgrades; i++) {
    const pool = run.deck.filter((c) => !c.up);
    if (pool.length) { const c = run.rng.pick(pool); c.up = true; notes.push(`upgraded ${CARDS[c.id].name}`); }
  }
  if (fxDef.removeBasic) {
    const i = run.deck.findIndex((c) => ['slash', 'guard', 'jab'].includes(c.id));
    if (i >= 0) notes.push(`removed ${CARDS[run.deck.splice(i, 1)[0].id].name}`);
  }
  if (fxDef.gainCard) { const id = run.rng.pick(REWARD_POOL); run.deck.push(inst(id)); notes.push(`gained ${CARDS[id].name}`); }
  if (fxDef.charm) { const id = gainCharm(run); if (id) notes.push(`gained ${CHARMS[id].name}`); }
  log(run, `${run.event.title}: ${notes.join(', ') || 'nothing happened'}.`);
  run.event = null;
  run.message = '';
  run.screen = run.hp <= 0 ? 'over' : 'map';
  if (run.hp <= 0) run.hp = 0;
}

// ---------- autopilot (tests + screenshot staging; plays the real rules) ----------
function cardScore(run, card) {
  const c = run.combat;
  const def = cardDef(card);
  const incoming = incomingDamage(run);
  const target = c.foes[c.target];
  let s = 0;
  if (def.energy) s += 30;
  if (def.draw) s += 18 + def.draw * 4;
  if (def.power || def.str) s += 26;
  if (def.vuln) s += c.hand.some((h) => cardDef(h).kind === 'attack') ? 22 : 6;
  if (def.ink) s += 8 + def.ink * 2;
  if (def.inkDouble && target) s += target.ink * 3;
  if (def.dmg || def.blockDmg) {
    const base = def.blockDmg ? c.block : def.dmg + c.str;
    s += base * (def.hits || 1) * (def.all ? c.foes.filter((f) => f.hp > 0).length : 1);
    if (target && base * (def.hits || 1) >= target.hp + target.block) s += 40; // lethal
  }
  if (def.block) s += incoming > c.block ? Math.min(def.block, incoming - c.block) * 1.6 : -4;
  if (def.heal) s += run.hp < run.maxHp - 8 ? 14 : -10;
  if (def.weak) s += incoming > 8 ? 12 : 4;
  return s;
}

export function autoStep(run) {
  if (run.screen === 'title') { startRun(run); return; }
  if (run.screen === 'map') {
    const nodes = availableNodes(run);
    const hpFrac = run.hp / run.maxHp;
    const rank = (n) => {
      if (n.type === 'boss') return 0;
      if (n.type === 'rest') return hpFrac < 0.55 ? 90 : 25;
      if (n.type === 'treasure') return 70;
      if (n.type === 'elite') return hpFrac > 0.68 ? 65 : 5;
      if (n.type === 'event') return 38;
      if (n.type === 'shop') return run.gold >= 85 ? 55 : 30;
      return 45;
    };
    chooseNode(run, nodes.reduce((a, b) => (rank(b) > rank(a) ? b : a)));
    return;
  }
  if (run.screen === 'combat') {
    const c = run.combat;
    const alive = c.foes.map((f, i) => [f, i]).filter(([f]) => f.hp > 0);
    c.target = alive.reduce((a, b) => (b[0].hp < a[0].hp ? b : a))[1];
    let best = -1, bestScore = 2;
    c.hand.forEach((card, i) => {
      if (cardCost(run, card) > c.energy) return;
      const s = cardScore(run, card);
      if (s > bestScore) { bestScore = s; best = i; }
    });
    if (best >= 0) playCard(run, best);
    else endTurn(run);
    return;
  }
  if (run.screen === 'reward') {
    const inkCards = run.deck.filter((c) => CARDS[c.id].ink || CARDS[c.id].inkDouble).length;
    const score = (id) => (RARE.has(id) ? 30 : 0) + (CARDS[id].dmg || 0) + (CARDS[id].block || 0)
      + (CARDS[id].ink ? inkCards * 2 : 0) + (CARDS[id].draw ? 8 : 0) - CARDS[id].cost * 3;
    const best = run.reward.choices.reduce((a, b) => (score(b) > score(a) ? b : a));
    pickReward(run, run.reward.choices.indexOf(best));
    return;
  }
  if (run.screen === 'rest') {
    if (run.hp / run.maxHp < 0.6) { restHeal(run); return; }
    const order = ['finisher', 'heavy', 'flurry', 'cleave', 'dissolve', 'wall', 'slash'];
    const idx = run.deck.findIndex((c) => !c.up && order.includes(c.id));
    if (idx >= 0) restUpgrade(run, idx);
    else {
      const any = run.deck.findIndex((c) => !c.up);
      if (any >= 0) restUpgrade(run, any); else restHeal(run);
    }
    return;
  }
  if (run.screen === 'event') {
    const low = run.hp / run.maxHp < 0.45;
    const idx = run.event.choices.findIndex((ch) => (low ? ch.fx.heal : ch.fx.charm || ch.fx.upgradeRandom || ch.fx.gainCard));
    eventChoice(run, idx >= 0 ? idx : run.event.choices.length - 1);
    return;
  }
  if (run.screen === 'treasure') continueTreasure(run);
  if (run.screen === 'shop') {
    const card = run.shop.findIndex((o) => o.kind === 'card' && !o.sold && RARE.has(o.id));
    if (card >= 0 && run.gold >= run.shop[card].price + 20) buyShop(run, card);
    else if (run.gold >= 150) buyShop(run, run.shop.findIndex((o) => o.kind === 'charm' && !o.sold));
    else leaveShop(run);
    if (run.screen === 'shop' && run.shop.every((o) => o.sold)) leaveShop(run);
  }
}

export function autoRun(seed, maxSteps = 4000) {
  const run = newRun(seed);
  let steps = 0;
  while (!['win', 'over'].includes(run.screen) && steps < maxSteps) {
    autoStep(run);
    steps++;
  }
  return { run, steps, won: run.screen === 'win', stalled: steps >= maxSteps };
}
