/* 27/12/2026 شريط «ثبّت Medawix» بدل عرض Chrome التلقائي (بيطلع مرة واحدة وبعدها ~90 يوم). طلب الصيدلي: التثبيت من غير التلات نقط.
   نافذة التثبيت نفسها لازم ضغطة من الزائر، ده شرط المتصفح. ✕ أو «إلغاء» بيخفي الشريط أسبوع، والزرار فى آخر الصفحة يفضل موجود. */
(function () {
  var KEY = 'mwInstall1', WAIT = 7 * 86400000, ask = null, bar = null, ua = navigator.userAgent;
  var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // متصفح جوه تطبيق (فيسبوك/انستجرام) مايعرفش يثبّت، فمانعرضش خطوات مش هتشتغل
  var iosOk = ios && /Safari\//.test(ua) && !/FBAN|FBAV|Instagram|Line\/|GSA\//.test(ua);
  function installed() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function snoozed() { try { var t = +localStorage.getItem(KEY) || 0, d = Date.now() - t; return d >= 0 && d < WAIT; } catch (e) { return false; } }
  function snooze() { try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {} }
  function log(step) { if (window.track) track('app_install', { step: step }); }
  function room() { document.documentElement.style.setProperty('--mw-install', bar ? bar.offsetHeight + 'px' : '0px'); }
  function hide() { if (bar) { bar.remove(); bar = null; room(); } }
  function foot(on) {
    var b = document.getElementById('mw-install-foot'), n = document.querySelector('.mw-foot nav');
    if (!on) { if (b) b.remove(); return; }
    if (b || !n) return;
    b = document.createElement('button'); b.type = 'button'; b.id = 'mw-install-foot'; b.textContent = 'ثبّت التطبيق';
    b.addEventListener('click', function () { if (ask) go(); else show(); });
    n.appendChild(b);
  }
  function go() {
    var e = ask; if (!e) return;
    ask = null; hide(); foot(false); // الحدث بيتستعمل مرة واحدة، وChrome بيبعت واحد جديد لو لسه مش متثبّت
    e.prompt();
    e.userChoice.then(function (r) { if (r.outcome !== 'accepted') snooze(); log(r.outcome); });
  }
  function show() {
    if (bar || installed()) return;
    bar = document.createElement('div'); bar.className = 'mw-install'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'تثبيت التطبيق');
    bar.innerHTML = '<img src="/assets/medawix/app-192-any.png" alt="" width="44" height="44"><p><b>ثبّت Medawix</b><span>' +
      (ask ? 'مجاني، ويفتح من الشاشة الرئيسية.' : 'دوس زرار المشاركة فى المتصفح، وبعده «إضافة إلى الشاشة الرئيسية».') + '</span></p>' +
      (ask ? '<button type="button" class="mw-install-go">ثبّت</button>' : '') + '<button type="button" class="mw-install-x" aria-label="إخفاء عرض التثبيت">✕</button>';
    if (ask) bar.querySelector('.mw-install-go').addEventListener('click', go);
    bar.querySelector('.mw-install-x').addEventListener('click', function () { snooze(); hide(); log('closed'); });
    document.body.appendChild(bar); room(); typing(); log('shown');
  }
  // الكيبورد مفتوح: الشريط مايغطيش نتايج البحث
  function typing() { if (bar) bar.hidden = !!(document.activeElement && document.activeElement.matches('input,textarea,select')); }
  document.addEventListener('focusin', typing);
  document.addEventListener('focusout', function () { setTimeout(typing, 250); });
  window.addEventListener('resize', room);
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ask = e; foot(true); if (!snoozed()) show(); });
  window.addEventListener('appinstalled', function () { ask = null; hide(); foot(false); log('installed'); });
  if (iosOk && !installed()) { foot(true); if (!snoozed()) setTimeout(show, 2500); }
})();
