// 🆕 24/12/2026 صور /drug-guide: أصنافنا بصورنا (images.mjs)، والسوق والموزع من R2 (data/guide-images.json، مبني فى ريبو quaniny-guide-images).
// إخفاء صور السوق كلها: QUANINY_GUIDE_IMAGES=0.
import { imgOf } from './images.mjs';
import conf from '../../data/guide-images.json' with { type: 'json' };
const ON = process.env.QUANINY_GUIDE_IMAGES !== '0';
const more = new Set(ON ? conf.more.map(String) : []);
// 🆕 24/12/2026 medawix.com بيعرض كل الصور باسطمبة Medawix (بعتها الصيدلي): /w/<كود> للسوق و/w/o<id> لأصناف كوانيني. quaniny.com بصوره زي ما هي.
// الرجوع للصور من غير اسطمبة: QUANINY_MEDAWIX_FRAME=0. الرسم: exports/medawix-logo/photos.cjs، والرفع: tools/r2-upload.cjs --frame.
const FRAME = process.env.QUANINY_MEDAWIX_FRAME !== '0' && conf.frame;
export const imgBase = [(FRAME || conf.base) + '/', '.webp?v=' + conf.v];
export const ourImg = (it) => { const i = imgOf(it); return !i ? 0 : FRAME ? `${FRAME}/o${it.id}.webp?v=${conf.v}` : i.s; };
// 🆕 24/12/2026 صفحات السوق على quaniny.com باسطمبة كوانيني (exports/medawix-logo/quaniny-frame.cjs). QUANINY_FRAME_BASE للتجربة على الجهاز قبل رفع الصور.
export const quaniImg = (code) => `${process.env.QUANINY_FRAME_BASE || conf.qframe}/${code}.webp?v=${conf.v}`;
export const marketImg = (en) => (ON && conf.market[en]) || 0;   // كود الصورة أو 0
// 🆕 25/12/2026 alt = صنف موزع صورته بكود تاني (أصناف ابن سينا كودها i…): بيرجع كود الصورة. 1 = الصورة باسم الكود نفسه.
export const moreImg = (code) => (more.has(String(code)) ? 1 : (ON && conf.alt && conf.alt[code]) || 0);
