import {
  Box,
  Boxes,
  Camera,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  FileCode2,
  Folder,
  Globe,
  HardDrive,
  Layout,
  Lightbulb,
  Lock,
  MessageSquare,
  Mountain,
  Palette,
  Plus,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Unlock,
  Users,
  Volume2,
  Wrench,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { NodeClass, SceneNode } from '../types/studio';

interface ExplorerPanelProps {
  nodes: SceneNode[];
  selectedId: string | null;
  isPlaying: boolean;
  playerName: string;
  backpackItems: string[];
  onSelect: (id: string) => void;
  onInsertChild: (parentId: string, className: NodeClass) => void;
  onReparent: (nodeId: string, newParentId: string) => void;
  onRename: (nodeId: string, newName: string) => void;
  onDelete: (nodeId: string) => void;
  onDuplicate: (nodeId: string) => void;
  onToggleVisible: (nodeId: string) => void;
  onToggleLock: (nodeId: string) => void;
  onOpenScript: (nodeId: string) => void;
}

const INSERT_OPTIONS: { className: NodeClass; label: string }[] = [
  { className: 'Part', label: 'Part (Bloco)' },
  { className: 'WedgePart', label: 'WedgePart (Cunha)' },
  { className: 'SpawnLocation', label: 'SpawnLocation' },
  { className: 'Model', label: 'Model' },
  { className: 'Folder', label: 'Folder' },
  { className: 'Tool', label: 'Tool (Item)' },
  { className: 'Script', label: 'Script (Servidor)' },
  { className: 'LocalScript', label: 'LocalScript (Cliente)' },
  { className: 'PointLight', label: 'PointLight' },
  { className: 'ScreenGui', label: 'ScreenGui' },
  { className: 'TextLabel', label: 'TextLabel' },
  { className: 'TextButton', label: 'TextButton' },
  { className: 'Sound', label: 'Sound' },
];

function NodeIcon({ className }: { className: NodeClass }) {
  switch (className) {
    case 'Workspace':
      return <Globe className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />;
    case 'Camera':
      return <Camera className="w-3.5 h-3.5 text-[#cbd5e1] shrink-0" />;
    case 'Terrain':
      return <Mountain className="w-3.5 h-3.5 text-[#4ade80] shrink-0" />;
    case 'Players':
      return <Users className="w-3.5 h-3.5 text-[#60a5fa] shrink-0" />;
    case 'Lighting':
      return <Sun className="w-3.5 h-3.5 text-[#facc15] shrink-0" />;
    case 'MaterialService':
      return <Palette className="w-3.5 h-3.5 text-[#fb923c] shrink-0" />;
    case 'ReplicatedFirst':
    case 'ReplicatedStorage':
      return <HardDrive className="w-3.5 h-3.5 text-[#a78bfa] shrink-0" />;
    case 'ServerScriptService':
    case 'ServerStorage':
      return <Boxes className="w-3.5 h-3.5 text-[#34d399] shrink-0" />;
    case 'StarterGui':
    case 'ScreenGui':
    case 'Frame':
    case 'TextLabel':
    case 'TextButton':
      return <Layout className="w-3.5 h-3.5 text-[#93c5fd] shrink-0" />;
    case 'StarterPack':
    case 'Tool':
      return <Wrench className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" />;
    case 'StarterPlayer':
      return <Users className="w-3.5 h-3.5 text-[#f59e0b] shrink-0" />;
    case 'Teams':
      return <Users className="w-3.5 h-3.5 text-[#c084fc] shrink-0" />;
    case 'SoundService':
    case 'Sound':
      return <Volume2 className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />;
    case 'TextChatService':
      return <MessageSquare className="w-3.5 h-3.5 text-[#cbd5e1] shrink-0" />;
    case 'Model':
      return <Boxes className="w-3.5 h-3.5 text-[#f472b6] shrink-0" />;
    case 'Folder':
      return <Folder className="w-3.5 h-3.5 text-[#facc15] shrink-0" />;
    case 'Script':
      return <FileCode2 className="w-3.5 h-3.5 text-[#60a5fa] shrink-0" />;
    case 'LocalScript':
      return <FileCode2 className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />;
    case 'PointLight':
    case 'SpotLight':
      return <Lightbulb className="w-3.5 h-3.5 text-[#fde047] shrink-0" />;
    case 'ParticleEmitter':
      return <Sparkles className="w-3.5 h-3.5 text-[#e879f9] shrink-0" />;
    case 'SpawnLocation':
      return <Box className="w-3.5 h-3.5 text-[#e2e8f0] shrink-0" />;
    default:
      return <Box className="w-3.5 h-3.5 text-[#cbd5e1] shrink-0" />;
  }
}

export const ExplorerPanel: React.FC<ExplorerPanelProps> = ({
  nodes,
  selectedId,
  isPlaying,
  playerName,
  backpackItems,
  onSelect,
  onInsertChild,
  onReparent,
  onRename,
  onDelete,
  onDuplicate,
  onToggleVisible,
  onToggleLock,
  onOpenScript,
}) => {
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(['svc_workspace', 'svc_players', 'svc_lighting', 'svc_serverscript', 'svc_startergui', 'svc_starterpack']),
  );
  const [insertMenuFor, setInsertMenuFor] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const childrenMap = useMemo(() => {
    const map = new Map<string | null, SceneNode[]>();
    for (const node of nodes) {
      const key = node.parentId;
      const list = map.get(key) ?? [];
      list.push(node);
      map.set(key, list);
    }
    return map;
  }, [nodes]);

  const query = search.trim().toLowerCase();

  const matchesOrDescendant = (node: SceneNode): boolean => {
    if (!query) return true;
    if (node.name.toLowerCase().includes(query) || node.className.toLowerCase().includes(query)) {
      return true;
    }
    const kids = childrenMap.get(node.id) ?? [];
    return kids.some(matchesOrDescendant);
  };

  const renderNode = (node: SceneNode, depth: number) => {
    if (!matchesOrDescendant(node)) return null;
    const kids = (childrenMap.get(node.id) ?? []).filter(matchesOrDescendant);
    const hasKids = kids.length > 0 || (node.id === 'svc_players' && isPlaying);
    const isExp = expanded.has(node.id) || Boolean(query);
    const isSel = selectedId === node.id;
    const isDragOver = dragOverId === node.id;

    return (
      <div key={node.id}>
        <div
          draggable={!node.isService}
          onDragStart={(e) => {
            e.dataTransfer.setData('text/plain', node.id);
          }}
          onDragOver={(e) => {
            if (node.className === 'Workspace' || node.className === 'Model' || node.className === 'Folder' || node.className === 'StarterPack' || node.className === 'StarterGui' || node.className === 'ServerScriptService' || node.className === 'Lighting' || node.className === 'ReplicatedStorage' || node.className === 'SoundService') {
              e.preventDefault();
              setDragOverId(node.id);
            }
          }}
          onDragLeave={() => {
            if (dragOverId === node.id) setDragOverId(null);
          }}
          onDrop={(e) => {
            e.preventDefault();
            const draggedId = e.dataTransfer.getData('text/plain');
            setDragOverId(null);
            if (draggedId && draggedId !== node.id) {
              onReparent(draggedId, node.id);
              setExpanded((prev) => new Set(prev).add(node.id));
            }
          }}
          onClick={() => onSelect(node.id)}
          onDoubleClick={() => {
            if (node.className === 'Script' || node.className === 'LocalScript') {
              onOpenScript(node.id);
            } else if (!node.isService) {
              setEditingId(node.id);
              setEditValue(node.name);
            }
          }}
          style={{ paddingLeft: `${depth * 14 + 6}px` }}
          className={`group relative flex items-center gap-1 pr-1.5 h-[24px] text-[12px] cursor-pointer select-none ${
            isSel
              ? 'bg-[#0b5ca8] text-white'
              : isDragOver
              ? 'bg-[#8b46ff]/35 ring-1 ring-[#a855f7] text-white'
              : 'text-[#d7dbe2] hover:bg-[#31353e]'
          }`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (hasKids) toggleExpand(node.id);
            }}
            className="w-3.5 h-3.5 flex items-center justify-center text-[#9ca3af] hover:text-white shrink-0"
          >
            {hasKids ? (
              isExp ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />
            ) : null}
          </button>

          <NodeIcon className={node.className} />

          {editingId === node.id ? (
            <input
              autoFocus
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onBlur={() => {
                if (editValue.trim()) onRename(node.id, editValue.trim());
                setEditingId(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (editValue.trim()) onRename(node.id, editValue.trim());
                  setEditingId(null);
                } else if (e.key === 'Escape') {
                  setEditingId(null);
                }
              }}
              onClick={(e) => e.stopPropagation()}
              className="flex-1 min-w-0 bg-[#14161a] text-white text-[12px] px-1 rounded border border-[#00a2ff] outline-none"
            />
          ) : (
            <span className={`flex-1 truncate ${!node.visible ? 'opacity-45' : ''}`}>
              {node.name}
            </span>
          )}

          {/* Botões rápidos ao passar o mouse (inclui botão + igual ao Roblox Studio) */}
          <div className={`flex items-center gap-0.5 ${isSel || insertMenuFor === node.id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setInsertMenuFor(insertMenuFor === node.id ? null : node.id);
              }}
              title="Inserir objeto aqui"
              className="p-0.5 rounded hover:bg-white/20 text-[#d1d5db] hover:text-white"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            {!node.isService && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleVisible(node.id);
                  }}
                  title={node.visible ? 'Ocultar' : 'Mostrar'}
                  className="p-0.5 rounded hover:bg-white/20 text-[#cbd5e1]"
                >
                  {node.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleLock(node.id);
                  }}
                  title={node.locked ? 'Destravar' : 'Travar'}
                  className="p-0.5 rounded hover:bg-white/20 text-[#cbd5e1]"
                >
                  {node.locked ? <Lock className="w-3 h-3 text-[#facc15]" /> : <Unlock className="w-3 h-3" />}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDuplicate(node.id);
                  }}
                  title="Duplicar"
                  className="p-0.5 rounded hover:bg-white/20 text-[#cbd5e1]"
                >
                  <Copy className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(node.id);
                  }}
                  title="Excluir"
                  className="p-0.5 rounded hover:bg-red-500/40 text-[#fca5a5]"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </>
            )}
          </div>

          {insertMenuFor === node.id && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-2 top-6 z-40 w-44 rounded-md border border-[#353841] bg-[#1a1b1f] shadow-2xl py-1 max-h-60 overflow-y-auto"
            >
              <div className="px-2.5 py-1 text-[10px] font-semibold text-[#8e939e] border-b border-[#2c2f36]">
                Inserir em {node.name}
              </div>
              {INSERT_OPTIONS.map((opt) => (
                <button
                  key={opt.className}
                  type="button"
                  onClick={() => {
                    onInsertChild(node.id, opt.className);
                    setExpanded((prev) => new Set(prev).add(node.id));
                    setInsertMenuFor(null);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 text-left text-xs text-[#e6e8ec] hover:bg-[#0b5ca8]"
                >
                  <NodeIcon className={opt.className} />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Subtree */}
        {isExp && (
          <div>
            {node.id === 'svc_players' && isPlaying && (
              <div style={{ paddingLeft: `${(depth + 1) * 14 + 6}px` }} className="text-[12px] text-[#93c5fd] py-0.5">
                <div className="flex items-center gap-1.5 h-[22px]">
                  <Users className="w-3.5 h-3.5 text-[#38bdf8]" />
                  <span>{playerName}</span>
                </div>
                <div style={{ paddingLeft: '18px' }}>
                  <div className="flex items-center gap-1.5 h-[20px] text-[#fde68a]">
                    <Folder className="w-3 h-3" />
                    <span>Backpack</span>
                  </div>
                  {backpackItems.map((item, idx) => (
                    <div key={`${item}_${idx}`} style={{ paddingLeft: '18px' }} className="flex items-center gap-1.5 h-[20px] text-[#cbd5e1]">
                      <Wrench className="w-3 h-3 text-[#fbbf24]" />
                      <span className="truncate">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {kids.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  const roots = childrenMap.get(null) ?? [];

  return (
    <div
      className="flex flex-col h-full min-h-0 bg-[#1a1b1f]"
      onClick={() => insertMenuFor && setInsertMenuFor(null)}
    >
      <div className="px-2 py-1.5 border-b border-[#2c2f36] bg-[#1a1b1f]">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#7a808d] absolute left-2 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar"
            className="studio-input w-full pl-7 pr-2 py-1 text-[11px] bg-[#141518] border-[#2e3139]"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-1">
        {roots.map((r) => renderNode(r, 0))}
      </div>
    </div>
  );
};
