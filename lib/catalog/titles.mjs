// 31/12/2026 عنوان الصنف لجوجل (ملف السيو من الصيدلي 31/12): الاسم كامل، بعده السعر، وفى الآخر كوانيني. من غير «…» فى الآخر أبدًا.
// الاسم الإنجليزي المختصر بيتضاف لو فيه مكان. لو الاسم طويل: كوانيني هي اللي بتتشال، والاسم والتركيز مابيتقصوش (هوية الدوا).
import { price } from './html.mjs';

const MAX = 60, BRAND = ' | كوانيني';
const EN_FORMS = /^(tab|tabs|cap|caps|sachet|sachets|amp|amps|vial|vials|syrup|susp|cream|gel|ointment|drops|drop|spray|lotion|solution|emulgel|foam|powder|eye|ear|nasal)$/i;
export const shortEnName = (s) => { let t = String(s || '').trim().split(/\s+/);
  while (t.length > 1 && EN_FORMS.test(t[t.length - 1])) t.pop();
  while (t.length > 1 && /^\d+$/.test(t[t.length - 1])) t.pop();
  if (t.length > 2 && /^\d+ml$/i.test(t[t.length - 1]) && /\d\s*(mg|%|mcg|iu)/i.test(t.join(' '))) t.pop();
  return t.join(' '); };

export function priceTitle({ name, en = '', amount = 0, approx = false, rest = 'السعر' }) {
  const tail = ` — ${amount ? `${approx ? 'السعر حوالي' : 'السعر'} ${price(amount)}` : rest}`;
  const short = en && en !== name ? shortEnName(en) : '';
  return [short && `${name} (${short})${tail}${BRAND}`, `${name}${tail}${BRAND}`].find((t) => t && t.length <= MAX) || name + tail;
}
