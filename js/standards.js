(function () {
  'use strict';
  var cards = Array.prototype.slice.call(document.querySelectorAll('.std-card'));
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.std-tab'));
  var q = document.getElementById('std-q');
  var countEl = document.getElementById('std-count');
  var emptyEl = document.getElementById('std-empty');
  var group = 'all';       // the tab the visitor picked
  var savedGroup = 'all';  // remembered while a search term is active
  var current = '';
  var AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

  function arNum(n) {
    return String(n).split('').map(function (d) {
      return AR[parseInt(d, 10)] || d;
    }).join('');
  }

  function norm(s) {
    return (s || '').toLowerCase()
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[\u064B-\u0652\u0670]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Latin-only plural forms of one token: singular -> plural and plural -> singular.
  function forms(t) {
    var out = [];
    if (!/^[a-z]+$/.test(t)) { return out; }
    if (t.length > 4 && /ies$/.test(t)) { out.push(t.slice(0, -3) + 'y'); }
    if (t.length > 4 && /es$/.test(t)) { out.push(t.slice(0, -2)); }
    if (t.length > 3 && /s$/.test(t)) { out.push(t.slice(0, -1)); }
    out.push(t + 's');
    if (/y$/.test(t)) { out.push(t.slice(0, -1) + 'ies'); }
    return out;
  }

  // Fallback for very long terms: one substitution at a time, as before.
  function singleAlts(toks, term) {
    var res = [];
    toks.forEach(function (t, i) {
      forms(t).forEach(function (v) {
        var copy = toks.slice();
        copy[i] = v;
        var s = copy.join(' ');
        if (s !== term && res.indexOf(s) === -1) { res.push(s); }
      });
    });
    return res;
  }

  // Every combination of the term's Latin plural forms, capped so typing stays instant.
  function alts(term) {
    var toks = term.split(' ').filter(function (t) { return t !== ''; });
    var opts = toks.map(function (t) { return [t].concat(forms(t)); });
    var size = 1;
    for (var i = 0; i < opts.length; i++) {
      size *= opts[i].length;
      if (size > 512) { return singleAlts(toks, term); }
    }
    if (size <= 1) { return []; }
    var res = [];
    var idx = toks.map(function () { return 0; });
    for (var n = 0; n < size; n++) {
      var parts = [];
      for (i = 0; i < opts.length; i++) { parts.push(opts[i][idx[i]]); }
      var s = parts.join(' ');
      if (s !== term && res.indexOf(s) === -1) { res.push(s); }
      for (i = opts.length - 1; i >= 0; i--) {
        idx[i]++;
        if (idx[i] < opts[i].length) { break; }
        idx[i] = 0;
      }
    }
    return res;
  }

  // active === null means "no tab looks selected" (a search is running).
  function paintTabs(active) {
    tabs.forEach(function (o) {
      var on = active !== null && o.getAttribute('data-group') === active;
      o.classList.toggle('on', on);
      o.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  var altTerms = [];

  function esc(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // Derived plural forms must be whole words; the typed term keeps the old substring rule.
  function wholeWord(hay, alt) {
    return new RegExp('(^|[^a-z0-9])' + esc(alt) + '([^a-z0-9]|$)').test(hay);
  }

  function matches(raw) {
    var hay = norm(raw);
    if (hay.indexOf(current) !== -1) { return true; }
    for (var i = 0; i < altTerms.length; i++) {
      if (wholeWord(hay, altTerms[i])) { return true; }
    }
    return false;
  }

  function apply() {
    var term = norm(q ? q.value : '');
    current = term;
    altTerms = term ? alts(term) : [];
    if (term) {
      paintTabs(null);
    } else {
      group = savedGroup;
      paintTabs(group);
    }
    var shown = 0;
    cards.forEach(function (c) {
      var okGroup = term !== '' || group === 'all' || c.getAttribute('data-group') === group;
      var okTerm = !term || matches(c.getAttribute('data-search'));
      if (okGroup && okTerm) {
        c.removeAttribute('hidden');
        shown++;
      } else {
        c.setAttribute('hidden', '');
      }
    });
    if (countEl) { countEl.textContent = arNum(shown); }
    if (emptyEl) {
      if (shown === 0) { emptyEl.removeAttribute('hidden'); } else { emptyEl.setAttribute('hidden', ''); }
    }
  }

  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      group = t.getAttribute('data-group');
      savedGroup = group;
      paintTabs(group);
      apply();
    });
  });

  if (q) { q.addEventListener('input', apply); }
  apply();
})();
