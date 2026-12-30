// 30/12/2026 — delayed leaflet responses must belong to the current selection.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../public/medawix-interactions.js', import.meta.url), 'utf8');
function setup() {
  function element() {
    return {
      children: [],
      addEventListener(name, fn) { this[name] = fn; },
      setAttribute(name, value) { this[name] = value; },
      getAttribute(name) { return this[name]; },
      append(...nodes) { this.children.push(...nodes); },
      replaceChildren(...nodes) { this.children = nodes; },
      text() { return (this.textContent || '') + this.children.map(n => typeof n === 'string' ? n : n.text()).join(''); }
    };
  }
  const buttons = ['p','l'].map(w => ({ ...element(), 'data-who': w }));
  const out = element(), pending = [];
  const nodes = { 'mw-ddi': { querySelectorAll: () => buttons }, 'mw-ddi-go': element(),
    'mw-ddi-out': element(), 'mw-who-out': out };
  const document = { ...element(), getElementById: id => nodes[id], createElement: element };
  let ing = 'alpha';
  const keys = ['alpha', 'beta'];
  const data = { keys, names: {}, items: Object.fromEntries(keys.map(k =>
    [k, { d: '20261201', id: k, p: { q: k + '-p' }, l: { q: k + '-l' } }])) };
  runInNewContext(source, { document, mwRxItems: () => [{name: ing, ing, ready: true}],
    fetch: url => new Promise(resolve => {
      assert.equal(url, '/medawix/pregnancy.json');
      pending.push(ok => resolve({ok, json: () => data}));
    }) });
  return { buttons, out, change() { ing = 'beta'; document['mw-rx'](); },
    async finish(index, ok = true) { pending[index](ok); await new Promise(resolve => setImmediate(resolve)); } };
}
for (const [i, mode] of ['p','l'].entries()) {
  for (const ok of [true, false]) test(mode + ': ignore stale ' + (ok ? 'success' : 'failure') + ' after replacing prescription', async () => {
    const { buttons, out, change, finish } = setup();
    buttons[i].click(); change(); buttons[i].click();
    await finish(1);
    assert.ok(out.text().includes('beta-' + mode));
    const latest = out.text();
    await finish(0, ok);
    assert.equal(out.text(), latest);
  });
  test(mode + ': old response cannot replace loading state after deselect and reselect', async () => {
    const { buttons, out, finish } = setup();
    buttons[i].click(); buttons[i].click(); assert.equal(out.text(), '');
    buttons[i].click(); const loading = out.text();
    await finish(0);
    assert.equal(out.text(), loading);
    await finish(1);
    assert.ok(out.text().includes('alpha-' + mode));
  });
  test(mode + ': switching mode then clearing selection cancels both results', async () => {
    const { buttons, out, finish } = setup();
    buttons[i].click(); buttons[1-i].click(); buttons[1-i].click();
    await finish(1); await finish(0);
    assert.equal(out.text(), '');
  });
}
