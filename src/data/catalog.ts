import { SoundPresetId } from '../engine/audioSynth';
import { BehaviorTag, MaterialName, ModelPresetId } from '../types/studio';

export interface StoreAsset {
  id: string;
  name: string;
  category:
    | 'Vehicle'
    | 'Structure'
    | 'Light'
    | 'Weapons'
    | 'Landscape'
    | 'Furniture'
    | 'Obby'
    | 'Character'
    | 'Tech';
  storeType: 'Models' | 'MeshParts' | 'Decals';
  presetId: ModelPresetId;
  color: string;
  material: MaterialName;
  behavior?: BehaviorTag;
  size: [number, number, number];
  author: string;
  rating: string;
  uses: string;
  isTool?: boolean;
  trending?: boolean;
  essential?: boolean;
  previewBg: string;
  glyph: string;
}

export const STORE_CATEGORIES: { id: StoreAsset['category']; label: string; bg: string }[] = [
  { id: 'Vehicle', label: 'Veículos', bg: '#b83232' },
  { id: 'Structure', label: 'Estruturas', bg: '#c46a1d' },
  { id: 'Light', label: 'Luzes', bg: '#a38d18' },
  { id: 'Tech', label: 'Tech', bg: '#157f7a' },
  { id: 'Weapons', label: 'Armas / Itens', bg: '#5a36a8' },
  { id: 'Landscape', label: 'Paisagem', bg: '#257d3e' },
  { id: 'Furniture', label: 'Móveis', bg: '#9e2e7c' },
  { id: 'Obby', label: 'Obby', bg: '#1d6ec4' },
  { id: 'Character', label: 'Avatares', bg: '#3f5169' },
];

export const CREATOR_STORE_ASSETS: StoreAsset[] = [
  {
    id: 'asset_fire_sword',
    name: 'Espada de Fogo',
    category: 'Weapons',
    storeType: 'Models',
    presetId: 'fire_sword',
    color: '#ff6a1a',
    material: 'Neon',
    size: [4, 4, 4],
    author: '@BloxWeapons',
    rating: '98%',
    uses: '142k',
    isTool: true,
    trending: true,
    previewBg: 'linear-gradient(135deg, #2d140c, #6e2812)',
    glyph: 'sword',
  },
  {
    id: 'asset_katana',
    name: 'Katana Aço',
    category: 'Weapons',
    storeType: 'MeshParts',
    presetId: 'katana',
    color: '#dce4f0',
    material: 'Metal',
    size: [4, 4, 4],
    author: '@SamuraiDev',
    rating: '96%',
    uses: '98k',
    isTool: true,
    trending: true,
    previewBg: 'linear-gradient(135deg, #1b222c, #3b4659)',
    glyph: 'katana',
  },
  {
    id: 'asset_blaster',
    name: 'Blaster Laser',
    category: 'Tech',
    storeType: 'Models',
    presetId: 'laser_blaster',
    color: '#00e5ff',
    material: 'Metal',
    size: [4, 4, 4],
    author: '@SciFiLab',
    rating: '95%',
    uses: '84k',
    isTool: true,
    trending: true,
    previewBg: 'linear-gradient(135deg, #0d2233, #0f4c6e)',
    glyph: 'blaster',
  },
  {
    id: 'asset_coin',
    name: 'Moeda Coletável',
    category: 'Obby',
    storeType: 'Models',
    presetId: 'coin_model',
    color: '#ffd23f',
    material: 'Metal',
    behavior: 'Coin',
    size: [4, 4, 4],
    author: '@ObbyMaster',
    rating: '99%',
    uses: '230k',
    trending: true,
    essential: true,
    previewBg: 'linear-gradient(135deg, #332707, #7a5c0d)',
    glyph: 'coin',
  },
  {
    id: 'asset_checkpoint',
    name: 'Checkpoint Neon',
    category: 'Obby',
    storeType: 'Models',
    presetId: 'checkpoint_pad',
    color: '#00a2ff',
    material: 'Neon',
    behavior: 'Checkpoint',
    size: [4, 4, 4],
    author: '@ObbyMaster',
    rating: '97%',
    uses: '185k',
    essential: true,
    previewBg: 'linear-gradient(135deg, #0c2338, #145082)',
    glyph: 'flag',
  },
  {
    id: 'asset_killbrick',
    name: 'Bloco Lava (Kill)',
    category: 'Obby',
    storeType: 'Models',
    presetId: 'kill_brick',
    color: '#ff2e2e',
    material: 'Neon',
    behavior: 'KillBrick',
    size: [4, 4, 4],
    author: '@StudioCore',
    rating: '94%',
    uses: '310k',
    essential: true,
    previewBg: 'linear-gradient(135deg, #380b0b, #8a1616)',
    glyph: 'lava',
  },
  {
    id: 'asset_jumppad',
    name: 'Jump Pad Verde',
    category: 'Obby',
    storeType: 'Models',
    presetId: 'jump_pad',
    color: '#5eff4a',
    material: 'Neon',
    behavior: 'JumpPad',
    size: [4, 4, 4],
    author: '@ParkourBR',
    rating: '97%',
    uses: '112k',
    trending: true,
    previewBg: 'linear-gradient(135deg, #0e2e14, #1e6e2b)',
    glyph: 'jump',
  },
  {
    id: 'asset_speedpad',
    name: 'Speed Pad Turbo',
    category: 'Obby',
    storeType: 'Models',
    presetId: 'speed_pad',
    color: '#ffbe0b',
    material: 'Neon',
    behavior: 'SpeedPad',
    size: [4, 4, 4],
    author: '@RaceBuilder',
    rating: '96%',
    uses: '76k',
    previewBg: 'linear-gradient(135deg, #332507, #80590c)',
    glyph: 'speed',
  },
  {
    id: 'asset_sports_car',
    name: 'Carro Esportivo',
    category: 'Vehicle',
    storeType: 'Models',
    presetId: 'sports_car',
    color: '#e33b3b',
    material: 'SmoothPlastic',
    size: [4, 4, 4],
    author: '@AutoRbx',
    rating: '98%',
    uses: '215k',
    trending: true,
    essential: true,
    previewBg: 'linear-gradient(135deg, #361212, #781f1f)',
    glyph: 'car',
  },
  {
    id: 'asset_truck',
    name: 'Caminhão Urbano',
    category: 'Vehicle',
    storeType: 'Models',
    presetId: 'truck',
    color: '#2e6bd1',
    material: 'Metal',
    size: [4, 4, 4],
    author: '@CityPacks',
    rating: '93%',
    uses: '64k',
    previewBg: 'linear-gradient(135deg, #102342, #1d4485)',
    glyph: 'truck',
  },
  {
    id: 'asset_modern_house',
    name: 'Casa Moderna',
    category: 'Structure',
    storeType: 'Models',
    presetId: 'modern_house',
    color: '#eef1f5',
    material: 'SmoothPlastic',
    size: [4, 4, 4],
    author: '@ArchBlox',
    rating: '98%',
    uses: '176k',
    trending: true,
    essential: true,
    previewBg: 'linear-gradient(135deg, #252c36, #4c5b6e)',
    glyph: 'house',
  },
  {
    id: 'asset_medieval_house',
    name: 'Casa Medieval',
    category: 'Structure',
    storeType: 'Models',
    presetId: 'medieval_house',
    color: '#e3d5bc',
    material: 'WoodPlanks',
    size: [4, 4, 4],
    author: '@KingdomKit',
    rating: '97%',
    uses: '94k',
    previewBg: 'linear-gradient(135deg, #302216, #66452a)',
    glyph: 'house',
  },
  {
    id: 'asset_castle_tower',
    name: 'Torre de Castelo',
    category: 'Structure',
    storeType: 'Models',
    presetId: 'castle_tower',
    color: '#8d9096',
    material: 'Cobblestone',
    size: [4, 4, 4],
    author: '@KingdomKit',
    rating: '96%',
    uses: '88k',
    previewBg: 'linear-gradient(135deg, #232833, #43526e)',
    glyph: 'tower',
  },
  {
    id: 'asset_road',
    name: 'Trecho de Estrada',
    category: 'Structure',
    storeType: 'Models',
    presetId: 'road_segment',
    color: '#383c42',
    material: 'Concrete',
    size: [4, 4, 4],
    author: '@CityPacks',
    rating: '95%',
    uses: '150k',
    essential: true,
    previewBg: 'linear-gradient(135deg, #1f2126, #3d414a)',
    glyph: 'road',
  },
  {
    id: 'asset_bridge',
    name: 'Ponte de Madeira',
    category: 'Structure',
    storeType: 'Models',
    presetId: 'wooden_bridge',
    color: '#9e6b3f',
    material: 'WoodPlanks',
    size: [4, 4, 4],
    author: '@VillageArt',
    rating: '94%',
    uses: '52k',
    previewBg: 'linear-gradient(135deg, #2e1e11, #613d20)',
    glyph: 'bridge',
  },
  {
    id: 'asset_stall',
    name: 'Barraca de Loja',
    category: 'Furniture',
    storeType: 'Models',
    presetId: 'shop_stall',
    color: '#e33b3b',
    material: 'WoodPlanks',
    size: [4, 4, 4],
    author: '@TycoonBR',
    rating: '95%',
    uses: '61k',
    previewBg: 'linear-gradient(135deg, #361919, #692828)',
    glyph: 'shop',
  },
  {
    id: 'asset_fountain',
    name: 'Fonte da Praça',
    category: 'Landscape',
    storeType: 'Models',
    presetId: 'fountain',
    color: '#3ab0ff',
    material: 'Concrete',
    size: [4, 4, 4],
    author: '@CityPacks',
    rating: '96%',
    uses: '49k',
    previewBg: 'linear-gradient(135deg, #142a38, #245778)',
    glyph: 'fountain',
  },
  {
    id: 'asset_pine',
    name: 'Pinheiro',
    category: 'Landscape',
    storeType: 'MeshParts',
    presetId: 'pine_tree',
    color: '#265c32',
    material: 'Grass',
    size: [4, 4, 4],
    author: '@NaturePack',
    rating: '97%',
    uses: '190k',
    essential: true,
    previewBg: 'linear-gradient(135deg, #102616, #1f542c)',
    glyph: 'tree',
  },
  {
    id: 'asset_snow_pine',
    name: 'Pinheiro Nevado',
    category: 'Landscape',
    storeType: 'MeshParts',
    presetId: 'snowy_pine',
    color: '#e8f2f8',
    material: 'Grass',
    size: [4, 4, 4],
    author: '@NaturePack',
    rating: '96%',
    uses: '73k',
    previewBg: 'linear-gradient(135deg, #1e2d3b, #4c6c85)',
    glyph: 'tree',
  },
  {
    id: 'asset_palm',
    name: 'Palmeira Tropical',
    category: 'Landscape',
    storeType: 'MeshParts',
    presetId: 'palm_tree',
    color: '#489e3c',
    material: 'Grass',
    size: [4, 4, 4],
    author: '@IslandDev',
    rating: '98%',
    uses: '128k',
    previewBg: 'linear-gradient(135deg, #123326, #286e42)',
    glyph: 'palm',
  },
  {
    id: 'asset_oak',
    name: 'Árvore Carvalho',
    category: 'Landscape',
    storeType: 'Models',
    presetId: 'oak_tree',
    color: '#3c8f3b',
    material: 'Grass',
    size: [4, 4, 4],
    author: '@NaturePack',
    rating: '95%',
    uses: '140k',
    previewBg: 'linear-gradient(135deg, #152b13, #2b5c26)',
    glyph: 'tree',
  },
  {
    id: 'asset_boulder',
    name: 'Pedra / Rocha',
    category: 'Landscape',
    storeType: 'MeshParts',
    presetId: 'boulder_rock',
    color: '#787a7d',
    material: 'Granite',
    size: [4, 4, 4],
    author: '@NaturePack',
    rating: '92%',
    uses: '82k',
    previewBg: 'linear-gradient(135deg, #252629, #494c52)',
    glyph: 'rock',
  },
  {
    id: 'asset_lamp',
    name: 'Poste de Luz',
    category: 'Light',
    storeType: 'Models',
    presetId: 'street_lamp',
    color: '#fff3b8',
    material: 'Metal',
    size: [4, 4, 4],
    author: '@CityPacks',
    rating: '97%',
    uses: '162k',
    essential: true,
    previewBg: 'linear-gradient(135deg, #292412, #5c4f1f)',
    glyph: 'lamp',
  },
  {
    id: 'asset_lantern',
    name: 'Lanterna Quente',
    category: 'Light',
    storeType: 'Models',
    presetId: 'lantern',
    color: '#ffcf6e',
    material: 'Neon',
    size: [4, 4, 4],
    author: '@VillageArt',
    rating: '96%',
    uses: '71k',
    previewBg: 'linear-gradient(135deg, #30210c, #6e4816)',
    glyph: 'lamp',
  },
  {
    id: 'asset_campfire',
    name: 'Fogueira',
    category: 'Light',
    storeType: 'Models',
    presetId: 'campfire',
    color: '#ff6b1a',
    material: 'Neon',
    size: [4, 4, 4],
    author: '@SurvivalKit',
    rating: '98%',
    uses: '118k',
    previewBg: 'linear-gradient(135deg, #33160a, #7a2e0e)',
    glyph: 'fire',
  },
  {
    id: 'asset_traffic',
    name: 'Semáforo',
    category: 'Tech',
    storeType: 'Models',
    presetId: 'traffic_light',
    color: '#ffcc00',
    material: 'Metal',
    size: [4, 4, 4],
    author: '@CityPacks',
    rating: '94%',
    uses: '58k',
    previewBg: 'linear-gradient(135deg, #1f2229, #3c424d)',
    glyph: 'traffic',
  },
  {
    id: 'asset_chest',
    name: 'Baú do Tesouro',
    category: 'Furniture',
    storeType: 'Models',
    presetId: 'treasure_chest',
    color: '#ffd747',
    material: 'WoodPlanks',
    behavior: 'Coin',
    size: [4, 4, 4],
    author: '@PirateStudio',
    rating: '99%',
    uses: '134k',
    trending: true,
    previewBg: 'linear-gradient(135deg, #33220c, #704914)',
    glyph: 'chest',
  },
  {
    id: 'asset_table',
    name: 'Mesa de Piquenique',
    category: 'Furniture',
    storeType: 'Models',
    presetId: 'picnic_table',
    color: '#a36e3e',
    material: 'WoodPlanks',
    size: [4, 4, 4],
    author: '@ParkPack',
    rating: '93%',
    uses: '45k',
    previewBg: 'linear-gradient(135deg, #2b1d12, #573a22)',
    glyph: 'table',
  },
  {
    id: 'asset_barrel',
    name: 'Barril Explosivo',
    category: 'Tech',
    storeType: 'Models',
    presetId: 'exploding_barrel',
    color: '#c92a2a',
    material: 'Metal',
    behavior: 'KillBrick',
    size: [4, 4, 4],
    author: '@ActionDev',
    rating: '95%',
    uses: '92k',
    previewBg: 'linear-gradient(135deg, #331010, #731d1d)',
    glyph: 'barrel',
  },
  {
    id: 'asset_portal',
    name: 'Portal Mágico',
    category: 'Tech',
    storeType: 'Models',
    presetId: 'magic_portal',
    color: '#8f44ff',
    material: 'Neon',
    behavior: 'Portal',
    size: [4, 4, 4],
    author: '@FXWizard',
    rating: '98%',
    uses: '104k',
    trending: true,
    previewBg: 'linear-gradient(135deg, #1f1038, #4d228f)',
    glyph: 'portal',
  },
  {
    id: 'asset_dummy_r15',
    name: 'Dummy R15 (NPC)',
    category: 'Character',
    storeType: 'Models',
    presetId: 'dummy_r15',
    color: '#00a2ff',
    material: 'SmoothPlastic',
    size: [4, 4, 4],
    author: '@RigBuilder',
    rating: '99%',
    uses: '410k',
    essential: true,
    previewBg: 'linear-gradient(135deg, #12263b, #1d4d80)',
    glyph: 'avatar',
  },
  {
    id: 'asset_soldier_r6',
    name: 'Soldado R6 (NPC)',
    category: 'Character',
    storeType: 'Models',
    presetId: 'soldier_r6',
    color: '#4a5d3f',
    material: 'SmoothPlastic',
    size: [4, 4, 4],
    author: '@RigBuilder',
    rating: '96%',
    uses: '154k',
    previewBg: 'linear-gradient(135deg, #1c2617, #3b4f31)',
    glyph: 'avatar',
  },
];

export interface StoreAudio {
  id: string;
  name: string;
  preset: SoundPresetId;
  duration: string;
  genre: string;
}

export const STORE_AUDIO_ITEMS: StoreAudio[] = [
  { id: 'aud_coin', name: 'Coleta de Moeda', preset: 'coin', duration: '0:01', genre: 'SFX' },
  { id: 'aud_jump', name: 'Pulo Arcade', preset: 'jump', duration: '0:01', genre: 'SFX' },
  { id: 'aud_checkpoint', name: 'Checkpoint Alcançado', preset: 'checkpoint', duration: '0:01', genre: 'SFX' },
  { id: 'aud_bounce', name: 'Mola / Jump Pad', preset: 'bounce', duration: '0:01', genre: 'SFX' },
  { id: 'aud_sword', name: 'Corte de Espada', preset: 'sword', duration: '0:01', genre: 'Combate' },
  { id: 'aud_laser', name: 'Disparo Laser', preset: 'laser', duration: '0:01', genre: 'Sci-Fi' },
  { id: 'aud_portal', name: 'Teleporte Portal', preset: 'portal', duration: '0:01', genre: 'Magia' },
  { id: 'aud_hurt', name: 'Dano / Lava', preset: 'hurt', duration: '0:01', genre: 'SFX' },
  { id: 'aud_victory', name: 'Fanfarra de Vitória', preset: 'victory', duration: '0:02', genre: 'UI' },
  { id: 'aud_wind', name: 'Brisa Suave', preset: 'ambient_wind', duration: '0:02', genre: 'Ambiente' },
];

export interface PluginDef {
  id: string;
  name: string;
  author: string;
  description: string;
  price: string;
  accent: string;
  action: 'scatter_trees' | 'build_road' | 'atmos_sunset' | 'atmos_night' | 'atmos_day' | 'spawn_npc_squad' | 'build_obby_row' | 'build_house_block';
}

export const STUDIO_PLUGINS: PluginDef[] = [
  {
    id: 'plg_trees',
    name: 'Tree Scatter',
    author: '@NatureTools',
    description: 'Espalha 6 árvores variadas automaticamente pelo mapa.',
    price: 'GRÁTIS',
    accent: '#2ea043',
    action: 'scatter_trees',
  },
  {
    id: 'plg_road',
    name: 'Road Creator',
    author: '@CityDev',
    description: 'Gera uma avenida reta com postes de luz alinhados.',
    price: 'GRÁTIS',
    accent: '#3b82f6',
    action: 'build_road',
  },
  {
    id: 'plg_atmos_sunset',
    name: 'Atmos — Pôr do Sol',
    author: '@LightingPro',
    description: 'Aplica iluminação dourada de pôr do sol e neblina quente.',
    price: 'GRÁTIS',
    accent: '#f97316',
    action: 'atmos_sunset',
  },
  {
    id: 'plg_atmos_night',
    name: 'Future Lighting Night',
    author: '@LightingPro',
    description: 'Céu estrelado noturno com contraste dramático para neon.',
    price: 'GRÁTIS',
    accent: '#6366f1',
    action: 'atmos_night',
  },
  {
    id: 'plg_atmos_day',
    name: 'Classic Roblox Sky',
    author: '@StudioCore',
    description: 'Restaura o céu azul clássico com sombras suaves.',
    price: 'GRÁTIS',
    accent: '#00a2ff',
    action: 'atmos_day',
  },
  {
    id: 'plg_rig',
    name: 'RigRush Studio',
    author: '@AvatarLab',
    description: 'Insere um esquadrão com Dummy R15 e Soldado R6 prontos.',
    price: 'GRÁTIS',
    accent: '#8b5cf6',
    action: 'spawn_npc_squad',
  },
  {
    id: 'plg_obby',
    name: 'Obby Generator',
    author: '@ParkourBR',
    description: 'Cria uma sequência de 5 plataformas, moeda e checkpoint.',
    price: 'GRÁTIS',
    accent: '#eab308',
    action: 'build_obby_row',
  },
  {
    id: 'plg_town',
    name: 'Quick Village Kit',
    author: '@ArchBlox',
    description: 'Monta uma mini praça com casa, fonte e postes.',
    price: 'GRÁTIS',
    accent: '#ec4899',
    action: 'build_house_block',
  },
];

export interface ScriptTemplate {
  id: string;
  name: string;
  type: 'Script' | 'LocalScript';
  description: string;
  source: string;
}

export const SCRIPT_TEMPLATES: ScriptTemplate[] = [
  {
    id: 'tpl_killbrick',
    name: 'KillBrick.lua',
    type: 'Script',
    description: 'Elimina o jogador ao encostar na peça.',
    source: `-- Script: KillBrick
-- Ao tocar na peça, o Humanoid volta ao Spawn
local part = script.Parent

part.Touched:Connect(function(hit)
\tlocal character = hit.Parent
\tlocal humanoid = character:FindFirstChildOfClass("Humanoid")
\tif humanoid then
\t\thumanoid.Health = 0
\t\tprint(character.Name .. " tocou em um KillBrick!")
\tend
end)
`,
  },
  {
    id: 'tpl_coin',
    name: 'CoinCollector.lua',
    type: 'Script',
    description: 'Gira a moeda e soma +10 em leaderstats.',
    source: `-- Script: Sistema de Moedas
local coin = script.Parent
local debounce = false

coin.Touched:Connect(function(hit)
\tif debounce then return end
\tlocal player = game.Players:GetPlayerFromCharacter(hit.Parent)
\tif player then
\t\tdebounce = true
\t\tlocal stats = player:FindFirstChild("leaderstats")
\t\tif stats and stats:FindFirstChild("Moedas") then
\t\t\tstats.Moedas.Value += 10
\t\tend
\t\tprint("+10 moedas coletadas por " .. player.Name)
\t\tcoin:Destroy()
\tend
end)
`,
  },
  {
    id: 'tpl_leaderstats',
    name: 'Leaderstats.lua',
    type: 'Script',
    description: 'Cria placar de Moedas e Fase ao entrar.',
    source: `-- ServerScriptService/Leaderstats
game.Players.PlayerAdded:Connect(function(player)
\tlocal leaderstats = Instance.new("Folder")
\tleaderstats.Name = "leaderstats"
\tleaderstats.Parent = player

\tlocal coins = Instance.new("IntValue")
\tcoins.Name = "Moedas"
\tcoins.Value = 0
\tcoins.Parent = leaderstats

\tlocal stage = Instance.new("IntValue")
\tstage.Name = "Fase"
\tstage.Value = 1
\tstage.Parent = leaderstats

\tprint("Placar criado para " .. player.Name)
end)
`,
  },
  {
    id: 'tpl_jumppad',
    name: 'JumpPad.lua',
    type: 'Script',
    description: 'Lança o personagem bem alto ao pisar.',
    source: `-- Script: Trampolim / Jump Pad
local pad = script.Parent

pad.Touched:Connect(function(hit)
\tlocal hrp = hit.Parent:FindFirstChild("HumanoidRootPart")
\tif hrp then
\t\thrp.AssemblyLinearVelocity = Vector3.new(0, 75, 0)
\tend
end)
`,
  },
  {
    id: 'tpl_daynight',
    name: 'DayNightCycle.lua',
    type: 'Script',
    description: 'Ciclo dinâmico de dia e noite em Lighting.',
    source: `-- Script: Ciclo Dia e Noite
local Lighting = game:GetService("Lighting")

task.spawn(function()
\twhile true do
\t\tLighting.ClockTime = (Lighting.ClockTime + 0.05) % 24
\t\ttask.wait(0.1)
\tend
end)
`,
  },
  {
    id: 'tpl_speed',
    name: 'SpeedPad.lua',
    type: 'LocalScript',
    description: 'Aumenta WalkSpeed temporariamente.',
    source: `-- LocalScript: Speed Pad Turbo
local pad = script.Parent
pad.Touched:Connect(function(hit)
\tlocal humanoid = hit.Parent:FindFirstChildOfClass("Humanoid")
\tif humanoid then
\t\thumanoid.WalkSpeed = 38
\t\ttask.wait(3)
\t\thumanoid.WalkSpeed = 16
\tend
end)
`,
  },
];
