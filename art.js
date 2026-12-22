// The wordmark and the island are drawn on a low-resolution pixel grid.
(()=>{
const title=document.getElementById('title'),t=title.getContext('2d');
const chars={
 F:['11111','10000','10000','11110','10000','10000','10000'],
 i:['1','0','1','1','1','1','1'],
 g:['00000','00000','01111','11001','10001','01111','00001','11110'],
 n:['00000','00000','11110','11001','10001','10001','10001'],
 y:['00000','00000','10001','10001','11001','01111','00001','11110'],
 a:['00000','00000','01110','00001','01111','10001','01111'],
 M:['1000001','1100011','1110111','1011101','1001001','1000001','1000001'],
 o:['00000','00000','01110','10001','10001','10001','01110'],
 d:['00001','00001','01111','10001','10001','10011','01111']};
const cells=[];let cursor=0;
[...'FignyaMod'].forEach((letter,i)=>{
 const lines=chars[letter];if(i===6)cursor+=.5;
 lines.forEach((line,y)=>[...line].forEach((pixel,x)=>{if(pixel==='1')cells.push([(cursor+x)*10+4,y*10+1,i<6])}));
 cursor+=lines[0].length+1;
});
title.width=cursor*10;
for(const shift of [9,6,0])for(const [x,y,white] of cells){
 t.fillStyle=shift===9?'#0c091f':shift?white?'#827ba8':'#6441a0':white?'#fffaff':'#c6a0ff';
 t.fillRect(x,y+shift,10,10);
}
const c=document.getElementById('land'),g=c.getContext('2d');
g.imageSmoothingEnabled=false;
let seed=202012;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
function poly(points,fill){g.fillStyle=fill;g.beginPath();for(const p of points)g.lineTo(...p);g.closePath();g.fill()}
function star(x,y,r,color){rect(x-r,y,r*2+1,1,color);rect(x,y-r,1,2*r+1,color)}
const sky=g.createLinearGradient(0,0,0,280);
['#171331','#332269','#804098','#e8879d','#613b83','#201632'].forEach((color,i)=>sky.addColorStop(i/5,color));
rect(0,0,720,280,sky);
for(let i=0;i<320;i++)rect(rand()*720,rand()*142,1,1,'rgba(250,237,255,'+rand()+')');
for(let i=0;i<19;i++)star(rand()*720,rand()*110,1+Math.floor(rand()*2),'#f8e9ff');
const glow=g.createRadialGradient(618,107,9,618,107,119);glow.addColorStop(0,'#ffb285bb');glow.addColorStop(1,'#ff998400');
rect(490,0,230,250,glow);
for(let j=-38;j<=38;j+=2){
 let half=2*Math.round(Math.sqrt(38*38-j*j)/2);
 if(j<12||j%6)rect(618-half,108+j,half*2,2,j<0?'#ffe9b6':'#ffce99');
}
for(let i=0;i<30;i++){
 const x=rand()*760-50,y=rand()*93+58,w=rand()*64+16;
 for(let j=0;j<4;j++)rect(x+j*5,y-j*3,w*rand()+8,3,j===0?'#ffc1b077':'#e897ce49');
}
for(let k=0;k<4;k++){
 let line=0;
 for(let x=0;x<720;x+=3){
  line=.89*line+rand()*9-4.5;
  let y=166+24*k+Math.sin(x/22+k*4)*12+Math.sin(x/58+k)*19+line;
  rect(x,y,3,200,['#85468e','#593679','#392354','#21183a'][k]);
 }
}
function cube(x,y,w,h,top,l,r){
 const v=w/2;
 poly([[x-w,y],[x,y+v],[x,y+v+h],[x-w,y+h]],l);
 poly([[x+w,y],[x,y+v],[x,y+v+h],[x+w,y+h]],r);
 poly([[x-w,y],[x,y-v],[x+w,y],[x,y+v]],top);
}
const ice=['#fff7ff','#cabff0','#908aca'];
const rock=['#9896c5','#6c629e','#3b3667'];
const leaves=['#fff8ff','#e1ccef','#a799db'];
function tree(x,y,s){
 cube(x,y-s*2.7,s*.36,s*2.7,'#ebd3cf','#87668c','#554679');
 for(let i=0;i<3;i++){
  const w=s*(1.9-i*.42), base=y-s*(2.5+i*.82);
  cube(x,base,w,s*.86,...leaves);
  for(let f of [-1,1])for(let q=0;q<s*1.6;q++){
   const off=rand()*(w-1);
   rect(x+f*off,base+(w-off)/2+rand()*s*.65,2,2,f<0?'#fff9ff85':'#e1d4ff70');
  }
 }
}
function satellite(x,y,s){
 cube(x,y,s,s*.8,...rock);cube(x,y-2,s,4,...ice);
 cube(x+2,y+s*1.1,s*.45,s*.33,...rock);
}
satellite(377,110,21);tree(379,109,5);
satellite(673,150,26);tree(670,148,6);
satellite(424,72,8);satellite(703,185,10);
const blocks=[];
for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
 const d=Math.hypot(i,j);if(d>5.6+rand()*.65)continue;
 const x=523+(i-j)*15,y=157+(i+j)*7.5;
 blocks.push({x,y,h:Math.max(1,Math.floor(6-d*.77+rand()*1.7)),d});
}
blocks.sort((a,b)=>a.y-b.y);
for(let k=7;k>=0;k--)for(const b of blocks){
 if(b.h<k)continue;
 const x=b.x,y=b.y+15*k;
 const col=k===0?ice:k===1?['#c5bade','#9e98c5','#716ca4']:k<4?rock:['#615887','#49417a','#2e2854'];
 cube(x,y,15.3,15.6,...col);
 if(k>0)for(let f of [-1,1])for(let z=0;z<7;z++){
   const dx=rand()*12;rect(x+dx*f-1,y+(15-dx)/2+rand()*11,2,2,rand()>.5?'#100c3d38':'#c5afff25');
 }
 if(k===0&&b.d>3&&rand()<.25)rect(x-2,y,4,1,'#dcd3fa');
}
tree(469,132,11);tree(583,132,12);tree(616,150,8);tree(430,157,8);
for(let i=0;i<10;i++){
 const x=455+rand()*131,y=151+rand()*39;
 cube(x,y,2,3,'#cef9fa','#aa85ef','#7652b8');
}
const tile=(x,y,w,color)=>poly([[x-w,y],[x,y-w/2],[x+w,y],[x,y+w/2]],color);
tile(523,162,63,'#302955');tile(523,162,54,'#965ff4');tile(523,162,48,'#493194');
for(let j=0;j<4;j++)for(let side of [-1,1])for(let kind of [0,1]){
 const u=side*28,v=(j-1.5)*11,x=523+(kind?u:v)-(kind?v:u),y=162+(u+v)/2;
 cube(x,y-4,10.6,5,'#938cc6','#4c4575','#2e2858');tile(x,y-4,8,'#393468');tile(x,y-4,4,'#e1c1ff');
}
for(let i=0;i<65;i++){const dx=rand()*80-40;rect(523+dx,161+(rand()-.5)*(44-Math.abs(dx)),2,1,'#d3a8ff')}
for(let i=0;i<25;i++)star(478+rand()*89,100+rand()*56,rand()*2,'#ead3ff');
const face=new Image();face.onload=()=>{
 function sas(x,y,w){
   const h=w*.92;
   poly([[x,y],[x+w,y+w*.16],[x+w,y+h+w*.16],[x,y+h]],'#272138');
   poly([[x+w,y+w*.16],[x+w*1.48,y-w*.12],[x+w*1.48,y+h-w*.12],[x+w,y+h+w*.16]],'#201936');
   poly([[x,y],[x+w*.48,y-w*.28],[x+w*1.48,y-w*.12],[x+w,y+w*.16]],'#211a37');
   poly([[x+2,y],[x+w*.48,y-w*.28+1],[x+w*1.48-2,y-w*.12],[x+w,y+w*.16-1]],'#fff9ff');
   poly([[x+w+1,y+w*.16+1],[x+w*1.48-1,y-w*.12+2],[x+w*1.48-1,y+h-w*.12-1],[x+w+1,y+h+w*.16-2]],'#c3b5f2');
   g.save();g.transform(1,.16,0,1,x,y);g.drawImage(face,0,0,w,h);g.restore();
 }
 sas(484,72,57);sas(573,158,19);sas(437,176,15);
};
face.src='assets/sasik3.png';
})();

