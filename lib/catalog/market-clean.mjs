// اختصارات الملف (S.R. / F.C.T. / ORALLY DIS.TABS) للي alternatives.mjs بيقراه
// ممتد المفعول مكتوب فى الملف بطرق كتير (S.R / S.R.F.C / LONG / CONTINUS / SLOW-): أي واحدة منهم = ممتد، قبل أي تنضيف تاني
const EXTENDED = /\b[smxec]\.?\s?r\b|\bx\.?\s?l\b|\bl\.\s?a\b|\blong\b|contin|contr\.|\bslow|retard|\bmst\b/;
export const cleanName = (s) => `${clean(s)}${EXTENDED.test(String(s).toLowerCase()) ? ' sr' : ''}`;
const clean = (s) => String(s).toLowerCase()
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
export function cleanIngredient(s) {
  const t = String(s).toLowerCase();
  if (/equiv|\beq\b/.test(t)) return '';
  return t.replace(/\([^)]*\)/g, ' ').replace(/\d+(?:[.,]\d+)?\s*(?:mg|mcg|gm|g|iu|i\.u\.?|%|ml)\b(?:\s*\/\s*\d*\s*ml)?/g, ' ').replace(/\s*\+\s*/g, ' + ').replace(/\s+/g, ' ').trim();
}
