(function (root) {
  'use strict';
  var RAMP = [35, 45, 55, 65, 70, 75, 80, 85, 90, 95, 100, 100];
  var RESERVE_EXTRA = 500;
  var FIELDS = [
    ['price', 'سعر بيع الكوب (جنيه)', 25, 1, 500, 'g1'],
    ['cups', 'عدد الأكواب يوميًا', 60, 1, 250, 'g1'],
    ['days', 'أيام التشغيل شهريًا', 26, 1, 31, 'g1'],
    ['kg', 'سعر كيلو البن (جنيه)', 930, 50, 10000, 'g2'],
    ['dose', 'جرعة البن للكوب (جرام)', 10, 1, 50, 'g2'],
    ['cup', 'كوب وغطاء وأدوات (جنيه/كوب)', 1.5, 0, 50, 'g2'],
    ['milk', 'حليب وسكر وإضافات (جنيه/كوب)', 1, 0, 50, 'g2'],
    ['gallon', 'سعر جالون مياه 19 لتر (جنيه)', 103.95, 0, 2000, 'g2'],
    ['liters', 'لتر مياه للكوب (شامل الغسيل)', 0.2, 0, 5, 'g2'],
    ['waste', 'نسبة الهالك والتالف من الخامات (%)', 5, 0, 50, 'g2'],
    ['fee', 'رسوم الدفع الإلكتروني (% من المبيعات)', 1.5, 0, 10, 'g2'],
    ['rent', 'مقابل الموقع (جنيه/شهر)', 2000, 0, 200000, 'g3'],
    ['worker', 'عامل جزئي (جنيه/شهر)', 3000, 0, 200000, 'g3'],
    ['maint', 'صيانة وقطع غيار (جنيه/شهر)', 800, 0, 100000, 'g3'],
    ['kwh', 'استهلاك الكهرباء (ك.و.س/شهر)', 150, 0, 5000, 'g3'],
    ['tariff', 'سعر الكيلووات ساعة (جنيه)', 2.16, 0, 20, 'g3'],
    ['elecfee', 'رسم الكهرباء الشهري (جنيه)', 30, 0, 1000, 'g3'],
    ['misc', 'مصروفات متنوعة (جنيه/شهر)', 400, 0, 100000, 'g3'],
    ['marketing', 'تسويق ولافتات (جنيه/شهر)', 1000, 0, 100000, 'g3'],
    ['insurance', 'تأمين وأعطال خارج الضمان (جنيه/شهر)', 500, 0, 100000, 'g3'],
    ['filters', 'فلاتر مياه (جنيه/شهر)', 350, 0, 100000, 'g3'],
    ['machine', 'سعر الماكينة (جنيه)', 185000, 1000, 5000000, 'g4'],
    ['pay', 'وحدة دفع (جنيه)', 15000, 0, 1000000, 'g4'],
    ['install', 'توصيل وتركيب (جنيه)', 2000, 0, 1000000, 'g4'],
    ['license', 'ترخيص وتجهيز (جنيه)', 3000, 0, 1000000, 'g4'],
    ['stock', 'مخزون أول (جنيه)', 5000, 0, 1000000, 'g4']
  ];
  function validate(v) {
    var errs = [];
    FIELDS.forEach(function (f) {
      var x = v[f[0]];
      if (typeof x !== 'number' || !isFinite(x)) { errs.push(f[1] + ': اكتب رقمًا.'); return; }
      if (x < f[3] || x > f[4]) errs.push(f[1] + ': القيمة بين ' + f[3] + ' و ' + f[4] + '.');
    });
    return errs;
  }
  function calc(v) {
    var raw = v.kg / 1000 * v.dose + v.cup + v.milk;
    var wasteCost = raw * v.waste / 100;
    var water = v.gallon / 19 * v.liters;
    var feeCup = v.fee / 100 * v.price;
    var varCup = raw + wasteCost + water + feeCup;
    var sold = v.cups * v.days;
    var revenue = v.price * sold;
    var variable = varCup * sold;
    var elec = v.kwh * v.tariff + v.elecfee;
    var fixed = v.rent + v.worker + v.maint + elec + v.misc + v.marketing + v.insurance + v.filters;
    var surplus = revenue - variable - fixed;
    var capex = v.machine + v.pay + v.install + v.license;
    var unit = v.price - varCup;
    var path = [];
    var cum = 0, minCum = 0;
    for (var m = 1; m <= 12; m++) {
      var f = RAMP[m - 1] / 100;
      var s = unit * sold * f - fixed;
      path.push(s);
      cum += s;
      if (cum < minCum) minCum = cum;
    }
    var maxDeficit = -minCum;
    var reserve = Math.max(maxDeficit, 2 * fixed + RESERVE_EXTRA);
    var funding = capex + v.stock + reserve;
    function payback(initial) {
      var c = -initial;
      for (var i = 0; i < path.length; i++) { c += path[i]; if (c >= 0) return i + 1; }
      if (surplus > 0) {
        var need = Math.ceil(-c / surplus - 1e-9);
        if (12 + need <= 120) return 12 + need;
      }
      return null;
    }
    var dep = (v.machine + v.pay + v.install + v.license) / 60;
    return {
      raw: raw, wasteCost: wasteCost, water: water, feeCup: feeCup,
      varCup: varCup, revenue: revenue, variable: variable, elec: elec, fixed: fixed,
      surplus: surplus, capex: capex, maxDeficit: maxDeficit, reserve: reserve, funding: funding,
      path: path,
      paybackCapex: payback(capex),
      paybackFunding: payback(funding),
      breakeven: unit > 0 ? Math.ceil(fixed / unit / v.days - 1e-9) : null,
      unit: unit, depreciation: dep, afterDep: surplus - dep,
      ramp: RAMP
    };
  }
  function surplusAt(v, cups) { var c = {}; for (var k in v) c[k] = v[k]; c.cups = cups; return calc(c).surplus; }
  var api = { FIELDS: FIELDS, RAMP: RAMP, validate: validate, calc: calc, surplusAt: surplusAt };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CoffeeCalc = api;
})(this);
