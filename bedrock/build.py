"""Build the mobile edition from our Java release assets. Run with Python 3.10+."""
import io, json, zipfile, struct, random
from pathlib import Path
from uuid import uuid5, NAMESPACE_URL

root=Path(__file__).resolve().parents[1]
jar=zipfile.ZipFile(root/'downloads/fignya-1.22.1.jar')
art='assets/fignya/'
names=json.loads(jar.read(art+'lang/ru_ru.json'))
ver=[0,1,0]
fmt='1.21.90'
bp,rp={},{}
def ident(n):return 'fignya:'+n
def key(n):return 'fignya_'+n
def uid(n):return str(uuid5(NAMESPACE_URL,'https://jupiter30000.github.io/FignyaMod/bedrock/'+n))
def put(pack,path,data):
    if isinstance(data,dict) or isinstance(data,list):
        data=json.dumps(data,ensure_ascii=False,indent=2)
    if isinstance(data,str):data=data.encode('utf8')
    assert path not in pack,path
    pack[path]=data
def asset(n):return jar.read(art+'textures/'+n+'.png')
def doc(kind,data,version=fmt):
    return {'format_version':version,'minecraft:'+kind:data}
for pack,kind,title in [(bp,'data','Gameplay'),(rp,'resources','Textures')]:
    manifest=dict(format_version=2,header=dict(name='FignyaMod • '+title+' 0.1.0',description='Белые рощи, Сасики и Испаритель • Bedrock',uuid=uid(kind),version=ver,min_engine_version=[1,21,90]),modules=[dict(type=kind,uuid=uid(kind+'-module'),version=ver)])
    if pack is bp:
        manifest['dependencies']=[dict(uuid=uid('resources'),version=ver),dict(module_name='@minecraft/server',version='2.0.0')]
        manifest['modules'].append(dict(type='script',language='javascript',entry='scripts/main.js',uuid=uid('script'),version=ver))
    put(pack,'manifest.json',manifest)
    put(pack,'pack_icon.png',asset('item/sas'))
put(bp,'scripts/main.js',Path(__file__).with_name('main.js').read_bytes())
lang={}
terrain,icons={},{}
def tex(atlas,n,src):
    path='textures/'+('blocks/' if atlas is terrain else 'items/')+key(n)
    atlas[key(n)]={'textures':path}
    put(rp,path+'.png',asset(src))
def loot(n,count=1):
    return dict(type='item',name=ident(n),functions=[dict(function='set_count',count=count)])
def table(n,pools):put(bp,'loot_tables/'+n+'.json',dict(pools=pools))
def pool(*choices):return dict(rolls=1,entries=list(choices))
blocks='block_figni compressed_fignya fig_log fig_leaves fig_planks sas_block vapor fig_ore fig_deposit sas_deposit crystal_block evaporator super_dense perda obsos_block sas_star_block'.split()
sounds={}
for n in blocks:
    tex(terrain,n,'block/'+n)
    mat={'*':dict(texture=key(n),render_method={'vapor':'blend','fig_leaves':'alpha_test'}.get(n,'opaque'))}
    if n in ('fig_log','evaporator'):
        tex(terrain,n+'_top','block/'+n+'_top')
        mat['up']=mat['down']=dict(texture=key(n+'_top'),render_method='opaque')
    sound={'fig_planks':'wood','fig_log':'wood','fig_leaves':'grass','vapor':'glass'}.get(n,'stone')
    sounds[ident(n)]=dict(sound=sound)
    c={'minecraft:geometry':'minecraft:geometry.full_block','minecraft:material_instances':mat,
       'minecraft:destructible_by_mining':dict(seconds_to_destroy={'fig_leaves':0.2,'vapor':0.3,'perda':10,'super_dense':5}.get(n,1.8)),
       'minecraft:destructible_by_explosion':dict(explosion_resistance=1200 if n=='perda' else 6),
       'minecraft:loot':'loot_tables/blocks/'+n+'.json','tag:fignya:'+sound:{}}
    if sound in ('grass','glass'):c['minecraft:light_dampening']=1
    if n=='evaporator':
        c['minecraft:crafting_table']=dict(table_name='Испаритель',crafting_tags=['fignya_evaporator'])
    put(bp,'blocks/'+n+'.json',doc('block',dict(description=dict(identifier=ident(n),menu_category=dict(category='construction')),components=c)))
    lang['tile.'+ident(n)+'.name']=names['block.fignya.'+n]
    drops={'fig_ore':('raw_fig',dict(min=1,max=2)),'fig_deposit':('fig_crystal',1),'sas_deposit':('sas_part',1),'sas_star_block':('sas_star',1)}
    entry=pool(loot(*drops.get(n,(n,1))))
    if n=='sas_block':entry=pool(dict(loot('sas',4),weight=9),dict(loot('sas',3),weight=1))
    if n=='vapor':
        entry['conditions']=[dict(condition='match_tool',enchantments=[dict(enchantment='silk_touch',levels=dict(min=1))])]
    table('blocks/'+n,[entry])
put(rp,'blocks.json',dict(format_version='1.19.30',**sounds))
put(rp,'textures/terrain_texture.json',dict(resource_pack_name='fignya',texture_name='atlas.terrain',padding=8,num_mip_levels=4,texture_data=terrain))
items='sas fig_crystal raw_fig fig_ingot fig_stick sas_stick sas_part sas_chunk craftable_sas sas_ingot obsos sas_eye sas_star'.split()
tools=['pickaxe','axe','sword','shovel']
armor=['helmet','chestplate','leggings','boots']
for m in ('fig','sas','raw_sas'):items.extend(m+'_'+k for k in tools)
for m in ('figno','fig','sas','raw_sas','blank'):items.extend(m+'_'+k for k in armor)
for n in items:
    tex(icons,n,'item/'+n)
    c={'minecraft:icon':{'textures':{'default':key(n)}},'minecraft:display_name':{'value':'item.'+ident(n)+'.name'}}
    k=n.split('_')[-1]
    m=n[:-(len(k)+1)]
    if n=='sas':
        c.update({'minecraft:food':dict(nutrition=5,saturation_modifier=0.6,can_always_eat=True),
                  'minecraft:use_modifiers':dict(use_duration=1.6,movement_modifier=0.35),'minecraft:use_animation':'eat'})
    if k in armor+tools:
        hp={'raw_sas':60,'blank':40,'figno':230,'fig':4096,'sas':4096}[m]
        c.update({'minecraft:max_stack_size':1,'minecraft:durability':dict(max_durability=hp)})
    if k in tools:
        speed={'raw_sas':2,'fig':16,'sas':45}[m]
        damage={'raw_sas':[2,3,4,1],'fig':[7,10,9,6],'sas':[30,50,40,32]}[m][tools.index(k)]
        c.update({'minecraft:hand_equipped':True,'minecraft:damage':damage,'minecraft:enchantable':dict(slot=k,value=15)})
        if k!='sword':
            tags={'pickaxe':['stone','metal','fignya:stone','fignya:glass'],'axe':['wood','fignya:wood'],'shovel':['dirt','sand','gravel','snow']}[k]
            expr='query.any_tag('+','.join(repr(t) for t in tags)+')'
            c['minecraft:digger']=dict(use_efficiency=True,destroy_speeds=[dict(block=dict(tags=expr),speed=speed)])
    if k in armor:
        i=armor.index(k)
        defense={'raw_sas':[1,3,2,1],'blank':[1,1,1,1],'figno':[2,6,5,2],'fig':[4,9,7,4],'sas':[15,40,30,15]}[m][i]
        c['minecraft:wearable']=dict(slot='slot.armor.'+['head','chest','legs','feet'][i],protection=defense)
        layer='humanoid_leggings' if i==2 else 'humanoid'
        texture='textures/models/armor/'+key(m+'_'+layer)
        if texture+'.png' not in rp:put(rp,texture+'.png',asset('entity/equipment/'+layer+'/'+m))
        desc=dict(identifier=ident(n),materials=dict(default='armor',enchanted='armor_enchanted'),textures=dict(default=texture,enchanted='textures/misc/enchanted_actor_glint'),geometry=dict(default='geometry.humanoid.armor.'+k),render_controllers=['controller.render.armor'])
        put(rp,'attachables/'+n+'.json',doc('attachable',dict(description=desc),'1.10.0'))
    lang['item.'+ident(n)+'.name']=names['item.fignya.'+n]
    desc=dict(identifier=ident(n),menu_category=dict(category='equipment' if k in armor+tools else 'items'))
    put(bp,'items/'+n+'.json',doc('item',dict(description=desc,components=c)))
put(rp,'textures/item_texture.json',dict(resource_pack_name='fignya',texture_name='atlas.items',texture_data=icons))

# Convert supported workbench recipes without copying any Minecraft binaries.
recipes=set()
def recipe(n,kind,**spec):
    assert n not in recipes
    recipes.add(n)
    if kind!='furnace':
        material=spec['ingredients'][0] if kind=='shapeless' else next(iter(spec['key'].values()))
        spec['unlock']=[material]
    put(bp,'recipes/'+n+'.json',doc('recipe_'+kind,dict(description=dict(identifier=ident(n)),**spec),'1.20.10'))
def ingredient(s):
    if isinstance(s,list):s=s[0]
    if s=='#minecraft:planks':s='minecraft:oak_planks'
    assert s.startswith('minecraft:') or s[7:] in items+blocks,s
    return dict(item=s)
def simple(n,output,ingredients,count=1,station='crafting_table'):
    recipe(n,'shapeless',tags=[station],ingredients=[ingredient(i if ':' in i else ident(i)) for i in ingredients],result=dict(item=ident(output),count=count))
for path in jar.namelist():
    if not path.startswith('data/fignya/recipe/') or not path.endswith('.json'):continue
    n=Path(path).stem
    r=json.loads(jar.read(path))
    out=r.get('result',{})
    if not isinstance(out,dict) or out.get('id','')[7:] not in items+blocks:continue
    spec=dict(tags=['crafting_table'],result=dict(item=out['id'],count=out.get('count',1)))
    if r['type']=='minecraft:crafting_shaped':
        recipe(n,'shaped',pattern=r['pattern'],key={k:ingredient(v) for k,v in r['key'].items()},**spec)
    if r['type']=='minecraft:crafting_shapeless':
        recipe(n,'shapeless',ingredients=[ingredient(v) for v in r['ingredients']],**spec)
for a,b in [('raw_fig','fig_ingot'),('craftable_sas','sas_ingot')]:
    recipe('smelt_'+a,'furnace',tags=['furnace','blast_furnace'],input=ident(a),output=ident(b))
simple('fig_sas_stick','sas_stick',['sas_block','fig_planks','fig_planks'],4)
simple('snow_to_fig','block_figni',['minecraft:snow','minecraft:bone_meal'],4)
simple('white_log','fig_log',['minecraft:oak_log','block_figni'])
simple('obsos','obsos',['sas_eye','fig_crystal'])
simple('vapor','vapor',['minecraft:glass','block_figni'],4)
simple('star','sas_star',['sas_eye']*4+['crystal_block'])
simple('crystals','fig_crystal',['crystal_block'],9)
for a,b,extra in [('sas_chunk','craftable_sas',[]),('sas_block','perda',['obsos']),('compressed_fignya','super_dense',['obsos'])]+[('raw_sas_'+k,'sas_'+k,['sas']) for k in tools+armor]:
    simple('evaporate_'+a,b,[a,'minecraft:coal']+extra,1,'fignya_evaporator')
for k in armor:
    simple('upgrade_'+k,'fig_'+k,['blank_'+k,'sas_star','vapor','sas_block'])
# Different stages share the mesh, but have independent health, hitboxes and loot.
geo={'description':dict(identifier='geometry.fignya_sasik',texture_width=64,texture_height=32,visible_bounds_width=4,visible_bounds_height=4,visible_bounds_offset=[0,1,0]),'bones':[dict(name='body',pivot=[0,0,0],cubes=[dict(origin=[-8,0,-8],size=[16,16,16],uv=[0,0])])]}
put(rp,'models/entity/sasik.geo.json',dict(format_version='1.12.0',**{'minecraft:geometry':[geo]}))
put(rp,'textures/entity/fignya_sasik.png',asset('entity/sasik'))
for i in range(4):
    n='sasik' if not i else 'sasik_'+str(i+1)
    label='Сасик • '+str(i+1)
    lang['entity.'+ident(n)+'.name']=label
    lang['item.spawn_egg.entity.'+ident(n)+'.name']='Яйцо призыва • '+label
    desc=dict(identifier=ident(n),materials=dict(default='entity_alphatest'),textures=dict(default='textures/entity/fignya_sasik'),geometry=dict(default='geometry.fignya_sasik'),render_controllers=['controller.render.default'],spawn_egg=dict(base_color='#FFFFFF',overlay_color=['#303030','#606070','#8048B0','#521687'][i]))
    put(rp,'entity/'+n+'.entity.json',doc('client_entity',dict(description=desc),'1.10.0'))
    hp=2<<i
    components={'minecraft:type_family':dict(family=['sasik','monster','mob']),
        'minecraft:collision_box':dict(width=1,height=1),'minecraft:scale':dict(value=.33*(1<<i)),
        'minecraft:health':dict(value=hp,max=hp),'minecraft:physics':{},'minecraft:pushable':{},
        'minecraft:attack':dict(damage=1<<i),'minecraft:movement':dict(value=.24),
        'minecraft:movement.jump':{'jump_delay':[.5,1.3]},'minecraft:jump.static':{},
        'minecraft:navigation.walk':dict(can_path_over_water=True),'minecraft:can_climb':{},
        'minecraft:behavior.slime_float':dict(priority=0),
        'minecraft:behavior.nearest_attackable_target':dict(priority=1,must_see=True,entity_types=[dict(filters=dict(test='is_family',subject='other',value='player'),max_dist=16)]),
        'minecraft:behavior.slime_attack':dict(priority=2),
        'minecraft:behavior.slime_keep_on_jumping':dict(priority=5),'minecraft:behavior.slime_random_direction':dict(priority=4),
        'minecraft:despawn':dict(despawn_from_distance={}),
        'minecraft:loot':dict(table='loot_tables/entities/'+n+'.json')}
    put(bp,'entities/'+n+'.json',doc('entity',dict(description=dict(identifier=ident(n),is_spawnable=True,is_summonable=True,is_experimental=False),components=components)))
    pools=[dict(pool(loot('sas_eye')),conditions=[dict(condition='random_chance',chance=.2)])]
    if not i:pools.append(pool(loot('sas')))
    table('entities/'+n,pools)
    cond={'minecraft:spawns_on_surface':{},'minecraft:spawns_on_block_filter':[ident('block_figni'),ident('compressed_fignya')],
          'minecraft:brightness_filter':dict(min=0,max=7,adjust_for_weather=True),'minecraft:difficulty_filter':dict(min='easy',max='hard'),
          'minecraft:weight':dict(default=110),'minecraft:herd':dict(min_size=1,max_size=2)}
    put(bp,'spawn_rules/'+n+'.json',doc('spawn_rules',dict(description=dict(identifier=ident(n),population_control='monster'),conditions=[cond]),'1.8.0'))
for loc in ('ru_RU','en_US'):
    put(rp,'texts/'+loc+'.lang',''.join(k+'='+v+'\n' for k,v in lang.items()))
put(rp,'texts/languages.json',['en_US','ru_RU'])

# Small islands of white forest in newly generated Overworld chunks.
def feature(n,kind,config,dist,biomes,phase):
    n=n+'_feature'
    put(bp,'features/'+n+'.json',doc(kind,dict(description=dict(identifier=ident(n)),**config),'1.21.20'))
    rule=n+'_rule'
    conditions={'placement_pass':phase,'minecraft:biome_filter':[dict(any_of=[dict(test='has_biome_tag',operator='==',value=b) for b in biomes])]}
    put(bp,'feature_rules/'+rule+'.json',doc('feature_rules',dict(description=dict(identifier=ident(rule),places_feature=ident(n)),conditions=conditions,distribution=dist),'1.21.20'))
def uniform(lo,hi):return dict(distribution='uniform',extent=[lo,hi])
for n,vein,tries,lo,hi in [('fig_ore',7,8,2,43),('fig_deposit',5,6,36,64),('sas_deposit',4,3,36,64)]:
    feature(n,'ore_feature',dict(count=vein,replace_rules=[dict(places_block=ident(n),may_replace=['minecraft:stone'])]),
            dict(iterations=tries,coordinate_eval_order='xzy',x=uniform(0,15),z=uniform(0,15),y=uniform(lo,hi)),['overworld','overworld_generation'],'underground_pass')
# Little-endian NBT for a Bedrock structure. -1 keeps the original terrain and air.
def s(v):
    raw=v.encode()
    return struct.pack('<H',len(raw))+raw
def integer(v):return struct.pack('<i',v)
def field(t,k,v):return bytes([t])+s(k)+v
def compound(**kv):return b''.join(field(t,k,v) for k,(t,v) in kv.items())+bytes(1)
def array(t,values):return (9,bytes([t])+integer(len(values))+b''.join(values))
def ints(values):return array(3,[integer(v) for v in values])
def grove():
    rng=random.Random(9217)
    palette=[]
    w,h=15,32
    grid=[-1]*(w*w*h)
    def place(x,y,z,n):
        if n not in palette:palette.append(n)
        grid[(x*h+y)*w+z]=palette.index(n)
    for x in range(w):
        for z in range(w):
            if (x-7)**2+(z-7)**2>rng.randrange(37,54):continue
            depth=rng.randint(5,8)
            for y in range(12-depth,12):place(x,y,z,'block_figni')
            for y in range(12-depth-rng.randint(3,4),12-depth):place(x,y,z,'compressed_fignya')
    for x,z in [(4,5),(10,9)]:
        for dy in [3,4,5,6]:
            r=2 if dy<5 else 1
            for dx in range(-r,r+1):
                for dz in range(-r,r+1):
                    if abs(dx)+abs(dz)<2*r or rng.random()<.25:place(x+dx,12+dy,z+dz,'fig_leaves')
        for dy in range(5):place(x,12+dy,z,'fig_log')
    for x,z in [(7,3),(7,4),(8,4)]:place(x,12,z,'sas_block')
    for x in range(6,9):
        for z in range(6,9):place(x,31,z,'vapor')
    records=[compound(name=(8,s(ident(n))),states=(10,compound()),version=(3,integer(18168865))) for n in palette]
    default=compound(block_palette=array(10,records),block_position_data=(10,compound()))
    structure=compound(block_indices=array(9,[ints(grid)[1],ints([-1]*len(grid))[1]]),entities=array(10,[]),palette=(10,compound(default=(10,default))))
    return field(10,'',compound(format_version=(3,integer(1)),size=ints([w,h,w]),structure=(10,structure),structure_world_origin=ints([0,0,0])))
put(bp,'structures/fignya/grove.mcstructure',grove())
feature('grove','structure_template_feature',dict(structure_name=ident('grove'),adjustment_radius=3,facing_direction='random',ground_level=12,constraints=dict(leveled=dict(max_steepness=4))),
        dict(iterations=1,scatter_chance=dict(numerator=1,denominator=6),coordinate_eval_order='xzy',x=8,z=8,y='query.heightmap(variable.worldx, variable.worldz)'),['plains','forest','taiga','savanna','meadow','birch'],'surface_pass')
def archive(files):
    stream=io.BytesIO()
    with zipfile.ZipFile(stream,'w') as z:
        for name,value in sorted(files.items()):
            if name.endswith('.json'):json.loads(value)
            z.writestr(zipfile.ZipInfo(name,(2026,1,1,0,0,0)),value,compress_type=zipfile.ZIP_DEFLATED)
    return stream.getvalue()
out=root/'downloads'/('FignyaMod-Bedrock-'+'.'.join(map(str,ver))+'.mcaddon')
parts={'FignyaMod_BP.mcpack':archive(bp),'FignyaMod_RP.mcpack':archive(rp)}
out.write_bytes(archive(parts))
for name,content in parts.items():
    out.with_name(out.stem+'-'+name[-9:]).write_bytes(content)
print(out.name,out.stat().st_size,'blocks',len(blocks),'items',len(items),'recipes',len(recipes))
