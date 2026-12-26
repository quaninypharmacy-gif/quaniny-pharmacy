import { mwPage, htmlResponse, esc } from '../../../lib/medawix/html.mjs';
import { date } from '../../../lib/medawix/moves.mjs';
import { companies } from '../../../lib/medawix/companies.mjs';

export const dynamic = 'force-static';
export function GET(){
  const report = {
    source_url:'https://souqaldawaa.com/فاركو-تتصدر-سوق-الدواء-المصري-بمبيع/',
    period_start:'2026-01-01', period_end:'2026-10-31', published_at:'2026-12-22',
    updated_at:'2026-12-26', verified_at:null, measure:'sales_value', unit:'EGP_billion',
    // رابط المقال علني. ما ننقلش الجدول من غير توثيق حق إعادة الاستخدام.
    reuse_reference:null, companies:[]
  };
  const title='مؤشرات السوق المصري';
  return htmlResponse(mwPage({path:'/indicators',title:title+' | Medawix',
    description:'ترتيب شركات الأدوية حسب قيمة المبيعات في مصر، مع فترة القياس ومصدر البيانات وحدود التغطية.',
    styles:'<link rel="stylesheet" href="/insights.css">',
    body:`<div class="wrap insights"><div class="mi-title"><h1>${title}</h1></div>
      <h2>شركات الأدوية الأعلى مبيعًا في مصر</h2>
      ${companies(report)}
      <h2>نطاق آخر تقرير راجعناه</h2>
      <p class="mi-source"><a href="${esc(report.source_url)}" rel="noopener noreferrer" target="_blank">تغطية سوق الدواء لمبيعات القطاع الخاص ↗</a> · نُشرت في ${date(report.published_at)}</p>
      <p>من ${date(report.period_start)} إلى ${date(report.period_end)} · أول عشرة شهور فقط من ٢٠٢٦.</p>
      <p>التغطية الصحفية بتقيس قيمة مبيعات القطاع الخاص في مصر بالجنيه، وبتستبعد المناقصات والتوريدات الحكومية. عدد العبوات خارج المقارنة.</p>
      <p>آخر مراجعة للمصدر وتحديث للصفحة في ${date(report.updated_at)}.</p></div>`}));
}
