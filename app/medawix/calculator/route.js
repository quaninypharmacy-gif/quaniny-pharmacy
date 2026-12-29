import { MARKET } from '../../../lib/catalog/market.mjs';
import { mwPage, htmlResponse, searchField } from '../../../lib/medawix/html.mjs';
export const dynamic = 'force-static';
const DDI = process.env.QUANINY_DDI !== '0'; // 🆕 29/12/2026 التداخلات والحمل والرضاعة (الصيدلي: «أيوه انشر التداخلات والحمل والرضاعة لـ 150 مادة»). 0 = إخفاء
export function GET() {
 return htmlResponse(mwPage({
   path:'/calculator',title:'احسب تكلفة روشتتك | Medawix ميداويكس',
   description:'احسب تكلفة العلب من روشتتك بالجنيه المصري. اختار العبوة والكمية أو المدة المكتوبة في روشتتك من غير تسجيل.',
   body:`<div class="wrap mw-calc">
    <div class="mw-title"><span class="eyebrow">حاسبة تكلفة الأدوية</span>
    <h1>روشتتي</h1>
    <p>اختار العبوة وحدّد الكمية. روشتتي بتتحفظ على نفس المتصفح والجهاز.</p></div>
    ${searchField(MARKET)}
    <noscript>فعّل JavaScript عشان تقدر تستخدم الحاسبة.</noscript>
    <div id="dgitem" hidden></div>
    <section id="dgrx" tabindex="-1" class="dg-rx mw-empty" aria-label="حساب الروشتة">
      <h2>روشتتك فاضية</h2><p>ابحث فوق عن أول صنف واختار التركيز والعبوة. الإجمالي هيظهر هنا.</p>
    </section>
    ${DDI ? '<section id="mw-ddi" class="mw-ddi" aria-label="فحص الروشتة" hidden><button type="button" class="btn btn-solid" id="mw-ddi-go">افحص التداخلات</button><div role="status" id="mw-ddi-out"></div><div class="mw-who" role="group" aria-label="معلومة الحمل والرضاعة"><button type="button" class="btn btn-outline" data-who="p" aria-pressed="false">حامل</button><button type="button" class="btn btn-outline" data-who="l" aria-pressed="false">مرضعة</button></div><div role="status" id="mw-who-out"></div></section>' : ''}
    <p class="dg-note">الحساب بعلب أو شرايط كاملة وعلى جهازك بس، والقايمة بتفضل محفوظة على نفس المتصفح بعد الإغلاق. بنحفظ عدد العلب أو الشرايط بس من غير الجرعة والمدة. لو جهاز مشترك، احذف القائمة بعد الاستخدام. مابتطلعش من جهازك غير لو بعتها إنت على واتساب أو PDF. الأسعار للتقدير، والسعر الأكيد هو المطبوع على العلبة. مابنقترحش جرعة ولا مدة.</p>
    </div>`,
   scripts:'<script src="/medawix-search.js" defer></script><script src="/medawix-share.js" defer></script><script src="/drug-guide.js" defer></script>' + (DDI ? '<script src="/medawix-interactions.js" defer></script>' : '')
 }));
}
