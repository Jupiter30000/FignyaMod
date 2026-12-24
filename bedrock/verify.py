"""Cross-check the three downloads, their manifests, recipes and resource references."""
import io
import json
import zipfile
from pathlib import Path
from uuid import UUID

root = Path(__file__).resolve().parents[1]
stem = 'FignyaMod-Bedrock-0.2.0'
out = root / 'downloads'
ids = set()
packs = {}
index = (root / 'index.html').read_text('utf8')
with zipfile.ZipFile(out / (stem + '.mcaddon')) as addon:
    assert not addon.testzip() and len(addon.namelist()) == 2
    for part in ('RP', 'BP'):
        data = addon.read('FignyaMod_' + part + '.mcpack')
        name = f'{stem}-{part}.mcpack'
        assert data == (out / name).read_bytes() and name in index
        with zipfile.ZipFile(io.BytesIO(data)) as pack:
            assert not pack.testzip()
            files = {path: pack.read(path) for path in pack.namelist()}
            packs[part] = files
            for path, body in files.items():
                if path.endswith('.json'):
                    json.loads(body)
                if path.endswith('.png'):
                    assert body.startswith(b'\x89PNG\r\n\x1a\n'), path
            manifest = json.loads(files['manifest.json'])
            for ref in [manifest['header'], *manifest['modules']]:
                uuid = UUID(ref['uuid'])
                assert uuid not in ids
                ids.add(uuid)

bp, rp = packs['BP'], packs['RP']
dep = json.loads(bp['manifest.json'])['dependencies'][0]
res = json.loads(rp['manifest.json'])['header']
assert all(res[k] == dep[k] for k in ('uuid','version'))
for script in (root / 'bedrock').glob('*.js'):
    assert bp['scripts/'+script.name] == script.read_bytes()
assert 'biomes/figoviy_biom.json' in bp
assert res['version'] == [0,2,0]
assert res['min_engine_version'] == [1,26,40]
with zipfile.ZipFile(out / 'FignyaMod-Bedrock-0.1.0.mcaddon') as old:
    for part, files in [('BP', bp), ('RP', rp)]:
        with zipfile.ZipFile(io.BytesIO(old.read('FignyaMod_'+part+'.mcpack'))) as previous:
            before = json.loads(previous.read('manifest.json'))['header']
            after = json.loads(files['manifest.json'])['header']
            assert before['uuid'] == after['uuid'] and before['version'] < after['version']
assert stem+'.mcaddon' in index
definitions = set()
textures = {}
for group in ('terrain','item'):
    atlas = json.loads(rp[f'textures/{group}_texture.json'])['texture_data']
    for key, entry in atlas.items():
        assert entry['textures']+'.png' in rp, key
    textures[group] = set(atlas)
for path, raw in bp.items():
    if not path.startswith(('items/', 'blocks/')):
        continue
    block = path.startswith('blocks/')
    kind = 'block' if block else 'item'
    obj = json.loads(raw)['minecraft:'+kind]
    name = obj['description']['identifier']
    assert name not in definitions
    definitions.add(name)
    comp = obj['components']
    if block:
        assert comp['minecraft:loot'] in bp
        for mat in comp['minecraft:material_instances'].values():
            assert mat['texture'] in textures['terrain']
    else:
        assert comp['minecraft:icon']['textures']['default'] in textures['item']
    key = ('tile.' if block else 'item.')+name+'.name='
    assert key in rp['texts/ru_RU.lang'].decode(), key

count = 0
for path, raw in bp.items():
    if path.startswith('entities/'):
        filename = Path(path).stem
        assert 'entity/'+filename+'.entity.json' in rp
        assert 'spawn_rules/'+filename+'.json' in bp
    if not path.startswith('recipes/'):
        continue
    recipe = next(v for k,v in json.loads(raw).items() if k.startswith('minecraft:recipe'))
    if 'input' in recipe:
        names = [recipe['input'],recipe['output']]
    else:
        ingredients = list(recipe.get('key',{}).values()) + recipe.get('ingredients',[])
        names = [item['item'] for item in ingredients + [recipe['result']]]
        assert recipe['unlock']
    for name in names:
        assert name.startswith('minecraft:') or name in definitions, (path,name)
    count += 1
assert len(definitions) == 78 and count == 76
print('Bedrock verified:',len(definitions),'definitions,',count,'recipes')
