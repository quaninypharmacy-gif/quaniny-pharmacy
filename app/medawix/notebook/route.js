import { MARKET } from '../../../lib/catalog/market.mjs';
import { mwPage, htmlResponse, searchField } from '../../../lib/medawix/html.mjs';
export const dynamic = 'force-static';
// 🆕 26/12/2026 كشكول النواقص: طلبية الصيدلية نفسها على جهازها بس (medawix-notebook.js). غير /shortages (نواقص السوق).
export function GET() {
  return htmlResponse(mwPage({
    path: '/notebook', title: 'كشكول نواقص الصيدلية | Medawix ميداويكس',
    description: 'اكتب نواقص الصيدلية بالصنف وعدد العلب، وابعت الطلبية على واتساب أو انسخها. مجاني ومن غير تسجيل.',
    body: `<div class="wrap mw-calc">
    <div class="mw-title"><span class="eyebrow">للصيادلة</span>
    <h1>كشكول <span>النواقص</span></h1><p>ابحث عن الصنف واختاره، واكتب عدد العلب. وابعت الطلبية للمخزن على واتساب.</p></div>
    ${searchField(MARKET)}
    <form id="mw-hand" class="mw-hand"><label for="mw-hand-in">صنف مش في الدليل؟ اكتبه بإيدك</label>
    <div><input id="mw-hand-in" type="text" maxlength="80" autocomplete="off" placeholder="مثال: شاش 10 سم"><button type="submit" class="btn btn-outline">ضيف</button></div></form>
    <noscript>فعّل JavaScript عشان تقدر تستخدم الكشكول.</noscript>
    <div id="dgitem" hidden></div>
    <section id="dgnote" aria-label="أصناف الكشكول"><div class="mw-fav0"><h2>الكشكول فاضي</h2><p>ابحث فوق عن أول صنف ناقص عندك.</p></div></section>
    <p class="dg-note">محفوظ على المتصفح ده بس، ومش هيظهر على جهاز تاني. مابيطلعش من جهازك غير لو بعته أو نسخته إنت. ولو عايز نواقص السوق، افتح <a href="/shortages">صفحة النواقص</a>.</p>
    </div>`,
    scripts: '<script src="/medawix-search.js" defer></script><script src="/medawix-notebook.js" defer></script><script src="/drug-guide.js" defer></script>',
  }));
}
