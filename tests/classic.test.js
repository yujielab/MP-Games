// Classic regression: seeded AI games must play out event-for-event exactly like the engine before duel mode,
// and money must be conserved (all cash moves between players, the pot and the bank are accounted for).
'use strict';
const assert = require('assert');
const { load, play } = require('./lib');

const NEW = load('src/engine.js');
const OLD = load('tests/fixtures/engine-classic-v2.js');

const GAMES = +(process.argv[2] || 400);
let events = 0;
for (let g = 0; g < GAMES; g++) {
  const n = 2 + (g % 3), rounds = [0, 10, 20, 30][g % 4];
  const cfg = { players: Array.from({ length: n }, (_, i) => ({ name: 'P' + i, ai: i % 2 === 0 })), rounds };
  if (g % 5 === 0) cfg.players.forEach((p) => { p.ai = true; });
  const a = [], b = [];
  // the new engine keeps per-player stats and the final worth list in the state (not in events): compare without them
  const bare = (st) => JSON.stringify(Object.assign({}, st, { stats: undefined, over: st.over && Object.assign({}, st.over, { worth: undefined }) }));
  const stA = play(NEW, cfg, 1000 + g, (evs, st, act) => a.push(JSON.stringify(act), JSON.stringify(evs), bare(st)));
  play(OLD, cfg, 1000 + g, (evs, st, act) => b.push(JSON.stringify(act), JSON.stringify(evs), bare(st)));
  assert.strictEqual(a.length, b.length, `game ${g}: different number of steps`);
  for (let k = 0; k < a.length; k++) {
    if (a[k] !== b[k]) {
      console.error('first difference at step', k, '\nnew:', a[k].slice(0, 600), '\nold:', b[k].slice(0, 600));
      process.exit(1);
    }
  }
  assert.ok(stA.over, `game ${g} did not finish`);
  assert.ok(stA.mode === undefined && !('energy' in stA.players[0]) && !('bounties' in stA), 'classic state has no duel fields');
  // classic stats are kept in the state and add up
  assert.strictEqual(stA.stats.length, n);
  assert.deepStrictEqual(stA.over.worth.length, n);
  const tin = stA.stats.reduce((x, y) => x + y.tollsIn, 0), tout = stA.stats.reduce((x, y) => x + y.tollsOut, 0);
  assert.strictEqual(tin, tout, 'tolls in = tolls out');
  events += a.length;
}

// Money conservation in classic: cash + pot only changes by the bank flows that events report.
{
  const ZB = NEW;
  for (let g = 0; g < 100; g++) {
    let prev = null, pending = 0;
    play(ZB, { players: [{ name: 'a', ai: true }, { name: 'b', ai: true }, { name: 'c', ai: true }], rounds: 20 }, 5000 + g, (evs) => {
      for (const e of evs) {
        const s = e.s, now = s.cash.reduce((x, y) => x + y, 0) + s.pot;
        if (prev !== null && e.t !== 'bust') {
          let bank = 0;
          if ((e.t === 'gain' && e.why !== 'pot') || e.t === 'lap' || e.t === 'sell') bank = e.amt;
          if (e.t === 'buy' || e.t === 'up' || e.t === 'stake') bank = -e.amt;
          const diff = now - prev - bank - pending;
          assert.ok(diff === 0, `game ${g}: money leak ${diff} at ${JSON.stringify(e).slice(0, 200)}`);
        }
        pending = 0;
        // a lost Vegas stake moves from the table into the pot after the 'hilo' event; the stake itself left the player at 'stake'
        if (e.t === 'hilo' && !e.ok && e.stake) pending = e.stake;
        prev = now;
      }
    });
  }
}
console.log(`classic regression OK: ${GAMES} seeded games identical to the pre-duel engine (${events} steps compared); money conserved in 100 games`);
