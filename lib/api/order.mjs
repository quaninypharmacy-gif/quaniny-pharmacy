import { catalogPrice } from './prices.mjs';
const TG_TOKEN = process.env.TG_BOT_TOKEN, TG_CHAT = process.env.TG_CHAT_ID;
const SB_URL = process.env.SUPABASE_URL, SB_KEY = process.env.SUPABASE_SERVICE_KEY;
const esc = (s) => String(s == null ? '' : s).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
const clean = (s, max) => String(s == null ? '' : s).trim().slice(0, max);

async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch (e) { return {}; } }
  let raw = '';
  for await (const chunk of req) raw += chunk;
  try { return JSON.parse(raw || '{}'); } catch (e) { return {}; }
}
function orderNo(prefix) {
  const d = new Date(), p = (n) => String(n).padStart(2, '0');
  return `${prefix}${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${Math.floor(Math.random() * 900 + 100)}`;
}
async function sendTelegram(text) {
  if (!TG_TOKEN || !TG_CHAT) throw new Error('telegram_not_configured');
  const r = await fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: TG_CHAT, text, parse_mode: 'HTML', disable_web_page_preview: true })
  });
  const d = await r.json();
  if (!d.ok) throw new Error('telegram_failed:' + (d.description || ''));
}
// 🩹 28/11 بيرجّع true/false ومبيرميش — الفشل بيتكتب فى رسالة تليجرام بدل ما يضيع فى السكوت
async function persist(row) {
  if (!SB_URL || !SB_KEY) { console.error('order_persist_not_configured'); return false; }
  try {
    const r = await fetch(`${SB_URL}/rest/v1/orders`, {
      method: 'POST',
      headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(row),
      signal: AbortSignal.timeout(5000)
    });
    if (!r.ok) console.error('order_persist_failed', r.status);
    return r.ok;
  } catch (e) { console.error('order_persist_failed', e && e.message); return false; }
}
/* 🆕 26/11/2026 (قرار الصيدلي 26/11) الصنف الغير متوفر ميتطلبش — الفحص هنا لأن زرار السلة لوحده ممكن يتخطى
   (سلة قديمة، صفحة مفتوحة من بدري، طلب مباشر). نفس قاعدة public/app.js بالظبط: المنع على «غير متوفر» المؤكد بس.
   الملف مااتقراش فى 2.5 ثانية / بايظ / أقدم من 48 ساعة ← الطلب يعدّي (الصيدلية بتتصل تأكد قبل التوصيل)، عشان
   عطل فى ملف التوافر ميوقفش كل الطلبات. */
const AV_URLS = ['https://quaniny-images.pages.dev/api/availability.json', 'https://quaniny-images.pages.dev/availability.json'];
const AV_MAX_AGE = 48 * 3600 * 1000;
async function fetchOutSet() {
  for (const url of AV_URLS) {
    try {
      const r = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(2500) });
      if (!r.ok) continue;
      const a = await r.json();
      if (!a || a.v !== 2 || !Array.isArray(a.out)) continue;
      const checked = Date.parse(a.checked_at);
      if (!checked || Date.now() - checked > AV_MAX_AGE) return null; // قديم ← مفيش منع
      return new Set(a.out.map(String));
    } catch (e) { /* جرّب الاحتياطي */ }
  }
  return null;
}
// كل جزء حروف وأرقام و . - _ بس، 40 حرف — مفيش مكان لبيانات شخصية أو HTML
function sourceText(x) {
  if (!x || typeof x !== 'object') return '';
  const c = (v) => String(v == null ? '' : v).replace(/[^\w.\-]/g, '').slice(0, 40);
  const s = c(x.s); if (!s) return '';
  const l = String(x.l || '').replace(/[^\w/.\-]/g, '').slice(0, 60);
  return [s, c(x.m), c(x.c), c(x.k), l].filter(Boolean).join(' / ');
}
export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'method_not_allowed' }); }
  if (!TG_TOKEN || !TG_CHAT) return res.status(500).json({ error: 'not_configured' });

  const body = await readJson(req);
  const name = clean(body.name, 80), phone = clean(body.phone, 20).replace(/\s|-/g, '');
  const address = clean(body.address, 300), note = clean(body.note, 400);
  const items = Array.isArray(body.items) ? body.items.slice(0, 40) : [];

  if (name.length < 2) return res.status(400).json({ error: 'invalid_name' });
  if (!/^0?1[0-9]{9}$/.test(phone)) return res.status(400).json({ error: 'invalid_phone' });
  if (address.length < 6) return res.status(400).json({ error: 'invalid_address' });
  if (!items.length) return res.status(400).json({ error: 'empty_cart' });

  // 🩹 28/11/2026 السعر والاسم من الكتالوج بالـ id — سعر واسم المتصفح بيتجاهلوا. صنف مش فى الكتالوج (اتشال، أو
  // سلة قديمة من غير id) ← الطلب يترفض باسمه عشان الزبون يشيله، بدل ما يتحسب بأي سعر.
  // 🆕 23/12/2026 صنف السوق (x-…): سعره تقريبي، والعلامة جوه الاسم عشان تفضل ظاهرة فى تليجرام والأوردرات المحفوظة
  let total = 0, market = 0; const lines = [], pids = [], unknown = [];
  for (const it of items) {
    const q = Math.max(1, Math.min(99, parseInt(it && it.qty, 10) || 1));
    const id = String((it && it.id) || '');
    const cat = catalogPrice(id);
    if (!cat) { unknown.push({ id, name: clean(it && it.name, 120) }); continue; }
    total += cat.price * q; lines.push({ name: clean(cat.name, 120) + (cat.market ? ' (سوق: أكّد السعر والتوفر)' : ''), qty: q, price: cat.price });
    if (cat.market) market++;
    pids.push(cat.market ? '' : id.slice(1));
  }
  total = Math.round(total * 100) / 100;
  if (unknown.length) return res.status(409).json({ error: 'unknown_item', ids: unknown.map((x) => x.id), names: unknown.map((x) => x.name) });
  if (!lines.length) return res.status(400).json({ error: 'empty_cart' });

  if (pids.some(Boolean)) {
    const outSet = await fetchOutSet();
    if (outSet) {
      const bad = lines.map((l, i) => ({ l, pid: pids[i] })).filter((x) => x.pid && outSet.has(x.pid));
      if (bad.length) return res.status(409).json({ error: 'out_of_stock', out: bad.map((x) => Number(x.pid)), names: bad.map((x) => x.l.name) });
    }
  }

  // 🆕 28/11/2026 مصدر الطلب (utm/fbclid من app.js) — عشان نعرف الطلب جه من أنهي إعلان. مفيش عمود له فى orders لسه
  // (إضافته محتاجة موافقة)، فبيتكتب فى تليجرام وفى آخر الملاحظة بين [] عشان يتعدّ.
  const src = sourceText(body.src);
  const no = orderNo('Q');
  // 🩹 28/11/2026 الحفظ قبل تليجرام: لو فشل، الطلب يكمّل (الصيدلية بتستلمه على تليجرام) بس الرسالة بتقول صراحة
  // إنه مااتسجلش — قبل كده كان بيضيع من عدّ فواتير الحملة وتذكير العلاج الشهري من غير ما حد يعرف.
  const saved = await persist({ order_no: no, kind: 'shop', care_type: null, customer_name: name, phone, address, items: lines, total, note: [note, src ? `[مصدر: ${src}]` : ''].filter(Boolean).join(' ') || null, refill_due_on: null });
  const msg = (saved ? '' : '⚠️ <b>الطلب ده مااتسجلش فى الداتابيز — سجّله يدوي</b>\n') + `🛒 <b>طلب منتجات — ${esc(no)}</b>\n━━━━━━━━━━━━━━\n` +
    lines.map((l) => `• ${esc(l.name)} ×${l.qty} = ${Math.round(l.price * l.qty * 100) / 100} ج`).join('\n') +
    `\n━━━━━━━━━━━━━━\n💰 <b>الإجمالي:</b> ${total} ج — الدفع عند الاستلام\n` +
    (market ? `⚠️ <b>فيه ${market} صنف من باقي السوق:</b> السعر تقريبي، أكّد السعر والتوفر مع الزبون الأول\n` : '') +
    `👤 <b>الاسم:</b> ${esc(name)}\n📞 <b>التليفون:</b> ${esc(phone)}\n📍 <b>العنوان:</b> ${esc(address)}\n` +
    (note ? `📝 <b>ملاحظات:</b> ${esc(note)}\n` : '') +
    `📣 <b>المصدر:</b> ${esc(src || 'مباشر / مش معروف')}\n`;

  try { await sendTelegram(msg); }
  catch (e) { console.error('order_notify_failed', e && e.message); return res.status(502).json({ error: 'notify_failed' }); }
  return res.status(200).json({ ok: true, orderNo: no, total, estimated: market > 0 });
}
