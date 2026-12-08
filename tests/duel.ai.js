// AI strength: the duel AI against weaker versions of itself, seats alternated. The full AI should win clearly.
// Usage: node tests/duel.ai.js [games]
//        AIA='{"energy":15}' AIB='{"energy":30}' node tests/duel.ai.js 2000   (compare two AI_DUEL settings)
'use strict';
const assert = require('assert');
const { load, play } = require('./lib');
const ZB = load('src/engine.js');
const GAMES = +(process.argv[2] || 1000);
if (process.env.TUNE) {
  const t = JSON.parse(process.env.TUNE);
  if (t.DUEL) Object.assign(ZB.DUEL, t.DUEL);
}
const BASE = Object.assign({}, ZB.AI_DUEL);

const strip = {
  full: (a) => a,
  x1only: (a, st) => (st.wait.k === 'roll' ? { type: 'roll', m: 1 } : a),
  nobuyout: (a, st) => (st.wait.k === 'buyout' ? { type: 'buyout', yes: false } : a),
  alwaysbuyout: (a, st) => (st.wait.k === 'buyout' ? { type: 'buyout', yes: true } : a),
  noraidcall: (a, st) => (a.type === 'raid-call' ? ZB.ai(Object.assign({}, st, { wait: Object.assign({}, st.wait, { raid: false }) })) : a),
  randomraid: (a, st) => (st.wait.k === 'raid' ? { type: 'raid', i: st.wait.opts[Math.floor(Math.random() * st.wait.opts.length)] } : a),
  alwaysreact: (a, st) => (st.wait.k === 'react' ? { type: 'react', yes: true } : a),
  neverreact: (a, st) => (st.wait.k === 'react' ? { type: 'react', yes: false } : a),
  alwaysbuy: (a, st) => (st.wait.k === 'buy' ? { type: 'buy', yes: true } : a),
  alwaysup: (a, st) => (st.wait.k === 'up' ? { type: 'up', yes: true } : a),
  neverup: (a, st) => (st.wait.k === 'up' ? { type: 'up', yes: false } : a),
  alwaysx3: (a, st) => (st.wait.k === 'roll' ? { type: 'roll', m: 3 } : a),
};
const naive = (a, st) => strip.randomraid(strip.noraidcall(strip.nobuyout(strip.x1only(a, st), st), st), st);

function match(nameA, fA, cfgA, nameB, fB, cfgB) {
  let winsA = 0;
  for (let g = 0; g < GAMES; g++) {
    const seatA = g % 2;
    const st = play(ZB, { mode: 'duel', players: [{ name: 'x', ai: true }, { name: 'y', ai: true }] }, 424242 + g, null, {
      chooser: () => (st) => {
        const mine = st.wait.p === seatA;
        Object.assign(ZB.AI_DUEL, BASE, mine ? cfgA : cfgB);
        const a = ZB.ai(st);
        return (mine ? fA : fB)(a, st);
      },
    });
    if (st.over.rank[0].p === seatA) winsA++;
  }
  Object.assign(ZB.AI_DUEL, BASE);
  const pct = (100 * winsA) / GAMES;
  console.log(`  ${nameA.padEnd(26)} vs ${nameB.padEnd(26)} ${pct.toFixed(1)}%`);
  return pct;
}

if (process.env.ONLY) {
  for (const k of process.env.ONLY.split(',')) match('full AI', strip.full, {}, k, strip[k], {});
} else if (process.env.AIA || process.env.AIB) {
  match('A ' + (process.env.AIA || '{}'), strip.full, JSON.parse(process.env.AIA || '{}'), 'B ' + (process.env.AIB || '{}'), strip.full, JSON.parse(process.env.AIB || '{}'));
} else {
  console.log(`duel AI head-to-head, ${GAMES} games each (win % of the left side):`);
  const vsNaive = match('full AI', strip.full, {}, 'naive (x1, no buyout/raid)', naive, {});
  match('full AI', strip.full, {}, 'never multiplies', strip.x1only, {});
  match('full AI', strip.full, {}, 'always x3 when it can', strip.alwaysx3, {});
  match('full AI', strip.full, {}, 'never buys out', strip.nobuyout, {});
  match('full AI', strip.full, {}, 'always buys out', strip.alwaysbuyout, {});
  match('full AI', strip.full, {}, 'never raids at the corner', strip.noraidcall, {});
  match('full AI', strip.full, {}, 'random raid target', strip.randomraid, {});
  match('full AI', strip.full, {}, 'never 加价', strip.neverreact, {});
  match('full AI', strip.full, {}, 'always 加价', strip.alwaysreact, {});
  match('full AI', strip.full, {}, 'always buys', strip.alwaysbuy, {});
  assert.ok(vsNaive > 55, 'the duel AI must beat a naive duel player');
}
