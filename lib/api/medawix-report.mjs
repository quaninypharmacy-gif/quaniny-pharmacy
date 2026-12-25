// 🆕 24/12/2026 بلاغات ورسايل medawix.com ← نفس بوت تليجرام بتاع السلة (قرار الصيدلي: «يوصلني على تليجرام زي السلة»، ومن غير رقم الصيدلية على الموقع).
// مابيتحفظش فى داتابيز. اسم الصنف نص من المتصفح ← بيتقص ويتنضف، ومفيش حاجة بتتعدل لوحدها.
import {createHash} from 'node:crypto';
// 26/12/2026 بلاغ خاص عن البيانات، من غير أي تعديل تلقائي. منع التكرار في نفس نسخة السيرفر.
const FIELDS = {name:'الاسم',image:'الصورة',price:'السعر',strength:'التركيز',form:'الشكل',pack:'حجم العبوة',ingredient:'المادة الفعالة',usage:'الاستخدام',other:'معلومة أخرى'};
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const esc = (s) => String(s).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
const clean = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b-\u001f\u200e\u200f\u202a-\u202e]/g, '').trim().slice(0, max);
const KINDS = { price: '💰 سعر غلط', info: 'ℹ️ معلومة غلط', missing: '➕ صنف ناقص', contact: '✉️ رسالة' };
const ORIGIN = /^https:\/\/(?:www\.)?medawix\.com$/;
const WINDOW = 10 * 60e3, PER_IP = 5, ALL = 40;
let hits = []; // لكل نسخة سيرفر، مش حماية كاملة: بتوقف الإزعاج العادي بس
export const resetLimits = () => { hits = []; };

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'method_not_allowed' }); }
  if (!ORIGIN.test(String(req.headers.origin || '')) && !(process.env.NODE_ENV !== 'production' && /^https?:\/\/medawix\.localhost(?::\d+)?$/.test(req.headers.origin))) return res.status(403).json({ error: 'bad_origin' });
  if (req.headers['content-type'] && !/^application\/json(?:;|$)/i.test(req.headers['content-type'])) return res.status(415).json({error:'json_only'});
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
  if (!b || typeof b !== 'object' || Array.isArray(b) || ['text','reply','slug','item','kind','category'].some(k=>b[k]!=null && typeof b[k]!=='string')) return res.status(400).json({ error: 'bad_request' });
  if (b.website) return res.status(200).json({ ok: true }); // خانة مخفية: اللي بيملاها بوت
  const kind = b.kind || 'contact';
  if (!Object.hasOwn(KINDS,kind) || (b.category && !Object.hasOwn(FIELDS,b.category)) ||
      (b.text||'').length>600 || (b.reply||'').length>80) return res.status(400).json({error:'invalid_report'});
  const field = b.category || (kind==='price'?'price':'other');
  const text = clean(b.text, 600), item = clean(b.item, 140), slug = clean(b.slug, 250), reply = clean(b.reply, 80);
  if ((kind==='price'||kind==='info') && (!item || !/^[a-z0-9][a-z0-9_-]{0,249}$/i.test(slug) || b.slug!==slug)) return res.status(400).json({error:'invalid_item'});
  if (slug && !/^[a-z0-9][a-z0-9_-]{0,249}$/i.test(slug)) return res.status(400).json({error:'invalid_item'});
  if (text.length < 2) return res.status(400).json({ error: 'empty' });

  const token = process.env.TG_BOT_TOKEN, chat = process.env.TG_CHAT_ID;
  if (!token || !chat) return res.status(500).json({ error: 'not_configured' });
  const ip = digest(String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim()), now = Date.now();
  const key = digest([ip,kind,field,slug,text.replace(/\s+/g,' '),reply]);
  hits = hits.filter((h) => now - h.t < WINDOW);
  const previous=hits.find(h=>h.key===key);
  if (previous) {
    const ok = await previous.result;
    return res.status(ok ? 200 : 502).json(ok ? {ok:true} : {error:'notify_failed'});
  }
  if (hits.length >= ALL || hits.filter((h) => h.ip === ip).length >= PER_IP) return res.status(429).json({ error: 'too_many' });
  let done;
  const entry = {ip,t:now,key,result:new Promise(resolve=>{done=resolve;})};
  hits.push(entry);

  const msg = `💊 <b>Medawix — ${KINDS[kind]}</b>\n━━━━━━━━━━━━━━\n` + (item ? `<b>الصنف:</b> ${esc(item)}\n` : '') + `<b>الكلام:</b> ${esc(text)}\n` +
    (reply ? `<b>للرد:</b> ${esc(reply)}\n` : '') + (slug ? `https://medawix.com/#${slug}\n` : '') + '\nمن زائر، راجعها قبل أي تعديل.';
  const context = 'المصدر Medawix · '+new Date(now).toISOString()+'\n' +
    (slug ? 'قسم البلاغ '+FIELDS[field]+' · راجع العبوة قبل اعتماد أي تصحيح.\n' : '');
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(8000),
      body: JSON.stringify({ chat_id: chat, text: context+msg, parse_mode: 'HTML', disable_web_page_preview: true }) });
    if (!(await r.json()).ok) throw new Error('telegram_' + r.status);
  } catch (e) { entry.key = null; done(false); console.error('medawix_report_failed', e && e.name); return res.status(502).json({ error: 'notify_failed' }); }
  done(true);
  return res.status(200).json({ ok: true });
}
