(function(){
  var root=document.querySelector('.insights'), body=root.querySelector('tbody');
  if (!body) return;
  var input=root.querySelector('#mi-find'), kind=root.querySelector('#mi-filter'), order=root.querySelector('#mi-sort');
  function norm(s){return s.toLowerCase().replace(/[إأآ]/g,'ا').replace(/[٠-٩۰-۹]/g,function(x){return x.charCodeAt(0)&15;}).replace(/[^\da-zء-ي]+/g,'');}
  var list=Array.from(body.rows).map(function(row){return {row:row,text:norm(row.cells[0].textContent)};});
  function update(){
    var q=norm(input.value), count=0;
    list.forEach(function(x){
      x.row.hidden=!!((kind.value && kind.value!==x.row.dataset.kind)||x.text.indexOf(q)<0);
      if(!x.row.hidden)count++;
    });
    body.parentNode.hidden=!count;
    root.querySelector('#mi-status').textContent=!count?'مفيش نتائج مطابقة. جرّب اسم تاني أو غيّر الفلتر.':count===list.length?'':'عدد النتائج '+count;
  }
  order.onchange=function(){
    list.sort(function(a,b){return (order.value==='oldest'?1:-1)*a.row.dataset.date.localeCompare(b.row.dataset.date);});
    list.forEach(function(x){body.appendChild(x.row);});
  };
  input.oninput=kind.onchange=update;
  root.querySelector('.mi-tools').hidden=false;
  if(list[0].row.dataset.date===list[list.length-1].row.dataset.date)order.hidden=true;
  update();
})();
