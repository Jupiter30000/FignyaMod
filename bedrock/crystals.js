import { world, system, EnchantmentTypes } from '@minecraft/server';
import { dist } from './common.js';
const crystal='fignya:fig_crystal';
const properties=[['bow','power'],['crossbow','quick_charge'],['trident','impaling'],['sword','sharpness'],['mace','density'],['pickaxe','efficiency'],['shovel','efficiency'],['axe','efficiency'],['hoe','efficiency'],['spear','sharpness']];
export function improve(item){
    const durability=item.getComponent('minecraft:durability');
    if(!durability)return false;
    const enchantable=item.getComponent('minecraft:enchantable');
    const preferred=properties.find(([suffix])=>item.typeId.split(':')[1].endsWith(suffix))?.[1];
    let improved=false;
    if(enchantable)for(const id of [preferred,'unbreaking','protection'].filter(Boolean)){
        const type=EnchantmentTypes.get(id);
        if(!type)continue;
        const level=(enchantable.getEnchantment(type)?.level??0)+1;
        if(level>type.maxLevel||!enchantable.canAddEnchantment({type,level}))continue;
        enchantable.addEnchantment({type,level});improved=true;break;
    }
    if(durability.damage>0){
        durability.damage=Math.max(0,durability.damage-100);
        improved=true;
    }
    return improved;
}
const processed=new Set();
export function fuse(gem,target){
    if(!target.isValid||!gem.isValid||dist(target.location,gem.location)>1.25)return;
    const gems=gem.getComponent('minecraft:item')?.itemStack;
    const stack=target.getComponent('minecraft:item')?.itemStack;
    if(!stack||!gems||gems.typeId!==crystal||stack.typeId===crystal)return;
    const d=target.dimension,loc=target.location;
    const result=stack.clone();
    const equipment=result.hasComponent('minecraft:durability');
    if(equipment&&!improve(result))return;
    if(!equipment)result.amount=1;
    const spawned=d.spawnItem(result,loc);
    processed.add(spawned.id);
    if(equipment)target.remove();
    else processed.add(target.id);
    if(gems.amount>1){
        gems.amount--;
        const rest=d.spawnItem(gems,gem.location);
        processed.add(rest.id);
    }
    gem.remove();
    d.spawnParticle('minecraft:basic_crit_particle',loc);
    return true;
}
world.afterEvents.entityRemove.subscribe(e=>processed.delete(e.removedEntityId));
system.runInterval(()=>{
    const seen=new Set();
    for(const p of world.getAllPlayers()){
        const nearby=p.dimension.getEntities({type:'minecraft:item',location:p.location,maxDistance:10});
        if(nearby.length<2)continue;
        const active=nearby.filter(e=>e.isValid&&!processed.has(e.id));
        const gems=active.filter(e=>e.getComponent('minecraft:item')?.itemStack.typeId===crystal);
        for(const gem of gems){
            if(!gem.isValid||seen.has(gem.id))continue;
            seen.add(gem.id);
            let best,nearest=1.25;
            for(const item of active){
                if(!item.isValid||processed.has(item.id)||gems.includes(item))continue;
                const len=dist(gem.location,item.location);
                if(len<nearest){nearest=len;best=item;}
            }
            if(best)fuse(gem,best);
        }
    }
},5);
