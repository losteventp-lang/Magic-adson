import JSZip from 'jszip';
import fs from 'fs';
import crypto from 'crypto';

const addonName = 'MagicEvolution';
const items = [
  { name: 'Phoenix Wand', ability: 'fireball', command: 'execute as @s at @s run summon fireball ^ ^1 ^3' },
  { name: 'Ice Staff', ability: 'freeze', command: 'execute as @p at @p run effect @e[r=10,rm=1] slowness 5 10 true' },
  { name: 'Thunder Bolt', ability: 'lightning', command: 'execute as @s at @s run summon lightning_bolt ^ ^ ^5' }
];

const generateUUID = () => crypto.randomUUID();

async function generate() {
  const zip = new JSZip();
  const bpZip = new JSZip();
  const rpZip = new JSZip();

  const bpUUID = generateUUID();
  const bpModuleUUID = generateUUID();
  const rpUUID = generateUUID();
  const rpModuleUUID = generateUUID();

  // Behavior Pack
  const bpManifest = {
    format_version: 2,
    header: { name: `${addonName} (BP)`, uuid: bpUUID, version: [1, 0, 0], min_engine_version: [1, 20, 0] },
    modules: [{ type: "data", uuid: bpModuleUUID, version: [1, 0, 0] }]
  };
  bpZip.file('manifest.json', JSON.stringify(bpManifest, null, 2));

  items.forEach(item => {
    const id = item.name.toLowerCase().replace(/\s+/g, '_');
    const itemJson = {
      format_version: "1.20.0",
      "minecraft:item": {
        description: { identifier: `magic:${id}`, menu_category: { category: "equipment" } },
        components: {
          "minecraft:display_name": { value: item.name },
          "minecraft:icon": { texture: id },
          "minecraft:on_use": { on_use: { event: "magic:ability_trigger", target: "self" } }
        },
        events: { "magic:ability_trigger": { run_command: { command: [item.command] } } }
      }
    };
    bpZip.folder('items').file(`${id}.json`, JSON.stringify(itemJson, null, 2));
  });

  // Resource Pack
  const rpManifest = {
    format_version: 2,
    header: { name: `${addonName} (RP)`, uuid: rpUUID, version: [1, 0, 0], min_engine_version: [1, 20, 0] },
    modules: [{ type: "resources", uuid: rpModuleUUID, version: [1, 0, 0] }]
  };
  rpZip.file('manifest.json', JSON.stringify(rpManifest, null, 2));

  const itemTextureJson = { resource_pack_name: addonName, texture_name: "atlas.items", texture_data: {} };
  items.forEach(item => {
    const id = item.name.toLowerCase().replace(/\s+/g, '_');
    itemTextureJson.texture_data[id] = { textures: `textures/items/${id}` };
  });
  rpZip.folder('textures').file('item_texture.json', JSON.stringify(itemTextureJson, null, 2));

  // Build final
  const bpBuf = await bpZip.generateAsync({ type: 'nodebuffer' });
  const rpBuf = await rpZip.generateAsync({ type: 'nodebuffer' });
  
  const finalZip = new JSZip();
  finalZip.file(`${addonName}_BP.mcpack`, bpBuf);
  finalZip.file(`${addonName}_RP.mcpack`, rpBuf);
  
  const finalBuf = await finalZip.generateAsync({ type: 'nodebuffer' });
  fs.writeFileSync('magic_items.mcaddon', finalBuf);
  console.log('Successfully generated magic_items.mcaddon');
}

generate();
