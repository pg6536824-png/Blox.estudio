import { ChevronDown, ChevronRight, ExternalLink, FileCode2, Search, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { BRICK_COLOR_PALETTE, ROBLOX_MATERIALS } from '../data/materials';
import { BehaviorTag, LightingSettings, MaterialName, PartShape, SceneNode } from '../types/studio';

interface PropertiesPanelProps {
  selectedNode: SceneNode | null;
  lighting: LightingSettings;
  onUpdateNode: (id: string, patch: Partial<SceneNode>) => void;
  onUpdateLighting: (patch: Partial<LightingSettings>) => void;
  onDeleteNode: (id: string) => void;
  onOpenScript: (id: string) => void;
}

const BEHAVIOR_OPTIONS: { value: BehaviorTag; label: string }[] = [
  { value: 'None', label: 'Nenhum' },
  { value: 'KillBrick', label: 'KillBrick (Lava)' },
  { value: 'Coin', label: 'Moeda Coletável (+10)' },
  { value: 'JumpPad', label: 'Jump Pad (Super Pulo)' },
  { value: 'SpeedPad', label: 'Speed Pad (Turbo)' },
  { value: 'Checkpoint', label: 'Checkpoint' },
  { value: 'Spinning', label: 'Girar Continuamente' },
  { value: 'Floating', label: 'Flutuar Suavemente' },
  { value: 'Portal', label: 'Portal / Vitória' },
];

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  selectedNode,
  lighting,
  onUpdateNode,
  onUpdateLighting,
  onDeleteNode,
  onOpenScript,
}) => {
  const [filterText, setFilterText] = useState('');
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    appearance: true,
    transform: true,
    behavior: true,
    data: true,
    light: true,
    gui: true,
    lighting: true,
  });

  const toggle = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const matchesFilter = (label: string) => {
    const q = filterText.trim().toLowerCase();
    if (!q) return true;
    return label.toLowerCase().includes(q);
  };

  const Section = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => (
    <div className="border-b border-[#2c2f36]">
      <button
        type="button"
        onClick={() => toggle(id)}
        className="w-full flex items-center gap-1.5 px-2 py-1.5 text-[11px] font-semibold text-[#cfd3db] bg-[#1f2126] hover:bg-[#272a31]"
      >
        {openSections[id] ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        <span>{title}</span>
      </button>
      {openSections[id] && <div className="divide-y divide-[#25272e]">{children}</div>}
    </div>
  );

  const Row = ({ label, children }: { label: string; children: React.ReactNode }) => {
    if (!matchesFilter(label)) return null;
    return (
      <div className="grid grid-cols-[108px_1fr] items-center min-h-[26px] px-2 py-1 gap-2 text-[11px]">
        <span className="text-[#9aa0ac] truncate">{label}</span>
        <div className="min-w-0 flex items-center gap-1">{children}</div>
      </div>
    );
  };

  const Vec3Row = ({
    label,
    value,
    step = 0.5,
    onChange,
  }: {
    label: string;
    value: [number, number, number];
    step?: number;
    onChange: (next: [number, number, number]) => void;
  }) => (
    <Row label={label}>
      <div className="grid grid-cols-3 gap-1 w-full">
        {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
          <label key={axis} className="relative flex items-center">
            <span className="absolute left-1 text-[9px] text-[#7a8290] pointer-events-none">{axis}</span>
            <input
              type="number"
              step={step}
              value={Number(value[idx].toFixed(2))}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isNaN(n)) return;
                const copy: [number, number, number] = [...value];
                copy[idx] = n;
                onChange(copy);
              }}
              className="studio-input w-full pl-3.5 pr-1 py-0.5 text-[11px] font-mono tabular-nums"
            />
          </label>
        ))}
      </div>
    </Row>
  );

  const FilterHeader = (
    <div className="px-2 py-1.5 border-b border-[#2c2f36] bg-[#1a1b1f] shrink-0">
      <div className="relative">
        <Search className="w-3 h-3 text-[#7a808d] absolute left-2 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder="Filtrar Propriedades (Ctrl+Shift+P)"
          className="studio-input w-full pl-6 pr-2 py-1 text-[11px] bg-[#141518] border-[#2e3139]"
        />
      </div>
    </div>
  );

  if (!selectedNode) {
    return (
      <div className="flex flex-col h-full bg-[#1a1b1f]">
        {FilterHeader}
        <div className="p-3 text-[11px] text-[#7a808d]">
          Selecione um objeto no Explorer ou no mapa 3D.
        </div>
      </div>
    );
  }

  if (selectedNode.className === 'Lighting') {
    return (
      <div className="flex flex-col h-full overflow-y-auto bg-[#1a1b1f]">
        {FilterHeader}
        <div className="px-2.5 py-1 text-[11px] font-medium text-[#cfd3db] border-b border-[#2c2f36] bg-[#16171a]">
          Lighting &quot;Lighting&quot;
        </div>
        <Section id="lighting" title="Aparência e Atmosfera">
          <Row label="Céu (Preset)">
            <select
              value={lighting.skyPreset}
              onChange={(e) => onUpdateLighting({ skyPreset: e.target.value as LightingSettings['skyPreset'] })}
              className="studio-input w-full px-1.5 py-0.5 text-[11px]"
            >
              <option value="day">Dia Clássico</option>
              <option value="sunset">Pôr do Sol</option>
              <option value="night">Noite Estrelada</option>
              <option value="cloudy">Nublado</option>
              <option value="cyber">Cyber / Neon</option>
            </select>
          </Row>
          <Row label="ClockTime">
            <input
              type="range"
              min={0}
              max={24}
              step={0.25}
              value={lighting.clockTime}
              onChange={(e) => onUpdateLighting({ clockTime: Number(e.target.value) })}
              className="flex-1 accent-[#00a2ff]"
            />
            <span className="w-9 text-right font-mono tabular-nums text-[10px]">{lighting.clockTime.toFixed(1)}h</span>
          </Row>
          <Row label="Brightness">
            <input
              type="range"
              min={0.2}
              max={4}
              step={0.1}
              value={lighting.brightness}
              onChange={(e) => onUpdateLighting({ brightness: Number(e.target.value) })}
              className="flex-1 accent-[#00a2ff]"
            />
            <span className="w-8 text-right font-mono tabular-nums text-[10px]">{lighting.brightness.toFixed(1)}</span>
          </Row>
          <Row label="Exposure">
            <input
              type="range"
              min={0.4}
              max={2}
              step={0.05}
              value={lighting.exposure}
              onChange={(e) => onUpdateLighting({ exposure: Number(e.target.value) })}
              className="flex-1 accent-[#00a2ff]"
            />
            <span className="w-8 text-right font-mono tabular-nums text-[10px]">{lighting.exposure.toFixed(2)}</span>
          </Row>
          <Row label="Ambient">
            <input
              type="color"
              value={lighting.ambientColor}
              onChange={(e) => onUpdateLighting({ ambientColor: e.target.value })}
              className="w-6 h-5 rounded border border-[#424650] bg-transparent cursor-pointer"
            />
            <span className="font-mono text-[10px] text-[#cbd5e1]">{lighting.ambientColor}</span>
          </Row>
          <Row label="GlobalShadows">
            <input
              type="checkbox"
              checked={lighting.globalShadows}
              onChange={(e) => onUpdateLighting({ globalShadows: e.target.checked })}
              className="accent-[#00a2ff]"
            />
          </Row>
          <Row label="Fog Enabled">
            <input
              type="checkbox"
              checked={lighting.fogEnabled}
              onChange={(e) => onUpdateLighting({ fogEnabled: e.target.checked })}
              className="accent-[#00a2ff]"
            />
          </Row>
          <Row label="FogColor">
            <input
              type="color"
              value={lighting.fogColor}
              onChange={(e) => onUpdateLighting({ fogColor: e.target.value })}
              className="w-6 h-5 rounded border border-[#424650] bg-transparent cursor-pointer"
            />
            <span className="font-mono text-[10px] text-[#cbd5e1]">{lighting.fogColor}</span>
          </Row>
          <Row label="FogEnd">
            <input
              type="range"
              min={60}
              max={500}
              step={10}
              value={lighting.fogEnd}
              onChange={(e) => onUpdateLighting({ fogEnd: Number(e.target.value) })}
              className="flex-1 accent-[#00a2ff]"
            />
            <span className="w-9 text-right font-mono tabular-nums text-[10px]">{lighting.fogEnd}</span>
          </Row>
          <Row label="Technology">
            <select
              value={lighting.technology}
              onChange={(e) => onUpdateLighting({ technology: e.target.value as LightingSettings['technology'] })}
              className="studio-input w-full px-1.5 py-0.5 text-[11px]"
            >
              <option value="Future">Future</option>
              <option value="ShadowMap">ShadowMap</option>
              <option value="Voxel">Voxel</option>
              <option value="Compatibility">Compatibility</option>
            </select>
          </Row>
        </Section>
      </div>
    );
  }

  const isSpatial =
    selectedNode.className === 'Part' ||
    selectedNode.className === 'WedgePart' ||
    selectedNode.className === 'CornerWedgePart' ||
    selectedNode.className === 'SpawnLocation' ||
    selectedNode.className === 'Model' ||
    selectedNode.className === 'Tool' ||
    selectedNode.className === 'PointLight' ||
    selectedNode.className === 'SpotLight';

  const isGui =
    selectedNode.className === 'TextLabel' ||
    selectedNode.className === 'TextButton' ||
    selectedNode.className === 'Frame';

  const isScript = selectedNode.className === 'Script' || selectedNode.className === 'LocalScript';

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-[#1a1b1f]">
      {FilterHeader}
      <div className="px-2.5 py-1 flex items-center justify-between text-[11px] font-medium text-[#cfd3db] border-b border-[#2c2f36] bg-[#16171a]">
        <span className="truncate">
          {selectedNode.className} &quot;{selectedNode.name}&quot;
        </span>
        {!selectedNode.isService && (
          <button
            type="button"
            onClick={() => onDeleteNode(selectedNode.id)}
            title="Excluir objeto"
            className="text-[#fca5a5] hover:text-red-400 p-0.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {isScript && (
        <div className="p-2.5 border-b border-[#323640] bg-[#1e2024]">
          <button
            type="button"
            onClick={() => onOpenScript(selectedNode.id)}
            className="studio-btn w-full py-1.5 text-xs bg-[#00a2ff] hover:bg-[#008ce0] text-white font-semibold"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            Abrir no Editor de Script
          </button>
        </div>
      )}

      {selectedNode.robloxAssetId && (
        <div className="p-2.5 border-b border-[#323640] bg-[#182230] space-y-2">
          <div className="flex items-center gap-2.5">
            <img
              src={`/api/roblox/store/thumb/${selectedNode.robloxAssetId}`}
              alt={selectedNode.name}
              className="w-11 h-11 rounded border border-[#2f455c] object-cover bg-[#12161d] shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-semibold text-[#7ccbff] uppercase tracking-wide">
                Loja do Criador (Roblox)
              </div>
              <div className="text-[11px] text-white font-mono truncate">
                ID {selectedNode.robloxAssetId}
              </div>
              {selectedNode.robloxCreator && (
                <div className="text-[10px] text-[#9ca3af] truncate">
                  por @{selectedNode.robloxCreator}
                  {selectedNode.robloxHasScripts
                    ? ` · ${selectedNode.robloxScriptCount || 1} script(s)`
                    : ''}
                </div>
              )}
            </div>
          </div>
          {selectedNode.robloxStoreCategory !== 'Decal' &&
            selectedNode.robloxStoreCategory !== 'Audio' && (
              <div className="space-y-1">
                <div className="text-[10px] text-[#9ca3af] font-medium">Exibição no Mapa</div>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateNode(selectedNode.id, {
                        robloxRenderMode: '3d_model',
                        presetId: selectedNode.presetId || 'obby_platform',
                      })
                    }
                    className={`py-1 rounded text-[10px] font-semibold border transition-colors ${
                      selectedNode.robloxRenderMode === '3d_model' && selectedNode.presetId
                        ? 'bg-[#389bff] border-[#389bff] text-white'
                        : 'bg-[#1f2126] border-[#353841] text-[#c7cdd8] hover:text-white'
                    }`}
                  >
                    Modelo 3D
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateNode(selectedNode.id, {
                        robloxRenderMode: 'real_preview',
                      })
                    }
                    className={`py-1 rounded text-[10px] font-semibold border transition-colors ${
                      selectedNode.robloxRenderMode !== '3d_model' || !selectedNode.presetId
                        ? 'bg-[#389bff] border-[#389bff] text-white'
                        : 'bg-[#1f2126] border-[#353841] text-[#c7cdd8] hover:text-white'
                    }`}
                  >
                    Render Roblox
                  </button>
                </div>
                <p className="text-[9px] text-[#8e939e] leading-snug">
                  Ao exportar <b>.rbxlx</b>, o modelo oficial completo é carregado no Roblox Studio via InsertService.
                </p>
              </div>
            )}
          <a
            href={`https://create.roblox.com/store/asset/${selectedNode.robloxAssetId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="studio-btn w-full py-1 text-[11px] bg-[#00a2ff] hover:bg-[#008ce0] text-white font-medium justify-center"
          >
            <ExternalLink className="w-3 h-3" />
            Abrir no Roblox Creator Store
          </a>
        </div>
      )}

      {isSpatial && (
        <>
          <Section id="appearance" title="Aparência">
            <Row label="BrickColor">
              <input
                type="color"
                value={selectedNode.color}
                onChange={(e) => onUpdateNode(selectedNode.id, { color: e.target.value })}
                className="w-6 h-5 rounded border border-[#424650] bg-transparent cursor-pointer shrink-0"
              />
              <span className="font-mono text-[10px] text-[#cbd5e1] truncate">{selectedNode.color}</span>
            </Row>
            <div className="px-2 py-1.5 grid grid-cols-8 gap-1">
              {BRICK_COLOR_PALETTE.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.name}
                  onClick={() => onUpdateNode(selectedNode.id, { color: c.hex })}
                  className={`h-4 rounded-[2px] border ${
                    selectedNode.color.toLowerCase() === c.hex.toLowerCase()
                      ? 'border-white scale-110'
                      : 'border-black/40 hover:border-white/70'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
            <Row label="Material">
              <select
                value={selectedNode.material}
                onChange={(e) => onUpdateNode(selectedNode.id, { material: e.target.value as MaterialName })}
                className="studio-input w-full px-1.5 py-0.5 text-[11px]"
              >
                {ROBLOX_MATERIALS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label} ({m.id})
                  </option>
                ))}
              </select>
            </Row>
            {selectedNode.className === 'Part' && (
              <Row label="Shape">
                <select
                  value={selectedNode.shape || 'Block'}
                  onChange={(e) => onUpdateNode(selectedNode.id, { shape: e.target.value as PartShape })}
                  className="studio-input w-full px-1.5 py-0.5 text-[11px]"
                >
                  <option value="Block">Block</option>
                  <option value="Ball">Ball (Esfera)</option>
                  <option value="Cylinder">Cylinder</option>
                  <option value="Wedge">Wedge (Cunha)</option>
                </select>
              </Row>
            )}
            <Row label="Transparency">
              <input
                type="range"
                min={0}
                max={0.95}
                step={0.05}
                value={selectedNode.transparency}
                onChange={(e) => onUpdateNode(selectedNode.id, { transparency: Number(e.target.value) })}
                className="flex-1 accent-[#00a2ff]"
              />
              <span className="w-8 text-right font-mono tabular-nums text-[10px]">
                {selectedNode.transparency.toFixed(2)}
              </span>
            </Row>
            <Row label="Reflectance">
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={selectedNode.reflectance}
                onChange={(e) => onUpdateNode(selectedNode.id, { reflectance: Number(e.target.value) })}
                className="flex-1 accent-[#00a2ff]"
              />
              <span className="w-8 text-right font-mono tabular-nums text-[10px]">
                {selectedNode.reflectance.toFixed(2)}
              </span>
            </Row>
            <Row label="CastShadow">
              <input
                type="checkbox"
                checked={selectedNode.castShadow}
                onChange={(e) => onUpdateNode(selectedNode.id, { castShadow: e.target.checked })}
                className="accent-[#00a2ff]"
              />
            </Row>
          </Section>

          <Section id="transform" title="Transformação">
            <Vec3Row
              label="Position"
              value={selectedNode.position}
              step={0.5}
              onChange={(position) => onUpdateNode(selectedNode.id, { position })}
            />
            <Vec3Row
              label="Size"
              value={selectedNode.size}
              step={0.5}
              onChange={(size) =>
                onUpdateNode(selectedNode.id, {
                  size: [Math.max(0.2, size[0]), Math.max(0.2, size[1]), Math.max(0.2, size[2])],
                })
              }
            />
            <Vec3Row
              label="Orientation"
              value={selectedNode.rotation}
              step={15}
              onChange={(rotation) => onUpdateNode(selectedNode.id, { rotation })}
            />
          </Section>

          <Section id="behavior" title="Física & Comportamento">
            <Row label="Anchored">
              <input
                type="checkbox"
                checked={selectedNode.anchored}
                onChange={(e) => onUpdateNode(selectedNode.id, { anchored: e.target.checked })}
                className="accent-[#00a2ff]"
              />
            </Row>
            <Row label="CanCollide">
              <input
                type="checkbox"
                checked={selectedNode.canCollide}
                onChange={(e) => onUpdateNode(selectedNode.id, { canCollide: e.target.checked })}
                className="accent-[#00a2ff]"
              />
            </Row>
            <Row label="Locked">
              <input
                type="checkbox"
                checked={selectedNode.locked}
                onChange={(e) => onUpdateNode(selectedNode.id, { locked: e.target.checked })}
                className="accent-[#00a2ff]"
              />
            </Row>
            <Row label="Ação (Play)">
              <select
                value={selectedNode.behavior || 'None'}
                onChange={(e) => onUpdateNode(selectedNode.id, { behavior: e.target.value as BehaviorTag })}
                className="studio-input w-full px-1.5 py-0.5 text-[11px]"
              >
                {BEHAVIOR_OPTIONS.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </Row>
          </Section>
        </>
      )}

      {(selectedNode.className === 'PointLight' || selectedNode.className === 'SpotLight') && (
        <Section id="light" title="Luz">
          <Row label="Color">
            <input
              type="color"
              value={selectedNode.lightColor || '#ffe8a8'}
              onChange={(e) => onUpdateNode(selectedNode.id, { lightColor: e.target.value })}
              className="w-6 h-5 rounded border border-[#424650] bg-transparent cursor-pointer"
            />
          </Row>
          <Row label="Brightness">
            <input
              type="range"
              min={0}
              max={10}
              step={0.5}
              value={selectedNode.lightBrightness ?? 2}
              onChange={(e) => onUpdateNode(selectedNode.id, { lightBrightness: Number(e.target.value) })}
              className="flex-1 accent-[#00a2ff]"
            />
            <span className="w-7 text-right font-mono tabular-nums text-[10px]">
              {(selectedNode.lightBrightness ?? 2).toFixed(1)}
            </span>
          </Row>
          <Row label="Range">
            <input
              type="range"
              min={4}
              max={80}
              step={2}
              value={selectedNode.lightRange ?? 28}
              onChange={(e) => onUpdateNode(selectedNode.id, { lightRange: Number(e.target.value) })}
              className="flex-1 accent-[#00a2ff]"
            />
            <span className="w-7 text-right font-mono tabular-nums text-[10px]">
              {selectedNode.lightRange ?? 28}
            </span>
          </Row>
        </Section>
      )}

      {isGui && (
        <Section id="gui" title="Interface (StarterGui)">
          <Row label="Text">
            <input
              type="text"
              value={selectedNode.guiText || ''}
              onChange={(e) => onUpdateNode(selectedNode.id, { guiText: e.target.value })}
              className="studio-input w-full px-1.5 py-0.5 text-[11px]"
            />
          </Row>
          <Row label="Bg Color">
            <input
              type="color"
              value={selectedNode.guiBgColor || '#1b1d21'}
              onChange={(e) => onUpdateNode(selectedNode.id, { guiBgColor: e.target.value })}
              className="w-6 h-5 rounded border border-[#424650] bg-transparent cursor-pointer"
            />
          </Row>
          <Row label="Text Color">
            <input
              type="color"
              value={selectedNode.guiTextColor || '#ffffff'}
              onChange={(e) => onUpdateNode(selectedNode.id, { guiTextColor: e.target.value })}
              className="w-6 h-5 rounded border border-[#424650] bg-transparent cursor-pointer"
            />
          </Row>
          <Row label="Pos X / Y (%)">
            <input
              type="number"
              min={0}
              max={100}
              value={selectedNode.guiPos?.[0] ?? 50}
              onChange={(e) =>
                onUpdateNode(selectedNode.id, { guiPos: [Number(e.target.value), selectedNode.guiPos?.[1] ?? 10] })
              }
              className="studio-input w-14 px-1 py-0.5 text-[11px] font-mono tabular-nums"
            />
            <input
              type="number"
              min={0}
              max={100}
              value={selectedNode.guiPos?.[1] ?? 10}
              onChange={(e) =>
                onUpdateNode(selectedNode.id, { guiPos: [selectedNode.guiPos?.[0] ?? 50, Number(e.target.value)] })
              }
              className="studio-input w-14 px-1 py-0.5 text-[11px] font-mono tabular-nums"
            />
          </Row>
          <Row label="Width / Height">
            <input
              type="number"
              min={40}
              max={600}
              value={selectedNode.guiSize?.[0] ?? 220}
              onChange={(e) =>
                onUpdateNode(selectedNode.id, { guiSize: [Number(e.target.value), selectedNode.guiSize?.[1] ?? 40] })
              }
              className="studio-input w-14 px-1 py-0.5 text-[11px] font-mono tabular-nums"
            />
            <input
              type="number"
              min={20}
              max={300}
              value={selectedNode.guiSize?.[1] ?? 40}
              onChange={(e) =>
                onUpdateNode(selectedNode.id, { guiSize: [selectedNode.guiSize?.[0] ?? 220, Number(e.target.value)] })
              }
              className="studio-input w-14 px-1 py-0.5 text-[11px] font-mono tabular-nums"
            />
          </Row>
        </Section>
      )}

      <Section id="data" title="Dados">
        <Row label="Name">
          <input
            type="text"
            disabled={selectedNode.isService}
            value={selectedNode.name}
            onChange={(e) => onUpdateNode(selectedNode.id, { name: e.target.value })}
            className="studio-input w-full px-1.5 py-0.5 text-[11px] disabled:opacity-55"
          />
        </Row>
        <Row label="ClassName">
          <span className="font-mono text-[11px] text-[#93c5fd]">{selectedNode.className}</span>
        </Row>
        <Row label="Visible">
          <input
            type="checkbox"
            checked={selectedNode.visible}
            onChange={(e) => onUpdateNode(selectedNode.id, { visible: e.target.checked })}
            className="accent-[#00a2ff]"
          />
        </Row>
      </Section>
    </div>
  );
};
