// Inkbound Ascent input: one dispatch table for mouse and keyboard.
// main.js owns the run object; restart/new-seed come back as intents.

import {
  availableNodes, buyShop, chooseNode, continueTreasure, endTurn, eventChoice,
  leaveShop, pickReward, playCard, restHeal, restUpgrade, startRun,
} from './engine.js';

export function dispatch(run, action, data) {
  if (run.overlay && action !== 'closeOverlay' && action !== 'deck' && action !== 'help') return null;
  switch (action) {
    case 'start': startRun(run); return null;
    case 'node': chooseNode(run, data); return null;
    case 'card': playCard(run, data); return null;
    case 'target': if (run.combat) run.combat.target = data; return null;
    case 'endTurn': endTurn(run); return null;
    case 'reward': pickReward(run, data); return null;
    case 'restHeal': restHeal(run); return null;
    case 'restUpgrade': restUpgrade(run, data); return null;
    case 'event': eventChoice(run, data); return null;
    case 'treasure': continueTreasure(run); return null;
    case 'buy': buyShop(run, data); return null;
    case 'leaveShop': leaveShop(run); return null;
    case 'deck': run.overlay = run.overlay === 'deck' ? null : 'deck'; return null;
    case 'help': run.overlay = run.overlay === 'help' ? null : 'help'; return null;
    case 'closeOverlay': run.overlay = null; return null;
    case 'restart': return 'restart';
    default: return null;
  }
}

export function keyAction(run, key) {
  if (key === 'Escape') return ['closeOverlay'];
  if (key === 'd' || key === 'D') return ['deck'];
  if (key === 'h' || key === 'H' || key === '?') return ['help'];
  if (key === 'r' || key === 'R') return ['restart'];
  if (key === 'n' || key === 'N') return ['newSeed'];
  if (run.overlay) return null;
  if (run.screen === 'title' && (key === 'Enter' || key === ' ')) return ['start'];
  if (run.screen === 'combat' && key === ' ') return ['endTurn'];
  const num = Number.parseInt(key, 10);
  if (Number.isInteger(num) && num >= 1 && num <= 9) {
    if (run.screen === 'combat') return ['card', num - 1];
    if (run.screen === 'reward') return ['reward', num - 1];
    if (run.screen === 'map') {
      const nodes = availableNodes(run);
      if (nodes[num - 1]) return ['node', nodes[num - 1]];
    }
    if (run.screen === 'event') return ['event', num - 1];
    if (run.screen === 'shop') return ['buy', num - 1];
  }
  if (key === 'Enter') {
    if (run.screen === 'treasure') return ['treasure'];
    if (run.screen === 'shop') return ['leaveShop'];
    if (run.screen === 'win' || run.screen === 'over') return ['restart'];
  }
  return null;
}
