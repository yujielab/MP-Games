// Malformed actions (as an online guest could send) must return [] and leave the state deep-equal,
// at every decision of many seeded classic and duel games.
'use strict';
const assert = require('assert');
const { load, mulberry32 } = require('./lib');
const ZB = load('src/engine.js');

const junk = [undefined, null, 'x', '1', 1.5, -1, 99, NaN, [], [1], {}, true, 'true', 'false', 0.5, '0'];
const types = ['react', 'roll', 'buy', 'up', 'bet', 'buyout', 'fly', 'raid-call', 'pick', 'fun', 'spin', 'answer', 'hilo', 'raid', 'sell', 'nope'];
const fields = ['yes', 'to', 'o', 'g', 'a', 'i', 'm'];

function wellFormed(st, a) {
  // the actions a real client could legitimately send for this wait (copied from the engine's contract)
  const w = st.wait;
  const isInt = Number.isInteger;
  switch (w.k) {
    case 'roll': return a.type === 'roll' && (!st.mode || a.m === undefined || (isInt(a.m) && w.mults.includes(a.m)));
    case 'buy': case 'up': case 'bet': case 'buyout': case 'react': return a.type === w.k && typeof a.yes === 'boolean';
    case 'fly': return (a.type === 'raid-call' && w.raid) || (a.type === 'fly' && (a.to === null || (isInt(a.to) && w.opts.includes(a.to))));
    case 'pick': return a.type === 'pick' && (a.o === 0 || a.o === 1);
    case 'fun': return a.type === 'fun' && ['wheel', 'quiz', 'hilo'].includes(a.g);
    case 'wheel': return a.type === 'spin';
    case 'quiz': return a.type === 'answer' && isInt(a.a) && a.a >= 0 && a.a <= 3;
    case 'hilo': return a.type === 'hilo' && ['stop', 'hi', 'lo'].includes(a.g);
    case 'raid': return a.type === 'raid' && isInt(a.i) && w.opts.includes(a.i);
    case 'raise': return a.type === 'sell' && isInt(a.i) && a.i >= 0 && a.i < ZB.N && st.owner[a.i] === w.p;
  }
  return false;
}

let tried = 0, waits = 0;
for (let g = 0; g < 120; g++) {
  const rand = mulberry32(9000 + g);
  ZB.setRandom(mulberry32(g));
  const cfg = g % 2 ? { mode: 'duel', players: [{ name: 'a' }, { name: 'b' }] } : { players: [{ name: 'a' }, { name: 'b' }, { name: 'c' }] };
  const st = ZB.newGame(cfg);
  ZB.begin(st);
  let steps = 0;
  while (!st.over && steps++ < 3000) {
    waits++;
    const before = JSON.stringify(st);
    for (let k = 0; k < 6; k++) {
      const a = { type: rand() < 0.7 ? (st.wait.k === 'raise' ? 'sell' : st.wait.k === 'wheel' ? 'spin' : st.wait.k === 'quiz' ? 'answer' : st.wait.k) : types[Math.floor(rand() * types.length)] };
      for (const f of fields) if (rand() < 0.5) a[f] = junk[Math.floor(rand() * junk.length)];
      const candidates = [a, null, undefined, 'roll', 42, [a]];
      const x = candidates[Math.floor(rand() * candidates.length)];
      if (x && typeof x === 'object' && !Array.isArray(x) && wellFormed(st, x)) continue;
      tried++;
      const evs = ZB.act(st, x);
      assert.deepStrictEqual(evs, [], `game ${g}: malformed ${JSON.stringify(x)} for wait ${JSON.stringify(st.wait)} produced events`);
      assert.strictEqual(JSON.stringify(st), before, `game ${g}: malformed ${JSON.stringify(x)} changed the state`);
    }
    ZB.act(st, ZB.ai(st));
  }
  assert.ok(st.over, `game ${g} finished`);
}
// the specific cases from the review
{
  ZB.setRandom(mulberry32(1));
  const st = ZB.newGame({ mode: 'duel', players: [{ name: 'a' }, { name: 'b' }] });
  ZB.begin(st);
  const cases = [
    [{ k: 'buy', p: 0, i: 1 }, { type: 'buy', yes: 'false' }], [{ k: 'buy', p: 0, i: 1 }, { type: 'buy' }],
    [{ k: 'buyout', p: 0, i: 1, cost: 300 }, { type: 'buyout', yes: 'no' }],
    [{ k: 'fly', p: 0, opts: [1, 2], raid: true }, { type: 'fly', to: 'x' }], [{ k: 'fly', p: 0, opts: [1, 2] }, { type: 'fly' }],
    [{ k: 'fly', p: 0, opts: [1, 2] }, { type: 'fly', to: 5 }],
    [{ k: 'quiz', p: 0, q: 0, opts: [0, 1, 2, 3] }, { type: 'answer', a: '3' }], [{ k: 'quiz', p: 0, q: 0, opts: [0, 1, 2, 3] }, { type: 'answer', a: [3] }],
    [{ k: 'quiz', p: 0, q: 0, opts: [0, 1, 2, 3] }, { type: 'answer', a: null }],
    [{ k: 'raise', p: 0, amt: 100 }, { type: 'sell', i: '2' }], [{ k: 'raise', p: 0, amt: 100 }, { type: 'sell', i: [2] }],
    [{ k: 'raid', p: 0, opts: [2] }, { type: 'raid', i: '2' }], [{ k: 'roll', p: 0, mults: [1, 2, 3] }, { type: 'roll', m: '3' }],
    [{ k: 'roll', p: 0, mults: [1, 2, 3] }, { type: 'roll', m: 5 }],
  ];
  st.owner[2] = 0;
  for (const [w, a] of cases) {
    st.wait = w;
    const before = JSON.stringify(st);
    assert.deepStrictEqual(ZB.act(st, a), [], JSON.stringify(a));
    assert.strictEqual(JSON.stringify(st), before);
    tried++;
  }
}
console.log(`fuzz OK: ${tried} malformed actions over ${waits} decisions, all ignored without a trace`);
