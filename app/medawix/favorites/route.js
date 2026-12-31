import { MARKET } from '../../../lib/catalog/market.mjs';
import { mwPage, htmlResponse, searchField } from '../../../lib/medawix/html.mjs';
export const dynamic = 'force-static';
// 25/12/2026 المفضلة على جهاز الزائر بس (mwFav فى public/medawix.js). مش فى sitemap لأنها صفحة شخصية فاضية لجوجل.
export function GET() {
  return htmlResponse(mwPage({
    path: '/favorites', robots: 'noindex,follow', title: 'المفضلة ومراقبة الدواء | Medawix ميداويكس',
    description: 'الأصناف اللي حفظتها بالقلب وأسعارها فى دليل ميداويكس، من غير تسجيل.',
    body: `<div class="wrap mw-calc">
    <div class="mw-title"><h1>المفضلة</h1><p>الأصناف اللي علّمت عليها بالقلب، بآخر سعر في الدليل.</p></div>
    ${searchField(MARKET)}
    <noscript>فعّل JavaScript عشان تقدر تستخدم المفضلة.</noscript>
    <div id="dgitem" hidden></div>
    <section class="mw-tool" id="mw-watch" aria-labelledby="mw-watch-title">
      <h2 id="mw-watch-title">راقب الدواء <small dir="ltr">Medawix Watch</small></h2>
      <p role="status">اختار «راقب الدواء» تحت أي صنف محفوظ.</p>
      <p class="dg-note" data-stamp></p>
      <div class="mw-actions"><button type="button" data-refresh hidden>حدّث الرصد</button>
      <button type="button" data-seen hidden>قرأت التحديثات</button>
      <button type="button" data-notify hidden>فعّل إشعارات الجهاز</button></div>
      <div id="mw-push" hidden>
        <p>تحديث عام حتى والموقع مقفول</p>
        <p class="dg-note">إشعار اختياري مرة في اليوم كحد أقصى عند وجود رصد جديد. ممكن التحديث ما يخصّش أصنافك. الأسماء والاختيارات بتفضل على جهازك.</p>
        <button type="button" class="btn btn-outline" id="mw-subscribe">فعّل إشعار الخلفية العام</button>
        <button type="button" class="btn btn-outline" id="mw-trial" hidden>جرّب إشعار على الجهاز ده</button>
        <p role="status" id="mw-push-state"></p>
      </div>
      <p data-support></p>
      <details><summary>التنبيهات بتشتغل إزاي؟</summary>
        <p>بنراجع الرصد عند فتح الموقع أو الرجوع له. المتابعة من اليوم التالي بتوقيت القاهرة. إشعار الجهاز اختياري من المتصفحات الداعمة مرة يوميًا بحد أقصى عند وجود جديد، من غير اسم الدوا. إشعار الخلفية العام له اختيار منفصل. على آيفون وآيباد من إصدار 16.4 ضيف الموقع للشاشة الرئيسية وافتحه منها. دعم الإشعار بيعتمد على المتصفح وإعدادات الجهاز.</p>
        <p>السعر من قائمة موزّع لنفس العبوة. النقص والوصول رصد في صيدلية واحدة. تنبيه عودة التوافر عند موزّع مش متاح حاليًا لعدم وجود رصد موثّق.</p>
        <p>إزالة الصنف من المفضلة بتوقف مراقبته. <a href="/privacy">الخصوصية</a></p>
      </details>
    </section>
    <section id="dgfav" aria-label="الأصناف المحفوظة"><div class="mw-fav0"><h2>لسه مفيش أصناف محفوظة</h2><p>ابحث فوق عن الصنف واضغط على القلب جنبه.</p></div></section>
    <p class="dg-note">محفوظة على المتصفح ده بس، ومش هتظهر على جهاز تاني. لو الجهاز مشترك، امسحها بعد ما تخلص.</p>
    </div>`,
    scripts: '<script src="/medawix-background.js" defer></script><script src="/medawix-search.js" defer></script><script src="/drug-guide.js" defer></script>',
  }));
}
