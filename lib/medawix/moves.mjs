// 🆕 25/12/2026 «نواقص السوق» و«وصل حديثًا» (طلب الصيدلي). البيانات ملف عام جاهز: اسم وتاريخ بس، من غير رصيد ولا مورد ولا اسم صيدلية.
// علامة «متوفر» فى قوايم الموزّعين مابتتغيرش (24,102 من 24,106 فى يومين)، فمش مستعملة هنا.
import { esc, mwPage } from './html.mjs';
export const date = d => new Date(d+'T00:00:00Z').toLocaleDateString('ar-EG-u-nu-latn',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const TABS = [['/insights','آخر الزيادات'],['/shortages','نواقص السوق'],['/arrivals','وصل حديثًا']];
export const tabs = path => `<nav class="mi-tabs" aria-label="حركة السوق">${TABS.map(([h,t])=>`<a href="${h}"${h===path?' aria-current="page"':''}>${t}</a>`).join('')}</nav>`;
const name = x => `<th scope="row"><a href="/#${encodeURIComponent(x.slug)}">${esc(x.name_ar)}</a><small dir="ltr">${esc(x.name_en)}</small></th>`;
const day = (label,d) => `<td data-label="${label}"><time datetime="${d}">${date(d)}</time></td>`;
function page({path,h1,title,description,updated,count,unit,lead,head,rows,empty,notes}) {
  return mwPage({path,title,description,styles:'<link rel="stylesheet" href="/insights.css">\n',body:`<div class="wrap insights mi-moves">
    ${tabs(path)}
    <div class="mi-title"><h1>${h1}</h1>${updated?`<p>آخر تحديث <strong>${date(updated)}</strong></p>`:''}</div>
    ${rows.length?`<p>${lead}</p><p class="mi-count"><strong>${count}</strong> ${unit}</p>
    <table aria-label="${h1}"><thead><tr>${head.map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`:`<p>${empty}</p>`}
    <h2>المعلومة دي منين؟</h2><ul class="mi-source">${notes.map(t=>`<li>${t}</li>`).join('')}</ul></div>`});
}
const unit = n => n>10||n===1?'دوا':'أدوية';
export const shortages = d => page({path:'/shortages',h1:'نواقص السوق',title:'نواقص الأدوية في مصر النهارده | Medawix',
  description:'أدوية مرصود إنها ناقصة في السوق المصري، من إمتى، وتاريخ آخر تأكيد، مع البدايل بنفس المادة والتركيز.',
  updated:d.updated_at,count:d.shortages.length,unit:unit(d.shortages.length),lead:'أدوية مرصود إنها ناقصة. اضغط على الاسم تشوف البدايل بنفس المادة والتركيز.',
  head:['الدوا','ناقص من','آخر تأكيد'],rows:d.shortages.map(x=>`<tr>${name(x)}${day('ناقص من',x.since)}${day('آخر تأكيد',x.checked)}</tr>`),
  empty:'مفيش نواقص متأكدة دلوقتي.',
  notes:['مرصود من صيدلية: الدوا اتعلّم ناقص، ومانزلش عندها بعد كده.','ممكن تلاقيه في منطقة تانية. دي مش قايمة رسمية ولا كل نواقص السوق.','الدوا اللي مااتأكدش إنه ناقص في آخر 7 أيام مابيظهرش.','التبديل بموافقة الدكتور أو الصيدلي.',
    '<a href="https://www.edaegypt.gov.eg/ar/عن-الهيئة/خدمات-الصفحة-الرئيسية/خدمات-الصفحة-الرئيسية/الاستفسار-عن-توافر-المستحضرات-الدوائية/" target="_blank" rel="noopener">اسأل هيئة الدواء عن توافر دوا ناقص</a>']});
export const arrivals = d => page({path:'/arrivals',h1:'وصل حديثًا',title:'أدوية رجعت السوق بعد نقص | Medawix',
  description:'أدوية كانت ناقصة في السوق المصري ورجعت نزلت خلال آخر 30 يوم، بتاريخ نزولها.',
  updated:d.updated_at,count:d.arrivals.length,unit:unit(d.arrivals.length),lead:'أدوية كانت ناقصة ورجعت نزلت خلال آخر 30 يوم.',
  head:['الدوا','نزل يوم','كان ناقص من'],rows:d.arrivals.map(x=>`<tr>${name(x)}${day('نزل يوم',x.arrived)}${day('كان ناقص من',x.since)}</tr>`),
  empty:'مفيش أدوية رجعت في آخر 30 يوم.',
  notes:['مرصود من صيدلية: أول مرة الدوا ينزل عندها بعد ما كان ناقص.','نزوله في يوم مش معناه إنه متوفر في كل الصيدليات، وممكن يكون خلص تاني.']});
