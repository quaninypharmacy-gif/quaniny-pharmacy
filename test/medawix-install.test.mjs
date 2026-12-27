import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const code = fs.readFileSync(new URL('../public/medawix-install.js', import.meta.url), 'utf8');
const ANDROID = 'Mozilla/5.0 (Linux; Android 14) Chrome/140.0 Mobile Safari/537.36', IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Version/18.0 Mobile Safari/604.1';
// DOM صغير يكفي الملف ده بس
function page({ ua = ANDROID, saved = {}, standalone = false } = {}) {
  const on = {}, store = { ...saved }, timers = [];
  const el = () => ({ kids: [], ev: {}, offsetHeight: 70, set innerHTML(h) { this.html = h; }, setAttribute() {}, addEventListener(k, f) { this.ev[k] = f; },
    appendChild(c) { c.parent = this; this.kids.push(c); }, remove() { this.parent.kids = this.parent.kids.filter(x => x !== this); },
    querySelector(s) { return this.html.includes(s.slice(1)) ? (this.q ??= {})[s] ??= el() : null; } });
  const body = el(), nav = el(), add = (k, f) => (on[k] ??= []).push(f);
  const document = { body, activeElement: null, documentElement: { style: { setProperty() {} } }, createElement: el, addEventListener: add,
    getElementById: id => nav.kids.find(x => x.id === id) || null, querySelector: () => nav };
  const window = { addEventListener: add, matchMedia: () => ({ matches: standalone }) };
  vm.runInNewContext(code, { window, document, matchMedia: window.matchMedia, navigator: { userAgent: ua, platform: '', maxTouchPoints: 5 }, setTimeout: f => timers.push(f), Date,
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } } });
  const fire = (k, e = {}) => (on[k] || []).forEach(f => f(e));
  const offer = outcome => { const e = { prevented: 0, prompted: 0, preventDefault() { this.prevented++; }, prompt() { this.prompted++; }, userChoice: Promise.resolve({ outcome }) }; fire('beforeinstallprompt', e); return e; };
  return { body, nav, store, timers, fire, offer, document };
}
test('Android: bar appears without the menu and one press opens the native prompt once', async () => {
  const p = page(); assert.equal(p.body.kids.length, 0);
  const e = p.offer('accepted'); assert.equal(e.prevented, 1); assert.equal(p.body.kids.length, 1); assert.equal(p.nav.kids.length, 1); assert.equal(e.prompted, 0);
  p.body.kids[0].q['.mw-install-go'].ev.click(); assert.equal(e.prompted, 1); assert.equal(p.body.kids.length, 0);
  await e.userChoice; assert.equal(p.store.mwInstall1, undefined);
});
test('Close or cancel hides the bar for a week, the footer button stays', async () => {
  const p = page(); p.offer(); p.body.kids[0].q['.mw-install-x'].ev.click();
  assert.equal(p.body.kids.length, 0); assert.ok(+p.store.mwInstall1 > 0);
  const e = p.offer('dismissed'); assert.equal(p.body.kids.length, 0); assert.equal(p.nav.kids.length, 1);
  p.nav.kids[0].ev.click(); assert.equal(e.prompted, 1);
  const old = page({ saved: { mwInstall1: String(Date.now() - 8 * 86400000) } }); old.offer(); assert.equal(old.body.kids.length, 1);
  const c = page(), d = c.offer('dismissed'); c.body.kids[0].q['.mw-install-go'].ev.click(); await d.userChoice; assert.ok(+c.store.mwInstall1 > 0);
});
test('iPhone gets steps, never a dead button; installed and in-app browsers get nothing', () => {
  const p = page({ ua: IPHONE }); p.timers.forEach(f => f()); assert.match(p.body.kids[0].html, /إضافة إلى الشاشة الرئيسية/); assert.doesNotMatch(p.body.kids[0].html, /mw-install-go/);
  for (const o of [{ ua: IPHONE, standalone: true }, { ua: IPHONE + ' [FBAN/FBIOS]' }]) { const q = page(o); q.timers.forEach(f => f()); assert.equal(q.body.kids.length, 0); assert.equal(q.nav.kids.length, 0); }
});
test('Typing hides the bar and installing removes everything', () => {
  const p = page(); p.offer(); p.document.activeElement = { matches: () => true }; p.fire('focusin'); assert.equal(p.body.kids[0].hidden, true);
  p.fire('appinstalled'); assert.equal(p.body.kids.length, 0); assert.equal(p.nav.kids.length, 0);
});
test('Every Medawix page loads the install script once', async () => {
  for (const r of ['', '/calculator', '/favorites', '/privacy']) assert.equal((await (await import('../app/medawix' + r + '/route.js')).GET().text()).split('/medawix-install.js').length, 2);
});
