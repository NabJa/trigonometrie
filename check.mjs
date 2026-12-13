// Logic self-check for public/index.html: node check.mjs
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('./public/index.html', import.meta.url), 'utf8');
const code = html.match(/<script>([\s\S]*)<\/script>/)[1];
const { makeTask, DEG, makeAlg, ALV, algPath, algDone, eqTex, calc } = new Function(code + '\nreturn { makeTask, DEG, makeAlg, ALV, algPath, algDone, eqTex, calc };')();
// Calculator in the answer field
for (const [src, want] of [['12,5', 12.5], ['12·sin(30)', 6], ['2π', 2 * Math.PI], ['-2^2', -4], ['2^-1', .5], ['3(4+5)', 27], ['√(3²+4²)', 5],
  ['sin⁻¹(0,5)', 30], ['tan^-1(1)', 45], ['8 ÷ 2 × 4', 16], ['sin(30)^2', .25], ['2sin(30', 1], ['5,2 · sin(40) / sin(65)', 5.2 * DEG.sin(40) / DEG.sin(65)]])
  if (Math.abs(calc(src) - want) > 1e-9) { console.error('calc', src, calc(src), want); process.exit(1); }
for (const bad of ['', '2+', 'foo(3)', '1/0', 'sin⁻¹(2)', '3)']) { let ok = false; try { calc(bad); } catch { ok = true; } if (!ok) { console.error('calc accepted', bad); process.exit(1); } }
const assert = (c, msg, t) => { if (!c) { console.error(msg, t && { want: t.want, given: t.given, v: t.v, answer: t.answer }); process.exit(1); } };

for (const topic of ['rt', 'sin', 'cos', 'mix', 'story', 'fig']) {
  for (let n = 0; n < 3000; n++) {
    const t = makeTask(topic);
    assert(isFinite(t.answer), 'answer not finite', t);
    const isA = 'αβγ'.includes(t.want);
    assert(t.answer > 0, 'answer not positive', t);
    for (const s of t.steps) if (s.opts) {
      assert(s.opts.filter(o => o.ok).length === 1, 'exactly one right option', s);
      assert(new Set(s.opts.map(o => o.t)).size === s.opts.length, 'duplicate options', s);
      assert(s.opts.every(o => o.ok || o.why), 'missing why', s);
    }
    if (t.sketch) {
      assert(!t.sketch(t.v, k => k, t).includes('NaN'), 'NaN in sketch', t);
      if (t.exact) { // fig: answer from rounded givens matches the exact figure, and every tap target exists
        assert(Math.abs(t.calc(DEG, t.exact) - t.exact[t.want]) < 1e-9, 'fig formula wrong', t);
        for (const s of t.steps) {
          if (s.corners) assert(s.corners.every(c => t.pts[c]), 'corner missing', t);
          if (s.side) assert(t.figSegs[s.side], 'side not drawn: ' + s.side, t);
          if (s.opts) assert(s.opts.length >= 2, 'too few options', s);
        }
      }
      const cot = x => 1 / DEG.tan(x), v = t.v;
      // Independent geometry: river width and tower height via cotangents
      if (t.id === 's6') assert(Math.abs(t.answer - v.g / (cot(v.α) + cot(v.β))) < 1e-6, 's6 width', t);
      if (t.id === 's7') assert(Math.abs(t.answer - v.d / (cot(v.α) - cot(v.β))) < 1e-6, 's7 height', t);
      continue;
    }
    // Answer from rounded givens must be close to the true triangle (catches wrong formulas)
    const tol = isA ? 3 : Math.max(0.1, Math.abs(t.answer) * 0.03); // rounding drift only
    assert(Math.abs(t.answer - t.tri[t.want]) <= tol, `${topic}: answer off true value`, t);
    assert(Math.abs(t.tri.α + t.tri.β + t.tri.γ - 180) < 1e-9, 'angle sum', t);
    // Independent side check from coordinates: |BC| must equal a
    const C = [t.tri.b * DEG.cos(t.tri.α), t.tri.b * DEG.sin(t.tri.α)];
    assert(Math.abs(Math.hypot(C[0] - t.tri.c, C[1]) - t.tri.a) < 1e-9, 'coords', t);
    if (t.kind !== 'rt' && t.kind !== 'story') assert(['α', 'β', 'γ'].every(k => t.tri[k] >= 25 && Math.abs(t.tri[k] - 90) > 5), 'angle range', t);
    // Sinussatz angle: the obtuse alternative must be impossible (unique answer)
    if (t.kind === 'sin' && isA) { const P = t.given[1]; assert(180 - t.answer + t.v[P] >= 180 + 1, 'ambiguous', t); }
  }
}
// Umstellen: every task is solvable, and every move keeps both sides numerically equal
const ev = (S, v) => S.reduce((acc, t) => acc + t.s * t.n.reduce((p, a) => p * av(a, v), 1) / t.d.reduce((p, a) => p * av(a, v), 1), 0);
const av = (a, v) => typeof a !== 'string' ? (a.sq ? Math.sqrt(ev(a.sq, v)) : ev(a.pw, v) ** 2) : a.endsWith('^2') ? v[a.slice(0, -2)] ** 2 : v[a];
const close = (x, y) => Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(x));
for (let lvl = 0; lvl < ALV.length; lvl++) for (let n = 0; n < 1500; n++) {
  const t = makeAlg(lvl);
  assert(!algDone(t.eq, t.x) && t.par >= 1 && t.par <= 3, 'alg par', t);
  assert(!/undefined|NaN/.test(eqTex(t.eq)), 'alg tex', t);
  // Random values for everything, then the solved form fixes x; the start equation must hold with it
  let v, e;
  do {
    v = {}; for (const k of eqTex(t.eq).match(/\\[a-z]+\(\\[a-z]+\)|[A-Za-z]/g)) v[k] = 1 + Math.random() * 9;
    e = algPath(t.eq, t.x, t.ops, 4).reduce((e, i) => t.ops[i].f(e), t.eq);
    v[t.x] = ev(e.L[0]?.n[0] === t.x && e.L.length === 1 ? e.R : e.L, v);
  } while (!(v[t.x] > 0));
  assert(close(ev(t.eq.L, v), ev(t.eq.R, v)), 'alg solution wrong ' + eqTex(t.eq) + ' → ' + eqTex(e), t);
  for (let k = 0, s = t.eq; k < 8; k++) {
    const n = t.ops[Math.floor(Math.random() * t.ops.length)].f(s); if (!n) continue; s = n;
    const l = ev(s.L, v), r = ev(s.R, v);
    // nested roots of a side that is 0 up to float error amplify it (√√1e-14 ≈ 3e-4), real algebra bugs are off by O(1)
    if (isFinite(l) && isFinite(r)) assert(Math.abs(l - r) <= 1e-2 * Math.max(1, Math.abs(l)), 'alg move breaks equality ' + eqTex(s), t);
  }
}
console.log('ok');
