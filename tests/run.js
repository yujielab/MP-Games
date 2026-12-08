// Runs every engine test: node tests/run.js  (about a minute)
'use strict';
const { execFileSync } = require('child_process');
const path = require('path');
const steps = [['classic.test.js'], ['duel.rules.test.js'], ['fuzz.test.js'], ['duel.sim.js', '2000'], ['duel.ai.js', '1000']];
for (const [f, ...args] of steps) {
  console.log(`\n== ${f} ${args.join(' ')}`);
  execFileSync('node', [path.join(__dirname, f), ...args], { stdio: 'inherit' });
}
console.log('\nall engine tests passed');
