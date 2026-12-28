// 28/12/2026 فلتر تبويب «البدايل»: بيخفي ويظهر بس، والقايمة كاملة في الصفحة من غيره.
(function () {
  var q = document.getElementById('ma-q'), none = document.getElementById('ma-none'), rows = [].slice.call(document.querySelectorAll('.ma-idx li'));
  function norm(s) { return s.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^a-z0-9\u0621-\u064a]+/g, ' ').trim(); }
  var text = rows.map(function (r) { return norm(r.querySelector('.ma-name').textContent); });
  function run() {
    var w = norm(q.value).split(' ').filter(Boolean), n = 0;
    rows.forEach(function (r, i) { var on = w.every(function (x) { return text[i].indexOf(x) >= 0; }); r.hidden = !on; if (on) n++; });
    none.hidden = n > 0;
  }
  q.addEventListener('input', run); if (q.value) run();
})();
