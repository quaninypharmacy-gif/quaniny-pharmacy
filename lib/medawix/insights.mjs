// 25/12/2026 مؤشرات السوق: تغيّر سعر نفس العبوة عند نفس الموزّع بين تاريخين. قرار الصيدلي: كل رقم بتاريخه ومصدره، ومن غير أقسام فاضية.
// مبيعات الشركات والأكثر مبيعًا والتسجيلات الجديدة تتضاف لما يبقى ليها مصدر موثّق (بالقيمة غير بالعبوات).
import { MW, esc, mwPage } from './html.mjs';
import { observations } from './price-history.mjs';
import { hrefOf } from './alternatives.mjs';
import { freshness } from './moves.mjs';
const money = n => n.toLocaleString('en-US',{maximumFractionDigits:2});
const date = d => new Date(d+'T00:00:00Z').toLocaleDateString('ar-EG-u-nu-latn',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const span = (a,b) => a.slice(0,7)===b.slice(0,7) ? `بين ${+a.slice(8)} و${date(b)}` : `بين ${date(a)} و${date(b)}`;
const pct = x => (x.current/x.previous-1)*100;
function line(x, href = (s) => `/#${encodeURIComponent(s)}`) {
  const delta = Math.round((x.current-x.previous)*100)/100, sign = delta>0?'+':'−', p = Math.abs(pct(x));
  const name = `<span dir="ltr">${esc(x.pack)}</span>`;
  return `<tr data-kind="${delta>0?'up':'down'}" data-group="${x.group}" data-date="${x.day}" data-pct="${pct(x).toFixed(1)}"${delta<0?' hidden':''}>
    <th scope="row">${x.slug?`<a href="${href(x.slug)}">${name}</a>`:name}${x.label?`<small>${esc(x.label)}</small>`:''}</th>
    <td data-label="السابق"><bdi>${money(x.previous)}</bdi></td>
    <td data-label="الجديد"><bdi>${money(x.current)}</bdi></td>
    <td data-label="التغيّر"><bdi>${sign}${money(Math.abs(delta))}</bdi> <bdi>(${sign}${p<10?p.toFixed(1):Math.round(p)}%)</bdi></td>
    <td>${x.effective_at?`<time datetime="${x.day}">${date(x.day)}</time>`:span(x.from,x.day)}</td>
  </tr>`;
}
// 🆕 31/12/2026 أرشيف الزيادات: صفحة ثابتة لكل شهر فيه رصد، والشهر = نهاية فترة الرصد. الشهر بيظهر لوحده أول ما ينزل فيه أول تغيير.
export const months = batches => [...new Set(observations(batches).filter(x=>x.current>x.previous).map(x=>x.day.slice(0,7)))].sort().reverse();
const monthName = m => new Date(m+'-01T00:00:00Z').toLocaleDateString('ar-EG-u-nu-latn',{month:'long',year:'numeric',timeZone:'UTC'});
export const monthUpdated = (batches,m) => observations(batches).filter(x=>x.day.startsWith(m)).map(x=>x.updated).sort().pop();
export function archive(batches,month) {
  const all=months(batches); if(!all.includes(month))return null;
  const rows=observations(batches).filter(x=>x.day.startsWith(month)&&x.current>x.previous).sort((a,b)=>pct(b)-pct(a)), name=monthName(month), path=`/insights/${month}`;
  const drugs=rows.filter(x=>x.group==='drug'), care=rows.filter(x=>x.group!=='drug'), days=rows.map(x=>x.day).sort(), mid=[...rows].map(pct).sort((a,b)=>a-b)[rows.length>>1];
  const near=[all[all.indexOf(month)+1],all[all.indexOf(month)-1]].filter(Boolean);
  const table=(title,list)=>list.length?`<h2>${title} (${list.length})</h2>
    <table aria-label="${title} في ${name} بالجنيه"><thead><tr><th>الصنف والعبوة</th><th>السابق</th><th>الجديد</th><th>التغيّر</th><th>التاريخ</th></tr></thead><tbody>${list.map(x=>line(x,hrefOf)).join('')}</tbody></table>`:'';
  return mwPage({path,nav:'/insights',title:`زيادات أسعار الأدوية في ${name} | Medawix`,
    description:`${rows.length} عبوة رصدنا زيادة سعرها عند موزّع في ${name}: السعر القديم والجديد ونسبة الزيادة وتاريخ الرصد.`,
    styles:'<link rel="stylesheet" href="/insights.css">\n',
    jsonld:{'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[['قائمة الزيادات',MW+'/insights'],[name,MW+path]].map(([n,item],i)=>({'@type':'ListItem',position:i+1,name:n,item}))},
    body:`<div class="wrap insights"><p class="ma-crumb"><a href="/insights">قائمة الزيادات</a> ‹ ${name}</p>
    <h1>زيادات أسعار الأدوية في ${name}</h1>
    <p>رصدنا زيادة في سعر <strong>${rows.length}</strong> عبوة في ${name}: ${drugs.length} دوا و${care.length} من المكمّلات والعناية. في نص العبوات دي السعر زاد ${Math.round(mid)}% أو أكتر. أول رصد يوم ${date(days[0])}، وآخر رصد يوم ${date(days[days.length-1])}.</p>
    ${table('الأدوية',drugs)}
    ${table('المكمّلات والعناية',care)}
    ${near.length?`<h2>شهور تانية</h2><ul class="mi-source">${near.map(m=>`<li><a href="/insights/${m}">زيادات ${monthName(m)}</a></li>`).join('')}</ul>`:''}
    <h2>الأرقام دي منين؟</h2><ul class="mi-source">
    <li>المصدر قوايم أسعار موزّعي أدوية في مصر. قارنّا نفس العبوة بنفس كودها عند نفس الموزّع في تاريخين.</li>
    <li>التاريخ فترة رصد، مش تاريخ سريان رسمي. والقايمة فيها اللي رصدناه بس، مش كل زيادات السوق.</li>
    <li>الزيادة الكبيرة ممكن تكون تصحيح لسعر قديم عند الموزّع. السعر الأكيد هو المطبوع على العلبة.</li></ul></div>`});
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
    <tbody>${rows.map(x=>line(x)).join('')}</tbody></table>
    <button type="button" id="mi-more" class="btn btn-outline" hidden>اعرض كل الأصناف</button>
    ${down?`<noscript><h2>سجل الانخفاضات</h2><ul>${rows.filter(x=>x.current<x.previous).map(x=>`<li>${esc(x.pack)} · من ${money(x.previous)} إلى ${money(x.current)} ج.م · ${date(x.day)}</li>`).join('')}</ul></noscript>`:''}
    <h2>أرشيف الزيادات بالشهر</h2><ul class="mi-source">${months(batches).map(m=>`<li><a href="/insights/${m}">زيادات ${monthName(m)}</a></li>`).join('')}</ul>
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
