// صفحات الموقع القديمة فاضلة HTML زي ما هي جوه public/ (نفس البايتات اللي كانت بتتنشر)،
// والـ config ده بيدّيها نفس الروابط اللي كان Vercel بيدّيها بـ cleanUrls — من غير .html.
// الروابط مفهرسة في جوجل وBing: أي رابط يتغير = ترتيب ضاع (quaniny-nextjs-migration، بند 1).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const PUBLIC = join(process.cwd(), 'public');

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return htmlFiles(full);
    return name.endsWith('.html') ? ['/' + relative(PUBLIC, full).split(sep).join('/')] : [];
  });
}

// '/index.html' → '/' · '/insurance/index.html' → '/insurance' · '/delivery.html' → '/delivery'
const mergedIngredients = JSON.parse(readFileSync(join(process.cwd(), 'data', 'ingredient-redirects.json'), 'utf8'));
const cleanOf = (file) => file.replace(/\/index\.html$/, '') .replace(/\.html$/, '') || '/';
const pages = htmlFiles(PUBLIC).map((file) => ({ file, clean: cleanOf(file) }));

// medawix.localhost = التجربة على الجهاز
const MW = 'https://medawix.com', MW_HOST = 'medawix\\.(?:com|localhost)';
const host = (value) => [{ type: 'host', value }];
const mwRewrites = [['/', ''], ['/indicators', '/indicators'], ['/insights', '/insights'], ['/insights/:month', '/insights/:month'], ['/shortages', '/shortages'], ['/arrivals', '/arrivals'], ['/calculator', '/calculator'], ['/favorites', '/favorites'], ['/notebook', '/notebook'], ['/about', '/about'], ['/contact', '/contact'], ['/privacy', '/privacy'], ['/alternatives', '/alternatives'], ['/alternatives/:slug', '/alternatives/:slug'], ['/interactions', '/interactions'], ['/interactions/:slug', '/interactions/:slug'], ['/robots.txt', '/robots.txt'], ['/sitemap.xml', '/sitemap.xml']]
  .map(([source, to]) => ({ source, has: host(MW_HOST), destination: '/medawix' + to }));

/** @type {import('next').NextConfig} */
export default {
  trailingSlash: false,
  async redirects() {
    // زي cleanUrls: أي طلب بـ .html يتحوّل 308 للرابط النضيف
    return [
      // 🆕 24/12/2026 medawix.com موقع لوحده من نفس الريبو. الترتيب مهم: قواعد Medawix الأول.
      { source: '/:path*', has: host('www\\.medawix\\.com'), destination: `${MW}/:path*`, permanent: true },
      { source: '/medawix', has: host(MW_HOST), destination: '/', permanent: true },
      { source: '/medawix/:page(about|contact|privacy|indicators|alternatives|interactions|insights|shortages|arrivals|calculator|favorites|notebook)', has: host(MW_HOST), destination: '/:page', permanent: true },
      { source: '/medawix/alternatives/:slug', has: host(MW_HOST), destination: '/alternatives/:slug', permanent: true },
      { source: '/medawix/interactions/:slug', has: host(MW_HOST), destination: '/interactions/:slug', permanent: true },
      { source: '/medawix/insights/:month', has: host(MW_HOST), destination: '/insights/:month', permanent: true },
      // أي صفحة من موقع الصيدلية (سلة، منتجات، تأمين، api…) مش موجودة على medawix.com، ماعدا بلاغات Medawix
      { source: '/:path((?!api/medawix-report$|medawix/|(?:alternatives|interactions)(?:/[a-z0-9-]+)?$|insights/20\\d\\d-\\d\\d$|assets/|_next/|(?:about|contact|privacy|indicators|insights|shortages|arrivals|calculator|favorites|notebook)$|[^/]+\\.(?:css|js|txt|xml|ico)$).+)', has: host(MW_HOST), destination: '/', permanent: false },
      // 🆕 24/12/2026 قرار الصيدلي: مفيش تحويل من كوانيني لـ Medawix. الروابط القديمة تروح على المنتجات. مؤقت (307) عن قصد: القرار اتغير مرتين فى يوم.
      // ملفات البيانات (/medawix/*.json) سايبينها عشان صفحة قديمة مفتوحة ماتقفش.
      { source: '/medawix', has: host('(?:www\\.)?quaniny\\.com'), destination: '/products', permanent: false },
      { source: '/medawix/:page(about|contact|privacy|alternatives|interactions|insights|shortages|arrivals|calculator|favorites|notebook)', has: host('(?:www\\.)?quaniny\\.com'), destination: '/products', permanent: false },
      { source: '/medawix/alternatives/:slug', has: host('(?:www\\.)?quaniny\\.com'), destination: '/products', permanent: false },
      { source: '/medawix/interactions/:slug', has: host('(?:www\\.)?quaniny\\.com'), destination: '/products', permanent: false },
      { source: '/medawix/insights/:month', has: host('(?:www\\.)?quaniny\\.com'), destination: '/products', permanent: false },
      { source: '/drug-guide', has: host('(?:www\\.)?quaniny\\.com'), destination: '/products', permanent: false },
      ...pages.map(({ file, clean }) => ({ source: file, destination: clean, permanent: true })),
      // 🆕 10/11/2026: /products بقت فهرس كل الأصناف (route handler) — صفحتا العناية القديمتين اتشالوا
      // وروابط الكتالوج القديمة /medicine/* بتتحوّل لنفس الصنف تحت /products (قرار الصيدلي).
      { source: '/products.html', destination: '/products', permanent: true },
      { source: '/product.html', destination: '/products', permanent: true },
      { source: '/product', destination: '/products', permanent: true },
      // 30/12/2026 نفس العلبة كانت بصفحتين (قايمة الموزع وكتالوجنا) لحد ما الحجم اتصلح 5 مل
      { source: '/products/epicrom-plus-eye-susp-drop-5-ml', destination: '/products/epicrom-plus-4-pct-10ml-eye-drops', permanent: true },
      // 31/12/2026 مواد مكررة بترتيب تاني ← صفحة واحدة
      ...Object.entries(mergedIngredients).map(([from, to]) => ({ source: `/products/ingredient/${from}`, destination: `/products/ingredient/${to}`, permanent: true })),
      { source: '/medicine', destination: '/products', permanent: true },
      { source: '/medicine/:path*', destination: '/products/:path*', permanent: true },
      // 🆕 24/12/2026 الدليل بقى Medawix. :path* عشان صفحة قديمة مفتوحة تفضل تجيب ملفات البيانات.
      { source: '/drug-guide', destination: '/medawix', permanent: true },
      { source: '/drug-guide/:path*', destination: '/medawix/:path*', permanent: true },
    ];
  },
  async rewrites() {
    // 25/12/2026 نفس المحرك من مسار محايد في كتالوج الصيدلية.
    return { beforeFiles: [...mwRewrites, { source: '/smart-search.js', destination: '/medawix-search.js' },
      ...pages.map(({ file, clean }) => ({ source: clean, destination: file, missing: host(MW_HOST) }))] };
  },
};
