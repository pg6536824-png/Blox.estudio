import * as THREE from 'three';
import { MATERIAL_MAP } from '../data/materials';
import { MaterialName, ModelPresetId, SceneNode } from '../types/studio';
import { getProceduralTexture } from './proceduralTextures';
import { getImportedMeshClone } from './storeModelMatcher';

export function createRobloxMaterial(
  materialName: MaterialName,
  hexColor: string,
  transparency = 0,
  reflectance = 0,
  wireframe = false,
  repeatX = 1,
  repeatY = 1,
): THREE.MeshStandardMaterial {
  const def = MATERIAL_MAP[materialName] ?? MATERIAL_MAP.Plastic;
  const opacity = Math.max(0.05, Math.min(1, (1 - transparency) * (def.defaultOpacity ?? 1)));
  const isTransparent = Boolean(def.transparent) || transparency > 0.01;

  const opts: THREE.MeshStandardMaterialParameters = {
    color: new THREE.Color(hexColor || def.defaultColor),
    roughness: Math.max(0.04, def.roughness - reflectance * 0.35),
    metalness: Math.min(1, def.metalness + reflectance * 0.4),
    transparent: isTransparent,
    opacity,
    wireframe,
  };

  if (def.emissive) {
    opts.emissive = new THREE.Color(hexColor || def.defaultColor);
    opts.emissiveIntensity = 1.1;
  }

  if (def.textureType) {
    opts.map = getProceduralTexture(def.textureType, repeatX, repeatY);
  }

  return new THREE.MeshStandardMaterial(opts);
}

function addBox(
  group: THREE.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  color: string,
  material: MaterialName = 'SmoothPlastic',
  rx = 0,
  ry = 0,
  rz = 0,
  transparency = 0,
) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = createRobloxMaterial(material, color, transparency);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  if (rx || ry || rz) mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addCyl(
  group: THREE.Group,
  rt: number,
  rb: number,
  h: number,
  seg: number,
  x: number,
  y: number,
  z: number,
  color: string,
  material: MaterialName = 'SmoothPlastic',
  rx = 0,
  ry = 0,
  rz = 0,
) {
  const geo = new THREE.CylinderGeometry(rt, rb, h, seg);
  const mat = createRobloxMaterial(material, color);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  if (rx || ry || rz) mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addSphere(
  group: THREE.Group,
  r: number,
  x: number,
  y: number,
  z: number,
  color: string,
  material: MaterialName = 'SmoothPlastic',
  sx = 1,
  sy = 1,
  sz = 1,
) {
  const geo = new THREE.SphereGeometry(r, 16, 12);
  const mat = createRobloxMaterial(material, color);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addCone(
  group: THREE.Group,
  r: number,
  h: number,
  seg: number,
  x: number,
  y: number,
  z: number,
  color: string,
  material: MaterialName = 'Grass',
) {
  const geo = new THREE.ConeGeometry(r, h, seg);
  const mat = createRobloxMaterial(material, color);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

export function buildAvatarRig(
  rigType: 'R15' | 'R6' = 'R15',
  shirtColor = '#2563eb',
  pantsColor = '#1e293b',
  skinColor = '#f1c27d',
): THREE.Group {
  const group = new THREE.Group();
  const isR15 = rigType === 'R15';

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.name = 'LeftLegPivot';
  leftLeg.position.set(-0.55, 2.0, 0);
  addBox(leftLeg, 0.9, isR15 ? 0.98 : 2.0, 0.9, 0, isR15 ? -0.5 : -1.0, 0, pantsColor, 'Fabric');
  if (isR15) {
    addBox(leftLeg, 0.86, 0.92, 0.86, 0, -1.48, 0, pantsColor, 'Fabric');
    addBox(leftLeg, 0.92, 0.25, 1.15, 0, -1.9, 0.12, '#1f2937', 'SmoothPlastic');
  }
  group.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.name = 'RightLegPivot';
  rightLeg.position.set(0.55, 2.0, 0);
  addBox(rightLeg, 0.9, isR15 ? 0.98 : 2.0, 0.9, 0, isR15 ? -0.5 : -1.0, 0, pantsColor, 'Fabric');
  if (isR15) {
    addBox(rightLeg, 0.86, 0.92, 0.86, 0, -1.48, 0, pantsColor, 'Fabric');
    addBox(rightLeg, 0.92, 0.25, 1.15, 0, -1.9, 0.12, '#1f2937', 'SmoothPlastic');
  }
  group.add(rightLeg);

  // Torso
  const torso = new THREE.Group();
  torso.name = 'TorsoPivot';
  torso.position.set(0, 3.0, 0);
  if (isR15) {
    addBox(torso, 1.85, 0.72, 0.98, 0, -0.64, 0, pantsColor, 'Fabric');
    addBox(torso, 2.0, 1.32, 1.05, 0, 0.34, 0, shirtColor, 'Fabric');
  } else {
    addBox(torso, 2.0, 2.0, 1.0, 0, 0, 0, shirtColor, 'SmoothPlastic');
  }
  // Roblox chest badge detail
  addBox(torso, 0.45, 0.45, 0.08, 0.45, 0.45, 0.54, '#ffffff', 'SmoothPlastic', 0, 0, 0.3);
  group.add(torso);

  // Head + face
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadPivot';
  headGroup.position.set(0, 4.55, 0);
  addCyl(headGroup, 0.62, 0.62, 1.15, 20, 0, 0.1, 0, skinColor, 'SmoothPlastic');
  // Classic Roblox smile & eyes
  addSphere(headGroup, 0.09, -0.22, 0.22, 0.56, '#14161a', 'SmoothPlastic');
  addSphere(headGroup, 0.09, 0.22, 0.22, 0.56, '#14161a', 'SmoothPlastic');
  const smileGeo = new THREE.TorusGeometry(0.22, 0.045, 8, 16, Math.PI);
  const smileMat = new THREE.MeshBasicMaterial({ color: '#14161a' });
  const smile = new THREE.Mesh(smileGeo, smileMat);
  smile.position.set(0, 0.04, 0.58);
  smile.rotation.z = Math.PI;
  headGroup.add(smile);
  group.add(headGroup);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.name = 'LeftArmPivot';
  leftArm.position.set(-1.5, 3.85, 0);
  addBox(leftArm, 0.9, isR15 ? 0.95 : 2.0, 0.9, 0, isR15 ? -0.45 : -0.95, 0, shirtColor, 'Fabric');
  if (isR15) {
    addBox(leftArm, 0.84, 0.95, 0.84, 0, -1.4, 0, skinColor, 'SmoothPlastic');
  }
  group.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.name = 'RightArmPivot';
  rightArm.position.set(1.5, 3.85, 0);
  addBox(rightArm, 0.9, isR15 ? 0.95 : 2.0, 0.9, 0, isR15 ? -0.45 : -0.95, 0, shirtColor, 'Fabric');
  if (isR15) {
    addBox(rightArm, 0.84, 0.95, 0.84, 0, -1.4, 0, skinColor, 'SmoothPlastic');
  }
  group.add(rightArm);

  return group;
}

export function buildPresetModel(presetId: ModelPresetId, tintColor?: string): THREE.Group {
  const g = new THREE.Group();

  switch (presetId) {
    case 'pine_tree':
      addCyl(g, 0.45, 0.65, 3.4, 8, 0, 1.7, 0, '#6e472b', 'Wood');
      addCone(g, 2.8, 3.8, 8, 0, 4.4, 0, tintColor || '#265c32', 'Grass');
      addCone(g, 2.2, 3.2, 8, 0, 6.2, 0, '#2e6e3c', 'Grass');
      addCone(g, 1.4, 2.6, 8, 0, 7.8, 0, '#3a8249', 'Grass');
      break;

    case 'snowy_pine':
      addCyl(g, 0.42, 0.62, 3.2, 8, 0, 1.6, 0, '#5c3c24', 'Wood');
      addCone(g, 2.7, 3.4, 8, 0, 4.0, 0, '#2c5446', 'Grass');
      addCone(g, 2.2, 2.6, 8, 0, 5.4, 0, '#e8f2f8', 'Sand');
      addCone(g, 1.7, 2.6, 8, 0, 6.6, 0, '#346655', 'Grass');
      addCone(g, 1.35, 1.8, 8, 0, 7.7, 0, '#f2f7fb', 'Sand');
      break;

    case 'palm_tree':
      addCyl(g, 0.35, 0.6, 2.8, 8, 0, 1.4, 0, '#8f6239', 'Wood', 0.08, 0, 0.08);
      addCyl(g, 0.3, 0.38, 3.0, 8, 0.25, 3.9, 0.22, '#996a40', 'Wood', 0.14, 0, 0.04);
      addCyl(g, 0.26, 0.32, 2.6, 8, 0.45, 6.3, 0.55, '#a17347', 'Wood', 0.18, 0, -0.05);
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI * 2) / 6;
        const leaf = addBox(g, 0.7, 0.18, 3.6, 0.5 + Math.sin(ang) * 1.6, 7.5, 0.7 + Math.cos(ang) * 1.6, '#489e3c', 'Grass', 0.32, ang, 0);
        leaf.rotation.order = 'YXZ';
      }
      addSphere(g, 0.32, 0.3, 7.1, 0.5, '#593b1f', 'Wood');
      addSphere(g, 0.3, 0.7, 7.05, 0.8, '#4f341b', 'Wood');
      break;

    case 'oak_tree':
      addCyl(g, 0.55, 0.82, 4.2, 8, 0, 2.1, 0, '#6e472b', 'Wood');
      addSphere(g, 2.4, 0, 5.4, 0, tintColor || '#3c8f3b', 'Grass', 1.1, 0.9, 1.1);
      addSphere(g, 1.7, 1.4, 4.9, 0.8, '#4ea345', 'Grass');
      addSphere(g, 1.5, -1.3, 5.2, -0.7, '#347d34', 'Grass');
      addSphere(g, 1.4, 0.2, 6.7, -0.3, '#5cb550', 'Grass');
      break;

    case 'modern_house':
      // Foundation
      addBox(g, 14, 0.6, 11, 0, 0.3, 0, '#5e626b', 'Concrete');
      // First floor body
      addBox(g, 13, 5.2, 10, 0, 3.2, 0, '#eef1f5', 'SmoothPlastic');
      // Accent dark wood wall
      addBox(g, 4.5, 5.2, 10.2, -4.3, 3.2, 0, '#70492e', 'WoodPlanks');
      // Front glass window
      addBox(g, 5.5, 3.0, 0.25, 2.8, 3.4, 5.05, '#8ad8ff', 'Glass', 0, 0, 0, 0.52);
      // Door
      addBox(g, 2.1, 3.6, 0.28, -4.3, 2.4, 5.12, '#2d3138', 'Metal');
      addSphere(g, 0.14, -3.55, 2.2, 5.3, '#f5c542', 'Metal');
      // Upper floor cantilever
      addBox(g, 14.2, 0.55, 11.4, 0, 5.95, 0.3, '#383c45', 'Slate');
      addBox(g, 12.2, 4.2, 8.6, -0.6, 8.3, -0.5, '#dde3ea', 'SmoothPlastic');
      addBox(g, 7.6, 2.4, 0.25, -0.6, 8.3, 3.85, '#8ad8ff', 'Glass', 0, 0, 0, 0.52);
      // Balcony glass railing
      addBox(g, 13.8, 1.1, 0.18, 0, 6.75, 5.8, '#b8e8ff', 'Glass', 0, 0, 0, 0.6);
      // Flat roof overhang
      addBox(g, 14.6, 0.55, 10.4, -0.2, 10.65, -0.2, '#2c3038', 'Concrete');
      // Warm interior glow
      addBox(g, 3.8, 0.2, 3.8, 2.5, 5.6, 0, '#ffe8b0', 'Neon');
      break;

    case 'medieval_house':
      addBox(g, 10, 1.0, 8.4, 0, 0.5, 0, '#6c6a66', 'Cobblestone');
      addBox(g, 9.2, 5.2, 7.6, 0, 3.6, 0, '#e3d5bc', 'Concrete');
      // Timber beams
      addBox(g, 0.45, 5.3, 7.9, -4.4, 3.6, 0, '#593922', 'Wood');
      addBox(g, 0.45, 5.3, 7.9, 4.4, 3.6, 0, '#593922', 'Wood');
      addBox(g, 9.5, 0.45, 7.9, 0, 6.1, 0, '#593922', 'Wood');
      addBox(g, 2.0, 3.4, 0.3, 0, 2.7, 3.82, '#694123', 'WoodPlanks');
      // Windows
      addBox(g, 1.6, 1.6, 0.25, -2.6, 3.8, 3.82, '#ffd68a', 'Neon');
      addBox(g, 1.6, 1.6, 0.25, 2.6, 3.8, 3.82, '#ffd68a', 'Neon');
      // Pitched roof
      addBox(g, 10.6, 0.5, 5.6, 0, 7.6, 2.05, '#8f3f2c', 'WoodPlanks', 0.62, 0, 0);
      addBox(g, 10.6, 0.5, 5.6, 0, 7.6, -2.05, '#8f3f2c', 'WoodPlanks', -0.62, 0, 0);
      // Chimney
      addBox(g, 1.4, 4.5, 1.4, 3.2, 8.2, -1.6, '#6e6c6a', 'Brick');
      break;

    case 'castle_tower':
      addCyl(g, 3.0, 3.4, 12, 12, 0, 6, 0, '#8d9096', 'Cobblestone');
      addCyl(g, 3.6, 3.2, 1.2, 12, 0, 12.2, 0, '#6e727a', 'Slate');
      // Battlements
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        addBox(g, 1.1, 1.3, 0.9, Math.cos(a) * 3.1, 13.4, Math.sin(a) * 3.1, '#8d9096', 'Cobblestone', 0, -a, 0);
      }
      // Roof spire
      addCone(g, 2.9, 5.2, 12, 0, 15.2, 0, '#2e5894', 'Slate');
      // Banner
      addBox(g, 1.4, 3.2, 0.14, 0, 7.8, 3.3, '#c93838', 'Fabric');
      addBox(g, 1.2, 2.2, 0.2, 0, 4.4, 3.35, '#1e2024', 'Granite');
      break;

    case 'sports_car': {
      const bodyCol = tintColor || '#e33b3b';
      // Chassis
      addBox(g, 4.2, 0.9, 8.8, 0, 1.2, 0, bodyCol, 'SmoothPlastic');
      // Hood wedge / cabin
      addBox(g, 3.6, 1.0, 3.8, 0, 2.05, -0.4, bodyCol, 'SmoothPlastic');
      // Windshield & rear glass
      addBox(g, 3.4, 0.85, 3.1, 0, 2.08, -0.4, '#1b222c', 'Glass', 0, 0, 0, 0.28);
      // Spoiler
      addBox(g, 4.2, 0.18, 0.85, 0, 2.15, -3.9, '#1e2024', 'Metal');
      addBox(g, 0.22, 0.65, 0.45, -1.4, 1.85, -3.9, '#1e2024', 'Metal');
      addBox(g, 0.22, 0.65, 0.45, 1.4, 1.85, -3.9, '#1e2024', 'Metal');
      // Headlights & Taillights
      addBox(g, 0.95, 0.3, 0.18, -1.3, 1.28, 4.42, '#fff5cc', 'Neon');
      addBox(g, 0.95, 0.3, 0.18, 1.3, 1.28, 4.42, '#fff5cc', 'Neon');
      addBox(g, 1.1, 0.28, 0.18, -1.25, 1.28, -4.42, '#ff2e2e', 'Neon');
      addBox(g, 1.1, 0.28, 0.18, 1.25, 1.28, -4.42, '#ff2e2e', 'Neon');
      // Wheels
      const wheelCoords: [number, number][] = [
        [-2.1, 2.6],
        [2.1, 2.6],
        [-2.1, -2.6],
        [2.1, -2.6],
      ];
      for (const [wx, wz] of wheelCoords) {
        addCyl(g, 0.85, 0.85, 0.65, 16, wx, 0.85, wz, '#1e2024', 'Granite', 0, 0, Math.PI / 2);
        addCyl(g, 0.45, 0.45, 0.72, 12, wx, 0.85, wz, '#d0d5dd', 'Metal', 0, 0, Math.PI / 2);
      }
      break;
    }

    case 'truck':
      addBox(g, 4.6, 1.0, 10.2, 0, 1.4, 0, '#3a404a', 'Metal');
      addBox(g, 4.4, 2.8, 3.6, 0, 3.1, 2.8, tintColor || '#2e6bd1', 'SmoothPlastic');
      addBox(g, 4.0, 1.3, 0.2, 0, 3.55, 4.65, '#8ad8ff', 'Glass', 0, 0, 0, 0.38);
      addBox(g, 4.8, 3.8, 6.2, 0, 3.6, -1.9, '#e5e8ed', 'Metal');
      for (const [wx, wz] of [[-2.35, 3.1], [2.35, 3.1], [-2.35, -3.1], [2.35, -3.1]] as [number, number][]) {
        addCyl(g, 1.0, 1.0, 0.8, 16, wx, 1.0, wz, '#1e2024', 'Granite', 0, 0, Math.PI / 2);
        addCyl(g, 0.5, 0.5, 0.88, 10, wx, 1.0, wz, '#b8c0cc', 'Metal', 0, 0, Math.PI / 2);
      }
      break;

    case 'street_lamp':
      addCyl(g, 0.42, 0.62, 0.9, 8, 0, 0.45, 0, '#383d47', 'Metal');
      addCyl(g, 0.18, 0.25, 9.2, 8, 0, 5.2, 0, '#2a2e36', 'Metal');
      addBox(g, 0.24, 0.24, 2.2, 0, 9.7, 0.95, '#2a2e36', 'Metal');
      addBox(g, 0.8, 0.3, 1.1, 0, 9.5, 1.85, '#fff3b8', 'Neon');
      break;

    case 'lantern':
      addCyl(g, 0.5, 0.6, 0.3, 8, 0, 0.15, 0, '#2b2d33', 'Metal');
      addCyl(g, 0.38, 0.38, 1.1, 8, 0, 0.85, 0, '#ffcf6e', 'Neon');
      addCone(g, 0.72, 0.55, 8, 0, 1.65, 0, '#2b2d33', 'Metal');
      break;

    case 'treasure_chest':
      addBox(g, 3.2, 1.4, 2.0, 0, 0.7, 0, '#7a4a24', 'WoodPlanks');
      addBox(g, 3.3, 0.75, 2.1, 0, 1.75, -0.05, '#8c562b', 'WoodPlanks', -0.15, 0, 0);
      addBox(g, 0.25, 1.5, 2.08, -1.2, 0.75, 0, '#f2c230', 'Metal');
      addBox(g, 0.25, 1.5, 2.08, 1.2, 0.75, 0, '#f2c230', 'Metal');
      addBox(g, 0.6, 0.65, 0.25, 0, 1.32, 1.05, '#ffd747', 'Metal');
      addBox(g, 2.4, 0.2, 1.2, 0, 1.45, 0, '#ffe14d', 'Neon');
      break;

    case 'fire_sword':
      addCyl(g, 0.16, 0.16, 1.3, 8, 0, 0.65, 0, '#302924', 'Fabric');
      addBox(g, 1.45, 0.24, 0.35, 0, 1.35, 0, '#f0b830', 'Metal');
      addBox(g, 0.42, 4.4, 0.14, 0, 3.65, 0, '#ff6a1a', 'Neon');
      addBox(g, 0.24, 4.1, 0.2, 0, 3.55, 0, '#ffe47a', 'Neon');
      addCone(g, 0.3, 0.9, 4, 0, 6.15, 0, '#ff5500', 'Neon');
      break;

    case 'katana':
      addCyl(g, 0.12, 0.12, 1.4, 8, 0, 0.7, 0, '#1d1f26', 'Fabric');
      addCyl(g, 0.38, 0.38, 0.12, 12, 0, 1.42, 0, '#e3b330', 'Metal');
      addBox(g, 0.16, 4.8, 0.08, 0, 3.85, 0, '#dce4f0', 'Metal');
      break;

    case 'laser_blaster':
      addBox(g, 0.65, 0.75, 2.6, 0, 1.1, 0.4, '#2f3542', 'Metal');
      addBox(g, 0.42, 0.95, 0.55, 0, 0.45, -0.5, '#1e222b', 'Plastic', 0.25, 0, 0);
      addCyl(g, 0.22, 0.22, 1.6, 12, 0, 1.18, 2.1, '#00e5ff', 'Neon', Math.PI / 2, 0, 0);
      addBox(g, 0.7, 0.22, 1.8, 0, 1.56, 0.25, '#00a2ff', 'Neon');
      break;

    case 'coin_model':
      addCyl(g, 1.25, 1.25, 0.34, 24, 0, 1.6, 0, '#ffd23f', 'Metal', 0, 0, Math.PI / 2);
      addCyl(g, 0.95, 0.95, 0.38, 16, 0, 1.6, 0, '#ffea75', 'Neon', 0, 0, Math.PI / 2);
      break;

    case 'checkpoint_pad':
      addBox(g, 5.2, 0.5, 5.2, 0, 0.25, 0, '#363b45', 'Metal');
      addBox(g, 4.2, 0.18, 4.2, 0, 0.55, 0, '#00e5ff', 'Neon');
      addCyl(g, 0.14, 0.14, 3.8, 8, -2.1, 2.2, -2.1, '#cbd5e1', 'Metal');
      addBox(g, 1.9, 1.1, 0.14, -1.15, 3.4, -2.1, '#00a2ff', 'Fabric');
      break;

    case 'obby_platform':
      addBox(g, 6, 1.0, 6, 0, 0.5, 0, tintColor || '#4fa3ff', 'Plastic');
      addBox(g, 5.6, 0.12, 5.6, 0, 1.06, 0, '#ffffff', 'SmoothPlastic', 0, 0, 0, 0.35);
      break;

    case 'kill_brick':
      addBox(g, 6, 0.9, 6, 0, 0.45, 0, '#ff2e2e', 'Neon');
      break;

    case 'jump_pad':
      addBox(g, 5, 0.55, 5, 0, 0.28, 0, '#2a2e38', 'Metal');
      addBox(g, 4.1, 0.2, 4.1, 0, 0.6, 0, '#5eff4a', 'Neon');
      addCone(g, 0.75, 1.1, 4, 0, 1.35, 0, '#b5ffab', 'Neon');
      break;

    case 'speed_pad':
      addBox(g, 5, 0.35, 8, 0, 0.18, 0, '#2a2e38', 'Metal');
      addBox(g, 4.2, 0.12, 1.6, 0, 0.4, -2.2, '#ffbe0b', 'Neon');
      addBox(g, 4.2, 0.12, 1.6, 0, 0.4, 0, '#ffbe0b', 'Neon');
      addBox(g, 4.2, 0.12, 1.6, 0, 0.4, 2.2, '#ffbe0b', 'Neon');
      break;

    case 'dummy_r15':
      return buildAvatarRig('R15', tintColor || '#00a2ff', '#2b303a', '#e8c499');

    case 'soldier_r6': {
      const soldier = buildAvatarRig('R6', '#4a5d3f', '#2f3b28', '#e0b78a');
      // Helmet
      addSphere(soldier, 0.78, 0, 5.05, 0, '#3e4e35', 'Metal', 1, 0.72, 1);
      return soldier;
    }

    case 'road_segment': {
      const geo = new THREE.BoxGeometry(14, 0.28, 22);
      const mat = new THREE.MeshStandardMaterial({
        map: getProceduralTexture('road', 1, 2),
        roughness: 0.9,
        metalness: 0.02,
      });
      const road = new THREE.Mesh(geo, mat);
      road.position.set(0, 0.14, 0);
      road.receiveShadow = true;
      g.add(road);
      break;
    }

    case 'traffic_light':
      addCyl(g, 0.18, 0.24, 8.2, 8, 0, 4.1, 0, '#2b3038', 'Metal');
      addBox(g, 1.15, 2.8, 0.9, 0, 7.6, 0, '#1e2128', 'Metal');
      addSphere(g, 0.3, 0, 8.4, 0.45, '#ff3b30', 'Neon');
      addSphere(g, 0.3, 0, 7.6, 0.45, '#ffcc00', 'Neon');
      addSphere(g, 0.3, 0, 6.8, 0.45, '#34c759', 'Neon');
      break;

    case 'picnic_table':
      addBox(g, 6.4, 0.35, 3.0, 0, 2.4, 0, '#a36e3e', 'WoodPlanks');
      addBox(g, 6.4, 0.28, 1.0, 0, 1.35, 2.1, '#a36e3e', 'WoodPlanks');
      addBox(g, 6.4, 0.28, 1.0, 0, 1.35, -2.1, '#a36e3e', 'WoodPlanks');
      addBox(g, 0.32, 2.3, 0.32, -2.2, 1.15, 1.1, '#5e3b1e', 'Wood');
      addBox(g, 0.32, 2.3, 0.32, 2.2, 1.15, 1.1, '#5e3b1e', 'Wood');
      addBox(g, 0.32, 2.3, 0.32, -2.2, 1.15, -1.1, '#5e3b1e', 'Wood');
      addBox(g, 0.32, 2.3, 0.32, 2.2, 1.15, -1.1, '#5e3b1e', 'Wood');
      break;

    case 'exploding_barrel':
      addCyl(g, 1.1, 1.1, 2.8, 16, 0, 1.4, 0, '#c92a2a', 'Metal');
      addCyl(g, 1.16, 1.16, 0.22, 16, 0, 2.4, 0, '#2c3038', 'Metal');
      addCyl(g, 1.16, 1.16, 0.22, 16, 0, 0.4, 0, '#2c3038', 'Metal');
      addCyl(g, 1.13, 1.13, 0.38, 16, 0, 1.4, 0, '#ffd43b', 'SmoothPlastic');
      break;

    case 'magic_portal':
      addBox(g, 1.2, 8.2, 1.2, -3.2, 4.1, 0, '#3a344d', 'Granite');
      addBox(g, 1.2, 8.2, 1.2, 3.2, 4.1, 0, '#3a344d', 'Granite');
      addBox(g, 8.2, 1.3, 1.5, 0, 8.4, 0, '#3a344d', 'Granite');
      addBox(g, 5.2, 7.2, 0.35, 0, 4.2, 0, '#8f44ff', 'Neon', 0, 0, 0, 0.25);
      break;

    case 'wooden_bridge':
      addBox(g, 14, 0.45, 5.2, 0, 0.65, 0, '#9e6b3f', 'WoodPlanks');
      for (const sx of [-6, -2, 2, 6]) {
        addBox(g, 0.45, 2.6, 0.45, sx, 1.6, 2.3, '#6e4728', 'Wood');
        addBox(g, 0.45, 2.6, 0.45, sx, 1.6, -2.3, '#6e4728', 'Wood');
      }
      addBox(g, 13.6, 0.3, 0.35, 0, 2.7, 2.3, '#6e4728', 'Wood');
      addBox(g, 13.6, 0.3, 0.35, 0, 2.7, -2.3, '#6e4728', 'Wood');
      break;

    case 'boulder_rock':
      addSphere(g, 1.8, 0, 1.2, 0, '#787a7d', 'Granite', 1.25, 0.85, 1.05);
      addSphere(g, 1.2, 1.1, 0.75, 0.5, '#686a6e', 'Granite', 1.0, 0.75, 1.1);
      addSphere(g, 0.9, -1.0, 0.65, -0.4, '#87898c', 'Granite');
      break;

    case 'campfire':
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        addSphere(g, 0.42, Math.cos(a) * 1.4, 0.32, Math.sin(a) * 1.4, '#6e6f73', 'Cobblestone');
      }
      addBox(g, 2.1, 0.35, 0.35, 0, 0.42, 0, '#6e4423', 'Wood', 0, 0.5, 0.2);
      addBox(g, 2.1, 0.35, 0.35, 0, 0.42, 0, '#59361c', 'Wood', 0, -0.7, -0.2);
      addCone(g, 0.75, 2.1, 6, 0, 1.35, 0, '#ff6b1a', 'Neon');
      addCone(g, 0.45, 1.3, 6, 0, 1.2, 0, '#ffd43b', 'Neon');
      break;

    case 'flag_banner':
      addCyl(g, 0.14, 0.18, 9.0, 8, 0, 4.5, 0, '#cbd5e1', 'Metal');
      addSphere(g, 0.3, 0, 9.15, 0, '#ffd23f', 'Metal');
      addBox(g, 3.6, 2.1, 0.16, 1.85, 7.6, 0, tintColor || '#e33b3b', 'Fabric');
      break;

    case 'shop_stall':
      addBox(g, 8.2, 2.4, 3.8, 0, 1.2, 0, '#8c5a32', 'WoodPlanks');
      addBox(g, 0.35, 6.2, 0.35, -3.8, 3.1, -1.6, '#5c3a1f', 'Wood');
      addBox(g, 0.35, 6.2, 0.35, 3.8, 3.1, -1.6, '#5c3a1f', 'Wood');
      addBox(g, 0.35, 5.4, 0.35, -3.8, 2.7, 1.6, '#5c3a1f', 'Wood');
      addBox(g, 0.35, 5.4, 0.35, 3.8, 2.7, 1.6, '#5c3a1f', 'Wood');
      // Striped awning
      for (let i = 0; i < 6; i++) {
        addBox(g, 1.48, 0.25, 4.8, -3.7 + i * 1.48, 6.0, 0.2, i % 2 === 0 ? '#e33b3b' : '#ffffff', 'Fabric', 0.2, 0, 0);
      }
      break;

    case 'fountain':
      addCyl(g, 4.4, 4.8, 1.0, 20, 0, 0.5, 0, '#c2c5cb', 'Concrete');
      addCyl(g, 3.8, 3.8, 0.35, 20, 0, 0.95, 0, '#3ab0ff', 'Water');
      addCyl(g, 0.9, 1.2, 3.0, 12, 0, 2.2, 0, '#b5b8bf', 'Concrete');
      addCyl(g, 2.1, 1.4, 0.6, 16, 0, 3.8, 0, '#c2c5cb', 'Concrete');
      addCone(g, 0.6, 1.8, 10, 0, 4.8, 0, '#a8e8ff', 'Water');
      break;

    default:
      addBox(g, 4, 2, 4, 0, 1, 0, tintColor || '#a3a2a5', 'Plastic');
  }

  return g;
}

const storeTextureCache = new Map<number, THREE.Texture>();
const storeTexLoader = new THREE.TextureLoader();

function getStoreAssetTexture(assetId: number, onLoad?: () => void): THREE.Texture {
  const existing = storeTextureCache.get(assetId);
  if (existing) return existing;
  const tex = storeTexLoader.load(
    `/api/roblox/store/thumb/${assetId}`,
    (loaded) => {
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.needsUpdate = true;
      onLoad?.();
    },
    undefined,
    () => {
      storeTextureCache.delete(assetId);
    },
  );
  tex.colorSpace = THREE.SRGBColorSpace;
  storeTextureCache.set(assetId, tex);
  return tex;
}

let cachedContactShadowTex: THREE.CanvasTexture | null = null;

function getContactShadowTexture(): THREE.CanvasTexture {
  if (cachedContactShadowTex) return cachedContactShadowTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.42)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.18)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  cachedContactShadowTex = tex;
  return tex;
}

function buildRobloxStoreObject(
  node: SceneNode,
  wireframe: boolean,
  onTextureLoaded?: () => void,
): THREE.Group {
  const group = new THREE.Group();
  const assetId = node.robloxAssetId!;
  const tex = getStoreAssetTexture(assetId, onTextureLoaded);

  if (node.robloxStoreCategory === 'Decal') {
    const decalGeo = new THREE.BoxGeometry(6, 6, 0.2);
    const sideMat = new THREE.MeshStandardMaterial({ color: '#2b2f38', roughness: 0.75, wireframe });
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.05,
      roughness: 0.5,
      wireframe,
    });
    const panel = new THREE.Mesh(decalGeo, [sideMat, sideMat, sideMat, sideMat, faceMat, faceMat]);
    panel.position.y = 3;
    panel.castShadow = true;
    panel.receiveShadow = true;
    group.add(panel);
    return group;
  }

  // Grounded contact shadow directly on the Baseplate (no fake glowing pedestal!)
  const shadowGeo = new THREE.PlaneGeometry(5.6, 5.6);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.85,
  });
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.position.y = 0.025;
  group.add(shadowDisc);

  // Clean frameless double-sided real Roblox render standing flush on the Baseplate
  const frameGeo = new THREE.PlaneGeometry(5.8, 5.8);
  const frontMat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.08,
    roughness: 0.45,
    metalness: 0.04,
    side: THREE.DoubleSide,
    wireframe,
  });
  const frontPlane = new THREE.Mesh(frameGeo, frontMat);
  frontPlane.position.set(0, 2.9, 0);
  frontPlane.castShadow = true;
  group.add(frontPlane);

  // Cross-plane so the real Creator Store render reads cleanly from 360° camera angles
  const sidePlane = new THREE.Mesh(frameGeo, frontMat);
  sidePlane.position.set(0, 2.9, 0);
  sidePlane.rotation.y = Math.PI / 2;
  sidePlane.castShadow = true;
  group.add(sidePlane);

  return group;
}

export function buildNodeObject3D(
  node: SceneNode,
  wireframe = false,
  onTextureLoaded?: () => void,
): THREE.Object3D | null {
  // Real imported GLB/GLTF/OBJ 3D mesh
  if (node.customMeshKey) {
    const imported = getImportedMeshClone(node.customMeshKey);
    if (imported) {
      imported.name = node.id;
      imported.userData.nodeId = node.id;
      imported.position.set(node.position[0], node.position[1], node.position[2]);
      imported.rotation.set(
        THREE.MathUtils.degToRad(node.rotation[0]),
        THREE.MathUtils.degToRad(node.rotation[1]),
        THREE.MathUtils.degToRad(node.rotation[2]),
      );
      imported.scale.set(
        Math.max(0.05, node.size[0] / 4),
        Math.max(0.05, node.size[1] / 4),
        Math.max(0.05, node.size[2] / 4),
      );
      imported.visible = node.visible;
      imported.traverse((child) => {
        child.userData.nodeId = node.id;
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          m.castShadow = node.castShadow;
          m.receiveShadow = true;
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          mats.forEach((mat) => {
            if ((mat as THREE.MeshStandardMaterial).wireframe !== undefined) {
              (mat as THREE.MeshStandardMaterial).wireframe = wireframe;
            }
          });
        }
      });
      return imported;
    }
  }

  // Real Roblox Creator Store item:
  // Render true volumetric 3D model when matched/enabled, or clean grounded render cutout
  const useRealPreviewOnly =
    node.robloxAssetId &&
    (node.robloxStoreCategory === 'Decal' ||
      node.robloxRenderMode === 'real_preview' ||
      !node.presetId);

  if (useRealPreviewOnly && (node.className === 'Model' || node.className === 'Tool')) {
    const group = buildRobloxStoreObject(node, wireframe, onTextureLoaded);
    group.name = node.id;
    group.userData.nodeId = node.id;
    group.position.set(node.position[0], node.position[1], node.position[2]);
    group.rotation.set(
      THREE.MathUtils.degToRad(node.rotation[0]),
      THREE.MathUtils.degToRad(node.rotation[1]),
      THREE.MathUtils.degToRad(node.rotation[2]),
    );
    group.scale.set(
      Math.max(0.1, node.size[0] / 4),
      Math.max(0.1, node.size[1] / 4),
      Math.max(0.1, node.size[2] / 4),
    );
    group.visible = node.visible;
    group.traverse((child) => {
      child.userData.nodeId = node.id;
    });
    return group;
  }

  if (node.presetId && (node.className === 'Model' || node.className === 'Tool')) {
    const group = buildPresetModel(node.presetId, node.color);
    group.name = node.id;
    group.userData.nodeId = node.id;
    group.position.set(node.position[0], node.position[1], node.position[2]);
    group.rotation.set(
      THREE.MathUtils.degToRad(node.rotation[0]),
      THREE.MathUtils.degToRad(node.rotation[1]),
      THREE.MathUtils.degToRad(node.rotation[2]),
    );
    group.scale.set(
      Math.max(0.1, node.size[0] / 4),
      Math.max(0.1, node.size[1] / 4),
      Math.max(0.1, node.size[2] / 4),
    );
    group.visible = node.visible;
    group.traverse((child) => {
      child.userData.nodeId = node.id;
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        m.castShadow = node.castShadow;
        if (wireframe && (m.material as THREE.MeshStandardMaterial).wireframe !== undefined) {
          (m.material as THREE.MeshStandardMaterial).wireframe = true;
        }
      }
    });
    return group;
  }

  if (node.className === 'SpawnLocation') {
    const group = new THREE.Group();
    group.name = node.id;
    group.userData.nodeId = node.id;
    const baseGeo = new THREE.BoxGeometry(node.size[0], node.size[1], node.size[2]);
    const matSide = createRobloxMaterial(node.material, node.color, node.transparency, node.reflectance, wireframe);
    const matTop = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: getProceduralTexture('spawn_decal', 1, 1),
      roughness: 0.72,
      metalness: 0.0,
      wireframe,
    });
    const mesh = new THREE.Mesh(baseGeo, [matSide, matSide, matTop, matSide, matSide, matSide]);
    mesh.castShadow = node.castShadow;
    mesh.receiveShadow = true;
    mesh.userData.nodeId = node.id;
    group.add(mesh);
    group.position.set(node.position[0], node.position[1], node.position[2]);
    group.rotation.set(
      THREE.MathUtils.degToRad(node.rotation[0]),
      THREE.MathUtils.degToRad(node.rotation[1]),
      THREE.MathUtils.degToRad(node.rotation[2]),
    );
    group.visible = node.visible;
    return group;
  }

  if (node.className === 'Part' || node.className === 'WedgePart' || node.className === 'CornerWedgePart') {
    const [sx, sy, sz] = node.size;
    let geo: THREE.BufferGeometry;

    if (node.className === 'WedgePart' || node.shape === 'Wedge') {
      const shape = new THREE.Shape();
      shape.moveTo(-sz / 2, -sy / 2);
      shape.lineTo(sz / 2, -sy / 2);
      shape.lineTo(-sz / 2, sy / 2);
      shape.closePath();
      geo = new THREE.ExtrudeGeometry(shape, { depth: sx, bevelEnabled: false });
      geo.rotateY(Math.PI / 2);
      geo.center();
    } else if (node.shape === 'Ball') {
      geo = new THREE.SphereGeometry(Math.max(sx, sy, sz) / 2, 24, 18);
    } else if (node.shape === 'Cylinder') {
      geo = new THREE.CylinderGeometry(sx / 2, sx / 2, sy, 24);
    } else {
      geo = new THREE.BoxGeometry(sx, sy, sz);
    }

    const repX = Math.max(1, Math.round(sx / 4));
    const repZ = Math.max(1, Math.round(sz / 4));
    const mat = createRobloxMaterial(
      node.material,
      node.color,
      node.transparency,
      node.reflectance,
      wireframe,
      repX,
      repZ,
    );

    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = node.id;
    mesh.userData.nodeId = node.id;
    mesh.position.set(node.position[0], node.position[1], node.position[2]);
    mesh.rotation.set(
      THREE.MathUtils.degToRad(node.rotation[0]),
      THREE.MathUtils.degToRad(node.rotation[1]),
      THREE.MathUtils.degToRad(node.rotation[2]),
    );
    mesh.castShadow = node.castShadow;
    mesh.receiveShadow = true;
    mesh.visible = node.visible;
    return mesh;
  }

  if (node.className === 'PointLight' || node.className === 'SpotLight') {
    const group = new THREE.Group();
    group.name = node.id;
    group.userData.nodeId = node.id;
    group.position.set(node.position[0], node.position[1], node.position[2]);

    const colorHex = node.lightColor || '#ffe8a8';
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 14, 12),
      new THREE.MeshBasicMaterial({ color: colorHex, wireframe }),
    );
    bulb.userData.nodeId = node.id;
    group.add(bulb);

    const light = new THREE.PointLight(
      colorHex,
      (node.lightBrightness ?? 2) * 8,
      node.lightRange ?? 28,
      1.6,
    );
    group.add(light);
    group.visible = node.visible;
    return group;
  }

  return null;
}
