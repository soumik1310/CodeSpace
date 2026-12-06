// Quick check that your Judge0 setup can run code, WITHOUT starting the server.
// Run from the backend folder:   node scripts/testCompiler.js
require('dotenv').config();
const { LANGUAGES, runOnJudge0 } = require('../src/utils/compilerUtility');

(async () => {
    console.log('Judge0 URL:', process.env.JUDGE0_URL || '(RapidAPI default)');
    let failed = 0;

    for (const lang of LANGUAGES) {
        try {
            const result = await runOnJudge0({ languageId: lang.id, code: lang.template, stdin: '' });
            const out = result.stdout.trim();
            const good = result.ok && out === 'Hello, CodeSpace!';
            if (!good) failed++;
            console.log(
                (good ? 'OK    ' : 'FAIL  ') + lang.label.padEnd(12),
                good ? `${result.time}s` : `${result.status} ${result.compileOutput || result.stderr || out}`.slice(0, 120)
            );
        } catch (error) {
            failed++;
            console.log('FAIL  ' + lang.label.padEnd(12), error.message);
        }
    }

    console.log(failed ? `\n${failed} language(s) failed` : '\nAll languages work');
    process.exit(failed ? 1 : 0);
})();