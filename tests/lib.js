// Test helpers: seeded random numbers and a full AI-vs-AI game runner. Plain node, no dependencies.
'use strict';
const path = require('path');

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A fresh copy of an engine file (its random source is module state, so copies stay independent).
function load(file) {
  const full = path.resolve(__dirname, '..', file);
  delete require.cache[full];
  return require(full);
}

// Play a whole game with ZB.ai deciding everything. onEvents(evs, st) sees every batch.
function play(ZB, cfg, seed, onEvents, opts) {
  opts = opts || {};
  ZB.setRandom(mulberry32(seed));
  const st = ZB.newGame(cfg);
  let evs = ZB.begin(st);
  if (onEvents) onEvents(evs, st, null);
  let steps = 0;
  while (!st.over) {
    if (++steps > (opts.maxSteps || 5000)) throw new Error(`seed ${seed}: no end after ${steps} steps`);
    if (!st.wait) throw new Error(`seed ${seed}: stuck without a wait`);
    const chooser = opts.chooser ? opts.chooser(st) : ZB.ai;
    const a = chooser(st);
    if (!a) throw new Error(`seed ${seed}: no AI answer for wait ${st.wait.k}`);
    const before = JSON.stringify(st.wait);
    evs = ZB.act(st, a);
    if (!evs.length && JSON.stringify(st.wait) === before) throw new Error(`seed ${seed}: action ${JSON.stringify(a)} ignored for wait ${before}`);
    if (onEvents) onEvents(evs, st, a);
  }
  return st;
}

module.exports = { mulberry32, load, play };
