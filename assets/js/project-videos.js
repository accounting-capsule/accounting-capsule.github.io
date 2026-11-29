(function () {
  'use strict';
  // When a video is published, put its YouTube link between the quotes. Empty means "coming soon" (nothing is embedded).
  var VIDEOS = {
    'coffee-vending': { study: '', excel: '' },
    'laundry-delivery': { study: '', excel: '' },
    'mobile-accessories-store': { study: '', excel: '' },
    'printing-mugs-tshirts': { study: '', excel: '' },
    'home-desserts': { study: '', excel: '' },
    'spices-packaging': { study: '', excel: '' }
  };
  var LABELS = { study: 'فيديو شرح الدراسة', excel: 'فيديو شرح ملف Excel' };
  function ok(u) { return /^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(u || ''); }
  function build(host) {
    var slug = host.getAttribute('data-project-videos');
    var v = VIDEOS[slug] || {};
    var html = '';
    ['study', 'excel'].forEach(function (k) {
      var box = 'flex:1 1 240px;border:1px solid #d5dde5;border-radius:10px;padding:.9rem 1rem;background:#fff';
      if (ok(v[k])) {
        html += '<div style="' + box + '"><b>' + LABELS[k] + '</b><p style="margin:.4rem 0 0"><a class="btn btn-primary" href="' + v[k] + '" rel="noopener noreferrer" target="_blank">شاهد على يوتيوب</a></p></div>';
      } else {
        html += '<div style="' + box + '"><b>' + LABELS[k] + '</b><p style="margin:.4rem 0 0;color:#5b6b7b">قريبًا</p></div>';
      }
    });
    host.innerHTML = '<div style="display:flex;gap:.75rem;flex-wrap:wrap">' + html + '</div>';
  }
  var hosts = document.querySelectorAll('[data-project-videos]');
  for (var i = 0; i < hosts.length; i++) build(hosts[i]);
})();
