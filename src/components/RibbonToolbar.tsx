import {
  Anchor,
  Bell,
  Box,
  Camera,
  ChevronDown,
  Copy,
  FileCode2,
  FolderOpen,
  Grid3x3,
  Layout,
  Layers,
  Lightbulb,
  ListTree,
  Lock,
  Maximize2,
  Monitor,
  Mountain,
  MousePointer2,
  Move,
  Paintbrush,
  Palette,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCw,
  Save,
  Share2,
  Sliders,
  Smartphone,
  Square,
  Sun,
  Tablet,
  Trash2,
  Undo2,
  Upload,
  User,
  UserPlus,
  Wrench,
} from 'lucide-react';
import React, { useState } from 'react';
import { BRICK_COLOR_PALETTE, ROBLOX_MATERIALS } from '../data/materials';
import {
  CreatorProfile,
  DevicePreview,
  LightingSettings,
  MaterialName,
  PartShape,
  RibbonTab,
  SceneNode,
  StudioSettings,
  ToolMode,
} from '../types/studio';

interface RibbonToolbarProps {
  projectName: string;
  profile: CreatorProfile | null;
  activeTab: RibbonTab;
  toolMode: ToolMode;
  isPlaying: boolean;
  isPaused: boolean;
  canUndo: boolean;
  canRedo: boolean;
  selectedNode: SceneNode | null;
  settings: StudioSettings;
  devicePreview: DevicePreview;
  showTerrainEditor: boolean;
  showToolbox: boolean;
  showExplorer: boolean;
  showOutput: boolean;
  onTabChange: (tab: RibbonTab) => void;
  onToolModeChange: (mode: ToolMode) => void;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onInsertPart: (shape: PartShape) => void;
  onInsertSpawn: () => void;
  onInsertLight: () => void;
  onInsertRig: (rig: 'R15' | 'R6') => void;
  onInsertTool: () => void;
  onInsertGui: (kind: 'TextLabel' | 'TextButton' | 'Frame') => void;
  onInsertScript: (kind: 'Script' | 'LocalScript') => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onToggleAnchor: () => void;
  onToggleLock: () => void;
  onApplyMaterial: (mat: MaterialName) => void;
  onApplyColor: (hex: string) => void;
  onUpdateSettings: (patch: Partial<StudioSettings>) => void;
  onUpdateLighting: (patch: Partial<LightingSettings>) => void;
  onDevicePreviewChange: (device: DevicePreview) => void;
  onToggleTerrainEditor: () => void;
  onToggleToolbox: () => void;
  onToggleExplorer: () => void;
  onToggleOutput: () => void;
  onOpenHub: () => void;
  onImport3D?: () => void;
  onOpenPublish: () => void;
  onOpenScriptEditor: () => void;
  onSaveProject: () => void;
  onExportRbxlx: () => void;
  onExportObj: () => void;
  onScreenshot: () => void;
  onRunQuickPlugin: (action: string) => void;
  onSwitchProfile: () => void;
}

const CENTER_TABS: { id: RibbonTab; label: string }[] = [
  { id: 'home', label: 'Início' },
  { id: 'avatar', label: 'Avatar' },
  { id: 'ui', label: 'UI' },
  { id: 'script', label: 'Script' },
  { id: 'model', label: 'Modelo' },
  { id: 'plugins', label: 'Plugins' },
];

export const RibbonToolbar: React.FC<RibbonToolbarProps> = ({
  projectName,
  profile,
  activeTab,
  toolMode,
  isPlaying,
  isPaused,
  canUndo,
  canRedo,
  selectedNode,
  settings,
  devicePreview,
  showTerrainEditor,
  showToolbox,
  showExplorer,
  showOutput,
  onTabChange,
  onToolModeChange,
  onPlay,
  onPause,
  onStop,
  onUndo,
  onRedo,
  onInsertPart,
  onInsertSpawn,
  onInsertLight,
  onInsertRig,
  onInsertTool,
  onInsertGui,
  onInsertScript,
  onDuplicate,
  onDelete,
  onToggleAnchor,
  onToggleLock,
  onApplyMaterial,
  onApplyColor,
  onUpdateSettings,
  onUpdateLighting,
  onDevicePreviewChange,
  onToggleTerrainEditor,
  onToggleToolbox,
  onToggleExplorer,
  onToggleOutput,
  onOpenHub,
  onImport3D,
  onOpenPublish,
  onOpenScriptEditor,
  onSaveProject,
  onExportRbxlx,
  onExportObj,
  onScreenshot,
  onRunQuickPlugin,
  onSwitchProfile,
}) => {
  const [testMenuOpen, setTestMenuOpen] = useState(false);
  const [partMenuOpen, setPartMenuOpen] = useState(false);
  const [matOpen, setMatOpen] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [snapMoveEnabled, setSnapMoveEnabled] = useState(settings.snapMove > 0);
  const [snapRotateEnabled, setSnapRotateEnabled] = useState(settings.snapRotate > 0);

  React.useEffect(() => {
    setAvatarFailed(false);
  }, [profile?.avatarUrl]);

  const closePopovers = () => {
    setPartMenuOpen(false);
    setMatOpen(false);
    setColorOpen(false);
  };

  const ToolBtn = ({
    active,
    onClick,
    icon: Icon,
    label,
    disabled,
    accent,
  }: {
    active?: boolean;
    onClick: () => void;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    disabled?: boolean;
    accent?: string;
  }) => (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex flex-col items-center justify-center px-2.5 h-[50px] rounded-md min-w-[48px] text-[10px] font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-35 ${
        active
          ? 'bg-[#2e323c] text-white'
          : 'text-[#cfd3db] hover:bg-[#2a2d36] hover:text-white'
      }`}
    >
      <Icon className={`w-[18px] h-[18px] mb-1 ${accent || 'text-[#e6e8ec]'}`} />
      <span>{label}</span>
    </button>
  );

  const Divider = () => <div className="w-px h-9 bg-[#2f323a] mx-1.5 shrink-0" />;

  const cycleDevice = () => {
    const order: DevicePreview[] = ['desktop', 'tablet', 'mobile'];
    const idx = order.indexOf(devicePreview);
    onDevicePreviewChange(order[(idx + 1) % order.length]);
  };

  return (
    <header
      className="relative z-30 select-none bg-[#1f2126] border-b border-[#2c2f36] shrink-0"
      onMouseLeave={closePopovers}
    >
      {/* LINHA 1: [Test v] ▶ ⏸ ■ 🖥  |  Home Avatar UI Script Model Plugins +  |  Colaborar / ícones / Avatar */}
      <div className="h-9 flex items-center justify-between px-2.5 bg-[#1b1c20] border-b border-[#272930] gap-2">
        {/* Esquerda: Dropdown Test/Arquivo + Controles Play */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="relative">
            <button
              type="button"
              onClick={() => setTestMenuOpen((o) => !o)}
              className="studio-btn h-6 px-2.5 text-[11px] font-medium bg-[#272930] hover:bg-[#31343d] border border-[#353841] text-[#e6e8ec] rounded-[5px]"
            >
              <span>Teste</span>
              <ChevronDown className="w-3 h-3 text-[#9aa0ac]" />
            </button>

            {testMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setTestMenuOpen(false)} />
                <div className="absolute left-0 top-7 z-50 w-60 rounded-md border border-[#353841] bg-[#1a1b1f] shadow-2xl py-1.5 text-[11px]">
                  <div className="px-3 py-1 text-[10px] font-semibold text-[#8e939e] border-b border-[#2c2f36] truncate">
                    {projectName}
                  </div>
                  <button
                    type="button"
                    onClick={() => { setTestMenuOpen(false); onOpenHub(); }}
                    className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-[#2a3140] text-left"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Novo / Abrir Place...</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setTestMenuOpen(false); onSaveProject(); }}
                    className="w-full flex items-center justify-between px-3 py-1.5 hover:bg-[#2a3140] text-left"
                  >
                    <span className="flex items-center gap-2.5"><Save className="w-3.5 h-3.5" />Salvar Projeto</span>
                    <span className="text-[10px] text-[#7a808d]">Ctrl+S</span>
                  </button>
                  <div className="my-1 border-t border-[#2c2f36]" />
                  <button
                    type="button"
                    onClick={() => { setTestMenuOpen(false); onExportRbxlx(); }}
                    className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-[#2a3140] text-left text-[#7ccbff] font-medium"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Exportar Place (.rbxlx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setTestMenuOpen(false); onExportObj(); }}
                    className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-[#2a3140] text-left"
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span>Exportar como .obj</span>
                  </button>
                  <a
                    href="/api/export/source-txt"
                    download="bloxforge-studio-codigo-completo.txt"
                    onClick={() => setTestMenuOpen(false)}
                    className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-[#2a3140] text-left text-[#c7cdd8] hover:text-white"
                  >
                    <FileCode2 className="w-3.5 h-3.5 text-[#389bff]" />
                    <span>Baixar Código (.txt)</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => { setTestMenuOpen(false); onOpenPublish(); }}
                    className="w-full flex items-center justify-between px-3 py-1.5 hover:bg-[#2a3140] text-left font-semibold text-white"
                  >
                    <span className="flex items-center gap-2.5"><Upload className="w-3.5 h-3.5 text-[#4ade80]" />Publicar no Roblox...</span>
                    <span className="text-[10px] text-[#7a808d]">Alt+P</span>
                  </button>
                  <div className="my-1 border-t border-[#2c2f36]" />
                  <button
                    type="button"
                    onClick={() => { setTestMenuOpen(false); onUndo(); }}
                    disabled={!canUndo}
                    className="w-full flex items-center justify-between px-3 py-1.5 hover:bg-[#2a3140] text-left disabled:opacity-35"
                  >
                    <span className="flex items-center gap-2.5"><Undo2 className="w-3.5 h-3.5" />Desfazer</span>
                    <span className="text-[10px] text-[#7a808d]">Ctrl+Z</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setTestMenuOpen(false); onRedo(); }}
                    disabled={!canRedo}
                    className="w-full flex items-center justify-between px-3 py-1.5 hover:bg-[#2a3140] text-left disabled:opacity-35"
                  >
                    <span className="flex items-center gap-2.5"><Redo2 className="w-3.5 h-3.5" />Refazer</span>
                    <span className="text-[10px] text-[#7a808d]">Ctrl+Y</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setTestMenuOpen(false); onScreenshot(); }}
                    className="w-full flex items-center gap-2.5 px-3 py-1.5 hover:bg-[#2a3140] text-left"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Capturar Imagem PNG</span>
                  </button>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onPlay}
            title="Testar jogo (F5)"
            className={`p-1 rounded transition-colors ${
              isPlaying && !isPaused ? 'bg-[#1a3450] text-[#4ade80]' : 'text-[#389bff] hover:bg-[#272930]'
            }`}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
          </button>

          <button
            type="button"
            onClick={onPause}
            disabled={!isPlaying}
            title="Pausar"
            className="p-1 rounded text-[#8e939e] hover:text-white hover:bg-[#272930] disabled:opacity-30"
          >
            <Pause className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onStop}
            disabled={!isPlaying}
            title="Parar teste"
            className={`p-1 rounded hover:bg-[#272930] disabled:opacity-40 ${
              isPlaying ? 'text-[#ef4444]' : 'text-[#9e4747]'
            }`}
          >
            <Square className="w-3 h-3 fill-current" />
          </button>

          <button
            type="button"
            onClick={cycleDevice}
            title={`Emulador de tela: ${devicePreview}`}
            className="p-1 rounded text-[#8e939e] hover:text-white hover:bg-[#272930]"
          >
            {devicePreview === 'mobile' ? (
              <Smartphone className="w-3.5 h-3.5 text-[#7ccbff]" />
            ) : devicePreview === 'tablet' ? (
              <Tablet className="w-3.5 h-3.5 text-[#7ccbff]" />
            ) : (
              <Monitor className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Centro: Abas pill centralizadas (exatamente como no print!) */}
        <nav className="hidden md:flex items-center gap-0.5 bg-[#16171a]/60 px-1 py-0.5 rounded-md overflow-x-auto no-scrollbar">
          {CENTER_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onTabChange(t.id)}
                className={`px-3 h-6 text-[11px] font-medium rounded-[4px] whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#2c303a] text-white'
                    : 'text-[#8e939e] hover:text-white hover:bg-[#24262e]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenHub}
            title="Novo Place / Templates"
            className="px-1.5 h-6 text-[#8e939e] hover:text-white rounded-[4px] hover:bg-[#24262e]"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </nav>

        {/* Direita: Colaborar/Exportar + Ícones + Avatar circular */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenPublish}
            className="studio-btn h-6 px-2.5 text-[11px] font-medium bg-[#272930] hover:bg-[#323640] border border-[#353841] text-[#e6e8ec] rounded-[5px]"
          >
            <UserPlus className="w-3 h-3" />
            <span className="hidden sm:inline">Colaborar</span>
          </button>
          <button
            type="button"
            onClick={onExportRbxlx}
            title="Exportar .rbxlx para Roblox Studio"
            className="p-1.5 rounded text-[#8e939e] hover:text-white hover:bg-[#272930]"
          >
            <Share2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenHub}
            title="Hub de Projetos e Conta Roblox"
            className="hidden sm:inline-flex p-1.5 rounded text-[#8e939e] hover:text-white hover:bg-[#272930]"
          >
            <Bell className="w-3.5 h-3.5" />
          </button>

          {profile && (
            <button
              type="button"
              onClick={onSwitchProfile}
              className="w-6 h-6 rounded-full overflow-hidden border border-[#3c404b] hover:border-[#389bff] transition-colors shrink-0"
              title={`@${profile.username} — Abrir Perfil / Hub`}
            >
              {profile.avatarUrl && profile.avatarUrl.startsWith('https://') && !avatarFailed ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-full h-full object-cover bg-[#141518]"
                />
              ) : (
                <span
                  className="w-full h-full inline-flex items-center justify-center text-[10px] font-bold text-white"
                  style={{ backgroundColor: profile.avatarColor }}
                >
                  {profile.displayName.charAt(0).toUpperCase()}
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* LINHA 2: Barra de Ferramentas Limpa e Compacta (exatamente como no print!) */}
      <div className="h-[60px] px-2.5 flex items-center gap-0.5 overflow-x-auto bg-[#212328] no-scrollbar">
        {activeTab === 'home' && (
          <>
            {/* Grupo 1: Select / Move / Scale / Rotate / Transform */}
            <ToolBtn active={toolMode === 'select'} onClick={() => onToolModeChange('select')} icon={MousePointer2} label="Selecionar" />
            <ToolBtn active={toolMode === 'move'} onClick={() => onToolModeChange('move')} icon={Move} label="Mover" />
            <ToolBtn active={toolMode === 'scale'} onClick={() => onToolModeChange('scale')} icon={Maximize2} label="Escalar" />
            <ToolBtn active={toolMode === 'rotate'} onClick={() => onToolModeChange('rotate')} icon={RotateCw} label="Girar" />
            <ToolBtn active={false} onClick={() => onToolModeChange('move')} icon={Sliders} label="Transformar" />

            <Divider />

            {/* Grupo 2: Geometric + Move/Rotate snap steppers inline */}
            <ToolBtn
              active={settings.showGrid}
              onClick={() => onUpdateSettings({ showGrid: !settings.showGrid })}
              icon={Grid3x3}
              label="Geometric"
            />
            <div className="flex flex-col justify-center gap-1 px-1.5 shrink-0">
              <label className="flex items-center gap-1.5 text-[10px] text-[#cfd3db]">
                <input
                  type="checkbox"
                  checked={snapMoveEnabled}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setSnapMoveEnabled(checked);
                    onUpdateSettings({ snapMove: checked ? 1 : 0 });
                  }}
                  className="accent-[#389bff] w-3 h-3"
                />
                <select
                  value={settings.snapMove || 1}
                  onChange={(e) => {
                    setSnapMoveEnabled(true);
                    onUpdateSettings({ snapMove: Number(e.target.value) });
                  }}
                  className="studio-input h-[19px] px-1.5 text-[10px] bg-[#16171a] border-[#30333b] w-[72px]"
                >
                  <option value={0.5}>0.5 studs</option>
                  <option value={1}>1 studs</option>
                  <option value={2}>2 studs</option>
                  <option value={4}>4 studs</option>
                </select>
              </label>

              <label className="flex items-center gap-1.5 text-[10px] text-[#cfd3db]">
                <input
                  type="checkbox"
                  checked={snapRotateEnabled}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setSnapRotateEnabled(checked);
                    onUpdateSettings({ snapRotate: checked ? 15 : 0 });
                  }}
                  className="accent-[#389bff] w-3 h-3"
                />
                <select
                  value={settings.snapRotate || 15}
                  onChange={(e) => {
                    setSnapRotateEnabled(true);
                    onUpdateSettings({ snapRotate: Number(e.target.value) });
                  }}
                  className="studio-input h-[19px] px-1.5 text-[10px] bg-[#16171a] border-[#30333b] w-[72px]"
                >
                  <option value={5}>5°</option>
                  <option value={10}>10°</option>
                  <option value={15}>15°</option>
                  <option value={45}>45°</option>
                </select>
              </label>
            </div>

            <Divider />

            {/* Grupo 3: Part / Terrain / Character / GUI / Script / Import */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  onInsertPart('Block');
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setPartMenuOpen((v) => !v);
                }}
                className="flex flex-col items-center justify-center px-2.5 h-[50px] rounded-md text-[10px] font-medium text-[#cfd3db] hover:bg-[#2a2d36] hover:text-white min-w-[46px]"
              >
                <span className="flex items-center gap-0.5 mb-1">
                  <Box className="w-[18px] h-[18px] text-[#f472b6]" />
                  <ChevronDown
                    onClick={(e) => {
                      e.stopPropagation();
                      setPartMenuOpen((v) => !v);
                      setMatOpen(false);
                      setColorOpen(false);
                    }}
                    className="w-2.5 h-2.5 text-[#8e939e] hover:text-white"
                  />
                </span>
                <span>Part</span>
              </button>
              {partMenuOpen && (
                <div className="absolute left-0 top-13 z-50 w-36 rounded-md border border-[#353841] bg-[#1a1b1f] shadow-2xl py-1 text-[11px]">
                  {(['Block', 'Ball', 'Wedge', 'Cylinder'] as PartShape[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        onInsertPart(s);
                        setPartMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-[#2a3140]"
                    >
                      {s === 'Block' ? 'Bloco' : s === 'Ball' ? 'Esfera' : s === 'Wedge' ? 'Cunha' : 'Cilindro'}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      onInsertSpawn();
                      setPartMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#2a3140] border-t border-[#2c2f36]"
                  >
                    SpawnLocation
                  </button>
                </div>
              )}
            </div>

            <ToolBtn active={showTerrainEditor} onClick={onToggleTerrainEditor} icon={Mountain} label="Terreno" accent="text-[#34d399]" />
            <ToolBtn onClick={() => onInsertRig('R15')} icon={User} label="Avatar" accent="text-[#fbbf24]" />
            <ToolBtn onClick={() => onInsertGui('TextLabel')} icon={Layout} label="GUI" accent="text-[#f472b6]" />
            <ToolBtn onClick={() => { onInsertScript('Script'); onOpenScriptEditor(); }} icon={FileCode2} label="Script" accent="text-[#4ade80]" />
            <ToolBtn onClick={onImport3D ?? onOpenHub} icon={Upload} label="Importar" accent="text-[#cbd5e1]" />

            <Divider />

            {/* Grupo 4: Material / Color / Group(Duplicate) / Lock / Anchor */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setMatOpen((v) => !v);
                  setColorOpen(false);
                  setPartMenuOpen(false);
                }}
                className="flex flex-col items-center justify-center px-2.5 h-[50px] rounded-md text-[10px] font-medium text-[#cfd3db] hover:bg-[#2a2d36] min-w-[50px]"
              >
                <span className="flex items-center gap-0.5 mb-1">
                  <Palette className="w-[18px] h-[18px] text-[#e6e8ec]" />
                  <ChevronDown className="w-2.5 h-2.5 text-[#8e939e]" />
                </span>
                <span>Material</span>
              </button>
              {matOpen && (
                <div className="absolute left-0 top-13 z-50 w-64 rounded-md border border-[#353841] bg-[#1a1b1f] shadow-2xl p-2">
                  <div className="text-[11px] font-semibold text-[#cfd3db] mb-2">Materiais Roblox</div>
                  <div className="grid grid-cols-3 gap-1.5 max-h-56 overflow-y-auto">
                    {ROBLOX_MATERIALS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          onApplyMaterial(m.id);
                          setMatOpen(false);
                        }}
                        className="flex flex-col items-center gap-1 p-1.5 rounded hover:bg-[#2a2d36] text-center"
                      >
                        <span
                          className="w-8 h-8 rounded-full shadow-inner border border-white/15"
                          style={{ background: m.swatchGradient }}
                        />
                        <span className="text-[10px] text-[#e6e8ec] truncate w-full">{m.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setColorOpen((v) => !v);
                  setMatOpen(false);
                  setPartMenuOpen(false);
                }}
                className="flex flex-col items-center justify-center px-2.5 h-[50px] rounded-md text-[10px] font-medium text-[#cfd3db] hover:bg-[#2a2d36] min-w-[44px]"
              >
                <span
                  className="w-[18px] h-[18px] rounded-sm border border-white/35 mb-1"
                  style={{ backgroundColor: selectedNode?.color || '#389bff' }}
                />
                <span>Cor</span>
              </button>
              {colorOpen && (
                <div className="absolute left-0 top-13 z-50 w-52 rounded-md border border-[#353841] bg-[#1a1b1f] shadow-2xl p-2.5">
                  <div className="text-[11px] font-semibold text-[#cfd3db] mb-2">BrickColor</div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {BRICK_COLOR_PALETTE.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        title={c.name}
                        onClick={() => {
                          onApplyColor(c.hex);
                          setColorOpen(false);
                        }}
                        className="h-7 rounded border border-black/40 hover:border-white transition-transform hover:scale-105"
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <ToolBtn onClick={onDuplicate} icon={Copy} label="Duplicar" disabled={!selectedNode || selectedNode.isService} />
            <ToolBtn onClick={onToggleLock} active={Boolean(selectedNode?.locked)} icon={Lock} label="Travar" disabled={!selectedNode} />
            <ToolBtn onClick={onToggleAnchor} active={Boolean(selectedNode?.anchored)} icon={Anchor} label="Ancorar" disabled={!selectedNode} />

            <Divider />

            {/* Grupo 5: Explorer / Properties / Toolbox / Output */}
            <ToolBtn active={showExplorer} onClick={onToggleExplorer} icon={ListTree} label="Explorer" />
            <ToolBtn active={showExplorer} onClick={onToggleExplorer} icon={Layers} label="Propriedades" />
            <ToolBtn active={showToolbox} onClick={onToggleToolbox} icon={Wrench} label="Toolbox" />
            <ToolBtn active={showOutput} onClick={onToggleOutput} icon={FileCode2} label="Output" />
          </>
        )}

        {activeTab === 'model' && (
          <>
            <ToolBtn active={toolMode === 'select'} onClick={() => onToolModeChange('select')} icon={MousePointer2} label="Selecionar" />
            <ToolBtn active={toolMode === 'move'} onClick={() => onToolModeChange('move')} icon={Move} label="Mover" />
            <ToolBtn active={toolMode === 'scale'} onClick={() => onToolModeChange('scale')} icon={Maximize2} label="Escalar" />
            <ToolBtn active={toolMode === 'rotate'} onClick={() => onToolModeChange('rotate')} icon={RotateCw} label="Girar" />
            <Divider />
            <ToolBtn onClick={() => onInsertPart('Block')} icon={Box} label="Bloco" accent="text-[#60a5fa]" />
            <ToolBtn onClick={() => onInsertPart('Ball')} icon={Box} label="Esfera" accent="text-[#34d399]" />
            <ToolBtn onClick={() => onInsertPart('Wedge')} icon={Mountain} label="Cunha" accent="text-[#fbbf24]" />
            <ToolBtn onClick={() => onInsertPart('Cylinder')} icon={Layers} label="Cilindro" accent="text-[#c084fc]" />
            <ToolBtn onClick={onInsertSpawn} icon={Plus} label="Spawn" />
            <ToolBtn onClick={onInsertLight} icon={Lightbulb} label="Luz" accent="text-[#fde047]" />
            <ToolBtn onClick={onInsertTool} icon={Wrench} label="Tool" accent="text-[#fbbf24]" />
            <Divider />
            <ToolBtn onClick={onDuplicate} icon={Copy} label="Duplicar" disabled={!selectedNode || selectedNode.isService} />
            <ToolBtn onClick={onDelete} icon={Trash2} label="Excluir" disabled={!selectedNode || selectedNode.isService} accent="text-[#fca5a5]" />
          </>
        )}

        {activeTab === 'avatar' && (
          <>
            <ToolBtn onClick={() => onInsertRig('R15')} icon={User} label="Rig R15" accent="text-[#38bdf8]" />
            <ToolBtn onClick={() => onInsertRig('R6')} icon={User} label="Rig R6" accent="text-[#4ade80]" />
            <ToolBtn onClick={onInsertTool} icon={Wrench} label="Ferramenta" accent="text-[#fbbf24]" />
            <ToolBtn onClick={() => onRunQuickPlugin('spawn_npc_squad')} icon={Plus} label="Esquadrão" />
          </>
        )}

        {activeTab === 'ui' && (
          <>
            <ToolBtn onClick={() => onInsertGui('TextLabel')} icon={Layout} label="TextLabel" accent="text-[#93c5fd]" />
            <ToolBtn onClick={() => onInsertGui('TextButton')} icon={Layout} label="TextButton" accent="text-[#4ade80]" />
            <ToolBtn onClick={() => onInsertGui('Frame')} icon={Square} label="Frame" accent="text-[#fbbf24]" />
          </>
        )}

        {activeTab === 'script' && (
          <>
            <ToolBtn onClick={onOpenScriptEditor} icon={FileCode2} label="Abrir Editor" accent="text-[#38bdf8]" />
            <ToolBtn onClick={() => onInsertScript('Script')} icon={Plus} label="Script" accent="text-[#60a5fa]" />
            <ToolBtn onClick={() => onInsertScript('LocalScript')} icon={Plus} label="LocalScript" accent="text-[#38bdf8]" />
            <ToolBtn active={showOutput} onClick={onToggleOutput} icon={Sliders} label="Output" />
          </>
        )}

        {activeTab === 'plugins' && (
          <>
            <ToolBtn onClick={() => onRunQuickPlugin('scatter_trees')} icon={Mountain} label="Árvores" accent="text-[#4ade80]" />
            <ToolBtn onClick={() => onRunQuickPlugin('build_road')} icon={Layout} label="Estrada" accent="text-[#60a5fa]" />
            <ToolBtn onClick={() => onRunQuickPlugin('build_obby_row')} icon={Plus} label="Obby Kit" accent="text-[#facc15]" />
            <ToolBtn onClick={() => onRunQuickPlugin('build_house_block')} icon={Box} label="Mini Vila" accent="text-[#f472b6]" />
            <Divider />
            <ToolBtn onClick={() => onUpdateLighting({ skyPreset: 'day', clockTime: 14, fogColor: '#bfe0f7' })} icon={Sun} label="Dia" accent="text-[#fde047]" />
            <ToolBtn onClick={() => onUpdateLighting({ skyPreset: 'sunset', clockTime: 17.5, fogColor: '#c98878' })} icon={Sun} label="Pôr do Sol" accent="text-[#fb923c]" />
            <ToolBtn onClick={() => onUpdateLighting({ skyPreset: 'night', clockTime: 22.5, fogColor: '#121d3b' })} icon={Paintbrush} label="Noite" accent="text-[#818cf8]" />
          </>
        )}
      </div>
    </header>
  );
};
