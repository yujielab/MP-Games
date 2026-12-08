# UI track notes (duel UI + juicier classic)

Files: `src/ui.js`, `src/style.css`, `src/body.html`. Built and tested against the merged `claude/duel-engine` and
`claude/duel-fx` branches.

## What was built

**Lobby**
- A mode switch at the top of the setup card: 经典 (2–4 人) / 双人对决 (1 对 1). Duel options: 对手 电脑 / 同屏好友 and
  回合 12 / 15 / 20. Classic options are unchanged.
- Online rooms can pick duel too: `cfg.mode` and `cfg.drounds` go through the room's `cfg` message. In duel the room
  seats two (anyone else watches). Duel can't be picked while more than two people are in the room.
- In the lobby the duel HUD previews the match and its round count.

**Duel HUD** (replaces the player chips when `st.mode === 'duel'`)
- Two facing panels (mirrored), each with: badge, name, rolling cash, 12 energy pips with a count, and 3 shield slots.
  New pips pop in; spent energy flashes.
- In the middle: a round counter (`第 7/15 回合`) with the trip fund ticking under it. In the final phase it turns into
  a glowing red `决胜时刻 · N 回合后结束` countdown, and the page warms up (`.frame[data-final]`).
- Under them, a tug-of-war worth bar (cash + invested value) that slides on every change. The knot shows the lead in
  dollars, in the leader's colour.

**Bounty board**: three compact cards between the board and the stop card. Each has a picture, short text, both
players' progress pips (popping in) and the prize (cash / ⚡ / shield). A claim lights the card in the winner's colour,
plays `FX.reward` (a modal with 收取 for the person who won it on this device, automatic for everyone else), then the
card flips to the new bounty.

**Launch pad**: in duel, a big round GO button with the multiplier pill beside it and the energy readout on the other
side. Tapping the pill cycles through the affordable multipliers (x1 → x2 → x3 → x5 in the final phase); arrow keys
work too. The pill shows the ⚡ cost and a strip of all options, with unaffordable ones struck out. The pill and GO glow
hotter with the multiplier (orange → red → purple). The readout shows `7→3` energy.

**Decision clock** (duel only): every human decision has 25 s. The round GO wears `FX.ring`; wide buttons get a small
round clock with the seconds in their corner. At 0 the computer's choice (`ZB.ai`) is made and logged as 超时.
- Online: the guest's own device decides at 25 s; the host enforces it for guests at 26.5 s (only if the same wait is
  still open, checked by `net.seq`). Everyone sees the clock on the 行动中 indicator.

**New prompts**
- Buyout (强行收购): the city card shows the cost, what you get, your count in the region after buying (and whether
  it completes the region), and how close you'd be to a monopoly win.
- Raid target picking: the opponent's cities glow red, you pick one, and the card explains exactly what will happen
  (shield blocks / level drop with the new toll / deed lost). Then confirm 拆掉 X.
- Fly-or-raid at 航天中心: the fly picker gets a third button, 叫拆迁队.

**Computer turns in duel are shown, not just done**: its launch pad appears (ghosted) and the pill ticks up to the
multiplier it picks; its raid or flight target lights up before it lands; its buyout is weighed on the card. This is
both 博弈 tension and readability.

**Events replayed with FX** (SPEC §5): `mult` (banner `x3 倍率!`), `energy` (pips; comeback banner `逆袭!`), `bounty`
(reward screen), `bounty-new` (flip), `raid` (banner, impact, shake, the tile drops, the building falls a level),
`raid-block` and `shield-use` (shield bubble on the tile), `raid-miss`, `buyout` (cash flies to the old owner, deed
card re-stamped `收购`), `potup` (fund ticks), `final` (full-screen 决胜时刻 banner and theme shift), and monopoly
`over` (banner `垄断!`).

**Classic made juicier** (same rules): every `gain`/`pay`/`lap`/`pot`/toll gets a big number over the piece and cash
flying between panels, the pot, or the start. Big wins for the person on this device get a reward screen. Cards get
`FX.cardReveal`. Shields get `FX.shieldReveal`. Landmarks get fireworks and a banner, doubles a banner, bankruptcy a
shake. The human no longer has to click 继续 after every card; the reveal holds long enough.

**Victory screen** (both modes): ribbon (胜利, or 惜败 when the person on this device lost), the winner's badge in
spinning rays, the reason (rounds / bankruptcy / monopoly with regions), ranking bars with worth counting up, and a
stats table: tolls collected, biggest single gain, properties bought, laps, plus bounties, raids, buyouts and highest
multiplier in duel (or trip fund in classic). Fireworks and confetti. Buttons: 再来一局 / 回到开始 / 看棋盘. Stats
are saved with the game, so a resumed game keeps them.

**Tools**: mute toggle (`FX.setMuted`, `localStorage zbmg.mute`); the speed toggle also sets `FX.setFast`.
`prefers-reduced-motion` → `FX.setReduced(true)`, and the page's own animations are off (global rule).

**Rules**: a 双人对决 section in 怎么玩 (energy and multipliers, bounties, shields, raids, buyouts, fund, final phase,
comeback, how to win).

**Wide screens** (container ≥ 900 px wide, landscape): the board and the player HUD on the left, a side column with the
bounties (stacked), the stop card and the controls on the right. The board grows up to 80 px per stop. Phones keep
the portrait layout. In duel the board shrinks a little to make room for the taller HUD and the bounty row (layout
constants recomputed in `.frame[data-duel="1"]`).

## Pacing

Budgets follow SPEC §6 (`upTo(promise, ms)` caps how long the game waits for any effect): small money ≤ 0.85 s, tolls
≥ $100 1.35 s, big ≥ $300 1.9 s, reward screens auto-close for the computer in 1.5 s, final banner ≤ 3 s. The fast
toggle scales the waits by 0.35 and FX by 0.5.

## Measurements

All with real FX, 390×844 unless noted, a scripted human answering every prompt promptly, the computer as the opponent,
0 console errors in every run.

| run | rounds | result | wall clock |
|---|---|---|---|
| normal speed, think 0.7 s (spec numbers, before the round change) | 15 | ended by bankruptcy in round 14 | 5.3 min |
| normal speed, think 0.7 s, AI choices shown | 15 | full 15 rounds | 4.8 min |
| **normal speed, think 1.5 s, engine 25-round default** | **25** | ended by bankruptcy in the last round | **10.4 min** |
| fast toggle, think 0.15 s | 25 | full game | 4.2 min |
| hotseat (同屏好友), fast | 15 | full game | 2.7 min |
| classic 3 players, fast | 30 | full game | 4.2 min |
| online duel (wrangler dev, two browsers, host on fast) | 25 | both devices reach the same victory screen | 6.3 min |

About 25 s per round with a prompt scripted human. A real person who reads the board and weighs each multiplier, buy,
raid and buyout (5–8 s per decision, 2–3 decisions per turn) adds roughly 5–8 min, so a 25-round duel should land
near 16–20 min, and 30 rounds near 20–25. Animation budgets were not stretched to get there: human turns stay snappy.
The computer's turns are made deliberate instead (its multiplier pill ticks up, its raid or flight target lights up,
its buyout is weighed for ~0.6–1.7 s), and each round opens with a short 第 N 回合 cue.

## Screenshots (`notes/ui-shots/`)

`m-` = phone 390×844, `d-` = desktop 1280×800 (one at 1920×1080), `online-` = two browsers through `wrangler dev`.
All taken from real games with the merged engine and FX (downscaled, 128 colours).

- `d-1920-duel.png`
- `d-buyout.png`
- `d-classic.png`
- `d-duel-roll.png`
- `d-final.png`
- `d-lobby.png`
- `d-raid-pick.png`
- `d-victory.png`
- `m-bounty-reward.png`
- `m-buyout.png`
- `m-classic-play.png`
- `m-classic-victory.png`
- `m-duel-roll.png`
- `m-final-banner.png`
- `m-fly-or-raid.png`
- `m-hotseat-raid.png`
- `m-lobby-duel.png`
- `m-minigame.png`
- `m-raid-pick.png`
- `m-reduced-motion.png`
- `m-rules-duel.png`
- `m-victory-duel.png`
- `online-guest-clock.png`
- `online-host-sees-clock.png`
- `online-room-guest.png`

## Known issues / decisions

- The 20-minute target can't come from animation alone within the §6 budgets; see Measurements.
- `fonts.css` is generated from src by the orchestrator (`tools/fonts.py`). New strings in ui.js/body.html need a
  re-run, otherwise those characters fall back to the system font.
- Online: the guest's own device decides at 25 s; the host steps in only after a 20 s grace, because a guest can be
  several seconds behind while it replays (the host may be on fast). A guest with moves queued replays at catch-up
  speed. The `fast` toggle is per device.
- Every replayed event is wrapped so a drawing error can never freeze the game (`busy` stuck): it is logged and the
  snapshot is drawn.
- `?debug` exposes `window.__zbui()` (read-only replay state) for automated tests.

## Round 2 (review 1, SPEC §8)

All findings assigned to UI in the orchestrator's round-2 message are addressed. Summary by finding:

**Verified bugs**
- R1: board taps during the computer's preview (or anyone else's decision) are ignored (`pick.preview`, decider
  check); `dispatch(a, auto)` refuses taps for a decision this device doesn't make; the AI's delayed move fires only
  if `st.wait` is still the wait it decided on.
- R2: every roll prompt starts at x1, and any roll dispatch resets the pill.
- R3: pips are read per group (`.bprog > .bp`), so both players' progress shows (plus the engine's `bounty-progress`).
- R25: numbers and cash bursts anchor on the piece's body (`pieceAt(p)`), not the 0×0 token.
- R26: the 拆迁队! banner plays out (FX `ms` is now the whole time), then the impact and the building drop.
- R27/R33/R40: the reward modal is only for the winner on this device ("你完成悬赏!"; with the name in hotseat) and is
  awaited until its overlay is gone; anyone else gets `FX.toast` with their name ("小蓝 抢先完成「…」").
- R14/R15/R17/R21 online clock: one clock per wait (keyed by the replay counter), never restarted by redraws or
  room changes; spectators joining or leaving don't re-step the host. The guest reports `{type:'seen'}` when its
  prompt is on screen, and the host's backstop deadline is seen + 25 s + 2.5 s (45 s before any seen, 10 s for a
  seat whose player has just dropped, AI at once after 30 s away). Host-enforced timeouts are broadcast
  (`timeout: p`), logged on every device ("超时，电脑代为决定") and played conservatively (x1, no buyout, no bet, no 加价).
  A dropped player's panel shows 离线 and everyone gets a toast when they leave or come back.
- R16/R42/R5: victory stats come from the engine's `st.stats` (same on every device, across reloads); the ribbon
  follows the margin (惜败/落败/险胜/大胜/完胜, 垄断胜利/被垄断, 终局 for spectators), the margin is shown, and a
  duel settles with `FX.tally` before the card. A monopoly win shows a crown row of the regions.

**Design**
- R44 forecast: on your roll the 11 reachable stops light up (white outline by probability, red with the toll ×
  multiplier, gold where it pays), and the stop card shows `x3：最好 +$X（经过起点）· 最坏 −$Y（奥兰多地标）· 安全 72%`,
  updated as the pill changes (also in the pill's aria-label). The computer's preview shows its forecast and a
  one-line reason ("小蓝 看准前路风险不大，开 x3").
- R45 match point: 赛点 badge on the panel, the deciding cities outlined in the player's colour, a one-time banner
  ("小蓝 垄断赛点!" for the opponent), and "买下这里就垄断获胜!" as the first line of buy / fly / buyout prompts.
- R48 final: red pulsing rim round the board, warmer panels and page, GO says `最后 N 掷` / `最后一掷`, a
  "最后一掷!" banner before each player's last roll, "还差 $X 反超" for the trailing player, the tug knot beats,
  and the snow / passport fines are explained.
- R49: the 加价 reaction prompt for the owner (`加价 ×1.5（⚡2）` / 不加价, 5 s clock, timeout = no), `react` gets a
  short banner; computer presentation trimmed (R28/R52): the dice start at once, a full multiplier banner only for x5
  or the person's first x3+, otherwise a pulse and an `xN` badge by the dice; 对子! only for the person here; the round
  banner every fifth round (the counter pops every round); dice and multiplier share one log line.
- R50: the pill pulses with "能量快满了：x2 只要 1⚡" when energy would overflow, and a one-time coach mark explains it
  (`localStorage zbmg.coach.pill`).
- R39: `FX.versus` face-off when a duel starts (also for online guests).
- R43: lobby 20 / 30 / 40 rounds, default 30, labelled 约 10 / 20 / 25 分钟.
- R46: lap lines say `（x3 · 决胜翻倍 · 含逆袭 +$300）`, the comeback log line only when a streak starts, and the
  80% comeback line is marked on both sides of the tug-of-war bar.
- R18: online, the other person's decisions are shown like the computer's (ghost pad with their forecast, red raid
  targets "甲 正在挑你的城市拆迁", the buyout of your city).

**Everything else**: R4/R22 bounty label; R6 the lobby takes the saved game's settings and 继续上一局 says what it is
(新的一局 asks before replacing it); R7 clock badge padding; R8/R23/R53 防护罩 wording in duel cards, wheel, choices
and stop sheets, rules say 棋盘旁; R9 the automatic speed-up ends with its game; R10 render on pass/home/noup/again;
R11 the skipped turn names its cause; R12 the chosen multiplier is shown, 决胜翻倍 separately; R13 delta placement;
R19 a reload rejoins the room automatically (the join sheet otherwise leads with 回到房间 XXXX); R20 离线 marking;
R24 观战中 tag; R29 GO no longer covers the card text; R30 titles shrink instead of clipping, the frame uses the full
phone width when the board is height-limited; R31 an 11 px floor, the option strip hidden on phones; R35 low cash
turns red with 危险; R36 display type on main buttons, SVG rule icons; R37 sticky close bar in sheets; R38 page
buttons hidden under the victory card, compact card on short screens; R51 no multiplier badge on cards that don't
move money.

### Round 2 measurements (final merge: engine 327ca71, FX d612b39)

| run | result | wall clock | errors |
|---|---|---|---|
| **duel vs computer, normal speed, 30 rounds, scripted human ~3 s per decision (82 decisions)** | full 30 rounds | **12.7 min** | 0 |
| duel vs computer, fast | full game | 4.7 min | 0 |
| hotseat (同屏好友), fast | full game | 5.0 min | 0 |
| classic 3 players, fast | full game | 4.3 min | 0 |
| duel, prefers-reduced-motion, fast | full game | 1.9 min | 0 |
| online duel, two browsers via wrangler dev (host fast) | both devices reach the same victory screen | 7.2 min | 0 |

The scripted 30-round duel is ~25 s per round: about 4 min of the person's own thinking (82 × 3 s) and ~8.5 min of
animation and the computer's turns. It is below the 18–22 min target. Real players read the forecast, the bounties
and the board, so they spend more than 3 s on most decisions (the review's human-like runs took 12.5–19.5 s per own
turn); at that pace a 30-round duel lands at about 17–21 min. Routine animation was not stretched to close the gap
(the review asked for snappier rolls); if a scripted 3 s player has to reach 18 min, the lever is the length (40
rounds is offered as 约 25 分钟) or more decisions per turn.

Round-2 screenshots: `r2-*.png` (forecast with x3, versus, desktop forecast with the coach mark, 360×640 and 768×1024
pads and prompts, final phase, raid, reward, victory with margin).
