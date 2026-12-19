(function () {
  'use strict';
  // When a video is published, put its YouTube link between the quotes. Empty means "coming soon" (nothing is embedded).
  // A video can be a plain link, or an object { url: '...', vertical: true } for a vertical (9:16) video.
  var VIDEOS = {
    'coffee-vending': { study: { url: 'https://www.youtube.com/shorts/W4b27ZYGQ54', vertical: true }, excel: '' },
    'laundry-delivery': { study: { url: 'https://www.youtube.com/shorts/ZmeD2VXIZQY', vertical: true }, excel: '' },
    'mobile-accessories-store': { study: { url: 'https://www.youtube.com/shorts/gsMsUeKnY7g', vertical: true }, excel: '' },
    'printing-mugs-tshirts': { study: { url: 'https://www.youtube.com/shorts/KZEzZWbZOD8', vertical: true }, excel: '' },
    'home-desserts': { study: { url: 'https://www.youtube.com/shorts/uAI7bghbH3o', vertical: true }, excel: '' },
    'spices-packaging': { study: '', excel: '' },
    'alterations-sewing': { study: { url: 'https://www.youtube.com/shorts/_dbVEew0pNk', vertical: true }, excel: '' },
    'mobile-repair': { study: { url: 'https://www.youtube.com/shorts/3LgpoFxBuWI', vertical: true }, excel: '' }
  };
  var LABELS = { study: 'فيديو شرح الدراسة', excel: 'فيديو شرح ملف Excel' };
  var BOX = 'flex:1 1 240px;min-width:0;border:1px solid #d5dde5;border-radius:10px;padding:.9rem 1rem;background:#fff';
  var BOX_WIDE = 'flex:1 1 100%;min-width:0;border:1px solid #d5dde5;border-radius:10px;padding:.9rem 1rem;background:#fff';
  function ok(u) { return /^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(u || ''); }
  function vid(u) {
    var m = /(?:v=|youtu\.be\/|\/shorts\/|\/embed\/)([A-Za-z0-9_-]{11})/.exec(u || '');
    return m ? m[1] : '';
  }
  function norm(v) {
    if (!v) return { url: '', vertical: false };
    if (typeof v === 'string') return { url: v, vertical: false };
    return { url: v.url || '', vertical: !!v.vertical };
  }
  // lazy player: only the thumbnail loads with the page, the iframe is created on click
  function facade(id, label, vertical) {
    // aspect-ratio, not padding-top: a percentage padding resolves against the parent box,
    // which stretched the vertical player to the full card width (320x1216 instead of 320x569)
    var wrap = vertical
      ? 'position:relative;width:100%;max-width:320px;margin:.6rem auto 0;aspect-ratio:9 / 16;'
        + 'border-radius:10px;overflow:hidden;background:#000'
      : 'position:relative;width:100%;max-width:100%;margin:.6rem 0 0;aspect-ratio:16 / 9;'
        + 'border-radius:10px;overflow:hidden;background:#000';
    var img = 'position:absolute;top:0;right:0;bottom:0;left:0;width:100%;height:100%;object-fit:cover';
    var btn = 'position:absolute;top:0;right:0;bottom:0;left:0;width:100%;height:100%;border:0;padding:0;margin:0;'
            + 'background:rgba(0,0,0,.18);cursor:pointer;display:flex;align-items:center;justify-content:center';
    var ring = 'width:60px;height:60px;border-radius:50%;background:rgba(0,0,0,.68);display:flex;align-items:center;justify-content:center';
    var tri = 'width:0;height:0;border-left:20px solid #fff;border-top:12px solid transparent;border-bottom:12px solid transparent;margin-left:6px';
    return '<div class="pv-facade" data-vid="' + id + '" dir="ltr" style="' + wrap + '">'
      + '<img class="pv-thumb" src="https://i.ytimg.com/vi/' + id + '/hqdefault.jpg" alt="' + label + '" loading="lazy" style="' + img + '">'
      + '<button type="button" class="pv-play" aria-label="' + label + ' - شاهد على يوتيوب" style="' + btn + '">'
      + '<span style="' + ring + '"><span style="' + tri + '"></span></span></button></div>';
  }
  function play(f) {
    var id = f.getAttribute('data-vid');
    if (!id) return;
    f.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&amp;rel=0" '
      + 'title="فيديو المشروع" allow="accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture;web-share" '
      + 'allowfullscreen style="position:absolute;top:0;right:0;bottom:0;left:0;width:100%;height:100%;border:0"></iframe>';
  }
  function has(el, cls) { return (' ' + (el.className || '') + ' ').indexOf(' ' + cls + ' ') > -1; }
  function build(host) {
    var slug = host.getAttribute('data-project-videos');
    var v = VIDEOS[slug] || {};
    var html = '';
    ['study', 'excel'].forEach(function (k) {
      var e = norm(v[k]);
      var id = ok(e.url) ? vid(e.url) : '';
      html += '<div style="' + (e.vertical ? BOX_WIDE : BOX) + '"><b>' + LABELS[k] + '</b>';
      if (id) { html += facade(id, LABELS[k], e.vertical); }
      else { html += '<p style="margin:.4rem 0 0;color:#5b6b7b">قريبًا</p>'; }
      html += '</div>';
    });
    host.innerHTML = '<div style="display:flex;gap:.75rem;flex-wrap:wrap">' + html + '</div>';
    var thumbs = host.querySelectorAll('.pv-thumb');
    for (var i = 0; i < thumbs.length; i++) {
      thumbs[i].addEventListener('error', function () {
        if (this.getAttribute('data-fb')) { this.style.display = 'none'; return; }
        this.setAttribute('data-fb', '1');
        this.src = this.src.replace('/hqdefault.jpg', '/default.jpg');
      });
    }
  }
  document.addEventListener('click', function (e) {
    var t = e.target;
    while (t && t.nodeType === 1) {
      if (has(t, 'pv-facade')) { play(t); return; }
      if (has(t, 'pv-play')) { var f = t.parentNode; if (f && has(f, 'pv-facade')) { play(f); return; } }
      t = t.parentNode;
    }
  });
  var hosts = document.querySelectorAll('[data-project-videos]');
  for (var i = 0; i < hosts.length; i++) build(hosts[i]);
})();
