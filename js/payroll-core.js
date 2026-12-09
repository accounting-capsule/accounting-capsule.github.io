/* Egypt payroll core: pure functions, rules come from assets/payroll/tax-rules.json */
(function (root) {
  'use strict';
  function r2(x) { return Math.round((x + Number.EPSILON) * 100) / 100; }
  function bp(r) { return Math.round(r * 10000); }
  function cents(x) { return Math.round(x * 100); }
  function halfUpDiv(a, b) { return Math.floor((2 * a + b) / (2 * b)); }
  function num(x) { x = Number(x); return isFinite(x) && x > 0 ? x : 0; }

  function pickBrackets(rules, net) {
    var bands = rules.income_tax.bands_by_income_level;
    for (var i = 0; i < bands.length; i++) {
      var b = bands[i];
      if (net > b.net_income_over && (b.net_income_up_to === null || net <= b.net_income_up_to)) return b;
    }
    return bands[0];
  }

  /* annual tax on annual net income (already after exemption and insurance, already rounded) */
  function taxOnNet(rules, net) {
    if (net <= 0) return { tax: 0, parts: [] };
    var band = pickBrackets(rules, net), prev = 0, tax = 0, parts = [];
    for (var i = 0; i < band.brackets.length; i++) {
      var cap = band.brackets[i][0], rate = band.brackets[i][1];
      var upper = cap === null ? net : Math.min(net, cap);
      var slice = upper - prev;
      if (slice > 0) { var t = (slice * bp(rate)) / 10000; tax += t; parts.push({ from: prev, to: upper, rate: rate, amount: t }); }
      if (cap === null || net <= cap) break;
      prev = cap;
    }
    return { tax: tax, parts: parts };
  }

  function insurance(rules, insuredMonthly) {
    var si = rules.social_insurance;
    var w = num(insuredMonthly);
    if (w === 0) return { wage: 0, employee: 0 };
    w = Math.min(Math.max(w, si.insurable_wage_min_monthly), si.insurable_wage_max_monthly);
    return { wage: w, employee: halfUpDiv(cents(w) * bp(si.employee_rate), 10000) / 100 };
  }

  function employerInsurance(rules, insuredMonthly) {
    var si = rules.social_insurance;
    var w = num(insuredMonthly);
    if (w === 0) return { wage: 0, employer: 0 };
    w = Math.min(Math.max(w, si.insurable_wage_min_monthly), si.insurable_wage_max_monthly);
    return { wage: w, employer: halfUpDiv(cents(w) * bp(si.employer_rate), 10000) / 100 };
  }

  /* opts: {grossMonthly, insuredMonthly?, insuranceOverrideMonthly?} */
  function compute(rules, opts) {
    var gross = num(opts.grossMonthly);
    var insuredIn = (opts.insuredMonthly === undefined || opts.insuredMonthly === '' || opts.insuredMonthly === null) ? Math.min(gross, rules.social_insurance.insurable_wage_max_monthly) : num(opts.insuredMonthly);
    var ins = insurance(rules, gross > 0 ? insuredIn : 0);
    var insMonthly = ins.employee;
    if (opts.insuranceOverrideMonthly !== undefined && opts.insuranceOverrideMonthly !== '' && opts.insuranceOverrideMonthly !== null) insMonthly = r2(num(opts.insuranceOverrideMonthly));
    var grossAnnual = r2(gross * 12);
    var insAnnual = r2(insMonthly * 12);
    var exemption = gross > 0 ? rules.income_tax.personal_exemption_annual : 0;
    var rawNet = grossAnnual - insAnnual - exemption;
    var step = rules.income_tax.rounding_step_down;
    var net = rawNet > 0 ? Math.floor(rawNet / step + 1e-9) * step : 0;
    var t = taxOnNet(rules, net);
    var taxAnnual = r2(t.tax), taxMonthly = halfUpDiv(cents(taxAnnual), 12) / 100;
    return {
      grossMonthly: r2(gross), insuredWage: ins.wage, insuranceMonthly: insMonthly,
      employerInsuranceMonthly: gross > 0 ? employerInsurance(rules, gross > 0 ? insuredIn : 0).employer : 0,
      grossAnnual: grossAnnual, insuranceAnnual: insAnnual, exemption: exemption,
      netIncomeAnnual: net, taxAnnual: taxAnnual, taxMonthly: taxMonthly, parts: t.parts,
      netMonthly: (cents(gross) - cents(insMonthly) - cents(taxMonthly)) / 100,
      effectiveRate: grossAnnual > 0 ? taxAnnual / grossAnnual : 0
    };
  }

  var api = { compute: compute, taxOnNet: taxOnNet, insurance: insurance, employerInsurance: employerInsurance, r2: r2 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PayrollCore = api;
})(typeof self !== 'undefined' ? self : this);
