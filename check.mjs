// Logic self-check for public/index.html: node check.mjs
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('./public/index.html', import.meta.url), 'utf8');
const code = html.match(/<script>([\s\S]*)<\/script>/)[1];
const { makeTask, DEG } = new Function(code + '\nreturn { makeTask, DEG };')();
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
console.log('ok');
