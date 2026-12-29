/* 🆕 29/12/2026 البحث بالصوت (طلب الصيدلي، نسخة تجربة): زرار جوه خانة البحث، ومابيظهرش غير لو المتصفح بيدعمه.
   التحويل من صوت لكلام بيعمله المتصفح نفسه، وعلى الموبايل بيبعت الصوت لخدمته (جوجل أو أبل). إحنا مابيوصلناش صوت، وده مكتوب فى /privacy بس (الصيدلي 29/12: جملة التسجيل قصيرة من غير شرح).
   اللي اتسمع بيتكتب فى الخانة ومعاه «راجع الاسم»: أسماء الأدوية المتشابهة فى النطق = خطر صرف غلط. مفتاح الإيقاف فى lib/medawix/html.mjs. الاختبار: test/medawix-voice.test.mjs */
(function (root) {
  var N = {};
  function put(n, words) { words.split(' ').forEach(function (w) { N[w] = n; }); }
  put(1, 'واحد'); put(2, 'اتنين اثنين'); put(3, 'تلاته ثلاثه تلات ثلاث'); put(4, 'اربعه اربع'); put(5, 'خمسه خمس'); put(6, 'سته ست'); put(7, 'سبعه سبع'); put(8, 'تمانيه ثمانيه تمنيه تمن'); put(9, 'تسعه تسع'); put(10, 'عشره عشر');
  put(11, 'حداشر احداشر'); put(12, 'اتناشر اثناشر'); put(13, 'تلتاشر تلاتاشر ثلاثتاشر'); put(14, 'اربعتاشر'); put(15, 'خمستاشر خمسطاشر'); put(16, 'ستاشر سطاشر'); put(17, 'سبعتاشر سبعطاشر'); put(18, 'تمنتاشر تمانتاشر ثمنتاشر'); put(19, 'تسعتاشر تسعطاشر');
  put(20, 'عشرين عشرون'); put(30, 'تلاتين ثلاثين'); put(40, 'اربعين'); put(50, 'خمسين'); put(60, 'ستين'); put(70, 'سبعين'); put(80, 'تمانين ثمانين'); put(90, 'تسعين');
  put(100, 'ميه مايه'); put(200, 'ميتين مايتين'); put(300, 'تلتميه تلتمايه تلاتميه ثلاثميه ثلاثمايه'); put(400, 'ربعميه ربعمايه اربعميه اربعمايه'); put(500, 'خمسميه خمسمايه'); put(600, 'ستميه ستمايه'); put(700, 'سبعميه سبعمايه'); put(800, 'تمنميه تمنمايه تمانميه ثمانميه ثمانمايه'); put(900, 'تسعميه تسعمايه');
  put(1000, 'الف'); put(2000, 'الفين');
  var LEAD = /^(عايز|عاوز|عايزه|عاوزه|عايزك|عاوزك|محتاج|محتاجه|ممكن|هات|هاتلي|جيب|جيبلي|تجيب|تجيبلي|سجل|سجلي|سجللي|تسجل|تسجللي|اكتب|اكتبلي|تكتب|لي|ليا|شوف|شوفلي|دور|دورلي|ابحث|اعرف|على|عن|فيه|عندك|عندكم|سعر|تمن|بكام|كام|دوا|دواء|علاج|علبه|لو|سمحت|فضلك|يا|دكتور|دكتوره)$/, TAIL = /^(بكام|بكم|لو|سمحت|كام|من|فضلك|يا|دكتور|دكتوره)$/;
  function key(w) { return w.replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة$/g, 'ه').replace(/ئ/g, 'ي').replace(/ى$/g, 'ي'); }
  function num(w) { return Object.prototype.hasOwnProperty.call(N, w) ? N[w] : 0; }
  // رقم أصغر من خانة اللي قبله بس: 400 + 7 + 50 صح، و5 ثم 20 من غير «و» رقمين منفصلين
  function joins(sum, last, n, and) {
    if (n >= 100) return n < 1000 && sum >= 1000 && sum % 1000 === 0;
    if (sum % 100 === 0) return true;
    return and && last < 10 && n >= 20;
  }
  // «عايز كونكور خمسة» ← «كونكور 5». أول كلمة فى الاسم مابتتحولش لرقم أبدًا
  function spoken(text) {
    var w = String(text || '').replace(/[.,،؟?!]+(?=\s|$)/g, ' ').trim().split(/\s+/).filter(Boolean), out = [], i, k, n, sum, last, and, half;
    while (w.length > 1 && LEAD.test(key(w[0]))) w.shift();
    while (w.length > 1 && TAIL.test(key(w[w.length - 1]))) w.pop();
    for (i = 0; i < w.length; i++) {
      k = key(w[i]);
      if (i && k === 'نص' && /^(جرام|جم)$/.test(key(w[i + 1] || ''))) { out.push('500', 'مجم'); i++; continue; }
      if (i && /^(جرام|جم)$/.test(k) && !/\d$/.test(out[out.length - 1])) { out.push('1', 'جم'); continue; }
      n = i ? num(k) : 0;
      if (!n) {
        if (/^(ملي|مللي|مليجرام|ملليجرام|ميليجرام|ملجم|ملغ)$/.test(k) && /\d$/.test(out[out.length - 1])) {
          if (/^(جرام|جم)$/.test(key(w[i + 1] || ''))) i++; else if (/^(ملي|مللي)$/.test(k)) continue; // «خمسة ملي» ممكن مجم أو مل ← الرقم لوحده كفاية
          out.push('مجم'); continue;
        }
        out.push(w[i]); continue;
      }
      for (sum = last = n, half = false; i + 1 < w.length; i++) {
        k = key(w[i + 1]); and = false;
        if (k === 'و' && i + 2 < w.length) { and = true; k = key(w[i + 2]); }
        else if (k[0] === 'و' && !num(k) && (num(k.slice(1)) || k === 'ونص')) { and = true; k = k.slice(1); }
        if (and && k === 'نص') { half = true; i += w[i + 1] === 'و' ? 2 : 1; break; }
        n = num(k); if (!n || !joins(sum, last, n, and)) break;
        sum += n; last = n; if (w[i + 1] === 'و') i++;
      }
      out.push(String(half ? sum + .5 : sum));
    }
    return out.join(' ').replace(/(\d) على (?=\d)/g, '$1/');
  }
  // المتصفح بيرجّع كذا احتمال للي اتقال. rank بترجّع درجة الاسم فى الدليل (أقل = أقرب)، والتعادل لاحتمال المتصفح الأول
  function choose(list, rank) {
    var best = '', score = Infinity;
    list.map(spoken).forEach(function (t) { var s = t ? rank(t) : Infinity; if (!best || s < score) { if (t) { best = t; score = s; } } });
    return best;
  }
  // مفيش نتيجة خالص ← ندوّر جوه الجملة على اسم صنف مكتوب كامل: «… اوجمنتين 1 جرام …»
  function inside(t, eng) {
    var w = t.split(' '), n = w.length, best = '', tier = 9, i, end, s, h;
    if (n > 14) return '';
    for (i = 0; i < n; i++) if (eng.starts(w[i])) for (end = n; end > i; end--) { // الأقرب للاسم الأول، والتعادل للجملة الأطول عشان التركيز مايضيعش
      s = w.slice(i, end).join(' '); h = eng.search(s).hits[0]; if (h && h.tier < tier) { best = s; tier = h.tier; }
    }
    return best;
  }
  // {text: اللي يتبحث بيه أو '', heard: اللي اتسمع، near: أسماء قريبة فى النطق للاختيار بالإيد. عمرها ما بتتختار لوحدها}
  function resolve(list, eng) {
    var rank = function (v) { var h = eng.search(v).hits[0]; return h ? h.tier * 100 + h.c : Infinity; };
    var all = list.map(spoken).filter(Boolean), heard = choose(list, rank), text = heard && rank(heard) < Infinity ? heard : '', near = [], seen = {}, i, top;
    for (i = 0; !text && i < all.length; i++) text = inside(all[i], eng);
    top = text ? eng.search(text).hits.slice(0, 4) : [];
    if (!text || top[0].tier > 5 || top[0].tier === 2 || top[0].tier === 3) all.forEach(function (t) { eng.sound(t).forEach(function (x) {
      if (seen[x.q] || top.some(function (h) { return h.x.head === x.name.toLowerCase(); })) return;
      seen[x.q] = true; near.push(x);
    }); });
    return { text: text, heard: heard, near: near.slice(0, 4) };
  }
  var api = { spoken: spoken, choose: choose, resolve: resolve };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  var SR = root.SpeechRecognition || root.webkitSpeechRecognition, b = document.getElementById('mw-mic'), q = document.getElementById('dgq'), say = document.getElementById('mw-heard');
  if (!SR || !b || !q || !say || !root.isSecureContext) return;
  var rec = null, heard = [], failed = '', CHECK = 'راجع الاسم والتركيز قبل ما تختار.', KEYBOARD = ' تقدر تستعمل ميكروفون الكيبورد أو تكتب الاسم.';
  var WHY = {
    'not-allowed': 'الميكروفون مقفول للموقع ده. افتحه من إعدادات المتصفح وجرّب تاني.',
    'service-not-allowed': 'البحث بالصوت مش شغال على المتصفح ده.' + KEYBOARD,
    'language-not-supported': 'المتصفح ده مابيسمعش عربي.' + KEYBOARD,
    'audio-capture': 'مفيش ميكروفون شغال على الجهاز.',
    network: 'البحث بالصوت محتاج نت، والخدمة ماردتش.' + KEYBOARD,
    'no-speech': 'ماسمعتش حاجة. قرّب من الموبايل وجرّب تاني.'
  };
  function tell(t, near) {
    say.textContent = t; say.hidden = !t;
    (near || []).forEach(function (x) { var a = document.createElement('button'); a.type = 'button'; a.dir = 'ltr'; a.textContent = x.name; a.onclick = function (e) { e.stopPropagation(); /* الزرار بيتشال بعد الضغطة، فالدليل يفتكرها ضغطة برة البحث ويقفل النتايج */ look(x.q); tell('اخترت: ' + x.name + '. راجع الاسم والتركيز قبل ما تختار.'); }; say.append(' ', a); });
  }
  function look(t) { q.value = t; q.dispatchEvent(new Event('input', { bubbles: true })); } // من غير focus عشان الكيبورد مايغطيش النتايج
  function state(on) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'وقف التسجيل' : 'ابحث بالصوت'); }
  function done() {
    var list = heard; rec = null; state(false);
    if (!list.length) { tell(failed === 'aborted' ? '' : WHY[failed] || WHY['no-speech']); return; }
    var plain = function () { var t = choose(list, function () { return 0; }); if (!t) return tell(WHY['no-speech']); look(t); tell('سمعت: «' + t + '». ' + CHECK); };
    if (!root.mwEngine) return plain();
    q.value = ''; look(''); // نتيجة قديمة تحت جملة جديدة = غلط فى الاختيار
    root.mwEngine().then(function (g) {
      if (rec || q.value) return; // بدأ يسجل تاني أو يكتب وإحنا بنحمّل
      var r = resolve(list, g.eng);
      if (r.text) { look(r.text); tell('سمعت: «' + r.text + '». ' + CHECK + (r.near.length ? ' ممكن تقصد:' : ''), r.near); }
      else if (r.near.length) tell('سمعت: «' + r.heard + '». ممكن تقصد:', r.near);
      else if (!g.full) plain();
      else tell(r.heard ? 'سمعت: «' + r.heard + '». ماقدرتش أحدد الاسم، قوله تاني.' : WHY['no-speech']);
    }, plain);
  }
  function start() {
    var r = rec = new SR(); heard = []; failed = '';
    r.lang = 'ar-EG'; r.interimResults = true; r.maxAlternatives = 5; r.continuous = false;
    r.onresult = function (e) {
      if (r !== rec) return;
      var last = e.results[e.results.length - 1], l = [], i;
      for (i = 0; i < last.length; i++) if (last[i].transcript.trim()) l.push(last[i].transcript.trim());
      if (l.length) { heard = l; tell('سامعك: ' + l[0]); }
    };
    r.onerror = function (e) { if (r === rec) failed = e.error; };
    r.onend = function () { if (r === rec) done(); };
    try { r.start(); } catch (e) { rec = null; tell(WHY['service-not-allowed']); return; }
    if (root.mwEngine) root.mwEngine().catch(function () {}); // نجهز الدليل وهو بيتكلم
    state(true); tell('بسمعك… قول اسم الدواء والتركيز');
  }
  b.addEventListener('click', function () { if (rec) rec.stop(); else start(); });
  q.addEventListener('input', function (e) { if (e.isTrusted) { if (rec) { var r = rec; rec = null; r.abort(); state(false); } tell(''); } });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-pick],[data-try]')) tell(''); }); // اختار صنف ← جملة «سمعت» خلصت
  document.addEventListener('visibilitychange', function () { if (document.hidden && rec) { heard = []; failed = 'aborted'; rec.abort(); } });
  b.hidden = false;
})(typeof window !== 'undefined' ? window : globalThis);
