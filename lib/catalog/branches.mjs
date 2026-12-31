// 31/12/2026 البائع فى بيانات Product: الصيدلية بفرعيها ومواعيدهم. المصدر الوحيد هو JSON-LD بتاع public/branches.html،
// فأي تعديل فى العنوان أو المواعيد هناك بيوصل لصفحات الأصناف مع البناء.
// OfferShippingDetails مش هنا عن قصد: محتاج مدة توصيل بالأيام (ممنوع وعد ميعاد)، والتوصيل ببلاش فى 66 منطقة مش مصر كلها.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ORG, SITE } from './html.mjs';

const src = readFileSync(join(process.cwd(), 'public', 'branches.html'), 'utf8');
const nodes = [...src.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => { const j = JSON.parse(m[1]); return j['@graph'] || [j]; });
export const branches = nodes.filter((n) => n['@type'] === 'Pharmacy')
  .map((n) => ({ '@type': 'Pharmacy', '@id': n['@id'], name: n.name, url: n.url, image: n.image, telephone: n.telephone, address: n.address, openingHoursSpecification: n.openingHoursSpecification }));
export const SELLER = { '@type': 'Organization', ...ORG, name: 'صيدلية كوانيني', url: `${SITE}/`, department: branches };
