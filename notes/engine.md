# ENGINE track notes (duel mode)

## Contract notes (read first, UI track)

No deviations from SPEC §3: every wait, action, event and snapshot field has the name and fields the spec gives.
The items below are clarifications and **additive** extras.

- **Duel numbers live in `ZB.DUEL`** (and bounty text/prizes in `ZB.BOUNTIES`). Read them; don't hard-code.
  Tuned values that differ from the SPEC §2 starting points: buyout factor **1.5×** (spec 2×), comeback lap bonus
  **+$250** (spec +$50), duel tolls **×1.25**. Reasons are in "Tuning decisions" below.
- **Duel tolls**: `ZB.toll(s, i)` already returns the duel toll when `s` is a duel state or snapshot (it has
  `mode:'duel'`). For toll tables use `ZB.cityToll(price, lv, k, s)` — the new optional 4th argument makes it a duel
  toll — and `ZB.parkFee(nParks, s)` for park fees (instead of `RULES.park[n-1]`). Classic calls are unchanged.
- `wait.mults` on a duel roll lists the multipliers of the phase (`[1,2,3]`, final `[1,2,3,5]`), **not** filtered by
  energy, so the UI can grey out what the player cannot afford. Costs: `ZB.DUEL.multCost` (`{1:0,2:2,3:4,5:7}`).
  An unaffordable or unknown `m` in `{type:'roll', m}` is played as x1. `mult` is emitted on every duel roll (also x1).
- Duel wheel: `ZB.WHEEL_DUEL` (or `ZB.wheelOf(st)`) — `WHEEL` with 谢谢参与 replaced by `{ b:'拆迁队', k:'raid' }`.
  The `wheel` event's `seg` indexes that list in a duel.
- New card kinds (duel only, appended with `duel: true`, never dealt in classic so classic indexes are unchanged):
  `ZB.CHANCE`: 3 × `k:'raid'` (拆迁队, 拆迁队, 城市更新) and `k:'energy'` 能量饮料 (`a: 3`, emits `energy` with
  `why:'card'`); `ZB.FATE`: 1 × `k:'raid'` (地产风云). The UI's card text switch needs cases for `raid` and `energy`.
- **Bounties** in `st.bounties` / snapshot also carry `ttl` (rounds left before an unclaimed bounty is swapped).
  At the start of each round `ttl` drops; at 0 the slot gets a new bounty: `bounty-new { b, id, expired: true }`
  (no `bounty` event before it). `ZB.BOUNTIES[id] = { x, need, prize }`.
- `bounty` event: `prize` always has all three keys `{cash, energy, shield}`. If the claimant is the mover and the move
  has a multiplier, the **cash** part is multiplied (it is cash won by the move) and the event has `m`. When the prize
  has energy, an `energy` event (`why:'bounty'`) follows; the shield is not announced separately. Then `bounty-new`.
- `lap` in a duel may carry `cb` (the comeback bonus included in `amt`), `x` (final ×2) and `m`.
  `pay`, `shield-use`, `due` and the `raise` wait carry `m` / `x` when they applied. `pot` carries `m`.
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
- Buyout is offered only after a toll was actually paid (not when a shield blocked it), on a city (not a park).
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
node tests/duel.rules.test.js     # 13 scripted scenarios, one per duel rule
node tests/duel.sim.js [n] [--rounds r] [--json]     # n AI-vs-AI duels (default 2000) + stats
node tests/duel.ai.js [n]         # AI head-to-head against weakened versions of itself
node tests/tune.js 1500 '{"name":"x","DUEL":{"buyout":2}}' ...   # compare parameter variants in parallel
```

The simulation asserts on every event: cash ≥ 0 and integer, 0 ≤ energy ≤ 12, 0 ≤ shield ≤ 3, three distinct
bounties, `mult` before every `dice`, every wait answered by `ZB.ai` and accepted by the engine, no engine loop,
every game ends.

## Final stats (2000 seeded AI-vs-AI duels, 15 rounds)

| stat | value |
|---|---|
| turns per game | 30 (fixed by rounds; 34.2 rolls incl. doubles) |
| win reasons | rounds 97.7%, bankruptcy 2.1%, monopoly 0.2% |
| seat 0 wins | 50.5% |
| player trailing at the start of round 10 wins | **38.1%** |
| games with a lead change in the final phase | **49.7%** (0.82 final-phase lead changes per game) |
| lead changes per game | 5.0 |
| close games (margin < 15% of total worth) | 48.6% |
| bounties claimed per game | **14.3** (10th percentile 9) |
| multiplier use (share of rolls) | x1 52.3%, x2 6.6%, x3 37.9%, x5 3.2% |
| raids per game (+ blocked / + miss) | 0.89 (+0.03 / +0.20) |
| buyouts per game (offers) | 2.27 (3.44) |
| tolls blocked by a shield per game | 0.80 |
| comeback turns per game | 5.9 |
| single cash moments ≥ $500 per game | 4.0 |
| median biggest toll in a game | $675 |
| trip fund wins per game | 1.18 |
| bank income / tolls per game | $10.2k / $1.7k |

12 rounds: 27.4 rolls, trailing-at-R10 wins 36.5%, final lead change in 60% of games, 11.1 bounties.
20 rounds: 45.4 rolls, trailing-at-R10 wins 41.9%, final lead change in 41% of games, 19.6 bounties, 5.6% busts.

AI head-to-head (1000–8000 games, seats alternated; win % of the full AI):
vs a naive duel player (always x1, never buys out or raids at the corner) **75%**, vs never multiplying 74%,
vs always x3 when affordable 55%, vs never buying out 51%, vs always buying out 49% (noise), vs random raid target 51%.
So the multiplier decision is where the skill is, and the AI plays it well.

## Tuning decisions (in the order they were made)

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
10. Multiplier costs stay at the spec's 2/4/7⚡. 1/4/7 raised multiplier use to 57% of rolls (x2 15%) but makes x2
    nearly free; 2/5/8 made x2 more common but fewer multiplied rolls overall. Energy income +2/turn and cap 12 kept.
11. Checked and left alone (no measurable gain): energy +3/turn, cap 15, x5 at 5–6⚡, final tolls ×3 (more busts,
    fewer final lead changes), AI energy value 14–32, AI risk 0.6–1.7, AI reserve for buying.

Not done / ideas: the duel economy is cash-rich in the second half (both players hold ~$4.5k at round 8), so buying
is rarely a hard choice late; lowering bank income (lap, bounty cash) without losing the "big numbers" feel would be
the next lever if playtests find the late game too comfortable.
