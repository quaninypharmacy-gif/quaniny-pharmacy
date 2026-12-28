// 28/12/2026 «Medawix من غير نت» (طلب الصيدلي). بصمة واحدة لكل نشرة: الصفحات + ملفات الواجهة + ملفات الأسعار.
// ملفات الأسعار مربوطة ببعض برقم الصف، فالمتصفح (public/medawix-sw.js) لازم ياخدها كلها من نفس النشرة أو مايبدّلش حاجة.
import { createHash } from 'node:crypto';
export const OFFLINE = process.env.QUANINY_OFFLINE !== '0'; // 0 = إيقاف، والأجهزة اللي عندها نسخة بتمسحها لوحدها
const sha = (x) => createHash('sha256').update(x).digest('hex');
// pages: {path: html} · data: {path: نص} · read(path) = محتوى ملف من public
export function versionOf({ pages, data, read, date }) {
  const files = {}, bodies = Object.values(pages).join('\n');
  const add = (path) => {
    if (files[path]) return;
    const body = read(path); files[path] = sha(body);
    if (/\.(js|css)$/.test(path)) for (const m of String(body).matchAll(/["'(](\/assets\/medawix\/[\w.-]+\.(?:png|svg|webp))/g)) add(m[1]);
  };
  for (const m of bodies.matchAll(/(?:src|href)="(\/[\w./-]+\.(?:js|css|svg|png|webp))"/g)) add(m[1]);
  const prices = {};
  for (const [path, body] of Object.entries(data)) prices[path] = sha(body);
  const dataId = sha(JSON.stringify(prices)).slice(0, 16);
  return { v: sha(bodies + JSON.stringify(files) + dataId).slice(0, 16), data: dataId, date, pages: Object.keys(pages), files: { ...files, ...prices } };
}
