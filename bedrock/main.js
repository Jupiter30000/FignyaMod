import { world, EquipmentSlot, GameMode } from "@minecraft/server";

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
    if (!item || !/^fignya:(fig|sas|raw_sas)_(pickaxe|sword|axe|shovel)$/.test(item.typeId)) return;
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
