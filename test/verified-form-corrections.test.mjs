import { test } from 'node:test';
import assert from 'node:assert/strict';
import { items, alternativesOf } from '../lib/catalog/data.mjs';

const byId = new Map(items.map((x) => [x.id,x]));
const alternatives = (id) => alternativesOf(byId.get(id)).map((x) => x.id);
function excludesBoth(a,b) {
  assert.ok(!alternatives(a).includes(b), `${a} must not suggest ${b}`);
  assert.ok(!alternatives(b).includes(a), `${b} must not suggest ${a}`);
}

test('IV Amrizole and oral antibiotics are not linked as equivalents', () => {
  assert.equal(byId.get(117).strength, '5 mg/mL');
  assert.match(byId.get(117).form, /وريدي/);
  for (const id of [116,1171,2288]) excludesBoth(117,id);
  assert.ok(alternatives(116).includes(1171));
});

test('rectal Paragesic no longer suggests or is suggested by the six reviewed oral products', () => {
  assert.match(byId.get(2160).form, /شرجي/);
  for (const id of [33,515,2138,2157,2164,2557]) excludesBoth(2160,id);
  assert.ok(alternatives(2138).includes(515));
});

test('inhalation products keep the exact per-mL or per-2-mL denominator', () => {
  for (const [id, strength] of [[391,'0.5 mg/2 mL'],[1709,'0.25 mg/2 mL'],[1710,'0.5 mg/2 mL'],[2297,'0.25 mg/mL'],[2298,'0.5 mg/mL']]) {
    assert.equal(byId.get(id).strength, strength);
    assert.match(byId.get(id).form, /للاستنشاق/);
  }
  excludesBoth(1709,2297);
  excludesBoth(1710,2298);
  excludesBoth(391,2298);
  assert.ok(alternatives(391).includes(1710));
});

test('Forflozin strengths stay distinct and infant Choletrix strength is per drop, not per bottle', () => {
  assert.equal(byId.get(1219).strength, '5/1000 mg');
  // التركيز نفسه هو المهم؛ المسافة قبل mg اتوحدت فى السيستم 23/12.
  assert.equal(byId.get(1218).strength.replace(/\s+/g, ''), '10/1000mg');
  for (const [id,size] of [[544,'10 mL'],[545,'30 mL']]) {
    assert.equal(byId.get(id).strength, '400 IU/drop');
    assert.ok(byId.get(id).name_en.includes(size));
    assert.match(byId.get(id).name_ar,/لكل نقطة/);
  }
  assert.equal(byId.get(543).strength, '1000 IU/drop');
});
