const list=document.querySelector('#list'), query=document.querySelector('#query'), more=document.querySelector('#more');
const size=v=>Math.round(v.size/1024)+' КБ';
const file=v=>'downloads/fignya-'+v.v+'.jar';
const latest=document.querySelector('#latest');
latest.href=file(versions[0]);
latest.querySelector('span').textContent=versions[0].v;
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

const packButton=document.querySelector('#pack');
const zipOnly=document.querySelector('#zip-only');
const progressBox=document.querySelector('#progress');
const dismiss=document.querySelector('#closeJob');
const manual=document.querySelector('#manual');
const statusText=document.querySelector('#stage');
const details=document.querySelector('#details');
const meter=progressBox.querySelector('progress');
const canUnpack=typeof window.showDirectoryPicker==='function' && window.isSecureContext;
const status=message=>{statusText.textContent=message};
const selector=document.querySelector('.platforms');
const pitch=document.querySelector('#pitch'), desktopPitch=pitch.textContent;
const edition=document.querySelector('#edition'), desktopEdition=edition.textContent;
const ua=navigator.userAgent;
const isMobile=/iPhone|iPad|iPod|Android/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let platform;
function selectPlatform(os){
  platform=os;
  const mobile=os==='bedrock';
  for(const button of selector.querySelectorAll('button')){
    button.setAttribute('aria-pressed',String(button.dataset.os===os));
  }
  document.querySelector('#desktop').hidden=mobile;
  document.querySelector('#mobile').hidden=!mobile;
  edition.textContent=mobile?'MINECRAFT BEDROCK · БЕТА':desktopEdition;
  pitch.textContent=mobile?'Ищи белые рощи, сражайся с Сасиками и собирай сасовое снаряжение на телефоне или планшете.':desktopPitch;
  document.querySelector('#meta').textContent='Java 26.1.2 + Fabric + мод · '+({windows:'Windows',linux:'Linux',mac:'macOS'}[os]||'Java');
}
selector.hidden=false;
selector.querySelectorAll('button').forEach(button=>button.onclick=()=>selectPlatform(button.dataset.os));
selectPlatform(isMobile?'bedrock':/Mac/i.test(ua)?'mac':/Linux/i.test(ua)?'linux':'windows');
let running=false, controller=null, archive=null;
if(canUnpack){
  document.querySelector('#mode').textContent='Скачивание без входа. Для игры нужна лицензия.';
  zipOnly.hidden=false;
}
function downloadZip(){
  const url=URL.createObjectURL(archive.blob);
  const a=document.createElement('a');
  a.href=url;
  a.download=Pack.base+'.zip';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),120000);
}
async function startPack(unpack){
  if(running)return;
  running=true;
  let folder;
  if(unpack){
    try{
      folder=await window.showDirectoryPicker({mode:'readwrite',id:'fignyamod'});
    }catch(error){
      if(error.name==='AbortError'){running=false;return;}
      // Unsupported or blocked directory access still permits a normal download.
    }
  }
  controller=new AbortController();
  progressBox.showModal();
  meter.hidden=false;
  manual.hidden=true;
  dismiss.disabled=false;
  dismiss.textContent='Отмена';
  details.textContent='Логин и пароль для скачивания не нужны. Оставь вкладку открытой.';
  const task=controller;
  try{
    const windows=platform==='windows';
    const next=windows?'Уже вошёл в лаунчер? Смотри START.txt. Для первого запуска на Windows дважды нажми START.cmd.':'Открой START.txt для настройки профиля Fabric в своём лаунчере.';
    archive=await Pack.make(status,task.signal,platform);
    if(task.signal.aborted)return;
    controller=null;
    if(folder){
      dismiss.disabled=true;
      dismiss.textContent='Сохранение…';
      const name=await Pack.save(folder,archive,status);
      status('ZIP сохранён и распакован');
      details.textContent='В выбранной папке открой '+name+'. '+next;
    }else{
      status('Архив готов');
      details.textContent='Распакуй ZIP. '+next+' Если загрузка не началась автоматически, нажми «Сохранить ZIP».';
      manual.hidden=false;
      downloadZip();
    }
  }catch(error){
    if(task.signal.aborted){progressBox.close();return;}
    if(archive){
      status('Не удалось завершить распаковку');
      details.textContent=archive.saved?'Архив '+archive.saved+' уже в выбранной папке. Распакуй его вручную в новую папку и открой START.txt.':'Сохрани ZIP и распакуй его вручную в новую папку.';
      manual.hidden=!!archive.saved;
    }else{
      status('Не удалось собрать ZIP');
      details.textContent=error.message+'. Проверь соединение и попробуй снова.';
    }
  }finally{
    controller=null;
    running=false;
    dismiss.disabled=false;
    dismiss.textContent='Закрыть';
    meter.hidden=true;
    if(manual.hidden)archive=null;
  }
}
function stopJob(){
  if(controller)controller.abort();
  if(!running)progressBox.close();
}
progressBox.addEventListener('cancel',e=>{e.preventDefault();stopJob()});
progressBox.addEventListener('close',()=>{archive=null});
dismiss.onclick=stopJob;
manual.onclick=downloadZip;
packButton.onclick=()=>startPack(canUnpack);
zipOnly.onclick=()=>startPack(false);
