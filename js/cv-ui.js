/* CV builder UI. Everything runs in the browser; data is kept only in this device's localStorage. */
(function () {
  'use strict';
  const D = window.CVData, C = window.CVCore;
  const KEY = 'ac_cv_builder_v1';
  const $ = (s, r) => (r || document).querySelector(s);
  const el = (tag, attrs, kids) => { const e = document.createElement(tag); Object.keys(attrs || {}).forEach(k => { if (attrs[k] === null || attrs[k] === undefined) return; if (k === 'class') e.className = attrs[k]; else if (k === 'text') e.textContent = attrs[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]); }); (kids || []).forEach(c => e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c)); return e; };
  const blank = () => ({ p: { gender: 'm', military: '' }, edu: [{ degree: '0' }], exp: [], train: [], acts: [], skills: { technical: [], tools: [], soft: [] }, langs: [{ lang: '0', level: '0' }, { lang: '1', level: '3' }], mode: 'ar', template: 'classic', accent: '#0b3d5c', summaryAr: '', summaryEn: '' });
  let data = blank();
  function sanitize(o) {
    const b = blank();
    if (!o || typeof o !== 'object' || Array.isArray(o)) return b;
    const fb = blank(), d = Object.assign(b, o);
    const obj = v => v && typeof v === 'object' && !Array.isArray(v);
    const arr = (v, f) => Array.isArray(v) ? v.filter(obj) : f;
    if (!obj(d.p)) d.p = fb.p;
    d.edu = arr(d.edu, fb.edu); d.exp = arr(d.exp, []); d.train = arr(d.train, []); d.acts = arr(d.acts, []); d.langs = arr(d.langs, fb.langs);
    d.exp.forEach(x => { x.bullets = arr(x.bullets, []); });
    if (!obj(d.skills)) d.skills = fb.skills;
    ['technical', 'tools', 'soft'].forEach(k => { d.skills[k] = arr(d.skills[k], []); });
    if (['ar', 'en', 'both'].indexOf(d.mode) < 0) d.mode = 'ar';
    if (['classic', 'modern'].indexOf(d.template) < 0) d.template = 'classic';
    if (typeof d.accent !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(d.accent)) d.accent = '#0b3d5c';
    d.summaryAr = typeof d.summaryAr === 'string' ? d.summaryAr : ''; d.summaryEn = typeof d.summaryEn === 'string' ? d.summaryEn : '';
    return d;
  }
  try { const s = localStorage.getItem(KEY); if (s) data = sanitize(JSON.parse(s)); } catch (e) { data = blank(); }
  let saveT; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }, 300); };
  const dl = {}; // datalists
  function datalist(id, list) { if (dl[id]) return id; const d = el('datalist', { id }); list.forEach(([a]) => d.appendChild(el('option', { value: a }))); document.body.appendChild(d); dl[id] = 1; return id; }

  // ---- field builders ----
  let uid = 0;
  const control = n => (n && /^(INPUT|SELECT|TEXTAREA)$/.test(n.tagName)) ? n : (n && n.querySelector ? n.querySelector('input,select,textarea') : null);
  function labelFor(lab, input) { const c = control(input); if (c) { if (!c.id) c.id = 'cvf' + (++uid); lab.setAttribute('for', c.id); } return lab; }
  function field(label, input, hint) { return el('div', { class: 'cv-f' }, [labelFor(el('label', { text: label }), input), input].concat(hint ? [el('small', { text: hint })] : [])); }
  function text(obj, key, o) { o = o || {}; const i = el('input', { type: o.type || 'text', value: obj[key] || '', placeholder: o.ph || '', autocomplete: 'off' }); if (o.list) i.setAttribute('list', o.list); if (o.dir) i.dir = o.dir; if (o.inputmode) i.setAttribute('inputmode', o.inputmode); i.addEventListener('input', () => { obj[key] = i.value; if (o.on) o.on(i.value); save(); }); return i; }
  function select(obj, key, list, o) { o = o || {}; const s = el('select', {}, [el('option', { value: '', text: o.empty || 'اختر' })].concat(list.map((x, i) => el('option', { value: String(i), text: x[0] })))); s.value = obj[key] === undefined ? '' : String(obj[key]); s.addEventListener('change', () => { obj[key] = s.value; if (o.on) o.on(s.value); save(); }); return s; }
  // Arabic input + English input pair; English is suggested from the dictionary or transliteration while the user has not edited it.
  function pair(label, obj, base, kind, o) {
    o = o || {};
    const ar = base + 'Ar', en = base + 'En';
    const inEn = text(obj, en, { dir: 'ltr', ph: o.phEn || 'English' });
    inEn.dataset.auto = (!obj[en] || obj[en + '_auto']) ? '1' : '0';
    inEn.addEventListener('input', () => { obj[en + '_auto'] = false; inEn.dataset.auto = '0'; });
    const inAr = text(obj, ar, { list: o.list, ph: o.ph, on: v => {
      if (inEn.dataset.auto === '1') { const s = C.suggestEnglish(kind, v); inEn.value = s; obj[en] = s; obj[en + '_auto'] = true; hintEl.textContent = s && kind === 'name' && !C.knownName(v) ? 'ترجمة حروف تقريبية. راجع الاسم كما هو في جواز السفر.' : (v && !s && kind !== 'name' ? 'اكتب الاسم الإنجليزي بنفسك لو تريد نسخة إنجليزية.' : ''); }
    } });
    const hintEl = el('small', { class: 'cv-warn' });
    return el('div', { class: 'cv-f cv-pair' }, [labelFor(el('label', { text: label }), inAr), el('div', { class: 'cv-two' }, [inAr, inEn]), hintEl]);
  }
  const sub = t => el('h3', { class: 'cv-h3', text: t });
  function repeat(host, arr, mk, addLabel, blankFn, max) {
    const render = () => {
      host.textContent = '';
      arr.forEach((it, i) => {
        const card = el('div', { class: 'cv-card' }, [mk(it, i)]);
        card.appendChild(el('button', { type: 'button', class: 'cv-btn cv-del', text: 'حذف هذا البند', onclick: () => { arr.splice(i, 1); save(); render(); } }));
        host.appendChild(card);
      });
      if (!max || arr.length < max) host.appendChild(el('button', { type: 'button', class: 'cv-btn', text: '+ ' + addLabel, onclick: () => { arr.push(blankFn()); save(); render(); const cards = host.querySelectorAll('.cv-card'); const f = cards.length ? cards[cards.length - 1].querySelector('input,select,textarea') : null; if (f) f.focus(); } }));
    };
    render();
  }

  // ---- steps ----
  const steps = [['١', 'بياناتك'], ['٢', 'التعليم'], ['٣', 'الخبرات والتدريب'], ['٤', 'المهارات واللغات'], ['٥', 'النبذة والتحميل']];
  let cur = 0;
  const panels = steps.map(() => el('div', { class: 'cv-panel' }));
  function buildStep1() {
    const P = data.p, p = panels[0]; p.textContent = '';
    const g = el('div', { class: 'cv-f' }, [el('label', { text: 'النوع (لصياغة النبذة)' }), (() => { const s = el('select', {}, [el('option', { value: 'm', text: 'ذكر' }), el('option', { value: 'f', text: 'أنثى' })]); s.value = P.gender || 'm'; s.addEventListener('change', () => { P.gender = s.value; save(); }); return s; })()]);
    p.appendChild(pair('الاسم الكامل (عربي / إنجليزي)', P, 'name', 'name', { ph: 'مثال: محمد أحمد علي' }));
    p.appendChild(pair('المسمى الوظيفي المستهدف', P, 'title', 'title', { list: datalist('dl-titles', D.titles), ph: 'مثال: محاسب مبتدئ' }));
    p.appendChild(g);
    p.appendChild(field('رقم الموبايل', text(P, 'phone', { type: 'tel', ph: '01012345678', inputmode: 'tel', dir: 'ltr' })));
    p.appendChild(field('البريد الإلكتروني', text(P, 'email', { type: 'email', ph: 'name@example.com', dir: 'ltr' })));
    const city = el('div', { class: 'cv-f' }, [el('label', { text: 'المحافظة' }), (() => { const s = el('select', {}, [el('option', { value: '', text: 'اختر' })].concat(D.cities.map((c, i) => el('option', { value: String(i), text: c[0] })))); const k = D.cities.findIndex(c => c[0] === P.cityAr); s.value = k >= 0 ? String(k) : ''; s.addEventListener('change', () => { const c = D.cities[+s.value]; P.cityAr = c ? c[0] : ''; P.cityEn = c ? c[1] : ''; save(); }); return s; })()]);
    p.appendChild(city);
    p.appendChild(sub('اختياري'));
    p.appendChild(field('رابط لينكدإن', text(P, 'linkedin', { ph: 'linkedin.com/in/your-name', dir: 'ltr' })));
    p.appendChild(field('تاريخ الميلاد', text(P, 'dob', { ph: '15/03/2003', dir: 'ltr', inputmode: 'numeric' }), 'اكتبه فقط لو كانت الجهة تطلبه.'));
    p.appendChild(field('الموقف من التجنيد', select(P, 'military', D.military.map(m => [m[0]]), { empty: 'لا أريد ذكره' })));
    const nat = el('div', { class: 'cv-f' }, [el('label', { text: 'الجنسية' }), (() => { const s = el('select', {}, [el('option', { value: '', text: 'لا أريد ذكرها' })].concat(['مصري', 'مصرية'].map(n => el('option', { value: n, text: n })))); s.value = P.natAr || ''; s.addEventListener('change', () => { P.natAr = s.value; P.natEn = s.value ? 'Egyptian' : ''; save(); }); return s; })()]);
    p.appendChild(nat);
  }
  function buildStep2() {
    const p = panels[1]; p.textContent = '';
    p.appendChild(el('p', { class: 'cv-note', text: 'ابدأ بأحدث مؤهل. اختر من القوائم لتظهر الترجمة الإنجليزية الجاهزة، أو اكتب بنفسك.' }));
    const host = el('div'); p.appendChild(host);
    repeat(host, data.edu, (e) => el('div', {}, [
      field('المؤهل', select(e, 'degree', D.degrees)),
      pair('الجامعة', e, 'univ', 'univ', { list: datalist('dl-univ', D.universities) }),
      pair('الكلية', e, 'faculty', 'faculty', { list: datalist('dl-fac', D.faculties) }),
      pair('التخصص', e, 'major', 'major', { list: datalist('dl-major', D.majors) }),
      el('div', { class: 'cv-two' }, [field('سنة البداية', text(e, 'startYear', { ph: '2021', inputmode: 'numeric', dir: 'ltr' })), field('سنة التخرج (أو المتوقعة)', text(e, 'endYear', { ph: '2025', inputmode: 'numeric', dir: 'ltr' }))]),
      el('div', { class: 'cv-two' }, [field('التقدير', select(e, 'grade', D.grades, { empty: 'بدون' })), field('المعدل التراكمي', text(e, 'gpa', { ph: '3.2 أو 78%', dir: 'ltr' }))]),
      pair('مشروع التخرج (اختياري)', e, 'project', 'none')
    ]), 'مؤهل آخر', () => ({ degree: '0' }), 3);
  }
  function bulletsEditor(x) {
    x.bullets = x.bullets || [];
    const host = el('div', { class: 'cv-bul' });
    const lib = el('select', {}, [el('option', { value: '', text: 'أضف من مكتبة الجمل الجاهزة (عربي وإنجليزي)' })].concat(D.bullets.map((b, i) => el('option', { value: String(i), text: b[0] }))));
    lib.addEventListener('change', () => { if (lib.value === '') return; const b = D.bullets[+lib.value]; x.bullets.push({ ar: b[0], en: b[1] }); lib.value = ''; save(); draw(); });
    const draw = () => {
      host.textContent = '';
      x.bullets.forEach((b, i) => { const a = el('textarea', { rows: '2' }); a.value = b.ar || ''; a.addEventListener('input', () => { b.ar = a.value; save(); }); const e = el('textarea', { rows: '2', dir: 'ltr', placeholder: 'English' }); e.value = b.en || ''; e.addEventListener('input', () => { b.en = e.value; save(); }); host.appendChild(el('div', { class: 'cv-two cv-bl' }, [a, e, el('button', { type: 'button', class: 'cv-btn cv-del', text: 'حذف', onclick: () => { x.bullets.splice(i, 1); save(); draw(); } })])); });
      host.appendChild(el('button', { type: 'button', class: 'cv-btn', text: '+ جملة بصياغتك', onclick: () => { x.bullets.push({ ar: '', en: '' }); save(); draw(); } }));
    };
    draw();
    return el('div', { class: 'cv-f' }, [el('label', { text: 'ماذا فعلت؟ (جمل قصيرة تبدأ بفعل)' }), lib, host, el('small', { text: 'الجمل الجاهزة مترجمة بصياغة مهنية. للجملة الحرة اكتب العربي والإنجليزي بنفسك، أو استخدم الترجمة داخل متصفحك إن كانت متاحة.' }), translateBtn(x)]);
  }
  function translateBtn(x) {
    const box = el('div');
    if (!('Translator' in window)) return box;
    box.appendChild(el('button', { type: 'button', class: 'cv-btn', text: 'ترجم الجمل الحرة على جهازك (تجريبي)', onclick: async (ev) => {
      const b = ev.target; b.disabled = true; const old = b.textContent; b.textContent = 'جارٍ الترجمة...';
      try { const t = await window.Translator.create({ sourceLanguage: 'ar', targetLanguage: 'en' }); for (const it of x.bullets) if (it.ar && !it.en) it.en = await t.translate(it.ar); save(); buildStep3(); } catch (e) { b.textContent = 'الترجمة غير متاحة في متصفحك. اكتب الإنجليزية بنفسك.'; return; }
      b.disabled = false; b.textContent = old;
    } }));
    box.appendChild(el('small', { text: 'تعمل الترجمة داخل متصفحك فقط وقد تحتاج إلى تنزيل نموذج لغوي من المتصفح. راجع الناتج قبل الاستخدام.' }));
    return box;
  }
  const monthSel = (obj, key) => { const s = el('select', {}, [el('option', { value: '', text: 'اختر' })].concat(D.months.map((m, i) => el('option', { value: String(i + 1), text: m[0] })))); s.value = obj[key] ? String(obj[key]) : ''; s.addEventListener('change', () => { obj[key] = s.value; save(); }); return s; };
  function buildStep3() {
    const p = panels[2]; p.textContent = '';
    p.appendChild(sub('الخبرات العملية والتدريب الصيفي'));
    p.appendChild(el('p', { class: 'cv-note', text: 'لو ما عندكش خبرة، اتركها فارغة. التدريب والتطوع مقبولان للخريج الجديد.' }));
    const h1 = el('div'); p.appendChild(h1);
    repeat(h1, data.exp, x => el('div', {}, [
      pair('المسمى', x, 'title', 'title', { list: datalist('dl-titles', D.titles) }),
      pair('الشركة / الجهة', x, 'org', 'none'),
      pair('المدينة', x, 'city', 'city', { list: datalist('dl-cities', D.cities) }),
      field('نوع العمل', select(x, 'type', D.empTypes, { empty: 'بدون' })),
      el('div', { class: 'cv-two' }, [field('شهر البداية', monthSel(x, 'sm')), field('سنة البداية', text(x, 'sy', { ph: '2025', inputmode: 'numeric', dir: 'ltr' }))]),
      el('label', { class: 'cv-chk' }, [(() => { const c = el('input', { type: 'checkbox' }); c.checked = !!x.current; c.addEventListener('change', () => { x.current = c.checked; save(); const idx = data.exp.indexOf(x); buildStep3(); const cs = panels[2].querySelectorAll('.cv-chk input'); if (cs[idx]) cs[idx].focus(); }); return c; })(), ' ما زلت أعمل هنا']),
      x.current ? el('div') : el('div', { class: 'cv-two' }, [field('شهر النهاية', monthSel(x, 'em')), field('سنة النهاية', text(x, 'ey', { ph: '2025', inputmode: 'numeric', dir: 'ltr' }))]),
      bulletsEditor(x)
    ]), 'خبرة', () => ({ bullets: [] }), 5);
    p.appendChild(sub('الدورات التدريبية'));
    const h2 = el('div'); p.appendChild(h2);
    repeat(h2, data.train, t => el('div', {}, [pair('اسم الدورة', t, 'name', 'course', { list: datalist('dl-course', D.courses) }), pair('جهة التدريب', t, 'org', 'none'), el('div', { class: 'cv-two' }, [field('السنة', text(t, 'year', { ph: '2025', inputmode: 'numeric', dir: 'ltr' })), field('عدد الساعات', text(t, 'hours', { inputmode: 'numeric', dir: 'ltr' }))])]), 'دورة', () => ({}), 8);
  }
  function chips(arr, list) {
    const host = el('div', { class: 'cv-chips' });
    const draw = () => {
      host.textContent = '';
      list.forEach(([a, e]) => { const on = arr.some(s => s.ar === a); host.appendChild(el('button', { type: 'button', class: 'cv-chip' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', text: a, onclick: () => { const i = arr.findIndex(s => s.ar === a); if (i >= 0) arr.splice(i, 1); else arr.push({ ar: a, en: e }); save(); draw(); } })); });
      arr.filter(s => !list.some(l => l[0] === s.ar)).forEach(s => host.appendChild(el('button', { type: 'button', class: 'cv-chip on', text: (s.ar || s.en) + ' ✕', onclick: () => { arr.splice(arr.indexOf(s), 1); save(); draw(); } })));
      const a = el('input', { placeholder: 'مهارة أخرى (عربي)' }), en = el('input', { placeholder: 'English', dir: 'ltr' });
      host.appendChild(el('div', { class: 'cv-two cv-addsk' }, [a, en, el('button', { type: 'button', class: 'cv-btn', text: 'إضافة', onclick: () => { if (!a.value.trim() && !en.value.trim()) return; arr.push({ ar: a.value.trim(), en: en.value.trim() }); save(); draw(); } })]));
    };
    draw(); return host;
  }
  function buildStep4() {
    const p = panels[3]; p.textContent = '';
    p.appendChild(el('p', { class: 'cv-note', text: 'اختر فقط ما تتقنه فعلًا. سيُسأل عنه في المقابلة.' }));
    p.appendChild(sub('مهارات محاسبية')); p.appendChild(chips(data.skills.technical, D.skills.technical));
    p.appendChild(sub('البرامج والأدوات')); p.appendChild(chips(data.skills.tools, D.skills.tools));
    p.appendChild(sub('مهارات شخصية')); p.appendChild(chips(data.skills.soft, D.skills.soft));
    p.appendChild(sub('اللغات'));
    const lh = el('div'); p.appendChild(lh);
    repeat(lh, data.langs, l => el('div', { class: 'cv-two' }, [field('اللغة', select(l, 'lang', D.langs)), field('المستوى', select(l, 'level', D.levels))]), 'لغة', () => ({ lang: '', level: '' }), 5);
    p.appendChild(sub('أنشطة وتطوع (اختياري)'));
    const ah = el('div'); p.appendChild(ah);
    repeat(ah, data.acts, a => el('div', {}, [pair('النشاط', a, 'title', 'none'), pair('الجهة', a, 'org', 'none'), field('السنة', text(a, 'year', { ph: '2024', inputmode: 'numeric', dir: 'ltr' }))]), 'نشاط', () => ({}), 4);
  }
  const mk = (ar, en) => ({ ar, en });
  const PROPER = /^(Microsoft|QuickBooks|Odoo|SAP|Oracle|Power|Egyptian|IFRS|VAT|E-|Excel|Word|PowerPoint)/;
  const lc = t => (t && !PROPER.test(t) && /^[A-Z][a-z]/.test(t)) ? t.charAt(0).toLowerCase() + t.slice(1) : t;
  const article = t => /^[aeiouAEIOU]/.test(t) ? 'an' : 'a';
  function suggestSummary() {
    const e = data.edu[0] || {}, f = data.p.gender === 'f';
    const deg = C.ix(e.degree, D.degrees.length) >= 0 ? D.degrees[+e.degree] : null, major = (e.majorAr || '').trim(), majorEn = (e.majorEn || '').trim(), uni = (e.univAr || '').trim(), uniEn = (e.univEn || '').trim();
    const sk = data.skills.technical.concat(data.skills.tools).slice(0, 4);
    const skAr = sk.map(s => s.ar).filter(Boolean).join('، '), skEn = sk.map(s => lc(s.en)).filter(Boolean).join(', ');
    const title = (data.p.titleAr || 'محاسب').trim(), titleEn = (data.p.titleEn || 'Accountant').trim();
    const ar = (f ? 'خريجة' : 'خريج') + (deg ? ' ' + deg[0] : '') + (major ? ' ' + major : '') + (uni ? ' من ' + uni : '') + (skAr ? '، ومعرفتي تشمل: ' + skAr + '\u200f' : '') + '. أبحث عن فرصة عمل بوظيفة ' + title + '، أطبق فيها ما تعلمته وأتطور مهنيًا.';
    const en = 'Recent ' + (majorEn ? lc(majorEn) + ' ' : '') + 'graduate' + (uniEn ? ' from ' + uniEn : '') + (skEn ? ' with working knowledge of ' + skEn : '') + '. Seeking ' + article(titleEn) + ' ' + titleEn + ' position to apply my knowledge and grow professionally.';
    return { ar, en };
  }
  const pv = $('#cvPreview');
  function buildStep5() {
    const p = panels[4]; p.textContent = '';
    p.appendChild(sub('النبذة المهنية (سطران إلى ثلاثة)'));
    const ta = el('textarea', { rows: '4' }); ta.value = data.summaryAr || ''; ta.addEventListener('input', () => { data.summaryAr = ta.value; save(); refresh(); });
    const te = el('textarea', { rows: '4', dir: 'ltr', placeholder: 'English' }); te.value = data.summaryEn || ''; te.addEventListener('input', () => { data.summaryEn = te.value; save(); refresh(); });
    p.appendChild(el('div', { class: 'cv-two' }, [ta, te]));
    p.appendChild(el('button', { type: 'button', class: 'cv-btn', text: 'اقترح نبذة من بياناتك', onclick: () => { if ((ta.value.trim() || te.value.trim()) && !confirm('سيُستبدل النص الحالي بنبذة مقترحة. متابعة؟')) return; const s = suggestSummary(); data.summaryAr = s.ar; data.summaryEn = s.en; ta.value = s.ar; te.value = s.en; save(); refresh(); } }));
    p.appendChild(sub('الشكل واللغة'));
    const modeSel = el('select', {}, [['ar', 'نسخة عربية'], ['en', 'English CV'], ['both', 'النسختان']].map(([v, t]) => el('option', { value: v, text: t }))); modeSel.value = data.mode; modeSel.addEventListener('change', () => { data.mode = modeSel.value; save(); refresh(); });
    const tpl = el('select', {}, [['classic', 'كلاسيكي بسيط'], ['modern', 'عصري بلون']].map(([v, t]) => el('option', { value: v, text: t }))); tpl.value = data.template; tpl.addEventListener('change', () => { data.template = tpl.value; save(); refresh(); });
    const col = el('select', {}, [['#0b3d5c', 'أزرق'], ['#2f6b3f', 'أخضر'], ['#7a1f2b', 'عنابي'], ['#333333', 'رمادي']].map(([v, t]) => el('option', { value: v, text: t }))); col.value = data.accent; col.addEventListener('change', () => { data.accent = col.value; save(); refresh(); });
    p.appendChild(el('div', { class: 'cv-three' }, [field('اللغة', modeSel), field('القالب', tpl), field('اللون', col)]));
    p.appendChild(el('div', { id: 'cvIssues', class: 'cv-issues', 'aria-live': 'polite' }));
    p.appendChild(el('div', { class: 'cv-actions', id: 'cvActions' }));
    p.appendChild(el('button', { type: 'button', class: 'cv-btn cv-del', text: 'مسح كل بياناتي من هذا الجهاز', onclick: () => { if (confirm('سيتم مسح كل ما كتبته من هذا المتصفح. متأكد؟')) { localStorage.removeItem(KEY); data = blank(); buildAll(); go(0); } } }));
    refresh();
  }
  const langs = () => data.mode === 'both' ? ['ar', 'en'] : [data.mode];
  function refresh() {
    if (cur !== 4) return;
    const errs = C.validate(data), issues = [];
    pv.textContent = '';
    langs().forEach((lg, i) => {
      const doc = C.buildDoc(data, lg); doc.issues.forEach(x => issues.push(x));
      const page = el('div', { class: 'cv-page', 'data-lang': lg }); page.innerHTML = C.renderHTML(doc, { template: data.template, accent: data.accent }); pv.appendChild(page);
    });
    fit();
    const box = $('#cvIssues'); box.textContent = '';
    errs.forEach(t => box.appendChild(el('div', { class: 'cv-err', text: '⚠ ' + t })));
    const seen = {}; issues.forEach(x => { const k = x.lang + x.text; if (seen[k]) return; seen[k] = 1; box.appendChild(el('div', { class: 'cv-warnrow', text: (x.lang === 'en' ? 'النسخة الإنجليزية: ' : 'النسخة العربية: ') + x.label + ': لم تُضف ترجمته بهذه اللغة، فظهر النص الآخر مؤقتًا.' })); });
    const act = $('#cvActions'); act.textContent = '';
    const dis = errs.length > 0;
    act.appendChild(el('button', { type: 'button', class: 'cv-btn cv-primary', text: 'حفظ PDF (طباعة)', disabled: dis ? 'disabled' : null, onclick: () => printCV() }));
    langs().forEach(lg => act.appendChild(el('button', { type: 'button', class: 'cv-btn cv-primary', text: 'تنزيل Word ' + (lg === 'ar' ? '(عربي)' : '(English)'), disabled: dis ? 'disabled' : null, onclick: () => downloadDocx(lg) })));
    if (data.template === 'modern') act.appendChild(el('small', { text: 'ملف Word يخرج بتنسيق بسيط موحد (لون القالب فقط)، والقالب العصري كاملًا متاح في PDF.' }));
    if (dis) act.appendChild(el('small', { text: 'أصلح الملاحظات الحمراء لتفعيل التنزيل.' }));
  }
  function fit() { const w = pv.clientWidth - 24, pw = 794; pv.querySelectorAll('.cv-page').forEach(pg => { pg.style.zoom = w < pw ? String(Math.max(0.3, w / pw)) : ''; }); }
  window.addEventListener('resize', () => { if (cur === 4) fit(); });
  function fileBase(lg) { const P = data.p; const nm = (P.nameEn || '').trim() || C.transliterateName(P.nameAr || '') || 'CV'; return nm.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-CV-' + (lg === 'both' ? 'ar-en' : lg); }
  function downloadDocx(lg) {
    const doc = C.buildDoc(data, lg); const bytes = C.docxFor(doc, { accent: data.accent });
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
    const a = el('a', { href: url, download: fileBase(lg) + '.docx' }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  function printCV() {
    const old = document.title; document.title = fileBase(data.mode); document.body.classList.add('cv-printing');
    const done = () => { document.body.classList.remove('cv-printing'); document.title = old; window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done); window.print(); setTimeout(() => { if (document.body.classList.contains('cv-printing')) done(); }, 1500);
  }
  window.addEventListener('beforeprint', () => { if (cur === 4) document.body.classList.add('cv-printing'); });
  window.addEventListener('afterprint', () => { document.body.classList.remove('cv-printing'); });
  // ---- stepper ----
  const nav = $('#cvSteps'), foot = $('#cvNav'), stage = $('#cvStage');
  function go(n) {
    cur = n; stage.textContent = ''; stage.appendChild(panels[n]);
    nav.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('on', i === n); b.setAttribute('aria-current', i === n ? 'step' : 'false'); });
    $('#cvBack').style.visibility = n === 0 ? 'hidden' : 'visible'; $('#cvNext').style.display = n === 4 ? 'none' : '';
    $('#cvPreviewWrap').style.display = n === 4 ? '' : 'none';
    if (n === 4) buildStep5(); window.scrollTo({ top: $('#cvTool').offsetTop - 10, behavior: 'smooth' });
  }
  function buildAll() { buildStep1(); buildStep2(); buildStep3(); buildStep4(); }
  steps.forEach((s, i) => nav.appendChild(el('button', { type: 'button', class: 'cv-step', onclick: () => go(i) }, [el('span', { text: s[0] }), ' ' + s[1]])));
  $('#cvBack').addEventListener('click', () => go(Math.max(0, cur - 1)));
  $('#cvNext').addEventListener('click', () => { if (cur === 0) { const e = C.validate(data).filter(x => /اسمك|البريد|الهاتف/.test(x)); if (e.length) { alert(e.join('\n')); return; } } go(Math.min(4, cur + 1)); });
  buildAll(); go(0);
  window.__cv = { get data() { return data; }, set data(v) { data = v; buildAll(); }, go, refresh, C };
})();
