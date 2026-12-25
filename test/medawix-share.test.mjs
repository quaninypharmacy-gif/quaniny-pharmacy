import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const m = { exports: {} };
new Function('module', readFileSync(new URL('../public/medawix-share.js', import.meta.url), 'utf8'))(m);
const { text, pdf } = m.exports;
const r = (x) => ({ ar: 'أوجمنتين 1 جرام 14 قرص', en: 'Augmentin 1 g 14 tab', ltr: false, boxes: 2, price: 210, sum: 420, date: '2026-12-23', approx: false, days: 0, ...x });
test('رسالة واتساب: الأرقام والتواريخ والتحذير، ومن غير كمية يومية', () => {
  const t = text({ rows: [r({ days: 30 }), r({ ar: 'KLAVOX 1GM 14 F.C.TAB.', ltr: true, boxes: 1, price: 75, sum: 75, date: '2026-06-20', approx: true })], total: 495, out: ['صنف ملغي'], month: false });
  assert.match(t, /^\*تقدير تكلفة الروشتة\*/); assert.match(t, /علبتين × 210 = 420 جنيه \(تكفي 30 يوم\)/); assert.match(t, /علبة واحدة = 75 جنيه - سعر تقريبي/);
  assert.match(t, /\*الإجمالي: 495 جنيه\*/); assert.match(t, /مش محسوب \(من غير سعر\): صنف ملغي/); assert.match(t, /من 20\/6\/2026 لحد 23\/12\/2026/);
  assert.match(t, /المطبوع على العلبة/); assert.match(t, /https:\/\/medawix\.com\/calculator/); assert.doesNotMatch(t, /undefined|NaN|في اليوم|quaniny|كوانيني/i);
  assert.match(text({ rows: [r({ days: 30 })], total: 420, out: [], month: true }), /^\*تكلفة العلاج في الشهر\*/);
});
test('ملف PDF سليم: كل عنوان فى الجدول بيشاور على مكانه', () => {
  const b = pdf([1, 2].map(() => ({ jpeg: new Uint8Array([255, 216, 255, 217]), w: 1240, h: 1754 }))), s = Buffer.from(b).toString('latin1');
  assert.ok(s.startsWith('%PDF-1.4') && s.endsWith('%%EOF')); assert.match(s, /\/Count 2/);
  const x = +s.match(/startxref\n(\d+)/)[1]; assert.equal(s.slice(x, x + 4), 'xref');
  [...s.slice(x).matchAll(/(\d{10}) 00000 n/g)].forEach((m, i) => assert.ok(s.slice(+m[1]).startsWith(`${i + 1} 0 obj`), 'obj ' + (i + 1)));
});
test('مفيش إرسال من الصفحة غير لواتساب بضغطة الزائر', () => {
  const s = readFileSync('public/medawix-share.js', 'utf8'); assert.doesNotMatch(s, /fetch\(|XMLHttp|sendBeacon|track\(/); assert.equal((s.match(/https:\/\/wa\.me/g) || []).length, 1);
});
