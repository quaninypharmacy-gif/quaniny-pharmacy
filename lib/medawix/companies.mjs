import {esc} from './html.mjs';
export function companies(report){
  const empty='<p class="mi-empty">البيانات الموثّقة لترتيب الشركات وحصصها في ٢٠٢٦ غير متاحة حاليًا. هننشر الرسم لما نتأكد من أرقام الشركات ونطاقها من المصدر الأصلي.</p>';
  const rows=report.companies;
  if(!report.reuse_reference || !report.verified_at || report.measure!=='sales_value' ||
    report.unit!=='EGP_billion' || !Array.isArray(rows) || !rows.length ||
    rows.some(x=>!x || !x.name || !Number.isFinite(x.sales) || x.sales<=0 ||
    !Number.isFinite(x.share) || x.share<=0 || x.share>100) ||
    new Set(rows.map(x=>x.name)).size!==rows.length || rows.reduce((s,r)=>s+r.share,0)>100.1) return empty;
  return '<ol class="mw-chart">'+rows.slice().sort((a,b)=>b.sales-a.sales).map(x=>
    `<li><strong>${esc(x.name)}</strong> · <bdi>${x.sales.toFixed(3)}</bdi> مليار جنيه · حصة <bdi>${x.share}%</bdi>
    <meter min="0" max="100" value="${x.share}" aria-label="حصة ${esc(x.name)}"></meter></li>`).join('')+'</ol>';
}
