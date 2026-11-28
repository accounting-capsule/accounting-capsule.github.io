/* CV builder core: normalisation, name transliteration, document model, HTML and DOCX output. No network, no dependencies. */
(function (root) {
  'use strict';
  const D = root.CVData || (typeof require !== 'undefined' ? require('./cv-data.js') : null);
  const C = {};

  const toWestern = s => String(s == null ? '' : s).replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[\u06F0-\u06F9]/g, d => d.charCodeAt(0) - 0x6F0);
  const clean = s => toWestern(s).replace(/[\u200e\u200f\u202a-\u202e]/g, '').replace(/\s+/g, ' ').trim();
  const hasArabic = s => /[\u0600-\u06FF]/.test(s || '');
  const ix = (v, n) => { if (v === '' || v === null || v === undefined) return -1; const k = Number(v); return Number.isInteger(k) && k >= 0 && k < n ? k : -1; };
  const cleanML = s => toWestern(s).replace(/[\u200e\u200f\u202a-\u202e]/g, '').replace(/\r/g, '').split('\n').map(l => l.replace(/[ \t]+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  C.ix = ix;
  C.toWestern = toWestern; C.clean = clean; C.hasArabic = hasArabic;

  // ---- Arabic name -> English (dictionary first, letter fallback, always editable) ----
  const norm = w => w.replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ة/g, 'ة').trim();
  const nameKey = w => norm(w).replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  const NAMES = {};
  Object.keys(D.names).forEach(k => { NAMES[nameKey(k)] = D.names[k]; });
  const LETTERS = {'ا':'a','أ':'a','إ':'e','آ':'a','ب':'b','ت':'t','ث':'th','ج':'g','ح':'h','خ':'kh','د':'d','ذ':'z','ر':'r','ز':'z','س':'s','ش':'sh','ص':'s','ض':'d','ط':'t','ظ':'z','ع':'a','غ':'gh','ف':'f','ق':'k','ك':'k','ل':'l','م':'m','ن':'n','ه':'h','ة':'a','و':'o','ي':'y','ى':'a','ء':'a','ؤ':'o','ئ':'e'};
  function translitWord(w) {
    const n = norm(w);
    if (NAMES[nameKey(n)]) return NAMES[nameKey(n)];
    // Al- prefix
    if (/^ال/.test(n) && n.length > 3) { const rest = translitWord(n.slice(2)); return 'El-' + rest; }
    let out = '';
    for (const ch of n) out += LETTERS[ch] !== undefined ? LETTERS[ch] : (/[A-Za-z0-9\-']/.test(ch) ? ch : '');
    return out.charAt(0).toUpperCase() + out.slice(1);
  }
  C.transliterateName = function (ar) {
    const words = clean(ar).split(' ').filter(Boolean);
    const out = [];
    for (let i = 0; i < words.length; i++) {
      let w = words[i];
      // join "عبد" + next word
      if (norm(w) === 'عبد' && words[i + 1]) {
        const joined = NAMES[nameKey('عبد' + words[i + 1])];
        if (joined) { out.push(joined); i++; continue; }
        out.push('Abd El-' + translitWord(words[i + 1].replace(/^ال/, ''))); i++; continue;
      }
      if (norm(w) === 'ابو' && words[i + 1]) { out.push('Abu ' + translitWord(words[i + 1])); i++; continue; }
      if (hasArabic(w)) out.push(translitWord(w)); else out.push(w);
    }
    return out.join(' ');
  };
  C.knownName = ar => {
    const words = clean(ar).split(' ').filter(Boolean);
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (!hasArabic(w)) continue;
      if (norm(w) === 'عبد' && words[i + 1]) { if (NAMES[nameKey('عبد' + words[i + 1])] || NAMES[nameKey(words[i + 1])]) { i++; continue; } return false; }
      if (norm(w) === 'ابو' && words[i + 1]) { if (NAMES[nameKey(words[i + 1])]) { i++; continue; } return false; }
      if (!NAMES[nameKey(w)]) return false;
    }
    return true;
  };

  // ---- exact dictionary lookup across lists ----
  const LISTS = ['degrees','majors','faculties','universities','grades','cities','nationalities','military','langs','levels','empTypes','titles','courses','bullets','activityBullets'];
  const IDX = {};
  LISTS.forEach(l => { IDX[l] = {}; D[l].forEach(([a, e]) => { IDX[l][norm(a)] = e; }); });
  ['technical','tools','soft'].forEach(k => { IDX['sk_' + k] = {}; D.skills[k].forEach(([a, e]) => { IDX['sk_' + k][norm(a)] = e; }); });
  C.lookup = function (list, ar) { const m = IDX[list]; return m ? (m[norm(clean(ar))] || '') : ''; };
  C.suggestEnglish = function (kind, ar) {
    ar = clean(ar); if (!ar) return '';
    if (!hasArabic(ar)) return ar;
    if (kind === 'name') return C.transliterateName(ar);
    const map = { univ: 'universities', faculty: 'faculties', major: 'majors', city: 'cities', title: 'titles', course: 'courses', nat: 'nationalities' };
    if (map[kind]) { const v = C.lookup(map[kind], ar); if (v) return v; }
    if (kind === 'major') { const v = C.lookup('majors', ar.replace(/^(قسم|تخصص)\s+/, '')); if (v) return v; }
    return '';
  };

  // ---- formatting helpers ----
  const monthLabel = (m, lang) => (m >= 1 && m <= 12) ? D.months[m - 1][lang === 'ar' ? 0 : 1] : '';
  function period(sm, sy, em, ey, current, lang) {
    const a = [monthLabel(+sm, lang), clean(sy)].filter(Boolean).join(' ');
    const b = current ? D.present[lang === 'ar' ? 0 : 1] : [monthLabel(+em, lang), clean(ey)].filter(Boolean).join(' ');
    return [a, b].filter(Boolean).join(' \u2013 ');
  }
  C.period = period;
  function fmtPhone(p, lang) {
    p = toWestern(p).replace(/[^\d+]/g, '').replace(/^00/, '+');
    if (lang === 'en') {
      let m = p.match(/^(?:\+?20)?0?(1[0125]\d{8})$/);
      if (m) return '+20 ' + m[1].slice(0, 2) + ' ' + m[1].slice(2, 6) + ' ' + m[1].slice(6);
    }
    return p;
  }
  C.fmtPhone = fmtPhone;
  const pick = (o, base, lang, issues, label, ml) => {
    const cl = ml ? cleanML : clean;
    const ar = cl(o[base + 'Ar']), en = cl(o[base + 'En']);
    const want = lang === 'ar' ? ar : en, other = lang === 'ar' ? en : ar;
    if (want) return want;
    if (other) { if (issues && label) issues.push({ lang, label, text: other }); return other; }
    return '';
  };

  // ---- document model ----
  C.buildDoc = function (d, lang) {
    const issues = [];
    const L = lang === 'ar' ? 0 : 1;
    const P = d.p || {};
    const doc = { lang, dir: lang === 'ar' ? 'rtl' : 'ltr', name: pick(P, 'name', lang, issues, 'الاسم'), title: pick(P, 'title', lang, issues, 'المسمى'), contact: [], sections: [], issues };
    const add = (v) => { if (v) doc.contact.push(v); };
    add(fmtPhone(P.phone || '', lang));
    add(clean(P.email));
    add(pick(P, 'city', lang, issues, 'العنوان'));
    add(clean(P.linkedin).replace(/^https?:\/\/(www\.)?/, ''));
    const personal = [];
    if (clean(P.dob)) personal.push([D.labels.dob[L], clean(P.dob)]);
    if (ix(P.military, D.military.length) >= 0) personal.push([D.labels.military[L], D.military[+P.military][L]]);
    const nat = pick(P, 'nat', lang, issues, 'الجنسية'); if (nat) personal.push([D.labels.nationality[L], nat]);
    const sec = (key, items) => { if (items && items.length) doc.sections.push({ key, title: D.sections[key][L], items }); };
    const summary = pick(d, 'summary', lang, issues, 'النبذة', true);
    sec('summary', summary ? [{ kind: 'para', text: summary }] : []);
    sec('education', (d.edu || []).filter(e => clean(e.univAr) || clean(e.univEn) || clean(e.majorAr) || clean(e.majorEn) || clean(e.facultyAr) || clean(e.facultyEn)).map(e => {
      const deg = ix(e.degree, D.degrees.length) >= 0 ? D.degrees[+e.degree][L] : '';
      const major = pick(e, 'major', lang, issues, 'التخصص'), fac = pick(e, 'faculty', lang, issues, 'الكلية');
      const head = [deg, major].filter(Boolean).join(lang === 'ar' ? ' - ' : ', ');
      const lines = [];
      const gr = ix(e.grade, D.grades.length) >= 0 ? D.grades[+e.grade][L] : '';
      const gp = clean(e.gpa);
      if (gr && gp) lines.push(D.labels.gpa[L] + ': ' + gr + ' | ' + D.labels.gpaScore[L] + ': ' + gp);
      else if (gr) lines.push(D.labels.gpa[L] + ': ' + gr);
      else if (gp) lines.push(D.labels.gpaScore[L] + ': ' + gp);
      const pr = pick(e, 'project', lang, issues, 'مشروع التخرج'); if (pr) lines.push(D.labels.project[L] + ': ' + pr);
      return { kind: 'entry', head: head || fac, right: period('', e.startYear, '', e.endYear, false, lang).replace(/^ \u2013 /, ''), sub: [pick(e, 'univ', lang, issues, 'الجامعة'), head ? fac : ''].filter(Boolean).join(' \u2022 '), bullets: [], lines };
    }));
    sec('experience', (d.exp || []).filter(x => clean(x.titleAr) || clean(x.titleEn) || clean(x.orgAr) || clean(x.orgEn)).map(x => {
      const type = ix(x.type, D.empTypes.length) >= 0 ? D.empTypes[+x.type][L] : '';
      const org = pick(x, 'org', lang, issues, 'جهة العمل'), city = pick(x, 'city', lang, issues, 'مدينة العمل');
      const bl = (x.bullets || []).map(b => lang === 'ar' ? clean(b.ar) || (clean(b.en) && (issues.push({ lang, label: 'نقطة خبرة', text: clean(b.en) }), clean(b.en))) : clean(b.en) || (clean(b.ar) && (issues.push({ lang, label: 'نقطة خبرة', text: clean(b.ar) }), clean(b.ar)))).filter(Boolean);
      return { kind: 'entry', head: pick(x, 'title', lang, issues, 'المسمى الوظيفي'), right: period(x.sm, x.sy, x.em, x.ey, x.current, lang), sub: [org, city, type].filter(Boolean).join(' \u2022 '), bullets: bl, lines: [] };
    }));
    sec('training', (d.train || []).filter(t => clean(t.nameAr) || clean(t.nameEn)).map(t => ({ kind: 'entry', head: pick(t, 'name', lang, issues, 'اسم الدورة'), right: clean(t.year), sub: pick(t, 'org', lang, issues, 'جهة التدريب') + (clean(t.hours) ? (pick(t, 'org', lang) ? ' \u2022 ' : '') + clean(t.hours) + (lang === 'ar' ? ' ساعة' : ' hours') : ''), bullets: [], lines: [] })));
    const sk = [];
    [['technical', 'technical'], ['tools', 'tools'], ['soft', 'soft']].forEach(([k, lab]) => {
      const arr = ((d.skills || {})[k] || []).map(s => pick({ xAr: s.ar, xEn: s.en }, 'x', lang, issues, 'مهارة')).filter(Boolean);
      if (arr.length) sk.push({ kind: 'inline', label: D.labels[lab][L], text: arr.join(lang === 'ar' ? '، ' : ', ') });
    });
    sec('skills', sk);
    sec('languages', (d.langs || []).filter(l => ix(l.lang, D.langs.length) >= 0 || clean(l.otherAr) || clean(l.otherEn)).map(l => {
      const nm = ix(l.lang, D.langs.length) >= 0 ? D.langs[+l.lang][L] : pick(l, 'other', lang, issues, 'اللغة');
      const lv = ix(l.level, D.levels.length) >= 0 ? D.levels[+l.level][L] : '';
      return { kind: 'inline', label: nm, text: lv };
    }));
    sec('activities', (d.acts || []).filter(a => clean(a.titleAr) || clean(a.titleEn)).map(a => ({ kind: 'entry', head: pick(a, 'title', lang, issues, 'النشاط'), right: clean(a.year), sub: pick(a, 'org', lang, issues, 'الجهة'), bullets: [], lines: [] })));
    if (personal.length) sec('personal', personal.map(([k, v]) => ({ kind: 'inline', label: k, text: v })));
    return doc;
  };

  C.validate = function (d) {
    const errs = [];
    const P = d.p || {};
    if (!clean(P.nameAr) && !clean(P.nameEn)) errs.push('اكتب اسمك.');
    const em = clean(P.email);
    if (!em) errs.push('اكتب بريدك الإلكتروني.'); else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) errs.push('البريد الإلكتروني غير صحيح.');
    const ph = toWestern(P.phone || '').replace(/[^\d+]/g, '').replace(/^00/, '+');
    if (!ph) errs.push('اكتب رقم الهاتف.'); else if (!/^(\+?20|0)?1[0125]\d{8}$/.test(ph) && !/^\+\d{8,15}$/.test(ph)) errs.push('رقم الهاتف غير صحيح (موبايل مصري مثل 01012345678 أو رقم دولي يبدأ بـ +).');
    (d.edu || []).forEach((e, i) => {
      const s = +clean(e.startYear), n = +clean(e.endYear);
      if (clean(e.startYear) && !/^(19|20)\d{2}$/.test(clean(e.startYear))) errs.push('سنة بداية الدراسة غير صحيحة (تعليم ' + (i + 1) + ').');
      if (clean(e.endYear) && !/^(19|20)\d{2}$/.test(clean(e.endYear))) errs.push('سنة التخرج غير صحيحة (تعليم ' + (i + 1) + ').');
      if (s && n && n < s) errs.push('سنة التخرج قبل سنة البداية (تعليم ' + (i + 1) + ').');
      if (clean(e.gpa) && !(parseFloat(clean(e.gpa)) > 0 && parseFloat(clean(e.gpa)) <= 100)) errs.push('المعدل غير صحيح (تعليم ' + (i + 1) + ').');
    });
    (d.exp || []).forEach((x, i) => {
      const sy = +clean(x.sy), ey = +clean(x.ey), sm = +x.sm || 0, em = +x.em || 0;
      if (clean(x.sy) && !/^(19|20)\d{2}$/.test(clean(x.sy))) errs.push('سنة بداية الخبرة غير صحيحة (خبرة ' + (i + 1) + ').');
      if (!x.current && clean(x.ey) && !/^(19|20)\d{2}$/.test(clean(x.ey))) errs.push('سنة نهاية الخبرة غير صحيحة (خبرة ' + (i + 1) + ').');
      if (!x.current && clean(x.sy) && clean(x.ey) && (ey < sy || (ey === sy && sm && em && em < sm))) errs.push('نهاية الخبرة قبل بدايتها (خبرة ' + (i + 1) + ').');
    });
    return errs;
  };

  // ---- HTML ----
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  C.esc = esc;
  C.renderHTML = function (doc, opt) {
    opt = opt || {};
    const cls = 'cv cv-' + (opt.template || 'classic') + ' cv-' + doc.dir;
    let h = '<div class="' + cls + '" dir="' + doc.dir + '" lang="' + doc.lang + '" style="--cv-accent:' + esc(opt.accent || '#0b3d5c') + '">';
    h += '<header class="cv-head"><h1>' + esc(doc.name) + '</h1>' + (doc.title ? '<div class="cv-title">' + esc(doc.title) + '</div>' : '');
    h += '<div class="cv-contact">' + doc.contact.map(c => '<span dir="auto">' + esc(c) + '</span>').join('') + '</div></header>';
    doc.sections.forEach(s => {
      h += '<section class="cv-sec"><h2>' + esc(s.title) + '</h2>';
      s.items.forEach(it => {
        if (it.kind === 'para') h += '<p class="cv-p">' + esc(it.text).replace(/\n/g, '<br>') + '</p>';
        else if (it.kind === 'inline') h += '<div class="cv-inline"><b>' + esc(it.label) + (it.text ? ':' : '') + '</b> ' + esc(it.text) + '</div>';
        else {
          h += '<div class="cv-entry"><div class="cv-row"><b class="cv-h">' + esc(it.head) + '</b><span class="cv-r" dir="auto">' + esc(it.right) + '</span></div>';
          if (it.sub) h += '<div class="cv-sub">' + esc(it.sub) + '</div>';
          (it.lines || []).forEach(l => h += '<div class="cv-line">' + esc(l) + '</div>');
          if (it.bullets.length) h += '<ul>' + it.bullets.map(b => '<li>' + esc(b) + '</li>').join('') + '</ul>';
          h += '</div>';
        }
      });
      h += '</section>';
    });
    return h + '</div>';
  };

  // ---- DOCX (hand-built zip, stored, no compression) ----
  const te = typeof TextEncoder !== 'undefined' ? new TextEncoder() : new (require('util').TextEncoder)();
  let crcT = null;
  function crc32(b) { if (!crcT) { crcT = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; } } let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    const parts = [], cen = []; let off = 0;
    const u16 = v => [v & 255, (v >> 8) & 255], u32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    files.forEach(f => {
      const name = te.encode(f.name), data = typeof f.data === 'string' ? te.encode(f.data) : f.data, crc = crc32(data);
      const lh = new Uint8Array([0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0)]);
      parts.push(lh, name, data);
      cen.push({ name, crc, size: data.length, off });
      off += lh.length + name.length + data.length;
    });
    let cl = 0;
    cen.forEach(c => { const h = new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c.crc), ...u32(c.size), ...u32(c.size), ...u16(c.name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(c.off)]); parts.push(h, c.name); cl += h.length + c.name.length; });
    parts.push(new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u16(cen.length), ...u16(cen.length), ...u32(cl), ...u32(off), 0, 0]));
    let tot = 0; parts.forEach(p => tot += p.length); const out = new Uint8Array(tot); let o = 0; parts.forEach(p => { out.set(p, o); o += p.length; }); return out;
  }
  C.zip = zip; C.crc32 = crc32;
  const x = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '');
  function runs(text, o) {
    // split into Arabic / non-Arabic runs so Word applies the right direction and font
    o = o || {};
    const segs = String(text).match(/[\u0600-\u06FF]+(?:[ \u060C\u061B\u061F\-]+[\u0600-\u06FF]+)*|[^\u0600-\u06FF]+/g) || [];
    return segs.map(s => {
      const ar = /[\u0600-\u06FF]/.test(s);
      if (!ar) s = s.replace(/[A-Za-z0-9][A-Za-z0-9+#.\/&\-]*/g, m => '\u200E' + m + '\u200E');
      return '<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Arial"/>' + (o.b ? '<w:b/><w:bCs/>' : '') + (o.color ? '<w:color w:val="' + o.color + '"/>' : '') + '<w:sz w:val="' + (o.sz || 21) + '"/><w:szCs w:val="' + (o.sz || 21) + '"/>' + (ar ? '<w:rtl/><w:lang w:bidi="ar-EG"/>' : '<w:lang w:val="en-US"/>') + '</w:rPr><w:t xml:space="preserve">' + x(s) + '</w:t></w:r>';
    }).join('');
  }
  // digits-only text in an RTL paragraph (phone, year ranges) needs a leading LRM so Word/LibreOffice keep the written order
  const ltr = t => (t && !/[\u0600-\u06FF]/.test(t)) ? '\u200E' + t : t;
  function para(text, o) {
    o = o || {};
    const bidi = o.rtl ? '<w:bidi/>' : '';
    const jc = o.center ? '<w:jc w:val="center"/>' : '';
    const num = o.bullet ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : '';
    const bdr = o.rule ? '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="' + (o.color || '0B3D5C') + '"/></w:pBdr>' : '';
    const keep = o.keep ? '<w:keepNext/>' : '';
    const tabs = o.tabRight ? '<w:tabs><w:tab w:val="right" w:pos="' + o.tabRight + '"/></w:tabs>' : '';
    return '<w:p><w:pPr>' + keep + num + bdr + tabs + bidi + '<w:spacing w:before="' + (o.before || 0) + '" w:after="' + (o.after || 40) + '"/>' + jc + '</w:pPr>' + (o.rawRuns || runs(text, o)) + '</w:p>';
  }
  C.docxFor = function (doc, opt) {
    opt = opt || {};
    const rtl = doc.dir === 'rtl';
    const color = (opt.accent || '#0b3d5c').replace('#', '').toUpperCase();
    const W = 9906; // text width in twips (A4 minus margins)
    let b = '';
    b += para(doc.name, { b: 1, sz: 40, center: true, rtl, color, after: 40 });
    if (doc.title) b += para(doc.title, { sz: 24, center: true, rtl, after: 40 });
    if (doc.contact.length) b += para('', { sz: 19, center: true, rtl, after: 120, rawRuns: doc.contact.map(t => runs(ltr(t), { sz: 19 })).join(runs('  |  ', { sz: 19 })) });
    doc.sections.forEach(s => {
      b += para(s.title, { b: 1, sz: 24, rule: 1, rtl, color, before: 160, after: 80, keep: 1 });
      s.items.forEach(it => {
        if (it.kind === 'para') String(it.text).split('\n').forEach(t => { b += para(t, { rtl }); });
        else if (it.kind === 'inline') b += para('', { rtl, rawRuns: runs(it.label + (it.text ? ': ' : ''), { b: 1 }) + runs(it.text) });
        else {
          const left = runs(it.head, { b: 1 }) + '<w:r><w:tab/></w:r>' + runs(ltr(it.right || ''));
          b += para('', { rtl, rawRuns: left, tabRight: W, before: 60, after: 0, keep: 1 });
          if (it.sub) b += para(it.sub, { rtl, color: '444444', after: 20, keep: (it.lines && it.lines.length) || it.bullets.length ? 1 : 0 });
          (it.lines || []).forEach(l => b += para(l, { rtl, after: 20, keep: it.bullets.length ? 1 : 0 }));
          it.bullets.forEach(t => b += para(t, { rtl, bullet: 1, after: 20 }));
        }
      });
    });
    const sect = '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="1000" w:bottom="1000" w:left="1000" w:header="500" w:footer="500" w:gutter="0"/>' + (rtl ? '<w:bidi/>' : '') + '</w:sectPr>';
    const ns = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
    const document = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + ns + '><w:body>' + b + sect + '</w:body></w:document>';
    const numbering = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering ' + ns + '><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="\u2022"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="360" w:hanging="260"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>';
    const styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ' + ns + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Arial"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:lang w:val="en-US" w:bidi="ar-EG"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>';
    return zip([
      { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/></Types>' },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' },
      { name: 'word/_rels/document.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/></Relationships>' },
      { name: 'word/document.xml', data: document }, { name: 'word/styles.xml', data: styles }, { name: 'word/numbering.xml', data: numbering }, { name: 'word/settings.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings ' + ns + '><w:defaultTabStop w:val="720"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>' }
    ]);
  };

  // ---- sample for tests ----
  C.sample = function () {
    return { p: { nameAr: 'محمد أحمد عبد الرحمن', nameEn: 'Mohamed Ahmed Abdelrahman', titleAr: 'محاسب مبتدئ', titleEn: 'Junior Accountant', phone: '٠١٠١٢٣٤٥٦٧٨', email: 'mohamed@example.com', cityAr: 'الإسكندرية', cityEn: 'Alexandria', linkedin: '', dob: '1/1/2003', military: '2', natAr: 'مصري', natEn: 'Egyptian' },
      summaryAr: 'خريج محاسبة جديد ومتحمس.', summaryEn: 'Recent accounting graduate.',
      edu: [{ degree: '0', majorAr: 'المحاسبة', majorEn: 'Accounting', facultyAr: 'كلية التجارة', facultyEn: 'Faculty of Commerce', univAr: 'جامعة الإسكندرية', univEn: 'Alexandria University', startYear: '2021', endYear: '2025', grade: '1', gpa: '3.2', projectAr: '', projectEn: '' }],
      exp: [{ titleAr: 'محاسب متدرب', titleEn: 'Trainee Accountant', orgAr: 'شركة النور', orgEn: 'Al Nour Company', cityAr: 'الإسكندرية', cityEn: 'Alexandria', type: '0', sm: '7', sy: '2025', em: '9', ey: '2025', current: false, bullets: [{ ar: D.bullets[0][0], en: D.bullets[0][1] }] }],
      train: [], skills: { technical: [{ ar: 'تسويات البنوك', en: 'Bank reconciliation' }], tools: [{ ar: 'Microsoft Excel', en: 'Microsoft Excel' }], soft: [] }, langs: [{ lang: '0', level: '0' }, { lang: '1', level: '2' }], acts: [] };
  };
  root.CVCore = C;
  if (typeof module !== 'undefined' && module.exports) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
