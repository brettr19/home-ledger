// A simplified federal income tax estimate (married filing jointly, no state tax). Good enough to compare strategies, not to file a return.
const BR = [[23850, .10], [96950, .12], [206700, .22], [394600, .24], [501050, .32], [751600, .35], [Infinity, .37]];   // 2025 taxable-income thresholds
const LTCG0 = 96700;                                                                                              // top of the 0% capital-gains zone
const net = p => (p.grossPension || 0) - (p.fehb || 0) - (p.dentalVision || 0) - (p.taxWh || 0) - (p.lifeIns || 0);
const rho = p => { const n = net(p); return n > 0 ? ((p.grossPension || 0) - (p.fehb || 0) - (p.dentalVision || 0)) / n : 1; };   // net pension -> taxable pension

// ordinary income that arrives no matter how you draw savings: pensions, supplement, taxable part of Social Security, pay
export function baseOrdinary(plan, r) {
  const B = plan.brett, J = plan.julie, mb = plan.only === 'julie' ? 0 : 1, mj = plan.only === 'brett' ? 0 : 1;
  return mb * ((r.bPen || 0) * rho(B) + (r.bSupp || 0) / (1 - (B.suppTax || 0)) + 0.85 * (r.bSS || 0) / (1 - (B.ssTax || 0))) + mj * ((r.jPen || 0) * rho(J) + 0.85 * (r.jSS || 0) / (1 - (J.ssTax || 0))) + (r.salary || 0) * 1.3;
}
const scale = (plan, A, infl) => ((plan.global.bracketTop || 206700) / 206700) * (1 + infl) ** (A - plan.global.startYear);
export const bracketCap = (plan, A, infl) => (plan.only ? 0.5 : 1) * ((plan.global.bracketTop || 206700) + (plan.global.stdDed || 30000)) * (1 + infl) ** (A - plan.global.startYear);   // gross income at the top of the 22% bracket
export function federalTax(plan, A, infl, ordinary, gains) {
  if (plan.only) return federalTax({ ...plan, only: null }, A, infl, ordinary * 2, gains * 2) / 2;   // one person's half of a joint return
  const s = scale(plan, A, infl), ti = Math.max(0, ordinary - (plan.global.stdDed || 30000) * (1 + infl) ** (A - plan.global.startYear));
  let tax = 0, lo = 0; for (const [hi, rate] of BR) { const top = hi * s; if (ti > lo) tax += (Math.min(ti, top) - lo) * rate; lo = top; if (ti <= top) break; }
  const zone = LTCG0 * s, gainTaxed = Math.max(0, ti + gains - Math.max(ti, zone));
  return tax + 0.15 * gainTaxed;
}
