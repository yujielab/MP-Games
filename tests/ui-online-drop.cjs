// UI online check: a guest drops at a given second; the host must keep the game moving (no gap over 45 s) for 100 s.
// Needs the worker running: node tools/build.mjs && npx wrangler dev --port 8787 --ip 127.0.0.1
// Run: for d in 8 20 27 33 47; do node tests/ui-online-drop.cjs $d; done

const { chromium } = require('playwright');
const URL = 'http://127.0.0.1:8787/?server=127.0.0.1:8787&debug';
const D = +process.argv[2] || 20;
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const mk = async (tag) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(tag + ' ' + e.message)); return [ctx, p]; };
  const [ca, A] = await mk('host'), [cb, B] = await mk('guest');
  await A.goto(URL); await A.waitForTimeout(600);
  await A.click('#btns .btn:has-text("联机")'); await A.fill('#nm', '甲'); await A.click('[data-act="create"]'); await A.waitForTimeout(1500);
  const code = await A.evaluate(() => (location.hash.match(/room-(\w{4})/) || [])[1]);
  await A.click('label:has(#m-duel)'); await A.waitForTimeout(300);
  await B.goto(URL + '#room-' + code); await B.waitForTimeout(800); await B.fill('#nm', '乙'); await B.click('[data-act="join"]'); await B.waitForTimeout(1500);
  await A.click('#btns .btn.main');
  const play = (p) => p.evaluate(() => { const r = document.querySelector('.fx-rw-btn'); if (r) r.click(); const g = document.querySelector('#btns button.go'); if (g) g.click(); const m = document.querySelector('#btns .btn.main:not(:disabled)'); if (m) m.click(); const c = document.querySelector('#board.picking .cell.can'); if (c && !document.querySelector('.cell.sel')) c.click(); const sb = document.querySelector('#sheet:not([hidden]) .game button:not(:disabled), #sheet:not([hidden]) [data-sell]'); if (sb) sb.click(); }).catch(() => {});
  const t0 = Date.now();
  let dropped = false, last = -1, lastAt = Date.now(), worst = 0;
  while (Date.now() - t0 < (D + 100) * 1000) {
    await play(A);
    if (!dropped) await play(B);
    if (!dropped && Date.now() - t0 > D * 1000) { dropped = true; await cb.close(); console.log('guest dropped at', D, 's'); lastAt = Date.now(); }
    const z = await A.evaluate(() => window.__zbui && window.__zbui()).catch(() => null);
    if (z) {
      if (z.seq !== last) { if (dropped) worst = Math.max(worst, Date.now() - lastAt); last = z.seq; lastAt = Date.now(); }
      if (dropped && Date.now() - lastAt > 45000) { console.log('STALL', JSON.stringify(z)); break; }
    }
    await A.waitForTimeout(500);
  }
  const z = await A.evaluate(() => window.__zbui && window.__zbui()).catch(() => null);
  console.log(JSON.stringify({ D, ok: Date.now() - lastAt <= 45000, worstGapMs: worst, round: z && z.round, errs }));
  await b.close();
})();
