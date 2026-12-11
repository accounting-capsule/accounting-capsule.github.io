(function () {
  'use strict';
  // One place for every explainer video on the site.
  // Fill a slot with a YouTube link (or { url: '...', vertical: true } for a 9:16 clip) and the
  // placeholder under it turns into a player. An empty slot keeps the "قريبًا" text exactly as written.
  var VIDEOS = {
    // download cards on downloads.html
    'dl:contracting-company-accounting': { file: 'downloads/videos/contracting-company-accounting.mp4', poster: 'downloads/videos/posters/contracting-company-accounting.jpg' },
    'dl:tools-f06-customers-example': { file: 'downloads/videos/customers-example.mp4', poster: 'downloads/videos/posters/customers-example.jpg' },
    'dl:tools-f07-suppliers-example': { file: 'downloads/videos/suppliers-example.mp4', poster: 'downloads/videos/posters/suppliers-example.jpg' },
    'dl:tools-f08-fixedassets-example': { file: 'downloads/videos/fixedassets-example.mp4', poster: 'downloads/videos/posters/fixedassets-example.jpg' },
    'dl:tools-f09-payroll-example': { file: 'downloads/videos/payroll-example.mp4', poster: 'downloads/videos/posters/payroll-example.jpg' },
    'dl:tools-f10-wht-example': { file: 'downloads/videos/wht-withholding.mp4', poster: 'downloads/videos/posters/wht-withholding.jpg' },
    'dl:tools-f11-vat-example': { file: 'downloads/videos/vat-example.mp4', poster: 'downloads/videos/posters/vat-example.jpg' },
    'dl:tools-f12-kpi-example': { file: 'downloads/videos/kpi-example.mp4', poster: 'downloads/videos/posters/kpi-example.jpg' },
    'dl:tools-accounting-cycle-with-example': { file: 'downloads/videos/accounting-cycle-with-example.mp4', poster: 'downloads/videos/posters/accounting-cycle-with-example.jpg' },
    'dl:tools-contracting-company-accounting-v2': { file: 'downloads/videos/contracting-company-accounting-v2.mp4', poster: 'downloads/videos/posters/contracting-company-accounting-v2.jpg' },
    'dl:tools-hospital-accounting-blank': '',
    'dl:ratios-large-companies': '',
    'dl:analysis-financial-statements': '',
    'dl:bank-reconciliation-tool': { file: 'downloads/videos/bank-reconciliation-tool.mp4', poster: 'downloads/videos/posters/bank-reconciliation-tool.jpg' },
    'dl:expenses-sheet': { file: 'downloads/videos/expenses-sheet.mp4', poster: 'downloads/videos/posters/expenses-sheet.jpg' },
    'dl:inventory-sheet': '',
    'dl:contracting-project-cost': '',
    'dl:restaurant-operations': { file: 'downloads/videos/restaurant-operations.mp4', poster: 'downloads/videos/posters/restaurant-operations.jpg' },
    // function sheets on downloads.html
    'fn:vlookup': { url: 'https://youtu.be/WgBax5BxBlY', start: 1 },
    'fn:sumif': { url: 'https://youtu.be/iQPr2Z19QIM', start: 1 },
    'fn:if': { url: 'https://youtu.be/vLm-RvP-p8I', start: 1 },
    'fn:iferror': { url: 'https://youtu.be/XyILszyWj-A', start: 1 },
    'fn:indexmatch': { url: 'https://youtu.be/etp7fHMyFT8', start: 1 },
    'fn:maxifs': { url: 'https://youtu.be/bmfhrlu6syk', start: 1 },
    'fn:sumproduct': { url: 'https://youtu.be/AwhugD5IYMQ', start: 1 },
    'fn:xlookup': { url: 'https://youtu.be/7dFT96tGDYg', start: 1 },
    'fn:subtotal': { url: 'https://youtu.be/GHEsb5vMqM8', start: 1 },
    'fn:countifs': { url: 'https://youtu.be/EEPpRjon13g', start: 1 },
    'fn:dollar': { url: 'https://youtu.be/Iazzj7DH6FE', start: 1 },
    'fn:texttocolumns': { url: 'https://youtu.be/nZ35TN8UBzc', start: 1 },
    // facebook-sheets page
    'fb:sumifs-sales': { url: 'https://youtu.be/hN1zTTvioSg', start: 1 },
    // project study pages (kept here so one map covers the whole site)
    'prj:coffee-vending:study': { url: 'https://www.youtube.com/shorts/W4b27ZYGQ54', vertical: true },
    'prj:coffee-vending:excel': '',
    'prj:laundry-delivery:study': '',
    'prj:laundry-delivery:excel': '',
    'prj:mobile-accessories-store:study': '',
    'prj:mobile-accessories-store:excel': '',
    'prj:printing-mugs-tshirts:study': '',
    'prj:printing-mugs-tshirts:excel': '',
    'prj:home-desserts:study': '',
    'prj:home-desserts:excel': '',
    'prj:spices-packaging:study': '',
    'prj:spices-packaging:excel': ''
  };
  function id(u) {
    var m = /(?:v=|youtu\.be\/|\/shorts\/|\/embed\/)([A-Za-z0-9_-]{11})/.exec(u || '');
    return m ? m[1] : '';
  }
  var eagerLeft = 3;
  var io = null;
  function activate(node) {
    var src = node.getAttribute('data-src');
    if (!src) return;
    node.setAttribute('src', src);
    node.removeAttribute('data-src');
  }
  function watch(node) {
    if (eagerLeft > 0) { eagerLeft--; activate(node); return; }
    if (!('IntersectionObserver' in window)) { activate(node); return; }
    if (!io) {
      io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) { activate(entries[i].target); io.unobserve(entries[i].target); }
        }
      }, { rootMargin: '500px 0px' });
    }
    io.observe(node);
  }
  function mount(el, slot) {
    var v = VIDEOS[slot];
    var url = typeof v === 'string' ? v : (v && v.url) || '';
    var file = (typeof v === 'object' && v && v.file) || '';
    if (file) {
      var poster = (typeof v === 'object' && v && v.poster) || '';
      el.innerHTML = '<div style="max-width:100%;margin:.5rem 0"><video controls preload="none" playsinline' + (poster ? ' poster="' + poster + '"' : '') + ' data-src="' + file + '" style="width:100%;border-radius:10px;background:#000"></video>' +
        '<a href="' + file + '" target="_blank" rel="noopener" style="display:inline-block;margin-top:.35rem;font-size:.85rem;color:#1d4ed8">افتح الفيديو في تاب جديد</a></div>';
      watch(el.querySelector('video'));
      el.classList.remove('soon');
      return;
    }
    var vertical = typeof v === 'object' && v && v.vertical;
    var vid = id(url);
    if (!vid) return;
    var start = (typeof v === 'object' && v && v.start) || 0;
    var ratio = vertical ? '9 / 16' : '16 / 9';
    var maxw = vertical ? '320px' : '100%';
    el.innerHTML = '<div style="max-width:' + maxw + ';margin:.5rem 0"><div style="position:relative;width:100%;aspect-ratio:' + ratio + ';border-radius:10px;overflow:hidden;background:#000">' +
      '<iframe data-src="https://www.youtube-nocookie.com/embed/' + vid + (start ? '?start=' + start : '') + '" title="فيديو الشرح" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;border:0" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>' +
      '</div><a href="' + url + '" target="_blank" rel="noopener" style="display:inline-block;margin-top:.35rem;font-size:.85rem;color:#1d4ed8">افتح الفيديو على يوتيوب</a></div>';
    watch(el.querySelector('iframe'));
    el.classList.remove('soon');
  }
  function run() {
    var nodes = document.querySelectorAll('[data-video-slot]');
    for (var i = 0; i < nodes.length; i++) {
      var slot = nodes[i].getAttribute('data-video-slot');
      if (slot && VIDEOS.hasOwnProperty(slot)) mount(nodes[i], slot);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
  window.KB_VIDEOS = VIDEOS;
})();
