# 走遍美国 · 双人对决 (Duel) + 动效升级 — design spec and contracts

This is the shared contract for three parallel work tracks. Read all of it before you start, then work only in the files
your track owns (§7). Where this spec is silent, use judgement and write down what you decided in your PR notes.

Goal from the owner: learn from the UI/UX and motion design of top mobile board games (big gold numbers that count up,
cash that bursts and flies into the HUD, reward reveal screens with a ribbon title and a big collect button, card
pop-ups, shield reveals, progress bars with prizes, fireworks, a big round GO button with a multiplier pill), then
**optimise the game and add a 1v1 turn-based duel mode** that lasts **about 20 minutes**, with **very frequent
stimulation, high rewards, strong player-vs-player tension (博弈) and excitement**. Push playability, animation polish
and detail as far as possible.

**Hard rule:** everything is original. Learn the *principles* (timing, layering, anticipation, payoff, juice); do not
copy any commercial game's name, characters, mascots, logos, art, fonts or exact screens. No licensed characters. Our
look stays 走遍美国: clean flat cards, rounded corners, our palette (`--yellow`, `--fate`, `--fun`, region colours,
player colours `--p0..--p3`), the fonts already embedded (`--f-sign`, `--f-num`, `--f-logo`), US travel theme
(stamps, tickets, road signs, postcards, fireworks over a skyline, motels, rockets, Vegas lights).

## 1. Project layout

```
src/head.html     <head> start (title, icon)                    — shared, rarely touched
src/fonts.css     embedded fonts (base64; never read it whole)  — nobody edits
src/style.css     all game CSS                                  — UI track
src/sprite.svg    the 30 stop pictures as <symbol>s (huge line) — nobody edits
src/body.html     page markup, templates (rules text)           — UI track
src/engine.js     rules engine `ZB` (no DOM)                    — ENGINE track
src/fx.js         `window.FX` effects layer (no rules)          — FX track
src/fx.css        styles for FX                                 — FX track
src/ui.js         interface: replays engine events, asks people — UI track
tools/build.mjs   concatenates src/ → public/index.html          — orchestrator
tests/            node tests and simulations                    — ENGINE track (others may add their own files)
worker.js         Cloudflare Worker: rooms (Durable Objects) + serves the page — orchestrator
```

Build with `node tools/build.mjs`, then open `public/index.html` (file:// works; online play needs the worker).
`public/index.html` is generated and git-ignored: **never commit it**.
Chromium + Playwright are pre-installed (`require('playwright')`, `chromium.launch()`); use them to look at your work.

Architecture you must keep: the engine is deterministic given `ZB.setRandom(fn)`; it returns a list of events, each
with a snapshot `s`. The UI replays events with animation (`show(e)` in ui.js), then asks for the next decision
(`ask(w)` for `st.wait`). Online play: the host device runs the engine and broadcasts `{evs, st}`; guests send actions.
So **every new rule lives in the engine** and every new decision is an action through `ZB.act(st, a)`; the UI only
draws. Classic mode (2–4 players) must keep working exactly as now (regression tests!).

## 2. Duel mode — rules (ENGINE implements, UI explains)

Started with `ZB.newGame({ mode: 'duel', players: [a, b], rounds })`. Exactly 2 players. `rounds` defaults to **15**
(lobby offers 12 / 15 / 20). Everything below applies only when `st.mode === 'duel'` unless it says otherwise.

Target length: 15 rounds × 2 players ≈ 32 turns including doubles; with animations and decisions ≈ 18–22 minutes.

### 2.1 Energy ⚡ and the multiplier 倍率 (every turn: a gamble)
- Each player has `energy`: starts at **5**, **+2 at the start of each of their turns**, max **12**.
- Before every roll the player chooses a multiplier: **x1** (free), **x2** (2⚡), **x3** (4⚡); in the final phase also
  **x5** (7⚡). Unaffordable options are not offered.
- The multiplier applies to **every cash transfer caused by this move in which the mover is the payer or the payee**:
  lap pay at the start, card/wheel/quiz/hi-lo winnings, card fines, gas, tax, gifts, tolls the mover pays (so the
  opponent receives ×N too), the trip fund (pot). It does **not** apply to buying, upgrading, buyouts, selling, or the
  Vegas stake. It lasts until the mover's turn passes (doubles re-rolls choose again).
- So x3 next to the opponent's landmarks is dangerous, x3 when the road ahead is your own or empty is a jackpot. That
  is the core 博弈 of every single turn.

### 2.2 Bounties 悬赏 (constant small wins, a race)
- Three bounties are always on the board, public to both players: `st.bounties = [{ id, need, have: [n0, n1], prize }]`.
- Progress counts per player. The first player whose `have` reaches `need` claims it immediately: prize paid,
  `bounty` event, and that slot is refilled from a shuffled deck (`bounty-new` event) with progress 0 for both.
- Deck (ids are the contract; prizes are a starting point, balance them):

| id | text (UI) | need | prize |
|---|---|---|---|
| `toll` | 收一次过路费 | 1 | $150 + 2⚡ |
| `lap` | 经过起点 | 1 | $120 + 1⚡ |
| `buy` | 买下 2 处产业 | 2 | $200 |
| `up` | 升级一次城市 | 1 | $150 + 1⚡ |
| `double` | 掷出对子 | 1 | 3⚡ |
| `big` | 一次掷出 10 点以上 | 1 | $120 + 2⚡ |
| `card` | 抽 2 张机会/命运卡 | 2 | 防护罩 + $80 |
| `park` | 停在国家公园 | 1 | $100 + 2⚡ |
| `mult` | 用倍率掷一次骰子 | 1 | 4⚡ |
| `game` | 玩一次小游戏 | 1 | $150 |
| `raid` | 拆迁成功一次 | 1 | $200 + 防护罩 |
| `pot` | 领走旅行基金 | 1 | $250 |
| `trio` | 拥有同一地区 2 座城市 | 1 | $200 + 2⚡ (checked whenever ownership changes) |

### 2.3 Shield 防护罩 and raids 拆迁 (direct interaction)
- Duel reuses `player.shield` (classic calls it 会员卡). In duel it is called **防护罩**, max 3, and it blocks the
  **next hit**: either a toll (as now) or a raid against you. Sources: cards, wheel, bounties.
- **Raid 拆迁队**: the raider picks one opponent **city** (`wait { k:'raid', p, opts }`, action `{type:'raid', i}`).
  If the owner has a shield: shield −1, `raid-block`. Otherwise: level > 0 → level −1; level 0 → the deed goes back to
  the bank (owner −1). Event `raid`. Opponent owns no city → `raid-miss` and the raider gets $150 (×multiplier).
- Raid sources in duel: new chance cards `拆迁队` (k `raid`, 2 copies), wheel segment `拆迁队` (replaces 谢谢参与 in
  duel), and the 航天中心 (fly) corner offers a choice: fly as now, **or** call a raid.

### 2.4 Buyout 强行收购 (comebacks, tension)
- After a duel player pays a toll on an opponent **city below landmark level (lv < 3)**, if they can afford it they are
  offered a buyout: `wait { k:'buyout', p, i, cost }`, cost = **2 × invested value**, rounded to $10. Action
  `{type:'buyout', yes}`. Yes: cash to the old owner, ownership flips, level kept, event `buyout`. No: `nobuyout`.
- Landmarks (lv 3) are safe from buyout — a reason to build up.

### 2.5 Trip fund (pot) grows
- In duel the pot grows by **$20 at the start of every turn** (`potup` event) so the Hawaii jackpot keeps tempting.

### 2.6 Final phase 决胜时刻
- The last **3** rounds (`st.finalFrom = rounds - 2`). At the start of round `finalFrom` emit `final` once and set
  `st.final = true`. While final: every toll ×2, lap pay ×2, x5 multiplier available.

### 2.7 Comeback 逆袭
- At the start of a turn, a player whose worth is below **75%** of the opponent's gets **+1 extra energy**
  (`energy` event with `why:'comeback'`) and their lap pay is +$50.

### 2.8 Winning
- Opponent bankrupt → win (`over.why = 'last'`).
- **Monopoly 垄断**: own every city of **3 regions** at any moment → immediate win (`over.why = 'monopoly'`).
- After the last round: higher worth wins (`'rounds'`).

### 2.9 Classic mode improvements allowed
Keep classic rules as they are. Only presentation (FX, HUD, sound) changes there.

## 3. Engine contract (ENGINE track implements exactly this; UI track codes against it)

State (duel; classic may have these fields absent or at defaults):
- `st.mode` `'duel' | undefined`; `st.final` bool; `st.finalFrom` int; `st.mult` int (multiplier of the move in
  progress, 1 otherwise); `st.bounties` as §2.2; `players[i].energy` int.

Snapshot `snap(st)` adds: `mode`, `final`, `mult`, `energy: [..]`, `bounties` (deep copy), `rounds`.

Waits (`st.wait`) — new or changed:
- `{ k:'roll', p, again, mults:[1,2,3] | [1,2,3,5] }` in duel. Action `{ type:'roll', m }` (m omitted or unaffordable ⇒ 1).
- `{ k:'buyout', p, i, cost }` → `{ type:'buyout', yes }`
- `{ k:'raid', p, opts:[i…] }` → `{ type:'raid', i }`
- `{ k:'fly', p, opts, raid:true }` in duel: also accepts `{ type:'raid-call' }`, which turns into a raid wait.

Events — new (all carry `s`):
- `mult { p, m, cost }` — chosen multiplier, before `dice`.
- `energy { p, amt, n, why: 'turn'|'bounty'|'comeback'|'card' }` (n = new total)
- `bounty { p, b, id, prize:{cash, energy, shield} }`, `bounty-new { b, id }`
- `raid { p, i, o, lv }` (lv −1 = deed lost), `raid-block { p, i, o }`, `raid-miss { p, amt }`
- `buyout { p, from, i, amt }`, `nobuyout { p, i }`
- `potup { amt, pot }`, `final { round }`
- existing `gain`, `pay`, `lap`, `pot` get `m` (multiplier applied, only when > 1) and `x` (final ×2) where relevant.
- `over.why` may be `'monopoly'`, with `over.regions` listing the regions.

AI (`ZB.ai`) must play duel well: choose a multiplier from the expected cash of the 11 reachable stops (2..12, weighted
by dice odds) vs. energy; buyouts when they complete a region or cash is comfortable; raids on the opponent's best city;
take the raid at the fly corner when it beats flying. Make it a worthy opponent, not a pushover.

Tests the ENGINE track delivers (`node tests/…`): classic regression (seeded full games still complete, no exceptions,
money conserved except bank/pot flows), 1000+ seeded duel AI-vs-AI games: no exceptions/loops, every wait has an AI
answer, distribution of game length in turns, win reasons, comeback frequency, bounty claims per game (target ≥ 8),
multiplier usage, raids/buyouts per game. Tune numbers so games are close and swingy. Report the stats.

## 4. Duel UI (UI track)

- **Lobby**: mode switch 经典 / 双人对决 at the top. Duel: opponent 电脑 / 同屏好友 (hotseat) and rounds 12/15/20;
  online rooms can choose duel too (`cfg.mode`, room of 2). Keep classic options as they are.
- **Duel HUD**: two big player panels facing each other (avatar, name, cash with rolling digits, ⚡ energy pips,
  shield count) and a **tug-of-war worth bar** between them that slides with every change (who is winning, at a
  glance). Round counter `第 7/15 回合`; in the final phase it turns into a glowing `决胜时刻` countdown.
- **Bounty board**: three compact cards under the HUD, each with icon, text, both players' progress pips and the prize;
  progress pips fill with a pop; claim → FX.reward then the card flips to the new bounty.
- **Roll control**: a big round GO/掷骰子 button with a **multiplier pill** beside it (tap cycles x1→x2→x3→(x5); shows ⚡
  cost; unaffordable greyed). The pill glows hotter with the multiplier. Long-press GO = auto-roll with x1 (optional).
- **Decision timer** (duel only): every human decision has a 25 s ring around the main button; at 0 the AI choice is
  made for them. Online: the host enforces it for guests (`decider === 'away'`) and everyone sees the ring.
- New prompts: buyout (show the city deed, cost, what it does to the region), raid target picking (opponent cities
  glow red, pick one, confirm), fly-or-raid choice.
- Replay every new event with FX (§5): `mult` (pill slam + banner `x3!`), `energy`, `bounty` (reward screen),
  `raid` (impact on the tile: building drops a level with dust/debris, screen shake), `raid-block` (shield bubble
  flash), `buyout` (deed flips colour to the buyer, stamp `收购`), `final` (full-screen 决胜时刻 banner, theme shift),
  `potup` (fund counter ticks), monopoly win.
- Apply FX to classic too: every `gain`/`pay`/`lap`/`pot`/toll gets big number + flying cash; cards get a card reveal;
  shields get the shield reveal; game over gets a victory screen with fireworks, ranking and stats.
- **Pacing**: the 20-minute target depends on animation time. Big moments are big, routine moments are quick
  (≤ 1.2 s). The speed toggle (fast) halves FX durations. Never block more than ~2.5 s without input except big wins.
- Sound: a mute toggle in the tools row (state in localStorage `zbmg.mute`), passed to `FX.setMuted`.
- Rules: add a 双人对决 section to the 怎么玩 template.
- Mobile first (~390×844 portrait) and good on desktop. Respect `prefers-reduced-motion` (FX does too).

## 5. FX contract (FX track implements `window.FX`; UI track calls it)

All functions are safe to call any time, never throw, and return Promises that resolve when the effect is done (or
immediately when reduced motion is on). Coordinates are viewport pixels. `target` may be an Element or `{x, y}`.

```
FX.setFast(bool)  FX.setReduced(bool)  FX.setMuted(bool)  FX.muted() -> bool
FX.bigNumber(amount, { at, tone:'gain'|'loss'|'gold', mult, label, size:'s'|'m'|'l'|'xl' })
    huge number that pops (overshoot), counts up from 0, gets a stroke and glow, optional `x3` badge and small
    label ("过路费"), then floats away. Size picks scale by amount when omitted.
FX.cashBurst(from, to, { count, tone:'gain'|'loss', amount })
    bills/coins in our palette burst from `from`, arc and stream into `to` one after another; each arrival ticks
    a soft sound and pulses `to`. Loss: bills fly out of the player's panel toward `to`.
FX.countTo(el, from, to, { ms, format })   rolling digits; format defaults to $1,234
FX.reward({ ribbon, title, items:[{ kind:'cash'|'energy'|'shield'|'card'|'trophy'|'html', amount, label, html }],
            button:'收取', auto: ms|0, to: Element })
    dimmed backdrop, ribbon title drops in, items pop in one by one with sparkles, fireworks on the sides, a big
    collect button; on collect (or after `auto` ms for AI/remote players) items fly to `to`. Resolves after.
FX.banner(text, { tone:'gold'|'red'|'blue'|'purple', sub, ms })   full-width slam banner (e.g. "x3 倍率!", "对子!",
    "决胜时刻"), with streaks; non-blocking-ish (resolves when gone).
FX.cardReveal({ tab, title, text, amount, mult, tone, art })   a card flips in center screen (back → front), the
    amount pops, optional multiplier badge at its foot; resolves after a short hold (UI may ack separately).
FX.shieldReveal({ count, to })   "新防护罩!" title, a shield emblem (our own design: road-sign style shield with a
    star) spins in, settles in a glass case, flies to `to`.
FX.impact(target, { kind:'raid'|'build'|'land', tone })   hit on a tile: dust ring, debris chips, crack flash.
FX.fireworks(x, y, n)   FX.shake(strength 1..3)   FX.flash(color)   FX.pulse(el)
FX.ring(el, ms) -> { set(fraction), stop() }   countdown ring around a button (used by the decision timer)
FX.sfx(name)   synthesized with Web Audio, no files: 'coin','coins','cash','whoosh','pop','tick','win','lose',
    'fanfare','boom','shield','card','dice','step','alarm','bonus'. Muted by default until the first user gesture.
```

Quality bar: 60 fps on a mid phone (transform/opacity only, will-change sparingly, cap particles, reuse nodes),
layered timing (anticipation → overshoot → settle), easing curves not linear, no layout thrash, everything cleans up
its DOM. Demo every effect inside the real page with a dev hook: opening the page with `?fxdemo` shows a panel of
buttons that trigger each effect (the FX track owns that hook, inside fx.js).

## 6. Pacing budget (for UI + FX)

| moment | budget |
|---|---|
| ordinary step / small gain or loss (< $100) | 0.6–1.0 s, number + few bills, no modal |
| toll ≥ $100, lap, card | 1.2–1.8 s |
| big win (≥ $300 or pot), bounty claim, shield, raid, buyout | 2–3.5 s, modal for the human who benefits |
| final phase banner, game over | up to 4 s |

## 7. Tracks and file ownership

| track | owns (edit only these) | branch |
|---|---|---|
| ENGINE | `src/engine.js`, `tests/**` | `claude/duel-engine` |
| FX | `src/fx.js`, `src/fx.css` | `claude/duel-fx` |
| UI | `src/ui.js`, `src/style.css`, `src/body.html` | `claude/duel-ui` |

Because ownership is disjoint, any branch can merge another track's branch at any time without conflicts. The UI track
should `git fetch origin claude/duel-engine claude/duel-fx` and merge them regularly to integrate and test; ENGINE and
FX push early (a first usable version within the first part of the session) and often. Never commit
`public/index.html`. Do not edit this spec; put notes, decisions and deviations in `notes/<track>.md`.

Commit messages: plain English, what and why.

## 8. Round 2 (after review 1 — see notes/review-1.md, findings R1–R54)

Everything above still holds unless changed here. Each track fixes the findings assigned to it in the orchestrator's
message and implements these contract additions. New names below are the contract.

### 8.1 Game length (R43)
- Duel rounds: options **20 / 30 / 40**, default **30** (`ZB.DUEL.rounds = 30`, `ZB.DUEL.roundOptions = [20,30,40]`).
  Lobby labels: 20 → 约 10 分钟 · 快速, 30 → 约 20 分钟 · 标准, 40 → 约 25 分钟 · 持久. The mode card says 约 20 分钟.

### 8.2 Rules changes (ENGINE)
- **Comeback (R46):** only from round `ceil(0.25 × rounds)` on, and only when worth < 80% of the opponent's **and** the
  gap ≥ $600. The comeback lap part is **not** multiplied by the move multiplier or the final ×2. `lap` keeps `cb` (the
  comeback part, unmultiplied) so the UI can say `领到旅费 $1,350（x3，含逆袭 +$300）`.
- **Economy (R47):** make spending a real choice in duel: income from the opponent (tolls + buyouts) should be ≥ 40% of
  all income (now 29%); AI must sometimes decline buys/upgrades when cash is tight. Levers: `DUEL.buyFactor`,
  `DUEL.upFactor`, lap pay, bounty cash, duel toll factor. Re-tune all targets (§3) at 20/30/40.
- **Fly corner raid (R54):** `fly.raid` is true only when the opponent owns at least one city; AI calls a raid only when
  it beats flying by a real margin.
- **Final phase (R48):** in the final phase, snow (阿拉斯加) and 护照过期 do not cost a turn; instead they charge
  `DUEL.finalSnowFine` ($200, not multiplied) to the pot. The `snow` / `stuck` events then carry `fine: amt` and the
  player keeps their next turn.
- **Trio refills (R41):** when a slot is refilled, skip any bounty that either player already satisfies (draw again).
- **Defender reaction 加价 (R49):** when a duel player lands on an opponent city (before the toll is charged), if the
  owner has ≥ `DUEL.reactCost` (2⚡) energy, the engine waits for the **owner**: `wait { k:'react', p: owner, i, amt }`
  (amt = the toll that would be charged). Action `{ type:'react', yes: boolean }`. Yes: owner pays the energy, toll ×1.5
  (rounded to $5; applies on top of everything else; a shield still blocks it), event `react { p, i, amt }` (new toll).
  No: event `noreact { p, i }`. `ZB.ai` answers it. Note `wait.p` is the owner, not `st.cur`.

### 8.3 New engine exports (ENGINE implements, UI uses)
- `st.stats` (duel and classic): per player `{ tollsIn, tollsOut, biggest, bounties, raids, blocks, buyouts, maxMult,
  laps, multRolls, reacts }` kept by the engine (`biggest` = largest single cash gain of any kind). In the snapshot as
  `stats`. `over` also carries `worth: [w0, w1…]` and in a duel `margin` (winner's worth − runner-up's).
- `ZB.forecast(s, pid)` → for the player's next roll from snapshot or state `s`:
  `{ stops: [{ i, p, kind, amt }], byMult: { 1: { ev, best, worst, safe, bestI, worstI }, 2: …, 3: …, 5: … } }`.
  `stops`: the 11 reachable stops (pos+2..pos+12) with dice probability `p`, `kind` one of
  `'toll'|'own'|'buy'|'lap'|'pot'|'card'|'fun'|'bounty'|'fly'|'snow'|'gas'|'other'`, and the x1 cash `amt` (negative =
  pay). `byMult[m]`: expected net cash `ev`, best and worst outcome (with the stop index), `safe` = probability the move
  does not lose money. Only multipliers in the current phase. Pure function, no RNG use.
- `ZB.matchPoint(s, pid)` → array of city indices that would give `pid` the monopoly win if they owned it (empty if
  none). (R45)
- `ZB.lastRoll(s, pid)` → true when the next roll is that player's last roll of the game (incl. doubles counting as the
  same turn). (R48)

### 8.4 New FX (FX implements, UI uses)
- `FX.toast({ title, items, tone, who })` — small non-modal card that slides in at the top, shows the opponent's (or the
  computer's) reward compactly (`who` = player name and colour), and leaves after ~1.4 s (fast: 0.7 s). Used instead of
  `FX.reward` for anyone who is not the person on this device (R33, R40).
- `FX.versus({ left: { name, color, html }, right: {…}, sub })` — duel opening face-off (≈1.8 s): two badges slide in
  from the sides, a VS slam, sub line (e.g. `30 回合 · 约 20 分钟`). (R39)
- `FX.tally({ left: { name, color, amount }, right: {…}, margin, title })` — the end-of-game settle beat (≈1.6 s): both
  worths count up side by side, then the margin is stamped (`险胜 $60` / `大胜 $8,320`). (R48)
- `FX.banner` and `FX.toast` always render **above** an open reward overlay (or wait for it), never under it (R27).
  The reward backdrop fades out with the items, not after them (R34).
