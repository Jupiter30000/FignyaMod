import { world, system, BlockVolume } from '@minecraft/server';
import { realm, overworld, point, plus, floor, block, every, give, tell } from './common.js';

const frame='fignya:fig_frame_eye', field='fignya:fig_portal';
const sides=[], inside=[];
for(let i=0;i<4;i++){
    for(const j of [-1,4])sides.push([i,j],[j,i]);
    for(let j=0;j<4;j++)inside.push([i,j]);
}
function ring(d,o){
    return sides.every(([x,z])=>block(d,plus(o,x,0,z))?.typeId===frame);
}
export function activate(d,death){
    if(d.id!==overworld)return false;
    const pos=floor(death);
    for(const dy of [0,-1])for(const [a,b] of inside){
        const o=plus(pos,-a,dy,-b);
        if(!ring(d,o)||!inside.every(([x,z])=>block(d,plus(o,x,0,z))?.isAir))continue;
        for(const [x,z] of inside)d.setBlockType(plus(o,x,0,z),field);
        return true;
    }
    return false;
}
export function closeGate(d,pos){
    if(d.id!==overworld)return;
    for(const [i,j] of sides){
        const o=plus(pos,-i,0,-j);
        if(!inside.every(([x,z])=>block(d,plus(o,x,0,z))?.typeId===field))continue;
        for(const [x,z] of inside)d.setBlockType(plus(o,x,0,z),'minecraft:air');
        break;
    }
}
const pillarCenters=Array.from({length:10},(_,i)=>[8+Math.round(80*Math.cos(i*Math.PI/5)),8+Math.round(80*Math.sin(i*Math.PI/5)),4+i%4,119+4*(i*7%10)]);
function fill(d,a,b,id){
    d.fillBlocks(new BlockVolume(a,b),'fignya:'+id);
}
// Mark each completed chunk in the world so mining and player buildings survive revisits.
export function generate(d,cx,cz){
    if(d.id!==realm||Math.hypot(cx,cz)>14)return;
    const tag='fig:island_'+cx+'_'+cz;
    if(world.getDynamicProperty(tag))return;
    const x0=cx*16,z0=cz*16;
    if(!d.isChunkLoaded(point(x0,80,z0)))return;
    const high=[];
    for(let x=x0;x<x0+16;x+=4)for(let z=z0;z<z0+16;z+=4){
        const r=Math.hypot(x-6,z-6);
        if(r>=196+8*Math.sin(x*.078)+5*Math.cos(z*.091))continue;
        const h=r<18?80:80+Math.round((Math.sin(x*.058)*4+Math.cos(z*.084)*3)*Math.min(1,(r-18)/30)-19*(r/196)**4);
        const bottom=h-2-Math.round(Math.max(0,1-(r/196)**2)*(51+5*Math.sin(x*.11+z*.09)));
        fill(d,point(x,bottom,z),point(x+3,h,z+3),'super_dense');
        high.push([x,z,h]);
    }
    for(const [px,pz,r,top] of pillarCenters){
        if(px+r<x0||px-r>=x0+16||pz+r<z0||pz-r>=z0+16)continue;
        for(const [x,z,h] of high)for(let a=x;a<x+4;a++)for(let b=z;b<z+4;b++)
            if((a-px)**2+(b-pz)**2<=r*r)fill(d,point(a,h+1,b),point(a,top,b),'perda');
    }
    if(cx===0&&cz===0){
        for(const [x,z] of sides)d.setBlockType(point(6+x,81,6+z),frame);
        for(const [x,z] of inside)d.setBlockType(point(6+x,81,6+z),field);
    }
    world.setDynamicProperty(tag,true);
}
const pending=new Set(),cooldown=new Map();
let number=0;
export async function loaded(d,pos,callback){
    const key='fig_temp_'+(++number);
    const add=!d.isChunkLoaded(pos);
    if(add)await world.tickingAreaManager.createTickingArea(key,{dimension:d,from:pos,to:pos});
    try{return callback();}finally{if(add)world.tickingAreaManager.removeTickingArea(key);}
}
function safe(d,pos){
    for(let y=0;y<8;y++)for(const r of [0,1,2,3,4])for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++){
        if(Math.max(Math.abs(x),Math.abs(z))!==r)continue;
        const b=plus(pos,x,y,z);
        const below=block(d,plus(b,0,-1));
        if(below&&!below.isAir&&!below.isLiquid&&!['fignya:fig_portal','minecraft:fire','minecraft:magma'].includes(below.typeId)&&block(d,b)?.isAir&&block(d,plus(b,0,1))?.isAir)return plus(b,.5,0,.5);
    }
}
export async function travel(p){
    const id=p.id,back=p.dimension.id===realm;
    if(pending.has(id)||(cooldown.get(id)??0)>system.currentTick)return;
    pending.add(id);
    const source=floor(p.location);
    try{
        const dest=world.getDimension(back?overworld:realm);
        const home=p.getDynamicProperty('fig:home');
        const target=back?(home??world.getDefaultSpawnLocation()):point(12,81,8);
        await loaded(dest,target,()=>{
            if(!p.isValid||p.dimension.id!==(back?realm:overworld))return;
            if(!back)generate(dest,0,0);
            let aim=safe(dest,target);
            if(!aim&&back){
                const top=dest.getTopmostBlock(target);
                if(top&&!top.isLiquid)aim=plus(top.location,.5,1,.5);
            }
            if(!aim){tell(p,'Освободи место возле выхода');return;}
            if(!back)p.setDynamicProperty('fig:home',plus(source,0,1,0));
            p.teleport(aim,{dimension:dest});
            cooldown.set(id,system.currentTick+60);
            give(p,'fignya:obsos');
            tell(p,back?'Возвращение • +1 Обсос':'§dФиговое измерение §f• +1 Обсос');
        });
    }catch(e){if(p.isValid)tell(p,'Переход не удался. Попробуй ещё раз.');console.warn('Portal '+e);}
    finally{pending.delete(id);}
}
world.afterEvents.playerLeave.subscribe(e=>cooldown.delete(e.playerId));
every(2,function portals(p){
    const d=p.dimension;
    if(d.id!==realm&&d.id!==overworld)return;
    const pos=floor(p.location);
    if(d.id===realm){
        if(pos.y<0&&pos.y>-50){p.addEffect('slow_falling',60,{showParticles:false});travel(p);return;}
        const x=Math.floor(pos.x/16),z=Math.floor(pos.z/16);
        let budget=2;
        for(let r=0;r<=4&&budget;r++)for(let a=-r;a<=r&&budget;a++)for(let b=-r;b<=r&&budget;b++){
            if(Math.max(Math.abs(a),Math.abs(b))!==r||Math.hypot(x+a,z+b)>14)continue;
            if(world.getDynamicProperty('fig:island_'+(x+a)+'_'+(z+b)))continue;
            if(!d.isChunkLoaded(point(16*(x+a),80,16*(z+b))))continue;
            generate(d,x+a,z+b);budget--;
        }
    }
    if(block(d,pos)?.typeId===field||block(d,plus(pos,0,1))?.typeId===field)travel(p);
});
