// LIVE end-to-end test of the compiler feature: 3 languages x 4 scenarios = 12 checks.
// Uses the app's real runOnJudge0() against your Judge0. Run from backend/:
//   node tests/compilerScenarios.js
require('dotenv').config();
const { findLanguage, runOnJudge0 } = require('../src/utils/compilerUtility');

const CODE = {
  cpp: {
    stdin: '#include <iostream>\nint main(){long long a,b;std::cin>>a>>b;std::cout<<a+b<<std::endl;return 0;}',
    compileError: '#include <iostream>\nint main(){ int x = ; std::cout<<x }',
    crash: '#include <stdexcept>\nint main(){ throw std::runtime_error("boom"); }',
    loop: 'int main(){ volatile long long x=0; while(true){ x++; } }',
  },
  java: {
    stdin: 'import java.util.*;\npublic class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);long x=s.nextLong(),y=s.nextLong();System.out.println(x+y);}}',
    compileError: 'public class Main{public static void main(String[] a){ int x = "text"; }}',
    crash: 'public class Main{public static void main(String[] a){ throw new RuntimeException("boom"); }}',
    loop: 'public class Main{public static void main(String[] a){ long x=0; while(true){ x++; } }}',
  },
  javascript: {
    stdin: 'const [a,b]=require("fs").readFileSync(0,"utf8").trim().split(/\\s+/).map(Number);console.log(a+b);',
    compileError: 'const x = ;\nconsole.log(x',            // JS has no compile step: SyntaxError at startup
    crash: 'throw new Error("boom");',
    loop: 'let x=0; while(true){ x++; }',
  },
};

// Judge0 status ids: 3 Accepted, 5 Time Limit Exceeded, 6 Compilation Error, 7-12 Runtime errors
const SCENARIOS = [
  { name: 'stdin -> correct output', key: 'stdin', stdin: '3 4',
    check: (r) => r.statusId === 3 && r.stdout.trim() === '7' },
  { name: 'syntax/compile error reported', key: 'compileError', stdin: '',
    check: (r, lang) => lang === 'javascript'
      ? r.statusId >= 7 && /SyntaxError/.test(r.stderr)
      : r.statusId === 6 && r.compileOutput.length > 0 },
  { name: 'runtime crash caught', key: 'crash', stdin: '',
    check: (r) => r.statusId >= 7 && r.statusId <= 12 },
  { name: 'infinite loop -> time limit', key: 'loop', stdin: '',
    check: (r) => r.statusId === 5 },
];

(async () => {
  let pass = 0, total = 0;
  for (const lang of ['cpp', 'java', 'javascript']) {
    const L = findLanguage(lang);
    for (const s of SCENARIOS) {
      total++;
      const t0 = Date.now();
      try {
        const r = await runOnJudge0({ languageId: L.id, code: CODE[lang][s.key], stdin: s.stdin });
        const ok = s.check(r, lang);
        if (ok) pass++;
        console.log(`${ok ? 'OK  ' : 'FAIL'}  ${L.label.padEnd(11)} ${s.name.padEnd(32)} status="${r.status}" ${Date.now() - t0}ms`);
        if (!ok) console.log('      stdout:', r.stdout.slice(0, 80), '| stderr:', r.stderr.slice(0, 80), '| compile:', r.compileOutput.slice(0, 80));
      } catch (e) {
        console.log(`FAIL  ${L.label.padEnd(11)} ${s.name.padEnd(32)} threw: ${e.message}`);
      }
    }
  }
  console.log(`\n===== RESULT: ${pass}/${total} scenarios behaved as expected =====`);
  process.exit(pass === total ? 0 : 1);
})();