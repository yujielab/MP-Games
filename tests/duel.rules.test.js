// Duel rules, one scripted scenario per rule (SPEC §2–§3). Dice are forced through the random source.
'use strict';
const assert = require('assert');
const { load } = require('./lib');
const ZB = load('src/engine.js');
const D = ZB.DUEL;

// Random source: forced values first (e.g. dice), then a fixed fallback.
let queue = [];
ZB.setRandom(() => (queue.length ? queue.shift() : 0.37));
const dice = (a, b) => { queue.push((a - 1) / 6 + 0.01, (b - 1) / 6 + 0.01); };

function game(opts) {
  opts = opts || {};
  queue = [];
  const st = ZB.newGame({ mode: 'duel', players: [{ name: 'A' }, { name: 'B' }], rounds: opts.rounds });
  if (opts.setup) opts.setup(st);
  // scripted setups make one player richer; only the comeback test wants the comeback rule
  const cb = D.comeback;
  if (!opts.comeback) D.comeback = 0;
  const evs = ZB.begin(st);
  D.comeback = cb;
  return { st, evs };
}
const types = (evs) => evs.map((e) => e.t);
const find = (evs, t) => evs.find((e) => e.t === t);
const setBounties = (st, ids) => { st.bounties = ids.map((id) => ({ id, need: ZB.BOUNTIES[id].need, have: [0, 0], prize: Object.assign({}, ZB.BOUNTIES[id].prize), ttl: D.bountyTtl })); };
let n = 0;
function test(name, fn) { fn(); n++; console.log('  ok', name); }

console.log('duel rules:');

test('new duel: state, snapshot, first turn', () => {
  const { st, evs } = game();
  assert.strictEqual(st.mode, 'duel');
  assert.strictEqual(st.rounds, 25);
  assert.strictEqual(st.finalFrom, 22);
  assert.strictEqual(st.comebackLap, 300);
  for (const [r, f] of [[20, 18], [30, 26], [12, 10]]) assert.strictEqual(ZB.newGame({ mode: 'duel', rounds: r, players: [{ name: 'a' }, { name: 'b' }] }).finalFrom, f);
  assert.deepStrictEqual(types(evs), ['turn', 'potup', 'energy']);
  assert.strictEqual(find(evs, 'potup').amt, D.potUp);
  assert.deepStrictEqual(find(evs, 'energy'), Object.assign({ t: 'energy', p: 0, amt: 2, n: 7, why: 'turn' }, { s: find(evs, 'energy').s }));
  assert.deepStrictEqual(st.wait, { k: 'roll', p: 0, mults: [1, 2, 3] });
  const s = evs[0].s;
  for (const k of ['mode', 'final', 'mult', 'energy', 'bounties', 'rounds']) assert.ok(k in s, 'snapshot has ' + k);
  assert.strictEqual(s.bounties.length, 3);
  assert.throws(() => ZB.newGame({ mode: 'duel', players: [{ name: 'a' }, { name: 'b' }, { name: 'c' }] }));
});

test('multiplier: energy cost, mult before dice, toll ×3 both ways, buyout offer', () => {
  const { st } = game({ setup: (st) => { st.owner[29] = 1; st.players[0].pos = 25; setBounties(st, ['lap', 'pot', 'game']); } });
  const toll = ZB.toll(st, 29);
  assert.strictEqual(toll, ZB.cityToll(400, 0, 1, st));
  assert.strictEqual(toll, Math.round((400 * ZB.RULES.rate[0] * D.tollFactor) / 5) * 5);
  const cash = st.players.map((p) => p.cash);
  dice(1, 3);
  const evs = ZB.act(st, { type: 'roll', m: 3 });
  assert.deepStrictEqual(types(evs).slice(0, 2), ['mult', 'dice']);
  assert.strictEqual(find(evs, 'mult').cost, 4);
  assert.strictEqual(st.players[0].energy, 3);
  const pay = find(evs, 'pay');
  assert.strictEqual(pay.amt, toll * 3);
  assert.strictEqual(pay.m, 3);
  assert.strictEqual(st.players[1].cash, cash[1] + toll * 3);
  assert.deepStrictEqual(st.wait, { k: 'buyout', p: 0, i: 29, cost: Math.round(D.buyout * 400 / 10) * 10 });
  const bc = st.wait.cost;
  assert.strictEqual(ZB.ai(st).type, 'buyout');
  // yes: the deed flips, level kept, cash to the old owner
  const before = st.players.map((p) => p.cash);
  const ev2 = ZB.act(st, { type: 'buyout', yes: true });
  assert.deepStrictEqual(find(ev2, 'buyout'), Object.assign({ t: 'buyout', p: 0, from: 1, i: 29, amt: bc }, { s: find(ev2, 'buyout').s }));
  assert.strictEqual(st.owner[29], 0);
  assert.strictEqual(st.players[0].cash, before[0] - bc);
  assert.strictEqual(st.players[1].cash, before[1] + bc);
  assert.strictEqual(st.mult, 1, 'multiplier ends with the turn');
});

test('unaffordable multiplier plays as x1; no buyout on landmarks; decline → nobuyout', () => {
  const { st } = game({ setup: (st) => { st.owner[29] = 1; st.level[29] = 3; st.players[0].pos = 25; st.players[0].energy = 0; st.players[0].cash = 50000; } });
  dice(1, 3);
  const evs = ZB.act(st, { type: 'roll', m: 3 });
  assert.strictEqual(find(evs, 'mult').m, 1);
  assert.ok(!find(evs, 'pay').m);
  assert.ok(!st.wait || st.wait.k !== 'buyout', 'landmarks cannot be bought out');
  const g = game({ setup: (st) => { st.owner[29] = 1; st.players[0].pos = 25; } });
  dice(1, 3);
  ZB.act(g.st, { type: 'roll' });
  const ev = ZB.act(g.st, { type: 'buyout', yes: false });
  assert.strictEqual(ev[0].t, 'nobuyout');
  assert.strictEqual(g.st.owner[29], 1);
});

test('shield blocks a toll (multiplied amount reported), and blocks a raid', () => {
  const { st } = game({ setup: (st) => { st.owner[29] = 1; st.players[0].pos = 25; st.players[0].shield = 1; } });
  dice(1, 3);
  const evs = ZB.act(st, { type: 'roll', m: 2 });
  const use = find(evs, 'shield-use');
  assert.strictEqual(use.amt, ZB.toll(st, 29) * 2);
  assert.strictEqual(st.players[0].shield, 0);
  assert.ok(!find(evs, 'pay'));
  // raid against a shield
  const g = game({ setup: (st) => { st.owner[21] = 1; st.level[21] = 2; st.players[1].shield = 2; st.players[0].pos = 9; } });
  g.st.wait = { k: 'raid', p: 0, opts: [21] };
  const ev = ZB.act(g.st, { type: 'raid', i: 21 });
  assert.strictEqual(ev[0].t, 'raid-block');
  assert.strictEqual(g.st.players[1].shield, 1);
  assert.strictEqual(g.st.level[21], 2);
});

test('raid: level −1, then the deed goes back to the bank; raid bounty', () => {
  const { st } = game({ setup: (st) => { st.owner[21] = 1; st.level[21] = 1; setBounties(st, ['raid', 'lap', 'pot']); } });
  st.wait = { k: 'raid', p: 0, opts: [21] };
  let evs = ZB.act(st, { type: 'raid', i: 21 });
  assert.deepStrictEqual([evs[0].t, evs[0].lv, evs[0].o], ['raid', 0, 1]);
  assert.strictEqual(find(evs, 'bounty').id, 'raid');
  assert.strictEqual(find(evs, 'bounty').prize.shield, 1);
  assert.strictEqual(st.players[0].shield, 1);
  st.wait = { k: 'raid', p: 0, opts: [21] };
  evs = ZB.act(st, { type: 'raid', i: 21 });
  assert.strictEqual(evs[0].lv, -1);
  assert.strictEqual(st.owner[21], -1);
  // invalid targets are ignored
  st.wait = { k: 'raid', p: 0, opts: [5] };
  assert.deepStrictEqual(ZB.act(st, { type: 'raid', i: 21 }), []);
});

test('fly corner: raid option; raid-call with nothing to hit → raid-miss ×multiplier', () => {
  const { st } = game({ setup: (st) => { st.players[0].pos = 5; } });
  dice(2, 2);
  let evs = ZB.act(st, { type: 'roll', m: 2 });
  assert.strictEqual(st.wait.k, 'fly');
  assert.strictEqual(st.wait.raid, true);
  const cash = st.players[0].cash;
  evs = ZB.act(st, { type: 'raid-call' });
  const miss = find(evs, 'raid-miss');
  assert.strictEqual(miss.amt, D.raidMiss * 2);
  assert.strictEqual(miss.m, 2);
  assert.strictEqual(st.players[0].cash, cash + D.raidMiss * 2);
  // with an opponent city: raid wait
  const g = game({ setup: (st) => { st.players[0].pos = 5; st.owner[12] = 1; } });
  dice(2, 2);
  ZB.act(g.st, { type: 'roll' });
  ZB.act(g.st, { type: 'raid-call' });
  assert.deepStrictEqual(g.st.wait, { k: 'raid', p: 0, opts: [12] });
  assert.strictEqual(ZB.ai(g.st).i, 12);
});

test('lap: multiplier, final ×2, comeback lap bonus and energy', () => {
  // rounds 3 → final from round 1
  const { st, evs } = game({ rounds: 3, comeback: true, setup: (st) => { st.players[0].pos = 26; st.players[1].cash = 9000; } });
  assert.strictEqual(evs[0].t, 'final');
  assert.strictEqual(st.final, true);
  assert.deepStrictEqual(st.wait.mults, [1, 2, 3, 5]);
  const cb = evs.find((e) => e.t === 'energy' && e.why === 'comeback');
  assert.ok(cb && cb.amt === D.comebackEnergy, 'comeback energy');
  dice(2, 3);
  const ev = ZB.act(st, { type: 'roll', m: 5 });
  assert.strictEqual(find(ev, 'mult').m, 5);
  const lap = find(ev, 'lap');
  assert.strictEqual(lap.amt, (ZB.RULES.lap + st.comebackLap) * D.finalLap * 5);
  assert.deepStrictEqual([lap.m, lap.x, lap.cb], [5, 2, st.comebackLap]);
});

test('final phase: tolls ×2 and the final event once', () => {
  const { st } = game({ rounds: 3, setup: (st) => { st.owner[29] = 1; st.players[0].pos = 25; } });
  dice(1, 3);
  const evs = ZB.act(st, { type: 'roll' });
  const pay = find(evs, 'pay');
  assert.strictEqual(pay.amt, ZB.toll(st, 29) * 2);
  assert.strictEqual(pay.x, 2);
  assert.ok(!('m' in pay));
});

test('bounties: claim, prize, energy event, refill with a different id; double / big / mult', () => {
  const { st } = game({ setup: (st) => { setBounties(st, ['double', 'big', 'mult']); } });
  dice(5, 5);
  const evs = ZB.act(st, { type: 'roll', m: 2 });
  const claimed = evs.filter((e) => e.t === 'bounty').map((e) => e.id);
  assert.deepStrictEqual(claimed, ['double', 'big', 'mult']);
  const t = types(evs);
  assert.ok(t.indexOf('bounty-new') > t.indexOf('bounty'));
  const en = evs.filter((e) => e.t === 'energy' && e.why === 'bounty');
  assert.strictEqual(en.length, 3);
  assert.ok(st.players[0].energy <= D.energyMax);
  const ids = st.bounties.map((b) => b.id);
  assert.strictEqual(new Set(ids).size, 3);
  // 'big' cash is multiplied for the mover
  const big = evs.find((e) => e.t === 'bounty' && e.id === 'big');
  assert.strictEqual(big.prize.cash, ZB.BOUNTIES.big.prize.cash * 2);
  assert.strictEqual(big.m, 2);
});

test('double bounty prize: a raid right away, then the move continues', () => {
  const { st } = game({ setup: (st) => { setBounties(st, ['double', 'pot', 'game']); st.owner[21] = 1; st.level[21] = 1; } });
  dice(2, 2);
  const evs = ZB.act(st, { type: 'roll' });
  assert.strictEqual(find(evs, 'bounty').prize.raid, 1);
  assert.deepStrictEqual(st.wait, { k: 'raid', p: 0, opts: [21] });
  assert.ok(!find(evs, 'move'), 'raid comes before the move');
  const ev2 = ZB.act(st, ZB.ai(st));
  assert.strictEqual(ev2[0].t, 'raid');
  assert.ok(find(ev2, 'move'));
});

test('toll bounty goes to the owner, unmultiplied', () => {
  const { st } = game({ setup: (st) => { st.owner[29] = 1; st.players[0].pos = 25; setBounties(st, ['toll', 'pot', 'game']); } });
  dice(1, 3);
  const evs = ZB.act(st, { type: 'roll', m: 2 });
  const b = find(evs, 'bounty');
  assert.strictEqual(b.p, 1);
  assert.strictEqual(b.prize.cash, ZB.BOUNTIES.toll.prize.cash);
  assert.ok(!('m' in b));
});

test('trio bounty and monopoly win', () => {
  const { st } = game({ setup: (st) => {
    setBounties(st, ['trio', 'pot', 'game']);
    for (const i of [5, 7, 8, 10, 11, 12, 26]) st.owner[i] = 0;
    st.players[0].pos = 24; st.players[0].cash = 5000;
  } });
  dice(1, 2);
  ZB.act(st, { type: 'roll' });
  assert.deepStrictEqual(st.wait, { k: 'buy', p: 0, i: 27 });
  const evs = ZB.act(st, { type: 'buy', yes: true });
  assert.strictEqual(find(evs, 'bounty').id, 'trio');
  const over = find(evs, 'over');
  assert.strictEqual(over.why, 'monopoly');
  assert.deepStrictEqual(over.regions.sort(), ['gulf', 'mid', 'se']);
  assert.strictEqual(st.over.rank[0].p, 0);
  assert.strictEqual(st.wait, null);
});

test('bounty expiry and pot growth over turns', () => {
  const { st } = game();
  st.bounties.forEach((b, k) => { b.ttl = k === 0 ? 2 : 1; });
  const old = st.bounties.map((b) => b.id), pot0 = st.pot;
  // end player 1's turn: the round wraps
  st.cur = 1; st.wait = null; st.queue = [{ op: 'next' }];
  const evs = ZB.begin(st);
  assert.strictEqual(st.round, 2);
  const exp = evs.filter((e) => e.t === 'bounty-new');
  assert.deepStrictEqual(exp.map((e) => [e.b, e.expired]), [[1, true], [2, true]]);
  assert.strictEqual(st.bounties[0].id, old[0]);
  assert.strictEqual(st.bounties[0].ttl, 1);
  assert.strictEqual(new Set(st.bounties.map((b) => b.id)).size, 3);
  assert.strictEqual(st.pot, pot0 + D.potUp);
  assert.strictEqual(find(evs, 'potup').pot, st.pot);
});

test('every duel wait has an AI answer the engine accepts', () => {
  const kinds = {};
  for (let g = 0; g < 200; g++) {
    ZB.setRandom(require('./lib').mulberry32(g));
    const st = ZB.newGame({ mode: 'duel', players: [{ name: 'a' }, { name: 'b' }] });
    ZB.begin(st);
    while (!st.over) {
      kinds[st.wait.k] = (kinds[st.wait.k] || 0) + 1;
      const w = JSON.stringify(st.wait), evs = ZB.act(st, ZB.ai(st));
      assert.ok(evs.length || JSON.stringify(st.wait) !== w, 'AI answer accepted for ' + w);
    }
  }
  for (const k of ['roll', 'buy', 'up', 'fly', 'buyout', 'raid', 'fun', 'wheel', 'quiz', 'hilo', 'bet']) assert.ok(kinds[k], 'saw wait ' + k);
  ZB.setRandom(() => (queue.length ? queue.shift() : 0.37));
});

console.log(`duel rules OK (${n} tests)`);
