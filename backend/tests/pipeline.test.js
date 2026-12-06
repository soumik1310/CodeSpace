// node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const path = require('path');

// ---------- mock Judge0 (batch endpoints) ----------
let calls = { post: 0, get: 0 };
let verdictFor = () => 3;
const store = new Map();
const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    res.setHeader('Content-Type', 'application/json');
    if (req.method === 'POST' && req.url.startsWith('/submissions/batch')) {
      calls.post++;
      const subs = JSON.parse(body).submissions;
      const tokens = subs.map((s, i) => { const t = `t${store.size}`; store.set(t, { s, i }); return { token: t }; });
      return res.end(JSON.stringify(tokens));
    }
    if (req.method === 'GET' && req.url.startsWith('/submissions/batch')) {
      calls.get++;
      const tokens = new URL(req.url, 'http://x').searchParams.get('tokens').split(',');
      // first poll: "processing"; second poll: finished
      const done = calls.get > 1;
      return res.end(JSON.stringify({ submissions: tokens.map((t, i) => ({ token: t, status_id: done ? verdictFor(i) : 2, time: '0.010', memory: 1000 + i, stderr: null })) }));
    }
    res.statusCode = 404; res.end('{}');
  });
});

// ---------- stub mongoose models + redis via require cache ----------
const stub = (rel, exp) => { const p = require.resolve(path.join('../src', rel)); require.cache[p] = { id: p, filename: p, loaded: true, exports: exp }; };
const hidden = Array.from({ length: 8 }, (_, i) => ({ input: String(i), output: String(i) }));
const saved = [];
stub('models/problem', { findById: async () => ({ hiddenTestCases: hidden, visibleTestCases: hidden.slice(0, 2) }) });
stub('models/submission', { create: async (d) => { const o = { ...d, save: async () => saved.push({ ...o }) }; return o; } });
stub('models/user', {});

let controllers;
test.before(async () => {
  await new Promise((r) => server.listen(0, r));
  process.env.JUDGE0_URL = `http://127.0.0.1:${server.address().port}`;
  controllers = require('../src/controllers/userSubmission');
});
test.after(() => server.close());

const run = async (fn, user) => {
  const out = {};
  await fn({ result: user, params: { id: 'p1' }, body: { code: 'x', language: 'cpp' } },
    { status(c) { out.code = c; return this; }, json(b) { out.body = b; }, send(b) { out.body = b; } });
  return out;
};
const mkUser = () => ({ _id: 'u1', problemSolved: [], save: async function () { this.saved = true; } });

test('submit sends all hidden tests in ONE batch call (not N calls)', async () => {
  calls = { post: 0, get: 0 }; store.clear(); verdictFor = () => 3;
  const out = await run(controllers.submitCode, mkUser());
  assert.strictEqual(calls.post, 1);
  assert.strictEqual(out.body.totalTestCases, 8);
  assert.strictEqual(out.body.passedTestCases, 8);
  assert.strictEqual(out.body.accepted, true);
  assert.ok(out.body.memory >= 1000 && out.body.runtime > 0);
});

test('one failing hidden test => not accepted, partial count reported', async () => {
  calls = { post: 0, get: 0 }; store.clear(); verdictFor = (i) => (i === 5 ? 4 : 3);
  const out = await run(controllers.submitCode, mkUser());
  assert.strictEqual(out.body.accepted, false);
  assert.strictEqual(out.body.passedTestCases, 7);
});

test('runtime error (status 11) is classified as error/wrong, not accepted', async () => {
  calls = { post: 0, get: 0 }; store.clear(); verdictFor = () => 11;
  const out = await run(controllers.submitCode, mkUser());
  assert.strictEqual(out.body.accepted, false);
  assert.strictEqual(out.body.passedTestCases, 0);
});

test('BUG CHECK: failed submission must NOT mark the problem as solved', async () => {
  calls = { post: 0, get: 0 }; store.clear(); verdictFor = () => 4;
  const user = mkUser();
  await run(controllers.submitCode, user);
  assert.deepStrictEqual(user.problemSolved, []);
});

test('accepted submission marks problem solved exactly once', async () => {
  calls = { post: 0, get: 0 }; store.clear(); verdictFor = () => 3;
  const user = mkUser();
  await run(controllers.submitCode, user);
  await run(controllers.submitCode, user);
  assert.deepStrictEqual(user.problemSolved, ['p1']);
});