(function(){
  var root=document.querySelector('.insights'), body=root.querySelector('tbody');
  if (!body) return;
  var input=root.querySelector('#mi-find'), kind=root.querySelector('#mi-filter'), order=root.querySelector('#mi-sort'), more=root.querySelector('#mi-more'), all=false, LIMIT=40;
  var direction=root.querySelector('#mi-direction');
  if(direction)direction.onchange=update;
  function norm(s){return s.toLowerCase().replace(/[إأآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[٠-٩۰-۹]/g,function(x){return x.charCodeAt(0)&15;}).replace(/[^\da-zء-ي]+/g,'');}
  var list=Array.from(body.rows).map(function(row,i){return {i:i,row:row,text:norm(row.cells[0].textContent),pct:+row.dataset.pct};});
  function update(){
    root.querySelector('#mi-heading').textContent=direction && direction.value==='down'?'سجل الانخفاضات':'الزيادات المرصودة';
    var q=norm(input.value), count=0;
    list.forEach(function(x){
      var hit=(!direction || !direction.value || direction.value===x.row.dataset.kind) && (!kind.value || kind.value===x.row.dataset.group) && x.text.indexOf(q)>=0;
      if(hit)count++;
      x.row.hidden=!hit || (!all && count>LIMIT);
    });
    body.parentNode.hidden=!count;
    more.hidden=all || count<=LIMIT;
    more.textContent='اعرض الـ '+count+' صنف';
    root.querySelector('#mi-status').textContent=!count?'مفيش نتائج مطابقة. جرّب اسم تاني أو غيّر النوع.':count===list.length?'':'عدد النتائج '+count;
  }
  order.onchange=function(){
    list.sort(function(a,b){return order.value==='pct'?Math.abs(b.pct)-Math.abs(a.pct)||a.i-b.i:order.value==='oldest'?a.row.dataset.date.localeCompare(b.row.dataset.date)||a.i-b.i:a.i-b.i;});
    list.forEach(function(x){body.appendChild(x.row);});
    update();
  };
  more.onclick=function(){
    var next=list.filter(function(x){return !x.row.hidden;}).length; all=true; update();
    var row=list.filter(function(x){return !x.row.hidden;})[next]; if(!row)return;
    var link=row.row.querySelector('a')||row.row.cells[0]; if(link.tagName!=='A')link.tabIndex=-1; link.focus();
  };
  input.oninput=kind.onchange=update;
  root.querySelector('.mi-tools').hidden=false;
  if(input.value||kind.value||order.value!=='date')order.onchange(); else update();
})();
