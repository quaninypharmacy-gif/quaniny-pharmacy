// 🆕 24/12/2026 بلاغات ورسايل medawix.com ← نفس بوت تليجرام بتاع السلة (قرار الصيدلي: «يوصلني على تليجرام زي السلة»، ومن غير رقم الصيدلية على الموقع).
// مابيتحفظش فى داتابيز. اسم الصنف نص من المتصفح ← بيتقص ويتنضف، ومفيش حاجة بتتعدل لوحدها.
const esc = (s) => String(s).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
const clean = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b-\u001f\u200e\u200f\u202a-\u202e]/g, '').trim().slice(0, max);
const KINDS = { price: '💰 سعر غلط', info: 'ℹ️ معلومة غلط', missing: '➕ صنف ناقص', contact: '✉️ رسالة' };
const ORIGIN = /^https?:\/\/(?:(?:www\.)?medawix\.com|medawix\.localhost(?::\d+)?)$/;
const WINDOW = 10 * 60e3, PER_IP = 5, ALL = 40;
let hits = []; // لكل نسخة سيرفر، مش حماية كاملة: بتوقف الإزعاج العادي بس
export const resetLimits = () => { hits = []; };

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'method_not_allowed' }); }
  if (!ORIGIN.test(String(req.headers.origin || ''))) return res.status(403).json({ error: 'bad_origin' });
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
  if (!b || typeof b !== 'object') return res.status(400).json({ error: 'bad_request' });
  if (b.website) return res.status(200).json({ ok: true }); // خانة مخفية: اللي بيملاها بوت
  const kind = Object.hasOwn(KINDS, b.kind) ? b.kind : 'contact';
  const text = clean(b.text, 600), item = clean(b.item, 140), slug = clean(b.slug, 120).replace(/[^\w-]/g, ''), reply = clean(b.reply, 80);
  if (text.length < 2) return res.status(400).json({ error: 'empty' });

  const token = process.env.TG_BOT_TOKEN, chat = process.env.TG_CHAT_ID;
  if (!token || !chat) return res.status(500).json({ error: 'not_configured' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim(), now = Date.now();
  hits = hits.filter((h) => now - h.t < WINDOW);
  if (hits.length >= ALL || hits.filter((h) => h.ip === ip).length >= PER_IP) return res.status(429).json({ error: 'too_many' });
  hits.push({ ip, t: now });

  const msg = `💊 <b>Medawix — ${KINDS[kind]}</b>\n━━━━━━━━━━━━━━\n` + (item ? `<b>الصنف:</b> ${esc(item)}\n` : '') + `<b>الكلام:</b> ${esc(text)}\n` +
    (reply ? `<b>للرد:</b> ${esc(reply)}\n` : '') + (slug ? `https://medawix.com/#${slug}\n` : '') + '\nمن زائر، راجعها قبل أي تعديل.';
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(8000),
      body: JSON.stringify({ chat_id: chat, text: msg, parse_mode: 'HTML', disable_web_page_preview: true }) });
    if (!(await r.json()).ok) throw new Error('telegram_' + r.status);
  } catch (e) { console.error('medawix_report_failed', e && e.name); return res.status(502).json({ error: 'notify_failed' }); }
  return res.status(200).json({ ok: true });
}
