import { createFlatTerrain, generateHillsTerrain } from '../engine/terrain';
import { LightingSettings, SceneNode, StudioProject, TerrainConfig } from '../types/studio';

export interface PlaceTemplate {
  id: string;
  name: string;
  description: string;
  category: 'all' | 'theme' | 'gameplay';
  accent: string;
  previewBg: string;
  build: () => { nodes: SceneNode[]; lighting: LightingSettings; terrain: TerrainConfig };
}

export function createBaseServices(): SceneNode[] {
  const mk = (
    id: string,
    name: string,
    className: SceneNode['className'],
  ): SceneNode => ({
    id,
    name,
    className,
    parentId: null,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    size: [4, 1, 4],
    color: '#a3a2a5',
    material: 'Plastic',
    transparency: 0,
    reflectance: 0,
    castShadow: true,
    anchored: true,
    canCollide: true,
    locked: false,
    visible: true,
    isService: true,
    archivable: true,
  });

  return [
    mk('svc_workspace', 'Workspace', 'Workspace'),
    { ...mk('obj_camera', 'Camera', 'Camera'), parentId: 'svc_workspace', isService: true },
    { ...mk('obj_terrain', 'Terrain', 'Terrain'), parentId: 'svc_workspace', isService: true },
    mk('svc_players', 'Players', 'Players'),
    mk('svc_lighting', 'Lighting', 'Lighting'),
    mk('svc_materials', 'MaterialService', 'MaterialService'),
    mk('svc_repfirst', 'ReplicatedFirst', 'ReplicatedFirst'),
    mk('svc_repstorage', 'ReplicatedStorage', 'ReplicatedStorage'),
    mk('svc_serverscript', 'ServerScriptService', 'ServerScriptService'),
    mk('svc_serverstorage', 'ServerStorage', 'ServerStorage'),
    mk('svc_startergui', 'StarterGui', 'StarterGui'),
    mk('svc_starterpack', 'StarterPack', 'StarterPack'),
    mk('svc_starterplayer', 'StarterPlayer', 'StarterPlayer'),
    mk('svc_teams', 'Teams', 'Teams'),
    mk('svc_sound', 'SoundService', 'SoundService'),
    mk('svc_textchat', 'TextChatService', 'TextChatService'),
  ];
}

function makePart(
  id: string,
  name: string,
  position: [number, number, number],
  size: [number, number, number],
  color: string,
  material: SceneNode['material'] = 'Plastic',
  extra: Partial<SceneNode> = {},
): SceneNode {
  return {
    id,
    name,
    className: 'Part',
    parentId: 'svc_workspace',
    position,
    rotation: [0, 0, 0],
    size,
    color,
    material,
    shape: 'Block',
    transparency: 0,
    reflectance: 0,
    castShadow: true,
    anchored: true,
    canCollide: true,
    locked: false,
    visible: true,
    behavior: 'None',
    ...extra,
  };
}

function makeModel(
  id: string,
  name: string,
  presetId: NonNullable<SceneNode['presetId']>,
  position: [number, number, number],
  color = '#ffffff',
  extra: Partial<SceneNode> = {},
): SceneNode {
  return {
    id,
    name,
    className: 'Model',
    parentId: 'svc_workspace',
    position,
    rotation: [0, 0, 0],
    size: [4, 4, 4],
    color,
    material: 'SmoothPlastic',
    transparency: 0,
    reflectance: 0,
    castShadow: true,
    anchored: true,
    canCollide: true,
    locked: false,
    visible: true,
    presetId,
    behavior: 'None',
    ...extra,
  };
}

function makeDefaultLighting(overrides: Partial<LightingSettings> = {}): LightingSettings {
  return {
    clockTime: 14,
    brightness: 2.0,
    exposure: 1.08,
    ambientColor: '#7a8a9e',
    outdoorAmbient: '#9ab0c7',
    fogEnabled: true,
    fogColor: '#c9e8fb',
    fogStart: 320,
    fogEnd: 980,
    globalShadows: true,
    technology: 'ShadowMap',
    skyPreset: 'day',
    ...overrides,
  };
}

function makeStarterHud(): SceneNode[] {
  return [
    {
      id: 'gui_screen',
      name: 'MainHud',
      className: 'ScreenGui',
      parentId: 'svc_startergui',
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      size: [1, 1, 1],
      color: '#ffffff',
      material: 'Plastic',
      transparency: 0,
      reflectance: 0,
      castShadow: false,
      anchored: true,
      canCollide: false,
      locked: false,
      visible: true,
    },
    {
      id: 'gui_title',
      name: 'TitleLabel',
      className: 'TextLabel',
      parentId: 'gui_screen',
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      size: [1, 1, 1],
      color: '#ffffff',
      material: 'Plastic',
      transparency: 0,
      reflectance: 0,
      castShadow: false,
      anchored: true,
      canCollide: false,
      locked: false,
      visible: true,
      guiText: 'Bem-vindo ao meu jogo!',
      guiBgColor: '#1b1d21',
      guiTextColor: '#ffffff',
      guiBgTransparency: 0.35,
      guiPos: [50, 8],
      guiSize: [240, 38],
      guiFontSize: 14,
      guiRadius: 8,
    },
  ];
}

function makeDefaultScript(): SceneNode {
  return {
    id: 'scr_leaderstats',
    name: 'Leaderstats',
    className: 'Script',
    parentId: 'svc_serverscript',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    size: [1, 1, 1],
    color: '#ffffff',
    material: 'Plastic',
    transparency: 0,
    reflectance: 0,
    castShadow: false,
    anchored: true,
    canCollide: false,
    locked: false,
    visible: true,
    enabled: true,
    source: `-- ServerScriptService/Leaderstats
game.Players.PlayerAdded:Connect(function(player)
\tlocal leaderstats = Instance.new("Folder")
\tleaderstats.Name = "leaderstats"
\tleaderstats.Parent = player

\tlocal moedas = Instance.new("IntValue")
\tmoedas.Name = "Moedas"
\tmoedas.Value = 0
\tmoedas.Parent = leaderstats
\tprint("Jogador conectado:", player.Name)
end)
`,
  };
}

export const PLACE_TEMPLATES: PlaceTemplate[] = [
  {
    id: 'baseplate',
    name: 'Baseplate',
    description: 'Chão inicial em branco com grade quadriculada e SpawnLocation pronto para construir do zero.',
    category: 'all',
    accent: '#00a2ff',
    previewBg: 'linear-gradient(180deg, #6bb6ec 0%, #c8e8fa 50%, #5e6063 51%, #494a4d 100%)',
    build: () => ({
      nodes: [
        ...createBaseServices(),
        makePart('obj_baseplate', 'Baseplate', [0, -1, 0], [512, 2, 512], '#636365', 'Plastic', { locked: true }),
        makePart('obj_spawn', 'SpawnLocation', [0, 0.3, 0], [10, 0.6, 10], '#d4d6d9', 'SmoothPlastic', {
          className: 'SpawnLocation',
        }),
        makeDefaultScript(),
        ...makeStarterHud(),
      ],
      lighting: makeDefaultLighting(),
      terrain: createFlatTerrain(),
    }),
  },
  {
    id: 'obby',
    name: 'Obby Colorido',
    description: 'Pista de obstáculos pronta com lava, jump pad, moedas e checkpoints.',
    category: 'gameplay',
    accent: '#f05ba8',
    previewBg: 'linear-gradient(180deg, #4398e6 0%, #a8d8fa 55%, #f05ba8 75%, #00a2ff 100%)',
    build: () => ({
      nodes: [
        ...createBaseServices(),
        makePart('obj_base_start', 'Plataforma Início', [0, -0.5, 14], [24, 1, 20], '#4b5563', 'Concrete'),
        makePart('obj_spawn', 'SpawnLocation', [0, 0.25, 18], [10, 0.5, 10], '#d4d8de', 'SmoothPlastic', {
          className: 'SpawnLocation',
        }),
        makePart('obb_1', 'Degrau 1', [0, 1.5, 1], [10, 1, 5], '#f43f5e', 'Plastic'),
        makePart('obb_2', 'Degrau 2', [0, 3, -7], [8, 1, 5], '#fb923c', 'Plastic'),
        makePart('obb_3', 'Degrau 3', [0, 4.5, -15], [8, 1, 5], '#facc15', 'Plastic'),
        makeModel('obb_coin1', 'Moeda 1', 'coin_model', [0, 5.1, -15], '#ffd23f', { behavior: 'Coin' }),
        makePart('obb_kill1', 'Faixa Lava', [0, 4.9, -24], [14, 0.6, 4], '#ff2e2e', 'Neon', { behavior: 'KillBrick' }),
        makePart('obb_plate_mid', 'Ilha Checkpoint', [0, 4.5, -34], [18, 1, 14], '#e2e8f0', 'SmoothPlastic'),
        makeModel('obb_cp1', 'Checkpoint 1', 'checkpoint_pad', [0, 5.0, -34], '#00a2ff', { behavior: 'Checkpoint' }),
        makeModel('obb_jp1', 'Jump Pad', 'jump_pad', [0, 5.0, -40], '#5eff4a', { behavior: 'JumpPad' }),
        makePart('obb_high', 'Plataforma Alta', [0, 12, -52], [18, 1, 12], '#38bdf8', 'SmoothPlastic'),
        makeModel('obb_coin2', 'Moeda 2', 'coin_model', [-4, 12.6, -52], '#ffd23f', { behavior: 'Coin' }),
        makeModel('obb_coin3', 'Moeda 3', 'coin_model', [4, 12.6, -52], '#ffd23f', { behavior: 'Coin' }),
        makeModel('obb_portal', 'Portal Vitória', 'magic_portal', [0, 12.5, -56], '#8f44ff', { behavior: 'Portal' }),
        makeDefaultScript(),
        ...makeStarterHud(),
      ],
      lighting: makeDefaultLighting({ skyPreset: 'day' }),
      terrain: createFlatTerrain(),
    }),
  },
  {
    id: 'city',
    name: 'Cidade Moderna',
    description: 'Avenida com carros, semáforos, postes, casa moderna e prédios.',
    category: 'theme',
    accent: '#3b82f6',
    previewBg: 'linear-gradient(180deg, #2d3e66 0%, #f08a5d 56%, #333740 57%, #1e2024 100%)',
    build: () => ({
      nodes: [
        ...createBaseServices(),
        makePart('city_ground', 'Baseplate', [0, -1, 0], [180, 2, 180], '#525760', 'Concrete', { locked: true }),
        makePart('obj_spawn', 'SpawnLocation', [-14, 0.25, 16], [8, 0.5, 8], '#d4d8de', 'SmoothPlastic', {
          className: 'SpawnLocation',
        }),
        makeModel('rd_1', 'Estrada 1', 'road_segment', [0, 0, -22], '#383c42'),
        makeModel('rd_2', 'Estrada 2', 'road_segment', [0, 0, 0], '#383c42'),
        makeModel('rd_3', 'Estrada 3', 'road_segment', [0, 0, 22], '#383c42'),
        makeModel('city_car1', 'Carro Esportivo', 'sports_car', [-3, 0.25, 4], '#e33b3b'),
        makeModel('city_truck1', 'Caminhão', 'truck', [3.2, 0.25, -14], '#2e6bd1'),
        makeModel('city_house', 'Casa Moderna', 'modern_house', [-20, 0, -6], '#eef1f5'),
        makeModel('city_lamp1', 'Poste 1', 'street_lamp', [-8.5, 0, 10], '#fff3b8', { rotation: [0, 90, 0] }),
        makeModel('city_lamp2', 'Poste 2', 'street_lamp', [8.5, 0, -8], '#fff3b8', { rotation: [0, -90, 0] }),
        makeModel('city_tf', 'Semáforo', 'traffic_light', [8.2, 0, 14], '#ffcc00'),
        makePart('city_bld1', 'Prédio Comercial A', [24, 16, -12], [20, 32, 22], '#c45b43', 'Brick'),
        makePart('city_bld2', 'Prédio Comercial B', [24, 21, 18], [22, 42, 20], '#3b5273', 'Glass', { transparency: 0.15 }),
        makeModel('city_fountain', 'Fonte Praça', 'fountain', [-22, 0, 18], '#3ab0ff'),
        makeModel('city_tree1', 'Árvore 1', 'oak_tree', [-12, 0, -24], '#3c8f3b'),
        makeModel('city_tree2', 'Árvore 2', 'oak_tree', [14, 0, -30], '#3c8f3b'),
        makeModel('city_npc', 'Cidadão R15', 'dummy_r15', [-10, 0, 4], '#e33b3b'),
        makeDefaultScript(),
        ...makeStarterHud(),
      ],
      lighting: makeDefaultLighting({ skyPreset: 'sunset', clockTime: 17.5, fogColor: '#c98878', fogStart: 100, fogEnd: 290 }),
      terrain: createFlatTerrain(),
    }),
  },
  {
    id: 'village',
    name: 'Vila Medieval',
    description: 'Casas de madeira, ponte, fogueira, barraca de loja e floresta.',
    category: 'theme',
    accent: '#2ea043',
    previewBg: 'linear-gradient(180deg, #5da9e9 0%, #b8e0fa 52%, #4e9947 53%, #2f612b 100%)',
    build: () => ({
      nodes: [
        ...createBaseServices(),
        makePart('vil_ground', 'Baseplate', [0, -1, 0], [180, 2, 180], '#4d8c42', 'Grass', { locked: true }),
        makePart('vil_path', 'Estrada Pedra', [0, 0.08, 0], [12, 0.16, 70], '#807e7a', 'Cobblestone'),
        makePart('obj_spawn', 'SpawnLocation', [0, 0.35, 18], [8, 0.5, 8], '#d4d8de', 'SmoothPlastic', {
          className: 'SpawnLocation',
        }),
        makeModel('vil_h1', 'Casa Medieval A', 'medieval_house', [-18, 0, 0], '#e3d5bc', { rotation: [0, 90, 0] }),
        makeModel('vil_h2', 'Casa Medieval B', 'medieval_house', [18, 0, -6], '#e3d5bc', { rotation: [0, -90, 0] }),
        makeModel('vil_stall', 'Mercadinho', 'shop_stall', [-15, 0, -18], '#e33b3b', { rotation: [0, 45, 0] }),
        makeModel('vil_fire', 'Fogueira Central', 'campfire', [12, 0, 12], '#ff6b1a'),
        makeModel('vil_tbl', 'Mesa Piquenique', 'picnic_table', [18, 0, 16], '#a36e3e'),
        makeModel('vil_chest', 'Baú Tesouro', 'treasure_chest', [-22, 0, 12], '#ffd747', { behavior: 'Coin' }),
        makeModel('vil_t1', 'Pinheiro 1', 'pine_tree', [-26, 0, -24], '#265c32'),
        makeModel('vil_t2', 'Pinheiro 2', 'pine_tree', [28, 0, -24], '#265c32'),
        makeModel('vil_t3', 'Carvalho 1', 'oak_tree', [26, 0, 8], '#3c8f3b'),
        makeModel('vil_t4', 'Carvalho 2', 'oak_tree', [-28, 0, 20], '#3c8f3b'),
        makeModel('vil_lantern1', 'Lanterna', 'lantern', [-8, 0, 8], '#ffcf6e'),
        makeModel('vil_lantern2', 'Lanterna 2', 'lantern', [8, 0, -8], '#ffcf6e'),
        makeDefaultScript(),
        ...makeStarterHud(),
      ],
      lighting: makeDefaultLighting(),
      terrain: createFlatTerrain(),
    }),
  },
  {
    id: 'castle',
    name: 'Castelo Real',
    description: 'Torres medievais, muralhas, bandeiras, ponte e espada lendária.',
    category: 'theme',
    accent: '#8b46ff',
    previewBg: 'linear-gradient(180deg, #4b6e9c 0%, #9ab4d1 55%, #5c6069 56%, #343840 100%)',
    build: () => ({
      nodes: [
        ...createBaseServices(),
        makePart('cas_ground', 'Baseplate', [0, -1, 0], [180, 2, 180], '#477a3f', 'Grass', { locked: true }),
        makePart('obj_spawn', 'SpawnLocation', [0, 0.25, 24], [8, 0.5, 8], '#d4d8de', 'SmoothPlastic', {
          className: 'SpawnLocation',
        }),
        makeModel('cas_bridge', 'Ponte Principal', 'wooden_bridge', [0, 0, 14], '#9e6b3f', { rotation: [0, 90, 0] }),
        makeModel('cas_tw1', 'Torre Noroeste', 'castle_tower', [-18, 0, -18], '#8d9096'),
        makeModel('cas_tw2', 'Torre Nordeste', 'castle_tower', [18, 0, -18], '#8d9096'),
        makeModel('cas_tw3', 'Torre Sudoeste', 'castle_tower', [-18, 0, 6], '#8d9096'),
        makeModel('cas_tw4', 'Torre Sudeste', 'castle_tower', [18, 0, 6], '#8d9096'),
        makePart('cas_w1', 'Muralha Norte', [0, 5, -18], [32, 10, 3], '#7f838a', 'Cobblestone'),
        makePart('cas_w2', 'Muralha Oeste', [-18, 5, -6], [3, 10, 24], '#7f838a', 'Cobblestone'),
        makePart('cas_w3', 'Muralha Leste', [18, 5, -6], [3, 10, 24], '#7f838a', 'Cobblestone'),
        makePart('cas_w4', 'Muralha Sul Esq', [-10.5, 5, 6], [12, 10, 3], '#7f838a', 'Cobblestone'),
        makePart('cas_w5', 'Muralha Sul Dir', [10.5, 5, 6], [12, 10, 3], '#7f838a', 'Cobblestone'),
        makePart('cas_court', 'Pátio Pedra', [0, 0.12, -6], [34, 0.25, 22], '#94979e', 'Cobblestone'),
        makeModel('cas_fountain', 'Fonte Real', 'fountain', [0, 0.25, -6], '#3ab0ff'),
        makeModel('cas_sword', 'Espada de Fogo', 'fire_sword', [0, 0.25, -14], '#ff6a1a', { className: 'Tool' }),
        makeModel('cas_guard', 'Guarda Real', 'soldier_r6', [-6, 0.25, 10], '#4a5d3f'),
        makeModel('cas_flag', 'Bandeira', 'flag_banner', [10, 0.25, 14], '#c93838'),
        makeDefaultScript(),
        ...makeStarterHud(),
      ],
      lighting: makeDefaultLighting({ skyPreset: 'cloudy', clockTime: 15.5 }),
      terrain: createFlatTerrain(),
    }),
  },
  {
    id: 'racing',
    name: 'Pista de Corrida',
    description: 'Circuito de velocidade com turbos, carros e pórtico de largada.',
    category: 'gameplay',
    accent: '#ff7a29',
    previewBg: 'linear-gradient(180deg, #3c86d6 0%, #99c8f5 50%, #383c42 52%, #e33b3b 100%)',
    build: () => ({
      nodes: [
        ...createBaseServices(),
        makePart('rac_ground', 'Baseplate', [0, -1, 0], [200, 2, 200], '#4e8a42', 'Grass', { locked: true }),
        makePart('obj_spawn', 'SpawnLocation', [-10, 0.25, 24], [8, 0.5, 8], '#d4d8de', 'SmoothPlastic', {
          className: 'SpawnLocation',
        }),
        makeModel('rac_r1', 'Reta 1', 'road_segment', [0, 0, 22], '#383c42'),
        makeModel('rac_r2', 'Reta 2', 'road_segment', [0, 0, 0], '#383c42'),
        makeModel('rac_r3', 'Reta 3', 'road_segment', [0, 0, -22], '#383c42'),
        makeModel('rac_r4', 'Reta 4', 'road_segment', [0, 0, -44], '#383c42'),
        makeModel('rac_spd1', 'Turbo 1', 'speed_pad', [0, 0.2, -10], '#ffbe0b', { behavior: 'SpeedPad' }),
        makeModel('rac_spd2', 'Turbo 2', 'speed_pad', [0, 0.2, -32], '#ffbe0b', { behavior: 'SpeedPad' }),
        makePart('rac_arch_l', 'Pórtico Esq', [-8.5, 5, 12], [2, 10, 2], '#e33b3b', 'Metal'),
        makePart('rac_arch_r', 'Pórtico Dir', [8.5, 5, 12], [2, 10, 2], '#e33b3b', 'Metal'),
        makePart('rac_arch_t', 'Largada', [0, 9.5, 12], [19, 2.5, 2], '#1e2024', 'SmoothPlastic'),
        makeModel('rac_car1', 'Esportivo Vermelho', 'sports_car', [-3, 0.25, 18], '#e33b3b'),
        makeModel('rac_car2', 'Esportivo Azul', 'sports_car', [3, 0.25, 18], '#00a2ff'),
        makeModel('rac_coin', 'Moeda Bonus', 'coin_model', [0, 0.5, -48], '#ffd23f', { behavior: 'Coin' }),
        makeModel('rac_flag', 'Bandeira Chegada', 'flag_banner', [10, 0, -52], '#ffd23f'),
        makeDefaultScript(),
        ...makeStarterHud(),
      ],
      lighting: makeDefaultLighting(),
      terrain: createFlatTerrain(),
    }),
  },
  {
    id: 'pirate_island',
    name: 'Ilha Pirata',
    description: 'Terreno esculpido em ilha cercada de água, palmeiras e tesouro.',
    category: 'theme',
    accent: '#06b6d4',
    previewBg: 'linear-gradient(180deg, #3c9be6 0%, #8cd2f7 48%, #2ea8e6 50%, #d9c285 78%, #4d9440 100%)',
    build: () => {
      const terrain = generateHillsTerrain(160, 48, 8, true);
      return {
        nodes: [
          ...createBaseServices(),
          makePart('obj_spawn', 'SpawnLocation', [0, 2.8, 4], [8, 0.5, 8], '#d4d8de', 'SmoothPlastic', {
            className: 'SpawnLocation',
          }),
          makeModel('pir_palm1', 'Palmeira 1', 'palm_tree', [-12, 1.5, -8], '#489e3c'),
          makeModel('pir_palm2', 'Palmeira 2', 'palm_tree', [14, 1.4, -6], '#489e3c'),
          makeModel('pir_palm3', 'Palmeira 3', 'palm_tree', [4, 1.8, -16], '#489e3c'),
          makeModel('pir_chest', 'Baú do Tesouro', 'treasure_chest', [0, 2.2, -12], '#ffd747', { behavior: 'Coin' }),
          makeModel('pir_fire', 'Fogueira Praia', 'campfire', [8, 1.5, 8], '#ff6b1a'),
          makeModel('pir_rock', 'Pedra Costeira', 'boulder_rock', [-18, 0.4, 10], '#787a7d'),
          makeModel('pir_bridge', 'Píer de Madeira', 'wooden_bridge', [0, -0.4, 28], '#9e6b3f', { rotation: [0, 90, 0] }),
          makeDefaultScript(),
          ...makeStarterHud(),
        ],
        lighting: makeDefaultLighting({ fogColor: '#9fd6f5', fogEnd: 290 }),
        terrain,
      };
    },
  },
  {
    id: 'flat_terrain',
    name: 'Terreno Esculpido',
    description: 'Colinas suaves prontas para moldar e pintar com o Editor de Terreno.',
    category: 'all',
    accent: '#4e9947',
    previewBg: 'linear-gradient(180deg, #5da9e9 0%, #c2e2fa 50%, #4d9440 52%, #2e5e26 100%)',
    build: () => {
      const terrain = generateHillsTerrain(160, 48, 7, false);
      return {
        nodes: [
          ...createBaseServices(),
          makePart('obj_spawn', 'SpawnLocation', [0, 0.35, 0], [8, 0.5, 8], '#d4d8de', 'SmoothPlastic', {
            className: 'SpawnLocation',
          }),
          makeModel('ter_t1', 'Pinheiro Nevado', 'snowy_pine', [-22, 1.2, -20], '#e8f2f8'),
          makeModel('ter_t2', 'Pinheiro', 'pine_tree', [24, 1.0, -18], '#265c32'),
          makeModel('ter_t3', 'Carvalho', 'oak_tree', [-18, 0.5, 18], '#3c8f3b'),
          makeModel('ter_r1', 'Rocha', 'boulder_rock', [16, 0.5, 14], '#787a7d'),
          makeDefaultScript(),
          ...makeStarterHud(),
        ],
        lighting: makeDefaultLighting(),
        terrain,
      };
    },
  },
];

export function createProjectFromTemplate(templateId: string, name: string, ownerUsername: string): StudioProject {
  const tpl = PLACE_TEMPLATES.find((t) => t.id === templateId) ?? PLACE_TEMPLATES[0];
  const built = tpl.build();
  return {
    id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim() || `${tpl.name} — Place`,
    description: tpl.description,
    templateId: tpl.id,
    updatedAt: new Date().toISOString(),
    nodes: built.nodes,
    lighting: built.lighting,
    terrain: built.terrain,
    ownerUsername,
  };
}
