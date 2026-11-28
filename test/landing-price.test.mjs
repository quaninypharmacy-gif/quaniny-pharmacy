// 🆕 28/11/2026 صفحات الهبوط (public/rily-grow.html) فيها السعر مكتوب بإيد فى النص وفى data-med.
// السيرفر بيحسب من الكتالوج، فالعميل مبيدفعش غلط — بس الصفحة ممكن تكتب سعر قديم. الاختبار ده بيقع لو الكتالوج اتغير والصفحة لأ.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogPrice } from '../lib/api/prices.mjs';

const PAGES = [{ file: 'public/rily-grow.html', id: 'm2358' }];

for (const pg of PAGES) {
  test(`${pg.file}: السعر = سعر الكتالوج لـ ${pg.id}`, () => {
    const html = readFileSync(pg.file, 'utf8');
    const cat = catalogPrice(pg.id);
    assert.ok(cat, `${pg.id} مش فى الكتالوج — الطلب من الصفحة هيترفض`);
    const meds = [...html.matchAll(/data-med='([^']+)'/g)].map((m) => JSON.parse(m[1]));
    assert.ok(meds.length > 0, 'مفيش زرار طلب');
    for (const m of meds) { assert.equal(m.id, pg.id); assert.equal(m.p, cat.price, `data-med p=${m.p} والكتالوج ${cat.price}`); }
    const shown = [...html.matchAll(/(\d+) جنيه/g)].map((m) => Number(m[1])).filter((n) => n !== 15);
    for (const n of shown) assert.equal(n, cat.price, `النص فيه ${n} جنيه والكتالوج ${cat.price}`);
    assert.ok(!html.includes('01017298760'), 'رقم المالك الشخصي ممنوع');
  });
}
