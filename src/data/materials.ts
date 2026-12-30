import { MaterialName, TerrainMaterial } from '../types/studio';

export interface MaterialDef {
  id: MaterialName;
  label: string;
  roughness: number;
  metalness: number;
  defaultColor: string;
  textureType?:
    | 'studs'
    | 'brick'
    | 'wood'
    | 'planks'
    | 'concrete'
    | 'granite'
    | 'diamond'
    | 'grass'
    | 'sand'
    | 'ice'
    | 'fabric'
    | 'cobble'
    | 'slate';
  emissive?: boolean;
  transparent?: boolean;
  defaultOpacity?: number;
  swatchGradient: string;
}

export const ROBLOX_MATERIALS: MaterialDef[] = [
  {
    id: 'Plastic',
    label: 'Plástico',
    roughness: 0.42,
    metalness: 0.02,
    defaultColor: '#a3a2a5',
    textureType: 'studs',
    swatchGradient: 'radial-gradient(circle at 32% 30%, #d4d7de, #777b85 68%, #474a52)',
  },
  {
    id: 'SmoothPlastic',
    label: 'Plástico Liso',
    roughness: 0.28,
    metalness: 0.05,
    defaultColor: '#4fa3ff',
    swatchGradient: 'radial-gradient(circle at 32% 28%, #8fd0ff, #2f7ad1 65%, #19447a)',
  },
  {
    id: 'Wood',
    label: 'Madeira',
    roughness: 0.78,
    metalness: 0.0,
    defaultColor: '#9c6b43',
    textureType: 'wood',
    swatchGradient: 'radial-gradient(circle at 32% 30%, #c89668, #8c5a32 65%, #4d2e17)',
  },
  {
    id: 'WoodPlanks',
    label: 'Tábuas',
    roughness: 0.74,
    metalness: 0.02,
    defaultColor: '#b38152',
    textureType: 'planks',
    swatchGradient: 'radial-gradient(circle at 30% 28%, #d7ab79, #966639 68%, #54361a)',
  },
  {
    id: 'Brick',
    label: 'Tijolo',
    roughness: 0.88,
    metalness: 0.0,
    defaultColor: '#a34b3b',
    textureType: 'brick',
    swatchGradient: 'radial-gradient(circle at 32% 30%, #d17460, #943d2f 65%, #4a1c14)',
  },
  {
    id: 'Concrete',
    label: 'Concreto',
    roughness: 0.86,
    metalness: 0.02,
    defaultColor: '#8f939a',
    textureType: 'concrete',
    swatchGradient: 'radial-gradient(circle at 32% 30%, #c4c8cf, #7d828a 68%, #474b52)',
  },
  {
    id: 'Granite',
    label: 'Granito',
    roughness: 0.65,
    metalness: 0.08,
    defaultColor: '#5c5a57',
    textureType: 'granite',
    swatchGradient: 'radial-gradient(circle at 30% 28%, #908d88, #55524e 66%, #2b2926)',
  },
  {
    id: 'Metal',
    label: 'Metal',
    roughness: 0.25,
    metalness: 0.88,
    defaultColor: '#9ba3ad',
    swatchGradient: 'radial-gradient(circle at 30% 26%, #e7edf5, #7e8794 58%, #313740)',
  },
  {
    id: 'DiamondPlate',
    label: 'Chapa Xadrez',
    roughness: 0.36,
    metalness: 0.82,
    defaultColor: '#767d87',
    textureType: 'diamond',
    swatchGradient: 'radial-gradient(circle at 30% 28%, #bac2cc, #656c75 65%, #2f3338)',
  },
  {
    id: 'Glass',
    label: 'Vidro',
    roughness: 0.08,
    metalness: 0.1,
    defaultColor: '#a8e1ff',
    transparent: true,
    defaultOpacity: 0.42,
    swatchGradient: 'radial-gradient(circle at 32% 28%, #ffffff, #88d2f8 46%, #2d6f96)',
  },
  {
    id: 'Neon',
    label: 'Neon',
    roughness: 0.2,
    metalness: 0.0,
    defaultColor: '#00e5ff',
    emissive: true,
    swatchGradient: 'radial-gradient(circle at 35% 32%, #e4ffff, #00d2ff 58%, #0077b3)',
  },
  {
    id: 'Grass',
    label: 'Grama',
    roughness: 0.92,
    metalness: 0.0,
    defaultColor: '#4e9947',
    textureType: 'grass',
    swatchGradient: 'radial-gradient(circle at 30% 28%, #83cc6c, #42853a 65%, #20491d)',
  },
  {
    id: 'Sand',
    label: 'Areia',
    roughness: 0.9,
    metalness: 0.0,
    defaultColor: '#e0c68c',
    textureType: 'sand',
    swatchGradient: 'radial-gradient(circle at 32% 30%, #f5e2b5, #cbb074 68%, #7d673b)',
  },
  {
    id: 'Water',
    label: 'Água',
    roughness: 0.12,
    metalness: 0.15,
    defaultColor: '#2ea8e6',
    transparent: true,
    defaultOpacity: 0.62,
    swatchGradient: 'radial-gradient(circle at 30% 28%, #b3ebff, #1f8ecb 60%, #0d4a6e)',
  },
  {
    id: 'Ice',
    label: 'Gelo',
    roughness: 0.15,
    metalness: 0.1,
    defaultColor: '#b7e8ff',
    textureType: 'ice',
    transparent: true,
    defaultOpacity: 0.78,
    swatchGradient: 'radial-gradient(circle at 32% 28%, #f0fbff, #8cd4f5 62%, #447e9c)',
  },
  {
    id: 'Fabric',
    label: 'Tecido',
    roughness: 0.95,
    metalness: 0.0,
    defaultColor: '#b85469',
    textureType: 'fabric',
    swatchGradient: 'radial-gradient(circle at 32% 30%, #e08295, #a34357 68%, #521c27)',
  },
  {
    id: 'Cobblestone',
    label: 'Paralelepípedo',
    roughness: 0.88,
    metalness: 0.02,
    defaultColor: '#7a7874',
    textureType: 'cobble',
    swatchGradient: 'radial-gradient(circle at 32% 30%, #b0ada6, #6d6a64 68%, #383633)',
  },
  {
    id: 'Slate',
    label: 'Ardósia',
    roughness: 0.82,
    metalness: 0.04,
    defaultColor: '#48505c',
    textureType: 'slate',
    swatchGradient: 'radial-gradient(circle at 30% 28%, #7b8494, #404854 68%, #1e232b)',
  },
];

export const MATERIAL_MAP: Record<MaterialName, MaterialDef> = ROBLOX_MATERIALS.reduce(
  (acc, m) => {
    acc[m.id] = m;
    return acc;
  },
  {} as Record<MaterialName, MaterialDef>,
);

export const BRICK_COLOR_PALETTE: { name: string; hex: string }[] = [
  { name: 'Branco', hex: '#f2f3f3' },
  { name: 'Cinza Claro', hex: '#b4b8bf' },
  { name: 'Cinza Escuro', hex: '#636870' },
  { name: 'Preto', hex: '#1e2024' },
  { name: 'Vermelho Vivo', hex: '#e33b3b' },
  { name: 'Laranja Neon', hex: '#ff7a29' },
  { name: 'Amarelo', hex: '#ffd23f' },
  { name: 'Verde Limão', hex: '#5ee048' },
  { name: 'Verde Folha', hex: '#388e3c' },
  { name: 'Ciano', hex: '#00d2ff' },
  { name: 'Azul Roblox', hex: '#00a2ff' },
  { name: 'Azul Royal', hex: '#2857d1' },
  { name: 'Roxo', hex: '#8b46ff' },
  { name: 'Rosa', hex: '#f05ba8' },
  { name: 'Marrom', hex: '#7a4b2a' },
  { name: 'Areia', hex: '#dfc592' },
];

export const TERRAIN_MATERIALS: { id: TerrainMaterial; label: string; rgb: [number, number, number]; hex: string }[] = [
  { id: 'grass', label: 'Grama', rgb: [0.3, 0.58, 0.25], hex: '#4d9440' },
  { id: 'sand', label: 'Areia', rgb: [0.85, 0.76, 0.52], hex: '#d9c285' },
  { id: 'rock', label: 'Rocha', rgb: [0.46, 0.46, 0.48], hex: '#75757a' },
  { id: 'snow', label: 'Neve', rgb: [0.91, 0.94, 0.97], hex: '#e8f0f7' },
  { id: 'mud', label: 'Terra / Lama', rgb: [0.42, 0.3, 0.19], hex: '#6b4c30' },
  { id: 'water', label: 'Fundo Azul', rgb: [0.22, 0.48, 0.6], hex: '#387a99' },
];
