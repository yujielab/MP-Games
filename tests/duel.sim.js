// Duel simulation: N seeded AI-vs-AI duels (default 2000). Fails on any exception, loop, unanswered wait or broken
// invariant, then prints the balance stats used for tuning (see notes/engine.md).
// Usage: node tests/duel.sim.js [games] [--json] [--rounds 15]
//        TUNE='{"DUEL":{"buyout":2.5}}' node tests/duel.sim.js 500   (try other numbers without editing the engine)
'use strict';
const assert = require('assert');
const { load, play } = require('./lib');

const args = process.argv.slice(2);
const GAMES = +(args.find((a) => /^\d+$/.test(a)) || 2000);
const JSON_OUT = args.includes('--json');
const ri = args.indexOf('--rounds'), ROUNDS = ri >= 0 ? +args[ri + 1] : 30;
// "trailing at 60% of the game": the worth gap at the start of this round; "mid": at the start of the middle round
const R60 = Math.floor(0.6 * ROUNDS) + 1, RMID = Math.floor(0.5 * ROUNDS) + 1;
const ZB = load('src/engine.js');
if (process.env.TUNE) {
  const t = JSON.parse(process.env.TUNE);
  if (t.DUEL) Object.assign(ZB.DUEL, t.DUEL);
  if (t.RULES) Object.assign(ZB.RULES, t.RULES);
  if (t.AI) Object.assign(ZB.AI_DUEL, t.AI);
  if (t.BOUNTIES) for (const k in t.BOUNTIES) Object.assign(ZB.BOUNTIES[k].prize, t.BOUNTIES[k]);
}

const worthOf = (s, p) => s.cash[p] + s.owner.reduce((a, o, i) => a + (o === p ? ZB.invested({ level: s.level }, i) : 0), 0);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const pct = (a, q) => { const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(q * b.length))]; };

const S = {
  spendNo: [], oppShare: [], reacts: [], reactOffers: [], gapMid: [], gapEnd: [], bank: [], tolls: [], cash8: [], turns: [], rolls: [], rounds: [], why: {}, seatWins: [0, 0], trailing10: 0, trailing10Won: 0, bounties: [], bountyIds: {},
  mult: {}, raids: [], raidBlocks: [], raidMiss: [], buyouts: [], buyoutOffers: [], tollBlocks: [], finalLeadChanges: [],
  leadChanges: [], margins: [], comeback: [], bigSwings: [], tollMax: [], potWins: [], busts: 0, allin: 0, finalReached: 0,
};
const t0 = Date.now();
for (let g = 0; g < GAMES; g++) {
  const cfg = { mode: 'duel', players: [{ name: 'A', ai: true }, { name: 'B', ai: true }], rounds: ROUNDS };
  const c = { spendAsk: 0, spendNo: 0, opp: 0, reacts: 0, reactOffers: 0, allin: false, bank: 0, tolls: 0, cash8: null, rolls: 0, turns: 0, bounties: 0, raids: 0, raidBlocks: 0, raidMiss: 0, buyouts: 0, offers: 0, tollBlocks: 0, finalLC: 0, lc: 0, cb: 0, big: 0, tollMax: 0, pot: 0 };
  let leader = 0, at10 = null, lastMult = null, mid = null;
  const st = play(ZB, cfg, 777000 + g, (evs, st, a) => {
    for (const e of evs) {
      const s = e.s;
      // invariants
      assert.strictEqual(s.mode, 'duel');
      for (let p = 0; p < 2; p++) {
        assert.ok(s.cash[p] >= 0 && Number.isInteger(s.cash[p]), `seed ${g}: bad cash ${s.cash[p]}`);
        assert.ok(s.energy[p] >= 0 && s.energy[p] <= ZB.DUEL.energyMax, `seed ${g}: bad energy ${s.energy[p]}`);
        assert.ok(s.shield[p] >= 0 && s.shield[p] <= ZB.DUEL.shieldMax, `seed ${g}: bad shield ${s.shield[p]}`);
      }
      assert.strictEqual(s.bounties.length, 3);
      assert.strictEqual(new Set(s.bounties.map((b) => b.id)).size, 3, 'bounties on the board are distinct');
      switch (e.t) {
        case 'turn': if (s.round === 8 && c.cash8 === null) c.cash8 = s.cash[0] + s.cash[1]; c.turns++; if (s.round === R60 && at10 === null) at10 = worthOf(s, 0) - worthOf(s, 1);
          if (s.round === RMID && mid === null) mid = { gap: Math.abs(worthOf(s, 0) - worthOf(s, 1)), tot: worthOf(s, 0) + worthOf(s, 1) };
          break;
        case 'mult': S.mult[e.m] = (S.mult[e.m] || 0) + 1; lastMult = e; break;
        case 'dice': c.rolls++; assert.ok(lastMult && lastMult.p === e.p, 'mult comes before dice'); lastMult = null; break;
        case 'bounty': c.bank += e.prize.cash; c.bounties++; S.bountyIds[e.id] = (S.bountyIds[e.id] || 0) + 1; break;
        case 'raid': c.raids++; break;
        case 'raid-block': c.raidBlocks++; break;
        case 'raid-miss': c.bank += e.amt; c.raidMiss++; break;
        case 'buyout': c.buyouts++; c.opp += e.amt; break;
        case 'react': c.reacts++; break;
        case 'shield-use': c.tollBlocks++; break;
        case 'energy': if (e.why === 'comeback') c.cb++; break;
        case 'bust': if (s.round === ROUNDS && e.p === s.cur) c.allin = true; break;
        case 'pot': c.bank += e.amt; c.pot++; break;
        case 'pay': if (e.why === 'toll') c.opp += e.amt; if (e.why === 'toll') c.tolls += e.amt; if (e.why === 'toll') c.tollMax = Math.max(c.tollMax, e.amt); if (e.amt >= 500) c.big++; break;
        case 'gain': case 'lap': if (e.why !== 'pot') c.bank += e.amt; if (e.amt >= 500) c.big++; break;
      }
      const d = worthOf(s, 0) - worthOf(s, 1), l = d > 0 ? 1 : d < 0 ? -1 : 0;
      if (l && leader && l !== leader) { c.lc++; if (s.final) c.finalLC++; }
      if (l) leader = l;
    }
    if (st.wait && st.wait.k === 'buyout') c.offers++;
    if (st.wait && st.wait.k === 'react') c.reactOffers++;
    if (a && (a.type === 'buy' || a.type === 'up')) { c.spendAsk++; if (!a.yes) c.spendNo++; }
  });
  assert.ok(st.over);
  if (st.final) S.finalReached++;
  const win = st.over.rank[0].p;
  S.turns.push(c.turns); S.rolls.push(c.rolls); S.rounds.push(st.round);
  S.why[st.over.why] = (S.why[st.over.why] || 0) + 1;
  S.seatWins[win]++;
  if (st.over.why === 'last') { S.busts++; if (c.allin) S.allin++; }
  if (at10 !== null && at10 !== 0) { S.trailing10++; if ((at10 < 0 ? 0 : 1) === win) S.trailing10Won++; }
  S.bounties.push(c.bounties); S.raids.push(c.raids); S.raidBlocks.push(c.raidBlocks); S.raidMiss.push(c.raidMiss);
  S.buyouts.push(c.buyouts); S.buyoutOffers.push(c.offers); S.tollBlocks.push(c.tollBlocks);
  S.finalLeadChanges.push(c.finalLC); S.leadChanges.push(c.lc); S.comeback.push(c.cb); S.bigSwings.push(c.big);
  S.spendNo.push(c.spendNo / Math.max(1, c.spendAsk));
  S.oppShare.push(c.opp / Math.max(1, c.opp + c.bank)); S.reacts.push(c.reacts); S.reactOffers.push(c.reactOffers);
  S.bank.push(c.bank); S.tolls.push(c.tolls); if (c.cash8 !== null) S.cash8.push(c.cash8);
  S.tollMax.push(c.tollMax); S.potWins.push(c.pot);
  if (st.over.why === 'rounds') {
    const r = st.over.rank;
    if (mid) { S.gapMid.push(mid.gap / mid.tot); S.gapEnd.push((r[0].worth - r[1].worth) / (r[0].worth + r[1].worth)); }
    S.margins.push((r[0].worth - r[1].worth) / Math.max(1, r[0].worth + r[1].worth));
  }
}

const avg = (a) => (a.length ? sum(a) / a.length : 0);
const multTotal = sum(Object.values(S.mult));
const out = {
  games: GAMES, rounds: ROUNDS, ms: Date.now() - t0,
  turnsAvg: +avg(S.turns).toFixed(1), turnsP10: pct(S.turns, 0.1), turnsP50: pct(S.turns, 0.5), turnsP90: pct(S.turns, 0.9), rollsAvg: +avg(S.rolls).toFixed(1),
  why: S.why, seat0WinPct: +(100 * S.seatWins[0] / GAMES).toFixed(1),
  trailingAt60WinsPct: +(100 * S.trailing10Won / Math.max(1, S.trailing10)).toFixed(1),
  bountiesPerGame: +avg(S.bounties).toFixed(2), bountiesPerTurn: +(avg(S.bounties) / avg(S.turns)).toFixed(2),
  gapMidPct: +(100 * avg(S.gapMid)).toFixed(1), gapEndPct: +(100 * avg(S.gapEnd)).toFixed(1), bountiesP10: pct(S.bounties, 0.1),
  multUsePct: Object.fromEntries(Object.entries(S.mult).map(([m, k]) => ['x' + m, +(100 * k / multTotal).toFixed(1)])),
  raidsPerGame: +avg(S.raids).toFixed(2), raidBlocksPerGame: +avg(S.raidBlocks).toFixed(2), raidMissPerGame: +avg(S.raidMiss).toFixed(2),
  buyoutsPerGame: +avg(S.buyouts).toFixed(2), buyoutOffersPerGame: +avg(S.buyoutOffers).toFixed(2), tollBlocksPerGame: +avg(S.tollBlocks).toFixed(2),
  leadChangesPerGame: +avg(S.leadChanges).toFixed(2), finalLeadChangesPerGame: +avg(S.finalLeadChanges).toFixed(2),
  gamesWithFinalLeadChangePct: +(100 * S.finalLeadChanges.filter((x) => x > 0).length / GAMES).toFixed(1),
  comebackTurnsPerGame: +avg(S.comeback).toFixed(2), bigMoments500PerGame: +avg(S.bigSwings).toFixed(2),
  oppIncomePct: +(100 * avg(S.oppShare)).toFixed(1), buyUpDeclinedPct: +(100 * avg(S.spendNo)).toFixed(1), reactsPerGame: +avg(S.reacts).toFixed(2), reactOffersPerGame: +avg(S.reactOffers).toFixed(2),
  bankIncomePerGame: Math.round(avg(S.bank)), tollsPerGame: Math.round(avg(S.tolls)), cashBothRound8: Math.round(avg(S.cash8)),
  bustPct: +(100 * S.busts / GAMES).toFixed(1), bustLastRoundMoverPct: +(100 * S.allin / GAMES).toFixed(1),
  biggestTollMedian: pct(S.tollMax, 0.5), potWinsPerGame: +avg(S.potWins).toFixed(2),
  closeGamesPct: +(100 * S.margins.filter((m) => m < 0.15).length / Math.max(1, S.margins.length)).toFixed(1),
  bountyIds: S.bountyIds,
};
if (JSON_OUT) console.log(JSON.stringify(out));
else {
  console.log(`duel simulation OK: ${GAMES} games, no exceptions, loops or unanswered waits (${out.ms} ms)`);
  for (const [k, v] of Object.entries(out)) if (k !== 'ms' && k !== 'games') console.log(`  ${k.padEnd(28)} ${typeof v === 'object' ? JSON.stringify(v) : v}`);
}
