import { world, system, EquipmentSlot, GameMode, ItemStack } from "@minecraft/server";

export const realm="fignya:fig_dimension", overworld="minecraft:overworld", biome="fignya:figoviy_biom";
export const point=(x,y,z)=>({x,y,z});
export const plus=(p,x=0,y=0,z=0)=>point(p.x+x,p.y+y,p.z+z);
export const floor=p=>point(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export const hand=p=>p.getComponent("minecraft:equippable")?.getEquipmentSlot(EquipmentSlot.Mainhand);
export const creative=p=>p.getGameMode()===GameMode.Creative;
export const tell=(p,text)=>p.onScreenDisplay.setActionBar(text);
export function useOne(p,id) {
    const slot=hand(p), item=slot?.getItem();
    if(item?.typeId!==id)return false;
    if(!creative(p)){
        if(item.amount===1)slot.setItem(undefined);
        else {item.amount--;slot.setItem(item);}
    }
    return true;
}
export function give(p,id){
    const stack=new ItemStack(id);
    const bag=p.getComponent('minecraft:inventory')?.container;
    const rest=bag?bag.addItem(stack):stack;
    if(rest)p.dimension.spawnItem(rest,p.location);
}
export function block(d,pos) {
    try{return d.getBlock(pos);}catch{return undefined;}
}
export function guarded(fn){
    return (...args)=>{
        try{return fn(...args);}catch(e){console.warn("FignyaMod "+fn.name+": "+e);}
    };
}
export function every(n,fn){
    system.runInterval(()=>{for(const p of world.getAllPlayers())guarded(fn)(p);},n);
}
