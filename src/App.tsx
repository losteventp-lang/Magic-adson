/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Wand2, 
  Download, 
  Plus, 
  Trash2, 
  Sparkles, 
  Flame, 
  Snowflake, 
  Zap,
  Info,
  Layers,
  Settings2
} from 'lucide-react';
import JSZip from 'jszip';
import { motion, AnimatePresence } from 'motion/react';

// --- Types & Constants ---

interface MagicItem {
  id: string;
  name: string;
  namespace: string;
  texture: string;
  ability: 'fireball' | 'freeze' | 'lightning' | 'teleport' | 'heal';
  cooldown: number;
}

const ABILITIES = [
  { id: 'fireball', name: 'Fireball', icon: <Flame className="w-4 h-4" />, color: 'text-orange-500', command: 'execute as @s at @s run summon fireball ^ ^1 ^3' },
  { id: 'freeze', name: 'Frost Pulse', icon: <Snowflake className="w-4 h-4" />, color: 'text-blue-400', command: 'execute as @p at @p run effect @e[r=10,rm=1] slowness 5 10 true' },
  { id: 'lightning', name: 'Lightning Strike', icon: <Zap className="w-4 h-4" />, color: 'text-yellow-400', command: 'execute as @s at @s run summon lightning_bolt ^ ^ ^5' },
  { id: 'teleport', name: 'Blink', icon: <Sparkles className="w-4 h-4" />, color: 'text-purple-400', command: 'tp @s ^ ^ ^5' },
  { id: 'heal', name: 'Holy Light', icon: <Plus className="w-4 h-4" />, color: 'text-green-400', command: 'effect @s regeneration 5 1' },
];

const PRESET_ITEMS: MagicItem[] = [
  { id: '1', name: 'Phoenix Wand', namespace: 'magic', texture: 'blaze_rod', ability: 'fireball', cooldown: 2 },
  { id: '2', name: 'Ice Staff', namespace: 'magic', texture: 'stick', ability: 'freeze', cooldown: 3 },
  { id: '3', name: 'Thunder Bolt', namespace: 'magic', texture: 'iron_ingot', ability: 'lightning', cooldown: 1 },
];

// --- Helper Functions ---

const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

export default function App() {
  const [addonName, setAddonName] = useState('Magic Evolution');
  const [items, setItems] = useState<MagicItem[]>(PRESET_ITEMS);
  const [isGenerating, setIsGenerating] = useState(false);

  const addItem = () => {
    if (items.length >= 10) return;
    const newItem: MagicItem = {
      id: Math.random().toString(36).substr(2, 9),
      name: 'New Magic Wand',
      namespace: 'magic',
      texture: 'stick',
      ability: 'fireball',
      cooldown: 2,
    };
    setItems([...items, newItem]);
  };

  const updateItem = (id: string, updates: Partial<MagicItem>) => {
    setItems(items.map(item => item.id === id ? { ...item, ...updates } : item));
  };

  const removeItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const handleDownload = async () => {
    setIsGenerating(true);
    try {
      const zip = new JSZip();
      const bpZip = new JSZip();
      const rpZip = new JSZip();

      const bpUUID = generateUUID();
      const bpModuleUUID = generateUUID();
      const rpUUID = generateUUID();
      const rpModuleUUID = generateUUID();

      // --- Behavior Pack ---
      const bpManifest = {
        format_version: 2,
        header: {
          name: `${addonName} (BP)`,
          description: `Behavior Pack for ${addonName}`,
          uuid: bpUUID,
          version: [1, 0, 0],
          min_engine_version: [1, 20, 0],
        },
        modules: [
          {
            description: "Behavior Pack Module",
            type: "data",
            uuid: bpModuleUUID,
            version: [1, 0, 0],
          },
        ],
      };

      bpZip.file('manifest.json', JSON.stringify(bpManifest, null, 2));

      // Items in BP
      items.forEach(item => {
        const itemFilename = item.name.toLowerCase().replace(/\s+/g, '_');
        const abilityDef = ABILITIES.find(a => a.id === item.ability);
        
        const itemJson = {
          format_version: "1.20.0",
          "minecraft:item": {
            description: {
              identifier: `${item.namespace}:${itemFilename}`,
              menu_category: {
                category: "equipment"
              }
            },
            components: {
              "minecraft:display_name": {
                value: item.name
              },
              "minecraft:icon": {
                texture: itemFilename
              },
              "minecraft:hand_equipped": true,
              "minecraft:max_stack_size": 1,
              "minecraft:on_use": {
                on_use: {
                  event: "magic:ability_trigger",
                  target: "self"
                }
              },
              "minecraft:cooldown": {
                category: "magic",
                duration: item.cooldown
              }
            },
            events: {
              "magic:ability_trigger": {
                run_command: {
                  command: [abilityDef?.command || '']
                }
              }
            }
          }
        };
        bpZip.folder('items')?.file(`${itemFilename}.json`, JSON.stringify(itemJson, null, 2));
      });

      // --- Resource Pack ---
      const rpManifest = {
        format_version: 2,
        header: {
          name: `${addonName} (RP)`,
          description: `Resource Pack for ${addonName}`,
          uuid: rpUUID,
          version: [1, 0, 0],
          min_engine_version: [1, 20, 0],
        },
        modules: [
          {
            description: "Resource Pack Module",
            type: "resources",
            uuid: rpModuleUUID,
            version: [1, 0, 0],
          },
        ],
      };

      rpZip.file('manifest.json', JSON.stringify(rpManifest, null, 2));
      
      const itemTextureJson: any = {
        resource_pack_name: addonName,
        texture_name: "atlas.items",
        texture_data: {}
      };

      items.forEach(item => {
        const itemFilename = item.name.toLowerCase().replace(/\s+/g, '_');
        itemTextureJson.texture_data[itemFilename] = {
          textures: `textures/items/${itemFilename}`
        };
      });

      rpZip.folder('textures')?.file('item_texture.json', JSON.stringify(itemTextureJson, null, 2));
      
      // Lang
      const enUsLang = items.map(item => `item.${item.namespace}:${item.name.toLowerCase().replace(/\s+/g, '_')}=${item.name}`).join('\n');
      rpZip.folder('texts')?.file('en_US.lang', enUsLang);

      // Package everything
      const bpContent = await bpZip.generateAsync({ type: 'blob' });
      const rpContent = await rpZip.generateAsync({ type: 'blob' });

      zip.file(`${addonName}_BP.mcpack`, bpContent);
      zip.file(`${addonName}_RP.mcpack`, rpContent);

      const addonContent = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(addonContent);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${addonName.replace(/\s+/g, '_')}.mcaddon`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

    } catch (error) {
      console.error('Generation failed:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-slate-900 font-sans selection:bg-indigo-100">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-xl shadow-lg shadow-indigo-200">
              <Wand2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight">MC Add-on Studio</h1>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Magic Edition</p>
            </div>
          </div>
          <button 
            onClick={handleDownload}
            disabled={isGenerating || items.length === 0}
            className="flex items-center gap-2 bg-slate-900 text-white px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-slate-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg active:scale-95"
          >
            {isGenerating ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
              >
                <Layers className="w-4 h-4" />
              </motion.div>
            ) : (
              <Download className="w-4 h-4" />
            )}
            {isGenerating ? 'Building...' : 'Export .mcaddon'}
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          
          {/* Settings Sidebar */}
          <section className="lg:col-span-1 space-y-8">
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-5">
                <Settings2 className="w-12 h-12" />
              </div>
              <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                <Layers className="w-4 h-4" /> Project Config
              </h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-2 uppercase tracking-wide">Add-on Name</label>
                  <input 
                    type="text" 
                    value={addonName}
                    onChange={(e) => setAddonName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all font-medium"
                    placeholder="e.g. Ancient Sorcery"
                  />
                </div>
                
                <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100">
                  <div className="flex gap-3">
                    <Info className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-indigo-700 leading-relaxed font-medium">
                      This generator creates a behavior pack and resource pack compatible with <b>Bedrock Edition 1.20+</b>.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 p-6 rounded-3xl text-white shadow-xl relative group overflow-hidden">
               <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-500/20 rounded-full blur-3xl group-hover:bg-indigo-500/30 transition-all duration-700" />
               <h3 className="text-indigo-400 font-bold text-xs uppercase tracking-widest mb-3">Tutorial</h3>
               <p className="text-sm text-slate-300 leading-relaxed">
                 1. Add items to your list.<br/>
                 2. Choose their magic ability.<br/>
                 3. Download the .mcaddon file.<br/>
                 4. Open it with Minecraft to install.
               </p>
            </div>
          </section>

          {/* Items Canvas */}
          <section className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold tracking-tight text-slate-800">Custom Items <span className="text-slate-400 font-normal ml-2 text-lg">({items.length}/10)</span></h2>
              <button 
                onClick={addItem}
                className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-full text-xs font-bold hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" /> Add New Item
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <AnimatePresence mode="popLayout">
                {items.map((item) => (
                  <motion.div 
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:border-indigo-300 transition-all group"
                  >
                    <div className="flex flex-col md:flex-row gap-6">
                      <div className="flex-1 space-y-4">
                        <div className="flex items-start justify-between gap-4">
                          <input 
                            type="text" 
                            value={item.name}
                            onChange={(e) => updateItem(item.id, { name: e.target.value })}
                            className="bg-transparent border-none p-0 text-lg font-bold focus:ring-0 w-full placeholder:text-slate-300"
                            placeholder="Item Name"
                          />
                          <button 
                            onClick={() => removeItem(item.id)}
                            className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Magic Ability</label>
                            <div className="relative">
                              <select 
                                value={item.ability}
                                onChange={(e) => updateItem(item.id, { ability: e.target.value as any })}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold appearance-none cursor-pointer focus:border-indigo-500 focus:outline-none transition-colors"
                              >
                                {ABILITIES.map(a => (
                                  <option key={a.id} value={a.id}>{a.name}</option>
                                ))}
                              </select>
                              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-50">
                                {ABILITIES.find(a => a.id === item.ability)?.icon}
                              </div>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Cooldown (s)</label>
                            <input 
                              type="number" 
                              min="0"
                              max="100"
                              value={item.cooldown}
                              onChange={(e) => updateItem(item.id, { cooldown: parseFloat(e.target.value) || 0 })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold focus:border-indigo-500 focus:outline-none transition-colors"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="w-full md:w-32 h-32 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-center group-hover:bg-slate-100 transition-colors overflow-hidden">
                        <div className="text-center">
                          <div className={`p-4 rounded-full mb-1 mx-auto inline-block ${ABILITIES.find(a => a.id === item.ability)?.color} bg-white shadow-sm ring-4 ring-slate-100`}>
                             {ABILITIES.find(a => a.id === item.ability)?.icon && 
                              React.cloneElement(ABILITIES.find(a => a.id === item.ability)!.icon as any, { className: 'w-8 h-8' })
                             }
                          </div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">{item.ability}</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {items.length === 0 && (
                <div className="bg-white/50 border-2 border-dashed border-slate-200 rounded-3xl p-20 text-center">
                  <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Wand2 className="w-8 h-8 text-slate-300" />
                  </div>
                  <h3 className="font-bold text-slate-500">No items created yet</h3>
                  <p className="text-xs text-slate-400 mt-1 mb-6">Start by adding your first magic tool.</p>
                  <button 
                    onClick={addItem}
                    className="bg-indigo-600 text-white px-6 py-2.5 rounded-full text-xs font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
                  >
                    Create First Item
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Background Decor */}
      <div className="fixed inset-0 -z-50 pointer-events-none opacity-40">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-200 rounded-full blur-[160px]" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-100 rounded-full blur-[160px]" />
      </div>

      <footer className="max-w-5xl mx-auto px-6 py-12 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-400 font-bold uppercase tracking-widest">
        <div>&copy; 2026 MC MAGIC STUDIO</div>
        <div className="flex gap-6">
          <a href="#" className="hover:text-indigo-600 transition-colors">Documentation</a>
          <a href="#" className="hover:text-indigo-600 transition-colors">Feedback</a>
        </div>
      </footer>
    </div>
  );
}
