// 25/12/2026 فهرس الويب المصور مستقل عن search-index.json لأن تطبيق العملاء بيقرأ شكل الصف القديم.
import { sorted } from '../../../lib/catalog/data.mjs';
import { extras } from '../../../lib/catalog/extra.mjs';
import { imgOf } from '../../../lib/catalog/images.mjs';
import { quaniImg } from '../../../lib/catalog/guide-images.mjs';

export const dynamic = 'force-static';
export function GET() {
  const rows = sorted.map(it => [it.slug, it.name_ar, it.name_en, it.active_ingredient, it.price, 0, '', it.id, imgOf(it)?.s || '']);
  for (const x of extras) rows.push([x.slug, x.name_ar, x.name, x.ingredient, x.old ? 0 : x.price, 1, x.find_ar, 0, x.img ? quaniImg(x.img) : '']);
  return Response.json(rows);
}
