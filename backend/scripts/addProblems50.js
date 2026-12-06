/**
 * Builds 50 new problems in the exact format scripts/problems.json already uses,
 * then writes them to scripts/problems50.json.
 *
 * What it does: every problem below has ONE solve() function. That same function
 * (a) produces the expected output for every test case, and (b) is pasted into
 * referenceSolution as a runnable JavaScript program. So the stored answers and
 * the stored reference code can never disagree.
 * Next step it feeds: scripts/seed.js, which reads the JSON this file writes.
 * Data source: nothing external. Test inputs come from a seeded random generator,
 * so running this again produces identical files.
 *
 * Usage (from the backend folder):
 *   node scripts/addProblems50.js              -> writes scripts/problems50.json
 *   node scripts/addProblems50.js --verify     -> also runs every reference program
 *                                                 through node and checks all outputs
 *   node scripts/seed.js --file scripts/problems50.json
 *   node scripts/seed.js --file scripts/problems50.json --dry-run
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

// ---------- helpers (generators only; solve() functions never use these) ----------
const nums = (s) => s.trim().split(/\s+/).filter(Boolean).map(Number); // shared by solve()
const PRELUDE = `const nums = (s) => s.trim().split(/\\s+/).filter(Boolean).map(Number);`;

const rng = (seed) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const arr = (r, n, a, b) => Array.from({ length: n }, () => ri(r, a, b));
const sorted = (a) => a.sort((x, y) => x - y);
const shuffle = (r, a) => { for (let i = a.length - 1; i > 0; i--) { const j = ri(r, 0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const str = (r, n, al) => Array.from({ length: n }, () => String.fromCharCode(97 + ri(r, 0, al - 1))).join('');
const J = (a) => a.join(' ');
const distinct = (r, n, lo, hi) => { const s = new Set(); while (s.size < n) s.add(ri(r, lo, hi)); return [...s]; };
const edgeList = (r, n, m, { unique = false, weight = null } = {}) => {
  const seen = new Set(); const out = [];
  const cap = unique ? (n * (n - 1)) / 2 : Infinity;
  m = Math.min(m, cap);
  while (out.length < m) {
    const u = ri(r, 1, n), v = ri(r, 1, n);
    if (u === v) continue;
    const key = u < v ? `${u},${v}` : `${v},${u}`;
    if (unique && seen.has(key)) continue;
    seen.add(key);
    out.push(weight ? [u, v, ri(r, weight[0], weight[1])] : [u, v]);
  }
  return out;
};
const treeEdges = (r, n, weight) => Array.from({ length: n - 1 }, (_, i) => {
  const v = i + 2, u = ri(r, 1, v - 1);
  return weight ? [u, v, ri(r, weight[0], weight[1])] : [u, v];
});
const graphIn = (n, edges) => [`${n} ${edges.length}`, ...edges.map(J)].join('\n');
const D = (task, inp, out, cons) => `${task}\n\nInput format:\n${inp}\n\nOutput format:\n${out}\n\nConstraints:\n${cons}`;

// ---------- the 50 problems ----------
const P = [];
const add = (title, difficulty, tags, desc, samples, why, gen, solve) =>
  P.push({ title, difficulty, tags, desc, samples, why, gen, solve });

// ===== ARRAY (16) =====
add('Find The Missing Number', 'easy', 'array',
  D('The numbers 1 to n were written down in some order, but one number was lost. Find the lost number.',
    'Line 1: integer n.\nLine 2: the n-1 remaining distinct numbers.', 'One integer, the missing number.', '2 <= n <= 100000.'),
  ['5\n1 2 4 5', '2\n2'], 'The full sum 1..n minus the sum of what is present is the missing value.',
  (r, z) => { const n = Math.max(2, z); const p = shuffle(r, Array.from({ length: n }, (_, i) => i + 1)); p.pop(); return `${n}\n${J(p)}`; },
  (L) => { const n = nums(L[0])[0]; const a = nums(L[1] || ''); return (n * (n + 1)) / 2 - a.reduce((x, y) => x + y, 0); });

add('Second Largest Distinct', 'easy', 'array',
  D('Find the second largest distinct value in a list. If there is no such value, print -1.',
    'Line 1: integer n.\nLine 2: n integers.', 'One integer.', '1 <= n <= 100000, |value| <= 1000000.'),
  ['5\n4 9 9 2 7', '3\n5 5 5'], 'Duplicates of the maximum do not count, so after removing them 7 is the largest value left.',
  (r, z) => { const n = Math.max(1, z); return `${n}\n${J(arr(r, n, -5, 5))}`; },
  (L) => { const a = [...new Set(nums(L[1]))].sort((x, y) => y - x); return a.length > 1 ? a[1] : -1; });

add('Rotate Array Right', 'easy', 'array',
  D('Rotate a list to the right by k positions. Each rotation moves the last element to the front.',
    'Line 1: two integers n and k.\nLine 2: n integers.', 'The rotated list, separated by single spaces.', '1 <= n <= 100000, 0 <= k <= 1000000000.'),
  ['5 2\n1 2 3 4 5', '3 7\n1 2 3'], 'Only k mod n rotations matter, so the last k mod n items move to the front.',
  (r, z) => { const n = Math.max(1, z); return `${n} ${ri(r, 0, r() < 0.3 ? 1000000000 : 3 * n)}\n${J(arr(r, n, -50, 50))}`; },
  (L) => { const [n, k0] = nums(L[0]); const a = nums(L[1]); const k = k0 % n; return a.slice(n - k).concat(a.slice(0, n - k)).join(' '); });

add('Move Zeros To End', 'easy', 'array',
  D('Move every zero to the end of the list while keeping the order of the non-zero values unchanged.',
    'Line 1: integer n.\nLine 2: n integers.', 'The rearranged list, separated by single spaces.', '1 <= n <= 100000.'),
  ['6\n0 1 0 3 12 0', '3\n1 2 3'], 'Non-zero values keep their relative order and the zeros are appended after them.',
  (r, z) => { const n = Math.max(1, z); return `${n}\n${J(arr(r, n, 0, 3))}`; },
  (L) => { const a = nums(L[1]); return a.filter((x) => x !== 0).concat(a.filter((x) => x === 0)).join(' '); });

add('Product Of The Others', 'medium', 'array',
  D('For each position i, compute the product of all other elements in the list, modulo 1000000007. Division is not allowed.',
    'Line 1: integer n.\nLine 2: n positive integers.', 'n integers separated by single spaces.', '2 <= n <= 100000, 1 <= value <= 1000000000.'),
  ['4\n1 2 3 4', '3\n5 5 5'], 'Multiply a running prefix product by a running suffix product, taking the modulus each step.',
  (r, z, k) => { const n = Math.max(2, z); return `${n}\n${J(arr(r, n, 1, k >= 4 ? 1000000000 : 9))}`; },
  (L) => { const M = 1000000007n; const a = nums(L[1]).map(BigInt); const n = a.length; const pre = Array(n).fill(1n); for (let i = 1; i < n; i++) pre[i] = (pre[i - 1] * a[i - 1]) % M; let suf = 1n; const out = Array(n); for (let i = n - 1; i >= 0; i--) { out[i] = (pre[i] * suf) % M; suf = (suf * a[i]) % M; } return out.join(' '); });

add('Subarray Sum Equals K', 'medium', 'array',
  D('Count the contiguous, non-empty blocks of the list whose sum is exactly k.',
    'Line 1: two integers n and k.\nLine 2: n integers.', 'One integer, the number of blocks.', '1 <= n <= 100000, |value| <= 1000, |k| <= 1000000000.'),
  ['5 3\n1 1 1 2 1', '3 0\n1 -1 0'], 'Count pairs of equal-distance prefix sums: a block sums to k when prefix[j] - prefix[i] = k.',
  (r, z) => { const n = Math.max(1, z); return `${n} ${ri(r, -5, 5)}\n${J(arr(r, n, -3, 3))}`; },
  (L) => { const [n, k] = nums(L[0]); const a = nums(L[1]); const m = new Map([[0, 1]]); let s = 0, c = 0; for (const x of a) { s += x; c += m.get(s - k) || 0; m.set(s, (m.get(s) || 0) + 1); } return c; });

add('Longest Unique Window', 'medium', 'array',
  D('Given a string of lowercase letters, find the length of the longest contiguous part in which no letter appears twice.',
    'One line: the string.', 'One integer.', '1 <= length <= 100000.'),
  ['abcabcbb', 'bbbbb'], 'Slide a window and move its left edge past the previous copy of any repeated letter.',
  (r, z) => `${str(r, Math.max(1, z), ri(r, 1, 26))}`,
  (L) => { const s = L[0].trim(); const last = {}; let best = 0, st = 0; for (let i = 0; i < s.length; i++) { const ch = s[i]; if (last[ch] !== undefined && last[ch] >= st) st = last[ch] + 1; last[ch] = i; best = Math.max(best, i - st + 1); } return best; });

add('Trapping Rain Water', 'hard', 'array',
  D('A row of bars has the given heights, each of width 1. After rain, water collects between the bars. Compute the total units of water trapped.',
    'Line 1: integer n.\nLine 2: n non-negative integers, the heights.', 'One integer.', '1 <= n <= 100000, 0 <= height <= 100000.'),
  ['12\n0 1 0 2 1 0 1 3 2 1 2 1', '6\n4 2 0 3 2 5'], 'Each bar holds water up to the lower of the tallest bar on its left and on its right.',
  (r, z) => { const n = Math.max(1, z); return `${n}\n${J(arr(r, n, 0, 9))}`; },
  (L) => { const h = nums(L[1]); let l = 0, r = h.length - 1, lm = 0, rm = 0, w = 0; while (l < r) { if (h[l] < h[r]) { lm = Math.max(lm, h[l]); w += lm - h[l]; l++; } else { rm = Math.max(rm, h[r]); w += rm - h[r]; r--; } } return w; });

add('Merge Overlapping Intervals', 'medium', 'array',
  D('Merge all intervals that overlap or touch (an interval ending at 4 and one starting at 4 are merged). Print the merged intervals in increasing order.',
    'Line 1: integer n.\nNext n lines: two integers l and r with l <= r.', 'One merged interval per line as "l r".', '1 <= n <= 100000, |l|, |r| <= 1000000000.'),
  ['4\n1 3\n2 6\n8 10\n15 18', '2\n1 4\n4 5'], 'Sort by start, then extend the last merged interval whenever the next one begins inside it.',
  (r, z) => { const n = Math.max(1, z); return `${n}\n${Array.from({ length: n }, () => { const l = ri(r, 0, 40); return `${l} ${l + ri(r, 0, 8)}`; }).join('\n')}`; },
  (L) => { const n = nums(L[0])[0]; const iv = []; for (let i = 1; i <= n; i++) iv.push(nums(L[i])); iv.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const out = []; for (const [l, r] of iv) { if (out.length && l <= out[out.length - 1][1]) out[out.length - 1][1] = Math.max(out[out.length - 1][1], r); else out.push([l, r]); } return out.map((x) => x.join(' ')).join('\n'); });

add('Smallest Missing Positive', 'hard', 'array',
  D('Find the smallest positive integer (1, 2, 3, ...) that does not appear in the list.',
    'Line 1: integer n.\nLine 2: n integers.', 'One integer.', '1 <= n <= 100000, |value| <= 1000000000.'),
  ['4\n3 4 -1 1', '3\n1 2 0'], 'The answer is at most n + 1, so scan upward from 1 until a value is absent.',
  (r, z) => { const n = Math.max(1, z); return `${n}\n${J(arr(r, n, -3, n + 2))}`; },
  (L) => { const s = new Set(nums(L[1])); let i = 1; while (s.has(i)) i++; return i; });

add('Majority Element', 'easy', 'array',
  D('A list is guaranteed to contain a value that appears more than n/2 times. Find it.',
    'Line 1: integer n.\nLine 2: n integers.', 'One integer, the majority value.', '1 <= n <= 100000, a majority element always exists.'),
  ['5\n3 3 4 2 3', '1\n7'], 'Pair off different values; the majority value outlasts every other value combined.',
  (r, z) => { const n = Math.max(1, z); const m = ri(r, 1, 9); const a = Array(Math.floor(n / 2) + 1).fill(m); while (a.length < n) a.push(ri(r, 1, 9)); return `${n}\n${J(shuffle(r, a))}`; },
  (L) => { const a = nums(L[1]); let c = null, k = 0; for (const x of a) { if (k === 0) { c = x; k = 1; } else if (x === c) k++; else k--; } return c; });

add('Best Window Of K', 'easy', 'array',
  D('Find the largest sum of k consecutive elements in the list.',
    'Line 1: two integers n and k.\nLine 2: n integers.', 'One integer.', '1 <= k <= n <= 100000, |value| <= 10000.'),
  ['6 3\n1 -2 3 4 -1 2', '2 2\n-5 -6'], 'Slide a window of size k, adding the new element and dropping the old one each step.',
  (r, z) => { const n = Math.max(1, z); return `${n} ${ri(r, 1, n)}\n${J(arr(r, n, -9, 9))}`; },
  (L) => { const [n, k] = nums(L[0]); const a = nums(L[1]); let s = 0; for (let i = 0; i < k; i++) s += a[i]; let b = s; for (let i = k; i < n; i++) { s += a[i] - a[i - k]; b = Math.max(b, s); } return b; });

add('Triplets That Cancel Out', 'medium', 'array',
  D('Count the distinct triplets of values (a, b, c) taken from different positions of the list with a + b + c = 0. Two triplets are the same if they hold the same three values, regardless of order or position.',
    'Line 1: integer n.\nLine 2: n integers.', 'One integer.', '1 <= n <= 3000, |value| <= 100000.'),
  ['6\n-1 0 1 2 -1 -4', '3\n0 0 0'], 'Sort, fix the first value, then close in from both ends while skipping repeated values.',
  (r, z) => { const n = Math.max(1, z); return `${n}\n${J(arr(r, n, -5, 5))}`; },
  (L) => { const a = nums(L[1]).sort((x, y) => x - y); const n = a.length; let c = 0; for (let i = 0; i < n - 2; i++) { if (i > 0 && a[i] === a[i - 1]) continue; let l = i + 1, r = n - 1; while (l < r) { const s = a[i] + a[l] + a[r]; if (s < 0) l++; else if (s > 0) r--; else { c++; l++; r--; while (l < r && a[l] === a[l - 1]) l++; while (l < r && a[r] === a[r + 1]) r--; } } } return c; });

add('Container With Most Water', 'medium', 'array',
  D('Vertical lines stand at positions 0, 1, 2, ... with the given heights. Pick two lines; with the x-axis they form a container whose area is (distance between them) * (shorter height). Find the largest area.',
    'Line 1: integer n.\nLine 2: n non-negative integers.', 'One integer.', '2 <= n <= 100000, 0 <= height <= 10000.'),
  ['9\n1 8 6 2 5 4 8 3 7', '2\n1 1'], 'Start with the widest pair and always move the shorter line inward.',
  (r, z) => { const n = Math.max(2, z); return `${n}\n${J(arr(r, n, 0, 20))}`; },
  (L) => { const h = nums(L[1]); let l = 0, r = h.length - 1, b = 0; while (l < r) { b = Math.max(b, Math.min(h[l], h[r]) * (r - l)); if (h[l] < h[r]) l++; else r--; } return b; });

add('Warmer Days Ahead', 'medium', 'array',
  D('For each day, print how many days you must wait until a strictly warmer temperature. Print 0 if no later day is warmer.',
    'Line 1: integer n.\nLine 2: n daily temperatures.', 'n integers separated by single spaces.', '1 <= n <= 100000, 30 <= temperature <= 100.'),
  ['8\n73 74 75 71 69 72 76 73', '3\n30 40 50'], 'Keep a stack of days still waiting for a warmer one; a new warmer day resolves them.',
  (r, z) => { const n = Math.max(1, z); return `${n}\n${J(arr(r, n, 30, 100))}`; },
  (L) => { const t = nums(L[1]); const out = Array(t.length).fill(0); const st = []; for (let i = 0; i < t.length; i++) { while (st.length && t[st[st.length - 1]] < t[i]) { const j = st.pop(); out[j] = i - j; } st.push(i); } return out.join(' '); });

add('Longest Consecutive Run', 'medium', 'array',
  D('Given an unsorted list of integers, find the length of the longest group of values that form consecutive integers (such as 4, 5, 6, 7), ignoring order and duplicates.',
    'Line 1: integer n.\nLine 2: n integers.', 'One integer.', '1 <= n <= 100000, |value| <= 1000000000.'),
  ['6\n100 4 200 1 3 2', '5\n0 3 7 2 5'], 'Only start counting at values whose predecessor is absent, then walk upward in a set.',
  (r, z) => { const n = Math.max(1, z); return `${n}\n${J(arr(r, n, -n, n))}`; },
  (L) => { const s = new Set(nums(L[1])); let b = 0; for (const x of s) { if (!s.has(x - 1)) { let y = x; while (s.has(y + 1)) y++; b = Math.max(b, y - x + 1); } } return b; });

// ===== DP (12) =====
add('Rob The Houses', 'medium', 'dp',
  D('Houses stand in a row, each holding some money. You may not rob two neighbouring houses. Find the most money you can take.',
    'Line 1: integer n.\nLine 2: n non-negative integers.', 'One integer.', '1 <= n <= 100000, 0 <= value <= 10000.'),
  ['4\n1 2 3 1', '5\n2 7 9 3 1'], 'At each house the best is either skipping it or taking it plus the best from two houses back.',
  (r, z) => { const n = Math.max(1, z); return `${n}\n${J(arr(r, n, 0, 20))}`; },
  (L) => { const a = nums(L[1]); let p = 0, q = 0; for (const x of a) { const t = Math.max(q, p + x); p = q; q = t; } return q; });

add('Grid Paths Count', 'easy', 'dp',
  D('A robot starts at the top-left of an r x c grid and may only move right or down. Count the paths to the bottom-right corner.',
    'One line: two integers r and c.', 'One integer.', '1 <= r, c <= 16.'),
  ['3 7', '2 2'], 'Each cell is reachable from the cell above plus the cell to its left.',
  (r, z) => `${ri(r, 1, Math.min(16, z + 1))} ${ri(r, 1, Math.min(16, z + 1))}`,
  (L) => { const [r, c] = nums(L[0]); const d = Array.from({ length: r }, () => Array(c).fill(1)); for (let i = 1; i < r; i++) for (let j = 1; j < c; j++) d[i][j] = d[i - 1][j] + d[i][j - 1]; return d[r - 1][c - 1]; });

add('Cheapest Grid Route', 'medium', 'dp',
  D('Each cell of an r x c grid has a cost. Starting at the top-left, move only right or down to reach the bottom-right. Find the smallest possible sum of costs along the route (both end cells included).',
    'Line 1: two integers r and c.\nNext r lines: c integers each.', 'One integer.', '1 <= r, c <= 300, 0 <= cost <= 100.'),
  ['3 3\n1 3 1\n1 5 1\n4 2 1', '1 3\n1 2 3'], 'The best cost into a cell is its own cost plus the smaller of the best costs from above and from the left.',
  (r, z) => { const R = ri(r, 1, Math.min(8, z)), C = ri(r, 1, Math.min(8, z)); return `${R} ${C}\n${Array.from({ length: R }, () => J(arr(r, C, 0, 9))).join('\n')}`; },
  (L) => { const [r, c] = nums(L[0]); const g = []; for (let i = 1; i <= r; i++) g.push(nums(L[i])); for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) { if (i === 0 && j === 0) continue; const up = i > 0 ? g[i - 1][j] : Infinity; const lf = j > 0 ? g[i][j - 1] : Infinity; g[i][j] += Math.min(up, lf); } return g[r - 1][c - 1]; });

add('Subset Sum Possible', 'medium', 'dp',
  D('Given positive integers, decide whether some subset of them adds up to exactly the target. Print YES or NO.',
    'Line 1: two integers n and target.\nLine 2: n positive integers.', 'YES or NO.', '1 <= n <= 100, 1 <= target <= 10000, 1 <= value <= 10000.'),
  ['5 9\n3 34 4 12 5', '3 30\n3 34 4'], 'Track which sums are reachable, processing each number once.',
  (r, z) => { const n = Math.max(1, Math.min(z, 15)); return `${n} ${ri(r, 1, 30)}\n${J(arr(r, n, 1, 15))}`; },
  (L) => { const [n, t] = nums(L[0]); const a = nums(L[1]); const d = Array(t + 1).fill(false); d[0] = true; for (const x of a) for (let s = t; s >= x; s--) if (d[s - x]) d[s] = true; return d[t] ? 'YES' : 'NO'; });

add('Longest Common Subsequence', 'medium', 'dp',
  D('Given two lowercase strings, find the length of their longest common subsequence (characters in the same order, not necessarily adjacent).',
    'Line 1: first string.\nLine 2: second string.', 'One integer.', '1 <= length of each string <= 1000.'),
  ['abcde\nace', 'abc\ndef'], 'Compare prefixes: matching last letters extend the diagonal answer, otherwise take the better of dropping one letter.',
  (r, z) => `${str(r, ri(r, 1, Math.max(1, z)), 3)}\n${str(r, ri(r, 1, Math.max(1, z)), 3)}`,
  (L) => { const a = L[0].trim(), b = L[1].trim(); const d = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0)); for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = a[i - 1] === b[j - 1] ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1]); return d[a.length][b.length]; });

add('Knapsack Of Treasures', 'medium', 'dp',
  D('You can carry at most W units of weight. Each of n items has a weight and a value and can be taken at most once. Find the largest total value you can carry.',
    'Line 1: two integers n and W.\nNext n lines: weight and value of an item.', 'One integer.', '1 <= n <= 100, 1 <= W <= 10000, 1 <= weight, value <= 1000.'),
  ['3 50\n10 60\n20 100\n30 120', '2 5\n6 10\n7 20'], 'For each item, update capacities from high to low so the item is used once.',
  (r, z) => { const n = Math.max(1, Math.min(z, 10)); return `${n} ${ri(r, 1, 30)}\n${Array.from({ length: n }, () => `${ri(r, 1, 15)} ${ri(r, 1, 50)}`).join('\n')}`; },
  (L) => { const [n, W] = nums(L[0]); const d = Array(W + 1).fill(0); for (let i = 1; i <= n; i++) { const [w, v] = nums(L[i]); for (let c = W; c >= w; c--) d[c] = Math.max(d[c], d[c - w] + v); } return d[W]; });

add('Count Palindromic Substrings', 'medium', 'dp',
  D('Count the substrings of a string that read the same forwards and backwards. Substrings at different positions count separately, even if their letters match.',
    'One line: a lowercase string.', 'One integer.', '1 <= length <= 2000.'),
  ['abc', 'aaa'], 'Expand outward from every centre while both ends match.',
  (r, z) => str(r, Math.max(1, z), ri(r, 1, 3)),
  (L) => { const s = L[0].trim(); let c = 0; for (let m = 0; m < s.length; m++) for (const [l0, r0] of [[m, m], [m, m + 1]]) { let l = l0, r = r0; while (l >= 0 && r < s.length && s[l] === s[r]) { c++; l--; r++; } } return c; });

add('Decode The Digits', 'medium', 'dp',
  D('The letters A to Z are encoded as 1 to 26. Given a string of digits, count the ways to decode it into letters. A leading zero, or a zero that cannot pair with the digit before it (as 10 or 20), makes a way invalid.',
    'One line: a string of digits.', 'One integer, the number of ways (0 if none).', '1 <= length <= 30.'),
  ['226', '06'], 'The ways to decode a prefix come from decoding one digit (if not 0) plus decoding two digits (if 10 to 26).',
  (r, z) => { const n = Math.max(1, Math.min(z, 30)); return Array.from({ length: n }, () => '0112233456789'[ri(r, 0, 12)]).join(''); },
  (L) => { const s = L[0].trim(); const n = s.length; const d = Array(n + 1).fill(0); d[0] = 1; d[1] = s[0] === '0' ? 0 : 1; for (let i = 2; i <= n; i++) { if (s[i - 1] !== '0') d[i] += d[i - 1]; const t = +s.slice(i - 2, i); if (t >= 10 && t <= 26) d[i] += d[i - 2]; } return d[n]; });

add('Equal Sum Partition', 'medium', 'dp',
  D('Decide whether a list of positive integers can be split into two groups with equal sums. Print YES or NO.',
    'Line 1: integer n.\nLine 2: n positive integers.', 'YES or NO.', '1 <= n <= 100, 1 <= value <= 100.'),
  ['4\n1 5 11 5', '3\n1 2 5'], 'Equal halves exist only if the total is even and some subset reaches exactly half of it.',
  (r, z) => { const n = Math.max(1, Math.min(z, 14)); return `${n}\n${J(arr(r, n, 1, 10))}`; },
  (L) => { const a = nums(L[1]); const t = a.reduce((x, y) => x + y, 0); if (t % 2) return 'NO'; const h = t / 2; const d = Array(h + 1).fill(false); d[0] = true; for (const x of a) for (let s = h; s >= x; s--) if (d[s - x]) d[s] = true; return d[h] ? 'YES' : 'NO'; });

add('Longest Palindromic Subsequence', 'medium', 'dp',
  D('Find the length of the longest subsequence of a string that is a palindrome. Characters keep their order but need not be adjacent.',
    'One line: a lowercase string.', 'One integer.', '1 <= length <= 1000.'),
  ['bbbab', 'cbbd'], 'If the two ends match they both join the answer for the inside; otherwise drop one end and take the better result.',
  (r, z) => str(r, Math.max(1, z), ri(r, 1, 3)),
  (L) => { const s = L[0].trim(); const n = s.length; const d = Array.from({ length: n }, () => Array(n).fill(0)); for (let i = n - 1; i >= 0; i--) { d[i][i] = 1; for (let j = i + 1; j < n; j++) d[i][j] = s[i] === s[j] ? d[i + 1][j - 1] + 2 : Math.max(d[i + 1][j], d[i][j - 1]); } return d[0][n - 1]; });

add('Coin Combinations', 'medium', 'dp',
  D('Given coin denominations (unlimited supply of each), count the different combinations that add up to the amount. Combinations that differ only in order are the same.',
    'Line 1: two integers n and amount.\nLine 2: n distinct positive integers.', 'One integer.', '1 <= n <= 10, 1 <= amount <= 300, 1 <= coin <= 300. The answer fits in a 64-bit integer.'),
  ['3 5\n1 2 5', '1 3\n2'], 'Loop over coins in the outer loop so each combination is counted once, regardless of order.',
  (r, z) => { const n = ri(r, 1, Math.min(4, Math.max(1, z))); return `${n} ${ri(r, 1, 30)}\n${J(distinct(r, n, 1, 10))}`; },
  (L) => { const [n, A] = nums(L[0]); const c = nums(L[1]); const d = Array(A + 1).fill(0n); d[0] = 1n; for (const x of c) for (let s = x; s <= A; s++) d[s] += d[s - x]; return d[A].toString(); });

add('Best Single Trade', 'easy', 'dp',
  D('Given a stock price for each day, buy on one day and sell on a later day to make the largest profit. If no profit is possible, print 0.',
    'Line 1: integer n.\nLine 2: n prices.', 'One integer.', '1 <= n <= 100000, 0 <= price <= 10000.'),
  ['6\n7 1 5 3 6 4', '5\n7 6 4 3 1'], 'Track the cheapest price so far and the best profit from selling today.',
  (r, z) => { const n = Math.max(1, z); return `${n}\n${J(arr(r, n, 1, 30))}`; },
  (L) => { const p = nums(L[1]); let lo = Infinity, b = 0; for (const x of p) { lo = Math.min(lo, x); b = Math.max(b, x - lo); } return b; });

// ===== LINKED LIST (11) =====
add('Middle Of The Chain', 'easy', 'linkedList',
  D('A singly linked list stores a sequence of values. Print the value of the middle node. If the list has two middle nodes, print the second one.',
    'Line 1: integer n.\nLine 2: n values in list order.', 'One integer.', '1 <= n <= 100000.'),
  ['5\n1 2 3 4 5', '6\n1 2 3 4 5 6'], 'A slow pointer moving one step while a fast pointer moves two ends on the middle node.',
  (r, z) => { const n = Math.max(1, z); return `${n}\n${J(arr(r, n, -20, 99))}`; },
  (L) => { const a = nums(L[1]); return a[Math.floor(a.length / 2)]; });

add('Remove Nth From End', 'medium', 'linkedList',
  D('Remove the k-th node counted from the end of a singly linked list (k = 1 is the last node) and print the remaining list.',
    'Line 1: two integers n and k.\nLine 2: n values in list order.', 'The remaining values separated by single spaces.', '2 <= n <= 100000, 1 <= k <= n.'),
  ['5 2\n1 2 3 4 5', '2 2\n10 20'], 'Two pointers k nodes apart reach the node to delete when the front pointer hits the end.',
  (r, z) => { const n = Math.max(2, z); return `${n} ${ri(r, 1, n)}\n${J(arr(r, n, -20, 99))}`; },
  (L) => { const [n, k] = nums(L[0]); const a = nums(L[1]); a.splice(n - k, 1); return a.join(' '); });

add('Where The Cycle Begins', 'medium', 'linkedList',
  D('The last node of a singly linked list may point back to an earlier node, forming a cycle. You are given the 0-based index pos of the node the last node points to, or -1 if there is no cycle. Print the value stored in the node where the cycle begins, or -1 if there is no cycle.',
    'Line 1: two integers n and pos.\nLine 2: n values in list order.', 'One integer.', '1 <= n <= 100000, -1 <= pos < n.'),
  ['4 1\n3 2 0 -4', '2 -1\n1 2'], 'With a cycle, Floyd\'s slow and fast pointers meet inside it; restarting one at the head leads both to the entry node.',
  (r, z) => { const n = Math.max(1, z); return `${n} ${ri(r, -1, n - 1)}\n${J(arr(r, n, -20, 99))}`; },
  (L) => { const [n, p] = nums(L[0]); const a = nums(L[1]); return p < 0 ? -1 : a[p]; });

add('Merge K Sorted Chains', 'hard', 'linkedList',
  D('You are given k sorted linked lists. Merge them into one sorted list and print it.',
    'Line 1: integer k.\nNext k lines: the length len of a list, followed by its len values in ascending order.', 'All values in ascending order, separated by single spaces.', '1 <= k <= 50, 1 <= len <= 1000.'),
  ['3\n3 1 4 5\n3 1 3 4\n2 2 6', '2\n1 5\n1 2'], 'Repeatedly take the smallest head among all lists, or equivalently combine and sort all values.',
  (r, z) => { const k = ri(r, 1, Math.min(6, Math.max(1, z))); return `${k}\n${Array.from({ length: k }, () => { const len = ri(r, 1, 5); return `${len} ${J(sorted(arr(r, len, -10, 30)))}`; }).join('\n')}`; },
  (L) => { const k = nums(L[0])[0]; let all = []; for (let i = 1; i <= k; i++) all = all.concat(nums(L[i]).slice(1)); return all.sort((x, y) => x - y).join(' '); });

add('Is The Chain A Palindrome', 'easy', 'linkedList',
  D('Decide whether the values of a singly linked list read the same from head to tail and from tail to head. Print YES or NO.',
    'Line 1: integer n.\nLine 2: n values in list order.', 'YES or NO.', '1 <= n <= 100000.'),
  ['5\n1 2 3 2 1', '4\n1 2 2 3'], 'Compare the first half with the reversed second half.',
  (r, z) => { const n = Math.max(1, z); let a = arr(r, n, 0, 3); if (r() < 0.5) { const h = a.slice(0, Math.ceil(n / 2)); a = h.concat(h.slice(0, Math.floor(n / 2)).reverse()); } return `${n}\n${J(a)}`; },
  (L) => { const a = nums(L[1]); return a.join(',') === a.slice().reverse().join(',') ? 'YES' : 'NO'; });

add('Swap Adjacent Pairs', 'medium', 'linkedList',
  D('Swap every two adjacent nodes of a singly linked list and print the result. If the list has odd length, the last node stays where it is.',
    'Line 1: integer n.\nLine 2: n values in list order.', 'The new order of values, separated by single spaces.', '1 <= n <= 100000.'),
  ['4\n1 2 3 4', '5\n1 2 3 4 5'], 'Walk through the list two nodes at a time and exchange each pair.',
  (r, z) => { const n = Math.max(1, z); return `${n}\n${J(arr(r, n, -20, 99))}`; },
  (L) => { const a = nums(L[1]); for (let i = 0; i + 1 < a.length; i += 2) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } return a.join(' '); });

add('Partition Around A Pivot', 'medium', 'linkedList',
  D('Rearrange a singly linked list so all nodes with a value less than x come before all nodes with a value greater than or equal to x. Inside each group the original relative order must be kept.',
    'Line 1: two integers n and x.\nLine 2: n values in list order.', 'The rearranged values, separated by single spaces.', '1 <= n <= 100000.'),
  ['6 3\n1 4 3 2 5 2', '3 1\n5 6 7'], 'Build one list for the smaller values and one for the rest, then join them.',
  (r, z) => { const n = Math.max(1, z); return `${n} ${ri(r, 0, 8)}\n${J(arr(r, n, 0, 9))}`; },
  (L) => { const [n, x] = nums(L[0]); const a = nums(L[1]); return a.filter((v) => v < x).concat(a.filter((v) => v >= x)).join(' '); });

add('Add Two Chains', 'medium', 'linkedList',
  D('Two non-negative integers are stored as linked lists of digits, least significant digit first (342 is stored as 2 -> 4 -> 3). Add the numbers and print the sum in the same format.',
    'Line 1: the digits of the first number.\nLine 2: the digits of the second number.', 'The digits of the sum, least significant first, separated by single spaces.', '1 to 10000 digits per number, no leading zeros except for the number 0 itself.'),
  ['2 4 3\n5 6 4', '0\n0'], 'Add digit by digit, carrying 1 into the next position when a column reaches 10.',
  (r, z) => { const mk = () => { const n = ri(r, 1, Math.max(1, z)); const d = arr(r, n, 0, 9); if (n > 1 && d[n - 1] === 0) d[n - 1] = ri(r, 1, 9); return J(d); }; return `${mk()}\n${mk()}`; },
  (L) => { const a = nums(L[0]), b = nums(L[1]); const out = []; let c = 0, i = 0; const m = Math.max(a.length, b.length); while (i < m || c) { const s = (a[i] || 0) + (b[i] || 0) + c; out.push(s % 10); c = Math.floor(s / 10); i++; } return out.join(' '); });

add('Reverse In Groups Of K', 'hard', 'linkedList',
  D('Reverse the nodes of a singly linked list in blocks of k. If fewer than k nodes remain at the end, leave them in their original order.',
    'Line 1: two integers n and k.\nLine 2: n values in list order.', 'The new order of values, separated by single spaces.', '1 <= k <= n <= 100000.'),
  ['5 2\n1 2 3 4 5', '6 3\n1 2 3 4 5 6'], 'Reverse each full block of k nodes in place and leave the incomplete tail block untouched.',
  (r, z) => { const n = Math.max(1, z); return `${n} ${ri(r, 1, n)}\n${J(arr(r, n, -20, 99))}`; },
  (L) => { const [n, k] = nums(L[0]); const a = nums(L[1]); const out = []; for (let i = 0; i < n; i += k) { const g = a.slice(i, i + k); if (g.length === k) g.reverse(); out.push(...g); } return out.join(' '); });

add('Remove Duplicates From Sorted Chain', 'easy', 'linkedList',
  D('A sorted singly linked list may contain repeated values. Remove the repeats so each value appears once, and print the list.',
    'Line 1: integer n.\nLine 2: n values in non-decreasing order.', 'The remaining values separated by single spaces.', '1 <= n <= 100000.'),
  ['5\n1 1 2 3 3', '3\n7 7 7'], 'Equal values sit next to each other, so skip a node whenever it equals the previous kept one.',
  (r, z) => { const n = Math.max(1, z); return `${n}\n${J(sorted(arr(r, n, 0, Math.max(2, Math.floor(n / 2)))))}`; },
  (L) => [...new Set(nums(L[1]))].join(' '));

add('Odd Even Regroup', 'medium', 'linkedList',
  D('Number the nodes of a singly linked list 1, 2, 3, ... from the head. Regroup the list so all nodes at odd positions come first, followed by all nodes at even positions. Relative order inside each group is kept.',
    'Line 1: integer n.\nLine 2: n values in list order.', 'The regrouped values, separated by single spaces.', '1 <= n <= 100000.'),
  ['5\n1 2 3 4 5', '7\n2 1 3 5 6 4 7'], 'Link the odd-position nodes together, link the even-position nodes together, then join the two chains.',
  (r, z) => { const n = Math.max(1, z); return `${n}\n${J(arr(r, n, -20, 99))}`; },
  (L) => { const a = nums(L[1]); return a.filter((_, i) => i % 2 === 0).concat(a.filter((_, i) => i % 2 === 1)).join(' '); });

// ===== GRAPH (11) =====
add('Shortest Way Through The Maze', 'medium', 'graph',
  D('A maze is a grid with open cells (.), walls (#), one start (S) and one exit (E). You can move up, down, left or right into open cells. Find the fewest moves from S to E, or -1 if the exit cannot be reached.',
    'Line 1: two integers r and c.\nNext r lines: a string of c characters from . # S E.', 'One integer.', '1 <= r, c <= 300, exactly one S and one E.'),
  ['3 4\nS..#\n.#..\n...E', '1 3\nS#E'], 'Breadth-first search from S visits cells in order of distance.',
  (r, z) => { let R = ri(r, 1, Math.min(8, z)), C = ri(r, 1, Math.min(8, z)); if (R * C < 2) C = 2; const g = Array.from({ length: R }, () => Array.from({ length: C }, () => (r() < 0.25 ? '#' : '.'))); const cells = shuffle(r, Array.from({ length: R * C }, (_, i) => i)); g[Math.floor(cells[0] / C)][cells[0] % C] = 'S'; g[Math.floor(cells[1] / C)][cells[1] % C] = 'E'; return `${R} ${C}\n${g.map((x) => x.join('')).join('\n')}`; },
  (L) => { const [r, c] = nums(L[0]); const g = L.slice(1, 1 + r).map((s) => s.trim()); let s, e; for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) { if (g[i][j] === 'S') s = [i, j]; if (g[i][j] === 'E') e = [i, j]; } const d = Array.from({ length: r }, () => Array(c).fill(-1)); d[s[0]][s[1]] = 0; const q = [s]; for (let h = 0; h < q.length; h++) { const [i, j] = q[h]; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + di, y = j + dj; if (x < 0 || y < 0 || x >= r || y >= c || g[x][y] === '#' || d[x][y] !== -1) continue; d[x][y] = d[i][j] + 1; q.push([x, y]); } } return d[e[0]][e[1]]; });

add('Connected Components Count', 'easy', 'graph',
  D('An undirected graph has n nodes numbered 1 to n. Count its connected components (groups of nodes that can reach each other).',
    'Line 1: two integers n and m.\nNext m lines: two integers u and v, an edge between them.', 'One integer.', '1 <= n <= 100000, 0 <= m <= 200000.'),
  ['5 3\n1 2\n2 3\n4 5', '4 0'], 'Every successful union of two separate groups reduces the component count by one.',
  (r, z) => { const n = Math.max(1, z); return graphIn(n, n < 2 ? [] : edgeList(r, n, ri(r, 0, n))); },
  (L) => { const [n, m] = nums(L[0]); const p = Array.from({ length: n + 1 }, (_, i) => i); const f = (x) => { while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; }; let c = n; for (let i = 1; i <= m; i++) { const [u, v] = nums(L[i]); const a = f(u), b = f(v); if (a !== b) { p[a] = b; c--; } } return c; });

add('Two Team Split', 'medium', 'graph',
  D('Some pairs of people dislike each other. Can everyone be split into two teams so that no pair who dislike each other are on the same team? Print YES or NO. (Is the graph bipartite?)',
    'Line 1: two integers n and m.\nNext m lines: two integers u and v, a pair who dislike each other.', 'YES or NO.', '1 <= n <= 100000, 0 <= m <= 200000, u != v.'),
  ['4 4\n1 2\n2 3\n3 4\n4 1', '3 3\n1 2\n2 3\n3 1'], 'Colour nodes with BFS, alternating colours; a clash on an edge means an odd cycle exists.',
  (r, z) => { const n = Math.max(1, z); return graphIn(n, n < 2 ? [] : edgeList(r, n, ri(r, 0, Math.ceil(n * 1.2)))); },
  (L) => { const [n, m] = nums(L[0]); const adj = Array.from({ length: n + 1 }, () => []); for (let i = 1; i <= m; i++) { const [u, v] = nums(L[i]); adj[u].push(v); adj[v].push(u); } const col = Array(n + 1).fill(-1); for (let s = 1; s <= n; s++) { if (col[s] !== -1) continue; col[s] = 0; const q = [s]; for (let h = 0; h < q.length; h++) { const u = q[h]; for (const v of adj[u]) { if (col[v] === -1) { col[v] = 1 - col[u]; q.push(v); } else if (col[v] === col[u]) return 'NO'; } } } return 'YES'; });

add('Cycle In An Undirected Graph', 'medium', 'graph',
  D('Decide whether an undirected graph contains a cycle. Print YES or NO.',
    'Line 1: two integers n and m.\nNext m lines: two integers u and v, an edge between them.', 'YES or NO.', '1 <= n <= 100000, 0 <= m <= 200000, no self loops and no repeated edges.'),
  ['3 3\n1 2\n2 3\n3 1', '4 3\n1 2\n2 3\n3 4'], 'An edge joining two nodes that are already connected closes a cycle.',
  (r, z) => { const n = Math.max(1, z); return graphIn(n, n < 2 ? [] : edgeList(r, n, ri(r, 0, n), { unique: true })); },
  (L) => { const [n, m] = nums(L[0]); const p = Array.from({ length: n + 1 }, (_, i) => i); const f = (x) => { while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; }; for (let i = 1; i <= m; i++) { const [u, v] = nums(L[i]); const a = f(u), b = f(v); if (a === b) return 'YES'; p[a] = b; } return 'NO'; });

add('Smallest Valid Order', 'hard', 'graph',
  D('There are n tasks numbered 1 to n. Each line "u v" means task u must be done before task v. Print an order that finishes every task and respects all rules. If several orders work, print the lexicographically smallest one (compare the first numbers, then the second, and so on). If the rules contradict each other, print -1.',
    'Line 1: two integers n and m.\nNext m lines: two integers u and v.', 'The n task numbers separated by single spaces, or -1.', '1 <= n <= 1000, 0 <= m <= 5000.'),
  ['4 3\n1 2\n1 3\n3 4', '2 2\n1 2\n2 1'], 'Topological sort that always picks the smallest-numbered task with no unfinished prerequisites.',
  (r, z, k) => { const n = Math.max(1, Math.min(z, 40)); const ord = shuffle(r, Array.from({ length: n }, (_, i) => i + 1)); const e = []; const m = n < 2 ? 0 : ri(r, 0, 2 * n); for (let i = 0; i < m; i++) { const a = ri(r, 0, n - 2), b = ri(r, a + 1, n - 1); e.push([ord[a], ord[b]]); } if (k % 3 === 0 && e.length) e.push([e[0][1], e[0][0]]); return graphIn(n, e); },
  (L) => { const [n, m] = nums(L[0]); const adj = Array.from({ length: n + 1 }, () => []); const deg = Array(n + 1).fill(0); for (let i = 1; i <= m; i++) { const [u, v] = nums(L[i]); adj[u].push(v); deg[v]++; } const done = Array(n + 1).fill(false); const out = []; for (let t = 0; t < n; t++) { let pick = -1; for (let v = 1; v <= n; v++) if (!done[v] && deg[v] === 0) { pick = v; break; } if (pick === -1) return -1; done[pick] = true; out.push(pick); for (const w of adj[pick]) deg[w]--; } return out.join(' '); });

add('Shortest Distances From Node 1', 'medium', 'graph',
  D('A weighted undirected graph has n nodes numbered 1 to n. Find the shortest distance from node 1 to every node. Print -1 for nodes that cannot be reached.',
    'Line 1: two integers n and m.\nNext m lines: u, v and w, an edge between u and v of length w.', 'n integers separated by single spaces (distance to node 1, 2, ..., n).', '1 <= n <= 1000, 0 <= m <= 5000, 1 <= w <= 1000.'),
  ['4 4\n1 2 1\n2 3 2\n1 3 5\n3 4 1', '3 1\n1 2 4'], 'Dijkstra: repeatedly finalise the closest unfinished node and relax its edges.',
  (r, z) => { const n = Math.max(1, z); return graphIn(n, n < 2 ? [] : edgeList(r, n, ri(r, 0, 2 * n), { weight: [1, 20] })); },
  (L) => { const [n, m] = nums(L[0]); const adj = Array.from({ length: n + 1 }, () => []); for (let i = 1; i <= m; i++) { const [u, v, w] = nums(L[i]); adj[u].push([v, w]); adj[v].push([u, w]); } const d = Array(n + 1).fill(Infinity); const done = Array(n + 1).fill(false); d[1] = 0; for (let t = 0; t < n; t++) { let u = -1; for (let v = 1; v <= n; v++) if (!done[v] && d[v] < Infinity && (u === -1 || d[v] < d[u])) u = v; if (u === -1) break; done[u] = true; for (const [v, w] of adj[u]) if (d[u] + w < d[v]) d[v] = d[u] + w; } return d.slice(1).map((x) => (x === Infinity ? -1 : x)).join(' '); });

add('Rotting Oranges', 'medium', 'graph',
  D('A grid holds 0 (empty), 1 (fresh orange) and 2 (rotten orange). Every minute, each fresh orange next to a rotten one (up, down, left or right) becomes rotten. Find the minutes until no fresh orange remains, or -1 if some can never rot. If there are no fresh oranges, the answer is 0.',
    'Line 1: two integers r and c.\nNext r lines: c integers each (0, 1 or 2).', 'One integer.', '1 <= r, c <= 300.'),
  ['3 3\n2 1 1\n1 1 0\n0 1 1', '1 2\n0 1'], 'Multi-source BFS from every rotten orange, one level per minute.',
  (r, z) => { const R = ri(r, 1, Math.min(8, z)), C = ri(r, 1, Math.min(8, z)); return `${R} ${C}\n${Array.from({ length: R }, () => J(Array.from({ length: C }, () => [0, 1, 1, 1, 2][ri(r, 0, 4)]))).join('\n')}`; },
  (L) => { const [r, c] = nums(L[0]); const g = []; for (let i = 1; i <= r; i++) g.push(nums(L[i])); let q = [], fresh = 0; for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) { if (g[i][j] === 2) q.push([i, j]); else if (g[i][j] === 1) fresh++; } let t = 0; while (q.length && fresh > 0) { const nx = []; for (const [i, j] of q) for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + di, y = j + dj; if (x >= 0 && y >= 0 && x < r && y < c && g[x][y] === 1) { g[x][y] = 2; fresh--; nx.push([x, y]); } } q = nx; t++; } return fresh > 0 ? -1 : t; });

add('Largest Island Area', 'medium', 'graph',
  D('A map is a grid of 0s (water) and 1s (land). Land cells that touch horizontally or vertically form an island. Find the number of cells in the largest island, or 0 if there is no land.',
    'Line 1: two integers r and c.\nNext r lines: a string of c characters, each 0 or 1 (no spaces).', 'One integer.', '1 <= r, c <= 300.'),
  ['4 5\n11000\n11000\n00100\n00011', '2 2\n00\n00'], 'Flood-fill each unvisited land cell and keep the biggest cell count seen.',
  (r, z) => { const R = ri(r, 1, Math.min(8, z)), C = ri(r, 1, Math.min(8, z)); return `${R} ${C}\n${Array.from({ length: R }, () => Array.from({ length: C }, () => (r() < 0.5 ? '1' : '0')).join('')).join('\n')}`; },
  (L) => { const [r, c] = nums(L[0]); const g = L.slice(1, 1 + r).map((s) => s.trim()); const seen = Array.from({ length: r }, () => Array(c).fill(false)); let best = 0; for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) { if (g[i][j] !== '1' || seen[i][j]) continue; seen[i][j] = true; const st = [[i, j]]; let a = 0; while (st.length) { const [x, y] = st.pop(); a++; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + dx, v = y + dy; if (u >= 0 && v >= 0 && u < r && v < c && g[u][v] === '1' && !seen[u][v]) { seen[u][v] = true; st.push([u, v]); } } } best = Math.max(best, a); } return best; });

add('Cheapest Network', 'medium', 'graph',
  D('A weighted undirected graph is connected. Choose some edges so that every node can reach every other node and the total weight is as small as possible. Print that total weight (the weight of a minimum spanning tree).',
    'Line 1: two integers n and m.\nNext m lines: u, v and w, an edge between u and v of weight w.', 'One integer.', '1 <= n <= 100000, n - 1 <= m <= 200000, 1 <= w <= 1000000, the graph is connected.'),
  ['4 5\n1 2 1\n2 3 2\n3 4 3\n1 4 4\n1 3 5', '2 1\n1 2 9'], 'Kruskal: take edges from lightest to heaviest, skipping any that join nodes already connected.',
  (r, z) => { const n = Math.max(1, z); const e = n < 2 ? [] : treeEdges(r, n, [1, 30]).concat(edgeList(r, n, ri(r, 0, n), { weight: [1, 30] })); return graphIn(n, shuffle(r, e)); },
  (L) => { const [n, m] = nums(L[0]); const e = []; for (let i = 1; i <= m; i++) e.push(nums(L[i])); e.sort((a, b) => a[2] - b[2]); const p = Array.from({ length: n + 1 }, (_, i) => i); const f = (x) => { while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; }; let t = 0; for (const [u, v, w] of e) { const a = f(u), b = f(v); if (a !== b) { p[a] = b; t += w; } } return t; });

add('Minimum Knight Moves', 'medium', 'graph',
  D('A knight stands on an n x n chessboard. A knight move goes two squares in one direction and one square sideways. Find the fewest moves from the start square to the target square, or -1 if the target cannot be reached. Squares are 0-indexed as (row, column).',
    'Line 1: integer n.\nLine 2: four integers sr sc tr tc, the start and target squares.', 'One integer.', '1 <= n <= 300.'),
  ['8\n0 0 7 7', '3\n0 0 1 1'], 'Breadth-first search over squares, using the eight knight moves as edges.',
  (r, z) => { const n = ri(r, 1, Math.min(12, Math.max(1, z))); return `${n}\n${ri(r, 0, n - 1)} ${ri(r, 0, n - 1)} ${ri(r, 0, n - 1)} ${ri(r, 0, n - 1)}`; },
  (L) => { const n = nums(L[0])[0]; const [sr, sc, tr, tc] = nums(L[1]); const d = Array.from({ length: n }, () => Array(n).fill(-1)); d[sr][sc] = 0; const q = [[sr, sc]]; for (let h = 0; h < q.length; h++) { const [i, j] = q[h]; for (const [di, dj] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) { const x = i + di, y = j + dj; if (x < 0 || y < 0 || x >= n || y >= n || d[x][y] !== -1) continue; d[x][y] = d[i][j] + 1; q.push([x, y]); } } return d[tr][tc]; });

add('Reachable From Node 1', 'easy', 'graph',
  D('A directed graph has n nodes numbered 1 to n. Each line "u v" is an edge from u to v. Count how many nodes can be reached by following edges starting from node 1 (node 1 itself counts).',
    'Line 1: two integers n and m.\nNext m lines: two integers u and v.', 'One integer.', '1 <= n <= 100000, 0 <= m <= 200000.'),
  ['5 4\n1 2\n2 3\n4 5\n3 1', '3 0'], 'Run a BFS or DFS from node 1 following edge directions and count visited nodes.',
  (r, z) => { const n = Math.max(1, z); return graphIn(n, n < 2 ? [] : edgeList(r, n, ri(r, 0, 2 * n))); },
  (L) => { const [n, m] = nums(L[0]); const adj = Array.from({ length: n + 1 }, () => []); for (let i = 1; i <= m; i++) { const [u, v] = nums(L[i]); adj[u].push(v); } const seen = Array(n + 1).fill(false); seen[1] = true; const q = [1]; for (let h = 0; h < q.length; h++) for (const v of adj[q[h]]) if (!seen[v]) { seen[v] = true; q.push(v); } return q.length; });

// ---------- build ----------
const SIZES = [1, 2, 3, 5, 8, 14, 30, 70];
const HIDDEN = 8;
const refCode = (solve) =>
  `${PRELUDE}\nconst lines = require('fs').readFileSync(0, 'utf8').split('\\n');\nconst solve = ${solve.toString()};\nconsole.log(solve(lines));\n`;

function build() {
  const titles = new Set();
  return P.map((p, idx) => {
    if (titles.has(p.title)) throw new Error(`Duplicate title: ${p.title}`);
    titles.add(p.title);
    const run = (input) => String(p.solve(input.split('\n'))).trim();
    const visibleTestCases = p.samples.map((input) => {
      const output = run(input);
      return { input, output, explanation: `${p.why} For this input the answer is ${output.replace(/\n/g, ' | ')}.` };
    });
    const seen = new Set(p.samples);
    const hiddenTestCases = [];
    for (let attempt = 0; hiddenTestCases.length < HIDDEN && attempt < 80; attempt++) {
      const r = rng(1000 + idx * 97 + attempt);
      const input = p.gen(r, SIZES[attempt % SIZES.length], attempt);
      if (seen.has(input)) continue;
      seen.add(input);
      hiddenTestCases.push({ input, output: run(input) });
    }
    return {
      title: p.title, description: p.desc, difficulty: p.difficulty, tags: p.tags,
      visibleTestCases, hiddenTestCases, startCode: [],
      referenceSolution: [{ language: 'JavaScript', completeCode: refCode(p.solve) }],
    };
  });
}

function verify(problems) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ref-'));
  let bad = 0, total = 0;
  for (const p of problems) {
    const f = path.join(dir, 'ref.js');
    fs.writeFileSync(f, p.referenceSolution[0].completeCode);
    for (const t of [...p.visibleTestCases, ...p.hiddenTestCases]) {
      total++;
      const res = spawnSync('node', [f], { input: t.input, encoding: 'utf8' });
      if (res.stdout.trim() !== t.output) { bad++; console.log(`MISMATCH in "${p.title}" for input:\n${t.input}\nexpected: ${t.output}\ngot: ${res.stdout.trim()} ${res.stderr}`); }
    }
  }
  console.log(`Verified ${total} test cases across ${problems.length} problems: ${bad ? bad + ' mismatches' : 'all match'}.`);
  if (bad) process.exitCode = 1;
}

if (require.main === module) {
  const problems = build();
  const counts = problems.reduce((m, p) => ((m[p.tags] = (m[p.tags] || 0) + 1), m), {});
  const out = path.join(__dirname, 'problems50.json');
  fs.writeFileSync(out, JSON.stringify(problems, null, 2));
  console.log(`Wrote ${problems.length} problems to ${path.basename(out)}`, counts);
  if (process.argv.includes('--verify')) verify(problems);
  console.log('Next: node scripts/seed.js --file scripts/problems50.json');
}

module.exports = { P, build };