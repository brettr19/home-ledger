import { baseOrdinary, capForRate, federalTax, stateTax } from './tax.js';
// Retirement planning engine. A direct port of the workbook's RP Projection / SS Optimizer / RP Roth Window tabs.
// Pure functions: plan object in, numbers out. No DOM, no network.
export const RMD_TABLE = { 73: 27.4, 74: 26.5, 75: 25.5, 76: 24.6, 77: 23.7, 78: 22.9, 79: 22, 80: 21.1, 81: 20.2, 82: 19.4, 83: 18.5, 84: 17.7, 85: 16.8, 86: 16, 87: 15.2, 88: 14.4, 89: 13.7, 90: 12.9, 91: 12.2, 92: 11.5, 93: 10.8, 94: 10.1, 95: 9.5 };
export const BUCKETS = ['cash', 'taxable', 'taxdef', 'roth'];
export const ACCOUNT_TYPES = [['Cash', 'cash'], ['Taxable', 'taxable'], ['Tax-deferred', 'taxdef'], ['Roth', 'roth']];

const d = s => { const [y, m, dd] = String(s).slice(0, 10).split('-').map(Number); return { y, m, d: dd }; };
const sum = a => a.reduce((s, v) => s + v, 0);
// months of a payment stream falling in year A, for a start date (matches the workbook's month counting)
const monthsFrom = (A, st) => { const s = d(st); return A < s.y ? 0 : A === s.y ? 12 - s.m + (s.d === 1 ? 1 : 0) : 12; };

export function scenarioOf(plan) {
  const g = plan.global, sc = (g.scenarios || []).find(x => x.name === g.scenario) || { travel: 1, ret: 0, infl: 0 };
  const infl = g.inflation + sc.infl;
  const cola = infl <= 0.02 ? infl : infl <= 0.03 ? 0.02 : infl - 0.01;
  return { travelMult: sc.travel, retAdj: sc.ret, inflAdj: sc.infl, infl, cola, travel: g.travelBudget * sc.travel, early: sc.early || null, earlyFrom: sc.earlyFrom || 0, livingMult: sc.living || 1 };
}
export const netPension = p => p.grossPension - (p.fehb || 0) - (p.dentalVision || 0) - (p.taxWh || 0) - (p.lifeIns || 0);
// Monthly net pension n years after retiring: the pension and its withholding grow with the cost-of-living adjustment,
// health, dental and vision premiums grow at their own (faster) rate.
const IRMAA = [[109000, 81.2], [137000, 202.9], [171000, 324.6], [205000, 446.3], [500000, 487]];   // 2026 single filer: income over this adds this much a month to Part B
export const pensionNet = (p, n, g, S, nc) => { n = Math.max(0, n); nc = nc == null ? n : Math.max(0, nc); return ((p.grossPension - (p.taxWh || 0) - (p.lifeIns || 0)) * (1 + S.cola) ** nc) - ((p.fehb || 0) + (p.dentalVision || 0)) * (1 + (g.fehbInc || 0)) ** n; };   // nc = years of cost-of-living raises received
export const netSupp = p => (p.suppGross || 0) * (1 - (p.suppTax || 0));
// Monthly Social Security if claimed at a given age (statement amounts: ssGross is the amount at 62). ssAge is the age the plan claims at (62 if not set).
export function benefitAt(p, age) {
  const fra = p.fra || 67, o = ssOptimizer(p, fra);
  if (age >= fra) return o.atFra + (o.at70 - o.atFra) * Math.min(1, (age - fra) / Math.max(0.01, 70 - fra));
  const m = Math.round((fra - age) * 12), red = Math.min(36, m) * (5 / 9) / 100 + Math.max(0, m - 36) * (5 / 12) / 100;
  return age <= 62 ? p.ssGross : o.atFra * (1 - red);
}
export const netSS = p => (p.ssAge > 62 ? benefitAt(p, p.ssAge) : (p.ssGross || 0)) * (1 - (p.ssTax || 0));
export function startBalances(plan) {
  const b = { cash: 0, taxable: 0, taxdef: 0, roth: 0 };
  for (const a of plan.accounts) if (!plan.only || a.owner === plan.only) { const r = rothPart(a); b[a.type] += (Number(a.balance) || 0) - r; b.roth += r; }   // a Roth slice inside a TSP counts as Roth
  for (const k of ['brett', 'julie']) { if (plan.only && plan.only !== k) continue; const p = plan[k]; if (plan.global.leaveCash === true || plan.global.workbookMode === true) b.cash += (Number(p.alHours) || 0) * (Number(p.alRate) || 0); }   // leave payouts: counted only if asked for; normally they land in an account you update
  return b;
}

// tax-deferred (TSP / traditional IRA) balance by owner, because each person's required minimum depends on their own age
const rothPart = a => (a.type === 'taxdef' ? Math.min(Number(a.balance) || 0, Math.max(0, Number(a.rothPart) || 0)) : 0);
export function startTD(plan) {
  const r = { brett: 0, julie: 0 };
  for (const a of plan.accounts) if (a.type === 'taxdef' && (!plan.only || a.owner === plan.only)) r[a.owner === 'julie' ? 'julie' : 'brett'] += (Number(a.balance) || 0) - rothPart(a);
  return r;
}
// Social Security full retirement age from the birth year (66 for 1954, rising two months a year to 67 for 1960 and later)
export const fraOf = dob => { const y = +String(dob).slice(0, 4); return y >= 1960 ? 67 : y <= 1954 ? 66 : 66 + (y - 1954) * 2 / 12; };
export const rmdAgeOf = p => Number(p.rmdAge) || 75;     // 73 if born 1951-59, 75 if born 1960 or later

export function project(plan) {
  const g = plan.global, B = plan.brett, J = plan.julie, S = scenarioOf(plan), sv = plan.survivor, bal0 = startBalances(plan);
  const bY = d(B.dob).y, jY = d(J.dob).y, bRet = d(B.retDate), jRet = d(J.retDate);
  const only = plan.only || null, mb = !only || only === 'brett' ? 1 : 0, mj = !only || only === 'julie' ? 1 : 0, share = only ? 0.5 : 1;   // 'only' = one person's own outlook
  const td0 = startTD(plan), rmdAgeB = rmdAgeOf(B), rmdAgeJ = rmdAgeOf(J);
  const wb = g.workbookMode === true, endY = wb ? g.endYear : only === 'brett' ? bY + B.endAge : only === 'julie' ? jY + J.endAge : Math.max(bY + B.endAge, jY + J.endAge);
  // Accounts with their own growth rate: each pot's rate is the balance-weighted blend of those fixed rates and the plan's rate for the rest.
  const fx = {}, addFx = (key, bal, rate) => { const o = fx[key] = fx[key] || { t: 0, r: 0, f: 0 }; o.t += bal; if (rate != null) { o.r += bal * rate; o.f += bal; } };
  for (const a of plan.accounts) {
    if (plan.only && a.owner !== plan.only) continue;
    const bal = Number(a.balance) || 0, rp = rothPart(a), rate = !wb && a.growth !== undefined && a.growth !== null && a.growth !== '' && Number.isFinite(+a.growth) ? +a.growth / 100 : null;
    const key = a.type === 'taxdef' ? (a.owner === 'julie' ? 'tdJ' : 'tdB') : a.type;
    addFx(key, bal - rp, rate); if (rp) addFx('roth', rp, rate);
  }
  const blend = (key, mkt) => { const o = fx[key]; return o && o.f && o.t > 0 ? (o.r + (o.t - o.f) * mkt) / o.t : mkt; };
  const rows = []; let prev = { cash: bal0.cash, taxable: bal0.taxable, taxdef: bal0.taxdef, roth: bal0.roth, tdB: td0.brett, tdJ: td0.julie };
  for (let A = g.startYear; A <= endY; A++) {
    const act = (plan.actuals || {})[A] || {};
    const bAge = A - bY, jAge = A - jY, bAl = A <= bY + B.endAge ? 1 : 0, jAl = A <= jY + J.endAge ? 1 : 0;
    const rAge = only === 'brett' ? bAge : only === 'julie' ? jAge : Math.max(bAge, jAge);   // growth switches by the older of you
    if (!bAl && prev.tdB) { prev = Object.assign({}, prev, { tdJ: prev.tdJ + prev.tdB, tdB: 0 }); }   // an account passes to the survivor
    if (!jAl && prev.tdJ) { prev = Object.assign({}, prev, { tdB: prev.tdB + prev.tdJ, tdJ: 0 }); }
    const ret = S.early && A >= S.earlyFrom && A < S.earlyFrom + S.early.length ? S.early[A - S.earlyFrom] : (rAge >= g.switchAge ? g.retConserv : g.retGrowth) + S.retAdj;   // a scenario can force bad returns in specific early years
    const f = (1 + S.infl) ** (A - g.startYear), both = bAl && jAl, one = bAl || jAl;
    const aliveFactor = only ? (only === 'brett' ? bAl : jAl) : both ? 1 : one ? sv.factor : 0;
    const colaN = (Y, ret) => wb ? A - ret.y : A - (Y + 62);   // FERS pensions only get cost-of-living raises from age 62
    const penRawB = pensionNet(B, A - bRet.y, g, S, colaN(bY, bRet)) * monthsFrom(A, B.retDate);
    const penRawJ = pensionNet(J, A - jRet.y, g, S, colaN(jY, jRet)) * monthsFrom(A, J.retDate);
    const ssIx = y => wb ? Math.max(0, A - y) : Math.max(0, A - g.startYear);   // statement amounts are in today's dollars
    const ssRawB = netSS(B) * monthsFrom(A, B.ssStart) * (1 + S.infl) ** ssIx(d(B.ssStart).y);
    const ssRawJ = netSS(J) * monthsFrom(A, J.ssStart) * (1 + S.infl) ** ssIx(d(J.ssStart).y);
    const ss0 = d(B.suppStart), se = d(B.suppEnd);
    const suppMonths = (A < ss0.y || A > se.y) ? 0 : A === ss0.y ? 12 - ss0.m + (ss0.d === 1 ? 1 : 0) : A === se.y ? se.m - 1 : 12;
    const bPen = bAl ? penRawB : jAl ? sv.pct * penRawB : 0;
    const bSupp = netSupp(B) * suppMonths * bAl;
    const bSS = both ? ssRawB : bAl && !jAl ? Math.max(ssRawB, ssRawJ) : 0;
    const jPen = jAl ? penRawJ : bAl ? sv.pct * penRawJ : 0;
    const jSS = both ? ssRawJ : jAl && !bAl ? Math.max(ssRawB, ssRawJ) : 0;
    // pay and side income: a list of wage items (paycheck amounts are take-home; other income is before tax and the plan pays the tax on it)
    let salNet = 0, salGross = 0;
    if (plan.wages == null) salNet = mb * (B.netSalary || 0) * (A > bRet.y ? 0 : A === bRet.y ? bRet.m : 12) * (1 + (g.salaryRaise || 0)) ** (A - g.startYear) + mj * (J.netSalary || 0) * (A > jRet.y ? 0 : A === jRet.y ? jRet.m : 12) * (1 + (g.salaryRaise || 0)) ** (A - g.startYear);
    else for (const w of plan.wages) {
      const jw = w.owner === 'julie', own = jw ? mj : mb, rd = jw ? jRet : bRet; if (!own || !(+w.amount)) continue;
      const s0 = w.start || '0000-00', e0 = w.end === 'retire' ? rd.y + '-' + String(rd.m).padStart(2, '0') : (w.end || '9999-99'); let n = 0;
      for (let mm = 1; mm <= 12; mm++) { const ym = A + '-' + String(mm).padStart(2, '0'); if (ym >= s0 && ym <= e0) n++; }
      const amt = +w.amount * n * (w.grow === false ? 1 : f); if (w.paye) salNet += amt; else salGross += amt;
    }
    const sal = salNet + salGross;
    // payroll savings into TSP / IRA: money that leaves the paycheck and lands in a retirement account (months on or before the latest balance date are already in that balance)
    let cRoth = 0, cTdB = 0, cTdJ = 0;
    if (!wb) for (const w of plan.saves || []) {
      const jw = w.owner === 'julie', own = jw ? mj : mb, rd = jw ? jRet : bRet; if (!own || !(+w.amount)) continue;
      const cut = plan.accounts.reduce((m, x) => x.owner === w.owner && (x.type === 'taxdef' || x.type === 'roth') && x.asOf && x.asOf > m ? x.asOf : m, '').slice(0, 7);
      const s0 = w.start || '0000-00', e0 = w.end === 'retire' ? rd.y + '-' + String(rd.m).padStart(2, '0') : (w.end || '9999-99'); let n = 0;
      for (let mm = 1; mm <= 12; mm++) { const ym = A + '-' + String(mm).padStart(2, '0'); if (ym >= s0 && ym <= e0 && ym > cut) n++; }
      const amt = +w.amount * n * (w.grow === true ? f : 1);
      if (w.into === 'taxdef') { if (jw) cTdJ += amt; else cTdB += amt; } else cRoth += amt;
    }
    const income = mb * (bPen + bSupp + bSS) + mj * (jPen + jSS) + sal;
    const living = (mb * (B.baseLive ?? (B.baseMonthly || 0)) + mj * (J.baseLive ?? (J.baseMonthly || 0))) * 12 * f * aliveFactor * S.livingMult;
    const bShare = Math.min(1, Math.max(0, g.travelBrett == null ? 0.5 : +g.travelBrett)), tShare = only ? (only === 'brett' ? bShare : 1 - bShare) : 1;   // who pays for the shared travel
    const travel = S.travel * tShare * f * aliveFactor;
    const pgf = wb ? f : (1 + (g.fehbInc || 0)) ** (A - g.startYear);   // Part B premiums have risen faster than prices
    // Medicare's income-related surcharge (IRMAA): based on income two years back; 2026 single-filer tiers, surcharge per month over the standard premium
    const irmBase = (() => { if (wb || !only) return 0; const r0 = rows.find(x => x.year === A - 2) || rows[0]; if (!r0 || !(r0.magi > 0)) return 0; const ix = (1 + S.infl) ** (A - 2026); let sur = 0; for (const [lim, add] of IRMAA) if (r0.magi > lim * ix) sur = add; return sur * 12 * pgf; })();
    let irmPaid = 0;
    const pb = (P, age, al, m) => { if (age < 65 || !al || !m) return 0; const at = P.partBAge === 0 ? 999 : Number(P.partBAge) > 65 ? Number(P.partBAge) : 65;
      return age >= at ? (irmPaid += irmBase, g.partB * 12 * (1 + 0.1 * Math.floor(at - 65)) * pgf + irmBase) : (P.noPartBExtra != null && P.noPartBExtra !== '' ? Number(P.noPartBExtra) : 2000) * f; };   // Part B premium (with any late penalty), or the extra out-of-pocket cost of not having it yet
    const medB = pb(B, bAge, bAl, mb) + pb(J, jAge, jAl, mj);
    const planned = sum((plan.planned || []).map(x => {
      const y0 = Number(x.year), ev = Number(x.every) > 0 ? A >= y0 && (A - y0) % Number(x.every) === 0 : A === y0; if (!ev) return 0;
      const mine = wb ? share : x.who === 'brett' ? (only ? (only === 'brett' ? 1 : 0) : 1) : x.who === 'julie' ? (only ? (only === 'julie' ? 1 : 0) : 1) : share;   // whose cost it is; "both" is split in each person's own view
      return (Number(x.amount) || 0) * mine * (wb ? 1 : f); }));   // amounts are in today's dollars
    const totalExp = act.expenses != null && act.expenses !== '' ? Number(act.expenses) : living + travel + medB + planned;
    const gap = Math.max(0, totalExp - income), surplus = Math.max(0, income - totalExp);
    const retTB = blend('tdB', ret), retTJ = blend('tdJ', ret), retT = blend('taxable', ret), retR = blend('roth', ret);
    const gB = prev.tdB * (1 + retTB) + cTdB, gJ = prev.tdJ * (1 + retTJ) + cTdJ, div = a => RMD_TABLE[Math.min(Math.max(a, 73), 95)];
    // The IRS divides the balance at the end of the PREVIOUS year by the age factor (the old workbook used the balance after this year's growth, which overstates it).
    const rB = wb ? gB : prev.tdB, rJ = wb ? gJ : prev.tdJ;
    const rmdB = bAl && bAge >= rmdAgeB ? rB / div(bAge) : 0, rmdJ = jAl && jAge >= rmdAgeJ ? rJ / div(jAge) : 0, rmd = rmdB + rmdJ;
    // Where the money comes from. Default order is cash, taxable, TSP/IRA, Roth (or the order you pick); amounts you choose for a
    // specific year are taken first; any shortfall is filled in order; required minimums are always taken from TSP/IRA.
    // Savings and money market accounts earn a savings rate, not the stock-market return (the old workbook used one rate for everything).
    const rc = wb ? ret : blend('cash', g.cashGrowth == null || g.cashGrowth === '' ? 0.03 : +g.cashGrowth);
    const avail = { cash: prev.cash * (1 + rc), taxable: prev.taxable * (1 + retT), taxdef: gB + gJ, roth: prev.roth * (1 + retR) + cRoth };
    const dcfg = (only && g.draw && g.draw[only]) || {}, ord0 = dcfg.order || g.drawOrder, order = ord0 && ord0.length === 4 ? ord0 : ['cash', 'taxable', 'taxdef', 'roth'], fillRate = only ? (Number(dcfg.fillRate) || (dcfg.fill ? 0.22 : 0)) : (g.fillRothBracket ? 0.22 : 0), want = only ? ((plan.drawPlan || {})[only] || {})[A] : null, dr = { cash: 0, taxable: 0, taxdef: 0, roth: 0 };
    if (want) for (const k of order) dr[k] = Math.min(avail[k], Math.max(0, Number(want[k]) || 0));
    // optional strategy: in the years before required withdrawals begin, draw (convert) from TSP/IRA up to the top of the 22% bracket; the extra goes into Roth
    const inWin = fillRate > 0 && (only ? (only === 'brett' ? A > bRet.y && A < bY + rmdAgeB : A > jRet.y && A < jY + rmdAgeJ) : A > Math.max(bRet.y, jRet.y) && A < Math.min(bY + rmdAgeB, jY + rmdAgeJ));
    if (inWin && wb) dr.taxdef = Math.max(dr.taxdef, Math.min(avail.taxdef, Math.max(0, capForRate(plan, A, S.infl, fillRate) - baseOrdinary(plan, { bPen, bSupp, bSS, jPen, jSS, salary: salNet, wages: salGross }))));
    let need = gap - (dr.cash + dr.taxable + dr.taxdef + dr.roth);
    for (const k of order) { if (need <= 0) break; const x = Math.min(avail[k] - dr[k], need); dr[k] += x; need -= x; }
    dr.taxdef = Math.max(dr.taxdef, Math.min(avail.taxdef, rmd));
    // conversion to Roth, on top of what is taken for spending: fill the chosen bracket with whatever room is left after pension, Social Security and the TSP / IRA money already being taken
    if (inWin && !wb) { const cv = Math.max(0, Math.min(avail.taxdef - dr.taxdef, capForRate(plan, A, S.infl, fillRate) - baseOrdinary(plan, { bPen, bSupp, bSS, jPen, jSS, salary: salNet, wages: salGross }) - dr.taxdef)); if (cv >= 500) dr.taxdef += cv; }   // the TSP's smallest conversion is $500
    const dCash = dr.cash, dTax = dr.taxable, dTD = dr.taxdef, dRoth = dr.roth, redeposit = Math.max(0, dCash + dTax + dTD + dRoth - gap), cOrd = inWin ? baseOrdinary(plan, { bPen, bSupp, bSS, jPen, jSS, salary: salNet, wages: salGross }) : 0, stR = { bPen, bSupp, bSS, jPen, jSS, salary: salNet, wages: salGross }, cTax = inWin && redeposit > 0 ? federalTax(plan, A, S.infl, cOrd + dTD) - federalTax(plan, A, S.infl, cOrd + dTD - redeposit) + (wb ? 0 : stateTax(plan, A, S.infl, stR, dTD) - stateTax(plan, A, S.infl, stR, dTD - redeposit)) : 0, toRoth = inWin ? (wb ? redeposit - cTax : redeposit) : 0;   // a TSP conversion has no withholding: the whole amount lands in Roth and the tax is paid from cash or other savings
    // federal tax on what comes out of TSP / IRA (the part not already paid out of a conversion), paid from taxable, then cash, then Roth
    const yInc = (g.taxableYield == null ? 0.02 : +g.taxableYield) * prev.taxable + (wb ? 0 : rc * prev.cash);   // dividends and interest the taxable accounts pay each year, plus interest on cash (both taxed every year)
    const wTax = wb || !(salGross > 0) ? 0 : (() => { const b0 = baseOrdinary(plan, { bPen, bSupp, bSS, jPen, jSS, salary: salNet, wages: salGross }) + dTD - (inWin ? redeposit : 0); return federalTax(plan, A, S.infl, b0) - federalTax(plan, A, S.infl, Math.max(0, b0 - salGross)) + ((g.stateTaxRate == null ? 0.047 : +g.stateTaxRate) + 0.141) * salGross; })();   // tax on side income nobody withheld: income tax, Missouri, and self-employment tax
    const bOrd = wb || g.taxDraws === false ? 0 : baseOrdinary(plan, { bPen, bSupp, bSS, jPen, jSS, salary: salNet, wages: salGross }), oTax = wb || g.taxDraws === false ? 0 : Math.max(0, federalTax(plan, A, S.infl, bOrd + dTD - (inWin ? redeposit : 0), 0.4 * dTax + yInc) - federalTax(plan, A, S.infl, bOrd)) + (wb || g.taxDraws === false ? 0 : stateTax(plan, A, S.infl, stR, dTD - (inWin ? redeposit : 0) + yInc)) + wTax;   // includes tax on the growth part of taxable-account sales, and Missouri tax
    const c0 = prev.cash * (1 + rc) - dCash, t0 = prev.taxable * (1 + retT) - dTax + surplus + (inWin ? 0 : redeposit), r0 = prev.roth * (1 + retR) + cRoth - dRoth + toRoth;
    // taxes are paid from cash and taxable accounts in the order you chose (the old workbook: taxable, then cash), then Roth, then TSP / IRA; the tax on a conversion is paid the same way
    const oPay = oTax + (wb ? 0 : cTax), payFrom = wb ? ['taxable', 'cash'] : order.filter(k => k === 'cash' || k === 'taxable'), pay = { taxable: 0, cash: 0 }, bl = { taxable: t0, cash: c0 }; let owed = oPay;
    for (const k of payFrom) { const x = Math.min(owed, Math.max(0, bl[k])); pay[k] = x; owed -= x; }
    const pT = pay.taxable, pC = pay.cash, pR = Math.min(owed, Math.max(0, r0)), taxLeft = owed - pR;
    const tg = 1 - 0.24, taxX = taxLeft > 0 ? Math.min(Math.max(0, avail.taxdef - dTD), taxLeft / tg) : 0, unpaid = Math.max(0, taxLeft - taxX * tg);   // if cash, taxable and Roth are used up, the tax is paid out of TSP / IRA (grossed up)

    const extra = dTD + taxX - rmd, roomB = gB - rmdB, roomJ = gJ - rmdJ, roomT = roomB + roomJ;   // beyond the minimums, draw from both pro rata
    const tdB = Math.max(0, gB - rmdB - (roomT > 0 ? extra * roomB / roomT : 0)), tdJ = Math.max(0, gJ - rmdJ - (roomT > 0 ? extra * roomJ / roomT : 0));
    const ov = k => act[k] != null && act[k] !== '' ? Number(act[k]) : null;
    const cash = ov('cash') ?? (c0 - pC);
    const taxable = ov('taxable') ?? (t0 - pT);
    const taxdefOv = ov('taxdef'), taxdef = taxdefOv ?? (tdB + tdJ), sc = taxdefOv != null && tdB + tdJ > 0 ? taxdefOv / (tdB + tdJ) : 1;
    const roth = ov('roth') ?? (r0 - pR);
    rows.push({ magi: wb ? 0 : bOrd + dTD + 0.4 * dTax + yInc, irmaa: irmPaid, year: A, bAge, jAge, ret, rmdB, rmdJ, tdB: tdB * sc, tdJ: tdJ * sc, rmdAgeB, rmdAgeJ, conv: toRoth, convTax: cTax, drawTax: oTax, bPen, bSupp, bSS, jPen, jSS, salary: sal, saved: cRoth + cTdB + cTdJ, income, living, travel, medB, planned, totalExp, gap, surplus, rmd,
      dCash, dTax, dTD: dTD + taxX, dRoth, cash, taxable, taxdef, roth, total: cash + taxable + taxdef + roth, unfunded: Math.max(0, gap - dCash - dTax - dTD - dRoth + (wb || !inWin ? 0 : redeposit)) + unpaid, bAlive: bAl, jAlive: jAl });
    prev = { cash, taxable, taxdef, roth, tdB: tdB * sc, tdJ: tdJ * sc };
  }
  return rows;
}

export function summary(plan, rows) {
  const start = sum(Object.values(startBalances(plan))), last = rows[rows.length - 1];
  const firstShort = rows.find(r => r.unfunded > 0.5);
  return { start, ending: last.total, min: Math.min(...rows.map(r => r.total)), endYear: last.year,
    outcome: firstShort ? 'Runs short in ' + firstShort.year : (last.total >= start ? 'Never depletes — grows' : 'Never depletes — declines'),
    guaranteed: sum(rows.map(r => r.income)), expenses: sum(rows.map(r => r.totalExp)), draws: sum(rows.map(r => r.gap)), rmds: sum(rows.map(r => r.rmd)) };
}

// ---- Social Security optimizer ----
export function ssOptimizer(p, fra) {
  const at62 = p.ssGross, mEarly = (fra - 62) * 12;
  const red = Math.min(36, mEarly) * (5 / 9) / 100 + Math.max(0, mEarly - 36) * (5 / 12) / 100;
  const atFra = Number(p.ssFra) || at62 / (1 - red), at70 = Number(p.ss70) || atFra * (1 + 0.08 * (70 - fra));
  const opt = (age, m) => ({ age, monthly: m, annual: m * 12, by85: m * 12 * (85 - age), by90: m * 12 * (90 - age) });
  return { fra, monthsEarly: mEarly, reduction: red, atFra, at70, options: [opt(62, at62), opt(fra, atFra), opt(70, at70)],
    breakevenFra: (atFra * fra - at62 * 62) / (atFra - at62), breakeven70: (at70 * 70 - at62 * 62) / (at70 - at62) };
}

// ---- Roth conversion window ----
export function rothWindow(plan) {
  const g = plan.global, B = plan.brett, J = plan.julie, S = scenarioOf(plan), bY = d(B.dob).y, jY = d(J.dob).y;
  const bRet = d(B.retDate).y, jRet = d(J.retDate).y, suppEnd = d(B.suppEnd).y, bSS = d(B.ssStart).y;
  const first = Math.max(bRet, jRet) + 1, last = Math.min(bY + rmdAgeOf(B), jY + rmdAgeOf(J)) - 1, rows = [];
  for (let A = first; A <= last; A++) {
    const gross = B.grossPension * 12 * (1 + S.cola) ** (A - bRet) + J.grossPension * 12 * (1 + S.cola) ** (A - jRet) + (A < suppEnd ? B.suppGross * 12 : 0)
      + 0.85 * J.ssGross * 12 * (1 + S.infl) ** (A - jRet) + 0.85 * (A >= bSS ? B.ssGross * 12 * (1 + S.infl) ** (A - bSS) : 0);
    const std = g.stdDed * (1 + S.infl) ** (A - g.startYear), taxable = Math.max(0, gross - std), top = g.bracketTop * (1 + S.infl) ** (A - g.startYear);
    rows.push({ year: A, bAge: A - bY, jAge: A - jY, gross, std, taxable, top, headroom: Math.max(0, top - taxable) });
  }
  return { rows, total: sum(rows.map(r => r.headroom)) };
}
