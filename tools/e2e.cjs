// End-to-end smoke play: opens the built page, starts a game and answers every prompt like a prompt human would,
// until the game is over. Reports page errors, console errors, wall-clock time, turns, and saves screenshots.
//
//   node tools/build.mjs && node tools/e2e.cjs --mode duel --fast --shots notes/e2e
//
// Options: --mode classic|duel  --fast (turn on the speed toggle)  --w 390 --h 844  --max-min 40
//          --shots <dir> (screenshot every --every seconds, default 20)  --think <ms> (delay before each human click)
//          --url <page url> (default: file://…/public/index.html)
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const mode = arg('mode', 'classic');
const fast = !!arg('fast', false);
const W = +arg('w', 390), H = +arg('h', 844);
const maxMin = +arg('max-min', 40);
const shots = arg('shots', '');
const every = +arg('every', 20) * 1000;
const think = +arg('think', 250);
const url = arg('url', 'file://' + path.join(__dirname, '..', 'public', 'index.html'));

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto(url);
  await page.waitForTimeout(1200);
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const snap = async (name) => { if (shots) await page.screenshot({ path: path.join(shots, `${mode}-${name}.png`) }).catch(() => {}); };
  await snap('lobby');

  // pick the mode in the lobby: any control whose text or value says 双人对决 / duel
  if (mode === 'duel') {
    const ok = await page.evaluate(() => {
      const el = Array.from(document.querySelectorAll('#lobby input, #lobby button, #lobby label, [data-mode-pick], [name="mode"]'))
        .find((e) => /双人对决|对决|duel/i.test((e.textContent || '') + ' ' + (e.value || '') + ' ' + (e.dataset && JSON.stringify(e.dataset))));
      if (!el) return false;
      (el.tagName === 'LABEL' ? (el.querySelector('input') || el) : el).click();
      return true;
    });
    if (!ok) { console.log('RESULT: no duel option in the lobby'); await browser.close(); process.exit(2); }
    await page.waitForTimeout(500);
    await snap('lobby-duel');
  }
  if (fast) await page.click('#t-speed').catch(() => {});
  // start: the lobby's main call to action
  await page.click('#btns .btn.main');
  const t0 = Date.now();
  let lastShot = 0, clicks = 0, stuckSince = Date.now(), lastSig = '';
  const deadline = t0 + maxMin * 60000;
  while (Date.now() < deadline) {
    const state = await page.evaluate(() => {
      const vis = (e) => e && !e.disabled && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden';
      const frame = document.getElementById('frame');
      const over = frame && frame.dataset.mode === 'over';
      const round = (document.getElementById('rn') || {}).textContent || '';
      if (over) return { over, round, did: '' };
      // anything that looks like a collect / confirm button in an FX overlay comes first
      const overlay = Array.from(document.querySelectorAll('[class*="fx"] button, [role="dialog"] button')).filter(vis)
        .find((b) => /收取|领取|收下|继续|好的|确定/.test(b.textContent) && !b.closest('#sheet') && !b.closest('.victory'));
      if (overlay) { overlay.click(); return { over, round, did: 'overlay:' + overlay.textContent.trim().slice(0, 8) }; }
      const sheet = document.getElementById('sheet');
      if (sheet && !sheet.hidden) {
        const g = Array.from(sheet.querySelectorAll('.game button, [data-sell], [data-ans], [data-g]')).filter(vis)[0];
        if (g) { g.click(); return { over, round, did: 'sheet:' + g.textContent.trim().slice(0, 8) }; }
      }
      const board = document.getElementById('board');
      if (board && board.classList.contains('picking')) {
        const can = board.querySelector('.cell.can');
        const main = document.querySelector('#btns .btn.main');
        if (can && !board.querySelector('.cell.sel')) { can.click(); return { over, round, did: 'pick' }; }
        if (vis(main)) { main.click(); return { over, round, did: 'confirm' }; }
      }
      const main = Array.from(document.querySelectorAll('#btns .btn.main, #btns .go, .go-btn, [data-roll]')).filter(vis)[0];
      if (main && !over) { main.click(); return { over, round, did: 'main:' + main.textContent.trim().slice(0, 8) }; }
      return { over, round, did: '' };
    });
    if (state.did) { clicks++; stuckSince = Date.now(); }
    if (state.over) break;
    const sig = state.round + '|' + state.did;
    if (sig !== lastSig) { lastSig = sig; }
    if (Date.now() - stuckSince > 90000) { errors.push('stuck: nothing to click for 90 s at round ' + state.round); break; }
    if (shots && Date.now() - lastShot > every) { lastShot = Date.now(); await snap('t' + Math.round((Date.now() - t0) / 1000)); }
    await page.waitForTimeout(think);
  }
  const secs = Math.round((Date.now() - t0) / 1000);
  await page.waitForTimeout(2500);
  await snap('over');
  const res = await page.evaluate(() => ({ mode: document.getElementById('frame').dataset.mode, round: (document.getElementById('rn') || {}).textContent }));
  console.log(JSON.stringify({ mode, fast, viewport: `${W}x${H}`, finished: res.mode === 'over', round: res.round, seconds: secs, minutes: +(secs / 60).toFixed(1), clicks, errors: errors.slice(0, 30), errorCount: errors.length }, null, 1));
  await browser.close();
  process.exit(errors.length || res.mode !== 'over' ? 1 : 0);
})();
