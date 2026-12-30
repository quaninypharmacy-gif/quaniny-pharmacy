// اختصارات الملف (S.R. / F.C.T. / ORALLY DIS.TABS) للي alternatives.mjs بيقراه
// ممتد المفعول مكتوب فى الملف بطرق كتير (S.R / S.R.F.C / LONG / CONTINUS / SLOW-): أي واحدة منهم = ممتد، قبل أي تنضيف تاني
const EXTENDED = /\b[smxec]\.?\s?r\b|\bx\.?\s?l\b|\bl\.\s?a\b|\blong\b|contin|contr\.|\bslow|retard|\bmst\b/;
export const cleanName = (s) => `${clean(s)}${EXTENDED.test(String(s).toLowerCase()) ? ' sr' : ''}`;
// «DEXTROSE 5% & SODIUM CHLORIDE 0.45% I.V. INF. 500 ML»: التركيزين مع بعض، و«I.V. INF.» من غير أمبول ولا فيال = محلول
const fluid = (s) => (/\bi\.?\s?v\.?\s*inf\b/.test(s) && !/(?:\b|\d)(amp|vial|syringe|syr)|\binj\b/.test(s) ? s.replace(/\bi\.?\s?v\.?\s*inf\b\.?/, 'iv infusion').replace(/(dextrose|glucose|sodium chloride) ([\d.]+)% & (dextrose|glucose|sodium chloride) ([\d.]+)%/, '$1 $3 $2%/$4%') : s);
const clean = (s) => fluid(String(s).toLowerCase())
  // 30/12/2026 «250I.U.» كانت بتبقى «250i u» فالتركيز يضيع، و«(RUBBER CAP)» غطا الزجاجة كان بيتقري كبسولة
  .replace(/\bm\.\s?i\.\s?u\b\.?|(\d)\s?m\.?\s?i\.\s?u\b\.?/g, '$1 miu ').replace(/i\.\s?u\b\.?/g, 'iu ').replace(/\(?\brubber cap\b\)?/g, ' ')
  .replace(/\bpre-?\s?filled syr\b\.?|\bpref\.?\s*\+?\s*syr\b\.?/g, 'prefilled syringe ').replace(/\b(?:oral )?dps\b\.?/g, (m) => m.replace(/dps\.?/, 'drops ')).replace(/\bsyp\b\.?/g, 'syrup ')
  .replace(/\b([a-z])\.\s?([a-z])\b\.?(?:\s?([a-z])\b\.)?/g, (_, a, b, c) => ' ' + a + b + (c || '') + ' ')
  .replace(/\bfct\b/g, 'fc tab').replace(/\boral(?:ly)?\s*dis\w*\.?\s*/g, 'orodispersible ').replace(/\bpref?\.?\s*(?=syringe)/g, 'prefilled ')
  .replace(/\b(ext|prol|sust|mod|cont)\w*\.?\s*rel\w*\.?/g, 'extended release').replace(/\bsl\b/g, 'sublingual').replace(/\bsoln?\b\.?/g, 'solution')
  .replace(/([a-z])\.(?=[a-z\s]|$)/g, '$1 ').replace(/\s+/g, ' ').trim();
// 🆕 23/12/2026 رقم صنف السوق فى السلة: من الاسم نفسه، فمابيتغيرش لما الملف يتبني تاني. نفس السطر فى public/drug-guide.js
export const marketId = (name) => 'x-' + String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// 🆕 23/12/2026 الصيدلي فتح السلة لأصناف السوق. أدوية الجدول والمخدرات مش بتتطلب من السلة (WORKING-AGREEMENT §4) ← «اطلبه بروشتة».
// أدوية البرد (سودوإيفيدرين/ديكستروميثورفان) سلة عادي زي أصنافنا.
const CONTROLLED = /morphin|morphon|fentan|pethidin|meperidin|oxycod|hydrocod|codein|tramad|tapentad|nalbuph|butorph|buprenor|methadon|ketamin|pentazoc|\b(?:di|clon|lor|brom|ox|nitr|tetr|flur|medaz|pr|tem|lormet|flunitr)azepam|bromazepam|\b(?:alpr|mid|tri|est)azolam|chlordiaz|clobazam|cloraz|zolpid|zalepl|zopicl|barbit|thiopent|primidon|pregabal|gabapent|methylphen|amphet|trihexyph|benzhex|misoprost|mifeprist|tianept|carisoprod/i;
export const isControlled = (ingredient) => CONTROLLED.test(String(ingredient));
// «PARACETAMOL(ACETAMINOPHEN)» و«SERRATIOPEPTIDASE 10 MG» ← اسم المادة بس. «EQUIVALENT TO» = مش محسومة
// 30/12/2026 التركيز ساعات مكتوب في خانة المادة مش في الاسم («ACETYLCYSTEINE 300MG+VITAMIN C 500MG»): بيتاخد لو كل مادة قدامها رقم واحد بالظبط
export function ingredientStrength(s) {
  const t = String(s).toLowerCase().replace(/i\.\s?u\b\.?/g, 'iu');
  if (/equiv|\beq\b| - |\(/.test(t)) return '';
  const den = (t.match(/\/\s*(\d+(?:\.\d+)?)\s*ml\s*$/) || [])[1], a = t.replace(/\/\s*\d+(?:\.\d+)?\s*ml\s*$/, '').split('+').map((p) => [...p.matchAll(/(\d+(?:\.\d+)?)\s*(mg|mcg|gm|g|iu|%)(?![a-z])/g)]);
  return a.every((m) => m.length === 1) ? a.map(([m]) => `${m[1]} ${m[2]}`).join(' + ') + (den ? `/${den} ml` : '') : '';
}
export function cleanIngredient(s) {
  const t = String(s).toLowerCase();
  if (/equiv|\beq\b/.test(t)) return '';
  return t.replace(/\([^)]*\)/g, ' ').replace(/\d+(?:[.,]\d+)?\s*(?:mg|mcg|gm|g|iu|i\.u\.?|%|ml)\b(?:\s*\/\s*\d*\s*ml)?/g, ' ').replace(/\s*\+\s*/g, ' + ').replace(/\s+/g, ' ').trim();
}
