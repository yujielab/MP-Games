// Run the duel simulation for several parameter variants in parallel and print one line per variant.
// Usage: node tests/tune.js 1000 '{"name":"base"}' '{"name":"cheap buyout","DUEL":{"buyout":1.5}}' ...
'use strict';
const { execFile } = require('child_process');
const path = require('path');
const [games, ...variants] = process.argv.slice(2);
const keys = ['turnsAvg', 'rollsAvg', 'seat0WinPct', 'trailingAtRound10WinsPct', 'bountiesPerGame', 'raidsPerGame', 'buyoutsPerGame',
  'tollBlocksPerGame', 'leadChangesPerGame', 'gamesWithFinalLeadChangePct', 'closeGamesPct', 'bigMoments500PerGame', 'bankIncomePerGame', 'tollsPerGame', 'cashBothRound8', 'bustPct'];
const short = ['turns', 'rolls', 'seat0', 'trail10', 'bounty', 'raids', 'buyout', 'tblock', 'leadch', 'finLC%', 'close%', 'big', 'bank', 'tolls', 'cash8', 'bust%'];
Promise.all(variants.map((v) => new Promise((res) => {
  const t = JSON.parse(v);
  execFile('node', [path.join(__dirname, 'duel.sim.js'), games, '--json'], { env: Object.assign({}, process.env, { TUNE: v }), maxBuffer: 1 << 24 },
    (err, out, errOut) => res({ name: t.name || v, r: err ? { error: errOut.split('\n')[0] } : JSON.parse(out) }));
}))).then((rows) => {
  console.log('variant'.padEnd(22) + short.map((k) => k.padStart(8)).join('') + '  mult');
  for (const { name, r } of rows) {
    if (r.error) { console.log(name.padEnd(22), r.error); continue; }
    console.log(name.padEnd(22).slice(0, 22) + keys.map((k) => String(r[k]).padStart(8)).join('') + '  ' + Object.values(r.multUsePct).join('/'));
  }
});
