// 🆕 30/11/2026 مكتبة /guides: كل دليل ليه قسم معروف، الـ related بيشاور على أدلة موجودة، وفيديو كل دليل ليه بيانات جوجل كاملة.
// والمسودة (reviewed ≠ true) مبتظهرش على الإنتاج — لا فى المكتبة ولا كلينك «حلقات مرتبطة».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const G = JSON.parse(readFileSync('data/guides.json', 'utf8'));
const V = JSON.parse(readFileSync('data/videos.json', 'utf8'));
const slugs = new Set(G.guides.map((g) => g.slug));
const topics = new Set((G.topics || []).map((t) => t.id));

test('كل دليل ليه topic من الأقسام، والـ related موجود ومش نفسه', () => {
  for (const g of G.guides) {
    assert.ok(topics.has(g.topic), `${g.slug}: topic «${g.topic}» مش فى topics`);
    for (const r of g.related || []) { assert.ok(slugs.has(r), `${g.slug} → ${r} مش موجود`); assert.notEqual(r, g.slug); }
  }
});

test('فيديو الدليل: id يوتيوب، تاريخ بالأوفست، مدة ISO، والدليل موجود', () => {
  for (const v of V.videos.filter((x) => x.place && x.place.type === 'guide')) {
    assert.match(v.id, /^[A-Za-z0-9_-]{11}$/);
    assert.match(v.upload_date, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?[+-]\d{2}:\d{2}$/, `${v.id} upload_date`);
    assert.match(v.duration, /^PT(\d+H)?(\d+M)?(\d+S)?$/, `${v.id} duration`);
    assert.ok(slugs.has(v.place.slug), `${v.id} → ${v.place.slug}`);
  }
});

test('الإنتاج: المسودات مش فى المكتبة ولا فى «حلقات مرتبطة»', async () => {
  delete process.env.QUANINY_DRAFTS;
  const { guides, guidesByTopic, relatedOf } = await import('../lib/catalog/content.mjs');
  const live = new Set(G.guides.filter((g) => g.reviewed === true).map((g) => g.slug));
  assert.deepEqual(new Set(guides.map((g) => g.slug)), live);
  for (const t of guidesByTopic()) for (const g of t.list) assert.ok(live.has(g.slug));
  for (const g of guides) for (const r of relatedOf(g)) assert.ok(live.has(r.slug), `${g.slug} بيوري مسودة ${r.slug}`);
});
