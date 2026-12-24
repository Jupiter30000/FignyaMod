import {world, system, ItemStack} from '@minecraft/server';
import {block, point, plus, dist, useOne, creative, realm} from './common.js';
const lead='fignya:sas_lead',tag='fignya_attached',prop='fig:rope';
const fence=b=>b?.typeId.endsWith('_fence')||b?.typeId==='minecraft:fence';
const icon='fignya:thread';
function state(e){
    const value=e.getDynamicProperty(prop);
    return value?JSON.parse(value):undefined;
}
function save(e,s){
    e.setDynamicProperty(prop,JSON.stringify(s));
    e.addTag(tag);
}
function release(e,s){
    e.removeTag(tag);
    e.setDynamicProperty(prop,undefined);
    if(s.paid)e.dimension.spawnItem(new ItemStack(lead),e.location);
}
export function attach(p,e){
    if(!e?.isValid||!p.isValid||e.typeId==='minecraft:player'||!e.hasComponent('minecraft:health')||e.typeId==='minecraft:armor_stand')return;
    if(e.dimension.id!==p.dimension.id||dist(e.location,p.location)>12)return;
    const s=state(e);
    if(s){
        if(s.player===p.id||s.knot)release(e,s);
    }else if(!e.getComponent('minecraft:leashable')?.isLeashed&&useOne(p,lead)){
        save(e,{player:p.id,paid:!creative(p)});
    }
}
export function tie(p,b){
    if(!b||!fence(b))return false;
    const loc=plus(b.location,.5,.75,.5);
    const ropes=b.dimension.getEntities({location:loc,maxDistance:12,tags:[tag]}).map(m=>[m,state(m)]);
    const held=ropes.filter(([,s])=>s?.player===p.id);
    const targets=held.length?held:ropes.filter(([,s])=>s?.knot&&dist(s.knot,loc)<.1);
    for(const [m,s] of targets)save(m,held.length?{knot:loc,paid:s.paid}:{player:p.id,paid:s.paid});
    return targets.length>0;
}
const recent=new Map();
world.afterEvents.playerLeave.subscribe(e=>recent.delete(e.playerId));
export function interact(p,e){
    if((recent.get(p.id)??-1)+3>=system.currentTick)return;
    recent.set(p.id,system.currentTick);
    attach(p,e);
}
world.beforeEvents.playerInteractWithEntity.subscribe(e=>{
    const {player,target,itemStack}=e;
    if(itemStack?.typeId!==lead&&(!target.hasTag(tag)||itemStack))return;
    e.cancel=true;
    system.run(()=>interact(player,target));
});
world.beforeEvents.playerInteractWithBlock.subscribe(e=>{
    const {player,block:b}=e;
    if(!fence(b))return;
    const loc=b.location,d=b.dimension;
    const linked=d.getEntities({tags:[tag],location:loc,maxDistance:13}).some(m=>{
        const s=state(m);
        return s?.player===player.id||(s?.knot&&dist(s.knot,plus(loc,.5,.75,.5))<.1);
    });
    if(!linked)return;
    e.cancel=true;
    if(e.isFirstEvent)system.run(()=>{if(player.isValid)tie(player,block(d,loc));});
});
world.afterEvents.entityDie.subscribe(({deadEntity:e})=>{
    if(e.hasTag(tag)){
        const s=state(e);
        if(s?.paid)e.dimension.spawnItem(new ItemStack(lead),e.location);
    }
});
export function pull(m,players,draw){
    const d=m.dimension,s=state(m);
    if(!s){m.removeTag(tag);return;}
    const holder=s.player?players.get(s.player):undefined;
    if(s.player&&!holder&&world.getAllPlayers().length===0)return;
    const end=s.knot??(holder&&plus(holder.location,0,1.05));
    if(s.knot&&!d.isChunkLoaded(s.knot))return;
    const a=plus(m.location,0,Math.min(1.7,(m.getHeadLocation().y-m.location.y)*.8));
    if(!end||holder&&holder.dimension.id!==d.id||s.knot&&!fence(block(d,s.knot))||dist(m.location,end)>12){
        release(m,s);return;
    }
    const length=dist(a,end);
    if(length>5){
        const scale=Math.min(.65,(length-5)*.11)/length;
        m.applyImpulse(point((end.x-a.x)*scale,Math.max(-.25,Math.min(.4,(end.y-a.y)*scale))+(m.isOnGround ? .12 : 0),(end.z-a.z)*scale));
    }
    if(!draw)return;
    const steps=Math.min(32,Math.ceil(length*5));
    for(let i=0;i<steps;i++){
        const f=i/steps;
        d.spawnParticle(icon,plus(a,(end.x-a.x)*f,(end.y-a.y)*f-.25*Math.sin(f*Math.PI),(end.z-a.z)*f));
    }
}
system.runInterval(()=>{
    const players=new Map(world.getAllPlayers().map(p=>[p.id,p]));
    if(!players.size)return;
    for(const id of ['overworld','nether','the_end',realm]){
        for(const m of world.getDimension(id).getEntities({tags:[tag]})){
            try{pull(m,players,system.currentTick%4===0);}
            catch(e){if(m.isValid)console.warn('Sas lead '+e);}
        }
    }
},2);
