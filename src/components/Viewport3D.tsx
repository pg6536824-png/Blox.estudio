import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { playSynthSound } from '../engine/audioSynth';
import { buildAvatarRig, buildNodeObject3D } from '../engine/modelBuilders';
import {
  createSkyGradientTexture,
  getProceduralTexture,
  setTextureMaxAnisotropy,
} from '../engine/proceduralTextures';
import { applyTerrainBrush, sampleTerrainHeight } from '../engine/terrain';
import { StoreAsset } from '../data/catalog';
import {
  CreatorProfile,
  DevicePreview,
  LightingSettings,
  RobloxStoreItem,
  SceneNode,
  StudioSettings,
  TerrainConfig,
  TerrainMaterial,
  TerrainTool,
  ToolMode,
} from '../types/studio';
import { GuiOverlay } from './GuiOverlay';

export interface Viewport3DHandle {
  captureScreenshot: () => string | null;
  focusSelection: () => void;
  getPlacementPoint: () => [number, number, number];
}

interface Viewport3DProps {
  nodes: SceneNode[];
  selectedId: string | null;
  lighting: LightingSettings;
  terrain: TerrainConfig;
  settings: StudioSettings;
  toolMode: ToolMode;
  terrainTool: TerrainTool;
  terrainMaterial: TerrainMaterial;
  terrainBrushSize: number;
  terrainStrength: number;
  isPlaying: boolean;
  isPaused: boolean;
  profile: CreatorProfile | null;
  devicePreview: DevicePreview;
  onSelect: (id: string | null) => void;
  onUpdateNodeTransform: (
    id: string,
    position: [number, number, number],
    rotation: [number, number, number],
    size: [number, number, number],
  ) => void;
  onUpdateTerrain: (next: TerrainConfig) => void;
  onPlayLog: (level: 'info' | 'warn' | 'success' | 'print', msg: string) => void;
  onCoinsChange: (coins: number) => void;
  onHealthChange: (hp: number) => void;
  onStageChange: (stage: number) => void;
  onGuiButtonClick: (node: SceneNode) => void;
  onDropStoreItem?: (item: RobloxStoreItem, worldPos: [number, number, number]) => void;
  onDropLocalAsset?: (asset: StoreAsset, worldPos: [number, number, number]) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export const Viewport3D = React.forwardRef<Viewport3DHandle, Viewport3DProps>(
  (
    {
      nodes,
      selectedId,
      lighting,
      terrain,
      settings,
      toolMode,
      terrainTool,
      terrainMaterial,
      terrainBrushSize,
      terrainStrength,
      isPlaying,
      isPaused,
      profile,
      devicePreview,
      onSelect,
      onUpdateNodeTransform,
      onUpdateTerrain,
      onPlayLog,
      onCoinsChange,
      onHealthChange,
      onStageChange,
      onGuiButtonClick,
      onDropStoreItem,
      onDropLocalAsset,
    },
    ref,
  ) => {
    const mountRef = useRef<HTMLDivElement>(null);
    const [contextLost, setContextLost] = useState(false);

    // Refs to keep Three.js loop synced with latest React state without tearing down WebGL
    const stateRef = useRef({
      nodes,
      selectedId,
      lighting,
      terrain,
      settings,
      toolMode,
      terrainTool,
      terrainMaterial,
      terrainBrushSize,
      terrainStrength,
      isPlaying,
      isPaused,
      profile,
      onSelect,
      onUpdateNodeTransform,
      onUpdateTerrain,
      onPlayLog,
      onCoinsChange,
      onHealthChange,
      onStageChange,
      onDropStoreItem,
      onDropLocalAsset,
    });
    stateRef.current = {
      nodes,
      selectedId,
      lighting,
      terrain,
      settings,
      toolMode,
      terrainTool,
      terrainMaterial,
      terrainBrushSize,
      terrainStrength,
      isPlaying,
      isPaused,
      profile,
      onSelect,
      onUpdateNodeTransform,
      onUpdateTerrain,
      onPlayLog,
      onCoinsChange,
      onHealthChange,
      onStageChange,
      onDropStoreItem,
      onDropLocalAsset,
    };

    const sceneRef = useRef<THREE.Scene | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const orbitRef = useRef<OrbitControls | null>(null);
    const transformRef = useRef<TransformControls | null>(null);
    const objectsGroupRef = useRef<THREE.Group | null>(null);
    const nodeObjectsMapRef = useRef<Map<string, THREE.Object3D>>(new Map());
    const selectionBoxRef = useRef<THREE.BoxHelper | null>(null);
    const gridRef = useRef<THREE.GridHelper | null>(null);
    const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
    const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
    const terrainMeshRef = useRef<THREE.Mesh | null>(null);
    const waterMeshRef = useRef<THREE.Mesh | null>(null);
    const brushRingRef = useRef<THREE.Mesh | null>(null);
    const skyTexKeyRef = useRef<string>('');
    const requestRenderRef = useRef<() => void>(() => {});
    const draggingTransformRef = useRef(false);

    // Playtest refs
    const playerRef = useRef<{
      group: THREE.Group | null;
      pos: THREE.Vector3;
      velY: number;
      yaw: number;
      grounded: boolean;
      walkPhase: number;
      coins: number;
      health: number;
      stage: number;
      speedBoostUntil: number;
      respawnPos: THREE.Vector3;
      collectedCoins: Set<string>;
      touchedCheckpoints: Set<string>;
      victoryTriggered: boolean;
    }>({
      group: null,
      pos: new THREE.Vector3(0, 0.5, 0),
      velY: 0,
      yaw: 0,
      grounded: true,
      walkPhase: 0,
      coins: 0,
      health: 100,
      stage: 1,
      speedBoostUntil: 0,
      respawnPos: new THREE.Vector3(0, 0.5, 0),
      collectedCoins: new Set(),
      touchedCheckpoints: new Set(),
      victoryTriggered: false,
    });

    const keysRef = useRef<Record<string, boolean>>({});
    const isPaintingTerrainRef = useRef(false);
    const flattenTargetRef = useRef(0);

    useImperativeHandle(ref, () => ({
      captureScreenshot: () => {
        const renderer = rendererRef.current;
        const scene = sceneRef.current;
        const camera = cameraRef.current;
        if (!renderer || !scene || !camera) return null;
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/png');
      },
      focusSelection: () => {
        const selId = stateRef.current.selectedId;
        const orbit = orbitRef.current;
        const cam = cameraRef.current;
        if (!selId || !orbit || !cam) return;
        const obj = nodeObjectsMapRef.current.get(selId);
        if (!obj) return;
        const box = new THREE.Box3().setFromObject(obj);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const dist = Math.max(12, size.length() * 1.45);
        orbit.target.copy(center);
        cam.position.copy(center).add(new THREE.Vector3(dist * 0.7, dist * 0.55, dist * 0.7));
        orbit.update();
        requestRenderRef.current();
      },
      getPlacementPoint: () => {
        const orbit = orbitRef.current;
        const st = stateRef.current;
        const target = orbit ? orbit.target : new THREE.Vector3(0, 0, 0);
        const snap = st.settings.snapMove > 0 ? st.settings.snapMove : 0.5;
        const sx = Math.round(target.x / snap) * snap;
        const sz = Math.round(target.z / snap) * snap;
        const sy = st.terrain.enabled ? sampleTerrainHeight(st.terrain, sx, sz) : 0;
        return [Number(sx.toFixed(2)), Number(sy.toFixed(2)), Number(sz.toFixed(2))];
      },
    }));

    // 1. Mount Three.js once
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareGl();
      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#8bc4f0');
      scene.fog = new THREE.Fog('#c9e8fb', 320, 980);
      sceneRef.current = scene;

      const width = container.clientWidth || 800;
      const height = container.clientHeight || 500;
      const camera = new THREE.PerspectiveCamera(56, width / height, 0.5, 1600);
      camera.position.set(16, 10, 20);
      cameraRef.current = camera;

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      });
      renderer.setSize(width, height);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      setTextureMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());
      rendererRef.current = renderer;

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => setContextLost(false);
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      // RoomEnvironment for PBR metals/glass
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();

      // Lighting rig
      const hemi = new THREE.HemisphereLight('#bfe2ff', '#4b5563', 0.95);
      scene.add(hemi);
      hemiLightRef.current = hemi;

      const key = new THREE.DirectionalLight('#fff4e0', 1.85);
      key.position.set(55, 85, 45);
      key.castShadow = !isSoftwareGl;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.camera.left = -85;
      key.shadow.camera.right = 85;
      key.shadow.camera.top = 85;
      key.shadow.camera.bottom = -85;
      key.shadow.camera.near = 10;
      key.shadow.camera.far = 260;
      key.shadow.bias = -0.0005;
      key.shadow.normalBias = 0.04;
      scene.add(key);
      keyLightRef.current = key;

      const rim = new THREE.DirectionalLight('#9ec5ff', 0.55);
      rim.position.set(-45, 35, -55);
      scene.add(rim);

      // Subtle GridHelper
      const grid = new THREE.GridHelper(160, 40, 0x7b8594, 0x4b525e);
      grid.position.y = 0.03;
      (grid.material as THREE.Material).transparent = true;
      (grid.material as THREE.Material).opacity = 0.35;
      scene.add(grid);
      gridRef.current = grid;

      // Group holding all user Workspace objects
      const objectsGroup = new THREE.Group();
      objectsGroup.name = 'WorkspaceObjects';
      scene.add(objectsGroup);
      objectsGroupRef.current = objectsGroup;

      // Classic Roblox blue selection BoxHelper
      const boxHelper = new THREE.BoxHelper(new THREE.Object3D(), 0x00a2ff);
      boxHelper.visible = false;
      scene.add(boxHelper);
      selectionBoxRef.current = boxHelper;

      // Brush cursor ring for Terrain Editor
      const brushRing = new THREE.Mesh(
        new THREE.RingGeometry(0.92, 1, 32),
        new THREE.MeshBasicMaterial({ color: 0x00a2ff, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
      );
      brushRing.rotation.x = -Math.PI / 2;
      brushRing.visible = false;
      scene.add(brushRing);
      brushRingRef.current = brushRing;

      // Live Drag & Drop placement ghost (box + ground ring snapped to studs)
      const ghostGroup = new THREE.Group();
      const ghostBox = new THREE.Mesh(
        new THREE.BoxGeometry(4.5, 4.5, 4.5),
        new THREE.MeshBasicMaterial({
          color: 0x389bff,
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
        }),
      );
      ghostBox.position.y = 2.25;
      const ghostWire = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(4.5, 4.5, 4.5)),
        new THREE.LineBasicMaterial({ color: 0x7ccbff }),
      );
      ghostWire.position.y = 2.25;
      const ghostRing = new THREE.Mesh(
        new THREE.RingGeometry(2.6, 3.0, 32),
        new THREE.MeshBasicMaterial({
          color: 0x389bff,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        }),
      );
      ghostRing.rotation.x = -Math.PI / 2;
      ghostRing.position.y = 0.06;
      ghostGroup.add(ghostBox, ghostWire, ghostRing);
      ghostGroup.visible = false;
      scene.add(ghostGroup);

      // OrbitControls
      const orbit = new OrbitControls(camera, renderer.domElement);
      orbit.enableDamping = !isSoftwareGl;
      orbit.dampingFactor = 0.08;
      orbit.maxPolarAngle = Math.PI * 0.495;
      orbit.minDistance = 4;
      orbit.maxDistance = 460;
      orbit.target.set(0, 0.5, 0);
      orbit.update();
      orbitRef.current = orbit;

      // TransformControls
      const transform = new TransformControls(camera, renderer.domElement);
      transform.setSize(0.85);
      transform.addEventListener('dragging-changed', (ev) => {
        draggingTransformRef.current = Boolean(ev.value);
        orbit.enabled = !ev.value;
      });
      transform.addEventListener('change', () => {
        if (selectionBoxRef.current?.visible) {
          selectionBoxRef.current.update();
        }
        requestRender();
      });
      transform.addEventListener('objectChange', () => {
        const obj = transform.object;
        if (!obj) return;
        const id = obj.userData.nodeId as string | undefined;
        if (!id) return;
        const origNode = stateRef.current.nodes.find((n) => n.id === id);
        if (!origNode) return;

        const isModel = Boolean(origNode.presetId && (origNode.className === 'Model' || origNode.className === 'Tool'));
        const nextPos: [number, number, number] = [
          Number(obj.position.x.toFixed(2)),
          Number(obj.position.y.toFixed(2)),
          Number(obj.position.z.toFixed(2)),
        ];
        const nextRot: [number, number, number] = [
          Number(THREE.MathUtils.radToDeg(obj.rotation.x).toFixed(1)),
          Number(THREE.MathUtils.radToDeg(obj.rotation.y).toFixed(1)),
          Number(THREE.MathUtils.radToDeg(obj.rotation.z).toFixed(1)),
        ];
        const nextSize: [number, number, number] = isModel
          ? [
              Number(Math.max(0.4, obj.scale.x * 4).toFixed(2)),
              Number(Math.max(0.4, obj.scale.y * 4).toFixed(2)),
              Number(Math.max(0.4, obj.scale.z * 4).toFixed(2)),
            ]
          : [
              Number(Math.max(0.4, origNode.size[0] * obj.scale.x).toFixed(2)),
              Number(Math.max(0.4, origNode.size[1] * obj.scale.y).toFixed(2)),
              Number(Math.max(0.4, origNode.size[2] * obj.scale.z).toFixed(2)),
            ];

        if (!isModel && (obj.scale.x !== 1 || obj.scale.y !== 1 || obj.scale.z !== 1)) {
          obj.scale.set(1, 1, 1);
        }
        stateRef.current.onUpdateNodeTransform(id, nextPos, nextRot, nextSize);
      });
      scene.add(transform.getHelper());
      transformRef.current = transform;

      // Render pacing helpers
      let frameId = 0;
      let renderBusy = false;
      let renderDirty = false;
      let disposed = false;

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || !gl.fenceSync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (st === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const requestRender = () => {
        if (disposed) return;
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        frameId = requestAnimationFrame(() => {
          if (disposed) return;
          renderDirty = false;
          orbit.update();
          renderer.render(scene, camera);
          const done = () => {
            renderBusy = false;
            if (renderDirty) requestRender();
          };
          if (isSoftwareGl) afterDraw(done);
          else done();
        });
      };
      requestRenderRef.current = requestRender;

      orbit.addEventListener('change', requestRender);

      // Raycasting selection & terrain brush
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let pointerDownPos = { x: 0, y: 0 };

      const updatePointer = (ev: PointerEvent) => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      };

      const applyBrushAtEvent = (ev: PointerEvent) => {
        const st = stateRef.current;
        const tm = terrainMeshRef.current;
        if (!tm || !st.terrain.enabled || st.terrainTool === 'none' || st.isPlaying) return;
        updatePointer(ev);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObject(tm, false);
        if (hits.length > 0) {
          const p = hits[0].point;
          const nextTerrain = applyTerrainBrush(
            st.terrain,
            p.x,
            p.z,
            st.terrainTool,
            st.terrainBrushSize,
            st.terrainStrength,
            st.terrainMaterial,
            flattenTargetRef.current,
          );
          st.onUpdateTerrain(nextTerrain);
        }
      };

      const onPointerDown = (ev: PointerEvent) => {
        pointerDownPos = { x: ev.clientX, y: ev.clientY };
        const st = stateRef.current;
        if (st.terrain.enabled && st.terrainTool !== 'none' && !st.isPlaying && ev.button === 0) {
          updatePointer(ev);
          raycaster.setFromCamera(pointer, camera);
          if (terrainMeshRef.current) {
            const hits = raycaster.intersectObject(terrainMeshRef.current, false);
            if (hits.length > 0) {
              flattenTargetRef.current = hits[0].point.y;
              isPaintingTerrainRef.current = true;
              orbit.enabled = false;
              applyBrushAtEvent(ev);
            }
          }
        }
      };

      const onPointerMove = (ev: PointerEvent) => {
        const st = stateRef.current;
        if (st.terrain.enabled && st.terrainTool !== 'none' && !st.isPlaying && terrainMeshRef.current) {
          updatePointer(ev);
          raycaster.setFromCamera(pointer, camera);
          const hits = raycaster.intersectObject(terrainMeshRef.current, false);
          if (hits.length > 0) {
            brushRing.visible = true;
            brushRing.position.set(hits[0].point.x, hits[0].point.y + 0.15, hits[0].point.z);
            brushRing.scale.set(st.terrainBrushSize, st.terrainBrushSize, 1);
            requestRender();
          } else {
            brushRing.visible = false;
          }
          if (isPaintingTerrainRef.current) {
            applyBrushAtEvent(ev);
          }
        } else {
          if (brushRing.visible) {
            brushRing.visible = false;
            requestRender();
          }
        }
      };

      const onPointerUp = (ev: PointerEvent) => {
        if (isPaintingTerrainRef.current) {
          isPaintingTerrainRef.current = false;
          orbit.enabled = true;
          return;
        }
        if (stateRef.current.isPlaying || draggingTransformRef.current) return;
        const dist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
        if (dist > 5) return; // was an orbit drag
        if (ev.button !== 0) return;

        updatePointer(ev);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(objectsGroup.children, true);
        if (hits.length > 0) {
          let curr: THREE.Object3D | null = hits[0].object;
          while (curr && !curr.userData.nodeId) {
            curr = curr.parent;
          }
          const foundId = curr?.userData.nodeId as string | undefined;
          if (foundId) {
            const node = stateRef.current.nodes.find((n) => n.id === foundId);
            if (node && !node.locked) {
              stateRef.current.onSelect(foundId);
              return;
            }
          }
        }
        stateRef.current.onSelect(null);
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      // Drag & Drop from Creator Store / Toolbox straight onto the 3D map
      const DRAG_MIME = 'application/x-bloxforge-asset';
      const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const planeHit = new THREE.Vector3();

      const getDropWorldPoint = (ev: DragEvent): [number, number, number] => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);

        let raw: THREE.Vector3 | null = null;
        if (terrainMeshRef.current && stateRef.current.terrain.enabled) {
          const tHits = raycaster.intersectObject(terrainMeshRef.current, false);
          if (tHits.length > 0) raw = tHits[0].point;
        }
        if (!raw) {
          const oHits = raycaster.intersectObjects(objectsGroup.children, true);
          if (oHits.length > 0) {
            raw = oHits[0].point;
          }
        }
        if (!raw && raycaster.ray.intersectPlane(groundPlane, planeHit)) {
          raw = planeHit;
        }
        if (!raw) return [0, 0, 0];

        const snap = stateRef.current.settings.snapMove > 0 ? stateRef.current.settings.snapMove : 0.5;
        const sx = Math.round(raw.x / snap) * snap;
        const sz = Math.round(raw.z / snap) * snap;
        const sy = Math.max(0, Number(raw.y.toFixed(2)));
        return [Number(sx.toFixed(2)), sy, Number(sz.toFixed(2))];
      };

      const onDragOver = (ev: DragEvent) => {
        if (stateRef.current.isPlaying) return;
        const types = Array.from(ev.dataTransfer?.types || []);
        if (!types.includes(DRAG_MIME)) return;
        ev.preventDefault();
        if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy';
        const [x, y, z] = getDropWorldPoint(ev);
        ghostGroup.position.set(x, y, z);
        ghostGroup.visible = true;
        requestRender();
      };

      const onDragLeave = (ev: DragEvent) => {
        if (ev.relatedTarget && renderer.domElement.contains(ev.relatedTarget as Node)) return;
        ghostGroup.visible = false;
        requestRender();
      };

      const onDrop = (ev: DragEvent) => {
        ghostGroup.visible = false;
        requestRender();
        if (stateRef.current.isPlaying) return;
        const rawJson = ev.dataTransfer?.getData(DRAG_MIME);
        if (!rawJson) return;
        ev.preventDefault();
        const pos = getDropWorldPoint(ev);
        try {
          const parsed = JSON.parse(rawJson) as
            | { kind: 'roblox_store'; item: RobloxStoreItem }
            | { kind: 'local_asset'; asset: StoreAsset };
          if (parsed.kind === 'roblox_store' && parsed.item) {
            stateRef.current.onDropStoreItem?.(parsed.item, pos);
          } else if (parsed.kind === 'local_asset' && parsed.asset) {
            stateRef.current.onDropLocalAsset?.(parsed.asset, pos);
          }
        } catch {
          // Ignore malformed drag payload
        }
      };

      renderer.domElement.addEventListener('dragover', onDragOver);
      renderer.domElement.addEventListener('dragleave', onDragLeave);
      renderer.domElement.addEventListener('drop', onDrop);

      // Keyboard listeners for Playtest
      const onKeyDown = (e: KeyboardEvent) => {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        keysRef.current[e.code] = true;
      };
      const onKeyUp = (e: KeyboardEvent) => {
        keysRef.current[e.code] = false;
      };
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      // Resize observer
      const ro = new ResizeObserver(() => {
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
          requestRender();
        }
      });
      ro.observe(container);

      // Continuous loop only when Playing (saves CPU in edit mode!)
      let lastTime = performance.now();
      const playTick = () => {
        if (disposed) return;
        const now = performance.now();
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        const st = stateRef.current;

        if (st.isPlaying && !st.isPaused) {
          stepPlaytest(dt, now);
          renderer.render(scene, camera);
          if (isSoftwareGl) afterDraw(playTick);
          else frameId = requestAnimationFrame(playTick);
        } else {
          frameId = window.setTimeout(playTick, 120);
        }
      };

      const stepPlaytest = (dt: number, now: number) => {
        const p = playerRef.current;
        if (!p.group) return;
        const st = stateRef.current;
        const keys = keysRef.current;

        // Animate spinning / floating objects & coins
        for (const node of st.nodes) {
          const obj = nodeObjectsMapRef.current.get(node.id);
          if (!obj) continue;
          if (node.behavior === 'Coin') {
            obj.rotation.y += dt * 2.4;
            obj.position.y = node.position[1] + Math.sin(now * 0.004 + node.position[0]) * 0.35;
            obj.visible = !p.collectedCoins.has(node.id);
          } else if (node.behavior === 'Spinning') {
            obj.rotation.y += dt * 2.0;
          } else if (node.behavior === 'Floating') {
            obj.position.y = node.position[1] + Math.sin(now * 0.0025 + node.position[0]) * 1.1;
          }
        }

        // Camera-relative movement
        const camForward = new THREE.Vector3();
        camera.getWorldDirection(camForward);
        camForward.y = 0;
        if (camForward.lengthSq() > 0.001) camForward.normalize();
        const camRight = new THREE.Vector3().crossVectors(camForward, THREE.Object3D.DEFAULT_UP).normalize();

        const move = new THREE.Vector3();
        if (keys['KeyW'] || keys['ArrowUp']) move.add(camForward);
        if (keys['KeyS'] || keys['ArrowDown']) move.sub(camForward);
        if (keys['KeyD'] || keys['ArrowRight']) move.add(camRight);
        if (keys['KeyA'] || keys['ArrowLeft']) move.sub(camRight);

        const speed = now < p.speedBoostUntil ? 34 : 18;
        const moving = move.lengthSq() > 0.001;
        if (moving) {
          move.normalize();
          p.pos.x += move.x * speed * dt;
          p.pos.z += move.z * speed * dt;
          const targetYaw = Math.atan2(move.x, move.z);
          p.yaw = THREE.MathUtils.lerp(p.yaw, targetYaw, Math.min(1, dt * 12));
          p.walkPhase += dt * (now < p.speedBoostUntil ? 16 : 10);
        } else {
          p.walkPhase = 0;
        }

        // Ground height check (terrain + collidable Parts)
        let groundY = st.terrain.enabled ? sampleTerrainHeight(st.terrain, p.pos.x, p.pos.z) : -999;

        for (const node of st.nodes) {
          if (!node.visible || !node.canCollide) continue;
          if (node.className !== 'Part' && node.className !== 'SpawnLocation' && node.className !== 'WedgePart') continue;
          const hx = node.size[0] / 2 + 0.7;
          const hz = node.size[2] / 2 + 0.7;
          const topY = node.position[1] + node.size[1] / 2;
          if (
            Math.abs(p.pos.x - node.position[0]) <= hx &&
            Math.abs(p.pos.z - node.position[2]) <= hz &&
            p.pos.y >= topY - 2.2
          ) {
            if (topY > groundY) groundY = topY;
          }
        }

        if (keys['Space'] && p.grounded) {
          p.velY = 23;
          p.grounded = false;
          playSynthSound('jump', 0.16);
        }

        p.velY -= 54 * dt; // Gravity
        p.pos.y += p.velY * dt;

        if (p.pos.y <= groundY) {
          p.pos.y = groundY;
          p.velY = 0;
          p.grounded = true;
        } else {
          p.grounded = false;
        }

        // Fell into the void -> respawn
        if (p.pos.y < -28) {
          p.pos.copy(p.respawnPos);
          p.velY = 0;
          playSynthSound('hurt', 0.18);
          st.onPlayLog('warn', 'Você caiu fora do mapa — retornando ao Spawn.');
        }

        // Interactive Behaviors (Coin, KillBrick, Checkpoint, JumpPad, SpeedPad, Portal)
        for (const node of st.nodes) {
          if (!node.behavior || node.behavior === 'None') continue;
          const distXZ = Math.hypot(p.pos.x - node.position[0], p.pos.z - node.position[2]);
          const distY = Math.abs(p.pos.y - node.position[1]);
          const rad = Math.max(node.size[0], node.size[2]) * 0.55 + 1.2;

          if (distXZ < rad && distY < 4.5) {
            if (node.behavior === 'Coin' && !p.collectedCoins.has(node.id)) {
              p.collectedCoins.add(node.id);
              p.coins += 10;
              st.onCoinsChange(p.coins);
              playSynthSound('coin', 0.22);
              st.onPlayLog('print', `+10 Moedas! Total: ${p.coins}`);
            } else if (node.behavior === 'KillBrick') {
              p.health = 0;
              st.onHealthChange(0);
              playSynthSound('hurt', 0.22);
              st.onPlayLog('warn', `Tocou em ${node.name} (KillBrick)! Respawnando...`);
              p.pos.copy(p.respawnPos);
              p.velY = 0;
              p.health = 100;
              st.onHealthChange(100);
            } else if (node.behavior === 'Checkpoint' && !p.touchedCheckpoints.has(node.id)) {
              p.touchedCheckpoints.add(node.id);
              p.respawnPos.set(node.position[0], node.position[1] + 2, node.position[2]);
              p.stage += 1;
              st.onStageChange(p.stage);
              playSynthSound('checkpoint', 0.22);
              st.onPlayLog('success', `Checkpoint "${node.name}" alcançado! Fase ${p.stage}`);
            } else if (node.behavior === 'JumpPad') {
              p.velY = 38;
              p.grounded = false;
              playSynthSound('bounce', 0.22);
            } else if (node.behavior === 'SpeedPad') {
              p.speedBoostUntil = now + 3500;
            } else if (node.behavior === 'Portal' && !p.victoryTriggered) {
              p.victoryTriggered = true;
              playSynthSound('victory', 0.26);
              st.onPlayLog('success', `Parabéns! Você atravessou "${node.name}" e concluiu o percurso!`);
            }
          }
        }

        // Update avatar transform & limb animation
        p.group.position.copy(p.pos);
        p.group.rotation.y = p.yaw;
        const swing = moving ? Math.sin(p.walkPhase) * 0.65 : 0;
        const lLeg = p.group.getObjectByName('LeftLegPivot');
        const rLeg = p.group.getObjectByName('RightLegPivot');
        const lArm = p.group.getObjectByName('LeftArmPivot');
        const rArm = p.group.getObjectByName('RightArmPivot');
        if (lLeg) lLeg.rotation.x = swing;
        if (rLeg) rLeg.rotation.x = -swing;
        if (lArm) lArm.rotation.x = -swing * 0.8;
        if (rArm) rArm.rotation.x = swing * 0.8;

        // Smooth third-person camera follow keeping user orbit angle
        const target = new THREE.Vector3(p.pos.x, p.pos.y + 3.2, p.pos.z);
        const deltaTarget = target.clone().sub(orbit.target);
        orbit.target.addScaledVector(deltaTarget, Math.min(1, dt * 8));
        camera.position.addScaledVector(deltaTarget, Math.min(1, dt * 8));
        orbit.update();
      };

      requestRender();
      frameId = window.setTimeout(playTick, 120);

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        ro.disconnect();
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('dragover', onDragOver);
        renderer.domElement.removeEventListener('dragleave', onDragLeave);
        renderer.domElement.removeEventListener('drop', onDrop);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
        orbit.dispose();
        transform.dispose();
        envTex.dispose();
        renderer.dispose();
      };
    }, []);

    // 2. Sync Lighting & Skybox
    useEffect(() => {
      const scene = sceneRef.current;
      const renderer = rendererRef.current;
      const key = keyLightRef.current;
      const hemi = hemiLightRef.current;
      if (!scene || !renderer || !key || !hemi) return;

      const skyKey = lighting.skyPreset;
      if (skyTexKeyRef.current !== skyKey) {
        const tex = createSkyGradientTexture(skyKey);
        scene.background = tex;
        skyTexKeyRef.current = skyKey;
      }

      renderer.toneMappingExposure = lighting.exposure;
      key.intensity = lighting.brightness * 0.95;
      key.castShadow = lighting.globalShadows;
      const sunAngle = ((lighting.clockTime - 6) / 12) * Math.PI;
      key.position.set(Math.cos(sunAngle) * 70, Math.max(12, Math.sin(sunAngle) * 85), 40);
      hemi.color.set(lighting.skyPreset === 'night' ? '#2c3d6b' : '#cfe8ff');
      hemi.groundColor.set(lighting.ambientColor || '#55606e');
      hemi.intensity = lighting.skyPreset === 'night' ? 0.55 : 0.95;

      if (lighting.fogEnabled) {
        scene.fog = new THREE.Fog(lighting.fogColor, lighting.fogStart, lighting.fogEnd);
      } else {
        scene.fog = null;
      }
      requestRenderRef.current();
    }, [lighting]);

    // 3. Sync Terrain Mesh & Water
    useEffect(() => {
      const scene = sceneRef.current;
      if (!scene) return;

      if (!terrain.enabled) {
        if (terrainMeshRef.current) {
          scene.remove(terrainMeshRef.current);
          terrainMeshRef.current.geometry.dispose();
          terrainMeshRef.current = null;
        }
        if (waterMeshRef.current) {
          scene.remove(waterMeshRef.current);
          waterMeshRef.current = null;
        }
        requestRenderRef.current();
        return;
      }

      const { resolution, size, heights, colors } = terrain;
      let mesh = terrainMeshRef.current;
      if (!mesh) {
        const geo = new THREE.PlaneGeometry(size, size, resolution - 1, resolution - 1);
        geo.rotateX(-Math.PI / 2);
        const mat = new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.92,
          metalness: 0.02,
          wireframe: settings.wireframe,
        });
        mesh = new THREE.Mesh(geo, mat);
        mesh.receiveShadow = true;
        mesh.castShadow = false;
        scene.add(mesh);
        terrainMeshRef.current = mesh;
      }

      const geo = mesh.geometry as THREE.PlaneGeometry;
      const posAttr = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < heights.length; i++) {
        posAttr.setY(i, heights[i]);
      }
      posAttr.needsUpdate = true;
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      (mesh.material as THREE.MeshStandardMaterial).wireframe = settings.wireframe;

      // Water plane
      if (terrain.showWater) {
        if (!waterMeshRef.current) {
          const wGeo = new THREE.PlaneGeometry(size * 1.4, size * 1.4);
          wGeo.rotateX(-Math.PI / 2);
          const wMat = new THREE.MeshStandardMaterial({
            color: '#2998d6',
            roughness: 0.14,
            metalness: 0.12,
            transparent: true,
            opacity: 0.68,
          });
          const water = new THREE.Mesh(wGeo, wMat);
          scene.add(water);
          waterMeshRef.current = water;
        }
        waterMeshRef.current.position.y = terrain.waterLevel;
        waterMeshRef.current.visible = true;
      } else if (waterMeshRef.current) {
        waterMeshRef.current.visible = false;
      }

      requestRenderRef.current();
    }, [terrain, settings.wireframe]);

    // 4. Sync Grid & Nodes into Workspace
    useEffect(() => {
      const group = objectsGroupRef.current;
      const grid = gridRef.current;
      if (!group) return;

      const hasClassicBaseplate = nodes.some(
        (n) =>
          !n.isService &&
          n.name === 'Baseplate' &&
          (n.material === 'Plastic' || n.material === 'SmoothPlastic'),
      );

      if (grid) {
        grid.visible = settings.showGrid && !isPlaying && !hasClassicBaseplate;
      }

      // Skip full rebuild during active gizmo drag so TransformControls never detaches
      if (draggingTransformRef.current) return;

      // Rebuild objects group cleanly
      while (group.children.length > 0) {
        const child = group.children[0];
        group.remove(child);
      }
      nodeObjectsMapRef.current.clear();

      for (const node of nodes) {
        if (node.isService) continue;
        // Skip nodes strictly inside StarterPack / ServerStorage / StarterGui
        if (
          node.parentId === 'svc_starterpack' ||
          node.parentId === 'svc_serverstorage' ||
          node.parentId === 'svc_startergui' ||
          node.parentId === 'svc_serverscript' ||
          node.parentId === 'svc_sound'
        ) {
          continue;
        }

        const obj = buildNodeObject3D(node, settings.wireframe, () => requestRenderRef.current());
        if (obj) {
          // Special classic Roblox Baseplate checkerboard texture (no double-darkening tint)
          if (
            node.name === 'Baseplate' &&
            (node.material === 'Plastic' || node.material === 'SmoothPlastic') &&
            (obj as THREE.Mesh).isMesh
          ) {
            const baseMesh = obj as THREE.Mesh;
            const isDefaultGray =
              node.color.toLowerCase() === '#636365' ||
              node.color.toLowerCase() === '#5c616a' ||
              node.color.toLowerCase() === '#5c6068';
            const topMat = new THREE.MeshStandardMaterial({
              color: isDefaultGray ? '#ffffff' : node.color,
              map: getProceduralTexture(
                'baseplate_grid',
                Math.max(1, node.size[0] / 8),
                Math.max(1, node.size[2] / 8),
              ),
              roughness: 0.9,
              metalness: 0.02,
              wireframe: settings.wireframe,
            });
            const sideMat = new THREE.MeshStandardMaterial({
              color: isDefaultGray ? '#4d4e51' : node.color,
              roughness: 0.92,
              metalness: 0.02,
              wireframe: settings.wireframe,
            });
            if (Array.isArray(baseMesh.material)) {
              baseMesh.material.forEach((mat) => mat.dispose());
            } else {
              baseMesh.material.dispose();
            }
            baseMesh.material = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
            baseMesh.receiveShadow = true;
          }
          group.add(obj);
          nodeObjectsMapRef.current.set(node.id, obj);
        }
      }

      requestRenderRef.current();
    }, [nodes, settings.wireframe, settings.showGrid, isPlaying]);

    // 5. Sync Selection Box & TransformControls
    useEffect(() => {
      const transform = transformRef.current;
      const box = selectionBoxRef.current;
      if (!transform || !box) return;

      if (isPlaying || !selectedId || terrainTool !== 'none') {
        transform.detach();
        box.visible = false;
        requestRenderRef.current();
        return;
      }

      const obj = nodeObjectsMapRef.current.get(selectedId);
      const node = nodes.find((n) => n.id === selectedId);
      if (!obj || !node || node.locked) {
        transform.detach();
        box.visible = Boolean(obj);
        if (obj) box.setFromObject(obj);
        requestRenderRef.current();
        return;
      }

      box.setFromObject(obj);
      box.visible = true;

      if (toolMode === 'select') {
        transform.detach();
      } else {
        transform.setMode(toolMode === 'move' ? 'translate' : toolMode === 'rotate' ? 'rotate' : 'scale');
        transform.setTranslationSnap(settings.snapMove > 0 ? settings.snapMove : null);
        transform.setRotationSnap(settings.snapRotate > 0 ? THREE.MathUtils.degToRad(settings.snapRotate) : null);
        transform.attach(obj);
      }

      requestRenderRef.current();
    }, [selectedId, toolMode, isPlaying, terrainTool, nodes, settings.snapMove, settings.snapRotate]);

    // 6. Spawn/Remove Playable Avatar when Play starts/stops
    useEffect(() => {
      const scene = sceneRef.current;
      const orbit = orbitRef.current;
      const cam = cameraRef.current;
      if (!scene || !orbit || !cam) return;

      const p = playerRef.current;
      if (isPlaying) {
        const spawn = nodes.find((n) => n.className === 'SpawnLocation');
        const startPos = spawn
          ? new THREE.Vector3(spawn.position[0], spawn.position[1] + 0.6, spawn.position[2])
          : new THREE.Vector3(0, terrain.enabled ? sampleTerrainHeight(terrain, 0, 0) + 0.5 : 0.6, 0);

        const avatar = buildAvatarRig(
          profile?.rigType || 'R15',
          profile?.avatarColor || '#00a2ff',
          '#1e293b',
          '#f1c27d',
        );
        avatar.position.copy(startPos);
        scene.add(avatar);

        p.group = avatar;
        p.pos.copy(startPos);
        p.respawnPos.copy(startPos);
        p.velY = 0;
        p.coins = 0;
        p.health = 100;
        p.stage = 1;
        p.collectedCoins.clear();
        p.touchedCheckpoints.clear();
        p.victoryTriggered = false;
        p.speedBoostUntil = 0;

        onCoinsChange(0);
        onHealthChange(100);
        onStageChange(1);

        orbit.target.set(startPos.x, startPos.y + 3, startPos.z);
        cam.position.set(startPos.x, startPos.y + 8, startPos.z + 18);
        orbit.update();
      } else {
        if (p.group) {
          scene.remove(p.group);
          p.group = null;
        }
        // Reset coin visibility
        for (const node of nodes) {
          const obj = nodeObjectsMapRef.current.get(node.id);
          if (obj && node.behavior === 'Coin') {
            obj.visible = node.visible;
            obj.position.y = node.position[1];
          }
        }
      }
      requestRenderRef.current();
    }, [isPlaying]);

    // Viewport container sizing for Device Preview (Desktop / Tablet / Mobile)
    const frameClass =
      devicePreview === 'mobile'
        ? 'w-[375px] h-[640px] max-w-[92%] max-h-[92%] rounded-[28px] border-[10px] border-[#0f1115] shadow-2xl overflow-hidden'
        : devicePreview === 'tablet'
        ? 'w-[768px] h-[540px] max-w-[94%] max-h-[92%] rounded-[20px] border-[8px] border-[#0f1115] shadow-2xl overflow-hidden'
        : 'w-full h-full';

    return (
      <div className="relative flex-1 min-w-0 min-h-0 flex items-center justify-center bg-[#15171b] overflow-hidden">
        <div className={`relative ${frameClass}`}>
          <div ref={mountRef} className="w-full h-full" />

          {/* StarterGui live overlay */}
          <GuiOverlay
            nodes={nodes}
            selectedId={selectedId}
            isPlaying={isPlaying}
            onSelect={(id) => onSelect(id)}
            onButtonClick={onGuiButtonClick}
          />

          {/* Subtle hint bar during Play mode */}
          {isPlaying && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded bg-black/65 border border-white/15 text-[11px] text-[#e6e8ec] whitespace-nowrap">
              WASD / Setas: Mover · Espaço: Pular · Arrastar: Girar Câmera
            </div>
          )}

          {/* Subtle hint bar during Terrain Sculpting */}
          {!isPlaying && terrainTool !== 'none' && terrain.enabled && (
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded bg-black/70 border border-[#00a2ff]/60 text-[11px] text-[#e6f3ff] whitespace-nowrap">
              Modo Terreno ativo — Clique e arraste sobre o terreno para esculpir/pintar
            </div>
          )}

          {contextLost && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#1b1d21]/95 text-sm text-[#e6e8ec]">
              Contexto WebGL perdido — recarregue a página para restaurar o viewport 3D.
            </div>
          )}
        </div>
      </div>
    );
  },
);
Viewport3D.displayName = 'Viewport3D';
