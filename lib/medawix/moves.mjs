// 🆕 25/12/2026 «نواقص محلية» و«وصل حديثًا» (طلب الصيدلي). البيانات ملف عام جاهز: اسم وتاريخ بس، من غير رصيد ولا مورد ولا اسم صيدلية.
// علامة «متوفر» فى قوايم الموزّعين مابتتغيرش (24,102 من 24,106 فى يومين)، فمش مستعملة هنا.
import { esc, mwPage } from './html.mjs';
export const date = d => new Date(d+'T00:00:00Z').toLocaleDateString('ar-EG-u-nu-latn',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
// 26/12/2026 الصفحة ثابتة، عمر الرصد بيتحسب يوم الزيارة بتوقيت القاهرة.
export const freshness = d => d ? `<p class="mi-age" data-updated="${esc(d)}" role="status" hidden></p>` : '';
const name = x => `<th scope="row"><a href="/#${encodeURIComponent(x.slug)}">${esc(x.name_ar)}</a><small dir="ltr">${esc(x.name_en)}</small></th>`;
const day = (label,d) => `<td data-label="${label}"><time datetime="${d}">${date(d)}</time></td>`;
function page({path,h1,title,description,updated,count,unit,lead,head,rows,empty,notes}) {
  return mwPage({path,title,description,styles:'<link rel="stylesheet" href="/insights.css">\n',body:`<div class="wrap insights mi-moves">
    <div class="mi-title"><h1>${h1}</h1>${updated?`<p>آخر تحديث <strong>${date(updated)}</strong></p>`:''}</div>
    ${freshness(updated)}
    ${rows.length?`<p>${lead}</p><p class="mi-count"><strong>${count}</strong> ${unit}</p>
    <table aria-label="${h1}"><thead><tr>${head.map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`:`<p>${empty}</p>`}
    <h2>المعلومة دي منين؟</h2><ul class="mi-source">${notes.map(t=>`<li>${t}</li>`).join('')}</ul></div>`});
}
const unit = n => n>10||n===1?'دوا':'أدوية';
export const shortages = d => page({path:'/shortages',h1:'نواقص الأدوية في السوق',title:'نواقص الأدوية في مصر، رصد محلي | Medawix ميداويكس',
  description:'أصناف رصدت صيدلية صعوبة الحصول عليها وتاريخ آخر تأكيد، مع البدايل بنفس المادة والتركيز.',
  updated:d.updated_at,count:d.shortages.length,unit:unit(d.shortages.length),lead:'صيدلية واحدة رصدت صعوبة في طلب الأصناف دي من الموزّعين. ده مش تأكيد لنقصها في مصر. اضغط على الاسم لمراجعة بيانات العبوة والبدائل مع الصيدلي.',
  head:['الدوا','أول رصد','آخر تأكيد'],rows:d.shortages.map(x=>`<tr>${name(x)}${day('أول رصد',x.since)}${day('آخر تأكيد',x.checked)}</tr>`),
  empty:'مفيش أصناف مستوفية شروط الرصد في آخر تحديث.',
  notes:['مرصود من صيدلية: الدوا اتعلّم ناقص، ومانزلش عندها بعد كده.','ممكن تلاقيه في منطقة تانية. الرصد محلي ومش قائمة رسمية.','بنعرض اللي اتأكد نقصه خلال السبعة أيام السابقة لتاريخ التحديث.','التبديل بموافقة الدكتور أو الصيدلي.',
    '<a href="https://www.edaegypt.gov.eg/ar/عن-الهيئة/خدمات-الصفحة-الرئيسية/خدمات-الصفحة-الرئيسية/الاستفسار-عن-توافر-المستحضرات-الدوائية/" target="_blank" rel="noopener">اسأل هيئة الدواء عن توافر دوا ناقص</a>']});
export const arrivals = d => page({path:'/arrivals',h1:'عودة توافر الأدوية',title:'وصول أصناف لصيدلية بعد نقص محلي | Medawix',
  description:'أصناف رجعت بعد نقص: وصلت لصيدلية أو ظهرت متاحة عند موزّع، وتاريخ الرصد.',
  updated:d.updated_at,count:d.arrivals.length,unit:unit(d.arrivals.length),lead:'أصناف كانت ناقصة ورجعت خلال ٣٠ يوم قبل آخر تحديث: وصلت لصيدلية، أو ظهرت متاحة عند موزّع. ده مش تأكيد للتوافر في كل مصر.',
  head:['الدوا','تاريخ الرجوع','أول رصد'],rows:d.arrivals.map(x=>`<tr>${name(x)}${day('تاريخ الرجوع',x.arrived)}${day('أول رصد',x.since)}</tr>`),
  empty:'مفيش رجوع مرصود في الفترة دي.',
  notes:['مرصود من صيدلية: الدوا نزل عندها، أو ظهر متاح عند موزّع، بعد ما كان ناقص.','نزوله في يوم مش معناه إنه متوفر في كل الصيدليات، وممكن يكون خلص تاني.']});
