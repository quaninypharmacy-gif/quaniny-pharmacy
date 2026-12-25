// 25/12/2026 مؤشرات السوق: تغيّر سعر نفس العبوة عند نفس الموزّع بين تاريخين. قرار الصيدلي: كل رقم بتاريخه ومصدره، ومن غير أقسام فاضية.
// مبيعات الشركات والأكثر مبيعًا والتسجيلات الجديدة تتضاف لما يبقى ليها مصدر موثّق (بالقيمة غير بالعبوات).
import { esc, mwPage } from './html.mjs';
import { tabs } from './moves.mjs';
const money = n => n.toLocaleString('en-US',{maximumFractionDigits:2});
const date = d => new Date(d+'T00:00:00Z').toLocaleDateString('ar-EG-u-nu-latn',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const span = (a,b) => a.slice(0,7)===b.slice(0,7) ? `بين ${+a.slice(8)} و${date(b)}` : `بين ${date(a)} و${date(b)}`;
const pct = x => (x.current/x.previous-1)*100;
function line(x) {
  const delta = Math.round((x.current-x.previous)*100)/100, sign = delta>0?'+':'−', p = Math.abs(pct(x));
  const name = `<span dir="ltr">${esc(x.pack)}</span>`;
  return `<tr data-kind="${delta>0?'up':'down'}" data-group="${x.group}" data-date="${x.day}" data-pct="${pct(x).toFixed(1)}">
    <th scope="row">${x.slug?`<a href="/#${encodeURIComponent(x.slug)}">${name}</a>`:name}${x.label?`<small>${esc(x.label)}</small>`:''}</th>
    <td data-label="السابق"><bdi>${money(x.previous)}</bdi></td>
    <td data-label="الجديد"><bdi>${money(x.current)}</bdi></td>
    <td data-label="التغيّر"><bdi>${sign}${money(Math.abs(delta))}</bdi> <bdi>(${sign}${p<10?p.toFixed(1):Math.round(p)}%)</bdi></td>
    <td>${x.effective_at?`<time datetime="${x.day}">${date(x.day)}</time>`:span(x.from,x.day)}</td>
  </tr>`;
}
export function insights(batches) {
  const data = batches.filter(b=>b.source && b.measure==='public_pack_price' && b.unit==='EGP' && b.verified_at && b.period_end>b.period_start);
  const rows = data.flatMap(b=>b.changes.map(x=>({...x,from:b.period_start,day:x.effective_at||b.period_end})))
    .sort((a,b)=>b.day.localeCompare(a.day)||(a.group==='drug'?0:1)-(b.group==='drug'?0:1)||pct(b)-pct(a));
  const last=data.map(b=>b.updated_at).sort().pop(), days=rows.map(x=>x.day).sort();
  const up=rows.filter(x=>x.current>x.previous).length, down=rows.length-up, drugs=rows.filter(x=>x.group==='drug').length;
  return mwPage({path:'/insights',title:'Medawix Insights | مؤشرات سوق الدواء في مصر',
    description:'آخر زيادات أسعار الأدوية ومنتجات الصيدلية في مصر: السعر القديم والجديد لنفس العبوة، ونسبة التغيّر، وتاريخ ومصدر كل سعر.',
    styles:'<link rel="stylesheet" href="/insights.css">\n',scripts:'<script src="/insights.js" defer></script>',
    body:`<div class="wrap insights">
    ${tabs('/insights')}
    <div class="mi-title"><div><span dir="ltr">Medawix Insights</span><h1>مؤشرات سوق الدواء</h1></div>
    ${last?'<p>آخر تحديث <strong>'+date(last)+'</strong></p>':''}</div>
    ${rows.length?`<p>آخر تغيّرات الأسعار، من ${date(days[0])} لحد ${date(days[days.length-1])}. سعر الجمهور للعبوة بالجنيه.</p>
    <div class="mi-metrics">
    <div><strong>${rows.length}</strong>عبوة اتغيّر سعرها</div>
    <div><strong>${drugs}</strong>${drugs>10?'دوا':'أدوية'}</div>
    ${down?`<div><strong>↓ ${down}</strong>انخفاض</div>`:`<div><strong>${rows.length-drugs}</strong>مكمّلات وعناية</div>`}</div>
    <h2>آخر الزيادات</h2>
    <div class="mi-tools" hidden>
    <input type="search" id="mi-find" aria-label="ابحث باسم الصنف" placeholder="ابحث باسم الصنف" autocomplete="off">
    <select id="mi-filter" aria-label="النوع"><option value="">كل الأصناف</option><option value="drug">أدوية</option><option value="care">مكمّلات وعناية</option></select>
    <select id="mi-sort" aria-label="الترتيب"><option value="date">الأحدث</option><option value="pct">أكبر زيادة %</option></select></div>
    <p id="mi-status" role="status"></p>
    <table aria-label="تغيّرات أسعار العبوات بالجنيه"><thead><tr><th>الصنف والعبوة</th><th>السابق</th><th>الجديد</th><th>التغيّر</th><th>التاريخ</th></tr></thead>
    <tbody>${rows.map(line).join('')}</tbody></table>
    <button type="button" id="mi-more" class="btn btn-outline" hidden>اعرض كل الأصناف</button>
    <h2>الأرقام دي منين؟</h2>
    <ul class="mi-source">
    <li>المصدر قوايم أسعار موزّعي أدوية في مصر. قارنّا نفس العبوة بنفس كودها عند نفس الموزّع في تاريخين.</li>
    <li>لو مكتوب يوم واحد، فده تاريخ تحديث السعر عند الموزّع. لو مكتوب «بين يومين»، فالسعر اتغيّر في الفترة دي واليوم نفسه مش معروف.</li>
    <li>${data.some(b=>b.method==='dated')?`في ${data.filter(b=>b.method==='dated').reduce((n,b)=>n+b.changes.length,0)} أصناف، السعر السابق من سجل دليل ميداويكس (${date('2026-06-20')})، والجديد وتاريخه من الموزّع.`:'السعر السابق والجديد من نفس الموزّع.'}</li>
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
