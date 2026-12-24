import { world, system, EquipmentSlot, GameMode, EntityDamageCause } from '@minecraft/server';
import { realm, hand, useOne, block, guarded } from './common.js';
import { activate, closeGate } from './realm.js';
import { compass, throwEye } from './navigation.js';
import { interact } from './lead.js';
import { progress, unlock } from './achievements.js';
import './crystals.js';

system.beforeEvents.startup.subscribe(({dimensionRegistry,itemComponentRegistry})=>{
    dimensionRegistry.registerCustomDimension(realm);
    itemComponentRegistry.registerCustomComponent('fignya:action',{onUse:guarded(action)});
});
const lock=new Map();
world.afterEvents.playerLeave.subscribe(e=>lock.delete(e.playerId));
export function strike(p,target,id){
    const damage=id==='fignya:sas_spear'?40:id==='fignya:fig_spear'?9:4;
    return target.applyDamage(damage,{cause:EntityDamageCause.entityAttack,damagingEntity:p});
}
export function action({source:p,itemStack}){
    if(!itemStack||hand(p)?.typeId!==itemStack.typeId||(lock.get(p.id)??0)>system.currentTick)return;
    const id=itemStack.typeId;
    lock.set(p.id,system.currentTick+5);
    if(id.endsWith('_compass')){
        if(p.isSneaking)progress(p);
        else compass(p,id==='fignya:sas_compass');
    }else if(id==='fignya:sas_eye'){
        const target=p.getBlockFromViewDirection({maxDistance:6})?.block;
        if(!target?.typeId.startsWith('fignya:fig_frame'))throwEye(p);
    }else{
        const hit=p.getEntitiesFromViewDirection({maxDistance:5.5}).find(h=>h.entity.hasComponent('minecraft:health')&&h.entity.typeId!=='minecraft:player');
        if(!hit)return;
        if(id==='fignya:sas_lead')interact(p,hit.entity);
        else if(id.endsWith('_spear')){
            lock.set(p.id,system.currentTick+18);
            if(strike(p,hit.entity,id))wear(p);
        }
    }
}
export function insert(p,b){
    if(!b||b.typeId!=='fignya:fig_frame'||!useOne(p,'fignya:sas_eye'))return;
    b.setType('fignya:fig_frame_eye');
}
export function till(p,b){
    if(!b||!['minecraft:dirt','minecraft:grass_block','minecraft:grass','minecraft:grass_path','minecraft:dirt_path'].includes(b.typeId))return;
    if(!hand(p)?.typeId?.endsWith('_hoe')||!b.above()?.isAir)return;
    b.setType('minecraft:farmland');
    wear(p);
}
world.beforeEvents.playerInteractWithBlock.subscribe(e=>{
    const {block:b,itemStack,player:p}=e;
    const id=itemStack?.typeId;
    if(!id)return;
    const frame=id==='fignya:sas_eye'&&b.typeId.startsWith('fignya:fig_frame');
    const hoe=id.startsWith('fignya:')&&id.endsWith('_hoe')&&e.blockFace!=='Down';
    if(!frame&&!hoe)return;
    if(hoe&&!['minecraft:dirt','minecraft:grass_block','minecraft:grass','minecraft:grass_path','minecraft:dirt_path'].includes(b.typeId))return;
    e.cancel=true;
    const pos=b.location,d=b.dimension;
    if(e.isFirstEvent)system.run(()=>{
        if(!p.isValid||p.dimension.id!==d.id||hand(p)?.typeId!==id)return;
        lock.set(p.id,system.currentTick+6);
        if(frame)insert(p,block(d,pos));else till(p,block(d,pos));
    });
});
world.beforeEvents.playerBreakBlock.subscribe(e=>{
    const b=e.block;
    if(b.dimension.id!==realm)return;
    const {x,y,z}=b.location;
    if((y===81&&x>=5&&x<=10&&z>=5&&z<=10)||(y===80&&x===12&&z===8))e.cancel=true;
});
world.afterEvents.playerBreakBlock.subscribe(e=>{
    if(e.brokenBlockPermutation.type.id==='fignya:fig_frame_eye')closeGate(e.dimension,e.block.location);
});
world.afterEvents.entityDie.subscribe(({deadEntity:e,damageSource})=>{
    if(!/^fignya:sasik(_[234])?$/.test(e.typeId))return;
    const killer=damageSource.damagingEntity;
    if(killer?.typeId!=='minecraft:player')return;
    unlock(killer,3);
    activate(e.dimension,e.location);
});

const stages = ["fignya:sasik", "fignya:sasik_2", "fignya:sasik_3", "fignya:sasik_4"];
world.afterEvents.entityDie.subscribe(({ deadEntity }) => {
    const stage = stages.indexOf(deadEntity.typeId);
    if (stage < 1) return;
    const dimension = deadEntity.dimension;
    const {x,y,z} = deadEntity.location;
    for (const sign of [-1,1]) {
        const child = dimension.spawnEntity(stages[stage-1], {x:x+sign*0.18*2**(stage-1),y,z});
        child.applyImpulse({x:sign*0.15,y:0.22,z:0});
    }
});
world.afterEvents.itemCompleteUse.subscribe(({source, itemStack}) => {
    if (itemStack?.typeId !== "fignya:sas") return;
    source.addEffect("speed",300,{amplifier:1});
    source.addEffect("regeneration",100,{amplifier:2});
});
function wear(player) {
    if (player.typeId !== 'minecraft:player' || player.getGameMode() === GameMode.Creative) return;
    const slot = player.getComponent('minecraft:equippable')?.getEquipmentSlot(EquipmentSlot.Mainhand);
    const item = slot?.getItem();
    if (!item || !/^fignya:(fig|sas|raw_sas)_(pickaxe|sword|axe|shovel|hoe|spear)$/.test(item.typeId)) return;
    const durability = item.getComponent("minecraft:durability");
    if (!durability) return;
    const level = item.getComponent("minecraft:enchantable")?.getEnchantment("unbreaking")?.level ?? 0;
    if (Math.random() > 1/(level+1)) return;
    if (durability.damage+1 >= durability.maxDurability) {
        slot.setItem(undefined);
        player.playSound("random.break");
    } else {
        durability.damage++;
        slot.setItem(item);
    }
}
world.afterEvents.playerBreakBlock.subscribe(({player})=>wear(player));
world.afterEvents.entityHitEntity.subscribe(({damagingEntity})=>wear(damagingEntity));
