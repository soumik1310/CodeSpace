// LIVE benchmark of your real judging pipeline. Run on YOUR machine (needs network + .env):
//   node tests/benchJudge.js            (3 rounds)   |   node tests/benchJudge.js 5
// Submits every reference solution against all of its hidden tests via the same
// submitBatch + submitToken code the app uses, and prints real latency numbers.
require('dotenv').config();
const fs = require('fs'), path = require('path');
const { getLanguageById, submitBatch, submitToken } = require('../src/utils/problemUtility');
const problems = JSON.parse(fs.readFileSync(path.join(__dirname, '../scripts/problems.json'), 'utf8'));
const rounds = Number(process.argv[2]) || 3;
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.ceil(p / 100 * s.length) - 1)]; };

(async () => {
  const lat = [], cpu = [], mem = []; let tests = 0, ok = 0, runs = 0;
  for (let r = 0; r < rounds; r++) for (const p of problems) {
    const code = p.referenceSolution.find((x) => x.language === 'JavaScript').completeCode;
    const subs = p.hiddenTestCases.map((t) => ({ source_code: code, language_id: getLanguageById('javascript'), stdin: t.input, expected_output: t.output }));
    const t0 = Date.now();
    try {
      const sent = await submitBatch(subs);
      const res = await submitToken(sent.map((s) => s.token));
      lat.push(Date.now() - t0); runs++;
      res.forEach((x) => { tests++; if (x.status_id === 3) { ok++; cpu.push(parseFloat(x.time) * 1000); mem.push(x.memory); } });
      console.log(`round ${r + 1}  ${p.title.padEnd(26)} ${subs.length} tests  ${Date.now() - t0} ms`);
    } catch (e) { console.log('FAIL', p.title, e.message); }
  }
  console.log('\n===== RESULTS (paste into resume) =====');
  console.log(`Submissions judged: ${runs}   Test executions: ${tests}   Passed: ${ok} (${(100 * ok / tests).toFixed(1)}%)`);
  console.log(`End-to-end verdict latency  p50: ${pct(lat, 50)} ms   p95: ${pct(lat, 95)} ms   (whole batch of hidden tests)`);
  console.log(`Per-test CPU time avg: ${(cpu.reduce((a, b) => a + b, 0) / cpu.length).toFixed(1)} ms   peak memory: ${Math.max(...mem)} KB`);
})();