export type Vec3 = [number, number, number];

export type NodeClass =
  | 'Workspace'
  | 'Camera'
  | 'Terrain'
  | 'Players'
  | 'Lighting'
  | 'MaterialService'
  | 'ReplicatedFirst'
  | 'ReplicatedStorage'
  | 'ServerScriptService'
  | 'ServerStorage'
  | 'StarterGui'
  | 'StarterPack'
  | 'StarterPlayer'
  | 'Teams'
  | 'SoundService'
  | 'TextChatService'
  | 'Part'
  | 'WedgePart'
  | 'CornerWedgePart'
  | 'SpawnLocation'
  | 'Model'
  | 'Folder'
  | 'Tool'
  | 'Humanoid'
  | 'Script'
  | 'LocalScript'
  | 'PointLight'
  | 'SpotLight'
  | 'ParticleEmitter'
  | 'ScreenGui'
  | 'Frame'
  | 'TextLabel'
  | 'TextButton'
  | 'Sound';

export type PartShape = 'Block' | 'Ball' | 'Cylinder' | 'Wedge';

export type MaterialName =
  | 'Plastic'
  | 'SmoothPlastic'
  | 'Wood'
  | 'WoodPlanks'
  | 'Brick'
  | 'Concrete'
  | 'Granite'
  | 'Metal'
  | 'DiamondPlate'
  | 'Glass'
  | 'Neon'
  | 'Grass'
  | 'Sand'
  | 'Water'
  | 'Ice'
  | 'Fabric'
  | 'Cobblestone'
  | 'Slate';

export type BehaviorTag =
  | 'None'
  | 'KillBrick'
  | 'Coin'
  | 'JumpPad'
  | 'SpeedPad'
  | 'Checkpoint'
  | 'Spinning'
  | 'Floating'
  | 'Portal'
  | 'Trampoline';

export type ModelPresetId =
  | 'pine_tree'
  | 'snowy_pine'
  | 'palm_tree'
  | 'oak_tree'
  | 'modern_house'
  | 'medieval_house'
  | 'castle_tower'
  | 'sports_car'
  | 'truck'
  | 'street_lamp'
  | 'lantern'
  | 'treasure_chest'
  | 'fire_sword'
  | 'katana'
  | 'laser_blaster'
  | 'coin_model'
  | 'checkpoint_pad'
  | 'obby_platform'
  | 'kill_brick'
  | 'jump_pad'
  | 'speed_pad'
  | 'dummy_r15'
  | 'soldier_r6'
  | 'road_segment'
  | 'traffic_light'
  | 'picnic_table'
  | 'exploding_barrel'
  | 'magic_portal'
  | 'wooden_bridge'
  | 'boulder_rock'
  | 'campfire'
  | 'flag_banner'
  | 'shop_stall'
  | 'fountain';

export type ToolMode = 'select' | 'move' | 'scale' | 'rotate';

export type RibbonTab =
  | 'home'
  | 'model'
  | 'terrain'
  | 'avatar'
  | 'ui'
  | 'script'
  | 'test'
  | 'view'
  | 'plugins';

export type DevicePreview = 'desktop' | 'tablet' | 'mobile';

export type TerrainTool =
  | 'none'
  | 'sculpt_up'
  | 'sculpt_down'
  | 'smooth'
  | 'flatten'
  | 'paint';

export type TerrainMaterial = 'grass' | 'sand' | 'rock' | 'snow' | 'mud' | 'water';

export interface SceneNode {
  id: string;
  name: string;
  className: NodeClass;
  parentId: string | null;
  childrenIds?: string[];
  // Spatial properties (Parts, Models, Tools, Lights, SpawnLocation)
  position: Vec3;
  rotation: Vec3; // degrees
  size: Vec3;
  // Visual properties
  color: string;
  material: MaterialName;
  shape?: PartShape;
  transparency: number; // 0 opaque -> 1 invisible
  reflectance: number; // 0 -> 1
  castShadow: boolean;
  // Physics / Workspace flags
  anchored: boolean;
  canCollide: boolean;
  locked: boolean;
  visible: boolean;
  // Special preset reference for rich composite 3D models
  presetId?: ModelPresetId;
  behavior?: BehaviorTag;
  // Light properties
  lightColor?: string;
  lightBrightness?: number;
  lightRange?: number;
  // Script properties
  source?: string;
  enabled?: boolean;
  // GUI properties
  guiText?: string;
  guiBgColor?: string;
  guiTextColor?: string;
  guiBgTransparency?: number;
  guiPos?: [number, number]; // percentages 0-100
  guiSize?: [number, number]; // px
  guiFontSize?: number;
  guiRadius?: number;
  // Sound properties
  soundId?: string;
  soundVolume?: number;
  soundLoop?: boolean;
  // Humanoid / Rig properties
  rigType?: 'R15' | 'R6';
  walkSpeed?: number;
  jumpPower?: number;
  // Tool properties
  toolDamage?: number;
  toolHandleColor?: string;
  // Real Roblox Creator Store metadata (when inserted from live store)
  robloxAssetId?: number;
  robloxThumbnailUrl?: string | null;
  robloxCreator?: string;
  robloxStoreUrl?: string;
  robloxHasScripts?: boolean;
  robloxScriptCount?: number;
  robloxCategoryPath?: string;
  robloxStoreCategory?: 'Model' | 'MeshPart' | 'Audio' | 'Decal' | 'Plugin';
  robloxRenderMode?: '3d_model' | 'real_preview';
  customMeshKey?: string;
  // Service flag (cannot delete)
  isService?: boolean;
  archivable?: boolean;
}

export interface RobloxStoreItem {
  id: number;
  name: string;
  description: string;
  assetTypeId: number;
  category: 'Model' | 'MeshPart' | 'Audio' | 'Decal' | 'Plugin';
  categoryPath: string;
  creatorName: string;
  creatorUserId: number;
  creatorVerified: boolean;
  upVotePercent: number;
  voteCount: number;
  hasScripts: boolean;
  scriptCount: number;
  triangles: number;
  isFree: boolean;
  priceDisplay: string;
  thumbnailUrl: string | null;
  storeUrl: string;
}

export interface LightingSettings {
  clockTime: number; // 0..24
  brightness: number; // 0.2..4
  exposure: number; // 0.4..2
  ambientColor: string;
  outdoorAmbient: string;
  fogEnabled: boolean;
  fogColor: string;
  fogStart: number;
  fogEnd: number;
  globalShadows: boolean;
  technology: 'Future' | 'ShadowMap' | 'Voxel' | 'Compatibility';
  skyPreset: 'day' | 'sunset' | 'night' | 'cyber' | 'cloudy' | 'neon_city';
}

export interface TerrainConfig {
  enabled: boolean;
  resolution: number; // e.g., 48x48 vertices
  size: number; // world units (studs)
  heights: number[]; // flat array resolution*resolution
  colors: number[]; // RGB 0..1 flat array length*3
  waterLevel: number;
  showWater: boolean;
}

export interface RobloxGameSummary {
  id: number;
  name: string;
  description: string;
  rootPlaceId: number;
  placeVisits: number;
  created: string;
  updated: string;
  iconUrl: string | null;
  playUrl: string;
}

export interface CreatorProfile {
  username: string;
  displayName: string;
  avatarColor: string;
  accentColor: string;
  rigType: 'R15' | 'R6';
  bio: string;
  createdAt: string;
  // Real Roblox account data (loaded via public API proxy or official OAuth 2.0)
  robloxUserId?: number;
  avatarUrl?: string | null;
  avatarFullUrl?: string | null;
  hasVerifiedBadge?: boolean;
  followersCount?: number;
  followingsCount?: number;
  friendsCount?: number;
  profileUrl?: string;
  authMode?: 'oauth' | 'public_lookup' | 'local';
  robloxGames?: RobloxGameSummary[];
  robloxCreated?: string;
}

export interface StudioProject {
  id: string;
  name: string;
  description: string;
  templateId: string;
  updatedAt: string;
  nodes: SceneNode[];
  lighting: LightingSettings;
  terrain: TerrainConfig;
  thumbnail?: string;
  ownerUsername: string;
}

export interface OutputEntry {
  id: string;
  time: string;
  level: 'info' | 'warn' | 'error' | 'success' | 'print';
  message: string;
  source?: string;
}

export interface StudioSettings {
  snapMove: number; // studs
  snapRotate: number; // degrees
  showGrid: boolean;
  wireframe: boolean;
  useStuds: boolean;
  showStats: boolean;
  cameraSpeed: number;
  language: 'pt-BR';
}
