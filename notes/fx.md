# FX track — `window.FX` (src/fx.js, src/fx.css)

Implements SPEC.md §5. Every function is wrapped in a guard: it never throws, and every Promise resolves (finish,
cancel, or a timeout fallback if the tab is throttled). Open the page with `?fxdemo` for a review panel with a button
for every effect, its variants, and the fast / reduced / muted toggles.

## Principles used everywhere
- **Anticipation → overshoot → settle.** Things wind up small (or squash), burst past full size, rebound and land.
  Multi-keyframe timelines use per-keyframe easing with a linear overall timing, so holds and fades land exactly where
  the keyframe offsets say.
- **Layers, staggered.** A number pops, then its label slides in, then the multiplier badge slams in; reward items pop
  one by one with rising notes; cash leaves one bill at a time and each arrival ticks a higher coin note.
- **Only transform and opacity animate.** Particles are pooled `<i>` nodes (reused, capped at 170 live), placed with
  `translate()` in one fixed layer (`.fx-layer`, `contain: strict`, `pointer-events: none`). Each effect removes its
  own DOM. The only layout read is one `offsetWidth` per big number (to fit it on screen).
- **Our look.** Palette from `:root` (`--yellow`, `--fate`, `--fun`, `--ne`, `--good`, `--bad`), the house confetti
  colours, `--f-num` for numbers, `--f-sign` for Chinese display text. All art (bills, coins, the shield emblem, the
  postage-stamp card picture, lightning, trophy, crack) is drawn here in CSS/SVG. No external assets.
- **Fonts.** Banners and ribbon titles use `--f-logo`, other Chinese text `--f-sign`, numbers `--f-num`. The orchestrator's `tools/fonts.py` now builds the subsets from every CJK character in `src/` (including fx.*), so they are covered. Safety net kept: the embedded display fonts used to be small subsets (ZB Logo only has 走遍美国; ZB Sign lacks many
  characters, e.g. 决 时 刻 倍 率 收 取 防 罩 悬 赏). A title in a font that is missing some of its characters would mix
  two typefaces, so FX measures coverage at runtime (canvas width test, cached per character) and gives such strings
  class `fx-plain` (one heavy system sans). If the orchestrator regenerates the subsets, adding the FX strings
  (决胜时刻 倍率 悬赏完成 收取 新防护罩 拆迁 收购 逆袭 大奖 …) makes them use ZB Sign automatically.

## Settings
- `setFast(true)` halves every duration (`D(ms)`). Measured: big number 0.95 s → 0.52 s, card 1.9 s → 1.0 s.
- `setReduced(true)` or `prefers-reduced-motion`: every call resolves immediately. Numbers, banners, cards, shields and
  rewards show as a short static fade toast (no movement) so the information is not lost; particles, shake, flash,
  pulse are skipped. The countdown ring still works (it is information, not decoration).
- `setMuted(b)` / `muted()`. Sound starts muted in practice: the AudioContext is created and resumed on the first
  pointerdown / keydown / touchend (browser autoplay rules), and nothing plays before that.
- Extras (not in the spec, harmless): `FX.fast()`, `FX.reduced()`, `FX.money(n)` → `$1,234`.

## Effects

| call | what it does | time (normal) |
|---|---|---|
| `bigNumber(amount, {at, tone, mult, label, size})` | Number pops from 15% to 132% and settles, counting up from 0 on the pop's own clock so it lands as it settles. Two text layers: a dark stroke + drop-shadow layer under a gradient fill (gold for gain, brighter gold + rotating light rays + sparkles for `gold`/large, red for loss). Soft glow behind. Label pill slides in under it; `xN` badge slams in (scale 3.2 → 1, rotated) with a pop and a jolt of the number. Holds, then drifts up and fades. Auto size by amount (<100 s, <300 m, <1000 l, else xl); shrinks to fit narrow screens and clamps on screen. Coin ticks rise in pitch while a big gain counts. | s 0.95 s, m 1.15, l 1.6, xl 2.1 |
| `cashBurst(from, to, {count, tone, amount})` | Bills (green, white border, `$` medallion) and gold coins spray out of `from` in a fan, hang a beat, then fly along curved arcs (sampled quadratic Bézier) into `to`, one after another (52 ms apart), spinning and shrinking. Each arrival: rising coin note, `to` bounces (throttled pulse), a little star. A ring flashes at the source. Count from amount (3–18). Loss: a whoosh instead of the register. | ~1.35 s for 10 |
| `countTo(el, from, to, {ms, format})` | Rolling digits with ease-out-cubic; a newer count on the same element cancels the older one. Duration from the size of the change (0.4–1.3 s) unless `ms`. | |
| `reward({ribbon, title, items, button, auto, to})` | Queued (one at a time). `role="dialog"`, `aria-modal`, labelled by the ribbon; focus moves to the button and is trapped there; Enter / Space / Esc collect; focus goes back afterwards. Dim backdrop with slowly turning light rays; red ribbon with swallow-tails drops in with a squash; fanfare; title; items pop in one by one (tiles with a gold rim, glow, sparkles, rising notes; cash counts up); fireworks go off at the sides; the big yellow 收取 button rises and breathes with a shine sweep. `auto` ms: a bar drains on the button and it collects itself (AI/remote). On collect: button press, items fly to `to` (cash tiles also shed a stream of bills), `to` bounces, backdrop fades. Item kinds: cash, energy, shield, card, trophy, html. | ~1.2 s in + wait + 0.9 s out |
| `banner(text, {tone, sub, ms})` | Full-width slanted band (road-sign stripes, white rails) slams open, text slams from 260% to 100% with a stroke layer, speed streaks race across, a sheen sweeps, sparkles for gold/red; then text flies off right and the band collapses. A new banner cuts the current one short. Non-blocking (no pointer events). Tones gold / red / blue / purple. | 0.4 in + 1.1 hold + 0.3 out |
| `cardReveal({tab, title, text, amount, mult, tone, art, sub})` | Card flies up face-down (striped back, `?`, 走遍美国), squashes, flips with overshoot, light rays and sparkles; shine sweeps the face. The amount starts popping while the face turns toward the viewer (on screen ~0.8 s after the call, settled ~1.0 s) and the multiplier badge slams in right after, so a short UI hold still shows both. With `art` the picture fills the top of the card like a postcard (with a postmark); without it a postage-stamp picture. Tap to skip the hold. Colour: a tab containing 命运 / 机会 picks the deck colour (red / gold); otherwise `tone` (chance/gold, fate/red/loss, fun/purple, gain/green, blue). `art`: HTML string, or the id of a sprite `<symbol>` (e.g. `pic5`); without art a postage-stamp picture in the card colour. Optional `sub`: a small effect line under the text. | ~1.8 s |
| `shieldReveal({count, to})` | Dim, ribbon 新防护罩!, blue rays; our shield (road-sign shape, red band, blue body, white star, gold rim, "ZB") spins in edge-on several turns and lands with a bounce; a glass case closes around it on a gold plinth, glints; "防护罩 ×N"; then the case flies to `to`. Tap to skip the hold. | ~2.9 s |
| `impact(target, {kind, tone})` | `raid`: boom, shake(2), faint red flash, white crack star, shockwave ellipse, smoke puffs in a flattened ring (the board leans back), debris chips with gravity; the target element recoils. `build`: pop + bonus, sparkles and rising stars. `land`: a small dust puff and a step sound. | 0.5–0.95 s |
| `fireworks(x, y, n)` | Per burst: a rocket trail rises, flare, two rings of glowing embers that arc and droop, glitter falls. n ≤ 6 bursts, staggered and spread. | ~1.4 s per burst |
| `shake(1..3)` | Damped random shake of `.app` (decaying amplitude, slight rotation). | 0.37–0.6 s |
| `flash(color)`, `pulse(el)` | Quick full-screen flash; elastic bounce added on top of the element's own transform (`composite: 'add'`). | |
| `ring(el, ms)` → `{set(f), stop()}` | SVG ring around `el` (re-placed 5×/s so it follows layout). With `ms` it runs itself: green → amber → red, thicker when hot, an alarm tick each of the last 5 seconds with a small bump. `set(f)` takes over manually (remaining fraction 0..1). | |
| `sfx(name)` | Web Audio, synthesized: coin (two-note bling; an internal pitch index rises during streams), coins, cash (register noise + bells), whoosh (swept band-passed noise), pop (bubble chirp), tick, win (arpeggio), lose (falling saw), fanfare (detuned brass + sparkle), boom (low noise + sine drop), shield (shimmer chord), card (paper flicks), dice (rattle + tock), step, alarm (two-tone), bonus (sparkle run). Master gain 0.42 into a compressor; the same sound can't retrigger within 40 ms. | |

## Pacing (SPEC §6)
Small numbers 0.95 s, tolls/cards 1.2–1.9 s, big moments (reward, shield) 2–3 s plus the human's tap; with `auto` the
AI reward takes ~1.2 s + auto + 0.9 s. Fast mode halves all of it.

## Performance
Measured in headless Chromium with 4× CPU throttling (frame intervals while the effect runs): every effect stays at
the same frame rate as the idle page (the software renderer's own ceiling there, ~48–56 fps); the reward screen is
the heaviest (big rotating masked ray layer + fireworks + sparkles). Particles are capped at 170 live nodes; pools keep
up to 60 nodes per kind.

## Review shots (`notes/fx-shots/`)
s01 big number with x3 badge · s02 gold xl (rays) · s03 loss xl with x5 · s04 cash burst into a chip · s05 reward
(mobile) · s06 reward (desktop) · s07 gold banner · s08 final-phase banner (desktop) · s09 fate card with x3 · s10 card
back · s11 shield in its glass case · s12 raid on a tile · s13 fireworks · s14 countdown ring + the ?fxdemo panel · s15 stacked toasts · s16 versus · s17 tally (险胜) · s18 最后一掷! heartbeat banner.

## Notes for the UI track
- `reward()` without `auto` waits for the human; pass `auto` for AI/remote players.
- `cardReveal` and `shieldReveal` take pointer input only to skip their hold; everything else ignores pointers.
- `cashBurst(from, to)` pulses `to` only when it is an Element (pass the chip, not its rect).
- `banner` cuts the previous banner; `reward` queues.
- The ring plays its own alarm in the last 5 s; if the UI also plays `sfx('tick')` for the same second, the tick is
  dropped (and vice versa) so the two never double up.
- FX draws above the game (z-index 900; reward dialog 950); the demo panel is 2000.


## Round 2 (SPEC §8.4, review R25 / R27 / R34)

| call | what it does | time |
|---|---|---|
| `toast({title, items, tone, who})` | Compact card that drops in at the top (who = `{name, color}` or a name; a colour dot + name tag, the title, up to 4 mini items with icon + value), holds, slides away. Never takes input. At most two on screen; more are queued, each call resolves when its own card has left. | 1.4 s (fast 0.7) |
| `versus({left:{name,color,html}, right:{…}, sub})` | Two striped diagonal panels in the players' colours sweep in from the sides, round badges (put the avatar `html` inside) slide in with overshoot, VS slams from 400% with a boom, shake, sparkles and speed streaks, then the sub line; everything sweeps back out. | 1.8 s (fast 0.9) |
| `tally({left:{name,color,amount}, right:{…}, margin, title})` | Light dim, a gold-rimmed card ("终局结算" or `title`), both worths count up side by side with rising coin ticks, the winner's column swells and glows, then a red stamp slams in: `险胜 $60` when the margin is under max($300, 8% of the bigger worth), else `大胜 $8,320`; `平局` on a tie. `winner: 'left' | 'right' | null` (null = tie) decides the highlighted side and the 平局 stamp regardless of the amounts (a monopoly can win with less worth); `stamp` replaces the whole stamp text (e.g. `垄断`, `险胜 $600`). The overlay captures pointer input while it plays; a tap skips to the end (final numbers, quick fade). | 1.6 s (fast 0.8) |
| `banner(text, {pulse:true})` | Heartbeat variant for 最后一掷! / 赛点!: lub-dub on the text every 0.76 s, a red vignette breathing at the screen edges, a low double thump (`sfx('heart')`). Default length 1.9 s. | |

Changes to existing behaviour:
- **`banner` `ms` is now the whole time on screen** (in + hold + out), so `await upTo(FX.banner(t, {ms}), ms)` sees it gone. Default 1.5 s.
- **Z-order (R27):** banners, toasts, versus and tally live in a top layer (`.fx-top`, z-index 970), above the reward overlay (950), so they never slam in under a dimmed modal.
- **Reward exit (R34):** on collect the overlay stops taking pointer input at once, and the dim/rays fade during the flight of the items, so the backdrop is gone when the last item lands. Total for an AI reward with `auto: 300` ≈ 2.3 s (fast 1.4 s).
- **Anchors (R25):** `at` / `from` / `to` accept an Element, `{x, y}`, or a rect `{left, top, width, height}`. For an Element FX uses, in order: the centre of its `getBoundingClientRect()` (3D board transforms included); if it is 0×0 (like `.tok`), the centre of the union of its visible descendants (the piece body); if it has none but is rendered, its own point; if it is not rendered (`display:none`, detached), the centre of the nearest ancestor that has a size; only then the middle of the screen. Verified: `bigNumber(-50, {at: tok})` lands within 1 px of each piece body.
- New sound `heart`.
- `?fxdemo` has a "round 2" group: toast, three stacked toasts, versus, tally (close and big), 最后一掷!, 赛点!, banner over a reward, number anchored on a `.tok`.
