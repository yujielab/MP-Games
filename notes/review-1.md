# Review 1 — multi-lens review of build 7293149 (flows, online, visual, fun)
Bugs marked **verified** were reproduced from scratch by a second agent. File paths under /tmp/... refer to the reviewer machine and are not available to you; the descriptions are self-contained.
Triage and ownership are in the orchestrator messages; this file is the full record.

## Lens: flows

### R1. [high] During the computer's raid or rocket preview, the person can tap the board and make the computer's choice for it — BUG, verified=True

**Where:** src/ui.js: board click handler (~l.1649-1661) has no check on whose decision it is; aiPreview → startPick (~l.1332-1341) sets `pick` for the AI's wait; dispatch() (~l.1181-1199) applies any action to st.wait without checking decider() locally. The AI's delayed setTimeout(dispatch(a)) (~l.1177) only checks `id === run`, not that the wait is still the same one.

**Evidence:** Duel vs AI at normal speed (the preview only runs when fast is off), 390×844. Scripts are /tmp/claude-0/s/755451665125/scratchpad/uirev/flows/hijack.cjs and hijack2.cjs. (1) The AI draws 拆迁队 and the person owns 休斯敦 (lv2) and 达拉斯 (lv0); ZB.ai picks 11 (休斯敦). While the AI's targets glow, the person taps 达拉斯, the button '拆掉达拉斯' becomes active in #btns, and tapping it applies {type:'raid', i:12} to the AI's wait. __acts shows `raid/p1 {"type":"raid","i":12}` and the log shows '小蓝 的拆迁队把 小红 的达拉斯夷为平地', so the person sacrificed their cheap lot instead. Screenshot: /tmp/claude-0/s/755451665125/scratchpad/uirev/flows/hijack/01-hijack-buttons.png. (2) At the AI's 航天中心, where ZB.ai returns raid-call, a tap on a cell shows ['飞过去','叫拆迁队','不飞了'] for the AI. Tapping 不飞了 makes the AI stay (log: '小蓝 留在航天中心，哪儿也没去'). The AI's stale {type:'raid-call'} is then dispatched against the person's own roll wait (`roll/p0 {"type":"raid-call"}`), which clears and redraws the launch pad. Screenshot: /tmp/claude-0/s/755451665125/scratchpad/uirev/flows/hijack2/01-hijack-fly.png

**Suggested fix:** In the board click handler, return unless pick exists AND decider(st.wait.p)==='me' (or mark AI previews with pick.preview=true and ignore taps on them). In dispatch(), refuse local actions when decider(st.wait.p)!=='me' unless the call comes from the AI/timeout path. Make the AI timer re-check `st.wait === w` before it dispatches.

**Verifier:** I tried to refute this and could not: both parts reproduce on the built page.

Setup: my own scripts, written from scratch without the reviewer's lib.cjs. Duel against the computer at normal speed (#t-speed aria-pressed=false), 390x844 with touch, the built page opened as file://. I wrapped the global ZB.newGame, ZB.act and ZB.ai from outside the page to read state and log every action against the wait it was applied to. I fixed the dice with ZB.setRandom and edited the state only while the person's first roll was waiting.

(1) Raid: /tmp/claude-0/s/755451665125/scratchpad/uirev/refute-hijack/raid.cjs
- The person owns 休斯敦 (11) at lv2 and 达拉斯 (12) at lv0. The computer (p1) rolls onto 机会 and draws 拆迁队.
- Wait is raid/p1 and the board is in `picking` mode with cans [11,12]. ZB.ai returned {type:'raid', i:11}, and #btns showed only "小蓝行动中".
- A touchscreen tap on cell 12 replaced that label with an active main button, ["拆掉达拉斯"], while the wait was still raid/p1. Screenshot: /tmp/claude-0/s/755451665125/scratchpad/uirev/refute-hijack/raid/01-after-tap-buttons.png (小蓝's card highlighted, yellow 拆掉达拉斯 button).
- Tapping it logged act {w:{k:'raid',p:1}, a:{type:'raid',i:12}}. Afterwards owner[12] = -1, 休斯敦 was still lv2, and the log read "小蓝 的拆迁队把 小红 的达拉斯夷为平地，地契回到银行。" The person chose the computer's target.

(2) 航天中心: /tmp/claude-0/s/755451665125/scratchpad/uirev/refute-hijack/fly.cjs
- The computer is moved to pos 6 with $120 and rolls onto 9. Wait is fly/p1 and ZB.ai returned {type:'raid-call'}.
- Tapping cell 1 showed ["飞过去","叫拆迁队","不飞了"], all enabled. Screenshot: /tmp/claude-0/s/755451665125/scratchpad/uirev/refute-hijack/fly-stay/01-after-tap-buttons.png
- Tapping 不飞了 applied {fly/p1, {type:'fly',to:null}} at t=7827. Log: "小蓝 留在航天中心，哪儿也没去。"
- Then at t=9004, about 1700 ms after the computer's decision at t=7298, its stale action was applied to the person's roll: {w:{k:'roll',p:0}, a:{type:'raid-call'}, evs:[]}. The engine ignored it (no events), but dispatch still ran endPick, stopClock and buttons([]), then the step redrew the launch pad.
- In the raid run the stale action never showed up. It was apparently dropped because events were still playing (`busy`). So the stale half only triggers when the events finish inside the preview time. In what I saw it is a UI glitch, not a state change. The serious half is the person deciding the computer's move.

No page errors in either run.

Likely code (src/ui.js):
- The board click handler (~l.1649-1661) acts whenever `pick` is set and calls pickButtons(), with no check that decider(st.wait.p) === 'me'.
- aiPreview (~l.1319-1345) calls startPick for the computer's raid/fly wait, so `pick` is set during its turn.
- dispatch (~l.1181-1199) checks decider only on the online-guest path. Locally, and on the host, it applies any action to st.wait.
- The delayed computer move at ~l.1177 checks only `id === run`. It does not check that st.wait is still the same object it decided on. `run` changes only at game start or load (l.1977/2008).

Fix direction: ignore board taps and pickButtons unless decider(st.wait.p) === 'me' (or keep a preview-only flag on `pick`). In dispatch, refuse actions for a non-'me' decider unless they come from the computer's own timer. That timer should capture `const w0 = st.wait` and fire only if st.wait === w0.

### R2. [medium] A multiplier picked on the pill but not rolled carries over to the next roll, including to the other player in hotseat — BUG, verified=True

**Where:** src/ui.js: `let rollM = 1` (~l.1202); launchPad keeps rollM if it is affordable (~l.1282); rollM is reset only in the GO click handler (~l.1313). The timeout path in ask() (~l.1254, dispatch(ZB.ai(st))) and any other dispatch leave it as it was.

**Evidence:** Hotseat (/tmp/claude-0/s/755451665125/scratchpad/uirev/flows/hot.cjs): 小红 taps the pill to x3 and lets the 25 s clock run out. The AI rolls {m:1} for her. 小蓝's launch pad then opens with x3 already selected and the readout '7→3'. Screenshot: /tmp/claude-0/s/755451665125/scratchpad/uirev/flows/hotseat/03-p1-roll-pad.png. Against the AI (leakai.cjs): x3 selected, then timeout. At the person's next turn (round 2) the pill already shows x3 '9→5 能量' without any tap (/tmp/claude-0/s/755451665125/scratchpad/uirev/flows/leakai/01-next-roll.png). In an earlier run, pressing GO on the doubles re-roll silently spent 4⚡ on that stale x3. Expected: every new roll prompt starts at x1.

**Suggested fix:** Reset rollM = 1 inside dispatch() (or in stopClock/endPick) whenever a roll action is sent, and at the start of launchPad when w.p differs from the last pad owner or the turn changed.

**Verifier:** I could not refute the bug. I reproduced it from scratch with my own script, /tmp/claude-0/s/755451665125/scratchpad/uirev/rollm-refute/repro.cjs. It picks duel, taps the multiplier pill to x3, leaves the 25 s clock to run out, then reads the next person's roll pad and presses GO without touching the pill. It reproduced in all three runs: hotseat at 390x844, hotseat at 1280x800, and against the AI at 390x844. No page errors appeared.

Hotseat (log /tmp/claude-0/s/755451665125/scratchpad/uirev/rollm-refute/hot-desktop.log for desktop; the 390 run printed to the console):
- 小红's first pad opened at x1, '免费', readout 7.
- After two pill taps it showed x3, '4', readout 7→3.
- After 23.8 s the log said '小红 超时，自动替你决定。' then '小红 掷出 2 和 4。'. There was no multiplier line and her energy stayed at 7, so the AI rolled x1 for her.
- 小蓝's pad then opened with x3 already selected: data-m=3, readout '7→3', GO data-m=3. Screenshot: /tmp/claude-0/s/755451665125/scratchpad/uirev/rollm-refute/hot-390/03-next-pad.png (banner '轮到小蓝', pill x3, readout 7→3).
- Pressing GO without touching the pill logged '小蓝 开了 x3 倍率，花掉 4 点能量。' and 小蓝's energy chip fell from 7 to 3 (/tmp/claude-0/s/755451665125/scratchpad/uirev/rollm-refute/hot-390/04-after-go.png).

Against the AI (/tmp/claude-0/s/755451665125/scratchpad/uirev/rollm-refute/ai.log):
- Same setup: x3 selected, then timeout, then '小红 掷出 5 和 1。' with no multiplier.
- At the person's next pad in round 2 the pill already read x3 with readout '9→5', with no tap (/tmp/claude-0/s/755451665125/scratchpad/uirev/rollm-refute/ai-390/03-next-pad.png).
- GO then logged '小红 开了 x3 倍率，花掉 4 点能量。' and energy went from 9 to 5.

Expected: every new roll prompt starts at x1.

Code: in src/ui.js, `let rollM = 1` is module-level (l.1202). launchPad keeps rollM whenever it is affordable for the new roller (l.1282). Only the GO click handler resets it (l.1313). The timeout path in ask() (l.1254, `dispatch(ZB.ai(st))`) never resets it. Fix: set `rollM = 1` at the start of every non-ghost launchPad for a new prompt, or in dispatch()/ask().

### R3. [medium] The second player's bounty progress pips never update (wrong CSS selector) — BUG, verified=True

**Where:** src/ui.js renderBounties(), progress-only branch (~l.321): `card.querySelectorAll(`.bp:nth-of-type(${p + 1}) i`)`. Inside .bprog the spans are [.bp(p0), .bprize, .bp(p1)]. :nth-of-type counts spans, so `.bp:nth-of-type(2)` matches nothing and player 1's pips never change.

**Evidence:** pips.cjs puts the 'buy' bounty (need 2) on the board; both players buy one property. The state has buy have [1,1], but the DOM shows the p0 pip lit and the p1 pip empty: /tmp/claude-0/s/755451665125/scratchpad/uirev/flows/pips/bounties-zoom.png. It also happens in ordinary play: the HUD-vs-state check flagged 'bounty buy p1 pips 0 vs 1' in full games (full-duel-a round 15, full-hot round 11, full-duel-b rounds 9/10/15/16). The opponent's progress on the race is invisible until the card is rebuilt.

**Suggested fix:** Use `card.querySelectorAll('.bprog > .bp')[p].querySelectorAll('i')` (or give the two pip groups data-p attributes and select on those).

**Verifier:** I could not refute it. I reproduced the bug from scratch, in ordinary play and in a controlled setup, and a one-line selector change made it go away.

Code: src/ui.js:321 (public/index.html:3488 in the built page). The progress-only branch of renderBounties() runs `card.querySelectorAll(`.bp:nth-of-type(${p + 1}) i`)`. bountyCard() (ui.js:297-299) builds `.bprog` as three span children: [span.bp (p0), span.bprize, span.bp (p1)]. :nth-of-type counts all spans, so for p=1 the selector `.bp:nth-of-type(2)` points at the .bprize span. That span has no .bp class, so the selector matches nothing and player 1's pips are never toggled.

What I ran: my own script, /tmp/claude-0/s/755451665125/scratchpad/uirev/pips-refute/repro.cjs, at 390x844. It wraps ZB.newGame to keep the live engine state, picks #m-duel and plays through #btns .go and the overlay buttons. At every idle point (human turn, GO visible, no overlay or sheet) it compares each card's `.bprog > .bp` count of `i.on` with st.bounties[k].have.

1) Live DOM check right after the game starts, on every card: `.bp:nth-of-type(1) i` = need, `.bp:nth-of-type(2) i` = 0, `.bp:nth-of-type(3) i` = need. Children are ["span.bp","span.bprize","span.bp"].

2) Natural play, no injection, 25 rounds, 186 checks. The 'buy' bounty (need 2) came up on its own. Round 9: state have [1,1], DOM [1,0]. Round 12: state have [1,1], DOM [1,0]. Player 0's row was always right; player 1's stayed empty.
- Screenshot (round 9; the 买2处产业 card shows the red pip lit and both blue pips empty): /tmp/claude-0/s/755451665125/scratchpad/uirev/pips-refute/natural/mismatch-1-full.png
- Log: /tmp/claude-0/s/755451665125/scratchpad/uirev/pips-refute/natural/log.json

3) With 'buy' put on the board and long ttl (--inject). Round 2: have [1,1], DOM [1,0]. Round 6: have [1,1], DOM [1,0]. Round 13: have [0,1], DOM [0,0]. Each persisted across several idle samples, so this is not animation lag.
- Card screenshot: /tmp/claude-0/s/755451665125/scratchpad/uirev/pips-refute/inject/mismatch-1-card.png
- Full screenshot: /tmp/claude-0/s/755451665125/scratchpad/uirev/pips-refute/inject/mismatch-1-full.png

4) Cause check: a copy of the page with only that line changed to `card.querySelectorAll('.bprog > .bp')[p].querySelectorAll('i')` (/tmp/claude-0/s/755451665125/scratchpad/uirev/pips-refute/patched/index.html). The same injected run gave have [1,1], DOM [1,1] at rounds 2 and 7. The one remaining sample was a single-sample p0 lag that cleared on the next check; it is not this bug.

Effect on the duel: the opponent's progress on 'buy', the only engine bounty with need above 1, cannot be seen. The 'pop' sound and pip pop-in also never play for player 1. A need-1 bounty claimed by player 1 likewise never lights his pip before the card flips. The 'near' highlight is computed from state, so it still works. No page or console errors in any run.

### R4. [low] Bounty card label says '抽 2 张卡' but the bounty needs only one card (log and tooltip say 抽一张) — BUG

**Where:** src/ui.js BOUNTY table (~l.282): `card: { t: '抽 2 张机会/命运卡', s: '抽 2 张卡' }`. Engine ZB.BOUNTIES.card is {x:'抽一张机会/命运卡', need:1}. bountyCard() shows the short `s` label.

**Evidence:** Board shows '抽 2 张卡' with a single pip per player: /tmp/claude-0/s/755451665125/scratchpad/uirev/flows/fly/02-fly-sel.png (right bounty card). When it is claimed the log says '小红 完成悬赏“抽一张机会/命运卡”，领到 $80 + 防护罩。' (timeouts-raid run).

**Suggested fix:** Use `s: '抽 1 张卡'` (and `t: '抽一张机会/命运卡'`), or derive the short label from ZB.BOUNTIES[id].need.

### R5. [low] Victory stat '最大一笔进账' ignores laps, bounty cash, raid compensation and hi-lo payouts — BUG

**Where:** src/ui.js track() (~l.651-666): only 'gain', 'pot' and received tolls update `best`. 'lap' only increments laps, 'bounty' only counts, and 'raid-miss'/'cashout' are ignored.

**Evidence:** Normal-speed e2e duel: the last log line is '小蓝 经过起点，领到旅费 $1,800（x4）' but the victory screen shows 小蓝 最大一笔进账 $980 (/tmp/claude-0/s/755451665125/scratchpad/uirev/flows/e2e-normal/duel-over.png). In the classic 3-player game 小红 passed start 4 times ($150 each) and shows $0 (/tmp/claude-0/s/755451665125/scratchpad/uirev/flows/full-classic/04-end.png). In the monopoly test the winner claimed a $200 bounty and shows $0.

**Suggested fix:** In track(), also take max over e.amt for 'lap', 'raid-miss' and 'cashout', and over e.prize.cash for 'bounty'.

### R6. [low] After a reload, the lobby shows classic 3-player settings while 继续上一局 resumes a duel, and 新的一局 silently replaces the saved duel with a classic game — BUG

**Where:** src/ui.js boot()/showLobby()/lobbyButtons() (~l.2154-2156, 1937-1945): the saved d.cfg is applied only inside resume(); the lobby keeps the default cfg. newGame() overwrites the save with no confirmation.

**Evidence:** save.cjs: a duel at round 3 is saved. After reload the lobby shows 经典 selected, three classic chips and the 继续上一局/新的一局 buttons, with nothing indicating that the saved game is a 25-round duel: /tmp/claude-0/s/755451665125/scratchpad/uirev/flows/save/02-lobby-after-reload.png (lobby dataset.mode 'classic'). Resume itself is correct: HUD, round 3/25, bounties, fast toggle and raid-pick state all restore. However, the log/全部记录 history is emptied to just '接着上一局继续。'.

**Suggested fix:** In boot/lobbyButtons, when loadSave() returns a game, apply d.cfg to the lobby (or label the button '继续上一局 · 双人对决 第3/25回合'). Ask before 新的一局 discards a save. Optionally save `history` with the game.

### R7. [low] The decision-clock badge covers the price on a sell button in the raise sheet — POLISH

**Where:** src/ui.js clockTarget()/clockAttach() (~l.1095-1120) put a .tclock inside the first enabled sheet button; style.css .tclock positioning

**Evidence:** Raise sheet at 390×844: the first sell button reads '拆一级 +$5' and the round 25 s badge hides the final '0' (/tmp/claude-0/s/755451665125/scratchpad/uirev/flows/raise/01-raise-sheet.png). The badge also suggests that button is the default, but on timeout ZB.ai sold the other property (大雾山), as recorded in timeouts-raise. The timeout itself works: logged '小红 超时，自动替你决定。' and the next raise prompt appeared.

**Suggested fix:** Put the clock in the sheet header (or reserve padding-right on clocked buttons). On the raise sheet, attach it to the property the AI would sell.

### R8. [low] Duel texts still use the classic term 会员卡 and the classic effect, while the item is a 防护罩 that also blocks raids — BUG

**Where:** Engine texts shown by the UI: WHEEL/WHEEL_DUEL segment b:'会员卡'; CHANCE 酒店会员卡 x:'…下一次过路费全免'; 旅行博主 option '要会员卡：…下一次过路费全免'. UI: cardEffect 'shield' → '得到一张会员卡' (src/ui.js ~l.437); openSpace() chance/fun bodies (~l.1550, 1555) mention 会员卡 and no 拆迁队; the fly-stop info (~l.1561) does not mention the duel raid option.

**Evidence:** Duel choice prompt shows '要会员卡：要一张会员卡，下一次过路费全免' (/tmp/claude-0/s/755451665125/scratchpad/uirev/flows/cards/02-chance-blogger-shield.png). The duel wheel shows a '会员卡' slice (/tmp/claude-0/s/755451665125/scratchpad/uirev/flows/games/01-wheel.png). The log reads '抽到机会卡“酒店会员卡”：得到一张会员卡' and then '得到一个防护罩，能挡下一次过路费或拆迁'.

**Suggested fix:** When isDuel(), map 会员卡→防护罩 in cardEffect, wheel labels and choice text (or give the engine duel variants), and make openSpace bodies mode-aware.

### R9. [low] In classic, fast mode switched on automatically after the only human goes bankrupt stays on for the next game — BUG

**Where:** src/ui.js show() case 'bust' (~l.952) calls setFast(true). newGame()/showLobby() never restore the user's own setting.

**Evidence:** fastleak.cjs: classic 3 players, 1 human, speed off. The human goes bust, after which t-speed aria-pressed='true'. After 再来一局 the new game still runs fast with the toggle pressed (/tmp/claude-0/s/755451665125/scratchpad/uirev/flows/fastleak/01-next-game.png).

**Suggested fix:** Remember the user's choice (userFast) and restore it in enter()/newGame(), or speed up that game without calling setFast.

### R10. [low] Bounty progress pips can lag one move behind (progress has no event; 'again' does not render) — BUG

**Where:** Engine progress() runs after emit('buy'|'up'|…) and emits nothing unless the bounty is claimed. In src/ui.js show() the 'again' (~l.929) and 'pass'/'home' cases don't call render(s), so the snapshot carrying the new `have` is not drawn.

**Evidence:** full-duel-b (seed 11), round 9: at the person's doubles re-roll prompt the HUD check reported 'bounty buy p0 pips 0 vs 1'. The pip for the property just bought only pops on the next turn instead of with the purchase (SPEC: 'progress pips fill with a pop').

**Suggested fix:** Call render(s) in the 'again'/'pass'/'home'/'noup' cases (or at the end of playEvents with the latest snapshot). Better still, have the engine emit a small 'progress' event.

### R11. [low] After a passport card the skipped turn blames a snowstorm — BUG

**Where:** src/ui.js show() case 'skip' (~l.689-693) always says '被暴风雪困住'. The engine's 'skip' event carries no reason. Pre-existing since the first import (98448d6), still visible in duel.

**Evidence:** stuck.cjs log: '小红 抽到命运卡“护照过期”：原地停一回合。' → '小红 的护照过期了，下一回合走不了。' → next turn '小红 被暴风雪困住，这回合走不了。'

**Suggested fix:** Neutral text ('这回合停一次，走不了'), or record the cause (p.skipWhy) and include it in the skip event.

### R12. [low] In the final phase the log shows the combined factor '（x10）' / '（x4）' while the player picked x5 / x2 — POLISH

**Where:** src/ui.js multTag() (~l.617) multiplies e.m by e.x, and that product is used in the pay/lap log lines (~l.733, 773)

**Evidence:** final.cjs: at round 22 with x5, the log reads '小红 付给 小蓝 过路费 $1,300（x10）'. In the e2e game: '小蓝 经过起点，领到旅费 $1,800（x4）' after an x2 roll. The pill and banner said x5/x2, so the log reads like a different multiplier.

**Suggested fix:** Write it as '（x5 · 决胜翻倍）' in the log; the big-number label already says '决胜翻倍'.

### R13. [low] The floating +$/− delta on the right-hand duel panel lands on top of the name and robot icon — POLISH

**Where:** src/ui.js floatDelta() (~l.129-135) together with the mirrored .dp.r panel CSS in style.css

**Evidence:** At 390×844 the '+$165' from a toll overlaps '小蓝 🤖' (/tmp/claude-0/s/755451665125/scratchpad/uirev/flows/buyout/01-buyout-prompt.png, top right). The same happens with '+$50' in /tmp/claude-0/s/755451665125/scratchpad/uirev/flows/games/06-bet.png.

**Suggested fix:** Anchor the delta to the cash figure (.cash) of the mirrored panel, or place it below the cash.

## Lens: online

### R14. [high] Decision clock restarts whenever anyone joins or leaves the room, so the two devices show different clocks — BUG, verified=True

**Where:** src/ui.js:1759 (the members handler calls step() again on the host, which re-runs ask()/startClock() or restarts the 'away' enforcement timer at 1155-1163)

**Evidence:** Test: /tmp/claude-0/s/755451665125/scratchpad/uirev/online/clockreset.cjs, log /tmp/claude-0/s/755451665125/scratchpad/uirev/online/clockreset.log. (1) The host left its own roll prompt alone and a watcher joined at +10 s. The guest's ring for the host counted 25→1, reached 0 at +25.4 s, then showed nothing. The host's own clock had restarted: it showed 10…1 from +25 s to +34.5 s, and the host's turn was played for it after 35.5 s instead of 25 s. (2) At the guest's prompt the watcher left at +8 s. The host's enforcement clock for the guest jumped from 19 back to 26, while the guest's own ring kept going (16, 15…). Expected: one clock per decision that joins, leaves, reconnects and spectators don't change. As it stands, a third device joining and leaving again and again can stall a turn forever, and the opponent watches their ring hit 0 with nothing happening.

**Suggested fix:** In the members handler, only call step() when the decider of the current wait actually changed (someone in a seat dropped out or came back), and don't restart a clock that is already running for the same wait (keep clock.end keyed by net.seq or by the wait object). Better still, have the host stamp a deadline on the wait it broadcasts (e.g. st.deadline or a field in the 'ev' message), so every device draws the same countdown and a restart can't happen.

**Verifier:** The bug is real; I could not refute it. My own script reproduced it end to end.

Setup: I copied the worker to /tmp/claude-0/s/755451665125/scratchpad/uirev/clockrefute/srv (its public/index.html has the same md5 as rev's, and the build step was removed) and ran it locally with wrangler on 127.0.0.1:8833. Two Playwright contexts at 390x844 formed an online duel: the host (房主) joined first, then the guest (客人); the host picked 双人对决 and started. A third context, the watcher (观众), joined and left the room by closing its context. On both devices I sampled the clock ring (.fx-cd-fg strokeDashoffset turned into seconds) and data-left every 0.5 s, and logged the host's outgoing 'ev' frames to time when each decision was played.
Script: /tmp/claude-0/s/755451665125/scratchpad/uirev/clockrefute/clock.cjs
Logs: /tmp/claude-0/s/755451665125/scratchpad/uirev/clockrefute/clock.log and /tmp/claude-0/s/755451665125/scratchpad/uirev/clockrefute/churn.log

Results:
- Controls with no join or leave: the host's own prompt was played at +24.9 s and the guest's at +24.9 s.
- P1 (host's own roll prompt, left alone; watcher joined at +11.2 s): the host's ring jumped from 14.4 back to 25. The guest's ring for the host counted down to 0.4 at +24.9 s and then disappeared. The host kept showing 10…1 until its turn was played for it at +36.1 s instead of about +25 s.
- P2 (guest's prompt; watcher left at +8.1 s): the host's enforcement ring for the guest went from 18.7 (data-left 19) to 25 (data-left 27, the 26.5 s timer), while the guest's own ring kept going 16.8, 16.2… The screenshots were taken at the same moment: /tmp/claude-0/s/755451665125/scratchpad/uirev/clockrefute/p2-host-21s.png shows "客人行动中 14" and /tmp/claude-0/s/755451665125/scratchpad/uirev/clockrefute/p2-guest-21s.png shows the guest's GO ring at 4. The guest's turn was still played at +24.8 s, but only because the guest's own device timed it out. The host's backstop would have waited longer.
- P5 (guest's prompt; watcher joined or left at +5, +12, +19 s): each change reset the host's ring to 25.
- P6 (host's own prompt; watcher joined or left every 7 s): the host's ring reset at every change (19→23.8, 18→24, 17.6→23.4…). The 25 s turn was never played in 80 s, while the guest's ring hit 0 at about +25 s and nothing happened.

Cause: in src/ui.js onMessage, the 'members' branch (around line 1759: `else if (st && !st.over && !busy && amHost()) step();`) re-runs step() on the host for every member change, spectators included. That calls ask(w) and then startClock(), which runs stopClock() and sets a fresh 25 s (lines 1252-1255), or for an 'away' seat it restarts the DECIDE_MS+1500 enforcement clock (lines 1155-1163). Guests don't re-run step(), so the two devices' clocks drift apart.

Expected: one deadline per decision that joins, leaves, reconnects and spectators don't move. For example, keep clock.end for the same st.wait object, and only re-run step() when the decider for the current seat actually changes.

### R15. [medium] The host can take the guest's decision while the guest's own ring still shows seconds left — BUG, verified=True

**Where:** src/ui.js:1155-1163 (step(), 'away' branch: the 26.5 s timer starts when the host finishes its own replay); guest side startClock in ask() at 1254

**Evidence:** The host starts its 26.5 s enforcement timer when its own replay ends. The guest's 25 s ring starts only when the guest's replay ends. Any replay lag comes out of the guest's time. In /tmp/claude-0/s/755451665125/scratchpad/uirev/online/duel.log the guest was at normal speed and the host in fast mode. The host broadcast ev 59 (the guest's roll wait) at 251.2 s, but the guest only got its prompt around 260 s, about 9 s behind (screenshot /tmp/claude-0/s/755451665125/scratchpad/uirev/online/shots/desync-2-guest.png shows the guest still replaying the wheel). In the SLOW-IDLE step the guest left its prompt alone: 'SLOW-IDLE decision made after 21343 ms; guest clock was 3 guest acts []'. So the host played the guest's turn while the guest's ring still read 3 s. The numbers also differ in normal play: the host shows the guest's clock as 27/26 while the guest sees 25 (clockreset.log, '+0.0 host sees guest clock 27 | guest own 25'). Expected: both see the same countdown, and the guest always gets its full 25 s.

**Suggested fix:** Have the guest tell the host when its prompt appears (e.g. send {t:'act', a:null, seen:seq}), or have the host broadcast an absolute deadline that the guest's ring uses. Enforce at that deadline plus network slack. Also show DECIDE_MS-based numbers on the host's display, not 26.5 s.

**Verifier:** I could not refute it. My own two-device run reproduced it. The host can play the guest's decision while the guest's own countdown still shows several seconds. This happens when host and guest are on different speeds, and also when both are on normal speed but the guest leaves its own reward popup to close by itself.

**Setup**
- Script: /tmp/claude-0/s/755451665125/scratchpad/uirev/clocksync-refute/clock.cjs.
- It ran the real worker.js (a copy) under wrangler dev on 127.0.0.1:8797, with two 390x844 Playwright contexts: host = seat 0, guest = seat 1, in an online duel.
- An init script logged every WS ev sent and received, plus every FX.ring(el, ms) call (that is when a clock starts), all with Date.now(). It also read the .clocked element's data-left at the moment each ev arrived.
- The guest never answered its own decisions, so whichever clock ran out first decided.

**Run A: host fast, guest normal** (clock-A.log, clock-A-rows.json)
- In 8 of 9 guest decisions the host's AI move arrived while the guest's clock was still running. The guest's clock started 1.4 to 7.3 s after the host's, and the guest had 0.2 to 5.8 s left.
- Example: seq 7, roll. The host's clock started at 42.3 s, the guest's at 49.6 s, and the host decided at 68.8 s. The guest's GO showed 6 when the host's decision arrived.
- Screenshots: shots/A-d2-host.png (host 1) and shots/A-d2-guest-zoom.png (guest GO 7, amber ring).

**Run C: both normal speed, guest lets its reward popup close by itself** (clock-C.log, seq 17)
- The guest's roll paid a bounty. On the guest's own device that popup auto-closes after 6 s; the host shows it for 1.5 s.
- So the guest's buy clock started at 147.9 s against the host's 142.0 s. The host's AI made the buy call at 168.5 s; the guest's "买下 $140" button clock still read 5 (4.4 s left, after only 20.6 s of its 25 s).
- Screenshot: shots/C-d1-side-by-side.png (host 1 on the left, guest 6 on the right).

**Run B: both normal, guest taps 收取 at once, zero-latency local relay**
- In all 12 decisions the guest's own 25 s ran out first and the guest's move was sent. The 1.5 s grace is enough when both devices replay the same thing at the same pace.

**Display mismatch** (confirmed from the ring log)
- The host's ring for the guest's decision starts at 26500 ms and shows 27.
- The guest's ring starts at 25000 ms and shows 25.

**Likely code** (all paths below are in /tmp/claude-0/s/755451665125/scratchpad/rev)
- src/ui.js:1155-1163: the host's clock is DECIDE_MS + 1500, started when the host's own replay ends.
- src/ui.js:1252-1255: the guest's clock starts when the guest's replay ends.
- clockAttach, around line 1115: data-left = ceil(26.5) = 27.
- Replay length differs per device because of the per-device fast toggle (ui.js:51, 54, 1668) and because rewardFx (ui.js:644-647) waits much longer for the device that owns the reward (6000 ms auto, up to 9000 ms) than for the other device (1500 / 2600 ms).

### R16. [medium] Victory-screen stats differ between devices and reset after a reload or a mid-game join — BUG, verified=True

**Where:** src/ui.js track() (~651) counts only events replayed on that device; enter() at 2026 resets stats; the 'snap' handler at 1778 calls enter(m.st) on reconnect

**Evidence:** Game 1, same final state on all three devices (rank 11715 / 9635). Host (desktop) victory table: 买下产业 10/11 处, 经过起点 7/7, 完成悬赏 16/17, 拆迁成功 1/2, 收过路费 $4,780/$2,195. The guest had reloaded at round 6 and its screen said 买下产业 2/6, 经过起点 5/6, 完成悬赏 10/14, 拆迁 0/2, 收过路费 $4,680/$2,135. The spectator, who joined at round 8, showed 2/5 properties. Screenshots: /tmp/claude-0/s/755451665125/scratchpad/uirev/online/shots/g1-90-victory-host.png and g1-90-victory-guest.png. The harness flagged it as VICTORY-STATS in duel.log at 482.2 s. Expected: every device shows the same (true) stats for the whole game.

**Suggested fix:** Keep the stats with the game, e.g. accumulate them in the broadcast (host's stats object inside the 'ev'/'snap' payload, stored by the worker in snap), or derive them in the engine state. Take the host's copy on snap/reconnect instead of newStats().

**Verifier:** I reproduced the bug from scratch, so I could not refute it.

Setup: I wrote my own mock room server, /tmp/claude-0/s/755451665125/scratchpad/uirev/statsrefute/room.cjs. It follows the same relay, host and snap rules as worker.js and logs every 'ev' batch the host sends. My own Playwright driver is /tmp/claude-0/s/755451665125/scratchpad/uirev/statsrefute/run.cjs. It runs three devices against the unmodified public/index.html:
- host: desktop, 1280x800
- guest: 390x844
- spectator: 390x844

The game was a 20-round online duel with fast mode on. At round 5 the guest did page.reload(), kept the same sessionStorage cid and rejoined from the join sheet. The spectator joined at round 7. The game ended at round 20 with no console or page errors. All three devices showed the same final worth: guest 客人 $4,290, host 房主 $1,495.

Victory tables (客人 / 房主):
- Host device: 买下产业 11/7, 经过起点 4/4, 完成悬赏 5/4, 最大一笔进账 $480/$160
- Guest device: 买下产业 7/5, 经过起点 4/3, 完成悬赏 4/2, 最大一笔进账 $480/$150
- Spectator: 买下产业 6/5, 经过起点 3/3, 完成悬赏 4/1, 最大一笔进账 $480/$150

Screenshots: shots/90-victory-host.png, shots/90-victory-guest.png and shots/90-victory-spect.png, all under /tmp/claude-0/s/755451665125/scratchpad/uirev/statsrefute/. Full log: run.log in the same folder.

Cross-check: truth.cjs replays the server's event log with the same rules as track(). Over all 83 batches it gives buys 11/7, laps 4/4, bounty 5/4, best 480/160, which exactly matches the host. Counting only batches from round 7 on gives buys 6/5, laps 3/3, bounty 4/1, best 150, which exactly matches the spectator. The guest's numbers fit a count that started partway through round 5, right after its reload. So each device's stats cover only the events it replayed itself.

Code cause:
- stats lives only in device memory and is filled by track() inside show() (src/ui.js ~651/670).
- enter() resets it with `if (!keepStats) stats = newStats(...)` (~2026).
- The 'snap' handler (~1778) calls enter(m.st) without carrying stats over. The snap (worker.js line 131) holds only {st, seats, seq}, so stats can't be restored there.
- save() returns early when net.want is set, so an online reload can't recover stats from localStorage either.

The expected behaviour (every device shows the same true stats for the whole game) is therefore not met. A likely fix is to keep stats in the engine state, or have the host send them with each 'ev'/snap.

Side observation, separate from this bug: the spectator's victory ribbon says 胜利 even though it has no seat.

### R17. [medium] A dropped player's pending decision is played by the computer at once (no grace), even during a 3-second reload — DESIGN

**Where:** src/ui.js:1711 decider(): '!present(s.cid) → ai' on the host, plus the members handler at 1759 that immediately step()s

**Evidence:** Scenario S3 in duel.cjs: the guest reloaded while its own roll prompt was up. Before the guest could rejoin, the host broadcast 'mult,dice,move,pay,bounty-new,turn,potup,energy' for it ('RELOAD host decided for guest meanwhile: 1 batches', duel.log 164.4 s). In other runs the AI that stands in picks x2/x3 and spends the absent player's energy (enforce.log: '乙 开了 x3 倍率，花掉 4 点能量'). On phones, an app switch, screen lock or network blip drops the socket, so a big decision (x5, a buyout, a raid target) gets made by the AI without the player knowing.

**Suggested fix:** When a seated player drops, keep the seat as 'away' and let the normal 25 s decision clock (enforced by the host) run out before the AI acts; if they reconnect in time, they answer the same prompt. Optionally have the stand-in play conservatively (x1, no buyout) and announce it.

### R18. [medium] The other human's big decisions against you are invisible online (raid target, buyout, fly-or-raid, multiplier) — DESIGN

**Where:** src/ui.js step() 'away' branch (1149-1166) only renders mini-games and 'pick' cards; aiPreview() (1316+) does this only for computer players

**Evidence:** oppview.cjs (log /tmp/claude-0/s/755451665125/scratchpad/uirev/online/oppview.log). The host (a person) picked which of the guest's cities to raid and had 拆掉奥兰多 selected. The host saw the targets glowing red (/tmp/claude-0/s/755451665125/scratchpad/uirev/online/shots/opp-raid-host.png). The guest, whose city was about to drop a level, saw only '甲行动中' and a stale rocket card '搭上火箭，直飞任意一站。' (opp-raid-guest.png). In the smoke run the guest's card even read '等房主掷骰子。' while the host was picking a raid target. During a buyout of the guest's Miami for $330, the guest saw only the toll card '甲 付给 乙 过路费 $35' (opp-buyout-guest.png). The guest never sees the opponent's multiplier pill either. Against the computer these moments are shown (ghost pad, red targets, weighed deed). Online, this is where the 博弈 tension should be highest.

**Suggested fix:** In the 'away' branch, show the same previews as aiPreview, keyed on w.k: a ghost launch pad for 'roll'; for 'raid' (or 'fly' with raid:true) startPick-style red highlights on your cities plus a sign like '甲 正在挑你的城市拆迁'; for 'buyout' signBuyout from the owner's side ('甲 想用 $330 强行收购你的迈阿密'). Optionally send light 'hover' hints (pill value, selected target) from the deciding device.

### R19. [medium] After a mid-game reload the way back is a generic sheet with 新建房间 as the main button — DESIGN

**Where:** src/ui.js boot() at 2158-2159 (openOnline(m[1])) and openOnline() at 1903 (新建房间 is btn main)

**Evidence:** The guest reloaded mid-game (duel.cjs S3). The page came back to the classic lobby (3 classic chips, 出发/联机/怎么玩) with the 联机对战 sheet open. The big yellow primary button was 新建房间, and the room code was filled in above a secondary 加入房间 (/tmp/claude-0/s/755451665125/scratchpad/uirev/online/shots/g1-30-after-reload-guest.png). Only after tapping 加入房间 did the guest get the snap and rejoin the same game (round 7, cash in sync). A player who taps the obvious button creates a new room and leaves their opponent playing against the AI.

**Suggested fix:** When the URL has #room-XXXX and a name is saved, rejoin automatically (call joinRoom(code) in boot), or at least make 回到房间 XXXX the primary button and drop 新建房间 to secondary. Also keep the speed toggle setting across the reload (it resets to normal).

### R20. [low] Nothing shows that the opponent left or that the computer is now playing for them — POLISH

**Where:** src/ui.js members handler 1748-1759; buildCrew() only runs in enter(), so the robot icon never appears for a seat that dropped

**Evidence:** S8: the host closed its tab in game 2. The guest correctly became host and play went on (the AI took the departed seat; victory on guest and spectator, rank 9740 / 3860). But the guest's HUD still showed the departed player as a normal human panel with '房主行动中…' while the AI moved instantly (/tmp/claude-0/s/755451665125/scratchpad/uirev/online/shots/g2-20-host-left-guest.png). The one-line note '你现在是房主…' is only said when the device isn't busy replaying, and in the host-reload test it never appeared (the guest was replaying ev 144 when the members message came; duel.log 493.8 s).

**Suggested fix:** On a members change, mark seats whose cid is gone with an offline/robot badge on their duel panel and show a short banner ('房主 离线，电脑代打' / '房主 回来了'). Show the new-host note after the replay finishes too, not only when idle.

### R21. [low] Timeouts the host enforces are silent, and the stand-in AI gambles the idle player's energy — POLISH

**Where:** src/ui.js:1158-1162 (host's enforcement callback has no say()/flag) vs 1254 (guest's own timeout says 超时)

**Evidence:** enforce.cjs paused the guest's JS (like a locked phone) at four prompts. The host correctly enforced after 25.0-26.1 s each time ('ENFORCED after 25061 ms'), and the guest caught up with no stale action and no desync. But neither screen ever said it was a timeout. The log only read '乙 开了 x3 倍率，花掉 4 点能量' (enforce.log 48.0 s, 100.9 s) or '乙 开了 x2 倍率'. When the guest's own clock ran out with the page awake, it also rolled x2 ('客人 开了 x2 倍率，花掉 1 点能量', duel.log IDLE +24500).

**Suggested fix:** Broadcast a flag with host-enforced actions (e.g. an 'ev' field timeout:p) so every device says '乙 超时，电脑代为决定'. Consider making timeout answers conservative (x1, no buyout, decline optional costs) instead of the full ZB.ai choice.

### R22. [low] Bounty card says 抽 2 张卡 but one draw completes it — BUG

**Where:** src/ui.js:282 BOUNTY.card { t: '抽 2 张机会/命运卡', s: '抽 2 张卡' } vs engine ZB.BOUNTIES.card (need 1, x '抽一张机会/命运卡')

**Evidence:** Spectator and guest screens show the bounty tile '抽 2 张卡' with a single progress pip per side (/tmp/claude-0/s/755451665125/scratchpad/uirev/online/shots/g1-40-spectator-spect.png, opp-raid-guest.png). The engine's definition from node: 'card 1 抽一张机会/命运卡 {cash:80, shield:1}', and the guest's log said '完成悬赏“抽一张机会/命运卡”' after a single draw.

**Suggested fix:** Use the engine's text: set BOUNTY.card.s to '抽 1 张卡' / '抽一张卡' (and .t to match), or build the short label from ZB.BOUNTIES[id].need.

### R23. [low] Duel still uses the classic word 会员卡 for the shield on the wheel and in card text — POLISH

**Where:** src/engine.js:177 WHEEL { b: '会员卡' } (copied into WHEEL_DUEL at 184); src/ui.js:437 cardText 'shield' → '得到一张会员卡'

**Evidence:** In a duel the wheel shown to both players has a 会员卡 slice (/tmp/claude-0/s/755451665125/scratchpad/uirev/online/shots/desync-2-guest.png), while the HUD, log and spec §2.3 call it 防护罩 and it also blocks raids. Mixed wording on the same screen.

**Suggested fix:** In WHEEL_DUEL, map the shield slice to { b: '防护罩', k: 'shield' }. Make cardText('shield') return '得到一个防护罩' when isDuel().

### R24. [low] Spectators get no 观战 label and see a 胜利 victory ribbon with fireworks — POLISH

**Where:** src/ui.js snap handler 1770-1779 (note '已连上这一局。'); showVictory() 2083-2090 (lost=false when no seat is 'me')

**Evidence:** A third context joined at round 8 and correctly only watched: no prompts, it never sent an act, its state matched at every settle point, and it saw the victory screen in both games. But its screen looks like a player's: '房主行动中' with a countdown ring, '等房主掷骰子', and nothing saying it is a spectator (/tmp/claude-0/s/755451665125/scratchpad/uirev/online/shots/g1-40-spectator-spect.png). At the end it got the red 胜利 ribbon and fireworks as if it had won (duel.log VICTORY spect rib '胜利').

**Suggested fix:** When no seat belongs to this device, show a small '观战中' tag in the HUD or under the buttons, say '你在观战房间 XXXX' on join, and use a neutral ribbon ('终局') on the victory screen.

## Lens: visual

### R25. [high] Money numbers and cash bursts never appear over the piece. They all fall back to the middle of the screen — BUG, verified=True

**Where:** src/ui.js gainFx/payFx (~l.620-642: `at: o.at || toks[p]`, `from: o.from || o.at || toks[p]`), shield-use (~l.867 `at: toks[p]`); src/fx.js pt() l.61-67 (it rejects rects where width and height are both 0)

**Evidence:** `.tok` elements measure 0x0 (`tok0 rect [282,264,0,0]`; `.body` is 32x58). FX.pt() then falls back to (innerWidth/2, innerHeight*0.42). Test: car at (282,234), boot at (115,300). bigNumber(-50, at: tok0) and bigNumber(80, at: tok1) both draw at (195,354) and stack on each other: /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/tok-anchor-crop.png. In play, a toll the car pays shows '-$49 过路费' beside the boot at screen centre (/tmp/claude-0/s/755451665125/scratchpad/uirev/polish/full390/089-bigNumber:lossxN-过路费-380ms.png). At 1280 the '-$60 x3' floats in empty space by the toolbar at (640,336) while the payer is at (265,330) (/tmp/claude-0/s/755451665125/scratchpad/uirev/polish/p1280/057-bigNumber:lossxN-过路费-380ms.png). Expected: SPEC §4/§5 says the number pops over the mover's piece, so you can see who gained or lost.

**Suggested fix:** Pass bodies[p] (or the token's projected point) instead of toks[p] everywhere a token is a target. Or make pt() accept a 0x0 rect: use r.left/r.top when width = height = 0.

**Verifier:** Reproduced from scratch with my own Playwright scripts (/tmp/claude-0/s/755451665125/scratchpad/uirev/tokanchor-refute/static.cjs and play.cjs). The .tok elements are 0x0: at 390x844 tok0 is [217,410,0x0] while its .body is 32x58 at (201,352); at 1280 the .body is 69x127 but the .tok is still 0x0. Direct test: FX.bigNumber(-50,{at:tok0}) and FX.bigNumber(80,{at:tok1}) both drew at translate(195px,354.5px), which is exactly the fallback (innerWidth/2, innerHeight*0.42), so they stack. At 1280 both drew at (640,336). In real duel play I wrapped FX.bigNumber/cashBurst. At 390, 8 of 8 numbers anchored on a piece drew at (195,354.5), for example a 过路费 -40 whose payer body was at (56,257). At 1280 every number anchored on a piece drew at (640,336), for example a 过路费 whose payer was at (161,449). Screenshots: /tmp/claude-0/s/755451665125/scratchpad/uirev/tokanchor-refute/play390-2-过路费.png shows -$38 过路费 by the centre dice while the paying car is at the left edge on 迈阿密. /tmp/claude-0/s/755451665125/scratchpad/uirev/tokanchor-refute/play1280-3-过路费.png shows -$36 floating near the toolbar far from the boot. 强行收购, 油钱, 起点旅费 and 猜大小 numbers were affected the same way, and the 猜大小 cashBurst from the piece also started at the centre. Cause: src/style.css l.139 gives .tok width:0;height:0. src/fx.js pt() (l.61-67, check on l.63) skips rects whose width and height are both 0. src/ui.js passes toks[p] at l.624/625 (gainFx), l.634 (payFx) and l.867 (shield). Likely fix: pass bodies[p] or a point above it, or let pt() accept a 0x0 rect from an element that is on the page and not hidden. Expected per SPEC §4/§5: the number pops over the mover's piece.

### R26. [high] The raid's payoff (impact, building drop) plays under the '拆迁队!' banner on phones — BUG, verified=True

**Where:** src/ui.js show() 'raid' case ~l.987-1001: `await upTo(fx('banner','拆迁队!',{ms:800}),800)`, then impact/shake/razed

**Evidence:** The banner really lasts about 1.56-1.74 s (380 ms in + 800 ms hold + 380 ms out). The UI stops waiting at 800 ms and fires the impact while the band (y≈260-410 at 390 wide) covers the target tile. Screencast every 80 ms: /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/sheet-raid-390.png (frames in /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/seq/raid-390x844/). At 1200 ms the crack star and at 1280-1360 ms the shock ellipse draw on top of the banner text '目标：费城'. The tile drop happens behind the band, and when the band leaves at about 2.1 s the city is already razed: /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/raid-impact-hidden-390.png. Expected: the raid is a 2-3.5 s big moment (SPEC §6), so the hit should be seen.

**Suggested fix:** Shorten the raid banner (about 500 ms hold) and wait for it to finish before calling impact(). Or anchor the banner above the board on phones. Or drop the banner and use the impact (with the shake) as the slam.

**Verifier:** I reproduced the bug from scratch with my own Playwright script, so I could not refute it.

**How I tested:** the script is /tmp/claude-0/s/755451665125/scratchpad/uirev/raidbanner-refute/raid.cjs. It starts a duel, then edits the localStorage save so that:
- the AI owns 费城 (#1, level 0) and three other cities;
- the human has a raid waiting (`st.wait={k:'raid',p:0,...}`, `queue=[{op:'next'}]`).

It then resumes the game, clicks the 费城 cell and clicks 拆掉费城. A requestAnimationFrame logger records, every frame, where the banner band and the target cell are on screen, the crack/ring/chip particles, the `.razed` class and the layer order. A CDP screencast captures about 60 fps.

**What I saw at 390×844, normal speed (final run, no page errors):**
- The banner is fully opaque from 88 ms to about 1300 ms and fades out at 1574–1641 ms. Its box is about y259–416, full width. The 费城 cell is at y370–408, so the two overlap from 88 to 1574 ms.
- The impact fires at 826 ms. At that moment the crack star, two rings and 12 chips start, `cells[1].classList.add('razed')` runs, and the tile recoils (cell rect moves 166↔176 px).
- The crack ends at 1131 ms. The 0.5 s `razed` keyframe ends at about 1330 ms. Both happen while the band covers the tile.
- The logger counted 30 frames where the impact or razed animation was running under the opaque band (826–1574 ms).
- The pooled crack and ring elements are appended after the banner (the layer order was always `crack-above-banner`). So the crack star and the shock ellipse draw over the subtitle '目标：费城' while the tile itself is hidden.
- When the band leaves (about 1650 ms) the city is already razed and still.

**Variants:**
- Level 2 target (building drops one level): same result, 28 frames under the band.
- Fast mode: same. The impact is at 423 ms and the band stays until 807 ms.
- Not reproduced on desktop 1280×800 with the same target: the band is at y167–473 and the tile at y647–709.
- Not reproduced on the phone when the target is 洛杉矶 (#17, top of the board, y179–218).
- So on phones the bug hits the cities on the board's two lower edges, the ones under the band at about 40% of screen height (#1, 2, 5, 7, 8, 22, 23, 26–29).

**Evidence** (all in /tmp/claude-0/s/755451665125/scratchpad/uirev/raidbanner-refute/):
- final390/sheet.png
- raid-390-992ms-crack-over-banner.jpg
- raid-390-1092ms-shock-over-banner.jpg
- raid-390-1692ms-band-gone-already-razed.jpg
- frame logs: final390/log.json and the p390-*/log.json files

**Cause:** src/ui.js, `show()` 'raid' case at l.987–1001. `await upTo(fx('banner','拆迁队!',{...ms:800}),800)` stops waiting after 800 ms. But in src/fx.js `banner()` (l.489–525) the band only starts leaving at inMs 380 + hold 800 = 1180 ms, and takes another 60 + 320 ms to go. After the impact, the UI waits only `raw(260)` + `upTo(hit,1100)`. The same pattern is in the 'raid-block' case (l.1006: `ms:700`, upTo 700).

**Expected:** SPEC §6 calls the raid a 2–3.5 s big moment, so the hit and the building drop should be visible, not hidden behind the banner.

**Harness note:** an early run without the `queue` entry threw 'Maximum call stack size exceeded' in `ZB.begin`. That came from my synthetic save having an empty queue, not from the game. Adding `queue=[{op:'next'}]` removed it, and the timing did not change.

### R27. [high] The 决胜时刻 banner slams in under the computer's still-dimmed reward overlay — BUG, verified=True

**Where:** src/ui.js rewardFx() ~l.644-648 (cap 2600 ms for non-local players) and 'final' case ~l.1035-1041; src/fx.js showReward() (z-index 950) vs banner (.fx-layer z 900)

**Evidence:** Screencast of the round change into the final phase: /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/final-under-reward-390.png (frames f030-f039 in /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/seq/final-390x844/, sheet /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/sheet-final-390-a.png). From 2.5 s to 3.2 s, the slam-in of the climax banner happens under the dark dim and rays of the AI's '悬赏完成' modal. Auto-collected (AI) rewards took 2.0-3.5 s (p360 log: 2909, 3017, 3411, 3482 ms), longer than the 2600 ms cap, so the next effect starts while the overlay is still fading.

**Suggested fix:** Have reward() resolve only after its overlay is removed, or have the UI await the real promise for AI rewards. At minimum, delay the 'final' banner until no .fx-rw is in the DOM, or raise banners above the reward layer.

**Verifier:** I reproduced the bug from scratch with my own script, and it shows up on every run (3 runs at normal speed, 1 in fast mode).

How I set it up: the script is /tmp/claude-0/s/755451665125/scratchpad/uirev/final-reward-refute/repro.cjs. It starts a duel, then edits the save (zbmg.save.v2) to round 21 with finalFrom 22 and the computer (seat 1) to move. The computer stands on 16 and already owns 波特兰 (22), and a 'trio' bounty is on the board. The dice are rigged to 2+3 with ZB.setRandom. The script then resumes with 继续上一局. The game log confirms the run: "小蓝 掷出 2 和 3。小蓝 花 $350 买下旧金山。小蓝 完成悬赏"拥有同一地区 2 座城市"，领到 $200 + 2 点能量。决胜时刻：最后 4 回合…". A MutationObserver plus a per-frame sampler record when the reward overlay (.fx-rw) and the 决胜时刻 banner are added and removed, the opacity of the overlay's dim and rays, the banner band's opacity, and elementFromPoint at the banner's centre.

What I measured (ms after the AI's 悬赏完成 overlay is inserted):
- 390x844, normal speed: the banner is inserted at 2945. Its band goes from opacity 0 to 1 between 3002 and 3041, and the slam-in is over by about 3325. Through that whole time the dim and rays stay at opacity 1 (until 3290), fade until 3533, and the overlay is removed at 3541. That is 25 sampled frames with both on screen. In every one, elementFromPoint at the banner centre hits an element inside .fx-rw, which has z-index 950 against 900 for the banner's .fx-layer.
- Second 390 run: banner at 2982, overlay removed at 3639.
- 1280x800: banner at 2946, overlay removed at 3716.
- Fast mode at 390: banner at 1420, dim still at 1 until 1675, overlay removed at 1845.

What I saw: /tmp/claude-0/s/755451665125/scratchpad/uirev/final-reward-refute/sheet-trio-390.png (frames from run-390x844-trio/) shows the red 决胜时刻 banner slamming in dark and washed out under the reward's dim and rays. The $200 and +2 能量 cards fly across it, and the banner only becomes clean once the overlay is gone. No console errors.

Expected: the climax banner should appear only after the AI's reward overlay has fully gone, or at least sit above it.

Cause, which matches the code:
- In src/ui.js rewardFx() (l.644-647), an AI reward is capped at upTo(…, 2600), with auto 1500.
- In src/fx.js showReward() (l.800-826), the auto-collect timer only starts after the intro: 520 ms ribbon, 60+170 ms for the items, then 160 ms. So the AI collects at about 2.4 s. The flights take about 750 ms more and the dim fade 260 ms, so the overlay lives about 3.4-3.7 s.
- After the cap, the 'energy' and 'bounty-new' events (pause 350) run, and then the 'final' case (ui.js l.1035-1041) fires its banner at about 2.95 s.
- The banner lives in .fx-layer (fx.css l.3, z 900), below .fx-rw (fx.css l.59, z 950), so it animates underneath the overlay.

Likely fixes: make the AI cap in rewardFx cover the overlay's full lifetime, or have the 'final' case wait until the reward is gone (fx.js already chains rewards in rewardChain). Raising the z-index of climax banners would also work. The same 2600 ms cap could hit any banner that follows an AI reward, for example the next round's 第 N 回合 banner, but I did not test that.

### R28. [high] A multiplier banner on almost every roll holds the dice back 1.1 s, and full-width banners cover the board about a third of the time — DESIGN

**Where:** src/ui.js show() 'mult' case (~l.694-701, `await upTo(banner, 1100)`), 'turn' round banner (~l.676-680), 'dice' 对子 banner (~l.713-719); src/fx.js banner()

**Evidence:** Measured GO-to-dice latency (/tmp/claude-0/s/755451665125/scratchpad/uirev/polish/latency.cjs): x1 → toss at 5 ms; x2 → 1124 ms; x3 → 1121 ms; first step of the walk at 3.0 s for x2. x2 costs only 1⚡, so it is the routine choice. Full 390x844 run (two games, /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/full390/fxlog.json): 57 x2/x3 banners averaging 1.86 s on screen, 40 '第 N 回合' banners (1.3-1.8 s), 16 '对子!' (1.71 s). Banners plus modals were up 391 s of 1090 s, about 36% of wall time. The roll strip is /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/strip-roll-390.png. SPEC §6 says routine moments ≤1.2 s, and pressing GO should feel instant. Big moments lose their weight when the same slam plays every turn.

**Suggested fix:** Start the dice tumble at once. Show the multiplier as a pill slam plus a small 'x3' badge by the dice, running alongside the roll without waiting on it. Keep full-width banners for x5, 决胜时刻, raids and landmarks. Replace the per-round banner with a pop of the HUD round counter.

### R29. [medium] The GO button overlaps the stop card at every size and covers its facts line on tablet — POLISH

**Where:** src/style.css l.506 `.go{… margin:-1.9em 0 -.3em}`; .sign facts row

**Evidence:** Overlap of the GO top with the sign bottom: 360x640 9 px, 375x667 9, 390x844 9, 412x915 10, 768x1024 21, 1280x800 8 (/tmp/claude-0/s/755451665125/scratchpad/uirev/polish/overlap.cjs). At 768 the ring hides '现金' in '现金 $1,500 产业 0 处': /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/zoom-768-pad.png. At 360 it bites the card edge: /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/zoom-360-bottom.png.

**Suggested fix:** Keep the break-out look but reserve that space: give the sign extra bottom padding in duel, or reduce the negative margin so it never reaches the text.

### R30. [medium] On small phones (360x640) text is clipped mid-glyph and the buyout/raid explanations are cut — POLISH

**Where:** src/style.css l.213 `.sign h2{white-space:nowrap}`, l.216 `.sign p{-webkit-line-clamp:3}`, l.482 `.bty .bt` ellipsis; narrow layout of the sign card

**Evidence:** 360x640: h2 scrollWidth 97 > clientWidth 76, so '小红的回合' shows as '小红的回' and '选一座城市拆掉' as '选一座城', cut with no ellipsis. The buyout text stops at '花 $380 把…'. Bounty labels read '到国家…' and '开倍率…'. The whole frame is only 270 px wide on a 360 screen. See /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/scenes-360-grid.png and /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/bounty-360.png. At 768 the buyout card also cuts the monopoly-progress line: '…买下后你在南方腹地有 2/3 座城市，这...' (/tmp/claude-0/s/755451665125/scratchpad/uirev/polish/p768/094-buyout-prompt.png).

**Suggested fix:** At narrow widths, stack the picture above the text or shrink the picture column. Let h2 shrink (clamp() font size) or wrap. Raise the line clamp for buyout and raid prompts, or move the region and monopoly info into the facts row.

### R31. [medium] Phone HUD and pad microtext is 7.5-9.6 px; the final-phase countdown is a 54x70 px box — POLISH

**Where:** src/style.css duel HUD (#vs .vs-l/.vs-r, #tug .knot), launch pad (.mp-o i, .go small, .pad-en small), .bty .bprize

**Evidence:** At 390x844: multiplier option strip 7.6 px, GO subtitle 9.1 px, energy label 9.6 px, '第'/'回合后结束' 8.3 px, tug lead 9.6 px, bounty prize 8.5 px. At 360: 7.5 / 8.9 / 8.2 px. The same elements are 11-44 px at 1280. The glowing 决胜时刻 counter is 54x70 px with '回合后结束' at 8.3 px: /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/vs-final-390-x4.png; pad: /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/zoom-360-bottom.png. Lobby round sub-labels ('约 20 分钟') are 8.3 px.

**Suggested fix:** Floor these with max(11px, …). On phones drop the x1/x2/x3 strip, since the pill already shows the current value. Give the final countdown its own wider pill under the HUD.

### R32. [medium] The final-phase theme shift is barely visible — DESIGN

**Where:** src/style.css l.550-552 (`.app:has(.frame[data-final="1"])` radial tints, board glow), l.464 `.vs.fin`

**Evidence:** Normal vs data-final=1 at 390: the top-corner colour moves only from (235,240,243) to (236,232,231), and the mean pixel difference is 11 of 765. Apart from the small red round box the screen looks the same: /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/theme-normal-390.png vs /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/theme-final-390.png. SPEC §4 asks for a theme shift and a glowing countdown for the climax.

**Suggested fix:** Use a stronger treatment: warm or red vignette, pulsing board rim, HUD panels tinted, a persistent '决胜 x2' tag on tolls, a faster tick or heartbeat sfx in the last round.

### R33. [medium] The computer's bounty claims use a full-screen dimmed modal about 8 times a game — DESIGN

**Where:** src/ui.js rewardFx() ~l.644-648 and 'bounty' case ~l.961-976

**Evidence:** Full run: 17 AI reward modals with auto 1500 lasted 2.0-2.9 s each, against 30 for the human (/tmp/claude-0/s/755451665125/scratchpad/uirev/polish/full390/fxlog.json). The p360 run had 3.0-3.5 s. Example: /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/scenes/390x844/raid-3-after-1700.png. SPEC §6 says a modal is for the human who benefits.

**Suggested fix:** For the opponent, light the bounty card in their colour and fly the prize icons to their panel (about 1 s, no dim), keeping the modal for the local player. This also lets the next event play cleanly.

### R34. [low] The reward screen keeps an empty dimmed ray backdrop up after the prizes have flown away — POLISH

**Where:** src/fx.js showReward() end (~l.820-829: `await Promise.all(flights)` before fading the dim and rays)

**Evidence:** 80 ms screencast /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/sheet-reward-390.png: items leave by about 4.5 s, then frames 4480-4800 ms show only spinning rays on the dim before the fade. The intro takes about 1.3 s from dim to the 收取 button.

**Suggested fix:** Start the dim and ray fade with the last flight (delay ≈ 200 ms), and bring the button in alongside the second item.

### R35. [low] Low cash has no visual treatment — DESIGN

**Where:** src/ui.js render()/renderDuel(); src/style.css .chip .cash

**Evidence:** At $60 vs $4,800 the cash is in normal ink with no pulse, colour or warning: /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/scenes/390x844/low-0-ask.png, /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/scenes/360x640/low-0-ask.png. This misses an easy tension cue in a 1v1.

**Suggested fix:** Below about the biggest toll ahead, tint the cash red and pulse it, and show a small '危险' tag. Optionally redden the tug bar end.

### R36. [low] Inconsistent display typography in buttons, pill and rules — POLISH

**Where:** src/style.css .btn (body font), .mp-c (ZB Num), l.301-302/633 (.sheet h3 vs h3.plain vs h3.duel-h); src/body.html rules icons (.gi ⚡★⛨✸⇄↑)

**Evidence:** Main CTAs (出发, 买下 $200, 收购, 拆掉费城, 再来一局) are 'PingFang SC' 700 14.5 px, while the FX '收取' button and the titles use ZB Sign. The pill's '免费' is set in ZB Num, which has no CJK glyphs, so it falls back. In 怎么玩 the sheet title is 20 px body font but the 双人对决 section header is 27 px ZB Sign, so the section outranks the sheet. The rule icons are missing from ZB Num and fall back to system glyphs: ⚡ renders as a colour emoji next to flat glyphs in /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/rules/rules-390x844-duel.png. Coverage script: /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/fonts.cjs.

**Suggested fix:** Use var(--f-sign) for .btn.main and wrap the pill's CJK text in an --f-sign span. Unify the heading scale. Replace the glyph icons with the inline SVGs already in ui.js (SVG.bolt, SVG.shield, SVG.raid…).

### R37. [low] The rules sheet's close button sits on top of the text — POLISH

**Where:** src/style.css .sheet-x / sheet-card header padding

**Evidence:** Scrolled to the duel section at 390x844, the round × covers '基本玩法…' in the intro line: /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/rules/rules-390x844-duel.png.

**Suggested fix:** Give sheet content a right gutter equal to the button, or use a sticky header bar with a background.

### R38. [low] Victory/defeat: page buttons show beneath the card, and on short screens the card overflows — POLISH

**Where:** src/ui.js showOver()/showVictory() (buttons(list) stays rendered under the overlay); src/style.css l.555-556 .victory/.vic-card

**Evidence:** The board's own '再来一局 / 回到开始' peek out under the card's bottom edge (y≈760-790): /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/full390/281-victory.png, /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/lose-pair.png. At 360x640 the overlay scrollHeight is 714 > 640, so 回到开始/看棋盘 are below the fold; on 844x390 landscape the card is 730 px tall (/tmp/claude-0/s/755451665125/scratchpad/uirev/polish/win-pair.png, vicfit.cjs).

**Suggested fix:** Clear #btns while the victory overlay is shown. On short viewports, compact the stats table (2 columns, fewer rows) and pin the button row to the bottom.

### R39. [low] A duel starts with no face-off moment — DESIGN

**Where:** src/ui.js newGame()/enter() and the 'turn' case (round banner only when s.round > 1)

**Evidence:** After 出发 the board sweeps and goes straight to '小红的回合' with no 'VS' intro, rivalry framing or stakes: /tmp/claude-0/s/755451665125/scratchpad/uirev/polish/full390/004-start-1150ms.png. For a PvP-tension mode, the first second is the cheapest place to set the rivalry.

**Suggested fix:** Add a short (≤1.5 s) face-off: both badges slide in from opposite sides with 'VS', round count and starting cash, using the existing banner and countTo.

## Lens: fun

### R40. [high] The opponent's bounty uses the same full-screen 收取 modal, with no name on it — BUG, verified=True

**Where:** src/ui.js rewardFx() 644-648 and the 'bounty' case 961-976 (ribbon is always '悬赏完成'; non-local players still get the modal with auto 1500 ms and a wait of up to 2.6 s)

**Evidence:** g1-smart-phone/0072-reward-3.png shows a dimmed full-screen '悬赏完成 / 经过起点 / $360 x3 / +1 能量 / [收取]'. This was 小蓝's bounty, but nothing on the card names 小蓝.
Reward screens per game: 22 (g1), 17 (g2), 27 (g3), 36 (g4). About half were the computer's, so I watched roughly 20–45 s per game of someone else's prize screen, each with a button that looks like mine to press.

**Suggested fix:** Use rewardFx's modal only when decider(p)==='me'. Title it '你完成悬赏!'.
For the opponent, show a non-modal toast anchored to their HUD panel in their colour, without dim or button: '小蓝 抢先完成「经过起点」 +$360 +1⚡'. Play the card's 'won' flash and the flip, about 1.2 s (fast 0.6 s). This also adds rivalry: the race was lost, so say so.

**Verifier:** I could not refute it. My own script reproduces it on both phone and desktop.

What I did: I wrote /tmp/claude-0/s/755451665125/scratchpad/uirev/bounty-refute/probe.cjs. It plays a duel at default speed, with 小红 as the human and 小蓝 as the computer (confirmed in the lobby screenshot). A MutationObserver records every full-screen reward modal (.fx-rw) as it appears: ribbon, title, button text, and the log line said just before it, which names who earned the reward. The player presses 收取 only on 小红's modals and leaves 小蓝's to close on their own timer. It screenshots each modal once its button has fully appeared. I ran it for 9 minutes at 390×844 (reached round 24 of 25) and at 1366×900 (round 25). No page errors.

What I saw:
- Phone: 28 reward modals, 15 of them 小蓝's. Each of 小蓝's stayed on screen 3.3–3.8 s, 54.1 s in total.
- Desktop: 22 modals, 12 of them 小蓝's, each on screen 3.5–4.2 s, 45.7 s in total.
- All of 小蓝's modals had the ribbon 悬赏完成 and the same yellow 收取 button as mine, with a countdown bar under the label.
- None of the 50 modals had a player name (小红, 小蓝 or 电脑) anywhere in its text.
- /tmp/claude-0/s/755451665125/scratchpad/uirev/bounty-refute/390x844/rw-06-小蓝-r5.png matches the reviewer's evidence exactly. It shows a dimmed full screen with '悬赏完成 / 经过起点 / $360 奖金 x3 / +1 能量 / [收取]', while the dimmed log below reads '小蓝 完成悬赏“经过起点”'.
- My own bounty (rw-01-小红-r2.png) looks identical in layout, ribbon and button. Desktop shows the same thing in 1366x900/rw-01-小蓝-r2.png.
- The only clues about whose prize it is sit behind the dim: 小蓝's highlighted panel, the 小蓝行动中 line and the log text. At the very end the items fly to 小蓝's chip.

Code: rewardFx() at src/ui.js:644-648 always calls fx('reward') with button '收取'. The only difference for players not on this device is auto 1500 ms and a wait capped at 2.6 s (700 ms in fast mode). The bounty case at ui.js:961-976 always uses ribbon '悬赏完成' and the bounty text as title, with no name. showReward in src/fx.js:732-829 draws the same full-screen modal regardless.

One correction to the report: the modal actually stays up about 3.3–4.2 s, not 2.6 s. The UI stops waiting after 2.6 s, but the modal finishes its fly-out on its own after that. So the cost per game is a little higher than stated. The other two call sites, 大丰收 at ui.js:801 and 旅行基金 at 907, are gated by decider(p)==='me' && !fast, so only bounties show this modal for the opponent.

### R41. [medium] The 'trio' bounty is often claimed the moment it appears, a free prize with no race (also multiplied mid-move) — BUG, verified=True

**Where:** src/engine.js:414-415 ('a fresh trio can already be met' → checkOwn), 424, 433-435

**Evidence:** In g1 I claimed '拥有同一地区 2 座城市' 3 times without doing anything for it: 316.0 s, 584.0 s and 627.4 s.
At 584 s it came straight after the 'mult' bounty modal, as a second modal with '$600 + 2 点能量' (×3 because I was the mover).
At 627 s it came right after '悬赏“领走旅行基金”没人完成，换成“拥有同一地区 2 座城市”'.

**Suggested fix:** When refilling, skip 'trio' if either player already qualifies, or count only regions where a 2nd city is gained after the bounty appears (store a baseline per player). Never multiply a claim that the move did not cause.

**Verifier:** I could not refute it. I reproduced the bug three ways.

1) Forced repro in the real built page (/tmp/claude-0/s/755451665125/scratchpad/uirev/trio-bounty/repro.cjs, 390x844). I gave the human seat 2 cities in 东北走廊 (费城 and 华盛顿), put 'mult' on the bounty board, made 'trio' the next bounty card, then tapped the pill to x3 and pressed GO.
- Result: modal 1 '悬赏完成 用倍率掷一次骰子 +4 能量', then right away modal 2 '悬赏完成 拥有同一地区 2 座城市 $600 奖金 x3 +2 能量'.
- Engine events: bounty(mult) -> bounty-new(trio) -> bounty(trio, prize.cash 600, m:3), all in the same act() batch with no ownership change in between.
- Log line: '小红 完成悬赏"拥有同一地区 2 座城市"，领到 $600 + 2 点能量。'
- Screenshot: /tmp/claude-0/s/755451665125/scratchpad/uirev/trio-bounty/repro-phone-modal2-5.1s.png

2) Two unforced full 25-round games in the real UI (play.cjs; human vs AI; ZB.act/ZB.begin wrapped to log every event; analysed with analyze.cjs). g1 was at 390x844, g2 at 1280x800. A 'trio' was drawn 4 times in total and all 4 were claimed in the same batch that drew it. Each time the claimant already had 2+ cities in a region before the action, so nothing was raced.
- g1 round 5: AI (小蓝) claims 'buy', the refill is trio, claimed at x3 for $600 (g1-trio-1-104.6s.png).
- g1 round 18: the human claims it at round start right after a bounty expiry, $200 (g1-trio-4-388.3s.png).
- g1 round 20: AI claims 'game' ($450), the refill is trio, claimed at x3 for $600. Log: '小蓝 完成悬赏"玩一次小游戏"，领到 $450。 小蓝 完成悬赏"拥有同一地区 2 座城市"，领到 $600 + 2 点能量。' (g1-trio-7-452.2s.png)
- g2 round 20: claimed right after the 'park' claim, $200 (g2-trio-1-392.8s.png, desktop).
- No page or console errors.

3) Engine statistics over 1000 seeded AI-vs-AI duels (sim.cjs):
- 78% of trio claims (1833 of 2350) happen the instant the card appears, about 1.83 per game, in 97% of games.
- 1449 came after another claim and 384 after an expiry.
- 575 of those instant claims were multiplied ($600 at x3, $1000 at x5).

Code location: src/engine.js claim() line 415 (`if (st.bounties[b].id === 'trio') checkOwn(st, emit, pid)`) and expireBounties() line 424 call checkOwn as soon as a trio is drawn. checkOwn lines 433-435 claim it for anyone who already owns 2 cities in a region. claim() line 403 then multiplies the cash through multFor(), because the mover is st.cur with st.mult > 1.

This behaviour is documented on purpose in notes/engine.md lines 48 and 55 ('trio is checked ... when a trio is drawn'; the 'never multiplied' rule covers only the round wrap). So it is a design defect, not a stray coding slip. It still contradicts SPEC §2.2 ('Bounties ... a race'). In mid and late game it acts as a free, often x3, cash drop stacked on another reward.

### R42. [medium] Victory screen: '惜败' on blowouts, no margin shown, 最大一笔进账 ignores laps and bounties — BUG, verified=True

**Where:** src/ui.js showVictory() ~2083-2130 (lost → always '惜败'), track() 651-666 (best only from gain/pot/toll)

**Evidence:** - g2-naive-phone/zz-over.png: ribbon '惜败' for $2,985 vs $11,315.
- g3-bold-desktop/zz-over.png: lost by $60 but the margin is not shown.
- Same screen says my 最大一笔进账 was $740, though transcript 772.7 s has '小红 经过起点，领到旅费 $4,500（x10）'. Bounty cash (up to $600) is also not counted.

**Suggested fix:** Ribbon by margin: < 10% of total worth → '惜败' (plus '只差 $60!'); otherwise '落败'. For a win: '险胜' or '大胜'.
In track(), also count case 'lap' (e.amt) and case 'bounty' (e.prize.cash) into best.
Add one '关键时刻' line: the single biggest swing, e.g. '第 24 回合 x10 过起点 +$4,500'.

**Verifier:** I could not refute it. I reproduced all three parts from scratch with my own Playwright script.

Setup: script /tmp/claude-0/s/755451665125/scratchpad/uirev/victory-refute/play.cjs. Each run is a 20-round duel against the computer with the speed toggle on. I recorded every new #log line with a MutationObserver and read the .victory DOM at the end. Two runs:
(a) phone 390x844 with a naive policy that declines buys, upgrades and buyouts;
(b) desktop 1280x800 with a policy that always clicks the main button.
Neither run had console or page errors.

1. '惜败' on blowouts: CONFIRMED.
- Desktop, /tmp/claude-0/s/755451665125/scratchpad/uirev/victory-refute/greedy-desktop/over.png: ribbon '惜败', 小蓝 $7,020 vs 小红 (me) $2,110. The winner had 3.3x my worth.
- Phone, /tmp/claude-0/s/755451665125/scratchpad/uirev/victory-refute/naive-phone/over.png: ribbon '惜败', $7,770 vs $4,500.
- Code: src/ui.js:2104 is `${lost ? '惜败' : '胜利'}`. A loss always gets the same ribbon, whatever the margin. notes/ui.md:60 specifies exactly this, but 惜败 means a narrow loss, so it is the wrong word for a blowout.
- A headless engine check (/tmp/claude-0/s/755451665125/scratchpad/uirev/victory-refute/headless.cjs, 200 AI-vs-AI duels of 25 rounds) found 59 of 200 games where the winner's worth was at least 2x the loser's.

2. Margin not shown: CONFIRMED as described. Both screenshots show only the two worth bars. Nowhere does the screen say how much the loser lost by (no '差 $4,910' line). The vic-why line only says '走完 20 回合，身家最高'. Code: src/ui.js:2096 and 2107. This is a missing feature rather than a broken one.

3. 最大一笔进账 ignores laps and bounties: CONFIRMED.
- Desktop: the screen shows 小红 $590 and 小蓝 $630. My log (/tmp/claude-0/s/755451665125/scratchpad/uirev/victory-refute/greedy-desktop/log.txt) has '381.9s 小红 经过起点，领到旅费 $900（x2）' and '224.3s 小蓝 经过起点，领到旅费 $1,350（x3）'.
- Phone: the screen shows 小蓝 $540. The log (/tmp/claude-0/s/755451665125/scratchpad/uirev/victory-refute/naive-phone/log.txt) has '55.1s 小蓝 完成悬赏“领走旅行基金”，领到 $750' and several $600 bounty prizes.
- Code: track() in src/ui.js:651-666 only updates best on 'pay' with why 'toll' (line 656) and on 'gain'/'pot' (line 657).
  - The 'lap' event (line 658) only counts laps, though the engine sends e.amt with it (engine.js:636-645).
  - The 'bounty' event (line 659) only counts bounties, though the engine sends e.prize.cash, already multiplied (engine.js:401-408).
  - 'gift' payments received from the opponent are not counted either.
- notes/ui.md:62 defines this stat as 'biggest single gain', so laps and bounties should be included.
- In the same headless check, the displayed value was lower than the real biggest cash-in for 220 of 400 player-games. In one game a $4,500 lap was shown as $860.

### R43. [high] A 25-round duel takes 10–16 minutes, not the ~20 the lobby promises — DESIGN

**Where:** src/body.html lobby round options (#d20/#d25/#d30 labels '约 15/20/25 分钟'); ZB.DUEL.rounds/roundOptions in src/engine.js:26-27

**Evidence:** I played 4 duels against the computer through Playwright at normal speed. Each decision took 2–4 s, reward taps about 1 s. Scripts: /tmp/claude-0/s/755451665125/scratchpad/uirev/design/play.cjs. Summaries: <run>/summary.json, analysed with analyze.cjs.
- g2 (naive, 390x844): all 25 rounds in 10.0 min, 56 decisions, 155 s of thinking.
- g3 (bold, 1280x800): 25 rounds in 14.2 min, 80 decisions, 210 s of thinking.
- g4 (strong play from ZB.ai, 390x844): 25 rounds in 16.0 min, 99 decisions, 266 s of thinking.
- g1 (same strong play, 390x844): ended by monopoly in round 19 after 10.8 min.
The machine had load average 10–16 on 4 cores (other reviewers' browsers), so these times are if anything too long. Median turn: mine 12.5–19.5 s, the computer's 9.3–11.2 s. The lobby says '25 约 20 分钟'.

**Suggested fix:** Choose one, then make the labels honest:
(a) Make 30 rounds the default and offer 25/30/40 (ZB.DUEL.rounds=30, roundOptions=[25,30,40]; finalRounds already scales).
(b) Keep 25 and add decision content per turn (see the risk-preview and reaction findings) instead of slowing animations.
Either way, set the lobby subtitles from measured data: 20≈8–12, 25≈10–16, 30≈13–19 分钟. Make 双人对决's '约 20 分钟' match the default.

### R44. [high] The multiplier, the core gamble, is chosen blind while the AI computes exact odds — DESIGN

**Where:** src/ui.js launchPad()/setPad() ~1259-1317; engine helper ZB.rollOutlook (src/engine.js:997, exported but unused by the UI)

**Evidence:** On every roll the launch pad shows only GO, the pill (x1 免费 / x2 ⚡1 / x3 ⚡4) and energy. Screens: g1-smart-phone/0000-ask-roll-1.png, scen/final-390-b.png.
The stop pictures carry no names, so judging 'is the road ahead safe for x3?' means counting 2–12 picture tiles on an isometric board. The AI's aiMult uses rollOutlook (EV, worst case and all 11 outcomes weighted by dice odds).
Result in play: g1 615 s, my x3 next to an opposing landmark: '小红 付给 小蓝 过路费 $1,680（x3）'.
A player who never touches the pill (g2) lost $2,985 to $11,315. Its victory table shows 最高倍率 x1 vs x5, but nothing during play explains why.

**Suggested fix:** Add a forecast on the launch pad:
1. While it is your roll, give the 11 reachable stops (pos+2..pos+12) a faint outline, stronger for the likely 6–8. Opponent toll stops are red with the toll × chosen multiplier; lap, pot and bounty stops are gold.
2. Under the pill add one line from ZB.rollOutlook, recomputed when the pill changes, for example 'x3：最好 +$1,350（经过起点）· 最坏 −$1,680（奥兰多地标）· 安全 72%'. Put the same line in the pill's aria-label.
3. In aiPreview (~1319) show the same line for the computer's choice ('小蓝 看准前路没有你的地，开 x3') so its multiplier reads as a decision, not luck.

### R45. [high] Monopoly ends the game with no warning: no match-point alert, and the winning buy looks like any other — DESIGN

**Where:** src/ui.js ask() buy/fly/up branches ~1205-1230, signBuyout ~1366-1378 (the only monopoly hint, appended last), renderDuel ~219; showVictory ranking ~2083

**Evidence:** g1 transcript (g1-smart-phone/transcript.txt), 644.0 s: the buy prompt for Houston read '南方腹地 休斯敦 … 售价 $140 过路费 $20'. I bought it and at 646.4 s the log said '小红 垄断了南方腹地、西南荒漠、中部大陆，直接获胜！' in round 19 of 25.
Neither side was ever told I was one $140 city from winning. The computer did not block it.
grep finds no 赛点 or threat UI in ui.js. The only text is in signBuyout, at the end of a 3-line-clamped paragraph.
The victory screen then ranks the winner '1 小红 $6,980' above '2 小蓝 $9,000', so the winner's bar is shorter (g1-smart-phone/zz-over.png).

**Suggested fix:** 1. When a player owns 2 complete regions and some missing city would complete a 3rd, show a pulsing '垄断赛点' badge on their HUD chip. Outline the deciding cities in their colour on the board.
2. Play a one-time banner '小红 垄断赛点!' (tone red) for the opponent.
3. Make the first line of a buy, fly or buyout prompt '买下这里就垄断获胜!' when winsByOwning is true (port the engine check).
4. On a monopoly win, replace the worth bars with a crown row ('垄断 3 个地区') and show worth as secondary.

### R46. [high] Comeback (逆袭) fires from round 2–3, is a huge hidden rubber band, and repeats every turn — DESIGN

**Where:** src/engine.js turn() ~613 (p.cb = worth < 0.8×opponent), move() lap ~639 (cb added before ×final and ×m); src/ui.js 'energy' case ~703 (log line every turn), 'lap' case ~732 (cb not mentioned)

**Evidence:** - g1 at 77 s, round 3: banner '逆袭! 小红 多得 1 点能量，经过起点多领 $300' (g1-smart-phone/0077-comeback-1.png).
- Round 5: two laps of $1,350 (x3) in one turn ('经过起点，领到旅费 $1,350（x3）' at 148.8 s and again at 157.8 s after '回去接机'). That took me from behind to $3,860 vs $2,920.
- g3 final: '小红 经过起点，领到旅费 $4,500（x10）', of which $3,000 was the comeback bonus, and the message does not say so.
- '落后中，逆袭加成…' log line counts: 17× (g2), 12× (g3), 17× (g4).
- AI-vs-AI simulation of 400 duels (sim.cjs, flows.cjs): first comeback at median round 3, 61% of games by round 3, 12.4 comeback turns per game. The round-10 leader wins only 53%.

**Suggested fix:** 1. Comeback only from round 6 and only when the worth gap is at least $600 (engine turn()).
2. Do not multiply the cb part by the move multiplier, or cap it at +$600 per lap.
3. Lap text: '领到旅费 $1,350（x3，含逆袭 +$900）'.
4. Write the '落后中' log line only when a streak starts, as the banner already does (comeback[] flag).
5. Show the 80% line as a tick on the tug-of-war bar so both players can see when it will trigger.

### R47. [medium] Mid-game cash dwarfs prices, so buy and upgrade prompts are never hard; most money comes from the bank — DESIGN

**Where:** ZB.DUEL / upCost / BOUNTIES prizes in src/engine.js:25-68; RULES.lap

**Evidence:** - Prices are $120–$400 and upgrades $60–$200, while from round ~8 I held $3,000–7,500 (g1, g3, g4 transcripts).
- With strong play, every buy and upgrade prompt in g1 and g4 was answered yes. The computer had a landmark by round 5 (g1-smart-phone/0192-banner-1.png).
- flows.cjs over 400 AI duels: tolls plus buyouts move $7.0k per game, bank income (laps $9.0k, bounty cash $5.7k, pot $1.7k) is $17.2k. Only 29% of income comes from the opponent.
- The engine notes already flag 'cash-rich second half'.

**Suggested fix:** Make spending a real choice in duel:
- a DUEL.upFactor (≈2× upgrade cost) and DUEL.buyFactor (≈1.5×),
- or lap $100 and bounty cash ×0.7, with duel toll factor 1.25 again.
Tune in tests/tune.js against the same targets (close games ≥ 40%, busts ≤ 5%) and add a stat 'share of income from the opponent' with a target ≥ 40%. Then the buy, upgrade and buyout prompts become real 博弈 instead of an automatic yes.

### R48. [medium] The final phase barely changes how the screen looks; there is no last-roll moment, and snow can eat a final turn — DESIGN

**Where:** src/ui.js 'final' case ~1035, setRound() 258-280, launchPad(); engine snow/stuck (src/engine.js:513-514, 715)

**Evidence:** After the 2.6 s 决胜时刻 banner, the only lasting change is the red round box '决胜时刻 4 回合后结束'. Board and background look the same: scen/prefinal-390-t49525.png and scen/prefinal-1280-t72217.png.
In g3 at 714.7 s, right after the banner: '小红 被暴风雪困住，这回合走不了', which lost one of my 4 final turns.
g3 ended $11,555 vs $11,495, a $60 margin decided on the last roll. Nothing marked either player's last roll; the game just showed the victory card.

**Suggested fix:** 1. In the final phase, label GO with the rolls left ('最后 3 掷', then '最后一掷!' with a banner before the last roll of each player).
2. Make the tug knot pulse and add a line '还差 $X 反超' for the trailing player.
3. Add a persistent animated red rim on the board (frame[data-final]).
4. During final, turn snow/stuck into a cash fine ×2 instead of a lost turn.
5. Before the victory dialog, play a 1.5 s 结算 beat with both worths counting up side by side and the margin stamped.

### R49. [medium] Watching time: AI turns, especially doubles chains, leave the player idle for 17–60 s — DESIGN

**Where:** src/ui.js show(): 'mult' 694-702, 'dice' double banner 713-719, aiPreview 1319-1347; step() AI timings 1160-1170

**Evidence:** Time between my actions (excluding my thinking): median 3.8–4.9 s, p90 15.8–19.9 s, max 36–60 s across the 4 games.
Example, g1 round 2: one computer turn of 38 s (38.5→76.6 s) with banners x3, 对子!, x2, 对子!, x3, two of its reward modals, and a wheel.
I had nothing to decide on its turn.

**Suggested fix:** 1. Trim AI presentation: no 'xN 倍率!' banner on the computer's re-roll when it picks the same multiplier (pill flash only). '对子!' banner only for the local player (log line for the AI). Opponent rewards as toasts (see above).
2. Add one PvP reaction so the defender plays on the opponent's turn: when the opponent stops on your city, a 3 s '加价 x1.5（⚡2）' button appears for the owner.
The engine needs a short wait k:'react' for the owner; ZB.ai answers it, and so does the online host.

### R50. [medium] No nudge for players who never use the multiplier; energy sits full and wasted — DESIGN

**Where:** src/ui.js launchPad() ~1271; renderDuel energy pips ~219-240

**Evidence:** g2 (never pressed the pill): energy was 12/12 from about round 5 to the end (g2-naive-phone/0152-raid-2.png, 0412-ask-bet-1.png). That is +2⚡ a turn thrown away.
The computer won 3.8× ($11,315 vs $2,985). The AI treats overflow energy as free; nothing tells the person.

**Suggested fix:** 1. When energy + 2 > 12, pulse the pill and show '能量快满了：x2 只要 1⚡'.
2. On the first duel turn, a one-time coach mark on the pill: '点这里加倍：这一步收到和付出的钱都 ×2/×3'.
3. Remember dismissal in localStorage.

### R51. [low] Card reveal shows a multiplier badge on cards whose effect is not multiplied — BUG

**Where:** src/ui.js 'card' case ~805-816 (mult: s.mult > 1 ? s.mult : undefined for every card kind)

**Evidence:** g1 transcript:
- 135.3 s: '能量饮料 … 得到 3 点能量 x2', but the engine gives 3⚡, not doubled.
- 328.0 s: '航班备降 … 在阿拉斯加停一回合 x3'.
- 25.7 s: '飓风季 每处产业付 $25 x3' followed by '名下没有产业，不用付钱'.
Screenshot: g1-smart-phone/0152-card-2.png ('回到起点' with a big x3).

**Suggested fix:** Pass mult only when the card moves money (gain, pay, each+, each-, prop, bonus, tax, steal, gamble), or when goto/move ends up passing start. Pass it only when the amount is non-zero for this player.

### R52. [low] Too many repeated banners and log lines — POLISH

**Where:** src/ui.js 'turn' round banner ~678-682, 'mult' ~694-702, 'dice' ~713-719

**Evidence:** Banners per game:
- '第 N 回合': 18–20 (each ~0.65 s).
- 'xN 倍率!': 27–42, both players, including every re-roll (g3: x3 25, x2 12, x5 5).
- '对子!': 10–14.
The log is dominated by 'P 掷出 N 和 N' (48–50) and 'P 开了 xN 倍率，花掉 N 点能量' (27–42). The big moments (x5, 决胜时刻, raids) stop standing out.

**Suggested fix:** 1. Round banner only at round 1, every 5th round, and in the final phase (keep the counter pulse otherwise).
2. Full 倍率 banner only for x3+ by the local player or x5 by anyone; x2 and AI x3 get a pill flash plus a short log line.
3. Merge the dice and multiplier log lines: '小蓝 x3 掷出 5+6'.

### R53. [low] Shield wording mixes 会员卡 and 防护罩 in duel; rules place the bounties wrongly — POLISH

**Where:** src/ui.js:437 cardEffect 'shield' ('得到一张会员卡'), 1550, 1555 (stop sheets); src/engine.js:132, 139, 177 (card '酒店会员卡…下一次过路费全免', wheel segment '会员卡'); src/body.html rules '棋盘上方总有三张悬赏'

**Evidence:** - In duel the chance card still says '拿到一张酒店会员卡，下一次过路费全免' and the wheel slice says 会员卡, but the item is a 防护罩 that also blocks raids.
- The 机会 and 小游戏 stop sheets list '会员卡'.
- Rules (rules-duel.png) say the bounties sit '棋盘上方'. They sit below the board on phone and in the side column on desktop.

**Suggested fix:** In duel, map shield text to '防护罩（挡一次过路费或拆迁）' in cardEffect, the card x text, the wheel label (WHEEL_DUEL) and the stop sheets. Change the rules to '棋盘旁的三张悬赏卡'.

### R54. [low] 叫拆迁队 is offered on an empty board, and the AI calls it just for $150 — DESIGN

**Where:** src/ui.js pickButtons() ~1481-1491; engine fly AI ~1143-1151 and raidMiss

**Evidence:** g2 transcript: '小红 不飞了，叫来拆迁队！' with banner '叫拆迁队! 小红要拆对手一座城市' (g2-naive-phone/0020-raid-1.png), then '叫来拆迁队，可对手没有城市可拆，改领 $150'.
In round 1 the dramatic call turns out to be a token payment. The AI does it too.

**Suggested fix:** When raidOpts is empty, label the button '领拆迁补偿 $150' (×m), skip the '叫拆迁队!' banner, or hide the option until the opponent owns a city.
