// 25/12/2026 نقارن سعر الدليل المسجّل للعبوة نفسها فقط. لا استنتاج لتاريخ التسعير الرسمي.
export function compare(before, after) {
  if (!before.source_url || before.source_url !== after.source_url || !(before.date < after.date)) throw Error('incompatible snapshots');
  const bySlug = new Map(before.items.map(x => [x.slug,x]));
  if (bySlug.size !== before.items.length || new Set(after.items.map(x => x.slug)).size !== after.items.length) throw Error('duplicate slug');
  const changes = [];
  for (const row of after.items) {
    const old = bySlug.get(row.slug);
    if (!old || row.type !== 'drug' || !row.name_en || !/\d/.test(row.name_en) ||
      !['id','type','name_en','name_ar','strength','form','active_ingredient'].every(k => old[k] === row[k])) continue;
    if (![row.price,old.price].every(p => Number.isFinite(p) && p > 0) || row.price === old.price) continue;
    changes.push({slug:row.slug, label:row.name_ar, pack:row.name_en, previous:old.price, current:row.price, effective_at:null});
  }
  return changes;
}
