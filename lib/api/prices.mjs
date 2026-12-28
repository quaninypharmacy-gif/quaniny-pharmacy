// 🆕 28/11/2026 سعر الطلب من الكتالوج مش من المتصفح — قبل كده السيرفر كان بيصدّق السعر اللي السلة باعتاه،
// فأي حد يقدر يطلب صنف بـ 1 جنيه ويوصل تليجرام كده. نفس المصدر اللي الصفحات بتتبني منه (data/catalog.json
// + catalog-overrides.json بالـ id)، بـ require عشان الملفين يتحزموا جوه الـ function على Vercel.
import { createRequire } from 'node:module';
import { isControlled, marketId } from '../catalog/market-clean.mjs';
const require = createRequire(import.meta.url);
const catalog = require('../../data/catalog.json');
let overrides = {};
try { overrides = require('../../data/catalog-overrides.json').by_id || {}; } catch (e) { /* مفيش تصحيحات */ }

// 🆕 23/12/2026 أصناف باقي السوق (دليل الأدوية): السلة شغالة ليها بقرار الصيدلي. السعر من ملف السوق وتقريبي، وأدوية الجدول بروشتة بس
const byMarket = new Map();
if (process.env.QUANINY_MARKET !== '0') {
  const hidden = require('../../data/market-hidden.json').names; // 28/12/2026 المكرر مايتطلبش بسعر قديم
  const fresh = require('../../data/market-prices.json').prices; // 25/12/2026 نفس السعر المعروض فى Medawix
  for (const [name, , ingredient, , price, status] of require('../../data/market.json').items) if (!status && !Object.hasOwn(hidden, name) && !isControlled(ingredient || name)) byMarket.set(marketId(name), { price: Object.hasOwn(fresh, name) ? fresh[name] : price, name, market: true });
}

const byId = new Map();
for (const it of catalog.items) {
  const o = overrides[it.id];
  const price = Number(o && o.price != null ? o.price : it.price);
  if (price > 0) byId.set(String(it.id), { price, name: (o && o.name_ar) || it.name_ar || it.name_en });
}
// id جاي من السلة 'm<رقم>' أو 'x-<اسم>' لصنف السوق → { price, name } أو null لو الصنف مش فى الكتالوج
export function catalogPrice(cartId) {
  const m = /^m(\d{1,9})$/.exec(String(cartId || ''));
  return m ? byId.get(m[1]) || null : byMarket.get(String(cartId || '')) || null;
}
