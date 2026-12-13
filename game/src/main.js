// Inkbound Ascent boot: canvas, frame loop, mouse + keyboard wiring.
// ?seed=N replays a tower; ?shot=combat|map|reward|boss stages screenshots.

import { VIEW } from './config.js';
import { newRun } from './engine.js';
import { dispatch, keyAction } from './input.js';
import { draw, hitAt } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
let seed = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : Math.floor(Math.random() * 900000) + 1000;
const shot = params.get('shot');
let run = shot ? stageShot(shot, seed) : newRun(seed);
if (shot) run.fx = []; // staging fights leave stale damage numbers; start clean

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
let hits = [];
let hover = null;

function resize() {
  const scale = Math.min(innerWidth / VIEW.w, innerHeight / VIEW.h);
  canvas.width = Math.round(VIEW.w * scale * devicePixelRatio);
  canvas.height = Math.round(VIEW.h * scale * devicePixelRatio);
  canvas.style.width = `${Math.round(VIEW.w * scale)}px`;
  canvas.style.height = `${Math.round(VIEW.h * scale)}px`;
}
addEventListener('resize', resize);
resize();

function toGame(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.w,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.h,
  };
}

function apply(intent) {
  if (intent === 'restart') run = newRun(seed);
  else if (intent === 'newSeed') { seed = Math.floor(Math.random() * 900000) + 1000; run = newRun(seed); }
  status.textContent = run.log[run.log.length - 1] ?? '';
}

canvas.addEventListener('pointermove', (event) => {
  const p = toGame(event);
  hover = hitAt(hits, p.x, p.y);
  canvas.style.cursor = hover ? 'pointer' : 'default';
});
canvas.addEventListener('pointerdown', (event) => {
  const p = toGame(event);
  const h = hitAt(hits, p.x, p.y);
  if (h) apply(dispatch(run, h.action, h.data));
});
addEventListener('keydown', (event) => {
  if (event.key === ' ') event.preventDefault();
  const found = keyAction(run, event.key);
  if (!found) return;
  if (found[0] === 'newSeed') apply('newSeed');
  else apply(dispatch(run, found[0], found[1]));
});

function frame(now) {
  const scale = canvas.width / VIEW.w;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  hits = draw(ctx, run, now, hover);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Probe for the local playtest harness (read-only handle on live state).
window.__probe = { get run() { return run; }, get seed() { return seed; } };
