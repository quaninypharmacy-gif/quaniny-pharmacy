/* كتالوج /products: زرار «أضف للسلة» + البحث. الملف ده بيتحمّل فى صفحات الكتالوج بس.
   فهرس البحث (/products/search-index.json) بيتجاب أول ما الزبون يكتب، مش مع الصفحة. */
(function () {
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-med]');
    if (!b || b.style.display === 'none') return; // 26/11: غير متوفر — الزرار متخبي ومكانه واتساب
    var m; try { m = JSON.parse(b.getAttribute('data-med')); } catch (_) { return; }
    if (addToCart(m.id, m) === false) { e.preventDefault(); return; }
    var t = b.textContent;
    b.textContent = 'تمت الإضافة ✓'; b.classList.add('added');
    setTimeout(function () { b.textContent = t; b.classList.remove('added'); }, 1600);
  });

  // 🆕 22/11/2026 متوفر / غير متوفر — availability.json فيه أرقام الأصناف الغير متوفرة بس (الـ ERP بيرفعه كل
  // ساعة على quaniny-images). لو الملف مااتقراش العلامات تفضل فاضية: من غير حالة مش متأكدين منها.
  // 🆕 23/11/2026 عقد v2: checked_at = آخر قراءة ناجحة من السيستم. أقدم من 48 ساعة (قرار الصيدلي 23/11) ← «اسأل عن
  // التوفر» بدل حالة ممكن تكون قديمة، حتى لو الصفحة مفتوحة من بدري. seq بيمنع نسخة أقدم توصل متأخر تغطي على أحدث.
  // الملف بكاش 5 دقايق على الـ CDN، فالتحديث كل 30 دقيقة وعند الرجوع للصفحة أو للنت كفاية.
  var flags = document.querySelectorAll('.stock-flag[data-pid]');
  // 🆕 23/11/2026 المصدر الأساسي R2 (bucket خاص، بيتقرا من Pages Function وبيتحدّث كل ساعة)، والملف الثابت على
  // Pages احتياطي لو R2 مارجعش. لو الاحتياطي أقدم، seq و checked_at بيحموا: مش هيغطي على أحدث، ولو قدّم ← «اسأل».
  // 26/11/2026 الجلب والقراءة اتنقلوا app.js (avGet/avParse/avStale) عشان السلة بتستخدمهم كمان
  var av = null, lastFetch = 0;
  // 🆕 26/11/2026 (قرار الصيدلي 26/11) غير متوفر مؤكد ← «أضف للسلة» يتخبى ومكانه «اسأل على واتساب» برسالة فيها
  // اسم الصنف. لو رجع متوفر أو الحالة قدمت (أقدم من 48 ساعة) الزرار يرجع — المنع على المؤكد بس.
  function setBuy(flag, out) {
    var btn = flag.parentNode && flag.parentNode.querySelector('button.add-btn[data-med]');
    if (!btn) return; // أصناف الروشتة: «اطلبه بروشتة» زي ما هو
    var wa = btn.nextElementSibling && btn.nextElementSibling.classList.contains('wa-btn') ? btn.nextElementSibling : null;
    if (out && !wa) {
      var m; try { m = JSON.parse(btn.getAttribute('data-med')); } catch (_) { return; }
      wa = document.createElement('a');
      wa.className = btn.className.replace(/\badded\b/, '') + ' wa-btn';
      wa.href = waAsk(m.n, m.u); wa.target = '_blank'; wa.rel = 'noopener';
      wa.textContent = flag.closest('.med-buy') ? 'اسأل الصيدلي على واتساب' : 'اسأل على واتساب';
      btn.parentNode.insertBefore(wa, btn.nextSibling);
    }
    btn.style.display = out ? 'none' : '';
    if (wa) wa.style.display = out ? '' : 'none';
  }
  // 31/12/2026 نفس الحالة اللي قدام الزبون تتكتب فى بيانات Product لجوجل. مش مكتوبة فى الصفحة الثابتة عشان بتتغير كل ساعة.
  // الحالة قديمة أو مش معروفة ← من غير availability.
  function setLd(state) {
    document.querySelectorAll('script[type="application/ld+json"]').forEach(function (s) {
      var d; try { d = JSON.parse(s.textContent); } catch (_) { return; }
      if (!d.offers) return;
      if (state) d.offers.availability = 'https://schema.org/' + state; else delete d.offers.availability;
      s.textContent = JSON.stringify(d);
    });
  }
  function renderFlags() {
    if (!av) return; // لسه مفيش بيانات سليمة — العلامة تفضل فاضية
    var stale = avStale(av);
    if (box) box.querySelectorAll('[data-result-id]').forEach(updateStock);
    flags.forEach(function (el) {
      var no = !stale && av.out[el.getAttribute('data-pid')];
      var big = el.closest('.med-buy');
      el.className = 'stock-flag ' + (stale ? 'is-ask' : no ? 'is-out' : 'is-in');
      el.textContent = stale ? 'اسأل عن التوفر'
        : no ? (big ? 'غير متوفر حاليًا — اسأل الصيدلي عن البديل أو ميعاد توفره' : 'غير متوفر حاليًا') : '✓ متوفر';
      setBuy(el, !!no);
      if (big) setLd(stale || !av.checked ? '' : no ? 'OutOfStock' : 'InStock');
    });
  }
  function loadAv() {
    lastFetch = Date.now();
    avGet(0)
      .then(function (a) {
        var n = avParse(a);
        if (!n) return; // ملف بايظ — نسيب اللي معانا
        if (av && n.seq < av.seq) return; // نسخة أقدم وصلت متأخر
        av = n;
        renderFlags();
      })
      .catch(function () { renderFlags(); }); // الجلب فشل: نفحص صلاحية اللي معانا (ممكن يكون قدم)
  }
  if ((flags.length || document.getElementById('medq')) && window.fetch) {
    loadAv();
    setInterval(function () { renderFlags(); if (!document.hidden && Date.now() - lastFetch > 30 * 60000) loadAv(); }, 10 * 60000);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) return;
      renderFlags(); // الصلاحية الأول، من غير ما نستنى الشبكة
      if (Date.now() - lastFetch > 5 * 60000) loadAv();
    });
    window.addEventListener('online', loadAv);
  }

  // 25/12/2026: لو استضافة الصور مش متاحة، نفس مكان الصورة يفضل محجوز باسم الصنف والشعار المحلي.
  function fallbackPhoto(img) {
    if (img.matches('img.med-shot')) {
      var blank = document.createElement('i'); blank.className = 'med-blank'; blank.setAttribute('aria-hidden','true');
      img.replaceWith(blank); return;
    }
    if (!img.matches('.med-photo:not(.med-thumb) > img')) return;
    var holder = img.parentNode, card = holder.closest('.med-card');
    var name = card ? card.querySelector('.prod-name') : document.querySelector('h1');
    var en = card ? card.querySelector('.prod-brand') : document.querySelector('h1 + p[dir="ltr"]');
    holder.classList.add('med-thumb');
    holder.innerHTML = '<img src="/logo.webp" alt="" width="40" height="40"><span class="mt-ar"></span>';
    holder.lastElementChild.textContent = name ? name.textContent : img.alt;
    if (en) {
      var subtitle = document.createElement('span');
      subtitle.className = 'mt-en'; subtitle.dir = 'ltr'; subtitle.textContent = en.textContent;
      holder.appendChild(subtitle);
    }
  }
  document.addEventListener('error', function (e) { if (e.target.tagName === 'IMG') fallbackPhoto(e.target); }, true);
  document.querySelectorAll('.med-photo > img').forEach(function (img) {
    if (img.complete && !img.naturalWidth) fallbackPhoto(img);
  });
  var q = document.getElementById('medq'), box = document.getElementById('medres');
  if (!q || !box) return;
  var loading = null, moreLoading = null, revision = 0, t;

  // تطبيع عربي/إنجليزي: الهمزات، التاء المربوطة، الألف المقصورة، التشكيل، والحروف اللي بتتكتب بأكتر من شكل —
  // عشان «بانادول» و«بنادول» و«Panadol» يوصلوا لنفس الصنف
  function norm(s) {
    // 25/12/2026: الرقم جزء من اسم الصنف. ٤٥٧ = 457، و50 ماينفعش يطابق 500 أو 0.50.
    var text = String(s || '').toLowerCase()
      .replace(/[٠-٩۰-۹]/g, function (d) { return d.charCodeAt(0) & 15; })
      .replace(/([1-9]\d{0,2})[,٬](?=\d{3}(?!\d))/g, '$1')
      .replace(/(\d)[٫,،](?=\d)/g, '$1.')
      .replace(/[ً-ْـ]/g, '')
      .replace(/[أإآا]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
    return (text.match(/[a-zء-ي]+|\d+(?:\.\d+)?/g) || []).join(' ');
  }
  // المد جوه الكلمة بيتشال («بانادول» = «بنادول»)، والحرف المكرر واحد
  function loose(s) { return s.replace(/(\S)ا(?=\S)/g, '$1').replace(/([a-zء-ي])\1+/g, '$1'); }

  // 25/12/2026 محرك الحروف المتقطعة بنفس ترتيب الدليل. لو السكربت ماوصلش يفضل البحث الأساسي.
  var engine = window.MwSearch;
  function tidy(s) {
    return String(s || '').replace(/[٠-٩۰-۹]/g, function (d) { return d.charCodeAt(0) & 15; })
      .replace(/([1-9]\d{0,2})[,٬](?=\d{3}(?!\d))/g, '$1').replace(/(\d)[٫،](?=\d)/g, '$1.');
  }
  function indexFile(url, extra) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw Error('HTTP ' + r.status);
      return r.json();
    }).then(function (rows) {
      if (engine) {
        var search = engine.create();
        return new Promise(function (resolve, reject) {
          function batch(start) {
            try {
              var end = Math.min(start + 600, rows.length);
              for (var i = start; i < end; i++) {
                var row = rows[i];
                search.add({ i: i, r: row, slug: extra ? '' : row[0], extra: +extra, source: extra ? 0 : row[5],
                  aliasOnly: extra ? !!(row[4] & 2) : !row[1], en: tidy(extra ? row[0] : row[2]), ar: tidy(extra ? row[1] : row[1] || row[6]),
                  ing: extra ? row[2] : row[3], st: extra ? row[4] >> 2 : 0 });
              }
              if (end === rows.length) resolve({ engine: search, rows: rows }); else setTimeout(batch, 0, end);
            } catch (err) { reject(err); }
          }
          batch(0);
        });
      }
      return rows.map(function (r) {
        var s = norm((extra ? [r[0], r[1], r[2]] : [r[1], r[2], r[3], r[6]]).join(' '));
        return { r: r, n: ' ' + s + ' ', l: ' ' + loose(s) + ' ' };
      });
    });
  }
  function load() {
    if (!loading) loading = indexFile(engine ? '/products/search-list.json' : '/products/search-index.json', false).catch(function (err) {
      loading = null; throw err;
    });
    return loading;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // 25/12/2026 نكمّل باقي السوق حتى لو أول فهرس طلع خمس نتايج.
  function loadMore() {
    if (!moreLoading) moreLoading = indexFile('/products/search-more.json', true).catch(function (err) {
      moreLoading = null; throw err;
    });
    return moreLoading;
  }
  function pick(list, v, max) {
    function terms(s) {
      // B12 لازم يفضل اسم واحد، مش أي صنف اسمه فيه b وعلبته 12 قرص.
      return s.match(/\b[a-z] \d+(?:\.\d+)?|\S+/g).map(function (w) {
        return /\d/.test(w) ? ' ' + w + ' ' : w;
      });
    }
    var words = terms(v), lw = terms(loose(v)), hits = [];
    var fuzzy = loose(v).length >= 2;
    for (var i = 0; i < list.length && hits.length < max; i++) {
      var x = list[i];
      if (words.every(function (w) { return x.n.indexOf(w) >= 0; }) || (fuzzy && lw.every(function (w) { return x.l.indexOf(w) >= 0; }))) hits.push(x.r);
    }
    return hits;
  }
  var ST = ['', 'غير متوفر في السوق', 'لسه مانزلش السوق', 'ملغي', 'مستورد غير مسجل في مصر'];
  function moreRow(r) {
    var rx = r[4] & 1, ar = r[4] & 2 ? '' : r[1], st = ST[r[4] >> 2];
    var href = rx ? '/delivery?mode=rx&drug=' + encodeURIComponent(r[0])
      : 'https://wa.me/' + WA + '?text=' + encodeURIComponent('السلام عليكم، عايز أسأل عن ' + r[0] + '. موجود عندكم أو فيه بديل؟');
    return '<li><a href="' + esc(href) + '"' + (rx ? '' : ' target="_blank" rel="noopener"') + '><b>' + (ar ? esc(ar) : '<bdi dir="ltr">' + esc(r[0]) + '</bdi>') + '</b><span>' +
      'صنف سوق · ' + (st ? st + ' · ' : r[3] ? 'حوالي ' + esc(r[3]) + ' جنيه · ' : '') + '<bdi dir="ltr">' + esc(ar ? r[0] : r[2].slice(0, 60)) + '</bdi></span><em>' + (rx ? 'بروشتة' : 'اسأل عنه') + '</em></a></li>';
  }
  function ranked(index, v, max, extra) {
    if (!engine) return { rows: pick(index, v, max), near: false };
    var matching = index.engine.search(tidy(q.value)).hits;
    // الدمج قبل الحد مع الاحتفاظ بحالة كل مصدر ورابطه.
    return { hits: matching };
  }
  function display(hits) {
    var active = document.activeElement, href = active && box.contains && box.contains(active) && active.getAttribute('href');
    var shown = hits.slice(0, 32), suggested = false, parts = [];
    shown.forEach(function (h) {
      if (h.suggestion && !suggested) {
        parts.push('<li class="med-near">اقتراحات لأسماء قريبة في الكتابة فقط. راجع الاسم والتركيز.</li>');
        suggested = true;
      }
      parts.push(h.x.extra ? moreRow(h.x.r) : itemRow(h.x.r));
    });
    box.innerHTML = shown.length ? '<ul>' + parts.join('') + '</ul>' + (hits.length > shown.length ?
      '<p class="med-none">ظاهر أول 32 نتيجة. ضيف التركيز أو حجم العبوة عشان تحدد الصنف.</p>' : '') : '';
    if (box.querySelectorAll) box.querySelectorAll('[data-result-id]').forEach(updateStock);
    if (href) {
      var same = Array.from(box.querySelectorAll('li a')).find(function (a) { return a.getAttribute('href') === href; });
      (same || q).focus({ preventScroll:true });
      if (same) same.scrollIntoView({block:'nearest'});
    }
  }
  function updateStock(el) {
    var id = el.getAttribute('data-result-id');
    var state = !av || !av.checked || avStale(av) ? 'ask' : av.out[id] ? 'out' : 'in';
    el.setAttribute('data-stock', state);
    el.textContent = state === 'ask' ? 'اسأل عن التوفر' : state === 'in' ? 'متوفر في شبين' : 'غير متوفر في شبين';
  }
  function clearResults() {
    clearTimeout(t); revision++; box.innerHTML = '';
  }
  function retry(message) {
    return '<p class="med-none">' + message + ' <button type="button" data-retry>جرّب تاني</button></p>';
  }
  function run() {
    clearResults();
    var id = revision, v = norm(q.value);
    if (v.length < 2) { box.innerHTML = '<p class="med-none">اكتب حرفين على الأقل عشان تبدأ البحث.</p>'; return; }
    function current() { return revision === id && norm(q.value) === v; }
    box.innerHTML = '<p class="med-none">بندوّر…</p>';
    load().then(function (idx) {
      if (!current()) return;
      var first = ranked(idx, v, 33, false), hits = first.rows;
      if (first.hits) display(first.hits);
      else box.innerHTML = results(hits.slice(0,32));
      box.insertAdjacentHTML('beforeend', '<div class="med-rest"><p class="med-none">بنكمّل البحث في باقي السوق…</p></div>');
      var tail = box.lastElementChild;
      loadMore().then(function (more) {
        if (!current()) return;
        var second = ranked(more, v, 12, true), rest = second.rows;
        if (first.hits && second.hits) {
          var merged = first.hits.concat(second.hits).sort(engine.compare);
          if (merged.length) { display(merged); return; }
          hits = rest = [];
        }
        tail.innerHTML = rest.length ? '<p class="med-none">أصناف تانية في السوق — اسأل عن توفرها</p><ul>' + rest.map(moreRow).join('') + '</ul>'
          : hits.length ? '' : '<p class="med-none">مش لاقيين الصنف ده — <a href="/delivery?mode=rx">صوّر الروشتة</a> أو <a href="https://wa.me/' + WA + '" target="_blank" rel="noopener">اسألنا على واتساب</a>.</p>';
      }, function () {
        if (current()) tail.innerHTML = retry('النتايج ناقصة. باقي أصناف السوق ماحمّلتش.');
      });
    }, function () { if (current()) box.innerHTML = retry('الكتالوج ماحمّلش. اتأكد من النت.'); });
  }
  function results(hits) {
    return hits.length ? '<ul>' + hits.map(itemRow).join('') + '</ul>' : '';
  }
  function itemRow(r) {
      var photo = r[8] ? '<img class="med-shot" loading="lazy" decoding="async" alt="" width="56" height="56" src="' + esc(r[8]) + '">' : '<i class="med-blank" aria-hidden="true"></i>';
      var flag = r[5] ? '<small>صنف سوق · اسأل عن التوفر</small>' : r[7] ? '<small data-result-id="' + r[7] + '">اسأل عن التوفر</small>' : '';
      return '<li><a class="med-hit" href="/products/' + r[0] + '">' + photo + '<b>' + (r[1] ? esc(r[1]) : '<bdi dir="ltr">' + esc(r[2]) + '</bdi>') + '</b><span dir="ltr">' + esc(r[1] ? r[2] : String(r[3]).slice(0, 60)) + '</span>' + flag + '<em>' +
        (r[5] ? (r[4] ? 'حوالي ' + esc(r[4]) + ' جنيه' : 'اسأل عن السعر') : esc(r[4]) + ' جنيه') + '</em></a></li>';
  }
  q.addEventListener('input', function () {
    clearResults();
    if (q.value.trim().length >= 2) {
      if (window.innerWidth < 641 && q.getBoundingClientRect().top > 90) q.scrollIntoView({ block: 'start' });
      t = setTimeout(run, 80);
    }
  });
  var find = document.getElementById('med-find');
  if (find) find.addEventListener('click', function () { q.focus(); run(); });
  q.addEventListener('focus', function () { load().catch(function () {}); }, { once: true });
  // نستخدم القيمة اللي رجّعها المتصفح عند الرجوع من الصنف، من غير حفظ البحث في الرابط أو التخزين المحلي.
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) return;
    setTimeout(function () {
      if (q.value.trim().length >= 2 && !box.firstChild && !revision) run();
    }, 0);
  });
  box.addEventListener('click', function (e) {
    if (e.target.matches('[data-retry]')) { q.focus(); run(); }
  });
  q.closest('.med-search').addEventListener('keydown', function (e) {
    if (e.isComposing) return;
    if (e.key === 'Escape' && box.firstChild) { e.preventDefault(); clearResults(); q.focus(); return; }
    if (e.target === q && e.key === 'Enter') { e.preventDefault(); run(); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    var links = Array.from(box.querySelectorAll('li a')), i = links.indexOf(e.target);
    if (!links.length || (i < 0 && e.target !== q)) return;
    e.preventDefault();
    (e.key === 'ArrowDown' ? links[Math.min(i + 1, links.length - 1)] : links[i - 1] || q).focus();
  });
})();
