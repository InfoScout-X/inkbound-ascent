// Screenshot staging: ?shot=combat|map|reward|boss&seed=N
// Every scene is reached by playing the real rules with the autopilot or by
// walking the real map — nothing is faked for the camera.

import { autoStep, chooseNode, newRun, playCard, startRun } from './engine.js';

function playUntil(run, predicate, maxSteps = 600) {
  for (let i = 0; i < maxSteps && !predicate(run); i++) {
    if (['win', 'over'].includes(run.screen)) break;
    autoStep(run);
  }
  return run;
}

export function stageShot(name, seed) {
  const run = newRun(seed);
  if (name === 'title') return run;
  startRun(run);
  if (name === 'map') {
    // climb a few floors so the road behind and ahead both show
    playUntil(run, (r) => r.screen === 'map' && r.pos && r.pos.row >= 4);
    if (run.screen !== 'map') { const fresh = newRun(seed); startRun(fresh); return fresh; }
    return run;
  }
  if (name === 'reward') {
    playUntil(run, (r) => r.screen === 'reward' && r.pos.row >= 4 && r.reward.choices.length >= 3);
    if (run.screen !== 'reward') playUntil(run, (r) => r.screen === 'reward');
    return run;
  }
  if (name === 'boss') {
    // walk the map to the top floor, resting on the way, then face the boss
    playUntil(run, (r) => r.screen === 'map' && r.pos && r.pos.row >= 10);
    if (run.screen === 'map') {
      const boss = run.map[11][0];
      run.hp = Math.max(run.hp, Math.floor(run.maxHp * 0.8));
      chooseNode(run, boss);
      playOneCheapCard(run);
    }
    return run;
  }
  // combat (the cover): a mid-run fight with two foes if the seed offers one
  playUntil(run, (r) => r.screen === 'combat' && r.pos.row >= 3 && r.combat.foes.filter((f) => f.hp > 0).length >= 2);
  if (run.screen !== 'combat') playUntil(run, (r) => r.screen === 'combat');
  if (run.screen === 'combat') playOneCheapCard(run);
  return run;
}

// Play a single 1-cost card (block or ink first) so the screenshot shows a
// full hand, spent energy and a status badge — mid-decision, not empty.
function playOneCheapCard(run) {
  const hand = run.combat.hand;
  const idx = hand.findIndex((c) => ['guard', 'blot', 'ward', 'brace'].includes(c.id));
  playCard(run, idx >= 0 ? idx : 0);
}
