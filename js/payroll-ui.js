(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var fmt0 = function (n) { return Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 }); };
  var pct = function (r) { return (Math.round(r * 10000) / 100) + '%'; };
  var rules = null, current = null;
  var MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  function dAr(iso) { var a = iso.split('-'); return Number(a[2]) + ' ' + MONTHS[Number(a[1]) - 1] + ' ' + a[0]; }

  function row(cells, head) {
    var tag = head ? 'th' : 'td';
    return '<tr>' + cells.map(function (c, i) { return '<' + tag + (i > 0 ? ' class="n"' : '') + '>' + c + '</' + tag + '>'; }).join('') + '</tr>';
  }
  function readNum(id) {
    var v = $(id).value.trim();
    if (v === '') return { empty: true };
    var n = Number(v);
    if (!isFinite(n) || n < 0) return { bad: true };
    return { value: n };
  }

  function render() {
    if (current && current.years) { var sel=$('prYear'); var k=sel?sel.value:Object.keys(current.years).sort().pop(); rules = current.years[k]; }
    if (!rules) return;
    var err = $('prErr'); err.textContent = '';
    var g = readNum('prGross'), w = readNum('prInsured'), o = readNum('prInsOverride');
    if (g.bad || w.bad || o.bad) { err.textContent = 'أدخل أرقامًا موجبة فقط.'; $('prOut').hidden = true; return; }
    if (g.empty || g.value === 0) { $('prOut').hidden = true; return; }
    if (g.value > 100000000) { err.textContent = 'الرقم كبير جدًا، تحقق من المرتب.'; $('prOut').hidden = true; return; }
    var r = PayrollCore.compute(rules, { grossMonthly: g.value, insuredMonthly: w.empty ? undefined : w.value, insuranceOverrideMonthly: o.empty ? undefined : o.value });
    $('prOut').hidden = false;
    $('prNet').textContent = fmt(r.netMonthly) + ' جنيه';
    var s = '';
    s += row(['البند', 'شهريًا', 'سنويًا'], true);
    s += row(['المرتب الإجمالي', fmt(r.grossMonthly), fmt(r.grossAnnual)]);
    s += row(['حصة العامل في التأمينات' + (o.empty ? '' : ' (كما أدخلتها)'), fmt(r.insuranceMonthly), fmt(r.insuranceAnnual)]);
    s += row(['حصة صاحب العمل في التأمينات (على جهة العمل، للعلم)', fmt(r.employerInsuranceMonthly), fmt(r.employerInsuranceMonthly * 12)]);
    s += row(['ضريبة كسب العمل', fmt(r.taxMonthly), fmt(r.taxAnnual)]);
    s += row(['صافي المرتب', fmt(r.netMonthly), fmt(r.netMonthly * 12)]);
    $('prSummary').innerHTML = s;
    var b = row(['الشريحة (من صافي الدخل)', 'المعدل', 'الضريبة'], true);
    b += row(['الإعفاء الشخصي', '', fmt0(r.exemption)]);
    b += row(['صافي الدخل الخاضع بعد التقريب', '', fmt0(r.netIncomeAnnual)]);
    r.parts.forEach(function (p) { b += row(['من ' + fmt0(p.from) + ' إلى ' + fmt0(p.to), pct(p.rate), fmt(p.amount)]); });
    if (!r.parts.length) b += row(['لا توجد ضريبة مستحقة', '', '0.00']);
    $('prBands').innerHTML = b;
    var cl = $('prCliff'); cl.hidden = true;
    if (r.netIncomeAnnual > 600000) {
      cl.hidden = false;
      cl.textContent = 'تنبيه: صافي الدخل السنوي هنا أعلى من 600,000 جنيه، وفي هذه المستويات ينص القانون على جدول شرائح مختلف يُسقط الشرائح الأدنى تدريجيًا، لذلك قد ترى فرقًا كبيرًا في الضريبة عند عبور 600 ألف أو 700 ألف أو 800 ألف أو 900 ألف أو 1.2 مليون جنيه.';
    }
  }

  var wired = false;
  function init(r) {
    rules = r;
    var si = r.social_insurance, it = r.income_tax;
    $('prBadge').textContent = r.label_ar;
    $('prRatePct').textContent = pct(si.employee_rate);
    $('prMin').textContent = fmt0(si.insurable_wage_min_monthly);
    $('prMax').textContent = fmt0(si.insurable_wage_max_monthly);
    if ($('prEmployerPct')) $('prEmployerPct').textContent = pct(si.employer_rate);
    if ($('prEmployerNote')) $('prEmployerNote').textContent = si.employer_rate_note_ar || '';
    if ($('prTotalPct') && si.total_rate) $('prTotalPct').textContent = pct(si.total_rate);
    $('prExempt').textContent = fmt0(it.personal_exemption_annual);
    $('prNotIncl').textContent = 'غير محسوب هنا: ' + r.not_included.join('، ') + '.';
    var src = it.sources.concat(si.sources).map(function (s) {
      var a = document.createElement('a'); a.href = s.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = s.title;
      var li = document.createElement('li'); li.appendChild(a); return li;
    });
    var ul = $('prSources'); ul.innerHTML = ''; src.forEach(function (li) { ul.appendChild(li); });
    $('prUpdated').textContent = 'الأرقام سارية من ' + dAr(r.effective_from) + ' إلى ' + dAr(r.effective_to) + '.';
    if (!wired) { ['prGross', 'prInsured', 'prInsOverride'].forEach(function (id) { $(id).addEventListener('input', render); }); wired = true; }
    render();
  }

  function boot(data) {
    if (data && data.years) {
      var keys = Object.keys(data.years).sort();
      var wanted = String(data.default_year || keys[keys.length - 1]);
      var def = wanted;
      var missing = !data.years[def];
      if (missing) def = keys[keys.length - 1];
      var sel = $('prYear');
      if (sel) {
        sel.innerHTML = '';
        Object.keys(data.years).sort().forEach(function (y) {
          var o = document.createElement('option'); o.value = y; o.textContent = data.years[y].label_ar || y; sel.appendChild(o);
        });
        sel.value = def;
        sel.addEventListener('change', function () {
          init(data.years[sel.value]);
        });
      }
      current = data;
      init(data.years[def]);
      if (missing && $('prUpdated')) { $('prUpdated').textContent += ' الأرقام المطلوبة (' + wanted + ') غير موجودة في ملف القواعد، فتستخدم الحاسبة ' + data.years[def].label_ar + '.'; }
      return;
    }
    current = { years: { 'x': data } };
    init(data);
  }

  fetch('assets/payroll/tax-rules.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(boot).catch(function () {
    $('prErr').textContent = 'تعذر تحميل جدول القواعد. أعد تحميل الصفحة.';
  });
})();
