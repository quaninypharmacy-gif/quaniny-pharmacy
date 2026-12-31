import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../public/cart.html', import.meta.url), 'utf8');
const code = html.slice(html.indexOf('function showErr(m)'), html.lastIndexOf('</script>'));
for (const [status, data] of [
  [202, {ok:false, manualReview:true, contactRequired:true}],
  [502, {error:'notify_failed'}],
  [503, {error:'check_order'}]
]) {
  test('checkout retains the attempt and shows contact details for ' + status, async () => {
    let submit, posts = 0;
    const events = [], removed = [];
    const nodes = { n:{value:'demo'}, t:{value:'01000000000'}, a:{value:'address'}, nt:{value:''},
      send:{addEventListener:(_,handler)=>{submit=handler;}}, ph:{style:{}}, err:{style:{}} };
    const children = {p:{}, '.no':{}, a:{}, '.receipt':{focus(){ this.focused = true; }}};
    const box = {querySelector:key=>children[key]};
    const reference = 'Q-123';
    vm.runInNewContext(code, {
      document:{getElementById:key=>nodes[key],querySelector:()=>box},
      localStorage:{getItem:()=>null,removeItem:key=>removed.push(key)},
      PHONE:'000', pendingAttempt:null, track:event=>events.push(event),
      cartOut:()=>[], getCart:()=>[{q:1,id:'m2'}], P:()=>({id:'m2',price:1,name:'x'}),
      orderAttempt:()=> 'synthetic',
      fetch:async()=>{posts++;return {ok:status===202,status,json:async()=>({...data,orderNo:reference})};}
    });
    await submit.call(nodes.send);
    assert.equal(posts,1);
    assert.deepEqual(removed,[]);
    assert.deepEqual(events,['begin_checkout']);
    assert.equal(children['.no'].textContent,reference);
    assert.equal(children.a.href,'tel:000');
    assert.equal(children['.receipt'].focused,true);
    assert.equal(nodes.send.disabled,true);
    assert.match(children.p.textContent,/قبل ما تعيد الطلب/);
  });
}
