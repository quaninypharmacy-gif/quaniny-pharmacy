import { catalogPrice } from './prices.mjs';
import { createHash, randomUUID } from 'node:crypto';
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
// 25/12/2026 نفس المحاولة بنفس البيانات لها رقم واحد حتى بعد منتصف الليل.
// القيد unique على orders.order_no هو اللي بيفصل بين طلبين وصلوا في نفس اللحظة.
function orderNo(attempt, customer, items) {
  const payload = [attempt || randomUUID(), customer, items.map(i => [String(i.id), Number(i.qty)])];
  return 'Q-' + createHash('sha256').update(JSON.stringify(payload)).digest('hex').slice(0, 20).toUpperCase();
}
async function sendTelegram(text) {
  if (!TG_TOKEN || !TG_CHAT) throw new Error('telegram_not_configured');
  const r = await fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(4500),
    body: JSON.stringify({ chat_id: TG_CHAT, text, parse_mode: 'HTML', disable_web_page_preview: true })
  });
  const d = await r.json();
  if (!d.ok) throw new Error('telegram_failed');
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
    if (r.status === 409) return 'duplicate';
    if (!r.ok) console.error('order_persist_failed', r.status);
    return r.ok;
  } catch (e) { console.error('order_persist_failed', e && e.message); return false; }
}
async function priorReceipt(no) {
  const r = await fetch(SB_URL + '/rest/v1/orders?select=total,items&kind=eq.shop&order_no=eq.' + no + '&limit=1', {
    headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY },
    cache: 'no-store', signal: AbortSignal.timeout(3500)
  });
  if (!r.ok) throw new Error('receipt lookup failed');
  const [row] = await r.json();
  if (!row) return null;
  if (!Number.isFinite(Number(row.total))) throw new Error('receipt invalid');
  return { ok: true, orderNo: no, total: Number(row.total), estimated: row.items.some(x => x.name.endsWith(' (سوق: أكّد السعر والتوفر)')), replay: true };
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
  const items = Array.isArray(body.items) ? body.items : [];
  const attempt = body.attempt;
  if (attempt != null && !/^[a-f0-9]{32}$/.test(attempt)) return res.status(400).json({ error: 'invalid_attempt' });

  if (name.length < 2) return res.status(400).json({ error: 'invalid_name' });
  if (!/^0?1[0-9]{9}$/.test(phone)) return res.status(400).json({ error: 'invalid_phone' });
  if (address.length < 6) return res.status(400).json({ error: 'invalid_address' });
  if (!items.length) return res.status(400).json({ error: 'empty_cart' });
  if (items.length > 40 || items.some(it => !it || !Number.isInteger(it.qty) || it.qty < 1 || it.qty > 99))
    return res.status(400).json({ error: 'cart_limits' });
  const no = orderNo(attempt, [name, phone, address, note], items);
  // 25/12/2026 ممكن المخزون يتغير بعد الحفظ وقبل ما العميل يستلم الرد.
  if (attempt && body.retry === true && SB_URL && SB_KEY) {
    try {
      const receipt = await priorReceipt(no);
      if (receipt) return res.status(200).json(receipt);
    } catch {
      return res.status(503).json({ error: 'check_order', orderNo: no });
    }
  }

  // 🩹 28/11/2026 السعر والاسم من الكتالوج بالـ id — سعر واسم المتصفح بيتجاهلوا. صنف مش فى الكتالوج (اتشال، أو
  // سلة قديمة من غير id) ← الطلب يترفض باسمه عشان الزبون يشيله، بدل ما يتحسب بأي سعر.
  // 🆕 23/12/2026 صنف السوق (x-…): سعره تقريبي، والعلامة جوه الاسم عشان تفضل ظاهرة فى تليجرام والأوردرات المحفوظة
  let total = 0, market = 0; const lines = [], pids = [], unknown = [];
  for (const it of items) {
    const q = it.qty;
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
  // 🩹 28/11/2026 الحفظ قبل تليجرام: لو فشل، الطلب يكمّل (الصيدلية بتستلمه على تليجرام) بس الرسالة بتقول صراحة
  // إنه مااتسجلش — قبل كده كان بيضيع من عدّ فواتير الحملة وتذكير العلاج الشهري من غير ما حد يعرف.
  const saved = await persist({ order_no: no, kind: 'shop', care_type: null, customer_name: name, phone, address, items: lines, total, note: [note, src ? `[مصدر: ${src}]` : ''].filter(Boolean).join(' ') || null, refill_due_on: null });
  if (saved === 'duplicate') {
    try {
      const receipt = await priorReceipt(no);
      if (!receipt) throw new Error('receipt missing');
      return res.status(200).json(receipt);
    }
    catch { return res.status(503).json({ error: 'check_order', orderNo: no }); }
  }
  const msg = (saved ? '' : '⚠️ <b>الطلب ده مااتسجلش فى الداتابيز — سجّله يدوي</b>\n') + `🛒 <b>طلب منتجات — ${esc(no)}</b>\n━━━━━━━━━━━━━━\n` +
    lines.map((l) => `• ${esc(l.name)} ×${l.qty} = ${Math.round(l.price * l.qty * 100) / 100} ج`).join('\n') +
    `\n━━━━━━━━━━━━━━\n💰 <b>الإجمالي:</b> ${total} ج — الدفع عند الاستلام\n` +
    (market ? `⚠️ <b>فيه ${market} صنف من باقي السوق:</b> السعر تقريبي، أكّد السعر والتوفر مع الزبون الأول\n` : '') +
    `👤 <b>الاسم:</b> ${esc(name)}\n📞 <b>التليفون:</b> ${esc(phone)}\n📍 <b>العنوان:</b> ${esc(address)}\n` +
    (note ? `📝 <b>ملاحظات:</b> ${esc(note)}\n` : '') +
    `📣 <b>المصدر:</b> ${esc(src || 'مباشر / مش معروف')}\n`;

  try { await sendTelegram(msg); }
  catch (e) {
    // إعادة الإشعار فقط عند رفض صريح. لو الرد ضاع ممكن يكون وصل فعلًا.
    try {
      if (e.message !== 'telegram_failed') throw e;
      await new Promise(resolve => setTimeout(resolve, 500));
      await sendTelegram(msg);
    } catch {
      console.error('order_notify_failed', no);
      if (!saved) return res.status(502).json({ error: 'notify_failed', orderNo: no });
      return res.status(200).json({ ok: true, orderNo: no, total, estimated: market > 0, contactRequired: true });
    }
  }
  // Q01: notification accepted, durable order not confirmed. No automatic resend.
  if (!saved) {
    // Older clients only check HTTP success and ok. Keep their carts intact too.
    return res.status(202).json({ ok: false, orderNo: no, total, estimated: market > 0, manualReview: true, contactRequired: true });
  }
  return res.status(200).json({ ok: true, orderNo: no, total, estimated: market > 0 });
}
