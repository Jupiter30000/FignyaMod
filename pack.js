// Minecraft files are fetched directly by the visitor, never hosted on Pages.
const Pack = (() => {
  const game = '26.1.2', loader = '0.19.3', api = '0.155.5+26.1.2';
  const base = 'Minecraft-' + game + '-Fabric';
  const id = 'fabric-loader-' + loader + '-' + game;
  const encoder = new TextEncoder();
  const text = bytes => new TextDecoder().decode(bytes);
  const apiJar = 'fabric-api-' + api + '.jar';
  const maven = 'https://maven.fabricmc.net/';
  const info = 'Minecraft Java Edition ' + game + ' • FignyaMod ' + versions[0].v + `

Если ты уже вошёл в Minecraft Launcher и у тебя есть Fabric для Java 26.1.2
1. Распакуй ZIP. Открой привычный лаунчер и выбери Java Edition → Установки → Новая установка.
2. Выбери версию Fabric Loader 0.19.3 для 26.1.2. Укажи распакованную папку, где лежит mods.
3. Сохрани установку и нажми «Играть». Запускать Minecraft.exe из архива не нужно.

Windows — первый запуск
Распакуй весь архив и дважды нажми START.cmd. Он открывает Minecraft.exe в папке сборки.
Выбери FignyaMod и нажми «Играть». Если лаунчер запросит вход, используй аккаунт с доступом к Java Edition.
При первом запуске нужен интернет для загрузки Java и ресурсов.

Если профиль не появился или лаунчер не открылся, используй ручную настройку.
1. Если у тебя ещё нет Minecraft Launcher, запусти MinecraftInstaller.exe на Windows 10/11.
   На других системах скачай лаунчер с https://www.minecraft.net/ru-ru/download
2. Если потребуется, войди в аккаунт Microsoft с доступом к игре. Закрой лаунчер.
3. Скопируй папки versions и libraries из архива в каталог игры.
   В Windows нажми Win + R и введи %APPDATA%\\.minecraft
   При совпадении имён сохрани существующие файлы.
4. В лаунчере открой Java Edition → Установки → Новая установка.
   Выбери версию ` + id + ` и укажи в поле «Папка игры» распакованную папку ` + base + `.
   В ней уже находится папка mods с Fabric API и FignyaMod.
5. Нажми «Играть». Лаунчер загрузит Java, ресурсы и недостающие зависимости.
   Для первого запуска нужен интернет. Не запускай client JAR вручную.

Перед обновлением делай резервные копии миров.
Условия игры https://www.minecraft.net/ru-ru/eula
Сайт мода https://jupiter30000.github.io/FignyaMod/
`;
  function guide(os) {
    if(os==='windows')return info;
    const mac=os==='mac';
    const path=mac?'~/Library/Application Support/minecraft':'~/.minecraft';
    const docs='https://docs.fabricmc.net/players/installing-fabric/'+(mac?'macos':'linux');
    return [
      'Minecraft Java '+game+' • FignyaMod '+versions[0].v+' • '+(mac?'macOS':'Linux'),'',
      'Для игры нужен аккаунт с доступом к Java Edition. Перед обновлением сделай копию мира.',
      '1. Распакуй архив. Установи Minecraft Launcher с https://www.minecraft.net/ru-ru/download',
      '2. Запусти версию '+game+' один раз и закрой игру и лаунчер.',
      '3. Установи профиль '+id+' через Fabric Universal JAR. Инструкция '+docs,
      '4. В лаунчере выбери Java Edition → Установки → Новая установка и версию '+id+'.',
      '5. Укажи распакованную папку, содержащую mods, в поле «Папка игры». Нажми «Играть».',
      'Если у тебя уже есть профиль Fabric, можешь скопировать два JAR из mods в папку mods профиля.',
      'Обычный каталог игры — '+path+'. Не смешивай несколько версий одного мода.',
      'Файлы versions и libraries можно скопировать в каталог игры с сохранением существующих файлов.',
      'Условия игры https://www.minecraft.net/ru-ru/eula'
    ].join('\n');
  }
  // ZIP32, method 0. JARs already contain compressed data.
  const table = Uint32Array.from({length:256}, (_,i) => {
    for(let b=0;b<8;b++) i=(i&1)?(0xedb88320^(i>>>1)):(i>>>1);
    return i;
  });
  function crc(bytes) {
    let c=0xffffffff;
    for(let i=0;i<bytes.length;i++) c=table[(c^bytes[i])&255]^(c>>>8);
    return (c^0xffffffff)>>>0;
  }
  function zip(entries) {
    const body=[], directory=[], parts=[];
    let offset=0, size=0;
    const now=new Date(), time=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1);
    const date=((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();
    for(const [path,bytes] of entries) {
      const name=encoder.encode(base+'/'+path);
      const header=new DataView(new ArrayBuffer(30));
      header.setUint32(0,0x04034b50,true);
      header.setUint16(4,20,true); header.setUint16(6,0x800,true);
      header.setUint16(10,time,true); header.setUint16(12,date,true);
      header.setUint32(14,crc(bytes),true);
      header.setUint32(18,bytes.length,true); header.setUint32(22,bytes.length,true);
      header.setUint16(26,name.length,true);
      const central=new DataView(new ArrayBuffer(46));
      central.setUint32(0,0x02014b50,true); central.setUint16(4,20,true);
      new Uint8Array(central.buffer,6,26).set(new Uint8Array(header.buffer,4));
      central.setUint32(42,offset,true);
      directory.push(central,name); size+=46+name.length;
      body.push(header,name,bytes); offset+=30+name.length;
      parts.push({path,offset,length:bytes.length});
      offset+=bytes.length;
    }
    const footer=new DataView(new ArrayBuffer(22));
    footer.setUint32(0,0x06054b50,true);
    footer.setUint16(8,entries.length,true); footer.setUint16(10,entries.length,true);
    footer.setUint32(12,size,true); footer.setUint32(16,offset,true);
    return {blob:new Blob([...body,...directory,footer],{type:'application/zip'}),parts};
  }
  async function fetchFile(url,hash,signal) {
    const res=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!res.ok) throw Error('HTTP '+res.status);
    const bytes=new Uint8Array(await res.arrayBuffer());
    if(hash){
      const buf=await crypto.subtle.digest(hash.length===40?'SHA-1':'SHA-256',bytes);
      const actual=Array.from(new Uint8Array(buf),n=>n.toString(16).padStart(2,'0')).join('');
      if(actual!==hash)throw Error('Файл не прошёл проверку целостности');
    }
    return bytes;
  }
  async function make(status,signal,os='windows') {
    if(!['windows','mac','linux'].includes(os))throw Error('Выбери систему для Java');
    const entries=[['START.txt',encoder.encode('\ufeff'+guide(os))]];
    let step='';
    async function add(path,url,hash,label) {
      step=label;
      status(label);
      const bytes=await fetchFile(url,hash,signal);
      entries.push([path,bytes]);
      return bytes;
    }
    try{
      const metaHash='b3013c0ca7ee49df3f76426290d178dab9bfd01e';
      const root='versions/'+game+'/'+game;
      const meta=await add(root+'.json','https://piston-meta.mojang.com/v1/packages/'+metaHash+'/'+game+'.json',metaHash,'Получаем описание версии от Mojang');
      const client=JSON.parse(text(meta)).downloads.client;
      if(new URL(client.url).origin!=='https://piston-data.mojang.com')throw Error('Неизвестный источник');
      await add(root+'.jar',client.url,client.sha1,'Скачиваем Minecraft Java '+game+' от Mojang');
      const profile=await add('versions/'+id+'/'+id+'.json','https://meta.fabricmc.net/v2/versions/loader/'+game+'/'+loader+'/profile/json',null,'Загружаем профиль Fabric');
      const data=JSON.parse(text(profile));
      if(data.id!==id||data.inheritsFrom!==game||data.libraries.length>32)throw Error('Неверный профиль');
      for(const lib of data.libraries){
        const [group,artifact,version]=lib.name.split(':');
        if(!/^[a-z0-9_]+(\.[a-z0-9_]+)*:[a-z0-9_-]+:[\w+.-]+$/i.test(lib.name)||version.includes('..')||version==='.')throw Error('Неизвестная библиотека');
        const rel=group.replaceAll('.','/')+'/'+artifact+'/'+version+'/'+artifact+'-'+version+'.jar';
        const hash=lib.name==='net.fabricmc:fabric-loader:'+loader?'73eed8c34bbad0320a2a3cba5346351e822f74f82b3f3c060574068474132958':lib.sha256;
        if(!hash)throw Error('Не указана контрольная сумма');
        await add('libraries/'+rel,maven+rel,hash,'Загружаем Fabric · '+artifact);
      }
      await add('mods/'+apiJar,maven+'net/fabricmc/fabric-api/fabric-api/'+api+'/'+apiJar,'3cc16f548efd65e5adfd3e842f46ae927ee87cd01e702fad890c3975209395bd','Скачиваем Fabric API');
      const mod='fignya-'+versions[0].v+'.jar';
      await add('mods/'+mod,'downloads/'+mod,versions[0].sha,'Проверяем FignyaMod');
      if(os==='windows'){
        await add('Minecraft.exe','https://launcher.mojang.com/download/Minecraft.exe','60c59edec70f5cd7d1cf880e7a1475de6f73932dc23ae913f9c7dfeaf52489e1','Проверяем лаунчер Mojang AB');
        await add('MinecraftInstaller.exe','https://launcher.mojang.com/download/MinecraftInstaller.exe','0fc1ded9a9459789b76104275682e603868181a0e1928ec0681810e7c8e2bf17','Проверяем установщик Microsoft');
        const now=new Date().toISOString();
        const installation={name:'FignyaMod',type:'custom',icon:'Grass',lastVersionId:id,created:now,lastUsed:now};
        const config={profiles:{fignyamod:installation},selectedProfile:'fignyamod',version:3};
        entries.push(['launcher_profiles.json',encoder.encode(JSON.stringify(config,null,2))]);
        const start=[
          '@echo off','setlocal DisableDelayedExpansion','pushd "%~dp0" || exit /b 1',
          'if not exist ".\\Minecraft.exe" goto incomplete',
          'if not exist ".\\versions\\'+id+'\\'+id+'.json" goto incomplete',
          'if not exist ".\\mods\\'+mod+'" goto incomplete',
          'start "" ".\\Minecraft.exe" --workDir "%CD%"',
          'if errorlevel 1 goto incomplete','popd','exit /b 0',
          ':incomplete','echo Cannot open Minecraft. Extract the full ZIP and see START.txt.',
          'pause','popd','exit /b 1',''
        ].join('\r\n');
        entries.push(['START.cmd',encoder.encode(start)]);
      }
      status('Собираем ZIP на этом устройстве');
      return zip(entries);
    }catch(error){
      if(signal.aborted)throw error;
      throw Error(step+'. '+error.message);
    }
  }
  async function write(dir,name,blob){
    const handle=await dir.getFileHandle(name,{create:true});
    const stream=await handle.createWritable();
    try{await stream.write(blob);await stream.close();}
    catch(error){await stream.abort().catch(()=>{});throw error;}
  }
  async function available(dir,name){
    try{await dir.getFileHandle(name);return false;}catch(e){if(e.name!=='NotFoundError')return false;}
    try{await dir.getDirectoryHandle(name);return false;}catch(e){return e.name==='NotFoundError';}
  }
  async function save(dir,pack,status){
    let name=base;
    for(let n=2;!(await available(dir,name))||!(await available(dir,name+'.zip'));n++){
      if(n>200)throw Error('Выбери другую папку');
      name=base+' ('+n+')';
    }
    status('Сохраняем '+name+'.zip');
    await write(dir,name+'.zip',pack.blob);
    pack.saved=name+'.zip';
    const target=await dir.getDirectoryHandle(name,{create:true});
    // Only read slices created by this page. Never extract an arbitrary ZIP.
    for(const [i,part] of pack.parts.entries()){
      status('Распаковываем '+(i+1)+' из '+pack.parts.length);
      const parts=part.path.split('/');
      const leaf=parts.pop();
      let folder=target;
      for(const sub of parts)folder=await folder.getDirectoryHandle(sub,{create:true});
      await write(folder,leaf,pack.blob.slice(part.offset,part.offset+part.length));
    }
    return name;
  }
  return {make,save,base};
})();
