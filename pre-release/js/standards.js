(function () {
  'use strict';
  var cards = Array.prototype.slice.call(document.querySelectorAll('.std-card'));
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.std-tab'));
  var q = document.getElementById('std-q');
  var countEl = document.getElementById('std-count');
  var emptyEl = document.getElementById('std-empty');
  var group = 'all';       // the tab the visitor picked
  var savedGroup = 'all';  // remembered while a search term is active
  var AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

  function arNum(n) {
    return String(n).split('').map(function (d) {
      return AR[parseInt(d, 10)] || d;
    }).join('');
  }

  // Latin plurals only, so "inventory" and "inventories" meet.
  function foldLatin(w) {
    if (!/^[a-z]+$/.test(w)) { return w; }
    if (w.length > 4 && /ies$/.test(w)) { return w.slice(0, -3) + 'y'; }
    if (w.length > 3 && /s$/.test(w)) { return w.slice(0, -1); }
    return w;
  }

  function norm(s) {
    return (s || '').toLowerCase()
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[\u064B-\u0652\u0670]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .map(foldLatin)
      .join(' ');
  }

  // active === null means "no tab looks selected" (a search is running).
  function paintTabs(active) {
    tabs.forEach(function (o) {
      var on = active !== null && o.getAttribute('data-group') === active;
      o.classList.toggle('on', on);
      o.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function apply() {
    var term = norm(q ? q.value : '');
    if (term) {
      paintTabs(null);
    } else {
      group = savedGroup;
      paintTabs(group);
    }
    var shown = 0;
    cards.forEach(function (c) {
      var okGroup = term !== '' || group === 'all' || c.getAttribute('data-group') === group;
      var okTerm = !term || norm(c.getAttribute('data-search')).indexOf(term) !== -1;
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
