// A simplified federal income tax estimate for ONE person filing single (no state tax). Good enough to compare strategies, not to file a return.
// The figures below are 2026 amounts. Brackets and the standard deduction are scaled for later years by inflation.
const BR = [[12400, .10], [50400, .12], [105700, .22], [201775, .24], [256225, .32], [640600, .35], [Infinity, .37]];
const STD = 16100, LTCG0 = 49450;
export const TAX_DEFAULTS = { stdSingle: STD, top22Single: 105700, taxBase: 2026 };
const gv = (g, k) => (g && Number(g[k]) > 0) ? Number(g[k]) : TAX_DEFAULTS[k];
const net = p => (p.grossPension || 0) - (p.fehb || 0) - (p.dentalVision || 0) - (p.taxWh || 0) - (p.lifeIns || 0);
const rho = p => { const n = net(p); return n > 0 ? ((p.grossPension || 0) - (p.fehb || 0) - (p.dentalVision || 0)) / n : 1; };   // net pension -> taxable pension
const inflF = (plan, A, infl) => (1 + infl) ** Math.max(0, A - gv(plan.global, 'taxBase'));

// ordinary income that arrives no matter how you draw savings: pension, supplement, taxable part of Social Security, pay
export function baseOrdinary(plan, r) {
  const B = plan.brett, J = plan.julie, mb = plan.only === 'julie' ? 0 : 1, mj = plan.only === 'brett' ? 0 : 1;
  return mb * ((r.bPen || 0) * rho(B) + (r.bSupp || 0) / (1 - (B.suppTax || 0)) + 0.85 * (r.bSS || 0) / (1 - (B.ssTax || 0))) +
    mj * ((r.jPen || 0) * rho(J) + 0.85 * (r.jSS || 0) / (1 - (J.ssTax || 0))) + (r.salary || 0) * 1.3 + (r.wages || 0);
}
// gross income at which this year's 22% bracket ends (standard deduction included)
export const bracketCap = (plan, A, infl) => (gv(plan.global, 'top22Single') + gv(plan.global, 'stdSingle')) * inflF(plan, A, infl);
export function federalTax(plan, A, infl, ordinary, gains = 0) {
  const s = gv(plan.global, 'top22Single') / 105700 * inflF(plan, A, infl), std = gv(plan.global, 'stdSingle') * inflF(plan, A, infl), ti = Math.max(0, ordinary - std);
  let tax = 0, lo = 0; for (const [hi, rate] of BR) { const top = hi * s; if (ti > lo) tax += (Math.min(ti, top) - lo) * rate; lo = top; if (ti <= top) break; }
  const zone = LTCG0 * s, gainTaxed = Math.max(0, ti + gains - Math.max(ti, zone));
  return tax + 0.15 * gainTaxed;
}
// the rate the next dollar of ordinary income is taxed at
export function marginalRate(plan, A, infl, ordinary) {
  const s = gv(plan.global, 'top22Single') / 105700 * inflF(plan, A, infl), ti = Math.max(0, ordinary - gv(plan.global, 'stdSingle') * inflF(plan, A, infl));
  for (const [hi, rate] of BR) if (ti < hi * s) return rate; return .37;
}

// gross income at the top of the highest bracket whose rate is no more than maxRate (standard deduction included)
export function capForRate(plan, A, infl, maxRate) {
  const s = gv(plan.global, 'top22Single') / 105700 * inflF(plan, A, infl), std = gv(plan.global, 'stdSingle') * inflF(plan, A, infl);
  let top = 0; for (const [hi, rate] of BR) { if (rate <= maxRate + 1e-9 && isFinite(hi)) top = hi * s; }
  return top + std;
}
export const BRACKET_RATES = [.10, .12, .22, .24, .32];

// Missouri income tax (flat 4.7% above the standard deduction). Missouri doesn't tax Social Security for people 62 and over, and lets
// public pensions be subtracted up to the maximum Social Security benefit (less any Social Security subtracted). Withdrawals from a TSP or
// IRA, conversions to Roth, the FERS supplement and pay are taxed. Set global.stateTaxRate to change the rate (0 for none).
const MO_PENSION_CAP = 48967;
export function stateTax(plan, A, infl, r, draws = 0) {
  const g = plan.global, rate = g.stateTaxRate != null && g.stateTaxRate !== '' ? Number(g.stateTaxRate) : 0.047; if (!(rate > 0)) return 0;
  const f = inflF(plan, A, infl), B = plan.brett, J = plan.julie, mb = plan.only === 'julie' ? 0 : 1, mj = plan.only === 'brett' ? 0 : 1;
  const one = (p, pen, ss) => { const penTax = pen * rho(p), ssInc = 0.85 * ss / (1 - (p.ssTax || 0)), cap = Math.max(0, MO_PENSION_CAP * f - ssInc); return Math.max(0, penTax - cap); };
  const taxable = mb * (one(B, r.bPen || 0, r.bSS || 0) + (r.bSupp || 0) / (1 - (B.suppTax || 0))) + mj * one(J, r.jPen || 0, r.jSS || 0) + (r.salary || 0) * 1.3 + (r.wages || 0) + draws - gv(g, 'stdSingle') * f * (plan.only ? 1 : 2);
  return rate * Math.max(0, taxable);
}
