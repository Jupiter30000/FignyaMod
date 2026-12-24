import { world, system, BlockVolume, ItemStack } from '@minecraft/server';
import { biome, overworld, hand, useOne, creative, point, plus, floor, dist, block, every, tell } from './common.js';
const goal='fignya:sas_star_block';
const cached=new Map(), cooldown=new Map();
world.afterEvents.playerLeave.subscribe(({playerId})=>{cached.delete(playerId);cooldown.delete(playerId);});
export function findBiome(d,loc){
    const origin=floor(point(loc.x,70,loc.z));
    if(d.getBiome(origin).id===biome)return origin;
    return d.calculateClosestBiomeFromSeed(origin,biome,{boundingSize:point(4096,128,4096)});
}
export function findStar(d,loc){
    const {x,z}=floor(loc);
    let best,nearest=Infinity;
    // Search only loaded columns near the natural ore layer.
    for(let i=-64;i<64;i+=32)for(let j=-64;j<64;j+=32){
        const region=new BlockVolume(point(x+i,14,z+j),point(x+i+31,22,z+j+31));
        const hits=d.getBlocks(region,{includeTypes:[goal]},true);
        if(!hits.getCapacity())continue;
        for(const candidate of hits.getBlockLocationIterator()){
            const distance=dist(candidate,loc);
            if(distance<nearest){best=candidate;nearest=distance;}
        }
    }
    return best;
}
const arrows=['↑','↗','→','↘','↓','↙','←','↖'];
function arrow(p,q){
    const a=Math.atan2(p.location.x-q.x,q.z-p.location.z)*180/Math.PI-p.getRotation().y;
    return arrows[(Math.round(a/45)+16)%8];
}
export function compass(p,star){
    if(p.dimension.id!==overworld){tell(p,'Компас работает в Верхнем мире');return;}
    const pos=p.location,old=cached.get(p.id);
    let data=old;
    if(!star&&p.dimension.getBiome(pos).id===biome){tell(p,'§aФиговый биом');return;}
    if(!old||old.star!==star||system.currentTick>old.until||dist(old.loc,pos)>48||
       (old.exact&&p.dimension.isChunkLoaded(old.target)&&block(p.dimension,old.target)?.typeId!==goal)){
        const target=star?findStar(p.dimension,pos):undefined;
        const here=p.dimension.getBiome(pos).id===biome;
        data={loc:pos,star,exact:!!target,target:target??(here?undefined:findBiome(p.dimension,pos)),until:system.currentTick+(here?60:180)};
        cached.set(p.id,data);
    }
    const q=data.target;
    if(!q||(!data.exact&&dist(pos,q)<6)){
        tell(p,p.dimension.getBiome(pos).id===biome?(star?'Ищи дальше • рядом нет Блока Саса':'§aФиговый биом'):'Цель не найдена. Пройди дальше.');
        return;
    }
    const label=data.exact?'§dБлок Саса':star?'§bК Фиговому биому':'§aФиговый биом';
    tell(p,label+' §f'+arrow(p,q)+' '+Math.round(dist(pos,q))+' м   X '+q.x+'  '+(data.exact?'Y '+q.y+'  ':'')+'Z '+q.z);
}
every(10,function guide(p){
    const n=hand(p)?.typeId;
    if(n==='fignya:fig_compass'||n==='fignya:sas_compass')compass(p,n==='fignya:sas_compass');
});
export function throwEye(p){
    if(p.dimension.id!==overworld||(cooldown.get(p.id)??0)>system.currentTick)return;
    const d=p.dimension,q=findStar(d,p.location);
    if(!q){tell(p,'В радиусе поиска нет Блока Саса. Ищи в Фиговом биоме.');return;}
    const start=p.getHeadLocation(),dir=plus(q,.5,.5,.5),length=Math.max(.1,dist(start,dir));
    if(!useOne(p,'fignya:sas_eye'))return;
    cooldown.set(p.id,system.currentTick+34);
    const refund=!creative(p)&&Math.random()<.5;
    const dx=dir.x-start.x,dz=dir.z-start.z,scale=Math.min(1,10/Math.max(1,Math.hypot(dx,dz)));
    const end=plus(start,dx*scale,Math.max(-2,Math.min(3,(dir.y-start.y)*8/length)),dz*scale);
    tell(p,'§dБлок Саса §f'+arrow(p,q)+'  •  '+q.x+' '+q.y+' '+q.z);
    let last=start,t=0;
    const job=system.runInterval(()=>{
        const f=++t/30;
        const next=plus(start,(end.x-start.x)*f,(end.y-start.y)*f+Math.sin(f*Math.PI)*2.5,(end.z-start.z)*f);
        if(t>=30||!block(d,next)?.isAir){
            system.clearRun(job);
            if(refund&&d.isChunkLoaded(last))d.spawnItem(new ItemStack('fignya:sas_eye'),last);
            return;
        }
        last=next;
        d.spawnParticle('fignya:flying_eye',last);
    },1);
}
