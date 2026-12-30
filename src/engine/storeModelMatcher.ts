import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { RobloxStoreItem } from '../types/studio';

export interface MatchedStorePreset {
  presetId: string;
  size: [number, number, number];
  defaultColor: string;
  confidence: 'high' | 'medium';
}

const MATCH_RULES: Array<{
  re: RegExp;
  presetId: string;
  size: [number, number, number];
  defaultColor: string;
  confidence: 'high' | 'medium';
}> = [
  // Vehicles
  {
    re: /\b(truck|caminh[aã]o|van|bus|[oô]nibus|pickup|suv|jeep|ambulance|fire\s*truck|tank)\b/i,
    presetId: 'truck',
    size: [5, 4, 9],
    defaultColor: '#e11d48',
    confidence: 'high',
  },
  {
    re: /\b(car|carro|auto|sedan|coupe|supercar|hypercar|ferrari|lambo|lamborghini|bugatti|porsche|mustang|race\s*car|sports?\s*car|taxi|police\s*car|vehicle|ve[ií]culo|kart|formula)\b/i,
    presetId: 'sports_car',
    size: [4.5, 3, 8.5],
    defaultColor: '#ef4444',
    confidence: 'high',
  },
  // Characters / NPCs
  {
    re: /\b(soldier|soldado|guard|guarda|swat|police|pol[ií]cia|knight|cavaleiro|warrior|army|military|zombie|zumbi)\b/i,
    presetId: 'soldier_r6',
    size: [4, 5.5, 2.5],
    defaultColor: '#4b5563',
    confidence: 'high',
  },
  {
    re: /\b(npc|dummy|character|personagem|avatar|noob|bacon|rig|r15|r6|mannequin|player|boy|girl|human|people|boss|enemy)\b/i,
    presetId: 'dummy_r15',
    size: [4, 5.5, 2.5],
    defaultColor: '#3b82f6',
    confidence: 'high',
  },
  // Buildings / Structures
  {
    re: /\b(castle|castelo|tower|torre|fort|fortress|wall|muralha|dungeon)\b/i,
    presetId: 'castle_tower',
    size: [8, 14, 8],
    defaultColor: '#9ca3af',
    confidence: 'high',
  },
  {
    re: /\b(shop|loja|stall|store|market|mercado|stand|booth|cafe|restaurant|kiosk|bar|pizza|burger)\b/i,
    presetId: 'shop_stall',
    size: [8, 7, 6],
    defaultColor: '#f59e0b',
    confidence: 'high',
  },
  {
    re: /\b(medieval|cottage|cabin|cabana|barn|farm|village|vila|tavern|wood\s*house)\b/i,
    presetId: 'medieval_house',
    size: [10, 9, 9],
    defaultColor: '#a16207',
    confidence: 'high',
  },
  {
    re: /\b(house|casa|home|mansion|mans[aã]o|building|pr[eé]dio|apartment|hotel|villa|skyscraper|office|school|hospital|city|modern|garage|room|base)\b/i,
    presetId: 'modern_house',
    size: [11, 8, 9],
    defaultColor: '#e5e7eb',
    confidence: 'high',
  },
  // Nature
  {
    re: /\b(palm|palmeira|coqueiro|coconut|tropical|beach)\b/i,
    presetId: 'palm_tree',
    size: [5, 10, 5],
    defaultColor: '#22c55e',
    confidence: 'high',
  },
  {
    re: /\b(snow\s*pine|winter\s*tree|christmas|natal|frozen\s*tree)\b/i,
    presetId: 'snowy_pine',
    size: [5, 10, 5],
    defaultColor: '#15803d',
    confidence: 'high',
  },
  {
    re: /\b(pine|pinheiro|spruce|fir|evergreen)\b/i,
    presetId: 'pine_tree',
    size: [5, 10, 5],
    defaultColor: '#166534',
    confidence: 'high',
  },
  {
    re: /\b(tree|[aá]rvore|oak|forest|floresta|bush|arbusto|plant|planta|nature|wood|jungle)\b/i,
    presetId: 'oak_tree',
    size: [6, 9, 6],
    defaultColor: '#22c55e',
    confidence: 'high',
  },
  {
    re: /\b(rock|pedra|stone|boulder|cliff|mountain|montanha|ore|mineral)\b/i,
    presetId: 'boulder_rock',
    size: [5, 4, 5],
    defaultColor: '#78716c',
    confidence: 'high',
  },
  {
    re: /\b(fountain|fonte|water\s*feature|pool|piscina|pond|statue)\b/i,
    presetId: 'fountain',
    size: [7, 5, 7],
    defaultColor: '#cbd5e1',
    confidence: 'high',
  },
  // Weapons / Tools
  {
    re: /\b(katana|samurai|ninja\s*sword)\b/i,
    presetId: 'katana',
    size: [1.5, 5, 1.5],
    defaultColor: '#38bdf8',
    confidence: 'high',
  },
  {
    re: /\b(sword|espada|blade|dagger|axe|machado|spear|knife|weapon|arma|lightsaber)\b/i,
    presetId: 'fire_sword',
    size: [2, 5.5, 1.5],
    defaultColor: '#f97316',
    confidence: 'high',
  },
  {
    re: /\b(gun|rifle|pistol|blaster|laser|shooter|ak|m4|sniper|shotgun|rocket|bazooka|bow|arco)\b/i,
    presetId: 'laser_blaster',
    size: [2, 3, 4],
    defaultColor: '#0ea5e9',
    confidence: 'high',
  },
  // Roads / Lighting / Infrastructure
  {
    re: /\b(bridge|ponte|ramp|rampa|stairs|escada|dock)\b/i,
    presetId: 'wooden_bridge',
    size: [12, 3, 5],
    defaultColor: '#92400e',
    confidence: 'high',
  },
  {
    re: /\b(traffic\s*light|sem[aá]foro|stop\s*light|signal)\b/i,
    presetId: 'traffic_light',
    size: [2.5, 9, 2.5],
    defaultColor: '#374151',
    confidence: 'high',
  },
  {
    re: /\b(road|estrada|street|rua|highway|asphalt|path|sidewalk|crosswalk)\b/i,
    presetId: 'road_segment',
    size: [14, 1, 14],
    defaultColor: '#4b5563',
    confidence: 'high',
  },
  {
    re: /\b(lantern|lanterna|torch|tocha|candle)\b/i,
    presetId: 'lantern',
    size: [2, 4, 2],
    defaultColor: '#fbbf24',
    confidence: 'high',
  },
  {
    re: /\b(lamp|poste|light|luz|street\s*light|pole|floodlight)\b/i,
    presetId: 'street_lamp',
    size: [3, 9, 3],
    defaultColor: '#374151',
    confidence: 'high',
  },
  // Furniture / Props
  {
    re: /\b(table|mesa|bench|banco|chair|cadeira|sofa|couch|desk|bed|cama|furniture|m[oó]vel|picnic)\b/i,
    presetId: 'picnic_table',
    size: [6, 3.5, 5],
    defaultColor: '#b45309',
    confidence: 'medium',
  },
  {
    re: /\b(chest|ba[uú]|crate|caixa|box|gift|present|loot|safe)\b/i,
    presetId: 'treasure_chest',
    size: [4, 3.5, 3],
    defaultColor: '#b45309',
    confidence: 'high',
  },
  {
    re: /\b(barrel|barril|drum|tnt|bomb|bomba|explosive)\b/i,
    presetId: 'exploding_barrel',
    size: [3, 4, 3],
    defaultColor: '#dc2626',
    confidence: 'high',
  },
  {
    re: /\b(campfire|fogueira|bonfire|fire|fogo|flame|explosion|vfx|effect)\b/i,
    presetId: 'campfire',
    size: [3.5, 3, 3.5],
    defaultColor: '#f97316',
    confidence: 'medium',
  },
  {
    re: /\b(flag|bandeira|banner|pennant)\b/i,
    presetId: 'flag_banner',
    size: [3, 7, 2],
    defaultColor: '#ef4444',
    confidence: 'high',
  },
  // Gameplay / Obby
  {
    re: /\b(portal|teleporter|teleport|gate|port[aã]o|warp|vortex)\b/i,
    presetId: 'magic_portal',
    size: [6, 8, 2.5],
    defaultColor: '#8b5cf6',
    confidence: 'high',
  },
  {
    re: /\b(coin|moeda|money|dinheiro|cash|robux|gem|diamond|gold|ouro|star)\b/i,
    presetId: 'coin_model',
    size: [3, 3, 1.5],
    defaultColor: '#facc15',
    confidence: 'high',
  },
  {
    re: /\b(checkpoint|save|stage|fase)\b/i,
    presetId: 'checkpoint_pad',
    size: [6, 1.5, 6],
    defaultColor: '#22c55e',
    confidence: 'high',
  },
  {
    re: /\b(lava|kill|laser|trap|spike|hazard|magma)\b/i,
    presetId: 'kill_brick',
    size: [8, 1.5, 8],
    defaultColor: '#ef4444',
    confidence: 'high',
  },
  {
    re: /\b(jump|bounce|trampoline|spring|pad)\b/i,
    presetId: 'jump_pad',
    size: [6, 1.2, 6],
    defaultColor: '#10b981',
    confidence: 'high',
  },
  {
    re: /\b(speed|boost|turbo|conveyor|run)\b/i,
    presetId: 'speed_pad',
    size: [8, 1, 5],
    defaultColor: '#06b6d4',
    confidence: 'high',
  },
  {
    re: /\b(obby|parkour|platform|plataforma|stage|tile|block)\b/i,
    presetId: 'obby_platform',
    size: [8, 1.5, 8],
    defaultColor: '#3b82f6',
    confidence: 'medium',
  },
];

export function matchStoreItemToPreset(item: RobloxStoreItem): MatchedStorePreset | null {
  if (item.category === 'Decal' || item.category === 'Audio' || item.category === 'Plugin') {
    return null;
  }
  const haystack = `${item.name} ${item.categoryPath || ''} ${item.description || ''}`;
  for (const rule of MATCH_RULES) {
    if (rule.re.test(haystack)) {
      return {
        presetId: rule.presetId,
        size: [...rule.size],
        defaultColor: rule.defaultColor,
        confidence: rule.confidence,
      };
    }
  }
  return null;
}

const sampledColorCache = new Map<number, string>();

export function sampleDominantColorFromThumb(
  assetId: number,
  onColor: (hex: string) => void,
): void {
  const cached = sampledColorCache.get(assetId);
  if (cached) {
    onColor(cached);
    return;
  }
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const c = document.createElement('canvas');
      c.width = 24;
      c.height = 24;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, 24, 24);
      const data = ctx.getImageData(0, 0, 24, 24).data;
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let weightSum = 0;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];
        if (a < 180) continue;
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const sat = max === 0 ? 0 : (max - min) / max;
        const lum = (r + g + b) / 3;
        // Skip near-white/black studio background pixels
        if (lum > 240 || lum < 18) continue;
        const w = 0.25 + sat * 2.2;
        rSum += r * w;
        gSum += g * w;
        bSum += b * w;
        weightSum += w;
      }

      if (weightSum > 0) {
        const rr = Math.min(255, Math.max(0, Math.round(rSum / weightSum)));
        const gg = Math.min(255, Math.max(0, Math.round(gSum / weightSum)));
        const bb = Math.min(255, Math.max(0, Math.round(bSum / weightSum)));
        const hex = `#${rr.toString(16).padStart(2, '0')}${gg.toString(16).padStart(2, '0')}${bb.toString(16).padStart(2, '0')}`;
        sampledColorCache.set(assetId, hex);
        onColor(hex);
      }
    } catch {
      // Ignore canvas read failure
    }
  };
  img.src = `/api/roblox/store/thumb/${assetId}`;
}

// --- In-memory registry for user-imported real 3D mesh files (.glb, .gltf, .obj) ---

const importedMeshRegistry = new Map<string, THREE.Group>();

export function getImportedMeshClone(key: string): THREE.Group | null {
  const src = importedMeshRegistry.get(key);
  if (!src) return null;
  return src.clone(true);
}

export function registerImportedMesh(key: string, group: THREE.Group): void {
  importedMeshRegistry.set(key, group);
}

function normalizeImportedGroup(raw: THREE.Group, targetMaxDim = 9): THREE.Group {
  raw.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(raw);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scale = targetMaxDim / maxDim;

  const wrapper = new THREE.Group();
  raw.position.set(-center.x, -box.min.y, -center.z);
  const scaledInner = new THREE.Group();
  scaledInner.add(raw);
  scaledInner.scale.setScalar(scale);

  scaledInner.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      m.castShadow = true;
      m.receiveShadow = true;
      if (!m.material) {
        m.material = new THREE.MeshStandardMaterial({
          color: '#cbd5e1',
          roughness: 0.65,
          metalness: 0.08,
        });
      }
    }
  });

  wrapper.add(scaledInner);
  return wrapper;
}

export async function loadLocal3DModelFile(file: File): Promise<{
  key: string;
  name: string;
  size: [number, number, number];
  triangleCount: number;
}> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const baseName = file.name.replace(/\.[^.]+$/, '') || 'Modelo3D';
  const key = `mesh_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

  let loadedGroup: THREE.Group;

  if (ext === 'glb' || ext === 'gltf') {
    const buffer = await file.arrayBuffer();
    const loader = new GLTFLoader();
    loadedGroup = await new Promise<THREE.Group>((resolve, reject) => {
      loader.parse(
        buffer,
        '',
        (gltf) => resolve(gltf.scene),
        (err) => reject(err instanceof Error ? err : new Error('Falha ao ler arquivo GLB/GLTF.')),
      );
    });
  } else if (ext === 'obj') {
    const text = await file.text();
    const loader = new OBJLoader();
    loadedGroup = loader.parse(text);
  } else {
    throw new Error('Formato não suportado. Use arquivos .glb, .gltf ou .obj.');
  }

  let triangleCount = 0;
  loadedGroup.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const g = (child as THREE.Mesh).geometry;
      if (g.index) triangleCount += Math.round(g.index.count / 3);
      else if (g.attributes.position) triangleCount += Math.round(g.attributes.position.count / 3);
    }
  });

  const normalized = normalizeImportedGroup(loadedGroup, 9);
  const finalBox = new THREE.Box3().setFromObject(normalized);
  const dim = finalBox.getSize(new THREE.Vector3());

  registerImportedMesh(key, normalized);

  return {
    key,
    name: baseName,
    size: [4, 4, 4],
    triangleCount,
  };
}
