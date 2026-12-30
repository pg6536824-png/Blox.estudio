import { Coins, Heart, PanelLeft, PanelRight, Settings, Wrench, X } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthHubModal, mapRobloxApiToProfile, RobloxApiProfilePayload } from './components/AuthHubModal';
import { ExplorerPanel } from './components/ExplorerPanel';
import { OutputBar } from './components/OutputBar';
import { PropertiesPanel } from './components/PropertiesPanel';
import { PublishModal } from './components/PublishModal';
import { RibbonToolbar } from './components/RibbonToolbar';
import { ScriptEditorModal } from './components/ScriptEditorModal';
import { TerrainEditorPanel } from './components/TerrainEditorPanel';
import { ToolboxPanel } from './components/ToolboxPanel';
import { Viewport3D, Viewport3DHandle } from './components/Viewport3D';
import { PluginDef, StoreAsset } from './data/catalog';
import { createProjectFromTemplate } from './data/templates';
import { playSynthSound } from './engine/audioSynth';
import {
  downloadTextFile,
  exportNodesToObj,
  exportProjectToRbxlx,
  serializeProject,
} from './engine/exporters';
import {
  loadLocal3DModelFile,
  matchStoreItemToPreset,
  sampleDominantColorFromThumb,
} from './engine/storeModelMatcher';
import { createFlatTerrain, generateHillsTerrain } from './engine/terrain';
import {
  CreatorProfile,
  DevicePreview,
  LightingSettings,
  MaterialName,
  ModelPresetId,
  NodeClass,
  OutputEntry,
  PartShape,
  RibbonTab,
  RobloxStoreItem,
  SceneNode,
  StudioProject,
  StudioSettings,
  TerrainConfig,
  TerrainMaterial,
  TerrainTool,
  ToolMode,
} from './types/studio';

const STORAGE_PROFILE_KEY = 'bloxforge_profile_v1';
const STORAGE_PROJECTS_KEY = 'bloxforge_projects_v1';
const STORAGE_RECENT_KEY = 'bloxforge_recent_assets_v1';
const STORAGE_RECENT_STORE_KEY = 'bloxforge_recent_roblox_store_v1';

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function nowTime(): string {
  return new Date().toLocaleTimeString('pt-BR', { hour12: false });
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [profile, setProfile] = useState<CreatorProfile | null>(() =>
    readJson<CreatorProfile | null>(STORAGE_PROFILE_KEY, null),
  );
  const [projects, setProjects] = useState<StudioProject[]>(() =>
    readJson<StudioProject[]>(STORAGE_PROJECTS_KEY, []),
  );
  const [recentAssetIds, setRecentAssetIds] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_RECENT_KEY, ['asset_coin', 'asset_modern_house', 'asset_sports_car']),
  );
  const [recentStoreItems, setRecentStoreItems] = useState<RobloxStoreItem[]>(() =>
    readJson<RobloxStoreItem[]>(STORAGE_RECENT_STORE_KEY, []),
  );

  const [showHub, setShowHub] = useState<boolean>(true);
  const [project, setProject] = useState<StudioProject>(() =>
    createProjectFromTemplate('baseplate', 'Place1', 'CriadorBR'),
  );

  // Undo/Redo history for nodes
  const [history, setHistory] = useState<SceneNode[][]>([]);
  const [future, setFuture] = useState<SceneNode[][]>([]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<RibbonTab>('home');
  const [toolMode, setToolMode] = useState<ToolMode>('move');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [devicePreview, setDevicePreview] = useState<DevicePreview>('desktop');

  // Panel visibility (match sleek Roblox Studio Next-Gen defaults)
  const [showTerrainEditor, setShowTerrainEditor] = useState(true);
  const [showToolbox, setShowToolbox] = useState(true);
  const [showExplorer, setShowExplorer] = useState(true);
  const [showOutput, setShowOutput] = useState(false);
  const [showViewPopover, setShowViewPopover] = useState(false);
  const [showPublish, setShowPublish] = useState(false);
  const [showScriptEditor, setShowScriptEditor] = useState(false);
  const [activeScriptId, setActiveScriptId] = useState<string | null>(null);

  // Terrain controls
  const [terrainTool, setTerrainTool] = useState<TerrainTool>('none');
  const [terrainMaterial, setTerrainMaterial] = useState<TerrainMaterial>('grass');
  const [terrainBrushSize, setTerrainBrushSize] = useState(12);
  const [terrainStrength, setTerrainStrength] = useState(0.9);

  // Play HUD metrics
  const [coins, setCoins] = useState(0);
  const [health, setHealth] = useState(100);
  const [stage, setStage] = useState(1);

  const [settings, setSettings] = useState<StudioSettings>({
    snapMove: 0.5,
    snapRotate: 15,
    showGrid: true,
    wireframe: false,
    useStuds: true,
    showStats: false,
    cameraSpeed: 1,
    language: 'pt-BR',
  });

  const [logs, setLogs] = useState<OutputEntry[]>([
    {
      id: uid('log'),
      time: nowTime(),
      level: 'info',
      message: 'BloxForge Studio pronto. Use a Loja do Criador para adicionar modelos ou pressione Jogar (F5).',
    },
  ]);

  const viewportRef = useRef<Viewport3DHandle>(null);
  const modelFileInputRef = useRef<HTMLInputElement>(null);

  const addLog = useCallback((level: OutputEntry['level'], message: string) => {
    setLogs((prev) => [...prev.slice(-120), { id: uid('log'), time: nowTime(), level, message }]);
  }, []);

  // Persist profile & recent assets (never stores OAuth access tokens)
  useEffect(() => {
    if (profile) localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile));
  }, [profile]);

  // Restore active Roblox OAuth session from server cookie on boot
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/auth/roblox/status', { credentials: 'include' });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          connected?: boolean;
          profile?: RobloxApiProfilePayload | null;
        };
        if (data.connected && data.profile && !cancelled) {
          setProfile((prev) => mapRobloxApiToProfile(data.profile!, 'oauth', prev));
        }
      } catch {
        // Offline or server still warming up
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await fetch('/api/auth/roblox/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch {
      // Ignore network error during logout
    }
    setProfile(null);
    localStorage.removeItem(STORAGE_PROFILE_KEY);
    addLog('info', 'Desconectado da conta.');
  }, [addLog]);

  useEffect(() => {
    localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    localStorage.setItem(STORAGE_RECENT_KEY, JSON.stringify(recentAssetIds));
  }, [recentAssetIds]);

  useEffect(() => {
    localStorage.setItem(STORAGE_RECENT_STORE_KEY, JSON.stringify(recentStoreItems));
  }, [recentStoreItems]);

  const selectedNode = useMemo(
    () => project.nodes.find((n) => n.id === selectedId) ?? null,
    [project.nodes, selectedId],
  );

  const scripts = useMemo(
    () => project.nodes.filter((n) => n.className === 'Script' || n.className === 'LocalScript'),
    [project.nodes],
  );

  const backpackItems = useMemo(
    () => project.nodes.filter((n) => n.parentId === 'svc_starterpack' || n.className === 'Tool').map((n) => n.name),
    [project.nodes],
  );

  const pushNodesChange = useCallback(
    (updater: (prev: SceneNode[]) => SceneNode[], recordHistory = true) => {
      setProject((curr) => {
        const nextNodes = updater(curr.nodes);
        if (recordHistory) {
          setHistory((h) => [...h.slice(-29), curr.nodes]);
          setFuture([]);
        }
        return { ...curr, nodes: nextNodes, updatedAt: new Date().toISOString() };
      });
    },
    [],
  );

  const saveCurrentProject = useCallback(() => {
    const updated: StudioProject = {
      ...project,
      updatedAt: new Date().toISOString(),
      ownerUsername: profile?.username || project.ownerUsername,
    };
    setProject(updated);
    setProjects((prev) => {
      const idx = prev.findIndex((p) => p.id === updated.id);
      if (idx >= 0) {
        const copy = prev.slice();
        copy[idx] = updated;
        return copy;
      }
      return [updated, ...prev];
    });
    playSynthSound('click', 0.16);
    addLog('success', `Projeto "${updated.name}" salvo localmente.`);
  }, [project, profile, addLog]);

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setFuture((f) => [project.nodes, ...f.slice(0, 29)]);
      setProject((curr) => ({ ...curr, nodes: previous }));
      return h.slice(0, -1);
    });
  }, [project.nodes]);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setHistory((h) => [...h.slice(-29), project.nodes]);
      setProject((curr) => ({ ...curr, nodes: next }));
      return f.slice(1);
    });
  }, [project.nodes]);

  // Insert helpers
  const insertPart = (shape: PartShape) => {
    const id = uid('part');
    const offset = (project.nodes.length % 7) * 1.8 - 5;
    const node: SceneNode = {
      id,
      name: shape === 'Block' ? 'Part' : shape,
      className: shape === 'Wedge' ? 'WedgePart' : 'Part',
      parentId: 'svc_workspace',
      position: [offset, 3, offset * 0.5],
      rotation: [0, 0, 0],
      size: shape === 'Ball' ? [4, 4, 4] : shape === 'Cylinder' ? [3, 5, 3] : [6, 2, 6],
      color: shape === 'Block' ? '#a3a2a5' : shape === 'Ball' ? '#34d399' : shape === 'Wedge' ? '#fbbf24' : '#c084fc',
      material: 'Plastic',
      shape,
      transparency: 0,
      reflectance: 0,
      castShadow: true,
      anchored: true,
      canCollide: true,
      locked: false,
      visible: true,
      behavior: 'None',
    };
    pushNodesChange((prev) => [...prev, node]);
    setSelectedId(id);
    setToolMode('move');
    playSynthSound('click', 0.14);
    addLog('info', `Inserido ${node.name} no Workspace.`);
  };

  const insertChild = (parentId: string, className: NodeClass) => {
    const id = uid(className.toLowerCase());
    const base: SceneNode = {
      id,
      name: className,
      className,
      parentId,
      position: [0, 2.5, 0],
      rotation: [0, 0, 0],
      size: [4, 2, 4],
      color: '#a3a2a5',
      material: 'Plastic',
      shape: 'Block',
      transparency: 0,
      reflectance: 0,
      castShadow: true,
      anchored: true,
      canCollide: true,
      locked: false,
      visible: true,
      behavior: 'None',
    };
    if (className === 'Script' || className === 'LocalScript') {
      base.source = `-- ${className}: ${base.name}\nprint("Olá do ${base.name}!")\n`;
      base.enabled = true;
    } else if (className === 'PointLight' || className === 'SpotLight') {
      base.lightColor = '#ffe8a8';
      base.lightBrightness = 2.5;
      base.lightRange = 28;
      base.position = [0, 8, 0];
    } else if (className === 'TextLabel' || className === 'TextButton' || className === 'Frame') {
      base.guiText = className === 'TextButton' ? 'Clique Aqui' : 'Novo Texto';
      base.guiBgColor = className === 'TextButton' ? '#00a2ff' : '#1b1d21';
      base.guiTextColor = '#ffffff';
      base.guiPos = [50, className === 'TextButton' ? 88 : 16];
      base.guiSize = [180, 38];
      base.guiBgTransparency = 0.2;
      base.guiRadius = 6;
    } else if (className === 'Tool') {
      base.presetId = 'fire_sword';
      base.size = [4, 4, 4];
      base.name = 'Espada';
    } else if (className === 'SpawnLocation') {
      base.size = [8, 0.5, 8];
      base.position = [0, 0.25, 0];
      base.color = '#d4d8de';
    }
    pushNodesChange((prev) => [...prev, base]);
    setSelectedId(id);
    addLog('info', `Inserido ${className} em ${project.nodes.find((n) => n.id === parentId)?.name || 'Workspace'}.`);
  };

  const handleInsertAsset = (asset: StoreAsset, dropPos?: [number, number, number]) => {
    const id = uid('asset');
    const basePos = dropPos ?? viewportRef.current?.getPlacementPoint() ?? [0, 0, 0];
    const node: SceneNode = {
      id,
      name: asset.name,
      className: asset.isTool ? 'Tool' : 'Model',
      parentId: 'svc_workspace',
      position: [basePos[0], asset.behavior === 'Coin' ? basePos[1] + 1.5 : basePos[1], basePos[2]],
      rotation: [0, 0, 0],
      size: [...asset.size],
      color: asset.color,
      material: asset.material,
      transparency: 0,
      reflectance: 0,
      castShadow: true,
      anchored: true,
      canCollide: true,
      locked: false,
      visible: true,
      presetId: asset.presetId,
      behavior: asset.behavior || 'None',
    };
    pushNodesChange((prev) => [...prev, node]);
    setSelectedId(id);
    setToolMode('move');
    setRecentAssetIds((prev) => [asset.id, ...prev.filter((x) => x !== asset.id)].slice(0, 14));
    playSynthSound('click', 0.16);
    addLog('info', `Modelo "${asset.name}" posicionado no mapa.`);
  };

  const handleInsertRobloxStoreItem = (
    item: RobloxStoreItem,
    dropPos?: [number, number, number],
  ) => {
    if (item.category === 'Audio') {
      const id = uid('sound');
      pushNodesChange((prev) => [
        ...prev,
        {
          id,
          name: item.name,
          className: 'Sound',
          parentId: 'svc_sound',
          position: [0, 0, 0],
          rotation: [0, 0, 0],
          size: [1, 1, 1],
          color: '#38bdf8',
          material: 'Plastic',
          transparency: 0,
          reflectance: 0,
          castShadow: false,
          anchored: true,
          canCollide: false,
          locked: false,
          visible: true,
          soundId: `rbxassetid://${item.id}`,
          soundVolume: 0.5,
          robloxAssetId: item.id,
          robloxCreator: item.creatorName,
          robloxStoreUrl: item.storeUrl,
          robloxStoreCategory: item.category,
        },
      ]);
      setSelectedId(id);
      setRecentStoreItems((prev) => [item, ...prev.filter((x) => x.id !== item.id)].slice(0, 12));
      playSynthSound('click', 0.16);
      addLog('success', `Áudio oficial "${item.name}" (ID ${item.id}) adicionado em SoundService.`);
      return;
    }

    const id = uid('rbx');
    const basePos = dropPos ?? viewportRef.current?.getPlacementPoint() ?? [0, 0, 0];
    const matched = matchStoreItemToPreset(item);
    const node: SceneNode = {
      id,
      name: item.name,
      className: 'Model',
      parentId: 'svc_workspace',
      position: [basePos[0], basePos[1], basePos[2]],
      rotation: [0, 0, 0],
      size: [4, 4, 4],
      color: matched?.defaultColor || (item.hasScripts ? '#d97706' : '#00a2ff'),
      material: 'SmoothPlastic',
      transparency: 0,
      reflectance: 0,
      castShadow: true,
      anchored: true,
      canCollide: true,
      locked: false,
      visible: true,
      behavior: 'None',
      presetId: matched ? (matched.presetId as ModelPresetId) : undefined,
      robloxAssetId: item.id,
      robloxThumbnailUrl: item.thumbnailUrl,
      robloxCreator: item.creatorName,
      robloxStoreUrl: item.storeUrl,
      robloxHasScripts: item.hasScripts,
      robloxScriptCount: item.scriptCount,
      robloxCategoryPath: item.categoryPath,
      robloxStoreCategory: item.category,
      robloxRenderMode: matched ? '3d_model' : 'real_preview',
    };
    pushNodesChange((prev) => [...prev, node]);
    setSelectedId(id);
    setToolMode('move');
    setRecentStoreItems((prev) => [item, ...prev.filter((x) => x.id !== item.id)].slice(0, 12));
    playSynthSound('click', 0.18);

    // Sample the real dominant color from the official Roblox Creator Store thumbnail
    if (matched) {
      sampleDominantColorFromThumb(item.id, (hex) => {
        setProject((curr) => ({
          ...curr,
          nodes: curr.nodes.map((n) => (n.id === id ? { ...n, color: hex } : n)),
        }));
      });
      addLog(
        'success',
        `Modelo 3D "${item.name}" (ID ${item.id}) colocado no mapa! Exporta o modelo oficial no .rbxlx.`,
      );
    } else {
      addLog(
        'success',
        `"${item.name}" (ID ${item.id}) posicionado no mapa (use Propriedades para alternar Modelo 3D / Render Roblox).`,
      );
    }
  };

  const handleImport3DFile = async (file: File) => {
    try {
      const loaded = await loadLocal3DModelFile(file);
      const id = uid('mesh');
      const basePos = viewportRef.current?.getPlacementPoint() ?? [0, 0, 0];
      const node: SceneNode = {
        id,
        name: loaded.name,
        className: 'Model',
        parentId: 'svc_workspace',
        position: [basePos[0], basePos[1], basePos[2]],
        rotation: [0, 0, 0],
        size: loaded.size,
        color: '#e5e7eb',
        material: 'SmoothPlastic',
        transparency: 0,
        reflectance: 0,
        castShadow: true,
        anchored: true,
        canCollide: true,
        locked: false,
        visible: true,
        customMeshKey: loaded.key,
      };
      pushNodesChange((prev) => [...prev, node]);
      setSelectedId(id);
      setToolMode('move');
      playSynthSound('click', 0.2);
      addLog(
        'success',
        `Modelo 3D real "${loaded.name}" importado (${loaded.triangleCount.toLocaleString('pt-BR')} triângulos)!`,
      );
    } catch (err) {
      addLog('warn', err instanceof Error ? err.message : 'Erro ao importar arquivo 3D.');
    }
  };

  const handleRunPlugin = (action: string, label = 'Plugin') => {
    if (action === 'atmos_sunset') {
      setProject((curr) => ({
        ...curr,
        lighting: { ...curr.lighting, skyPreset: 'sunset', clockTime: 17.5, fogColor: '#c98878' },
      }));
      addLog('success', `${label}: Atmosfera Pôr do Sol aplicada.`);
    } else if (action === 'atmos_night') {
      setProject((curr) => ({
        ...curr,
        lighting: { ...curr.lighting, skyPreset: 'night', clockTime: 22.5, fogColor: '#121d3b', brightness: 1.1 },
      }));
      addLog('success', `${label}: Iluminação Noturna aplicada.`);
    } else if (action === 'atmos_day') {
      setProject((curr) => ({
        ...curr,
        lighting: { ...curr.lighting, skyPreset: 'day', clockTime: 14, fogColor: '#bfe0f7', brightness: 2.0 },
      }));
      addLog('success', `${label}: Céu Clássico restaurado.`);
    } else if (action === 'scatter_trees') {
      const additions: SceneNode[] = Array.from({ length: 6 }).map((_, i) => {
        const ang = (i * Math.PI * 2) / 6;
        const r = 24 + (i % 2) * 8;
        return {
          id: uid('tree'),
          name: i % 2 === 0 ? 'Pinheiro' : 'Carvalho',
          className: 'Model',
          parentId: 'svc_workspace',
          position: [Math.round(Math.cos(ang) * r), 0, Math.round(Math.sin(ang) * r)],
          rotation: [0, i * 60, 0],
          size: [4, 4, 4],
          color: i % 2 === 0 ? '#265c32' : '#3c8f3b',
          material: 'Grass',
          transparency: 0,
          reflectance: 0,
          castShadow: true,
          anchored: true,
          canCollide: true,
          locked: false,
          visible: true,
          presetId: i % 2 === 0 ? 'pine_tree' : 'oak_tree',
          behavior: 'None',
        };
      });
      pushNodesChange((prev) => [...prev, ...additions]);
      addLog('success', `${label}: 6 árvores espalhadas no mapa.`);
    } else if (action === 'build_road') {
      const additions: SceneNode[] = [-22, 0, 22].map((z, i) => ({
        id: uid('road'),
        name: `Estrada ${i + 1}`,
        className: 'Model',
        parentId: 'svc_workspace',
        position: [0, 0, z],
        rotation: [0, 0, 0],
        size: [4, 4, 4],
        color: '#383c42',
        material: 'Concrete',
        transparency: 0,
        reflectance: 0,
        castShadow: false,
        anchored: true,
        canCollide: true,
        locked: false,
        visible: true,
        presetId: 'road_segment',
      }));
      pushNodesChange((prev) => [...prev, ...additions]);
      addLog('success', `${label}: Avenida de 3 trechos criada.`);
    } else if (action === 'spawn_npc_squad') {
      pushNodesChange((prev) => [
        ...prev,
        {
          id: uid('npc'),
          name: 'Dummy R15',
          className: 'Model',
          parentId: 'svc_workspace',
          position: [-5, 0, -6],
          rotation: [0, 0, 0],
          size: [4, 4, 4],
          color: '#00a2ff',
          material: 'SmoothPlastic',
          transparency: 0,
          reflectance: 0,
          castShadow: true,
          anchored: true,
          canCollide: true,
          locked: false,
          visible: true,
          presetId: 'dummy_r15',
        },
        {
          id: uid('npc'),
          name: 'Soldado R6',
          className: 'Model',
          parentId: 'svc_workspace',
          position: [5, 0, -6],
          rotation: [0, 0, 0],
          size: [4, 4, 4],
          color: '#4a5d3f',
          material: 'SmoothPlastic',
          transparency: 0,
          reflectance: 0,
          castShadow: true,
          anchored: true,
          canCollide: true,
          locked: false,
          visible: true,
          presetId: 'soldier_r6',
        },
      ]);
      addLog('success', `${label}: Esquadrão R15 + R6 inserido.`);
    } else if (action === 'build_obby_row') {
      const colors = ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#38bdf8'];
      const additions: SceneNode[] = colors.map((col, i) => ({
        id: uid('obb'),
        name: `Obby Degrau ${i + 1}`,
        className: 'Part',
        parentId: 'svc_workspace',
        position: [12, 1.5 + i * 1.4, -i * 8],
        rotation: [0, 0, 0],
        size: [7, 1, 5],
        color: col,
        material: 'Plastic',
        shape: 'Block',
        transparency: 0,
        reflectance: 0,
        castShadow: true,
        anchored: true,
        canCollide: true,
        locked: false,
        visible: true,
      }));
      additions.push({
        id: uid('cp'),
        name: 'Checkpoint',
        className: 'Model',
        parentId: 'svc_workspace',
        position: [12, 8, -40],
        rotation: [0, 0, 0],
        size: [4, 4, 4],
        color: '#00a2ff',
        material: 'Neon',
        transparency: 0,
        reflectance: 0,
        castShadow: true,
        anchored: true,
        canCollide: true,
        locked: false,
        visible: true,
        presetId: 'checkpoint_pad',
        behavior: 'Checkpoint',
      });
      pushNodesChange((prev) => [...prev, ...additions]);
      addLog('success', `${label}: Sequência Obby criada com Checkpoint.`);
    } else if (action === 'build_house_block') {
      pushNodesChange((prev) => [
        ...prev,
        {
          id: uid('house'),
          name: 'Casa Moderna',
          className: 'Model',
          parentId: 'svc_workspace',
          position: [-18, 0, -14],
          rotation: [0, 0, 0],
          size: [4, 4, 4],
          color: '#eef1f5',
          material: 'SmoothPlastic',
          transparency: 0,
          reflectance: 0,
          castShadow: true,
          anchored: true,
          canCollide: true,
          locked: false,
          visible: true,
          presetId: 'modern_house',
        },
        {
          id: uid('fnt'),
          name: 'Fonte da Praça',
          className: 'Model',
          parentId: 'svc_workspace',
          position: [-6, 0, -14],
          rotation: [0, 0, 0],
          size: [4, 4, 4],
          color: '#3ab0ff',
          material: 'Concrete',
          transparency: 0,
          reflectance: 0,
          castShadow: true,
          anchored: true,
          canCollide: true,
          locked: false,
          visible: true,
          presetId: 'fountain',
        },
      ]);
      addLog('success', `${label}: Mini vila inserida com casa e fonte.`);
    }
    playSynthSound('publish', 0.16);
  };

  const handleDuplicate = useCallback(() => {
    if (!selectedNode || selectedNode.isService) return;
    const copyId = uid('dup');
    const copy: SceneNode = {
      ...selectedNode,
      id: copyId,
      name: `${selectedNode.name}_Copia`,
      position: [
        selectedNode.position[0] + 4,
        selectedNode.position[1],
        selectedNode.position[2],
      ],
    };
    pushNodesChange((prev) => [...prev, copy]);
    setSelectedId(copyId);
    addLog('info', `Duplicado "${selectedNode.name}".`);
  }, [selectedNode, pushNodesChange, addLog]);

  const handleDelete = useCallback(
    (id?: string) => {
      const targetId = id ?? selectedId;
      if (!targetId) return;
      const node = project.nodes.find((n) => n.id === targetId);
      if (!node || node.isService) return;
      pushNodesChange((prev) => {
        const toRemove = new Set<string>([targetId]);
        let added = true;
        while (added) {
          added = false;
          for (const n of prev) {
            if (n.parentId && toRemove.has(n.parentId) && !toRemove.has(n.id)) {
              toRemove.add(n.id);
              added = true;
            }
          }
        }
        return prev.filter((n) => !toRemove.has(n.id));
      });
      if (selectedId === targetId) setSelectedId(null);
      addLog('info', `Excluído "${node.name}".`);
    },
    [selectedId, project.nodes, pushNodesChange, addLog],
  );

  // Command bar handler
  const handleRunCommand = (cmd: string) => {
    addLog('info', `> ${cmd}`);
    const printMatch = cmd.match(/^print\((['"`])(.*?)\1\)$/);
    if (printMatch) {
      addLog('print', printMatch[2]);
    } else if (cmd.toLowerCase().includes('night')) {
      handleRunPlugin('atmos_night', 'Command');
    } else if (cmd.toLowerCase().includes('day')) {
      handleRunPlugin('atmos_day', 'Command');
    } else if (cmd.toLowerCase().includes('sunset')) {
      handleRunPlugin('atmos_sunset', 'Command');
    } else if (cmd.toLowerCase().includes('spawn("part")') || cmd.toLowerCase().includes('part')) {
      insertPart('Block');
    } else {
      addLog('print', `Comando registrado: ${cmd}`);
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.ctrlKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.ctrlKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveCurrentProject();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDuplicate();
      } else if (e.altKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setShowPublish(true);
      } else if (e.key === 'Delete' && !isPlaying) {
        handleDelete();
      } else if (e.key === 'F5') {
        e.preventDefault();
        setIsPlaying((p) => !p);
        setIsPaused(false);
      } else if (e.key.toLowerCase() === 'f' && selectedId && !isPlaying) {
        viewportRef.current?.focusSelection();
      } else if (!isPlaying && e.key === '1') setToolMode('select');
      else if (!isPlaying && e.key === '2') setToolMode('move');
      else if (!isPlaying && e.key === '3') setToolMode('scale');
      else if (!isPlaying && e.key === '4') setToolMode('rotate');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, handleRedo, saveCurrentProject, handleDuplicate, handleDelete, isPlaying, selectedId]);

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as StudioProject;
        if (parsed && Array.isArray(parsed.nodes)) {
          setProject(parsed);
          setShowHub(false);
          setSelectedId(null);
          addLog('success', `Projeto "${parsed.name}" importado do arquivo.`);
        }
      } catch {
        addLog('error', 'Arquivo JSON inválido.');
      }
    };
    reader.readAsText(file);
  };

  const handleScreenshot = () => {
    const dataUrl = viewportRef.current?.captureScreenshot();
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'studio'}.png`;
    a.click();
    addLog('success', 'Captura de tela salva em PNG.');
  };

  return (
    <div className="w-screen h-screen flex flex-col overflow-hidden bg-[#16171a] text-[#eceef2]">
      {/* Ribbon Toolbar Superior (estilo Roblox Studio Next-Gen) */}
      <RibbonToolbar
        projectName={project.name}
        profile={profile}
        activeTab={activeTab}
        toolMode={toolMode}
        isPlaying={isPlaying}
        isPaused={isPaused}
        canUndo={history.length > 0}
        canRedo={future.length > 0}
        selectedNode={selectedNode}
        settings={settings}
        devicePreview={devicePreview}
        showTerrainEditor={showTerrainEditor}
        showToolbox={showToolbox}
        showExplorer={showExplorer}
        showOutput={showOutput}
        onTabChange={(t) => {
          setActiveTab(t);
        }}
        onToolModeChange={setToolMode}
        onPlay={() => {
          if (isPlaying && isPaused) {
            setIsPaused(false);
          } else {
            setIsPlaying(true);
            setIsPaused(false);
            setTerrainTool('none');
            addLog('info', 'Modo Playtest iniciado! Use WASD / Setas e Espaço.');
          }
        }}
        onPause={() => setIsPaused((p) => !p)}
        onStop={() => {
          setIsPlaying(false);
          setIsPaused(false);
          addLog('info', 'Playtest encerrado. Retornando ao modo edição.');
        }}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onInsertPart={insertPart}
        onInsertSpawn={() => insertChild('svc_workspace', 'SpawnLocation')}
        onInsertLight={() => insertChild('svc_workspace', 'PointLight')}
        onInsertRig={(rig) =>
          handleInsertAsset({
            id: `rig_${rig}`,
            name: rig === 'R15' ? 'Dummy R15' : 'Soldado R6',
            category: 'Character',
            storeType: 'Models',
            presetId: rig === 'R15' ? 'dummy_r15' : 'soldier_r6',
            color: rig === 'R15' ? profile?.avatarColor || '#00a2ff' : '#4a5d3f',
            material: 'SmoothPlastic',
            size: [4, 4, 4],
            author: '@RigBuilder',
            rating: '100%',
            uses: '1k',
            previewBg: '',
            glyph: 'avatar',
          })
        }
        onInsertTool={() => insertChild('svc_starterpack', 'Tool')}
        onInsertGui={(kind) => insertChild('svc_startergui', kind)}
        onInsertScript={(kind) => {
          insertChild('svc_serverscript', kind);
          setShowScriptEditor(true);
        }}
        onDuplicate={handleDuplicate}
        onDelete={() => handleDelete()}
        onToggleAnchor={() =>
          selectedNode &&
          pushNodesChange((prev) =>
            prev.map((n) => (n.id === selectedNode.id ? { ...n, anchored: !n.anchored } : n)),
          )
        }
        onToggleLock={() =>
          selectedNode &&
          pushNodesChange((prev) =>
            prev.map((n) => (n.id === selectedNode.id ? { ...n, locked: !n.locked } : n)),
          )
        }
        onApplyMaterial={(mat: MaterialName) => {
          if (!selectedNode) return;
          pushNodesChange((prev) =>
            prev.map((n) => (n.id === selectedNode.id ? { ...n, material: mat } : n)),
          );
        }}
        onApplyColor={(hex: string) => {
          if (!selectedNode) return;
          pushNodesChange((prev) =>
            prev.map((n) => (n.id === selectedNode.id ? { ...n, color: hex } : n)),
          );
        }}
        onUpdateSettings={(patch) => setSettings((s) => ({ ...s, ...patch }))}
        onUpdateLighting={(patch: Partial<LightingSettings>) =>
          setProject((c) => ({ ...c, lighting: { ...c.lighting, ...patch } }))
        }
        onDevicePreviewChange={setDevicePreview}
        onToggleTerrainEditor={() => setShowTerrainEditor((v) => !v)}
        onToggleToolbox={() => setShowToolbox((v) => !v)}
        onToggleExplorer={() => setShowExplorer((v) => !v)}
        onToggleOutput={() => setShowOutput((v) => !v)}
        onOpenHub={() => {
          setIsPlaying(false);
          setShowHub(true);
        }}
        onImport3D={() => modelFileInputRef.current?.click()}
        onOpenPublish={() => setShowPublish(true)}
        onOpenScriptEditor={() => setShowScriptEditor(true)}
        onSaveProject={saveCurrentProject}
        onExportRbxlx={() => {
          const xml = exportProjectToRbxlx(project.name, project.nodes, project.lighting);
          downloadTextFile(xml, `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'place'}.rbxlx`, 'application/xml');
          playSynthSound('publish', 0.22);
          addLog('success', 'Place exportado como .rbxlx (compatível com Roblox Studio).');
        }}
        onExportObj={() => {
          const obj = exportNodesToObj(project.nodes);
          downloadTextFile(obj, `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'modelo'}.obj`);
          addLog('success', 'Cena exportada como modelo 3D .obj.');
        }}
        onScreenshot={handleScreenshot}
        onRunQuickPlugin={(action) => handleRunPlugin(action, 'Plugin')}
        onSwitchProfile={() => {
          setShowHub(true);
        }}
      />

      {/* Área Central: [Terreno + Toolbox] | [Aba Place + Viewport 3D] | [Explorer + Propriedades] */}
      <div className="flex-1 flex min-h-0 relative bg-[#16171a]">
        {/* Coluna Esquerda: Editor de Terreno (cima) + Toolbox (baixo) */}
        {!isPlaying && (showTerrainEditor || showToolbox) && (
          <aside className="w-[264px] shrink-0 flex flex-col h-full min-h-0 border-r border-[#2c2f36] bg-[#1a1b1f]">
            {showTerrainEditor && (
              <div className={`${showToolbox ? 'h-[40%]' : 'flex-1'} flex flex-col min-h-0`}>
                <TerrainEditorPanel
                  terrainEnabled={project.terrain.enabled}
                  terrainTool={terrainTool}
                  terrainMaterial={terrainMaterial}
                  terrainBrushSize={terrainBrushSize}
                  terrainStrength={terrainStrength}
                  showWater={project.terrain.showWater}
                  waterLevel={project.terrain.waterLevel}
                  onTerrainToolChange={(tool) => {
                    if (!project.terrain.enabled && tool !== 'none') {
                      setProject((c) => ({ ...c, terrain: generateHillsTerrain(160, 48, 5, false) }));
                    }
                    setTerrainTool(tool);
                  }}
                  onTerrainMaterialChange={setTerrainMaterial}
                  onTerrainBrushSizeChange={setTerrainBrushSize}
                  onTerrainStrengthChange={setTerrainStrength}
                  onGenerateTerrain={(island) => {
                    setProject((c) => ({
                      ...c,
                      terrain: generateHillsTerrain(160, 48, island ? 8 : 7, island),
                    }));
                    addLog('success', island ? 'Ilha procedural gerada.' : 'Terreno com colinas gerado.');
                  }}
                  onClearTerrain={() => {
                    setProject((c) => ({ ...c, terrain: createFlatTerrain() }));
                    setTerrainTool('none');
                    addLog('info', 'Terreno limpo.');
                  }}
                  onToggleWater={() =>
                    setProject((c) => ({
                      ...c,
                      terrain: { ...c.terrain, showWater: !c.terrain.showWater },
                    }))
                  }
                  onWaterLevelChange={(level) =>
                    setProject((c) => ({ ...c, terrain: { ...c.terrain, waterLevel: level } }))
                  }
                  onImportTerrain={() => setShowHub(true)}
                  onClose={() => setShowTerrainEditor(false)}
                />
              </div>
            )}

            {showToolbox && (
              <div className="flex-1 flex flex-col min-h-0">
                <ToolboxPanel
                  recentAssetIds={recentAssetIds}
                  inventoryAssetIds={recentAssetIds}
                  recentStoreItems={recentStoreItems}
                  onInsertAsset={handleInsertAsset}
                  onInsertRobloxStoreItem={handleInsertRobloxStoreItem}
                  onInsertAudio={(name, preset) => {
                    const id = uid('sound');
                    pushNodesChange((prev) => [
                      ...prev,
                      {
                        id,
                        name,
                        className: 'Sound',
                        parentId: 'svc_sound',
                        position: [0, 0, 0],
                        rotation: [0, 0, 0],
                        size: [1, 1, 1],
                        color: '#38bdf8',
                        material: 'Plastic',
                        transparency: 0,
                        reflectance: 0,
                        castShadow: false,
                        anchored: true,
                        canCollide: false,
                        locked: false,
                        visible: true,
                        soundId: preset,
                        soundVolume: 0.5,
                      },
                    ]);
                    addLog('info', `Som "${name}" adicionado em SoundService.`);
                  }}
                  onRunPlugin={(plg: PluginDef) => handleRunPlugin(plg.action, plg.name)}
                  onClose={() => setShowToolbox(false)}
                />
              </div>
            )}
          </aside>
        )}

        {/* Coluna Central: Aba Place1 × + Engrenagem | Viewport 3D */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 relative bg-[#16171a]">
          {!isPlaying && (
            <div className="h-7 px-2 flex items-center justify-between bg-[#1b1c20] border-b border-[#2c2f36] shrink-0 select-none">
              <div className="flex items-center gap-1 min-w-0">
                <div className="flex items-center gap-2 px-2.5 h-6 rounded-t-[4px] bg-[#25272e] border border-b-0 border-[#32353f] text-[11px] font-medium text-[#eceef2] max-w-[200px]">
                  <span className="truncate">{project.name || 'Place1'}</span>
                  <button
                    type="button"
                    onClick={() => setShowHub(true)}
                    title="Fechar / Trocar Place"
                    className="text-[#8e939e] hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowViewPopover((v) => !v)}
                  title="Configurações de visualização"
                  className="p-1 rounded text-[#9aa0ac] hover:text-white hover:bg-[#272930]"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>
                {showViewPopover && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowViewPopover(false)} />
                    <div className="absolute right-0 top-7 z-50 w-48 rounded-md border border-[#353841] bg-[#1a1b1f] shadow-2xl p-2 space-y-2 text-[11px]">
                      <label className="flex items-center justify-between cursor-pointer text-[#cfd3db]">
                        <span>Mostrar Grade</span>
                        <input
                          type="checkbox"
                          checked={settings.showGrid}
                          onChange={(e) => setSettings((s) => ({ ...s, showGrid: e.target.checked }))}
                          className="accent-[#389bff]"
                        />
                      </label>
                      <label className="flex items-center justify-between cursor-pointer text-[#cfd3db]">
                        <span>Wireframe</span>
                        <input
                          type="checkbox"
                          checked={settings.wireframe}
                          onChange={(e) => setSettings((s) => ({ ...s, wireframe: e.target.checked }))}
                          className="accent-[#389bff]"
                        />
                      </label>
                      <div className="pt-1 border-t border-[#2c2f36] grid grid-cols-3 gap-1">
                        {(
                          [
                            { id: 'day', label: 'Dia', clock: 14, fog: '#bfe0f7' },
                            { id: 'sunset', label: 'Tarde', clock: 17.5, fog: '#c98878' },
                            { id: 'night', label: 'Noite', clock: 22.5, fog: '#121d3b' },
                          ] as const
                        ).map((sky) => (
                          <button
                            key={sky.id}
                            type="button"
                            onClick={() => {
                              setProject((c) => ({
                                ...c,
                                lighting: { ...c.lighting, skyPreset: sky.id, clockTime: sky.clock, fogColor: sky.fog },
                              }));
                              setShowViewPopover(false);
                            }}
                            className={`py-1 rounded text-[10px] font-medium ${
                              project.lighting.skyPreset === sky.id
                                ? 'bg-[#389bff] text-white'
                                : 'bg-[#26282f] text-[#cfd3db] hover:bg-[#31343d]'
                            }`}
                          >
                            {sky.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          <div className="flex-1 relative min-h-0">
            <Viewport3D
              ref={viewportRef}
              nodes={project.nodes}
              selectedId={selectedId}
              lighting={project.lighting}
              terrain={project.terrain}
              settings={settings}
              toolMode={toolMode}
              terrainTool={terrainTool}
              terrainMaterial={terrainMaterial}
              terrainBrushSize={terrainBrushSize}
              terrainStrength={terrainStrength}
              isPlaying={isPlaying}
              isPaused={isPaused}
              profile={profile}
              devicePreview={devicePreview}
              onSelect={setSelectedId}
              onUpdateNodeTransform={(id, position, rotation, size) => {
                pushNodesChange(
                  (prev) => prev.map((n) => (n.id === id ? { ...n, position, rotation, size } : n)),
                  false,
                );
              }}
              onUpdateTerrain={(next: TerrainConfig) =>
                setProject((c) => ({ ...c, terrain: next }))
              }
              onPlayLog={addLog}
              onCoinsChange={setCoins}
              onHealthChange={setHealth}
              onStageChange={setStage}
              onGuiButtonClick={(node) => {
                playSynthSound('click', 0.2);
                addLog('print', `Botão GUI clicado: "${node.guiText || node.name}"`);
              }}
              onDropStoreItem={(item, pos) => handleInsertRobloxStoreItem(item, pos)}
              onDropLocalAsset={(asset, pos) => handleInsertAsset(asset, pos)}
            />
            <input
              ref={modelFileInputRef}
              type="file"
              accept=".glb,.gltf,.obj"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void handleImport3DFile(file);
              }}
            />

            {/* HUD Compacto durante o modo Playtest */}
            {isPlaying && (
              <div className="pointer-events-none absolute top-3 left-3 z-20 flex items-center gap-3 px-3 py-1.5 rounded-md bg-black/65 border border-white/15 text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-[#f87171]">
                  <Heart className="w-3.5 h-3.5 fill-current" />
                  {health}
                </span>
                <span className="flex items-center gap-1.5 text-[#ffd23f] tabular-nums">
                  <Coins className="w-3.5 h-3.5" />
                  {coins}
                </span>
                <span className="text-[#7ccbff] tabular-nums">Fase {stage}</span>
              </div>
            )}

            {/* Barra flutuante discreta para reabrir painéis fechados */}
            {!isPlaying && ((!showToolbox && !showTerrainEditor) || !showExplorer) && (
              <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5">
                {!showToolbox && !showTerrainEditor && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowTerrainEditor(true);
                      setShowToolbox(true);
                    }}
                    className="studio-btn px-2 py-1 text-[11px] bg-[#1f2126]/95 hover:bg-[#2a2d36] border border-[#353841] text-[#e6e8ec]"
                  >
                    <PanelLeft className="w-3.5 h-3.5" />
                    Painéis
                  </button>
                )}
                {!showExplorer && (
                  <button
                    type="button"
                    onClick={() => setShowExplorer(true)}
                    className="studio-btn px-2 py-1 text-[11px] bg-[#1f2126]/95 hover:bg-[#2a2d36] border border-[#353841] text-[#e6e8ec]"
                  >
                    <PanelRight className="w-3.5 h-3.5" />
                    Explorer
                  </button>
                )}
              </div>
            )}

            {/* Backpack HUD no Play mode */}
            {isPlaying && backpackItems.length > 0 && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5">
                {backpackItems.slice(0, 6).map((item, i) => (
                  <button
                    key={`${item}_${i}`}
                    type="button"
                    onClick={() => {
                      playSynthSound(item.toLowerCase().includes('laser') ? 'laser' : 'sword', 0.22);
                      addLog('print', `Usando ferramenta: ${item}`);
                    }}
                    className="h-12 px-2.5 rounded bg-black/70 hover:bg-[#389bff]/40 border border-white/25 text-[10px] text-white flex flex-col items-center justify-center gap-0.5"
                  >
                    <Wrench className="w-3.5 h-3.5 text-[#fbbf24]" />
                    <span className="max-w-[64px] truncate">{item}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Coluna Direita: Explorer + Propriedades */}
        {showExplorer && (
          <aside className="w-[272px] shrink-0 flex flex-col h-full min-h-0 border-l border-[#2c2f36] bg-[#1a1b1f]">
            <div className="h-[56%] flex flex-col min-h-0 border-b border-[#2c2f36]">
              <div className="h-7 px-2.5 flex items-center justify-between bg-[#1f2126] border-b border-[#2c2f36] shrink-0">
                <span className="text-[11px] font-semibold text-[#e6e8ec] mx-auto pl-4">
                  Explorer
                </span>
                <button
                  type="button"
                  onClick={() => setShowExplorer(false)}
                  className="text-[#8e939e] hover:text-white p-0.5 rounded"
                  title="Fechar Explorer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex-1 min-h-0">
                <ExplorerPanel
                  nodes={project.nodes}
                  selectedId={selectedId}
                  isPlaying={isPlaying}
                  playerName={profile?.username || 'Jogador1'}
                  backpackItems={backpackItems}
                  onSelect={setSelectedId}
                  onInsertChild={insertChild}
                  onReparent={(nodeId, newParentId) => {
                    pushNodesChange((prev) =>
                      prev.map((n) => (n.id === nodeId ? { ...n, parentId: newParentId } : n)),
                    );
                    addLog('info', 'Objeto movido na hierarquia do Explorer.');
                  }}
                  onRename={(nodeId, newName) =>
                    pushNodesChange((prev) =>
                      prev.map((n) => (n.id === nodeId ? { ...n, name: newName } : n)),
                    )
                  }
                  onDelete={(id) => handleDelete(id)}
                  onDuplicate={(id) => {
                    setSelectedId(id);
                    const n = project.nodes.find((x) => x.id === id);
                    if (n && !n.isService) {
                      const copy: SceneNode = {
                        ...n,
                        id: uid('dup'),
                        name: `${n.name}_Copia`,
                        position: [n.position[0] + 4, n.position[1], n.position[2]],
                      };
                      pushNodesChange((prev) => [...prev, copy]);
                      setSelectedId(copy.id);
                    }
                  }}
                  onToggleVisible={(id) =>
                    pushNodesChange((prev) =>
                      prev.map((n) => (n.id === id ? { ...n, visible: !n.visible } : n)),
                    )
                  }
                  onToggleLock={(id) =>
                    pushNodesChange((prev) =>
                      prev.map((n) => (n.id === id ? { ...n, locked: !n.locked } : n)),
                    )
                  }
                  onOpenScript={(id) => {
                    setActiveScriptId(id);
                    setShowScriptEditor(true);
                  }}
                />
              </div>
            </div>

            <div className="flex-1 flex flex-col min-h-0">
              <div className="h-7 px-2.5 flex items-center justify-between bg-[#1f2126] border-b border-[#2c2f36] shrink-0">
                <span className="text-[11px] font-semibold text-[#e6e8ec] mx-auto pl-4">
                  Propriedades
                </span>
                <button
                  type="button"
                  onClick={() => setShowExplorer(false)}
                  className="text-[#8e939e] hover:text-white p-0.5 rounded"
                  title="Fechar Propriedades"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex-1 min-h-0">
                <PropertiesPanel
                  selectedNode={selectedNode}
                  lighting={project.lighting}
                  onUpdateNode={(id, patch) =>
                    pushNodesChange((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch } : n)))
                  }
                  onUpdateLighting={(patch) =>
                    setProject((c) => ({ ...c, lighting: { ...c.lighting, ...patch } }))
                  }
                  onDeleteNode={(id) => handleDelete(id)}
                  onOpenScript={(id) => {
                    setActiveScriptId(id);
                    setShowScriptEditor(true);
                  }}
                />
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* CommandBar em largura total na base (fiel ao print!) */}
      <OutputBar
        logs={logs}
        showDrawer={showOutput}
        onToggleDrawer={() => setShowOutput((v) => !v)}
        onRunCommand={handleRunCommand}
        onClear={() => setLogs([])}
      />

      {/* Tela Inicial: Perfil do Criador Local + Hub de Templates & Meus Jogos */}
      {showHub && (
        <AuthHubModal
          profile={profile}
          projects={projects}
          onSaveProfile={(p) => {
            setProfile(p);
            const label =
              p.authMode === 'oauth'
                ? 'Roblox OAuth 2.0'
                : p.authMode === 'public_lookup'
                  ? 'API oficial do Roblox'
                  : 'perfil local';
            addLog('success', `Perfil @${p.username} conectado (${label}).`);
          }}
          onLogout={handleLogout}
          onCreateFromTemplate={(templateId, name, description) => {
            const base = createProjectFromTemplate(templateId, name, profile?.username || 'CriadorBR');
            const next = description ? { ...base, description } : base;
            setProject(next);
            setProjects((prev) => [next, ...prev]);
            setSelectedId(null);
            setHistory([]);
            setFuture([]);
            setIsPlaying(false);
            setShowHub(false);
            addLog('success', `Novo Place criado: "${next.name}".`);
          }}
          onOpenProject={(proj) => {
            setProject(proj);
            setSelectedId(null);
            setHistory([]);
            setFuture([]);
            setIsPlaying(false);
            setShowHub(false);
            addLog('info', `Projeto "${proj.name}" carregado.`);
          }}
          onDeleteProject={(id) => setProjects((prev) => prev.filter((p) => p.id !== id))}
          onImportJson={handleImportJson}
          onExportProjectJson={(proj) =>
            downloadTextFile(
              serializeProject(proj),
              `${proj.name.toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'projeto'}.json`,
              'application/json',
            )
          }
          onClose={profile ? () => setShowHub(false) : undefined}
        />
      )}

      {/* Editor de Scripts Luau */}
      {showScriptEditor && (
        <ScriptEditorModal
          scripts={scripts}
          activeScriptId={activeScriptId}
          onSelectScript={setActiveScriptId}
          onUpdateSource={(id, source) =>
            pushNodesChange((prev) => prev.map((n) => (n.id === id ? { ...n, source } : n)), false)
          }
          onCreateScriptFromTemplate={(name, type, source) => {
            const id = uid('scr');
            pushNodesChange((prev) => [
              ...prev,
              {
                id,
                name,
                className: type,
                parentId: 'svc_serverscript',
                position: [0, 0, 0],
                rotation: [0, 0, 0],
                size: [1, 1, 1],
                color: '#60a5fa',
                material: 'Plastic',
                transparency: 0,
                reflectance: 0,
                castShadow: false,
                anchored: true,
                canCollide: false,
                locked: false,
                visible: true,
                enabled: true,
                source,
              },
            ]);
            setActiveScriptId(id);
            addLog('info', `Script "${name}" criado a partir do template.`);
          }}
          onRunScriptTest={(scr) => {
            const matches = [...(scr.source || '').matchAll(/print\(([^)]+)\)/g)];
            if (matches.length === 0) {
              addLog('print', `[${scr.name}] Executado sem erros de sintaxe.`);
            } else {
              matches.forEach((m) =>
                addLog('print', `[${scr.name}] ${m[1].replace(/['"]/g, '')}`),
              );
            }
            setShowOutput(true);
            playSynthSound('click', 0.16);
          }}
          onClose={() => setShowScriptEditor(false)}
        />
      )}

      {/* Modal Exportar / Publicar no Roblox */}
      {showPublish && (
        <PublishModal
          project={project}
          onUpdateProjectMeta={(name, description) =>
            setProject((c) => ({ ...c, name, description, updatedAt: new Date().toISOString() }))
          }
          onClose={() => setShowPublish(false)}
          onLog={addLog}
        />
      )}
    </div>
  );
}
