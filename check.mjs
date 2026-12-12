// Logic self-check for public/index.html: node check.mjs
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('./public/index.html', import.meta.url), 'utf8');
const code = html.match(/<script>([\s\S]*)<\/script>/)[1];
const { makeTask, DEG } = new Function(code + '\nreturn { makeTask, DEG };')();
const assert = (c, msg, t) => { if (!c) { console.error(msg, t && { want: t.want, given: t.given, v: t.v, answer: t.answer }); process.exit(1); } };

for (const topic of ['rt', 'sin', 'cos', 'mix']) {
  for (let n = 0; n < 3000; n++) {
    const t = makeTask(topic);
    assert(isFinite(t.answer), 'answer not finite', t);
    // Answer from rounded givens must be close to the true triangle (catches wrong formulas)
    const isA = 'αβγ'.includes(t.want);
    const tol = isA ? 3 : Math.max(0.1, Math.abs(t.answer) * 0.03); // rounding drift only
    assert(Math.abs(t.answer - t.tri[t.want]) <= tol, `${topic}: answer off true value`, t);
    assert(Math.abs(t.tri.α + t.tri.β + t.tri.γ - 180) < 1e-9, 'angle sum', t);
    // Independent side check from coordinates: |BC| must equal a
    const C = [t.tri.b * DEG.cos(t.tri.α), t.tri.b * DEG.sin(t.tri.α)];
    assert(Math.abs(Math.hypot(C[0] - t.tri.c, C[1]) - t.tri.a) < 1e-9, 'coords', t);
    if (topic !== 'rt') assert(['α', 'β', 'γ'].every(k => t.tri[k] >= 25 && Math.abs(t.tri[k] - 90) > 5), 'angle range', t);
    // Sinussatz angle: the obtuse alternative must be impossible (unique answer)
    if (t.kind === 'sin' && isA) { const P = t.given[1]; assert(180 - t.answer + t.v[P] >= 180 + 1, 'ambiguous', t); }
    for (const s of t.steps) if (s.opts) {
      assert(s.opts.filter(o => o.ok).length === 1, 'exactly one right option', s);
      assert(new Set(s.opts.map(o => o.t)).size === s.opts.length, 'duplicate options', s);
      assert(s.opts.every(o => o.ok || o.why), 'missing why', s);
    }
  }
}
console.log('ok');
