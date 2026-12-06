// Runs every reference solution in scripts/problems.json against ALL visible + hidden
// test cases locally (node), the same stdin/stdout contract Judge0 uses.
// Usage: node tests/verifyProblems.js
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawnSync } = require('child_process');

const problems = JSON.parse(fs.readFileSync(path.join(__dirname, '../scripts/problems.json'), 'utf8'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-'));
const norm = (s) => String(s).trim().split('\n').map((l) => l.trimEnd()).join('\n');

let total = 0, passed = 0, failedList = [];
const byDiff = {};
for (const p of problems) {
  const ref = p.referenceSolution.find((r) => r.language === 'JavaScript');
  const file = path.join(tmp, p.title.replace(/\W+/g, '_') + '.js');
  fs.writeFileSync(file, ref.completeCode);
  const cases = [...p.visibleTestCases.map((c) => ({ ...c, kind: 'visible' })), ...p.hiddenTestCases.map((c) => ({ ...c, kind: 'hidden' }))];
  let ok = 0;
  for (const c of cases) {
    total++;
    const r = spawnSync('node', [file], { input: c.input, encoding: 'utf8', timeout: 5000 });
    if (r.status === 0 && norm(r.stdout) === norm(c.output)) { ok++; passed++; }
    else failedList.push(`${p.title} [${c.kind}] expected="${norm(c.output)}" got="${norm(r.stdout)}" ${r.stderr.slice(0, 80)}`);
  }
  byDiff[p.difficulty] = (byDiff[p.difficulty] || 0) + 1;
  console.log(`${ok === cases.length ? 'PASS' : 'FAIL'}  ${p.title.padEnd(26)} ${p.difficulty.padEnd(7)} ${ok}/${cases.length}`);
}
console.log(`\nProblems: ${problems.length}  ${JSON.stringify(byDiff)}`);
console.log(`Test cases: ${total}  (visible ${problems.reduce((a, p) => a + p.visibleTestCases.length, 0)}, hidden ${problems.reduce((a, p) => a + p.hiddenTestCases.length, 0)})`);
console.log(`Passed: ${passed}/${total}`);
failedList.forEach((f) => console.log('  ✗', f));
process.exit(passed === total ? 0 : 1);