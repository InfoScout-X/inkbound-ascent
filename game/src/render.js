// Inkbound Ascent renderer: warm paper, ink navy, one accent per card kind.
// draw() paints the whole frame and returns the click hitboxes it laid out,
// so input.js never duplicates layout numbers.

import { CARDS, CHARMS, NODE_GLYPH, NODE_LABEL, PLAYER, RARE } from './config.js';
import { availableNodes, cardCost, cardDef, incomingDamage, intentText } from './engine.js';

const INK = '#23203a';
const PAPER = '#f4efe4';
const PANEL = '#fffdf6';
const LINE = '#d8cfb8';
const MUTED = '#6f6a5c';
const RED = '#b03a3a';
const GOLD = '#b7791f';
const KIND = {
  attack: { fill: '#f7e3e0', edge: '#b03a3a', tag: 'ATTACK' },
  skill: { fill: '#e1ecf7', edge: '#38618c', tag: 'SKILL' },
  power: { fill: '#ece4f5', edge: '#6b4f9e', tag: 'POWER' },
};
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Helvetica Neue", Arial, sans-serif';

let hits = [];
function hit(x, y, w, h, action, data) { hits.push({ x, y, w, h, action, data }); }

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function text(ctx, str, x, y, size, color = INK, font = SANS, align = 'left', weight = '') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`.trim();
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}
function wrap(ctx, str, x, y, maxW, size, color = INK, lh = size * 1.35) {
  ctx.font = `${size}px ${SANS}`;
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) {
      text(ctx, line, x, yy, size, color);
      line = word; yy += lh;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) text(ctx, line, x, yy, size, color);
  return yy;
}
function button(ctx, x, y, w, h, label, action, data, primary = false, sub = '') {
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = primary ? INK : PANEL;
  ctx.fill();
  ctx.strokeStyle = primary ? INK : LINE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + (sub ? -2 : 6), 17, primary ? '#fff' : INK, SANS, 'center', 'bold');
  if (sub) text(ctx, sub, x + w / 2, y + h / 2 + 20, 12.5, primary ? '#cfc9e8' : MUTED, SANS, 'center');
  hit(x, y, w, h, action, data);
}
function bar(ctx, x, y, w, frac, color, h = 12) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = '#e4dcc8';
  ctx.fill();
  if (frac > 0) {
    rr(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}
function badge(ctx, x, y, label, fill, color = '#fff') {
  ctx.font = `bold 12px ${SANS}`;
  const w = ctx.measureText(label).width + 16;
  rr(ctx, x, y, w, 22, 11);
  ctx.fillStyle = fill;
  ctx.fill();
  text(ctx, label, x + w / 2, y + 15, 12, color, SANS, 'center', 'bold');
  return w;
}

// ---------- cards ----------
function cardArt(ctx, def, x, y, w, h) {
  const c = KIND[def.kind];
  rr(ctx, x, y, w, h, 6);
  ctx.fillStyle = '#fffdf6';
  ctx.fill();
  ctx.strokeStyle = LINE;
  ctx.stroke();
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.strokeStyle = c.edge;
  ctx.fillStyle = c.edge;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  if (def.ink || def.inkDouble || def.power === 'seep') { // ink droplet
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.32);
    ctx.bezierCurveTo(w * 0.22, -h * 0.02, w * 0.2, h * 0.3, 0, h * 0.3);
    ctx.bezierCurveTo(-w * 0.2, h * 0.3, -w * 0.22, -h * 0.02, 0, -h * 0.32);
    ctx.fill();
  } else if (def.block || def.power === 'aegis') { // shield
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.34);
    ctx.lineTo(w * 0.26, -h * 0.2);
    ctx.lineTo(w * 0.26, h * 0.08);
    ctx.quadraticCurveTo(w * 0.26, h * 0.3, 0, h * 0.38);
    ctx.quadraticCurveTo(-w * 0.26, h * 0.3, -w * 0.26, h * 0.08);
    ctx.lineTo(-w * 0.26, -h * 0.2);
    ctx.closePath();
    ctx.stroke();
  } else if (def.kind === 'attack') { // crossed slashes
    for (const dx of [-w * 0.14, w * 0.02, w * 0.18]) {
      ctx.beginPath();
      ctx.moveTo(dx - w * 0.1, h * 0.3);
      ctx.lineTo(dx + w * 0.12, -h * 0.32);
      ctx.stroke();
    }
  } else if (def.heal) { // cross
    ctx.fillRect(-4, -h * 0.3, 8, h * 0.6);
    ctx.fillRect(-w * 0.2, -4, w * 0.4, 8);
  } else { // star / spark
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 ? h * 0.14 : h * 0.36;
      ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const def = cardDef(card);
  const c = KIND[def.kind];
  ctx.save();
  if (opts.lift) y -= 14;
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = c.fill;
  ctx.fill();
  ctx.strokeStyle = opts.glow ? GOLD : c.edge;
  ctx.lineWidth = opts.glow ? 3.5 : 2;
  ctx.stroke();
  // cost orb
  ctx.beginPath();
  ctx.arc(x + 20, y + 20, 15, 0, Math.PI * 2);
  ctx.fillStyle = opts.unaffordable ? '#a49d8c' : INK;
  ctx.fill();
  text(ctx, String(opts.cost ?? def.cost), x + 20, y + 27, 19, '#fff', SANS, 'center', 'bold');
  text(ctx, def.name + (card.up ? ' +' : ''), x + w / 2 + 12, y + 27, w > 170 ? 17 : w > 140 ? 15.5 : 13.5, INK, SERIF, 'center', 'bold');
  cardArt(ctx, def, x + 12, y + 40, w - 24, h * 0.34);
  text(ctx, c.tag + (RARE.has(card.id) ? ' · RARE' : ''), x + w / 2, y + 40 + h * 0.34 + 20, 11, c.edge, SANS, 'center', 'bold');
  wrap(ctx, def.text, x + 13, y + 40 + h * 0.34 + 42, w - 26, w > 140 ? 13.5 : 12, '#3a3752', 17);
  if (opts.key) text(ctx, opts.key, x + w - 14, y + h - 10, 12, MUTED, SANS, 'right', 'bold');
  ctx.restore();
  return { x, y: opts.lift ? y - 14 : y, w, h };
}

// ---------- figures ----------
function drawPlayer(ctx, x, y, now) {
  const bob = Math.sin(now / 700) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = '#2e4a6b'; // cloak
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.quadraticCurveTo(46, -30, 52, 92);
  ctx.lineTo(-52, 92);
  ctx.quadraticCurveTo(-46, -30, 0, -78);
  ctx.fill();
  ctx.fillStyle = '#e8c39a'; // face
  ctx.beginPath(); ctx.arc(0, -62, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = INK; // hat
  ctx.beginPath(); ctx.ellipse(0, -82, 42, 10, -0.08, 0, Math.PI * 2); ctx.fill();
  rr(ctx, -24, -122, 48, 44, 8); ctx.fill();
  ctx.fillStyle = INK; // eyes
  for (const dx of [-9, 9]) { ctx.beginPath(); ctx.arc(dx, -62, 3, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#fffdf6'; // quill feather in hand
  ctx.beginPath();
  ctx.moveTo(40, 10);
  ctx.quadraticCurveTo(84, -30, 96, -92);
  ctx.quadraticCurveTo(58, -64, 44, -6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(40, 10); ctx.quadraticCurveTo(70, -40, 94, -90); ctx.stroke();
  ctx.fillStyle = GOLD; // scarf
  rr(ctx, -26, -40, 52, 14, 7); ctx.fill();
  ctx.restore();
  text(ctx, 'THE CARTOGRAPHER', x, y + 122, 13, MUTED, SANS, 'center', 'bold');
}

function drawFoe(ctx, foe, x, y, now, i) {
  const bob = Math.sin(now / 620 + i * 1.7) * 4;
  const s = foe.boss ? 1.3 : foe.elite ? 1.18 : 1;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  ctx.fillStyle = foe.hue;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  if (foe.shape === 'blob') {
    ctx.beginPath();
    ctx.moveTo(-52, 70);
    ctx.bezierCurveTo(-66, -10, -34, -72, 0, -78);
    ctx.bezierCurveTo(40, -72, 64, -6, 52, 70);
    ctx.quadraticCurveTo(26, 52, 10, 70);
    ctx.quadraticCurveTo(-8, 52, -24, 70);
    ctx.quadraticCurveTo(-40, 54, -52, 70);
    ctx.fill(); ctx.stroke();
  } else if (foe.shape === 'fold' || foe.shape === 'archivist') {
    rr(ctx, -52, -82, 104, 158, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,253,246,0.85)';
    rr(ctx, -40, -70, 80, 134, 5); ctx.fill();
    ctx.strokeStyle = LINE;
    for (let ly = -44; ly < 52; ly += 16) { ctx.beginPath(); ctx.moveTo(-30, ly); ctx.lineTo(30, ly); ctx.stroke(); }
    if (foe.shape === 'archivist') {
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.moveTo(-34, -82); ctx.lineTo(-34, -116); ctx.lineTo(-12, -94); ctx.lineTo(0, -122);
      ctx.lineTo(14, -94); ctx.lineTo(34, -116); ctx.lineTo(34, -82);
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.stroke();
    }
  } else if (foe.shape === 'moth') {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(dir * 52, -34, 52, 30, dir * 0.6, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(dir * 44, 26, 40, 24, dir * -0.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(0, 0, 24, 66, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (foe.shape === 'quill') {
    ctx.beginPath();
    ctx.moveTo(0, 82);
    ctx.quadraticCurveTo(-58, 10, -30, -88);
    ctx.quadraticCurveTo(34, -60, 44, 6);
    ctx.quadraticCurveTo(30, 52, 0, 82);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.moveTo(0, 82); ctx.quadraticCurveTo(6, 0, -16, -70); ctx.stroke();
  } else { // mite
    ctx.beginPath(); ctx.ellipse(0, 6, 56, 48, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const dir of [-1, 1]) for (let leg = 0; leg < 3; leg++) {
      ctx.beginPath();
      ctx.moveTo(dir * 44, 18 + leg * 14);
      ctx.lineTo(dir * 78, 44 + leg * 16);
      ctx.stroke();
    }
    ctx.fillStyle = foe.hue;
    ctx.beginPath(); ctx.arc(0, -46, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // eyes
  ctx.fillStyle = '#fff';
  for (const dx of [-16, 16]) { ctx.beginPath(); ctx.arc(dx, -34, 10, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = INK;
  for (const dx of [-16, 16]) { ctx.beginPath(); ctx.arc(dx - 2, -33, 4.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

// ---------- chrome ----------
function background(ctx) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.strokeStyle = 'rgba(35,32,58,0.05)';
  ctx.lineWidth = 1;
  for (let y = 56; y < 720; y += 34) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke(); }
  // tower silhouette, right edge
  ctx.fillStyle = 'rgba(35,32,58,0.06)';
  ctx.beginPath();
  ctx.moveTo(1130, 720); ctx.lineTo(1160, 180); ctx.lineTo(1200, 90); ctx.lineTo(1240, 180); ctx.lineTo(1270, 720);
  ctx.closePath(); ctx.fill();
}

function topBar(ctx, run) {
  rr(ctx, 0, 0, 1280, 54, 0);
  ctx.fillStyle = INK;
  ctx.fill();
  text(ctx, 'INKBOUND ASCENT', 22, 35, 19, '#f4efe4', SERIF, 'left', 'bold');
  bar(ctx, 250, 18, 190, run.hp / run.maxHp, run.hp / run.maxHp > 0.3 ? '#7fae7a' : RED, 16);
  text(ctx, `HP ${run.hp}/${run.maxHp}`, 345, 31, 13.5, '#fff', SANS, 'center', 'bold');
  text(ctx, `Gold ${run.gold}`, 470, 35, 16, '#e8c97a', SANS, 'left', 'bold');
  text(ctx, run.pos ? `Floor ${run.pos.row + 1} / 12` : 'Floor 1 / 12', 575, 35, 16, '#cfc9e8');
  text(ctx, `Seed ${run.seed}`, 700, 35, 14, '#9a94b8');
  let cx = 800;
  for (const id of run.charms.slice(0, 4)) cx += badge(ctx, cx, 16, CHARMS[id].name, '#4a4470') + 6;
  button(ctx, 1062, 9, 96, 36, `Deck ${run.deck.length}`, 'deck');
  button(ctx, 1168, 9, 90, 36, 'Help ?', 'help');
}

function logPanel(ctx, run, x, y, w, lines = 4) {
  rr(ctx, x, y, w, 26 + lines * 19, 8);
  ctx.fillStyle = 'rgba(255,253,246,0.88)';
  ctx.fill();
  ctx.strokeStyle = LINE;
  ctx.stroke();
  run.log.slice(-lines).forEach((line, i) => {
    text(ctx, line.length > 62 ? `${line.slice(0, 61)}…` : line, x + 12, y + 24 + i * 19, 12.5, MUTED);
  });
}

// ---------- screens ----------
function drawTitle(ctx, run, now) {
  text(ctx, 'INKBOUND', 640, 150, 92, INK, SERIF, 'center', 'bold');
  text(ctx, 'A S C E N T', 640, 212, 44, GOLD, SERIF, 'center', 'bold');
  text(ctx, 'A roguelike deckbuilder in a tower of paper. Twelve floors. One deck. The Archivist waits at the top.', 640, 252, 18, MUTED, SANS, 'center');
  const how = [
    ['1  READ THE INTENT', 'Every foe telegraphs its next move. Block the hit, or kill it first.'],
    ['2  BUILD THE DECK', 'Win a fight, draft 1 of 3 cards. Ink, Block and Strength combine into plans.'],
    ['3  CHOOSE THE ROAD', 'Elites pay charms, rests heal or upgrade, shops take your gold. Death ends the run.'],
  ];
  how.forEach(([head, body], i) => {
    const x = 150 + i * 345;
    rr(ctx, x, 292, 320, 118, 10);
    ctx.fillStyle = PANEL; ctx.fill(); ctx.strokeStyle = LINE; ctx.stroke();
    text(ctx, head, x + 22, 332, 16, RED, SANS, 'left', 'bold');
    wrap(ctx, body, x + 22, 360, 278, 15, '#3a3752', 21);
  });
  drawPlayer(ctx, 300, 540, now);
  const preview = ['slash', 'blot', 'riposte', 'flurry'];
  preview.forEach((id, i) => drawCard(ctx, { id, up: false }, 470 + i * 142, 448, 132, 186));
  button(ctx, 520, 650, 240, 48, 'Begin the climb  (Enter)', 'start', null, true);
  text(ctx, `Seed ${run.seed} — add ?seed=N to the address to replay a tower`, 640, 712, 13, MUTED, SANS, 'center');
}

function drawMap(ctx, run, now) {
  text(ctx, 'Choose your road', 60, 112, 34, INK, SERIF, 'left', 'bold');
  wrap(ctx, 'Lit rooms are reachable. The road only goes up — pick fights you can afford, rests before you need them, and arrive at The Archivist with a deck that has a plan.', 60, 146, 330, 15.5, '#3a3752', 22);
  const legend = [['X', 'Battle — draft a card'], ['E', 'Elite — win a charm'], ['R', 'Rest — heal or upgrade'], ['?', 'Event — a strange choice'], ['$', 'Shop — spend gold'], ['T', 'Treasure — a free charm'], ['B', 'The Archivist — final boss']];
  legend.forEach(([glyph, label], i) => {
    const y = 252 + i * 34;
    ctx.beginPath(); ctx.arc(82, y - 6, 15, 0, Math.PI * 2);
    ctx.fillStyle = PANEL; ctx.fill(); ctx.strokeStyle = LINE; ctx.stroke();
    text(ctx, glyph, 82, y, 14, INK, SANS, 'center', 'bold');
    text(ctx, label, 110, y, 15, '#3a3752');
  });
  const kinds = { attack: 0, skill: 0, power: 0 };
  run.deck.forEach((c) => kinds[CARDS[c.id].kind]++);
  rr(ctx, 60, 500, 330, 96, 10);
  ctx.fillStyle = PANEL; ctx.fill(); ctx.strokeStyle = LINE; ctx.stroke();
  text(ctx, `YOUR DECK — ${run.deck.length} cards`, 82, 532, 14, MUTED, SANS, 'left', 'bold');
  text(ctx, `${kinds.attack} Attacks · ${kinds.skill} Skills · ${kinds.power} Powers`, 82, 560, 16.5, INK);
  text(ctx, run.charms.length ? `Charms: ${run.charms.map((id) => CHARMS[id].name).join(', ')}` : 'No charms yet — elites and treasure pay them.', 82, 584, 13.5, MUTED);
  logPanel(ctx, run, 60, 612, 430, 3);

  const avail = new Set(availableNodes(run).map((n) => `${n.row}:${n.col}`));
  const posOf = (n) => ({ x: 620 + n.col * 220, y: 676 - n.row * 50 });
  ctx.strokeStyle = '#c9bfa3';
  ctx.lineWidth = 2.5;
  for (const row of run.map) for (const node of row) for (const col of node.next) {
    const a = posOf(node), b = posOf(run.map[node.row + 1].find((n) => n.col === col));
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  const pulse = 3 + Math.sin(now / 280) * 2;
  for (const row of run.map) for (const node of row) {
    const { x, y } = posOf(node);
    const isAvail = avail.has(`${node.row}:${node.col}`);
    const isHere = run.pos && run.pos.row === node.row && run.pos.col === node.col;
    const done = run.visited.includes(`${node.row}:${node.col}`);
    const r = node.type === 'boss' ? 30 : 23;
    if (isAvail) {
      ctx.beginPath(); ctx.arc(x, y, r + pulse + 4, 0, Math.PI * 2);
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = node.type === 'boss' ? INK : isAvail ? '#f7e8c3' : done ? '#e4dcc8' : PANEL;
    ctx.fill();
    ctx.strokeStyle = isHere ? RED : isAvail ? GOLD : LINE;
    ctx.lineWidth = isHere || isAvail ? 3 : 1.5;
    ctx.stroke();
    text(ctx, NODE_GLYPH[node.type], x, y + 7, node.type === 'boss' ? 22 : 17, node.type === 'boss' ? '#f4efe4' : INK, SANS, 'center', 'bold');
    if (node.type === 'boss') text(ctx, NODE_LABEL[node.type], x + r + 14, y + 6, 16, INK, SERIF, 'left', 'bold');
    if (isAvail) hit(x - 34, y - 34, 68, 68, 'node', node);
  }
  text(ctx, 'Click a lit room (or press 1-3)', 840, 712, 13.5, MUTED, SANS, 'center');
}

function statusBadges(ctx, items, x, y) {
  let cx = x;
  for (const [label, fill] of items) cx += badge(ctx, cx, y, label, fill) + 6;
}

function drawCombat(ctx, run, now, hover) {
  const c = run.combat;
  // player side
  drawPlayer(ctx, 205, 320, now);
  if (c.block > 0) badge(ctx, 150, 168, `BLOCK ${c.block}`, '#38618c');
  statusBadges(ctx, [
    ...(c.str ? [[`STR +${c.str}`, RED]] : []),
    ...(c.weak ? [[`WEAK ${c.weak}`, '#6b4f9e']] : []),
    ...(c.vuln ? [[`VULN ${c.vuln}`, '#a03d3d']] : []),
    ...(c.powers.seep ? [[`SEEP ${c.powers.seep}`, '#38618c']] : []),
    ...(c.powers.aegis ? [[`AEGIS ${c.powers.aegis}`, '#38618c']] : []),
  ], 120, 452);
  const incoming = incomingDamage(run);
  if (incoming > 0) text(ctx, `Incoming: ${incoming} damage — you have ${c.block} Block`, 205, 492, 15, incoming > c.block ? RED : '#346538', SANS, 'center', 'bold');
  else text(ctx, 'No attack incoming this turn', 205, 492, 15, '#346538', SANS, 'center', 'bold');
  logPanel(ctx, run, 36, 512, 360, 3);

  // foes
  c.foes.forEach((foe, i) => {
    const x = 730 + i * 205, y = foe.boss ? 288 : 300;
    if (foe.hp <= 0) {
      text(ctx, `${foe.name} — dissolved`, x, y + 40, 14, MUTED, SANS, 'center');
      return;
    }
    const isTarget = c.target === i;
    const footY = y + (foe.boss ? 112 : foe.elite ? 100 : 88);
    if (isTarget && c.foes.filter((f) => f.hp > 0).length > 1) {
      ctx.beginPath(); ctx.ellipse(x, footY, 74, 15, 0, 0, Math.PI * 2);
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
    }
    drawFoe(ctx, foe, x, y, now, i);
    const intent = intentText(foe);
    const danger = intent.startsWith('Attacks');
    ctx.font = `bold 15px ${SANS}`;
    const w = ctx.measureText(`INTENT: ${intent}`).width + 28;
    const pillY = y - (foe.boss ? 218 : 196);
    rr(ctx, x - w / 2, pillY, w, 34, 17);
    ctx.fillStyle = danger ? RED : '#4a4470';
    ctx.fill();
    text(ctx, `INTENT: ${intent}`, x, pillY + 22, 15, '#fff', SANS, 'center', 'bold');
    text(ctx, foe.name + (foe.elite ? ' (Elite)' : ''), x, footY + 34, 17, INK, SERIF, 'center', 'bold');
    bar(ctx, x - 78, footY + 44, 156, foe.hp / foe.maxHp, RED, 14);
    text(ctx, `${foe.hp} / ${foe.maxHp}`, x, footY + 56, 12.5, '#fff', SANS, 'center', 'bold');
    statusBadges(ctx, [
      ...(foe.block ? [[`BLOCK ${foe.block}`, '#38618c']] : []),
      ...(foe.ink ? [[`INK ${foe.ink}`, '#2e4a6b']] : []),
      ...(foe.vuln ? [[`VULN ${foe.vuln}`, '#a03d3d']] : []),
      ...(foe.weak ? [[`WEAK ${foe.weak}`, '#6b4f9e']] : []),
      ...(foe.str ? [[`STR +${foe.str}`, RED]] : []),
    ], x - 78, footY + 66);
    hit(x - 85, y - 170, 170, 320, 'target', i);
  });

  // energy + piles + end turn
  ctx.beginPath(); ctx.arc(76, 648, 44, 0, Math.PI * 2);
  ctx.fillStyle = INK; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, `${c.energy}/${PLAYER.energy}`, 76, 652, 26, '#fff', SANS, 'center', 'bold');
  text(ctx, 'ENERGY', 76, 676, 11, '#e8c97a', SANS, 'center', 'bold');
  text(ctx, `Draw ${c.draw.length}`, 150, 632, 14, MUTED, SANS, 'left', 'bold');
  text(ctx, `Discard ${c.discard.length}`, 150, 654, 14, MUTED, SANS, 'left', 'bold');
  text(ctx, `Exhaust ${c.exhaust.length}`, 150, 676, 14, MUTED, SANS, 'left', 'bold');
  text(ctx, `Turn ${c.turn}`, 1136, 96, 16, MUTED, SANS, 'center', 'bold');
  button(ctx, 1046, 620, 180, 56, 'End Turn', 'endTurn', null, true, 'Space');
  if (run.message) text(ctx, run.message, 1136, 606, 15, RED, SANS, 'center', 'bold');

  // hand
  const n = c.hand.length;
  const cardW = 152, cardH = 212;
  const spacing = n > 1 ? Math.min(160, 700 / (n - 1)) : 0;
  const startX = 640 - (spacing * (n - 1)) / 2 - cardW / 2;
  c.hand.forEach((card, i) => {
    const cost = cardCost(run, card);
    const x = startX + i * spacing, y = 492;
    const lift = hover && hover.action === 'card' && hover.data === i;
    drawCard(ctx, card, x, y, cardW, cardH, { cost, unaffordable: cost > c.energy, lift, key: String(i + 1), glow: cost <= c.energy });
    hit(x, y - (lift ? 14 : 0), cardW, cardH, 'card', i);
  });
  if (!n) text(ctx, 'Hand empty — end the turn.', 640, 600, 17, MUTED, SANS, 'center');
}

function drawReward(ctx, run) {
  text(ctx, 'Victory — draft a card', 640, 140, 40, INK, SERIF, 'center', 'bold');
  const bits = [`+${run.reward.gold} gold`];
  if (run.reward.charm) bits.push(`charm: ${CHARMS[run.reward.charm].name} — ${CHARMS[run.reward.charm].text}`);
  text(ctx, bits.join('   ·   '), 640, 178, 17, GOLD, SANS, 'center', 'bold');
  text(ctx, 'A thinner deck draws its best cards more often. Skipping is a real choice.', 640, 206, 15.5, MUTED, SANS, 'center');
  const choices = run.reward.choices;
  const w = 196, h = 274, gap = 26;
  const startX = 640 - (choices.length * w + (choices.length - 1) * gap) / 2;
  choices.forEach((id, i) => {
    drawCard(ctx, { id, up: false }, startX + i * (w + gap), 246, w, h, { glow: RARE.has(id), key: String(i + 1) });
    hit(startX + i * (w + gap), 246, w, h, 'reward', i);
  });
  button(ctx, 550, 556, 180, 50, 'Skip card', 'reward', -1);
  logPanel(ctx, run, 390, 624, 500, 3);
}

function drawRest(ctx, run, now) {
  text(ctx, 'A quiet landing', 640, 128, 40, INK, SERIF, 'center', 'bold');
  text(ctx, 'Rest, or sharpen one card for the floors above. Not both.', 640, 164, 16.5, MUTED, SANS, 'center');
  drawPlayer(ctx, 190, 380, now);
  const heal = Math.floor(run.maxHp * 0.3);
  button(ctx, 90, 540, 220, 58, `Rest — heal ${heal} HP`, 'restHeal', null, true, `HP ${run.hp}/${run.maxHp}`);
  text(ctx, 'OR UPGRADE A CARD (click it):', 640, 216, 14, MUTED, SANS, 'center', 'bold');
  const cols = 6, w = 122, h = 148, gap = 12;
  run.deck.slice(0, 18).forEach((card, i) => {
    const x = 382 + (i % cols) * (w + gap), y = 232 + Math.floor(i / cols) * (h + 10);
    if (y + h > 714) return;
    ctx.save();
    if (card.up) ctx.globalAlpha = 0.45;
    drawCard(ctx, card, x, y, w, h, { glow: !card.up });
    ctx.restore();
    if (!card.up) hit(x, y, w, h, 'restUpgrade', i);
  });
}

function drawEvent(ctx, run) {
  const ev = run.event;
  rr(ctx, 340, 150, 600, 420, 14);
  ctx.fillStyle = PANEL; ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, '?', 640, 238, 64, GOLD, SERIF, 'center', 'bold');
  text(ctx, ev.title, 640, 292, 34, INK, SERIF, 'center', 'bold');
  wrap(ctx, ev.body, 410, 330, 460, 17, '#3a3752', 24);
  ev.choices.forEach((choice, i) => {
    button(ctx, 410, 404 + i * 64, 460, 52, choice.label, 'event', i, i === 0);
  });
  if (run.message) text(ctx, run.message, 640, 606, 16, RED, SANS, 'center', 'bold');
}

function drawTreasure(ctx, run) {
  text(ctx, 'Treasure', 640, 170, 44, INK, SERIF, 'center', 'bold');
  if (run.treasure) {
    const charm = CHARMS[run.treasure];
    rr(ctx, 440, 230, 400, 210, 14);
    ctx.fillStyle = '#f7e8c3'; ctx.fill(); ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, 'CHARM', 640, 286, 14, GOLD, SANS, 'center', 'bold');
    text(ctx, charm.name, 640, 332, 34, INK, SERIF, 'center', 'bold');
    wrap(ctx, charm.text, 490, 372, 300, 17, '#3a3752', 23);
  } else text(ctx, 'The chest holds 75 gold. Every charm is already yours.', 640, 320, 19, MUTED, SANS, 'center');
  button(ctx, 540, 500, 200, 54, 'Take it and climb', 'treasure', null, true);
}

function drawShop(ctx, run) {
  text(ctx, 'The Margin Shop', 640, 128, 40, INK, SERIF, 'center', 'bold');
  text(ctx, `Gold ${run.gold} — cards, a removal, and one charm under the counter.`, 640, 164, 16.5, MUTED, SANS, 'center');
  run.shop.forEach((offer, i) => {
    const x = 118 + i * 212, y = 216, w = 188, h = 264;
    ctx.save();
    if (offer.sold) ctx.globalAlpha = 0.4;
    if (offer.kind === 'card') drawCard(ctx, { id: offer.id, up: false }, x, y, w, h, { glow: RARE.has(offer.id) });
    else {
      rr(ctx, x, y, w, h, 10);
      ctx.fillStyle = offer.kind === 'charm' ? '#f7e8c3' : '#ece4f5';
      ctx.fill(); ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
      text(ctx, offer.kind === 'charm' ? 'CHARM' : 'SERVICE', x + w / 2, y + 60, 13, GOLD, SANS, 'center', 'bold');
      text(ctx, offer.kind === 'charm' ? 'A random charm' : 'Remove a card', x + w / 2, y + 104, 21, INK, SERIF, 'center', 'bold');
      wrap(ctx, offer.kind === 'charm' ? 'One charm you do not own yet, chosen by fate.' : 'Cross out one basic card. Thinner decks draw better.', x + 20, y + 140, w - 40, 14.5, '#3a3752', 20);
    }
    ctx.restore();
    button(ctx, x + 24, y + h + 16, w - 48, 44, offer.sold ? 'Sold' : `Buy — ${offer.price} gold`, 'buy', i, !offer.sold && run.gold >= offer.price);
  });
  if (run.message) text(ctx, run.message, 640, 576, 16, RED, SANS, 'center', 'bold');
  button(ctx, 550, 606, 180, 52, 'Leave shop', 'leaveShop', null, true);
}

function drawEnd(ctx, run, won) {
  text(ctx, won ? 'THE LAST PAGE TURNS' : 'THE STORY ENDS HERE', 640, 210, 56, won ? GOLD : RED, SERIF, 'center', 'bold');
  text(ctx, won
    ? 'The Archivist bows, and the tower lets you write the ending.'
    : `You fell on floor ${run.stats.floors}. The tower keeps your deck — bring a better one.`, 640, 258, 19, MUTED, SANS, 'center');
  const stats = [
    ['Floors climbed', run.stats.floors], ['Foes dissolved', run.stats.kills],
    ['Cards played', run.stats.cards], ['Turns taken', run.stats.turns],
    ['Deck size', run.deck.length], ['Gold held', run.gold],
    ['Charms', run.charms.length], ['HP left', run.hp],
  ];
  stats.forEach(([label, value], i) => {
    const x = 340 + (i % 4) * 160, y = 330 + Math.floor(i / 4) * 110;
    rr(ctx, x, y, 144, 92, 10);
    ctx.fillStyle = PANEL; ctx.fill(); ctx.strokeStyle = LINE; ctx.stroke();
    text(ctx, String(value), x + 72, y + 48, 34, INK, SERIF, 'center', 'bold');
    text(ctx, label, x + 72, y + 74, 12.5, MUTED, SANS, 'center', 'bold');
  });
  if (run.charms.length) text(ctx, `Charms: ${run.charms.map((id) => CHARMS[id].name).join(' · ')}`, 640, 586, 15, GOLD, SANS, 'center');
  button(ctx, 490, 620, 300, 54, 'New run, same seed (R)', 'restart', null, true);
}

function drawOverlay(ctx, run) {
  ctx.fillStyle = 'rgba(35,32,58,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  rr(ctx, 90, 74, 1100, 580, 14);
  ctx.fillStyle = PAPER; ctx.fill();
  if (run.overlay === 'help') {
    text(ctx, 'How to play', 640, 140, 38, INK, SERIF, 'center', 'bold');
    const lines = [
      'Goal: climb 12 floors and defeat The Archivist. Death ends the run; the seed replays the same tower.',
      'Combat: you have 3 Energy and draw 5 cards each turn. Click a card (or press 1-9) to play it on the',
      'TARGET foe; click a foe to change target. Space ends your turn. Block fades at the start of your turn.',
      'Intent: the pill above each foe is its next move, exact numbers included. Plan around it.',
      'Ink: poison that ticks through Block at the start of the foe\'s turn, then fades by 1.',
      'Vulnerable: +50% damage taken. Weak: -25% damage dealt. Strength: +damage on every hit.',
      'Deckbuilding: draft after wins, upgrade at rests, remove basics at shops, take charms from elites.',
      'Keys: 1-9 play / choose · Space end turn · D deck · H help · R restart · N new seed · Esc close',
    ];
    lines.forEach((line, i) => text(ctx, line, 170, 196 + i * 40, 17.5, '#3a3752'));
  } else {
    text(ctx, `Your deck — ${run.deck.length} cards`, 640, 128, 34, INK, SERIF, 'center', 'bold');
    const cols = 8, w = 122, h = 170, gap = 12;
    run.deck.slice(0, 24).forEach((card, i) => {
      drawCard(ctx, card, 130 + (i % cols) * (w + gap), 152 + Math.floor(i / cols) * (h + 10), w, h);
    });
    if (run.deck.length > 24) text(ctx, `…and ${run.deck.length - 24} more`, 640, 640, 15, MUTED, SANS, 'center');
  }
  button(ctx, 560, 664, 160, 42, 'Close (Esc)', 'closeOverlay', null, true);
}

export function draw(ctx, run, now = performance.now(), hover = null) {
  hits = [];
  background(ctx);
  if (run.screen === 'title') drawTitle(ctx, run, now);
  else {
    topBar(ctx, run);
    if (run.screen === 'map') drawMap(ctx, run, now);
    else if (run.screen === 'combat') drawCombat(ctx, run, now, hover);
    else if (run.screen === 'reward') drawReward(ctx, run);
    else if (run.screen === 'rest') drawRest(ctx, run, now);
    else if (run.screen === 'event') drawEvent(ctx, run);
    else if (run.screen === 'treasure') drawTreasure(ctx, run);
    else if (run.screen === 'shop') drawShop(ctx, run);
    else if (run.screen === 'win') drawEnd(ctx, run, true);
    else if (run.screen === 'over') drawEnd(ctx, run, false);
  }
  // floating combat numbers
  run.fx = run.fx.filter((f) => now - f.born < 950);
  for (const f of run.fx) {
    const age = (now - f.born) / 950;
    ctx.save();
    ctx.globalAlpha = 1 - age * age;
    text(ctx, f.text, f.x, f.y - age * 46, 30, f.color, SERIF, 'center', 'bold');
    ctx.restore();
  }
  if (run.overlay) drawOverlay(ctx, run);
  return hits;
}

export function hitAt(hitsList, x, y) {
  for (let i = hitsList.length - 1; i >= 0; i--) {
    const h = hitsList[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}
