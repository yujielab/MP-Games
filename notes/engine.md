# ENGINE track notes (duel mode)

## Contract notes (read first, UI track)

No deviations from SPEC §3: every wait, action, event and snapshot field has the name and fields the spec gives.
The items below are clarifications and **additive** extras.

- **Duel numbers live in `ZB.DUEL`** (and bounty text/prizes in `ZB.BOUNTIES`). Read them; don't hard-code.
  Current duel numbers that differ from the SPEC §2 starting points (round 2, SPEC §8): **20 / 30 / 40 rounds,
  default 30**; final phase **15% of the rounds, at least 3** (3 / 5 / 6; `st.finalFrom`, `ZB.finalRounds(r)`);
  final tolls **×1.5** (spec ×2); comeback from round **ceil(0.25 × rounds)**, below **80%** of the opponent's
  worth **and** at least **$600** behind, **+2⚡**, lap bonus **$400 + $20 × rounds** (800 / 1000 / 1200), added
  **unmultiplied** (`st.comebackLap`, in the snapshot); duel lap pay **$100** (`DUEL.lap`; classic keeps $150);
  duel toll table **`DUEL.rate` = [0.6, 1.1, 1.6, 2.0] × price × `DUEL.tollFactor` 0.7** (classic 0.15/0.75/1.8/3.5);
  bounty cash **× 0.4** (`DUEL.bountyCash`; the real prize is in each bounty's `prize`, read it from the snapshot,
  not from `ZB.BOUNTIES`); trip fund **+$10** per turn; seat 1 starts **+$250**; buyout **1.5×** invested;
  x2 **1⚡** (x3 4⚡, x5 7⚡); `double` bounty **2⚡ + a raid**; `card` bounty needs 1 draw; bounties expire after
  **6** rounds. `DUEL.buyFactor` / `DUEL.upFactor` exist (both 1 now): use `ZB.priceOf(i, s)` / `ZB.upCost(i, s)`.
  Reasons are in "Tuning decisions" below.
- **Duel tolls**: `ZB.toll(s, i)` already returns the duel toll when `s` is a duel state or snapshot (it has
  `mode:'duel'`). For toll tables use `ZB.cityToll(price, lv, k, s)` — the new optional 4th argument makes it a duel
  toll — and `ZB.parkFee(nParks, s)` for park fees (instead of `RULES.park[n-1]`). Classic calls are unchanged.
- `wait.mults` on a duel roll lists the multipliers of the phase (`[1,2,3]`, final `[1,2,3,5]`), **not** filtered by
  energy, so the UI can grey out what the player cannot afford. Costs: `ZB.DUEL.multCost` (`{1:0,2:2,3:4,5:7}`).
  An unaffordable or unknown `m` in `{type:'roll', m}` is played as x1. (The SPEC's 2⚡ for x2 is now 1⚡.) `mult` is emitted on every duel roll (also x1).
- Duel wheel: `ZB.WHEEL_DUEL` (or `ZB.wheelOf(st)`) — `WHEEL` with 谢谢参与 replaced by `{ b:'拆迁队', k:'raid' }`.
  The `wheel` event's `seg` indexes that list in a duel.
- New card kinds (duel only, appended with `duel: true`, never dealt in classic so classic indexes are unchanged):
  `ZB.CHANCE`: 3 × `k:'raid'` (拆迁队, 拆迁队, 城市更新) and `k:'energy'` 能量饮料 (`a: 3`, emits `energy` with
  `why:'card'`); `ZB.FATE`: 1 × `k:'raid'` (地产风云). The UI's card text switch needs cases for `raid` and `energy`.
- **Bounties** in `st.bounties` / snapshot also carry `ttl` (rounds left before an unclaimed bounty is swapped).
  At the start of each round `ttl` drops; at 0 the slot gets a new bounty: `bounty-new { b, id, expired: true }`
  (no `bounty` event before it). `ZB.BOUNTIES[id] = { x, need, prize }`.
- **Raid as a bounty prize**: `prize.raid` (1 for `double`). After `bounty`/`bounty-new` the engine starts the raid
  right away: a `raid` wait for the claimant (or `raid-miss` if the opponent owns no city), before the move goes on.
- `bounty` event: `prize` always has the keys `{cash, energy, shield, raid}`. If the claimant is the mover and the move
  has a multiplier, the **cash** part is multiplied (it is cash won by the move) and the event has `m`. When the prize
  has energy, an `energy` event (`why:'bounty'`) follows; the shield is not announced separately. Then `bounty-new`.
- `lap` in a duel may carry `cb` (the comeback bonus included in `amt`), `x` (final ×2) and `m`.
  `pay`, `shield-use`, `due` and the `raise` wait carry `m` / `x` when they applied. `pot` carries `m`.
- **`bounty-progress { p, b, id, have }`** (new event, duel only): a player's progress on bounty slot `b` rose
  without completing it (completion emits `bounty` instead).
- **Hi-lo payout fields** (duel only): the `hilo` wait has `pay` = what `stop` would pay right now (Vegas: stake back
  + winnings above it × multiplier; carnival: win × multiplier); a running (not done) `hilo` event has the same `pay`.
  A lost Vegas stake is added to the trip fund *before* the `hilo` event, which then carries `lost` (the stake).
- **`ZB.forecast` stop values**: each stop has `mp` (the x1 part the move multiplier scales: tolls incl. the final
  factor, lap pay, gas, pot, bounty cash) and `fp` (the part it does not: comeback lap bonus, final snow fine); the
  cash at multiplier m is exactly `m * mp + fp` (`amt` = `mp + fp`). Stops with `react: true` (owner has the energy to
  加价) also have `reactByMult: { m: cash }`, the value if the owner raises the toll (a ready number per m because
  the engine rounds the raised toll to $5). `byMult[m]` also has `worstReact` / `worstReactI`. A test lands on every
  deterministic stop at every multiplier and checks these against the real cash change.
- **Strict action validation** (classic and duel): `yes` must be a boolean (buy, up, bet, buyout); `fly.to` must be
  `null` or one of `opts`; `answer.a`, `sell.i`, `raid.i` must be integers in range (`sell.i` an own property,
  `raid.i` in `opts`); a duel `roll.m` must be omitted or one of `mults` (unaffordable still plays as x1);
  `pick.o`, `fun.g`, `hilo.g` from their fixed sets. Anything else returns `[]` and leaves the state untouched.
- `st.mult` returns to 1 as soon as a move ends (before a doubles re-roll wait and before the game ends).
- A `trio` (or any bounty) that is refilled and met on the spot is never multiplied: only bounties completed by the
  move itself are.
- **`raid-call { p }`** (new event) is emitted when a `{type:'raid-call'}` is accepted at the fly corner, before the
  `raid` wait / `raid-miss`, so a host can tell an accepted call from an ignored action.
- **Hi-lo payouts in a duel**: the Vegas stake comes back unmultiplied and only the winnings above it are multiplied
  (`gain` has `m` only then); `cashout.amt` is the amount actually paid. `stop` at step 0 is a plain refund.
  Invalid hi-lo guesses are ignored and the wait stays (it used to be cleared).
- `ZB.deckSize(mode, 'chance' | 'fate')` gives the number of cards dealt in that mode (classic excludes the
  duel-only cards appended to `ZB.CHANCE` / `ZB.FATE`).
- The `energy` event after a bounty reports the energy actually gained (capped at 12), not the nominal prize.
- At a round wrap the new turn's `cur` is set and the multiplier reset before expired bounties are refilled, so an
  instantly completed refill (e.g. `trio`) is never multiplied; the player whose turn starts is checked first.
- `raid-miss` carries `m` when > 1. `over` for a monopoly has `p` (the winner, also `rank[0]`) and `regions`.
- Snapshot in a duel also has `finalFrom`.
- The 航天中心 fly wait is always offered in a duel (`raid:true`), even when `opts` is empty.
- `energy` with `why:'turn'` is only emitted when energy actually rose (not at the cap); `why:'comeback'` is always
  emitted on a comeback turn (amt may be 0 at the cap). Event order at a duel turn start:
  `final` (once) → `turn` → `potup` → `energy` (turn) → `energy` (comeback).
- Bounty progress rules: `trio` is checked whenever ownership changes (buy, buyout) and when a `trio` is drawn;
  `buy` counts buyouts too; `park` = landing on any park; `pot` = landing on Hawaii; `game` = choosing a carnival
  game; `up` = paid and free (card) upgrades; `toll` = the owner collecting a toll (not when a shield blocked it);
  `double`, `big`, `mult` are checked right after `dice`.
- Buyout is offered only after a toll was actually paid (not when a shield blocked it), on a city (not a park),
  and only if no other decision is pending at that moment.
- Comeback check uses worth plus the player's net buyout premium (price above invested value), so buying out cannot
  be used to fall behind on purpose. Hidden per-player fields `cb` and `prem` exist in duel state.

## Classic

Classic rules are unchanged (SPEC §2.9). `tests/classic.test.js` replays 400 seeded classic games (2–4 players,
open-ended and 10/20/30 rounds, mixed AI/human seats driven by `ZB.ai`) against a frozen copy of the pre-duel engine
(`tests/fixtures/engine-classic-v2.js`) and requires every action, event list and full state to be byte-identical,
then checks money conservation in 100 more games. I made no classic rule changes: any change would break exact
replay, and the spec reserves classic improvements for presentation.

One harmless difference: an invalid carnival choice (`{type:'fun', g:'nonsense'}`) used to emit a stray `fun` event;
it is now ignored like any other invalid action.

## Tests

```
node tests/run.js                 # everything, ~10 s
node tests/classic.test.js [n]    # classic regression (default 400 games)
node tests/duel.rules.test.js     # 26 scripted scenarios: duel rules and review regressions
node tests/fuzz.test.js           # malformed actions are ignored without a trace
node tests/duel.sim.js [n] [--rounds r] [--json]     # n AI-vs-AI duels (default 2000, 25 rounds) + stats
node tests/duel.ai.js [n]         # AI head-to-head against weakened versions of itself
node tests/tune.js 1500 '{"name":"x","rounds":30,"DUEL":{"buyout":2}}' ...   # compare variants in parallel
```

The simulation asserts on every event: cash ≥ 0 and integer, 0 ≤ energy ≤ 12, 0 ≤ shield ≤ 3, three distinct
bounties, `mult` before every `dice`, every wait answered by `ZB.ai` and accepted by the engine, no engine loop,
every game ends.

## Final stats per length (3000 seeded AI-vs-AI duels each; round 2)

| stat | 20 rounds | 30 rounds (default) | 40 rounds | target |
|---|---|---|---|---|
| turns / rolls per game | 39.9 / 45.8 | 59.5 / 68.3 | 78.7 / 90.2 | |
| final phase | rounds 18–20 | rounds 26–30 | rounds 35–40 | |
| bankruptcies, all / excluding the last-round mover | 4.6 / 0.9% | 5.3 / 1.9% | 3.8 / 1.9% | ≤ 5% excl. last-roll swings |
| monopoly wins | 0.2% | 1.3% | 2.6% | |
| seat 0 wins | 50.0% | 51.5% | 52.6% | ~50% |
| player trailing at 60% of the game wins | **40.3%** | **39.6%** | **38.6%** | 35–42% |
| games with a lead change in the final phase | **47.3%** | **49.7%** | **51.5%** | ≥ 45% |
| close games (margin < 15% of total worth) | **48.6%** | **47.1%** | **47.4%** | ≥ 40% |
| gap at mid-game → at the end (% of total worth) | 13.6 → 22.8 | 14.3 → 24.8 | 14.2 → 24.6 | no snowball |
| **income from the opponent** (tolls + buyouts) | **30.7%** | **36.9%** | **40.6%** | ≥ 40% |
| buy / upgrade offers the AI declines | 5.5% | 6.2% | 5.9% | "sometimes" |
| 加价 per game | 5.3 | 9.7 | 14.6 | |
| bounties per turn | 0.44 | 0.43 | 0.42 | ≈ 0.45 |
| multiplier use x1 / x2 / x3 / x5 | 65 / 11 / 22 / 3% | 71 / 9 / 18 / 2% | 75 / 8 / 16 / 2% | |
| raids per game (+ blocked) | **2.75** (+0.34) | **4.26** (+0.51) | **5.64** (+0.66) | ≥ 1.5 |
| buyouts per game | **3.05** | **4.81** | **6.16** | ≥ 1.5 |
| tolls blocked by a shield per game | 1.46 | 2.49 | 3.45 | |
| lead changes per game | 5.2 | 6.6 | 8.1 | |
| comeback turns per game | 7.1 | 11.0 | 14.5 | |
| single cash moments ≥ $500 per game | 4.3 | 7.5 | 11.2 | |
| median biggest toll in a game | $625 | $930 | $1,105 | |
| bank income / tolls per game | $7.3k / $2.1k | $10.9k / $4.5k | $14.8k / $7.6k | |

**Opponent income is below 40% at 20 and 30 rounds** (30.7 / 36.9%; it was 27% at the start of this round).
Every way I found to push it higher (bigger tolls, less lap pay or bounty cash, pricier buyouts, a smaller pot)
also pushed bankruptcies to 10–20% or comebacks below 33%. Tolls feed the leader, and the comeback bonus,
which keeps games open, is itself bank money ($3k of the $11k bank income at 30 rounds). In a 20-round game players
own less property, so tolls are naturally a smaller share. I chose open games and few knockouts over the last
3–9 points of opponent income.

**Multiplier use fell** (x2 and up on 29% of rolls at 30 rounds, ~48% before): with the flatter toll table most roads
ahead hold an opponent toll, so a multiplier is now a real gamble rather than a default. The AI still beats a
never-multiplying player clearly (see below).

AI head-to-head at 30 rounds (2000 games per line, seats alternated; win % of the full AI): vs a naive duel player
(always x1, never buys out or raids at the corner) **63.4%**, vs never multiplying 59.0%, vs always x3 74.9%, vs never
加价 60.9%, vs always 加价 51.3%, vs never buying out 55.1%, vs always buying out 52.6%, vs never raiding at the
corner 52.9%, vs random raid target 55.0%, vs always buying 50.7%. The full AI beats every simplified policy.

## Tuning decisions (in the order they were made)

Decisions 1–11 were made with 15-round games (then the default; "R10" = round 10); 12 re-tuned for 20–30 rounds.

1. **AI multiplier choice.** First version picked x3 or nothing (with costs linear in the extra multiple, x3 always
   dominates x2 under a linear rule) and sat at the energy cap. Now: score(m) = (m−1)·EV − (m²−1)·σ²/(2·tolerance)
   − λ·energy, where EV/σ come from the 11 reachable stops weighted by 2d6 odds, in *relative* money (money between
   the players counts twice, bank money once), tolerance grows with cash (×1.6 when behind, ×0.6 when far ahead, ×3
   on the last two turns when behind), λ falls as the tank fills and late in the game, energy that would overflow is
   free, and a `mult` bounty on the board makes a multiplier cheaper. Hard veto when the worst stop could bankrupt.
2. **Visit rate.** I first valued property streams with a 0.14 per-turn visit rate; measured reality is one landing
   per stop per ~30 rolls (0.038). Fixed; buyout/raid valuations now use it.
3. **Bounties were clogging** (8.9 per game, 10th percentile 5): `card`, `pot`, `game` and `raid` need stops that are
   landed on ~once per game. `card` now needs 1 draw, and unclaimed bounties expire after **4** rounds → 14 per game.
4. **Bounty cash is multiplied** when the mover claims it during a multiplied move (consistent with "every cash
   transfer caused by the move"; makes x2/x3 rolls toward a bounty exciting). Without it the game is a bit closer
   but multipliers are used 10 points less; kept it for "high rewards".
5. **More raid sources**: a 3rd chance raid card and a fate raid card (cards are only drawn ~2× per game in total,
   so 2 chance copies gave 0.14 raids/game from cards). The AI takes the raid at the fly corner more readily
   (`AI_DUEL.raidFly` 1.5, measured better than 0.3–0.6).
6. **Comeback.** The trailing-at-R10 win rate was stuck at ~29% whatever I changed in the final phase. Measuring
   the gap: round-10 gaps of ≥$1500 were almost never recovered. The comeback lap bonus is the lever that works,
   because it is multiplied: a trailing player swings for a big lap with x3/x5. +$50 → +$250: trailing-at-R10 wins
   29% → 37%, final-phase lead change 32% → 51% of games, close games 38% → 53%. Kept the spec's 75% threshold
   and +1⚡ (stronger variants gave little extra).
7. **Exploit found and closed**: with the bigger comeback bonus, "always buy out" beat the AI 56–44, because paying
   a premium lowers your own worth into comeback range. The comeback check now adds back net buyout premiums;
   after that, "always buy out" lost 48–52 at 2×.
8. **Duel tolls ×1.25.** In a duel each property has one opponent to land on it, so tolls are a small share of the
   money (bank income $10k vs tolls $1.5k per game). Tolls ×1.5–2.5 raised bankruptcies to 5–25% and made games
   less close (toll income snowballs); ×1.25 adds PvP money with busts at ~2%. Start cash stays $1500 (lower start
   cash changed nothing important), pot growth stays $20 (+$30/+$40 was neutral).
9. **Buyout 2× → 1.5×.** At 2× a buyout is slightly losing on average (always-buyout 47.6% vs the AI), so the AI
   almost never did one (0.02/game): the mechanic was dead for computer players. At 1.5× they are worth it in the
   right spots; with the AI's buyout weight re-fitted (×4, beats ×2 by 2.8 points, equal to ×8) there are 2.3
   buyouts per game, seat balance improved (52.6% → 50.5%) and trailing-at-R10 wins rose 35.7% → 38.1%.
   Landmarks stay immune, which keeps "build up to be safe" meaningful.
10. Multiplier costs: kept 2/4/7⚡ at first (see 11 for the change to 1/4/7). 2/5/8 made x2 more common but fewer
    multiplied rolls overall; 1/3/6 only reached 8.7% x2. Energy income +2/turn and cap 12 kept.
11. **Orchestrator targets (raids ≥ 1.5, x2 use, buyouts ≥ 1).** Even an AI that always raids at the fly corner
    tops out at ~1.1 raids per game: cards are drawn ~2× per game and the wheel ~0.5×. So the `double` bounty prize
    became 2⚡ + a raid (was 3⚡): raids 0.9 → 1.8. x2 now costs 1⚡: x2 is the cheap safe bet, x3 (4⚡) the bold
    one, x2 use 6.6% → 14.8%, multiplied rolls 48% → 55%. The AI raids at the fly corner more readily
    (`raidFly` 1.5 → 4; equal strength, more raids) → 2.0 raids per game. Busts fell to 1.4%, close games 46%.
12. **Longer games (orchestrator: 20 / 25 / 30 rounds, default 25).** With the 15-round numbers, 25–30 round games
    snowballed: busts 10–16%, close games 30–33%, final lead change 36–37%, end gap ~30% of total worth. Toll factor
    1.25 → 1.0 (busts 9.7% → 4% at 25), comeback 75% → 80% with +2⚡, comeback lap +$300 (scaled to +$350 at 30
    rounds, where +$300 left close games at 39%), final phase 15% of the length, bounty expiry 4 → 6 rounds
    (0.52 → 0.48 bounties per turn). Stronger comeback (85% / +$400) overshot: trailing-at-60% 41–44%.
13. **Review fixes** (independent review of 8a4562f): Vegas stake was multiplied (riskless bet-and-stop under x3/x5);
    stale multiplier at the round wrap multiplied seat 1's instant `trio` claims; invalid hi-lo guesses cleared the
    wait; the AI maximised money instead of win chance on its last roll; the AI bought out on its last turn (pure
    loss). All fixed with a regression test each (`tests/duel.rules.test.js`). I also swept every `act` branch for
    "mutate before validate": only `hilo` had it (`buy`/`up`/`fly`/`buyout` treat an unusable answer as a decline by
    design). Low items done too: bounty energy at the cap, `raid-call` event, AI takes instant monopoly buys and fly
    targets, `ZB.deckSize`. The buyout value is now split into income from the opponent's remaining turns and tolls
    we no longer pay on our own remaining turns, with region bonuses scaled by the opponent's turns left.
14. **Second review round**: strict action validation with a fuzz test (`tests/fuzz.test.js`: ~114k malformed
    actions over ~20k decisions of classic and duel games, all return `[]` with the state byte-identical); AI last
    roll models the opponent's best reply (its outlook, turn energy, comeback) instead of a fixed cushion, counts a
    pending skip, and when nothing wins swings with the largest multiplier that cannot bust; defensive monopoly
    blocks (buy / fly to a city that would give the opponent its 3rd region); hi-lo `pay` fields; no multiplier on
    bounties met by a refill; `st.mult` reset when the move ends; `bounty-progress` event; lost Vegas stake in the pot
    before the `hilo` event. Regression test for each in `tests/duel.rules.test.js` (26 tests).
15. **Round 2 (SPEC §8)**. New rules first (20/30/40 rounds, comeback window and gap with an unmultiplied bonus,
    final-phase snow fine, 加价, trio refills that skip met bounties, fly raid only with a target). With the old
    numbers they gave **18 / 41 / 52% bankruptcies** at 20 / 30 / 40 rounds: almost all were final-phase landmark
    tolls ×2 × 1.5 (加价) at x1. Then, in order:
    - a duel toll table (`DUEL.rate`) that is flatter: low levels pay more, landmarks much less, ×0.7 overall;
    - final tolls ×1.5 (with 加价 on top the old ×2 is ×3);
    - the AI expects 加价 when it values a stop (it was multiplying next to landmarks with an energetic owner);
    - bank income down (lap $100, bounty cash ×0.4, pot +$10/turn) to lift opponent income;
    - comeback bonus scaled with length ($800 / 1000 / 1200) — the only lever that kept comebacks and final-phase
      lead changes on target once tolls carried more of the game;
    - seat 1 start bonus $250 (seat 0 won 53% at 30–40 rounds with $100).
    The AI's duel reserve now follows the real danger (opponent's biggest toll incl. final factor and 加价, capped at
    `AI_DUEL.reserveCap`), so it declines ~6% of buy/upgrade offers; a higher cap changed nothing measurable.
    `DUEL.buyFactor` / `DUEL.upFactor` were tried (1.5): they cut buyouts and comebacks without raising opponent
    income, so they stay at 1.
16. Checked and left alone (no measurable gain): energy +3/turn, cap 15, x5 at 5–6⚡, final tolls ×3 (more busts,
    fewer final lead changes), AI energy value 14–32, AI risk 0.6–1.7, AI reserve for buying.

Not done / ideas: the duel economy is cash-rich in the second half, so buying
is rarely a hard choice late; lowering bank income (lap, bounty cash) without losing the "big numbers" feel would be
the next lever if playtests find the late game too comfortable.
