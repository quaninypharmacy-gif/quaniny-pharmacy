import { MARKET } from '../../../lib/catalog/market.mjs';
import { mwPage, htmlResponse, searchField } from '../../../lib/medawix/html.mjs';
export const dynamic = 'force-static';
// 25/12/2026 المفضلة على جهاز الزائر بس (mwFav فى public/medawix.js). مش فى sitemap لأنها صفحة شخصية فاضية لجوجل.
export function GET() {
  return htmlResponse(mwPage({
    path: '/favorites', title: 'المفضلة | Medawix ميداويكس',
    description: 'الأصناف اللي حفظتها بالقلب وأسعارها فى دليل ميداويكس، من غير تسجيل.',
    body: `<div class="wrap mw-calc">
    <div class="mw-title"><h1>المفضلة</h1><p>الأصناف اللي علّمت عليها بالقلب، بآخر سعر في الدليل.</p></div>
    ${searchField(MARKET)}
    <noscript>فعّل JavaScript عشان تقدر تستخدم المفضلة.</noscript>
    <div id="dgitem" hidden></div>
    <section id="dgfav" aria-label="الأصناف المحفوظة"><div class="mw-fav0"><h2>لسه مفيش أصناف محفوظة</h2><p>ابحث فوق عن الصنف واضغط على القلب جنبه.</p></div></section>
    <p class="dg-note">محفوظة على المتصفح ده بس، ومش هتظهر على جهاز تاني. لو الجهاز مشترك، امسحها بعد ما تخلص.</p>
    </div>`,
    scripts: '<script src="/medawix-search.js" defer></script><script src="/drug-guide.js" defer></script>',
  }));
}
