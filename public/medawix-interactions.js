/* 🆕 29/12/2026 «افحص التداخلات» فى روشتتي. بيعرض جملة النشرة الرسمية زي ما هي، ومفيش درجة خطورة ولا نصيحة من عندنا.
   «مالقيناش» عمرها ما تتكتب «آمن». الفحص كله على الجهاز: الملف بينزل كامل، وأسماء الروشتة مابتتبعتش لأي مكان.
   البيانات: tools/medawix-interactions.mjs (نشرات FDA). الاختبار: test/medawix-interactions.test.mjs */
(function (root) {
  function parts(ing) { return String(ing || '').toLowerCase().replace(/\([^)]*\)/g, ' ').split(/\s*(?:\+|\/|,|;| and )\s*/).map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(Boolean); }
  function keyOf(part, D) { // المادة لازم تكون كلمة كاملة فى أول الاسم (الملح بعدها عادي): «metformin hydrochloride»
    for (var i = 0; i < D.keys.length; i++) { var k = D.keys[i], n = [k].concat(D.names[k] || []); if (n.some(function (x) { return (part + ' ').indexOf(x + ' ') === 0; })) return k; }
    return '';
  }
  // list: [{name, ing}] ← {same, found, none, out}
  function check(list, D) {
    var rows = list.map(function (x) { var p = parts(x.ing); return { name: x.name, p: p, k: p.map(function (y) { return keyOf(y, D); }) }; });
    var r = { same: [], found: [], none: [], out: [] }, seen = {}, i, j;
    rows.forEach(function (x) { if (!x.p.length) r.out.push(x.name); x.p.forEach(function (p, n) { if (!x.k[n] && r.out.indexOf(p) < 0) r.out.push(p); }); });
    for (i = 0; i < rows.length; i++) for (j = i + 1; j < rows.length; j++) rows[i].p.forEach(function (a, x) { rows[j].p.forEach(function (b, y) {
      var ka = rows[i].k[x], kb = rows[j].k[y], id, e;
      if (ka ? ka === kb : a === b) { r.same.push({ ing: ka || a, a: rows[i].name, b: rows[j].name }); return; }
      if (!ka || !kb) return;
      id = D.keys.indexOf(ka) < D.keys.indexOf(kb) ? ka + '|' + kb : kb + '|' + ka; if (seen[id]) return; seen[id] = 1;
      e = D.pairs[id]; if (e) r.found.push({ a: ka, b: kb, say: e.map(function (s) { return { from: s[0], group: s[1], text: D.texts[s[2]], title: s[3] < 0 ? '' : D.texts[s[3]], other: s[0] === ka ? kb : ka, day: D.labels[s[0]][0], id: D.labels[s[0]][1] }; }) }); else r.none.push(ka + ' + ' + kb);
    }); });
    return r;
  }
  // who: p حمل أو l رضاعة ← {warn, rest: [{key, d, id, inj, q, more}], out}. الترتيب من كلام النشرة نفسها، ومفيش حكم من عندنا
  function about(list, D, who) {
    var r = { warn: [], rest: [], out: [] }, seen = {};
    list.forEach(function (x) {
      var p = parts(x.ing); if (!p.length) r.out.push(x.name);
      p.forEach(function (part) {
        var k = keyOf(part, D), it = k && D.items[k], t = it && it[who]; if (seen[k || part]) return; seen[k || part] = 1;
        if (!t) return r.out.push(k || part);
        r[t.warn ? 'warn' : 'rest'].push({ key: k, d: it.d, id: it.id, inj: !!it.inj, q: t.q, more: t.more });
      });
    });
    return r;
  }
  var api = { parts: parts, keyOf: keyOf, check: check, about: about };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  var box = document.getElementById('mw-ddi'), btn, out, who, whoOut, files = {}, turn = 0; if (!box) return;
  btn = document.getElementById('mw-ddi-go'); out = document.getElementById('mw-ddi-out'); whoOut = document.getElementById('mw-who-out'); who = box.querySelectorAll('[data-who]');
  function get(name) { return files[name] ? Promise.resolve(files[name]) : fetch('/medawix/' + name + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { return (files[name] = d); }); }
  function el(tag, text, cls, dir) { var e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; if (dir) e.dir = dir; return e; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function link(id) { var a = el('a', 'النشرة'); a.href = 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=' + encodeURIComponent(id); a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; }
  function drawWho(r, w) {
    var title = w === 'p' ? 'الحمل' : 'الرضاعة'; whoOut.replaceChildren();
    [['warn', title + ': النشرة كاتبة تحذير صريح', 'mw-ddi-card mw-ddi-warn'], ['rest', title + ': اقرا كلام النشرة', 'mw-ddi-card']].forEach(function (g) {
      if (!r[g[0]].length) return; whoOut.append(el('h3', g[1] + ' (' + r[g[0]].length + ')'));
      if (g[0] === 'rest') whoOut.append(el('p', 'مفيش تحذير صريح مش معناه إنه مناسب.', 'dg-note'));
      r[g[0]].forEach(function (x) {
        var c = el('article', '', g[2]), p = el('p', '', 'dg-note'); c.append(el('p', cap(x.key), 'mw-ddi-pair', 'ltr'), el('blockquote', x.q, '', 'ltr'));
        if (x.more) { var d = el('details'); d.append(el('summary', 'باقي كلام النشرة'), el('blockquote', x.more, '', 'ltr')); c.append(d); }
        p.append('إصدار ' + x.d.slice(4, 6) + '/' + x.d.slice(0, 4) + (x.inj ? '، نشرة الحقن' : '') + '. ', link(x.id)); c.append(p); whoOut.append(c);
      });
    });
    if (r.out.length) { var m = el('div', '', 'mw-ddi-card mw-ddi-miss'); m.append(el('h3', 'مالقيناش معلومة عنهم'), el('p', r.out.map(cap).join(' · '), '', 'ltr'), el('p', 'راجع المرجع قبل الصرف.', 'dg-warning')); whoOut.append(m); }
    whoOut.append(el('p', 'الكلام الإنجليزي منقول من نشرات FDA زي ما هو. للمراجعة بس، والقرار للصيدلي أو الدكتور. الاختيار ده مابيتحفظش.', 'dg-note'));
  }
  function draw(r) {
    out.replaceChildren();
    r.same.forEach(function (x) { var c = el('div', '', 'mw-ddi-card'); c.append(el('h3', 'نفس المادة فى صنفين'), el('p', cap(x.ing), 'mw-ddi-pair', 'ltr')); var p = el('p', '', 'dg-note'); p.append(el('bdi', x.a), ' و ', el('bdi', x.b)); c.append(p); out.append(c); });
    if (r.found.length) out.append(el('h3', 'مكتوب فى النشرات الرسمية (' + r.found.length + ')'));
    r.found.forEach(function (x) {
      var c = el('article', '', 'mw-ddi-card'); c.append(el('p', cap(x.a) + ' + ' + cap(x.b), 'mw-ddi-pair', 'ltr'));
      x.say.forEach(function (s) {
        var bq = el('blockquote', '', '', 'ltr'); if (s.title) bq.append(el('b', s.title), el('br')); bq.append(s.text); c.append(bq); var p = el('p', '', 'dg-note'), a = link(s.id);
        p.append('من نشرة ', el('bdi', cap(s.from)), '، إصدار ' + s.day.slice(4, 6) + '/' + s.day.slice(0, 4) + '. '); if (s.group) p.append('النشرة ذكرت مجموعة ', el('bdi', s.group), ' اللي منها ', el('bdi', cap(s.other)), '. ');
        p.append(a); c.append(p);
      });
      out.append(c);
    });
    if (r.none.length || r.out.length) {
      var w = el('div', '', 'mw-ddi-card mw-ddi-miss'); w.append(el('h3', 'مالقيناش معلومة عنهم'));
      if (r.none.length) w.append(el('p', r.none.map(function (x) { return x.split(' + ').map(cap).join(' + '); }).join(' · '), '', 'ltr'));
      if (r.out.length) { w.append(el('p', 'مواد لسه برة الفحص:', 'dg-note'), el('p', r.out.map(cap).join(' · '), '', 'ltr')); }
      w.append(el('p', 'ده مش معناه إنهم مناسبين مع بعض. راجع المرجع.', 'dg-warning')); out.append(w);
    }
    out.append(el('p', 'الكلام الإنجليزي منقول من نشرات FDA زي ما هو. للمراجعة بس، والقرار للصيدلي أو الدكتور.', 'dg-note'));
  }
  function items() { return root.mwRxItems ? root.mwRxItems() : []; }
  function press(b) { who.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }
  // 30/12/2026 إعادة اختيار نفس الزر ماتحييش رد قديم، حتى لو الرد خطأ. عدّاد مستقل عن فحص التداخلات.
  var whoTurn = 0;
  function refresh() { var l = items(), wait = l.some(function (x) { return !x.ready; }); turn++; whoTurn++; box.hidden = !l.length; btn.hidden = l.length < 2; out.replaceChildren(); whoOut.replaceChildren(); press(null); btn.disabled = wait; who.forEach(function (x) { x.disabled = wait; }); } // الروشتة اتغيرت ← النتيجة القديمة تتمسح
  btn.addEventListener('click', function () {
    var my = ++turn; btn.disabled = true; out.replaceChildren(el('p', 'بنفحص…', 'dg-note'));
    get('interactions').then(function (d) { if (my === turn) { draw(check(items(), d)); btn.disabled = false; } }, function () { if (my === turn) { out.replaceChildren(el('p', 'الفحص محتاج نت أول مرة. جرّب تاني.', 'dg-warning')); btn.disabled = false; } });
  });
  who.forEach(function (b) { b.addEventListener('click', function () {
    var my = ++whoTurn;
    if (b.getAttribute('aria-pressed') === 'true') { press(null); whoOut.replaceChildren(); return; }
    press(b);
    var w = b.getAttribute('data-who');
    function on() { return my === whoTurn && b.getAttribute('aria-pressed') === 'true'; }
    whoOut.replaceChildren(el('p', 'بنجيب كلام النشرات…', 'dg-note'));
    get('pregnancy').then(function (d) { if (on()) drawWho(about(items(), d, w), w); }, function () { if (on()) whoOut.replaceChildren(el('p', 'محتاج نت أول مرة. جرّب تاني.', 'dg-warning')); });
  }); });
  document.addEventListener('mw-rx', refresh); refresh();
})(typeof window !== 'undefined' ? window : globalThis);
