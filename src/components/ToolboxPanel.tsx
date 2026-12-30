import {
  BadgeCheck,
  Box,
  Car,
  ChevronRight,
  Clock,
  Coins,
  Cpu,
  ExternalLink,
  Flame,
  Flag,
  Gamepad2,
  Home,
  Image as ImageIcon,
  Lamp,
  Layers,
  LayoutGrid,
  Lightbulb,
  Loader2,
  Menu,
  Play,
  Plus,
  Puzzle,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Sword,
  ThumbsUp,
  Trees,
  User,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CREATOR_STORE_ASSETS,
  PluginDef,
  STORE_AUDIO_ITEMS,
  STORE_CATEGORIES,
  StoreAsset,
  STUDIO_PLUGINS,
} from '../data/catalog';
import { playSynthSound } from '../engine/audioSynth';
import { RobloxStoreItem } from '../types/studio';

interface ToolboxPanelProps {
  recentAssetIds: string[];
  inventoryAssetIds: string[];
  recentStoreItems: RobloxStoreItem[];
  onInsertAsset: (asset: StoreAsset) => void;
  onInsertRobloxStoreItem: (item: RobloxStoreItem) => void;
  onInsertAudio: (name: string, preset: string) => void;
  onRunPlugin: (plugin: PluginDef) => void;
  onClose?: () => void;
}

const STORE_CATEGORY_TILES: {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  category: RobloxStoreItem['category'];
  query: string;
}[] = [
  { id: '3d', label: 'Modelos 3D', icon: Box, category: 'Model', query: '' },
  { id: 'vfx', label: 'Efeitos Visuais', icon: Sparkles, category: 'Model', query: 'effect' },
  { id: '2d', label: 'Assets 2D', icon: ImageIcon, category: 'Decal', query: '' },
  { id: 'gameplay', label: 'Gameplay', icon: Gamepad2, category: 'Model', query: 'obby' },
  { id: 'plugins', label: 'Plugins', icon: Puzzle, category: 'Plugin', query: '' },
  { id: 'audio', label: 'Áudio', icon: Volume2, category: 'Audio', query: '' },
];

function isSafeStoreUrl(url?: string | null): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname === 'create.roblox.com';
  } catch {
    return false;
  }
}

function AssetGlyph({ glyph, color }: { glyph: string; color: string }) {
  const cls = 'w-5 h-5 drop-shadow';
  switch (glyph) {
    case 'sword':
    case 'katana':
      return <Sword className={cls} style={{ color }} />;
    case 'blaster':
      return <Zap className={cls} style={{ color }} />;
    case 'coin':
    case 'chest':
      return <Coins className={cls} style={{ color }} />;
    case 'flag':
      return <Flag className={cls} style={{ color }} />;
    case 'lava':
    case 'fire':
      return <Flame className={cls} style={{ color }} />;
    case 'jump':
    case 'speed':
      return <Zap className={cls} style={{ color }} />;
    case 'car':
    case 'truck':
      return <Car className={cls} style={{ color }} />;
    case 'house':
    case 'tower':
    case 'shop':
      return <Home className={cls} style={{ color }} />;
    case 'tree':
    case 'palm':
      return <Trees className={cls} style={{ color }} />;
    case 'lamp':
      return <Lamp className={cls} style={{ color }} />;
    case 'avatar':
      return <User className={cls} style={{ color }} />;
    case 'portal':
      return <Sparkles className={cls} style={{ color }} />;
    case 'traffic':
      return <Cpu className={cls} style={{ color }} />;
    default:
      return <Box className={cls} style={{ color }} />;
  }
}

const StoreThumb: React.FC<{ item: RobloxStoreItem }> = ({ item }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [item.id, item.thumbnailUrl]);

  if (!failed && item.id > 0) {
    return (
      <img
        src={`/api/roblox/store/thumb/${item.id}`}
        alt={item.name}
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-contain p-1 bg-[#141518]"
      />
    );
  }

  return (
    <div className="w-full h-full flex items-center justify-center bg-[#141518] text-[#4b5563]">
      {item.category === 'Audio' ? <Volume2 className="w-6 h-6" /> : <Box className="w-6 h-6" />}
    </div>
  );
};

export const ToolboxPanel: React.FC<ToolboxPanelProps> = ({
  recentAssetIds,
  inventoryAssetIds,
  recentStoreItems,
  onInsertAsset,
  onInsertRobloxStoreItem,
  onInsertAudio,
  onRunPlugin,
  onClose,
}) => {
  const [tab, setTab] = useState<'store' | 'inventory' | 'recent' | 'plugins'>('store');
  const [storeSource, setStoreSource] = useState<'roblox_live' | 'local_kits'>('roblox_live');
  const [showFilters, setShowFilters] = useState(false);
  const [showAllResults, setShowAllResults] = useState(false);

  // Local kits filters
  const [localTypeFilter, setLocalTypeFilter] = useState<'Models' | 'MeshParts' | 'Audio' | 'Plugins'>('Models');
  const [localCategory, setLocalCategory] = useState<StoreAsset['category'] | 'ALL'>('ALL');

  // Live Roblox Creator Store state
  const [liveCategory, setLiveCategory] = useState<RobloxStoreItem['category']>('Model');
  const [liveQuery, setLiveQuery] = useState('');
  const [liveInput, setLiveInput] = useState('');
  const [liveItems, setLiveItems] = useState<RobloxStoreItem[]>([]);
  const [liveNextToken, setLiveNextToken] = useState<string | null>(null);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveLoadingMore, setLiveLoadingMore] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const reqIdRef = useRef(0);

  const fetchLiveStore = useCallback(
    async (category: RobloxStoreItem['category'], query: string, pageToken?: string | null) => {
      const currentReqId = ++reqIdRef.current;
      const isAppend = Boolean(pageToken);
      if (isAppend) setLiveLoadingMore(true);
      else setLiveLoading(true);
      setLiveError(null);

      try {
        const params = new URLSearchParams({
          category,
          pageSize: '18',
        });
        if (query.trim()) params.set('query', query.trim());
        if (pageToken) params.set('pageToken', pageToken);

        const res = await fetch(`/api/roblox/store/search?${params.toString()}`);
        const data = (await res.json()) as {
          items?: RobloxStoreItem[];
          nextPageToken?: string | null;
          error?: string;
        };
        if (currentReqId !== reqIdRef.current) return;
        if (!res.ok) {
          throw new Error(data.error || 'Erro ao acessar a Loja do Criador do Roblox.');
        }

        const fetched = data.items || [];
        setLiveItems((prev) => {
          if (!isAppend) return fetched;
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...fetched.filter((item) => !seen.has(item.id))];
        });
        setLiveNextToken(data.nextPageToken || null);
      } catch (err) {
        if (currentReqId !== reqIdRef.current) return;
        setLiveError(err instanceof Error ? err.message : 'Falha ao conectar na Loja do Roblox.');
      } finally {
        if (currentReqId === reqIdRef.current) {
          setLiveLoading(false);
          setLiveLoadingMore(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    if (tab !== 'store' || storeSource !== 'roblox_live') return;
    void fetchLiveStore(liveCategory, liveQuery, null);
  }, [tab, storeSource, liveCategory, liveQuery, fetchLiveStore]);

  const visibleLocalAssets = useMemo(() => {
    let base = CREATOR_STORE_ASSETS;
    if (tab === 'inventory') {
      base = CREATOR_STORE_ASSETS.filter((a) => inventoryAssetIds.includes(a.id));
    } else if (tab === 'recent') {
      base = recentAssetIds
        .map((id) => CREATOR_STORE_ASSETS.find((a) => a.id === id))
        .filter((x): x is StoreAsset => Boolean(x));
    } else {
      if (localTypeFilter === 'MeshParts') {
        base = base.filter((a) => a.storeType === 'MeshParts');
      }
      if (localCategory !== 'ALL') {
        base = base.filter((a) => a.category === localCategory);
      }
    }
    const q = liveInput.trim().toLowerCase();
    if (q && storeSource === 'local_kits') {
      base = base.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q) ||
          a.author.toLowerCase().includes(q),
      );
    }
    return base;
  }, [tab, storeSource, localTypeFilter, localCategory, liveInput, recentAssetIds, inventoryAssetIds]);

  const isStoreHome = tab === 'store' && storeSource === 'roblox_live' && !showAllResults && !liveQuery;
  const showPluginsView =
    tab === 'plugins' || (tab === 'store' && storeSource === 'local_kits' && localTypeFilter === 'Plugins');
  const showAudioView = tab === 'store' && storeSource === 'local_kits' && localTypeFilter === 'Audio';

  return (
    <section className="flex flex-col h-full min-h-0 bg-[#1a1b1f] select-none">
      {/* Header Toolbox (fiel ao print) */}
      <div className="h-7 px-2.5 flex items-center justify-between bg-[#1f2126] border-b border-[#2c2f36] shrink-0">
        <span className="text-[11px] font-semibold text-[#e6e8ec] mx-auto pl-4">
          Toolbox
        </span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-[#8e939e] hover:text-white p-0.5 rounded"
            title="Fechar Toolbox"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* 4 Abas com ícones limpos (fiel ao print) */}
      <div className="grid grid-cols-4 border-b border-[#2c2f36] bg-[#1a1b1f] shrink-0">
        {[
          { id: 'store' as const, icon: ShoppingBag, label: 'Loja' },
          { id: 'inventory' as const, icon: LayoutGrid, label: 'Inventário' },
          { id: 'recent' as const, icon: Clock, label: 'Recentes' },
          { id: 'plugins' as const, icon: Lightbulb, label: 'Plugins' },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              title={t.label}
              className={`flex items-center justify-center py-2 border-b-2 transition-colors ${
                active
                  ? 'border-[#e6e8ec] text-white bg-[#202227]'
                  : 'border-transparent text-[#8e939e] hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
            </button>
          );
        })}
      </div>

      {/* Corpo rolável */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-3 min-h-0">
        {tab === 'store' && (
          <div className="space-y-2">
            {/* Cabeçalho ≡ Creator Store + alternador Roblox / Kits */}
            <div className="flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={() => {
                  setShowAllResults(false);
                  setLiveQuery('');
                  setLiveInput('');
                  setLiveCategory('Model');
                }}
                className="flex items-center gap-1.5 text-[11px] font-semibold text-[#e6e8ec] hover:text-white"
              >
                <Menu className="w-3.5 h-3.5 text-[#8e939e]" />
                <span>{storeSource === 'roblox_live' ? 'Creator Store' : 'Kits 3D Locais'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setStoreSource((s) => (s === 'roblox_live' ? 'local_kits' : 'roblox_live'))
                }
                className="text-[10px] px-1.5 py-0.5 rounded bg-[#272930] hover:bg-[#31343d] border border-[#353841] text-[#7ccbff] font-medium"
                title="Alternar entre Loja oficial do Roblox e Kits 3D locais"
              >
                {storeSource === 'roblox_live' ? 'Kits 3D' : 'Loja Roblox'}
              </button>
            </div>

            {/* Barra de busca compacta + ícone de filtro (fiel ao print) */}
            <div className="flex items-center gap-1.5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (storeSource === 'roblox_live') {
                    setLiveQuery(liveInput);
                    setShowAllResults(true);
                  }
                }}
                className="relative flex-1 min-w-0"
              >
                <Search className="w-3.5 h-3.5 text-[#7a808d] absolute left-2 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={liveInput}
                  onChange={(e) => setLiveInput(e.target.value)}
                  placeholder="Buscar"
                  className="studio-input w-full pl-7 pr-2 py-1.5 text-[11px] bg-[#141518] border-[#2e3139]"
                />
              </form>

              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className={`p-1.5 rounded border transition-colors ${
                  showFilters
                    ? 'bg-[#2a3140] border-[#389bff] text-white'
                    : 'bg-[#222429] border-[#30333b] text-[#9aa0ac] hover:text-white'
                }`}
                title="Filtros de categoria"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            </div>

            {showFilters && storeSource === 'roblox_live' && (
              <div className="rounded-md bg-[#202227] border border-[#30333b] p-2 space-y-1.5">
                <div className="text-[10px] font-semibold text-[#9aa0ac]">Tipo de Asset</div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'Model', label: 'Modelos' },
                      { id: 'MeshPart', label: 'Meshes' },
                      { id: 'Decal', label: 'Decals' },
                      { id: 'Audio', label: 'Áudio' },
                      { id: 'Plugin', label: 'Plugins' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setLiveCategory(cat.id);
                        setShowAllResults(true);
                      }}
                      className={`py-1 rounded text-[10px] font-medium ${
                        liveCategory === cat.id
                          ? 'bg-[#389bff] text-white'
                          : 'bg-[#2a2d34] text-[#c7cdd8] hover:bg-[#343842]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {showFilters && storeSource === 'local_kits' && (
              <select
                value={localTypeFilter}
                onChange={(e) => {
                  setLocalTypeFilter(e.target.value as typeof localTypeFilter);
                  setLocalCategory('ALL');
                }}
                className="studio-input w-full px-2 py-1 text-[11px]"
              >
                <option value="Models">Modelos 3D</option>
                <option value="MeshParts">MeshParts</option>
                <option value="Audio">Áudio</option>
                <option value="Plugins">Plugins</option>
              </select>
            )}
          </div>
        )}

        {/* --- MODO LOJA ROBLOX AO VIVO (visual do print) --- */}
        {tab === 'store' && storeSource === 'roblox_live' ? (
          isStoreHome ? (
            <>
              {/* Grade 2 colunas de Categorias (EXATAMENTE como no print!) */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-[#d4d8e0]">Categorias</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {STORE_CATEGORY_TILES.map((tile) => {
                    const Icon = tile.icon;
                    return (
                      <button
                        key={tile.id}
                        type="button"
                        onClick={() => {
                          setLiveCategory(tile.category);
                          setLiveQuery(tile.query);
                          setLiveInput(tile.query);
                          setShowAllResults(true);
                        }}
                        className="flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-md bg-[#26282f] hover:bg-[#30333c] border border-[#32353e] text-[#d6d9e0] hover:text-white transition-colors"
                      >
                        <Icon className="w-4 h-4 text-[#cfd3db]" />
                        <span className="text-[10px] font-medium truncate w-full text-center">
                          {tile.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Seção Em Alta (Trending) com 3 miniaturas por linha (fiel ao print!) */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#d4d8e0]">Em Alta</span>
                  <button
                    type="button"
                    onClick={() => setShowAllResults(true)}
                    className="flex items-center gap-0.5 text-[10px] text-[#9aa0ac] hover:text-white"
                  >
                    <span>Ver Tudo</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>

                {liveLoading ? (
                  <div className="py-6 flex items-center justify-center gap-1.5 text-[11px] text-[#8e939e]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#389bff]" />
                    <span>Carregando...</span>
                  </div>
                ) : liveError ? (
                  <div className="rounded bg-[#321b1b] border border-[#6e2b2b] p-2 text-[10px] text-[#fca5a5]">
                    {liveError}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-1.5">
                    {liveItems.slice(0, 9).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(
                            'application/x-bloxforge-asset',
                            JSON.stringify({ kind: 'roblox_store', item }),
                          );
                          e.dataTransfer.effectAllowed = 'copy';
                        }}
                        onClick={() => onInsertRobloxStoreItem(item)}
                        title={`Arraste para o mapa ou clique: ${item.name} — @${item.creatorName}`}
                        className="group relative aspect-square rounded-md overflow-hidden border border-[#2c2f36] hover:border-[#389bff] bg-[#141518] cursor-grab active:cursor-grabbing transition-colors"
                      >
                        <StoreThumb item={item} />
                        <span className="absolute inset-x-0 bottom-0 bg-black/75 text-[8px] text-white px-1 py-0.5 truncate opacity-0 group-hover:opacity-100 transition-opacity">
                          {item.name}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Resultados expandidos / pesquisa na Loja oficial */
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10px] text-[#9aa0ac]">
                <button
                  type="button"
                  onClick={() => {
                    setShowAllResults(false);
                    setLiveQuery('');
                    setLiveInput('');
                    setLiveCategory('Model');
                  }}
                  className="text-[#7ccbff] hover:underline font-medium"
                >
                  ← Categorias
                </button>
                <span>{liveItems.length} itens</span>
              </div>

              {liveLoading ? (
                <div className="py-10 flex flex-col items-center gap-2 text-[11px] text-[#8e939e]">
                  <Loader2 className="w-5 h-5 animate-spin text-[#389bff]" />
                  <span>Buscando na Loja Roblox...</span>
                </div>
              ) : liveError ? (
                <div className="rounded bg-[#321b1b] border border-[#6e2b2b] p-2.5 text-[11px] text-[#fca5a5] space-y-1.5">
                  <p>{liveError}</p>
                  <button
                    type="button"
                    onClick={() => void fetchLiveStore(liveCategory, liveQuery, null)}
                    className="text-white underline font-medium"
                  >
                    Tentar novamente
                  </button>
                </div>
              ) : liveItems.length === 0 ? (
                <div className="rounded border border-dashed border-[#30333b] p-5 text-center text-[11px] text-[#8e939e]">
                  Nenhum resultado. Tente palavras em inglês (car, house, tree).
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-1.5">
                    {liveItems.map((item) => (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(
                            'application/x-bloxforge-asset',
                            JSON.stringify({ kind: 'roblox_store', item }),
                          );
                          e.dataTransfer.effectAllowed = 'copy';
                        }}
                        className="group rounded-md border border-[#2e3139] bg-[#22242a] hover:border-[#389bff] overflow-hidden flex flex-col cursor-grab active:cursor-grabbing transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onInsertRobloxStoreItem(item)}
                          className="relative h-20 w-full bg-[#141518] overflow-hidden"
                          title={`Arraste para o mapa ou clique para inserir "${item.name}"`}
                        >
                          <StoreThumb item={item} />
                          {item.hasScripts && (
                            <span className="absolute top-1 left-1 px-1 py-0.5 rounded bg-black/75 text-[#fbbf24] text-[8px] font-semibold">
                              {item.scriptCount || 1} scr
                            </span>
                          )}
                        </button>
                        <div className="p-1.5 space-y-1">
                          <button
                            type="button"
                            onClick={() => onInsertRobloxStoreItem(item)}
                            className="text-left w-full"
                          >
                            <div className="text-[10px] font-medium text-[#eceef2] group-hover:text-[#7ccbff] line-clamp-1">
                              {item.name}
                            </div>
                            <div className="flex items-center gap-0.5 text-[9px] text-[#8e939e] truncate">
                              <span className="truncate">@{item.creatorName}</span>
                              {item.creatorVerified && (
                                <BadgeCheck className="w-2.5 h-2.5 text-[#389bff] shrink-0" />
                              )}
                            </div>
                          </button>
                          <div className="flex items-center justify-between text-[9px] pt-0.5 border-t border-[#2d3038] text-[#8e939e] tabular-nums">
                            <span className="flex items-center gap-0.5 text-[#4ade80]">
                              <ThumbsUp className="w-2.5 h-2.5" />
                              {item.voteCount > 0 ? `${item.upVotePercent}%` : item.priceDisplay}
                            </span>
                            {isSafeStoreUrl(item.storeUrl) && (
                              <a
                                href={item.storeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:text-white"
                                title="Abrir na Loja Roblox"
                              >
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {liveNextToken && (
                    <button
                      type="button"
                      disabled={liveLoadingMore}
                      onClick={() => void fetchLiveStore(liveCategory, liveQuery, liveNextToken)}
                      className="studio-btn w-full py-1.5 text-[10px] bg-[#26282f] hover:bg-[#30333c] border border-[#353841] text-[#e6e8ec]"
                    >
                      {liveLoadingMore ? 'Carregando...' : 'Carregar mais'}
                    </button>
                  )}
                </>
              )}
            </div>
          )
        ) : showPluginsView ? (
          <div className="space-y-1.5">
            {STUDIO_PLUGINS.map((plg) => (
              <div
                key={plg.id}
                className="rounded-md border border-[#2e3139] bg-[#22242a] p-2 space-y-1.5"
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-7 h-7 rounded flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: plg.accent }}
                  >
                    <Layers className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-white truncate">{plg.name}</div>
                    <div className="text-[9px] text-[#8e939e]">{plg.price}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRunPlugin(plg)}
                  className="studio-btn w-full py-1 text-[10px] bg-[#389bff] hover:bg-[#1d87f5] text-white font-semibold"
                >
                  Executar
                </button>
              </div>
            ))}
          </div>
        ) : showAudioView ? (
          <div className="space-y-1">
            {STORE_AUDIO_ITEMS.map((aud) => (
              <div
                key={aud.id}
                className="flex items-center gap-2 p-1.5 rounded border border-[#2e3139] bg-[#22242a]"
              >
                <button
                  type="button"
                  onClick={() => playSynthSound(aud.preset, 0.25)}
                  className="w-6 h-6 rounded bg-[#141518] hover:bg-[#389bff] text-white flex items-center justify-center shrink-0"
                >
                  <Play className="w-3 h-3" />
                </button>
                <span className="flex-1 text-[11px] text-white truncate">{aud.name}</span>
                <button
                  type="button"
                  onClick={() => onInsertAudio(aud.name, aud.preset)}
                  className="p-1 text-[#cfd3db] hover:text-white"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {tab === 'recent' && recentStoreItems.length > 0 && (
              <div className="space-y-1 pb-2 border-b border-[#2c2f36]">
                <div className="text-[10px] font-semibold text-[#7ccbff]">Recentes da Loja</div>
                <div className="grid grid-cols-3 gap-1">
                  {recentStoreItems.map((item) => (
                    <button
                      key={`rec_rbx_${item.id}`}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData(
                          'application/x-bloxforge-asset',
                          JSON.stringify({ kind: 'roblox_store', item }),
                        );
                        e.dataTransfer.effectAllowed = 'copy';
                      }}
                      onClick={() => onInsertRobloxStoreItem(item)}
                      className="aspect-square rounded border border-[#2e3139] hover:border-[#389bff] overflow-hidden bg-[#141518] cursor-grab active:cursor-grabbing"
                      title={`Arraste ou clique: ${item.name}`}
                    >
                      <StoreThumb item={item} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === 'store' && (
              <div className="grid grid-cols-2 gap-1">
                {STORE_CATEGORIES.slice(0, 6).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setLocalCategory(localCategory === c.id ? 'ALL' : c.id)}
                    className={`py-1.5 rounded text-[10px] font-medium border transition-colors ${
                      localCategory === c.id
                        ? 'bg-[#1a3450] border-[#389bff] text-white'
                        : 'bg-[#26282f] border-[#32353e] text-[#c7cdd8] hover:bg-[#30333c]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5">
              {visibleLocalAssets.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData(
                      'application/x-bloxforge-asset',
                      JSON.stringify({ kind: 'local_asset', asset }),
                    );
                    e.dataTransfer.effectAllowed = 'copy';
                  }}
                  onClick={() => onInsertAsset(asset)}
                  title={`Arraste para o mapa ou clique: ${asset.name}`}
                  className="group text-left rounded-md border border-[#2e3139] bg-[#22242a] hover:border-[#389bff] overflow-hidden flex flex-col cursor-grab active:cursor-grabbing"
                >
                  <div
                    className="h-14 w-full flex items-center justify-center relative"
                    style={{ background: asset.previewBg }}
                  >
                    <AssetGlyph glyph={asset.glyph} color="#ffffff" />
                  </div>
                  <div className="p-1 text-[10px] text-[#e6e8ec] group-hover:text-[#7ccbff] truncate">
                    {asset.name}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
