const list=document.querySelector('#list'), query=document.querySelector('#query'), more=document.querySelector('#more');
const size=v=>Math.round(v.size/1024)+' КБ';
const file=v=>'downloads/fignya-'+v.v+'.jar';
const latest=document.querySelector('#latest');
latest.href=file(versions[0]);
latest.querySelector('span').textContent=versions[0].v;
document.querySelector('#meta').textContent='JAR · '+size(versions[0])+'   /   Minecraft — официальный сайт';
let expanded=false;
function render(){
 const term=query.value.trim().toLowerCase().replace(/ё/g,'е');
 const matches=versions.filter(v=>[v.v,v.title,v.note].join(' ').toLowerCase().replace(/ё/g,'е').includes(term));
 document.querySelector('#amount').textContent=matches.length;
 list.replaceChildren();
 for(const v of matches.slice(0,expanded||term?undefined:6)){
  const row=document.createElement('article');
  row.innerHTML='<img width="42" height="42" alt=""><div class="name"><strong></strong><span>Новая</span></div><div class="info"><h3></h3><p></p></div><small></small><a class="save" download><svg><use href="#down"/></svg> Скачать</a>';
  row.querySelector('img').src='assets/'+v.icon+'.png';
  row.querySelector('strong').textContent=v.v;
  if(v!==versions[0])row.querySelector('span').remove();
  row.querySelector('h3').textContent=v.title;
  row.querySelector('p').textContent=v.note;
  row.querySelector('small').textContent=size(v);
  const a=row.querySelector('a');
  a.href=file(v);
  a.setAttribute('aria-label','Скачать FignyaMod '+v.v);
  list.append(row);
 }
 if(!matches.length) list.innerHTML='<p class="empty">Ничего не найдено. Попробуй номер версии или название предмета.</p>';
 more.hidden=!!term||matches.length<=6;
 more.textContent=expanded?'Свернуть список':'Показать все версии ('+versions.length+')';
}
more.onclick=()=>{expanded=!expanded;render();if(!expanded)document.querySelector('#archive').scrollIntoView()};
query.oninput=render;render();
