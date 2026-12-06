// JWT + Redis logout blacklist, tested with an in-memory fake Redis (supports TTL).
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const jwt = require('jsonwebtoken');
process.env.JWT_KEY = 'test-secret';

const store = new Map(); // key -> expiresAtSec
const fakeRedis = {
  exists: async (k) => (store.has(k) && store.get(k) > Date.now() / 1000 ? 1 : 0),
  set: async (k) => store.set(k, Infinity),
  expireAt: async (k, ts) => store.set(k, ts),
};
const stub = (rel, exp) => { const p = require.resolve(path.join('../src', rel)); require.cache[p] = { id: p, filename: p, loaded: true, exports: exp }; };
stub('config/redis', fakeRedis);
stub('models/user', { findById: async (id) => ({ _id: id }) });
stub('models/submission', {});
const { logout } = require('../src/controllers/userAuthent');
const mw = require('../src/middleware/userMiddleware');

const res = () => { const r = {}; r.status = (c) => { r.code = c; return r; }; r.send = (b) => { r.body = b; return r; }; r.clearCookie = () => {}; return r; };
const pass = async (token) => { let next = false; const r = res(); await mw({ cookies: { token } }, r, () => (next = true)); return { next, r }; };
const mint = () => jwt.sign({ _id: 'u1' }, process.env.JWT_KEY, { expiresIn: 3600 });

test('valid token is accepted', async () => assert.ok((await pass(mint())).next));
test('after logout the SAME still-valid token is rejected (401)', async () => {
  const t = mint();
  assert.ok((await pass(t)).next);
  await logout({ cookies: { token: t } }, res());
  const { next, r } = await pass(t);
  assert.strictEqual(next, false); assert.strictEqual(r.code, 401);
});
test('blacklist key TTL equals the token\'s remaining lifetime (no unbounded growth)', async () => {
  const t = mint(); await logout({ cookies: { token: t } }, res());
  assert.strictEqual(store.get(`token:${t}`), jwt.decode(t).exp);
});
test('tampered / missing tokens are rejected', async () => {
  assert.strictEqual((await pass(mint() + 'x')).r.code, 401);
  assert.strictEqual((await pass(undefined)).r.code, 401);
});
test('other users\' tokens are unaffected by one logout', async () => {
  const a = jwt.sign({ _id: 'a' }, process.env.JWT_KEY, { expiresIn: 3600 });
  const b = jwt.sign({ _id: 'b' }, process.env.JWT_KEY, { expiresIn: 3600 });
  await logout({ cookies: { token: a } }, res());
  assert.ok((await pass(b)).next);
});