import { esc, mwPage } from './html.mjs';
const money = n => n.toLocaleString('en-US',{maximumFractionDigits:2});
const date = d => new Date(d+'T00:00:00Z').toLocaleDateString('ar-EG-u-nu-latn',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
function line(x) {
  const delta = Math.round((x.current-x.previous)*100)/100, up = delta>0;
  const sign=up?'+':'−';
  return `<tr data-kind="${up?'up':'down'}" data-date="${x.day}">
    <th scope="row"><a href="/#${encodeURIComponent(x.slug)}">${esc(x.label || x.pack)}</a><small dir="ltr">${esc(x.pack)}</small></th>
    <td data-label="السابق"><bdi>${money(x.previous)}</bdi></td>
    <td data-label="الجديد"><bdi>${money(x.current)}</bdi></td>
    <td data-label="التغيّر"><bdi>${sign}${money(Math.abs(delta))}</bdi> <bdi>(${sign}${money(Math.abs(delta)*100/x.previous)}%)</bdi></td>
    <td><time datetime="${x.day}">${date(x.day)}</time>${x.effective_at?'<small>السريان من '+date(x.effective_at)+'</small>':''}</td>
  </tr>`;
}
export function insights(batches) {
  const data = batches.filter(b=>b.source_url==='https://medawix.com/medawix/data.json' && b.measure==='guide_pack_price' && b.unit==='EGP' && b.verified_at && b.period_end>b.period_start);
  const rows = data.flatMap(b=>b.changes.map(x=>({...x,day:b.period_end}))).sort((a,b)=>b.day.localeCompare(a.day)||a.pack.localeCompare(b.pack));
  const last=data.map(b=>b.updated_at).sort().pop();
  const from=data.map(b=>b.period_start).sort()[0];
  const up=rows.filter(x=>x.current>x.previous).length;
  return mwPage({path:'/insights',title:'Medawix Insights | مؤشرات سوق الدواء في مصر',
    description:'تابع تغيّرات أسعار العبوات في دليل ميداويكس عبر الوقت، وراجع مصادر بيانات سوق الدواء المصري والتسجيل والتوافر.',
    styles:'<link rel="stylesheet" href="/insights.css">',scripts:'<script src="/insights.js" defer></script>',
    body:`<div class="wrap insights">
    <div class="mi-title"><div><span dir="ltr">Medawix Insights</span><h1>مؤشرات سوق الدواء</h1></div>
    ${last?'<p>آخر تحديث للبيانات <strong>'+date(last)+'</strong></p>':''}</div>
    <p>قارن سعر نفس العبوة في دليل ميداويكس بين تاريخين. الأرقام تخص الدليل فقط، ومش أسعارًا رسمية لكل السوق المصري.</p>
    ${rows.length?`<div class="mi-metrics">
    <div><strong>${new Set(rows.map(x=>x.slug)).size}</strong>عبوة اتغيّر سعرها</div>
    <div><strong>↑ ${up}</strong>زيادة</div><div><strong>↓ ${rows.length-up}</strong>انخفاض</div></div>
    <h2>تغيّرات الأسعار</h2><p>من ${date(from)} إلى ${date(rows[0].day)} · الأسعار بالجنيه المصري للعبوة.</p>
    <div class="mi-tools" hidden>
    <input type="search" id="mi-find" aria-label="ابحث باسم الصنف أو التركيز" placeholder="ابحث باسم الصنف أو التركيز" autocomplete="off">
    <select id="mi-filter" aria-label="نوع التغيّر"><option value="">كل التغيّرات</option><option value="up">زيادة</option><option value="down">انخفاض</option></select>
    <select id="mi-sort" aria-label="ترتيب التاريخ"><option value="latest">الأحدث أولًا</option><option value="oldest">الأقدم أولًا</option></select></div>
    <p id="mi-status" role="status"></p>
    <table aria-label="تغيّرات أسعار العبوات بالجنيه"><thead><tr><th>الصنف والعبوة</th><th>السابق</th><th>الجديد</th><th>التغيّر</th><th>تاريخ الرصد</th></tr></thead>
    <tbody>${rows.map(line).join('')}</tbody></table>
    <p class="mi-source">المصدر <a href="${esc(data[0].source_url)}">بيانات دليل ميداويكس</a> · مقارنة نسخ الكتالوج المنشورة لنفس الاسم والتركيز والشكل وحجم العبوة. تاريخ الرصد هو يوم ظهور السعر في النسخة الأحدث. تاريخ سريان السعر غير معروف ما لم يُذكر.</p>`:
    '<h2>تغيّرات الأسعار</h2><p>لسه مفيش تغيّرات موثقة بين نسختين لنفس العبوة.</p>'}
    <h2>بيانات السوق المصري</h2>
    <details><summary>أكبر شركات الأدوية بالمبيعات</summary><p>مفيش ترتيب موثّق للنشر عندنا حاليًا. <a href="https://souqaldawaa.com/top-10-pharma-companies-egypt-2026/">تحليل سوق الدواء</a> المنشور 19 ديسمبر 2026 بيتناول المبيعات بالقيمة من يناير لسبتمبر 2026. نطاق قنوات البيع وحقوق عرض الجدول لسه محتاجين توثيق.</p></details>
    <details><summary>الأدوية الأكثر مبيعًا حسب الفئة العلاجية</summary><p>لسه مفيش بيانات موثّقة عندنا تغطّي مبيعات مصر حسب الفئة، سواء بقيمة المبيعات أو بعدد العبوات.</p></details>
    <details><summary>الأدوية المسجلة حديثًا</summary><p>مفيش قائمة جديدة بأرقام وتواريخ تسجيل موثّقة عندنا. التسجيل وحده ما يثبتش نزول الدواء في السوق. <a href="https://www.edaegypt.gov.eg/media/ajqiccqc/np-ppma-18-mechanism-of-egyptian-drug-database-eddb-searching-tool.pdf">دليل البحث في قاعدة هيئة الدواء المصرية</a></p></details>
    <details><summary>النواقص وعودة التوافر</summary><p>مفيش نشرة رسمية مؤرخة معروضة هنا تؤكد نقص أو عودة صنف على مستوى مصر. <a href="https://www.edaegypt.gov.eg/ar/عن-الهيئة/خدمات-الصفحة-الرئيسية/خدمات-الصفحة-الرئيسية/الاستفسار-عن-توافر-المستحضرات-الدوائية/">استعلم من هيئة الدواء المصرية</a></p></details>
    </div>`});
}
