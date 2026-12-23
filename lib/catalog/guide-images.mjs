// 🆕 24/12/2026 صور /drug-guide: أصنافنا بصورنا (images.mjs)، والسوق والموزع من R2 (data/guide-images.json، مبني فى ريبو quaniny-guide-images).
// إخفاء صور السوق كلها: QUANINY_GUIDE_IMAGES=0.
import conf from '../../data/guide-images.json' with { type: 'json' };
const ON = process.env.QUANINY_GUIDE_IMAGES !== '0';
const more = new Set(ON ? conf.more.map(String) : []);
export const imgBase = [conf.base + '/', '.webp?v=' + conf.v];
export const marketImg = (en) => (ON && conf.market[en]) || 0;   // كود الصورة أو 0
export const moreImg = (code) => (more.has(String(code)) ? 1 : 0); // الصورة باسم الكود نفسه
