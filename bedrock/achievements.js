import {world} from '@minecraft/server';
import {biome,every} from './common.js';
const names=['Фиговый биом','Дело на один блок','Фигня в деле','Допрыгался!','Звезда Саса'];
export function unlock(p,index){
    const key='fig:done_'+index;
    if(p.getDynamicProperty(key))return;
    p.setDynamicProperty(key,true);
    const rare=index===4;
    p.sendMessage((rare?'§d★ Легендарное достижение':'§a✓ Достижение')+' §f• '+names[index]);
    if(rare)p.onScreenDisplay.setTitle('§d★ Звезда Саса',{subtitle:'Легендарное достижение',fadeInDuration:8,stayDuration:50,fadeOutDuration:10});
}
export function progress(p){
    p.sendMessage('§dFignyaMod §f• Достижения\n'+names.map((n,i)=>(p.getDynamicProperty('fig:done_'+i)?'§a✓ ':'§7○ ')+n).join('\n'));
}
world.afterEvents.playerBreakBlock.subscribe(e=>{
    if(e.brokenBlockPermutation.type.id==='fignya:block_figni')unlock(e.player,1);
});
every(20,function award(p){
    if(!p.getDynamicProperty('fig:done_0')&&p.dimension.getBiome(p.location).id===biome)unlock(p,0);
    if(p.getDynamicProperty('fig:done_1')&&p.getDynamicProperty('fig:done_2')&&p.getDynamicProperty('fig:done_4'))return;
    const inv=p.getComponent('minecraft:inventory').container;
    for(let i=0;i<inv.size;i++){
        const id=inv.getItem(i)?.typeId;
        if(!id)continue;
        if(id==='fignya:block_figni')unlock(p,1);
        if(/^fignya:fig_(axe|sword|hoe|shovel|pickaxe|spear)$/.test(id))unlock(p,2);
        if(id==='fignya:sas_star')unlock(p,4);
    }
});
