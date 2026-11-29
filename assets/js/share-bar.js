(function(){
if(document.getElementById('share-bar'))return;
var url=location.href.split('#')[0],title=(document.title||'').replace(/\s*\|\s*كبسولة المحاسب\s*$/,'');
var enc=encodeURIComponent,txt=enc(title+' - '+url);
var bar=document.createElement('div');bar.id='share-bar';bar.setAttribute('role','group');bar.setAttribute('aria-label','مشاركة الصفحة');
bar.style.cssText='margin:2rem auto 1rem;max-width:900px;padding:1rem;border:1px solid #d5dde5;border-radius:12px;background:#fff;text-align:center;font-family:inherit';
var h=document.createElement('div');h.textContent='أعجبتك الصفحة؟ شاركها مع زميل أو صاحب مشروع';h.style.cssText='font-weight:700;margin-bottom:.6rem;color:#1b2430';bar.appendChild(h);
function a(label,href,bg){var l=document.createElement('a');l.href=href;l.target='_blank';l.rel='noopener noreferrer';l.textContent=label;l.style.cssText='display:inline-block;margin:.25rem;padding:.5rem 1rem;border-radius:8px;color:#fff;background:'+bg+';text-decoration:none;font-weight:700;font-size:.9rem';return l;}
bar.appendChild(a('واتساب','https://wa.me/?text='+txt,'#0f7a3d'));
bar.appendChild(a('فيسبوك','https://www.facebook.com/sharer/sharer.php?u='+enc(url),'#1a5fb4'));
bar.appendChild(a('لينكدإن','https://www.linkedin.com/sharing/share-offsite/?url='+enc(url),'#0a5a8c'));
bar.appendChild(a('تيليجرام','https://t.me/share/url?url='+enc(url)+'&text='+enc(title),'#1c6e9b'));
var c=document.createElement('button');c.type='button';c.textContent='نسخ الرابط';c.style.cssText='margin:.25rem;padding:.5rem 1rem;border-radius:8px;border:1px solid #1b2430;background:#fff;color:#1b2430;font-weight:700;font-size:.9rem;cursor:pointer;font-family:inherit';
c.onclick=function(){function ok(){c.textContent='تم نسخ الرابط';setTimeout(function(){c.textContent='نسخ الرابط';},2000);}
if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(url).then(ok,function(){window.prompt('انسخ الرابط:',url);});}else{window.prompt('انسخ الرابط:',url);}};
bar.appendChild(c);
var f=document.querySelector('main footer')||document.querySelector('footer');
if(f&&f.parentNode)f.parentNode.insertBefore(bar,f);else document.body.appendChild(bar);
})();
