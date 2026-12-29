/* 🆕 24/12/2026 محرك بحث Medawix (طلب الصيدلي): الصيدلي قدامه روشتة مش واضحة وبيكتب الحروف اللي قاريها بس.
   «A g m n 457» = Augmentin 457. بيشتغل بالإنجليزي والعربي والفرانكو والأسماء المكتوبة غلط، وكله على جهاز الزائر.
   الترتيب بالأقرب للي اتكتب، من غير أي تفضيل لأصناف معينة. الاختبار: test/medawix-search.test.mjs */
(function (root) {

  function norm(s) {
    s = String(s || '').toLowerCase();
    if (/[^\x00-\x7f]/.test(s)) s = s.replace(/[٠-٩۰-۹]/g, function (c) { return c.charCodeAt(0) & 15; }).replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/پ/g, 'ب').replace(/چ/g, 'ج').replace(/ڤ/g, 'ف').replace(/گ/g, 'ك');
    return s.replace(/(\d)٬(?=\d{3}(?!\d))/g, '$1').replace(/(\d)[.,٫،](?=\d)/g, '$1·').replace(/[^a-z0-9ء-ي·]+/g, ' ').replace(/·/g, '.').trim();
  }
  // هيكل النطق: العربي والإنجليزي والفرانكو بيطلعوا نفس الحروف الساكنة (أوجمنتين = ogmentin = Augmentin = agmntn)
  var ARMAP = { 'ب': 'b', 'ت': 't', 'ط': 't', 'ث': 't', 'ج': 'g', 'غ': 'g', 'خ': 'k', 'ق': 'k', 'ك': 'k', 'د': 'd', 'ض': 'd', 'ذ': 's', 'ز': 's', 'ظ': 's', 'س': 's', 'ص': 's', 'ش': 's', 'ر': 'r', 'ف': 'f', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'ح': 'h' };
  var ENMAP = { b: 'b', p: 'b', t: 't', g: 'g', j: 'g', k: 'k', q: 'k', d: 'd', z: 's', s: 's', r: 'r', f: 'f', v: 'f', l: 'l', m: 'm', n: 'n', h: 'h' };
  var VMAP = { a: 'a', o: 'o', u: 'o', w: 'o', e: 'i', i: 'i', y: 'i', 'ا': 'a', 'ع': 'a', 'ء': 'a', 'و': 'o', 'ي': 'i' };
  function say(w) { // نطق كلمة: الساكن بحرف واحد فى كل اللغات، والمتحرك a/o/i
    var s = w, o = '', c, k;
    if (/[chkpx]/.test(s)) s = s.replace(/^x/, 'z').replace(/^ps/, 's').replace(/ph/g, 'f').replace(/sch|sh/g, 's').replace(/ch|ck/g, 'k').replace(/th/g, 't').replace(/gh/g, 'g').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/x/g, 'ks');
    if (/\d/.test(s)) s = s.replace(/7/g, 'h').replace(/2/g, 'a').replace(/3/g, 'a').replace(/5/g, 'k').replace(/9/g, 's');
    for (k = 0; k < s.length; k++) {
      c = ARMAP[s[k]] || ENMAP[s[k]] || VMAP[s[k]] || '';
      if (c === 'h' && k > 0) c = '';
      if (c && c !== o[o.length - 1]) o += c;
    }
    return o;
  }
  function bare(p) { var o = '', k, c; for (k = 0; k < p.length; k++) { c = p[k]; if (c === 'a' || c === 'o' || c === 'i') { if (k) continue; c = 'a'; } if (c !== o[o.length - 1]) o += c; } return o; } // الساكن بس، وأول متحرك بيفضل: Omez غير Mez
  function skel(w) { return bare(say(w)); }
  function mask(p) { var m = 0, k, c; for (k = 0; k < p.length; k++) { c = p.charCodeAt(k) - 97; if (c >= 0 && c < 26) m |= 1 << c; } return m; }
  function bits(m) { var c = 0; while (m) { m &= m - 1; c++; } return c; }
  var VOW = /[aeiouyاويه]/;
  var UNIT = /^(mg|mgs|gm|gms|g|gr|gram|ml|mcg|iu|مجم|مج|جم|جرام|مل|وحده|مللي|ملي)$/;
  var FORMS = [
    ['susp', /\bsusp\w*\b|معلق/], ['syr', /\b(syr\w*|elixir)\b|شراب/], ['solution', /\b(solution|sol)\b/], ['tab', /\b(tab\w*|caplet\w*|f\.?c)\b|قرص|اقراص|برشام/], ['cap', /\b(cap|caps|capsules?|softgel\w*)\b|كبسول/],
    ['inj', /\b(inj\w*|amp\w*|vials?|syringe\w*|pen)\b|امبول|حقن|فيال|قلم/], ['cream', /\bcream\b|كريم/], ['oint', /\b(oint\w*)\b|مرهم/], ['gel', /\bgel\b|جل|جيل/], ['drop', /\bdrops?\b|نقط|قطره/],
    ['spray', /\b(spray|inhaler|nebuli\w*|turbuhaler|diskus)\b|بخاخ|سبراي/], ['supp', /\bsupp\w*\b|لبوس|اقماع/], ['sach', /\b(sachets?|eff\w*)\b|فوار|كيس|اكياس/], ['lotion', /\blotion\b|لوشن/], ['shampoo', /\bshampoo\b|شامبو/]
  ];
  var FWORD = /^(susp|suspension|syrup|syr|tab|tabs|tablet|tablets|caplet|caplets|كابليت|كابلت|cap|caps|capsule|capsules|inj|amp|amps|ampoule|vial|vials|cream|oint|ointment|gel|drops|drop|spray|inhaler|supp|sachet|sachets|eff|lotion|shampoo|معلق|شراب|قرص|اقراص|برشام|كبسول|كبسوله|كبسولات|امبول|حقن|حقنه|فيال|كريم|مرهم|جل|جيل|نقط|قطره|بخاخ|سبراي|لبوس|اقماع|فوار|اكياس|كيس|لوشن|شامبو)$/;
  function forms(t) { var o = []; FORMS.forEach(function (f) { if (f[1].test(t)) o.push(f[0]); }); return o; }

  function numsOf(t) { // «1 جم» = 1000 مجم
    var o = [], re = /(\d+(?:\.\d+)?)\s*([a-zء-ي]*)/g, m;
    while ((m = re.exec(t))) {
      o.push(m[1]);
      if (/^(g|gm|gms|gr|gram|جم|جرام)$/.test(m[2])) o.push(String(+(m[1] * 1000).toFixed(3)));
      else if (/^(mg|مجم)/.test(m[2]) && m[1] >= 1000) o.push(String(m[1] / 1000));
    }
    return o;
  }
  // اسم الصنف من غير الأرقام والوحدات: ده اللي الحروف بتتطابق عليه
  function letters(t) { return t.replace(/\d+(\.\d+)?\s*(mg|mcg|gm|g|ml|iu|مجم|مل|جم|جرام|وحده)?(?![a-zء-ي])/g, ' ').replace(/[\d.]+/g, ' ').replace(/ +/g, ' ').trim(); }

  // x لازم يكون فيه en و ar و ing. الأصناف اللي ليها نفس الاسم (كل تركيزات أوجمنتين) بتتشارك فى u، فالمقارنة بتتعمل مرة واحدة
  function index(st, x) {
    var e = norm(x.en), a = x.ar === x.en ? '' : norm(x.ar), k, u, es, as, ing = x.ing || '';
    if (!/[a-z]/.test(e) && /[a-z]/.test(a)) { e = a; a = ''; }
    x.no = numsOf(e + ' | ' + a); x.tx = e + ' ' + a; x.sk = e || a; x.fm = null;
    e = letters(e); a = letters(a); k = e + '|' + a + '|' + ing; u = st.names[k];
    if (!u) {
      es = e.split(' ').slice(0, 4).map(say); as = a ? a.split(' ').slice(0, 3).map(say) : [];
      u = st.names[k] = { e: e, a: a, g: st.ing[ing] || (st.ing[ing] = norm(ing)), pe: es[0], pe2: es[1] ? es[0] + es[1] : '', pa: as[0] || '', k: es.map(bare).join(' '), ka: as.map(bare).join(' '), head: e.split(' ')[0] || a.split(' ')[0] || '', m: 0, lit: false, wc: Math.min(5, e.split(' ').length - 1) * .01, x: [] };
      u.se = ' ' + e; u.sa = ' ' + a; u.sg = ' ' + u.g; u.hay = u.se + '|' + u.sa + '|' + u.sg; u.j = (e + '|' + a).replace(/ /g, ''); st.list.push(u);
      u.km = mask(u.k); u.kam = mask(u.ka); u.pm = mask(bare(u.pe)); u.pm2 = mask(bare(u.pe2)); u.pam = mask(bare(u.pa));
    }
    x.u = u; x.head = u.head; st.fam[u.head] = (st.fam[u.head] || 0) + 1; u.x.push(x);
    return x;
  }

  function parse(v) {
    var value = norm(v).replace(/(\d)(mg|mcg|gm|g|ml|مجم|جم|مل)(?![a-zء-ي])/g, '$1 $2'), franco = /[a-z][23579][a-z]|\b[2357][a-z]{3,}/.test(value); // 7ibiotic
    var raw = franco ? value : value.replace(/([a-zء-ي])(\d)/g, '$1 $2').replace(/(\d)([a-zء-ي])/g, '$1 $2');
    var tk = raw.split(' ').filter(Boolean), o = { words: [], nums: [], form: [], text: raw };
    tk.forEach(function (w, i) {
      if (/^\d+(\.\d+)?$/.test(w)) o.nums.push(w);
      else if (UNIT.test(w) && i && /^\d/.test(tk[i - 1])) { if (/^(g|gm|gms|gr|gram|جم|جرام)$/.test(w)) o.nums[o.nums.length - 1] = String(+(o.nums[o.nums.length - 1] * 1000).toFixed(3)); }
      else if (FWORD.test(w) && (o.words.length || tk.length === 1 ? tk.length > 1 : false)) o.form = o.form.concat(forms(w));
      else o.words.push(w);
    });
    o.units = measures(value);
    o.single = o.words.some(function (w) { return w.length === 1; });
    o.len = o.words.join('').length;
    return o;
  }

  // الأجزاء بنفس الترتيب جوه الاسم. الأقل = الأقرب: بداية الاسم، والحروف الناقصة قليلة (المتحركة أرخص)
  function fit(fr, s, max) {
    var bestC = Infinity, p = -1, i, j, c, at, pos, ch, f;
    while ((p = s.indexOf(fr[0], p + 1)) >= 0 && p < 40) {
      c = p === 0 ? 0 : s[p - 1] === ' ' ? 5 : 11; pos = p + fr[0].length;
      for (i = 1; i < fr.length && c < bestC; i++) {
        f = fr[i]; at = s.indexOf(f, pos); if (at < 0) { c = Infinity; break; }
        for (j = pos; j < at; j++) { ch = s[j]; c += ch === ' ' ? 2.5 : VOW.test(ch) ? .35 : ch === s[j - 1] ? .2 : 1.3; }
        pos = at + f.length;
      }
      if (c < Infinity) for (j = pos; j < s.length && s[j] !== ' '; j++) c += VOW.test(s[j]) ? .15 : .5;
      if (c < bestC) bestC = c;
    }
    return bestC <= max ? bestC : Infinity;
  }
  // فرق النطق: الحرف الساكن = 1، والمتحرك رخيص (بندول / بانادول / panadol). سطرين بس من الجدول عشان السرعة
  var A0 = [], A1 = [], A2 = [];
  function isV(c) { return c === 'a' || c === 'o' || c === 'i'; }
  function dist(a, b, max) {
    var n = a.length, m = b.length, i, j, low, x, y, v, w, t, p = A0, c = A1, pp = A2;
    for (p[0] = 0, j = 1; j <= m; j++) p[j] = p[j - 1] + (isV(b[j - 1]) ? .2 : 1);
    for (i = 1; i <= n; i++) {
      x = a[i - 1]; v = isV(x); c[0] = low = p[0] + (v ? .2 : 1);
      for (j = 1; j <= m; j++) {
        y = b[j - 1]; w = isV(y);
        t = p[j - 1] + (x === y ? 0 : v && w ? .3 : 1);
        if (p[j] + (v ? .2 : 1) < t) t = p[j] + (v ? .2 : 1);
        if (c[j - 1] + (w ? .2 : 1) < t) t = c[j - 1] + (w ? .2 : 1);
        if (i > 1 && j > 1 && x === b[j - 2] && a[i - 2] === y && pp[j - 2] + 1 < t) t = pp[j - 2] + 1;
        c[j] = t; if (t < low) low = t;
      }
      if (low > max) return Infinity; t = pp; pp = p; p = c; c = t;
    }
    return p[m];
  }

  // 26/12/2026 اللي بعد الاسم كله شكل («f c tabs»، «oral drops») ← الاسم مكتوب كامل، فالبدايل تظهر تحته على طول
  function onlyForm(r) { return r.replace(/\bf c\b/g, ' ').trim().split(/ +/).every(function (w) { return !w || w === 'oral' || FWORD.test(w); }); }
  // 25/12/2026 درجة التشابه ترتب داخل الطبقة فقط. لا حالة سوق ولا تكرار اسم يسبق بداية حقيقية.
  function tier(Q, u) {
    var t = Q.joined;
    if (!t || u.e === t || u.a === t) return 0;
    if ((u.e.indexOf(t + ' ') === 0 && onlyForm(u.e.slice(t.length + 1))) ||
        (u.a.indexOf(t + ' ') === 0 && onlyForm(u.a.slice(t.length + 1)))) return 0;
    if (u.e.indexOf(t) === 0 || u.a.indexOf(t) === 0) return 1;
    if (u.se.indexOf(' ' + t) >= 0 || u.sa.indexOf(' ' + t) >= 0) return 2;
    if (u.e.indexOf(t) >= 0 || u.a.indexOf(t) >= 0) return 3;
    if (!Q.single && u.m < Infinity) return u.sg.indexOf(' ' + t) >= 0 ? 5 : 4;
    return 8;
  }
  function compare(a, b) {
    return a.tier - b.tier || a.c - b.c || (a.x.extra || 0) - (b.x.extra || 0) || (a.x.source || 0) - (b.x.source || 0) || (a.x.sk < b.x.sk ? -1 : a.x.sk > b.x.sk ? 1 : a.x.i - b.x.i);
  }
  function finish(out) {
    var best = Infinity, seen = Object.create(null);
    out.forEach(function (h) { if (h.tier === 8) best = Math.min(best, h.c); });
    var hits = out.sort(compare).filter(function (h) {
      if (h.tier === 8 && h.c > best + 4) return false;
      // نفس الرابط ونفس النص والمادة فقط. تشابه الأسماء أو السعر وحده لا يثبت هوية العبوة.
      if (!h.x.slug) return true;
      var key = h.x.slug + '|' + h.x.tx + '|' + h.x.u.g;
      if (seen[key]) return false;
      seen[key] = true; return true;
    });
    hits.forEach(function (h) { h.suggestion = h.tier >= 6; });
    return { hits: hits, near: !!hits.length && hits[0].suggestion };
  }
  function measure(n, unit) {
    if (/^(g|gm|gms|gr|gram|جم|جرام)$/.test(unit)) return +(n * 1000).toFixed(4) + 'mg';
    if (/^(mg|mgs|مج|مجم)$/.test(unit)) return +n + 'mg';
    if (/^(مل|مللي|ملي|ml)$/.test(unit)) return +n + 'ml';
    if (/^(iu|وحده)$/.test(unit)) return +n + 'iu';
    return +n + unit;
  }
  function measures(t) {
    var out = [], re = /(\d+(?:\.\d+)?)\s*([a-zء-ي]+)/g, m;
    while ((m = re.exec(t))) if (UNIT.test(m[2])) out.push(measure(m[1], m[2]));
    return out;
  }
  function numCost(Q, x) {
    for (var i = 0; i < Q.nums.length; i++) if (x.no.indexOf(Q.nums[i]) < 0) return Infinity;
    if (Q.units.length) {
      if (!x.units) x.units = measures(x.tx);
      for (i = 0; i < Q.units.length; i++) if (x.units.indexOf(Q.units[i]) < 0) return Infinity;
    }
    return 0;
  }
  function formCost(Q, x) {
    if (!Q.form.length) return 0; if (!x.fm) x.fm = forms(x.tx);
    return Q.form.some(function (f) { return x.fm.indexOf(f) >= 0; }) ? 0 : 6;
  }
  function rest(s, p) { for (var c = 0; p < s.length && s[p] !== ' '; p++) c += VOW.test(s[p]) ? .15 : .35; return c; }
  function exact(Q, u) { // الاسم مكتوب صح (كله أو أوله)، أو المادة الفعالة
    var w = Q.words, s, c = Infinity, i, p, j, worst;
    for (i = 0; i < w.length; i++) if (u.hay.indexOf(w[i]) < 0) { // أسرع استبعاد. الباقي: alphachymotrypsin = Alpha Chymotrypsin
      if (Q.glued.length < 5) return c; p = u.j.indexOf(Q.glued); return p === 0 || (p > 0 && u.j[p - 1] === '|') ? 2 : c;
    }
    for (j = 0; j < 2; j++) {
      s = j ? u.sa : u.se; if (s.length < 2) continue;
      if (s.indexOf(Q.joined) === 1) { p = rest(s, Q.joined.length + 1); return p ? Math.min(2.4, .5 + p) : 0; }
      for (i = 0, worst = 0; i < w.length; i++) { p = s.indexOf(w[i]); if (p < 0) { worst = Infinity; break; } worst = Math.max(worst, p === 1 ? 1.5 : s.indexOf(Q.sp[i]) >= 0 ? 2.5 : 6); }
      if (worst < c) c = worst;
    }
    if (c > 5 && u.g) { for (i = 0, worst = 0; i < w.length; i++) { p = u.sg.indexOf(Q.sp[i]); worst = Math.max(worst, p === 0 ? 4 : p > 0 ? 5 : u.se.indexOf(Q.sp[i]) >= 0 ? 3 : Infinity); } if (worst < c) c = worst; }
    return c;
  }

  /* بيرجّع {hits:[{x, c}], near} — near = أحسن نتيجة مش مكتوبة بالظبط كده، دي أقرب أسماء للحروف. */
  function search(st, v) {
    var Q = parse(v), L = st.list, N = Q.nums.length > 0, i, j, u, c, nc, out = [], full = false, good = false, m;
    if (!Q.words.length && !Q.nums.length) return { hits: [], near: false };
    Q.joined = Q.words.join(' '); Q.glued = Q.words.join('');
    Q.sp = Q.words.map(function (w) { return ' ' + w; });
    if (N) L = L.filter(function (u) { return u.x.some(function (x) { return numCost(Q, x) < Infinity; }); });
    var add = function (u, c) {
      var level = tier(Q, u);
      // التهجئات اللي اتراجعت في اختبارات البحث. الاسم العربي المولّد للبحث فقط مش اسم العبوة.
      if ((Q.joined === 'كونكر' && u.head === 'concor') || (Q.joined === 'بندول' && u.head === 'panadol')) level = Math.min(level, 6);
      for (j = 0; j < u.x.length; j++) { nc = N ? numCost(Q, u.x[j]) : 0; if (nc < Infinity && !formCost(Q, u.x[j])) out.push({ x: u.x[j], tier: u.x[j].aliasOnly && /[ء-ي]/.test(Q.joined) && level < 4 ? 7 : level, c: c + nc + (u.x[j].st ? 1.2 : 0) + u.wc }); }
    };
    if (!Q.words.length) { L.forEach(function (u) { add(u, 0); }); return finish(out); } // رقم بس
    if (Q.single && N && /^[a-z]\s*\d+/.test(Q.text)) {
      var token = new RegExp('\\b' + Q.words[0] + '\\s*' + Q.nums[0] + '\\b');
      L.forEach(function (u) {
        if (Q.words.slice(1).some(function (w) { return u.hay.indexOf(w) < 0; })) return;
        u.x.forEach(function (x) {
          if (token.test(x.tx) && !formCost(Q, x) && numCost(Q,x) === 0)
            out.push({x:x, tier:x.tx.search(token) === 0 ? 1 : 2, c:0});
        });
      });
      return finish(out);
    }
    if (Q.len < 2) return { hits: [], near: false };
    if (!Q.single) {
      for (i = 0; i < L.length; i++) {
        c = L[i].m = exact(Q, L[i]); if (c === Infinity) continue;
        add(L[i], c); if (c < 5.9) good = true; if (!c || (c > 1.4 && c < 5.9 && Q.words.length > 1)) full = true;
      }
      if (full || (good && Q.len < 4)) return finish(out);
    }
    if (Q.len < 3) return finish(out);
    // مش مكتوب كده بالظبط: حروف متقطعة، أو نطق (عربي/فرانكو)، أو غلطة كتابة
    var ar = /[ء-ي]/.test(Q.glued), fr = Q.words, many = fr.length > 1, ks = fr.map(skel).filter(Boolean), said = say(Q.glued), whole = bare(said), kf = many ? ks : [whole], km = mask(ks.join('')), wm = mask(whole),
      lim = 3 + Q.len * 1.1, dm = whole.length < 4 ? 1.3 : whole.length < 7 ? 1.9 : 2.6, dmi = Math.floor(dm), loose = whole.length > 2 && !(Q.single && many), enough = ks.join('').length > 1, done = {}, ex = !Q.single;
    var near = function (p, pm) { // القناع بيستبعد أغلب الأسماء من غير أي مقارنة: كل حرف ساكن ناقص بيكلّف 1 على الأقل
      if (!p || bits(wm & ~pm) > dmi || bits(pm & ~wm) > dmi) return;
      var d = done[p]; if (d === undefined) d = done[p] = dist(said, p, dm);
      if (d <= dm) m = Math.min(m, .3 + d * 2.5);
    };
    out = [];
    for (i = 0; i < L.length; i++) {
        u = L[i]; m = Infinity; c = ex ? u.m : Infinity; // c = المطابقة الحرفية من اللفة الأولى
        var inE = enough && !(km & ~u.km), inA = enough && u.ka && !(km & ~u.kam);
        if (many) m = ar ? u.a ? fit(fr, u.a, lim) : Infinity : fit(fr, u.e, lim);
        if (inE) m = Math.min(m, (many && ar && !u.a ? 1.5 : 3) + fit(kf, u.k, lim)); // الحروف اتكتبت بلغة الاسم وماطابقتش حرفيًا ← النطق لوحده أضعف
        if (inA) m = Math.min(m, (many && !ar ? 1.5 : 3) + fit(kf, u.ka, lim));
        if (loose) {
          near(u.pe, u.pm); near(u.pe2, u.pm2); near(u.pa, u.pam);
          if (u.g && whole.length > 3 && m > 5 && st.say[u.g] === undefined) st.say[u.g] = ' ' + u.g.split(' ').slice(0, 5).map(skel).join(' ') + ' ';
          if (u.g && whole.length > 3 && m > 5 && st.say[u.g].indexOf(' ' + whole + ' ') >= 0) m = 5;
        }
        if (m < Infinity) m -= Math.min(.45, Math.log(st.fam[u.head] || 1) * .15); // التعادل: الاسم اللي ليه تركيزات وأشكال أكتر الأول (panadol قبل bienadol)
        u.lit = c < 5.9; if (c < m) m = c;
        if (m < Infinity) add(u, m);
    }
    return finish(out);
  }
  // 29/12/2026 البحث بالصوت: جوجل بيكتب «جلفس» «قلبظ». نطق متساهل: ف=ب وج=ق ومن غير متحركات. اقتراح أسماء بس، مابيدخلش فى ترتيب البحث
  function soft(w) { return say(w).replace(/f/g, 'b').replace(/g/g, 'k'); }
  function loose(w) { return soft(w).replace(/[aoi]/g, '').replace(/(.)\1+/g, '$1'); }
  var KIND = /^(مناديل|منديل|كريم|شامبو|صابون|صابونه|معجون|فرشه|فرشاه|غسول|لوشن|زيت|سيروم|ماسك|بلسم|حفاضات|حفاضه|فوط|قطن|شاش|لبن|حليب|مزيل|عطر|واقي|مرطب|جهاز)$/;
  function sound(st, v) {
    var Q = parse(v), a = loose(Q.words[0] || ''), b = Q.words[1] ? loose(Q.words[0] + Q.words[1]) : '', o = {}, l, best, said = soft(Q.words[0] || '');
    var min = Q.nums.length ? 2 : 3; // اسم قصير (ميبو) مابيتقترحش غير لو التركيز اتقال، وإلا كل الأسماء القصيرة هتطلع
    if (a.length < min && b.length < 4) return [];
    if (st.arN !== st.list.length) { // «مناديل وايت»: أول كلمة عربي نوع مش اسم. كلمة على أكتر من 3 أسماء إنجليزي = مش اسم صنف
      st.arN = st.list.length; st.arW = {}; st.list.forEach(function (u) { var w = u.a.split(' ')[0]; if (w) (st.arW[w] = st.arW[w] || {})[u.head] = 1; });
    }
    st.list.forEach(function (u) {
      if (!/^[a-z]{3}/.test(u.head) || o[u.head]) return;
      if (u.lo === undefined) { u.lo = loose(u.head); u.a1 = u.a.split(' ')[0]; if (u.a1 && (Object.keys(st.arW[u.a1]).length > 3 || KIND.test(u.a1))) u.a1 = ''; u.la = loose(u.a1); } // والاسم العربي: Forxiga مكتوبة بـ x ومنطوقة ج
      if (!((a.length >= min && (u.lo === a || u.la === a)) || (b.length > 3 && (u.lo === b || u.la === b)))) return;
      if (u.x.some(function (x) { return !x.st && numCost(Q, x) < Infinity && !formCost(Q, x); })) o[u.head] = Math.min(dist(said, soft(u.head), 9), u.a1 ? dist(said, soft(u.a1), 9) : 9);
    });
    l = Object.keys(o).sort(function (x, y) { return o[x] - o[y] || st.fam[y] - st.fam[x] || (x < y ? -1 : 1); }); // الأقرب نطقًا بالمتحركات
    best = o[l[0]]; l = l.filter(function (h) { return o[h] <= best + .5; });
    return l.map(function (h) { return { name: h[0].toUpperCase() + h.slice(1), q: [h].concat(Q.nums).join(' ') }; });
  }
  function starts(st, v) { // أول كلمة = اسم صنف كامل، مش أوله بس
    var w = parse(v).words[0]; if (!w || w.length < 4) return false; w += ' ';
    return st.list.some(function (u) { return (u.e + ' ').indexOf(w) === 0 || (u.a + ' ').indexOf(w) === 0; });
  }
  function create() {
    var st = { list: [], names: {}, ing: {}, fam: {}, say: {} };
    return {
      add: function (x) { return index(st, x); },
      // 26/12/2026 نفس العلبة باسم تاني فى مصدر تاني: البحث بالاسم التاني يوصل لنفس الصنف، ويظهر مرة واحدة
      alias: function (x, d) { return index(st, { as: x, i: x.i, slug: x.slug, en: d.sup ? d.en : d.ar, ar: d.sup ? d.ar : d.find, ing: d.ing, aliasOnly: !d.sup }); },
      sound: function (v) { return sound(st, v); }, starts: function (v) { return starts(st, v); },
      search: function (v) {
        var r = search(st, v), seen = {};
        r.hits = r.hits.filter(function (h) { if (h.x.as) h.x = h.x.as; if (seen[h.x.i]) return false; return (seen[h.x.i] = true); });
        return r;
      }
    };
  }
  var api = { compare: compare, norm: norm, say: say, skel: skel, parse: parse, create: create };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MwSearch = api;
})(typeof window !== 'undefined' ? window : globalThis);
