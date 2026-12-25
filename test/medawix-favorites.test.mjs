import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source = readFileSync('public/medawix.js','utf8');
const block = source.slice(source.indexOf('/* 25/12/2026 المفضلة'));
const start=(data,broken=false)=>{
  const msg={}, window={addEventListener(){}};
  const localStorage={
    getItem:k=>data[k],
    setItem(k,v){if(broken)throw Error('quota');data[k]=v;},
    removeItem(k){if(broken)throw Error('disabled');delete data[k];}
  };
  runInNewContext(block,{window,localStorage,document:{getElementById:k=>k==='mw-fav-note'?msg:null},setTimeout(){},clearTimeout(){}});
  return {fav:window.mwFav,msg};
};
test('المفضلة معرّفات فريدة من غير أسماء أو أسعار وتستمر بعد إعادة الفتح',()=>{
 const data={mwFav1:JSON.stringify(['s-1','s-1',null,{},'invalid entry','a-12'])};
 const {fav}=start(data);
 assert.deepEqual([...fav.list()],['s-1','a-12']);
 assert.equal(fav.toggle('s-1'),false);assert.equal(fav.toggle('s-2'),true);
 assert.deepEqual(JSON.parse(data.mwFav1),['s-2','a-12']);
 assert.deepEqual([...start(data).fav.list()],['s-2','a-12']);
 assert.deepEqual(Object.keys(data),['mwFav1']);fav.clear();assert.equal(fav.list().length,0);
});
test('حظر التخزين أو الوصول للحد مش نجاح وهمي ومايمسحش صنف قديم',()=>{
 const {fav,msg}=start({},true);assert.equal(fav.toggle('a'),false);assert.equal(msg.hidden,false);
 const full=start({mwFav1:JSON.stringify(Array.from({length:300},(_,i)=>'a'+i))});
 assert.equal(full.fav.toggle('b'),false);assert.equal(full.fav.has('a299'),true);
});
