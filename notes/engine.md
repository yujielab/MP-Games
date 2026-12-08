# ENGINE track notes (duel mode)

## Contract notes (read first, UI track)

No deviations from SPEC §3. Clarifications and additions (all additive):

- `wait.mults` on a duel roll lists the multipliers of the phase (`[1,2,3]`, final `[1,2,3,5]`), **not** filtered
  by energy, so the UI can grey out what the player cannot afford. Costs are in `ZB.DUEL.multCost` (`{1:0,2:2,3:4,5:7}`).
  An unaffordable or unknown `m` in `{type:'roll', m}` is played as x1. `mult` is emitted on every duel roll (also x1).
- Duel wheel: `ZB.WHEEL_DUEL` (or `ZB.wheelOf(st)`) — same as `WHEEL` with 谢谢参与 replaced by `{ b:'拆迁队', k:'raid' }`.
  The `wheel` event's `seg` indexes that list in a duel.
- New card kinds (duel only, appended to `ZB.CHANCE` with `duel: true`, never dealt in classic):
  `k:'raid'` 拆迁队 (2 copies) and `k:'energy'` 能量饮料 (`a: 3`, emits `energy` with `why:'card'`).
- `ZB.BOUNTIES[id] = { x, need, prize }` has the UI text and prize per bounty id; `ZB.DUEL` has every duel number.
- `bounty` event: `prize` always has all three keys `{cash, energy, shield}`. When the prize has energy, an `energy`
  event (`why:'bounty'`) follows it; the shield is not announced separately. Then `bounty-new`.
  The bounty prize is not multiplied.
- `lap` in a duel may carry `cb` (the comeback +$50 that is included in `amt`), `x` (final ×2) and `m`.
- `pay`, `shield-use`, `due` and the `raise` wait carry `m` / `x` when they applied.
- `raid-miss` carries `m` when > 1. `over` for a monopoly has `p` (winner, also `rank[0]`) and `regions`.
- Snapshot in a duel also has `finalFrom`.
- The 航天中心 fly wait is always offered in a duel (`raid:true`), even when `opts` is empty.
- `energy` events with `why:'turn'` are only emitted when energy actually rose (not at the cap);
  `why:'comeback'` is always emitted for a comeback turn (amt may be 0 at the cap).
- Bounty `trio` is checked whenever ownership changes (buy, buyout) and when a `trio` bounty is drawn.
  `buy` counts buyouts too. `park` counts landing on any park. `pot` counts landing on Hawaii.
  `game` counts choosing a carnival game. `up` counts paid and free (card) upgrades.

## Stats and tuning

(filled in below as tuning progresses)
