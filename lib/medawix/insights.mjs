// 25/12/2026 مؤشرات السوق: تغيّر سعر نفس العبوة عند نفس الموزّع بين تاريخين. قرار الصيدلي: كل رقم بتاريخه ومصدره، ومن غير أقسام فاضية.
// مبيعات الشركات والأكثر مبيعًا والتسجيلات الجديدة تتضاف لما يبقى ليها مصدر موثّق (بالقيمة غير بالعبوات).
import { esc, mwPage } from './html.mjs';
import { observations } from './price-history.mjs';
import { freshness } from './moves.mjs';
const money = n => n.toLocaleString('en-US',{maximumFractionDigits:2});
const date = d => new Date(d+'T00:00:00Z').toLocaleDateString('ar-EG-u-nu-latn',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const span = (a,b) => a.slice(0,7)===b.slice(0,7) ? `بين ${+a.slice(8)} و${date(b)}` : `بين ${date(a)} و${date(b)}`;
const pct = x => (x.current/x.previous-1)*100;
function line(x) {
  const delta = Math.round((x.current-x.previous)*100)/100, sign = delta>0?'+':'−', p = Math.abs(pct(x));
  const name = `<span dir="ltr">${esc(x.pack)}</span>`;
  return `<tr data-kind="${delta>0?'up':'down'}" data-group="${x.group}" data-date="${x.day}" data-pct="${pct(x).toFixed(1)}"${delta<0?' hidden':''}>
    <th scope="row">${x.slug?`<a href="/#${encodeURIComponent(x.slug)}">${name}</a>`:name}${x.label?`<small>${esc(x.label)}</small>`:''}</th>
    <td data-label="السابق"><bdi>${money(x.previous)}</bdi></td>
    <td data-label="الجديد"><bdi>${money(x.current)}</bdi></td>
    <td data-label="التغيّر"><bdi>${sign}${money(Math.abs(delta))}</bdi> <bdi>(${sign}${p<10?p.toFixed(1):Math.round(p)}%)</bdi></td>
    <td>${x.effective_at?`<time datetime="${x.day}">${date(x.day)}</time>`:span(x.from,x.day)}</td>
  </tr>`;
}
export function insights(batches) {
  const rows = observations(batches)
    .sort((a,b)=>b.day.localeCompare(a.day)||(a.group==='drug'?0:1)-(b.group==='drug'?0:1)||pct(b)-pct(a));
  const last=rows.map(b=>b.updated).sort().pop(), days=rows.map(x=>x.day).sort();
  const up=rows.filter(x=>x.current>x.previous).length, down=rows.length-up, drugs=rows.filter(x=>x.group==='drug').length;
  return mwPage({path:'/insights',title:'زيادات أسعار الأدوية في مصر | Medawix ميداويكس',
    description:'تغيّرات أسعار الأدوية ومنتجات الصيدلية في مصر: السعر القديم والجديد لنفس العبوة، ونسبة التغيّر، وتاريخ ومصدر كل سعر.',
    styles:'<link rel="stylesheet" href="/insights.css">\n',scripts:'<script src="/insights.js" defer></script>',
    body:`<div class="wrap insights">
    <div class="mi-title"><div><span dir="ltr">Medawix Insights</span><h1>قائمة زيادات أسعار الأدوية</h1></div>
    ${last?'<p>آخر تحديث <strong>'+date(last)+'</strong></p>':''}</div>
    ${freshness(last)}
    ${rows.length?`<p>آخر تغيّرات الأسعار، من ${date(days[0])} لحد ${date(days[days.length-1])}. سعر الجمهور للعبوة بالجنيه حسب قائمة الموزّع. التاريخ فترة رصد، مش تاريخ سريان رسمي.</p>
    <div class="mi-metrics">
    <div><strong>${new Set(rows.map(x=>x.slug)).size}</strong>عبوة اتغيّر سعرها</div>
    <div><strong>${up}</strong>زيادة</div>
    ${down?`<div><strong>↓ ${down}</strong>انخفاض</div>`:`<div><strong>${rows.length-drugs}</strong>مكمّلات وعناية</div>`}</div>
    <h2 id="mi-heading">الزيادات المرصودة</h2>
    <div class="mi-tools" hidden>
    <input type="search" id="mi-find" aria-label="ابحث باسم الصنف" placeholder="ابحث باسم الصنف" autocomplete="off">
    <select id="mi-filter" aria-label="النوع"><option value="">كل الأصناف</option><option value="drug">أدوية</option><option value="care">مكمّلات وعناية</option></select>
    ${down?'<select id="mi-direction" aria-label="اتجاه السعر"><option value="up">قائمة الزيادات</option><option value="down">سجل الانخفاضات</option></select>':''}
    <select id="mi-sort" aria-label="الترتيب"><option value="date">الأحدث</option><option value="oldest">الأقدم</option><option value="pct">أعلى نسبة تغيّر</option></select></div>
    <p id="mi-status" role="status"></p>
    <table aria-label="تغيّرات أسعار العبوات بالجنيه"><thead><tr><th>الصنف والعبوة</th><th>السابق</th><th>الجديد</th><th>التغيّر</th><th>التاريخ</th></tr></thead>
    <tbody>${rows.map(line).join('')}</tbody></table>
    <button type="button" id="mi-more" class="btn btn-outline" hidden>اعرض كل الأصناف</button>
    ${down?`<noscript><h2>سجل الانخفاضات</h2><ul>${rows.filter(x=>x.current<x.previous).map(x=>`<li>${esc(x.pack)} · من ${money(x.previous)} إلى ${money(x.current)} ج.م · ${date(x.day)}</li>`).join('')}</ul></noscript>`:''}
    <h2>الأرقام دي منين؟</h2>
    <ul class="mi-source">
    <li>المصدر قوايم أسعار موزّعي أدوية في مصر. قارنّا نفس العبوة بنفس كودها عند نفس الموزّع في تاريخين.</li>
    <li>بنعرض التغيّر لما يكون فيه رصدين لنفس العبوة عند نفس المصدر ورابط مطابق في الدليل. اختلاف سعرين من مصدرين مش دليل على زيادة أو انخفاض.</li>
    <li>الزيادة الكبيرة ممكن تكون تصحيح لسعر قديم عند الموزّع. السعر الأكيد هو المطبوع على العلبة، ودي مش نشرة أسعار رسمية.</li>
    </ul>`:
    '<h2>تغيّرات الأسعار</h2><p>لسه مفيش تغيّرات موثقة بين نسختين لنفس العبوة.</p>'}
    <h2>خدمات هيئة الدواء المصرية</h2>
    <ul class="mi-source">
    <li><a href="https://www.edaegypt.gov.eg/ar/عن-الهيئة/خدمات-الصفحة-الرئيسية/خدمات-الصفحة-الرئيسية/الاستفسار-عن-توافر-المستحضرات-الدوائية/" target="_blank" rel="noopener">الاستفسار عن توافر دوا ناقص</a></li>
    <li><a href="https://www.edaegypt.gov.eg/media/ajqiccqc/np-ppma-18-mechanism-of-egyptian-drug-database-eddb-searching-tool.pdf" target="_blank" rel="noopener">طريقة البحث في قاعدة الأدوية المسجّلة (PDF)</a></li>
    </ul>
    </div>`});
}
