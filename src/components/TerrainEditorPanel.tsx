import {
  Droplets,
  Eraser,
  Maximize2,
  Mountain,
  MountainSnow,
  Paintbrush,
  Square,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { TERRAIN_MATERIALS } from '../data/materials';
import { TerrainMaterial, TerrainTool } from '../types/studio';

interface TerrainEditorPanelProps {
  terrainEnabled: boolean;
  terrainTool: TerrainTool;
  terrainMaterial: TerrainMaterial;
  terrainBrushSize: number;
  terrainStrength: number;
  showWater: boolean;
  waterLevel: number;
  onTerrainToolChange: (tool: TerrainTool) => void;
  onTerrainMaterialChange: (mat: TerrainMaterial) => void;
  onTerrainBrushSizeChange: (size: number) => void;
  onTerrainStrengthChange: (strength: number) => void;
  onGenerateTerrain: (island: boolean) => void;
  onClearTerrain: () => void;
  onToggleWater: () => void;
  onWaterLevelChange: (level: number) => void;
  onImportTerrain: () => void;
  onClose?: () => void;
}

export const TerrainEditorPanel: React.FC<TerrainEditorPanelProps> = ({
  terrainEnabled,
  terrainTool,
  terrainMaterial,
  terrainBrushSize,
  terrainStrength,
  showWater,
  waterLevel,
  onTerrainToolChange,
  onTerrainMaterialChange,
  onTerrainBrushSizeChange,
  onTerrainStrengthChange,
  onGenerateTerrain,
  onClearTerrain,
  onToggleWater,
  onWaterLevelChange,
  onImportTerrain,
  onClose,
}) => {
  const [subTab, setSubTab] = useState<'create' | 'edit'>('create');

  return (
    <section className="flex flex-col h-full min-h-0 bg-[#1a1b1f] border-b border-[#2c2f36] select-none">
      {/* Header do painel */}
      <div className="h-7 px-2.5 flex items-center justify-between bg-[#1f2126] border-b border-[#2c2f36] shrink-0">
        <span className="text-[11px] font-semibold text-[#e6e8ec] mx-auto pl-4">
          Editor de Terreno
        </span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-[#8e939e] hover:text-white p-0.5 rounded"
            title="Fechar Editor de Terreno"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Abas Criar / Editar (igual ao print Create / Edit) */}
      <div className="flex items-center px-2 border-b border-[#2c2f36] bg-[#1a1b1f] shrink-0 gap-1">
        {[
          { id: 'create' as const, label: 'Criar' },
          { id: 'edit' as const, label: 'Editar' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-3 py-1.5 text-[11px] font-medium border-b-2 transition-colors ${
              subTab === t.id
                ? 'border-[#e6e8ec] text-white'
                : 'border-transparent text-[#8e939e] hover:text-[#d6d9e0]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Conteúdo */}
      <div className="flex-1 overflow-y-auto p-3 min-h-0">
        {subTab === 'create' ? (
          <div className="space-y-4">
            {/* Linha principal fiel ao print: Import / Generate / Clear */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onImportTerrain}
                className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-md hover:bg-[#272930] transition-colors text-[#e6e8ec]"
                title="Importar mapa .json"
              >
                <div className="w-9 h-9 rounded-md flex items-center justify-center">
                  <UploadCloud className="w-6 h-6 text-[#e6e8ec]" strokeWidth={1.6} />
                </div>
                <span className="text-[11px] font-medium">Importar</span>
              </button>

              <button
                type="button"
                onClick={() => onGenerateTerrain(false)}
                className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-md hover:bg-[#272930] transition-colors text-[#e6e8ec]"
                title="Gerar terreno com colinas"
              >
                <div className="w-9 h-9 rounded-md flex items-center justify-center">
                  <MountainSnow className="w-6 h-6 text-[#34d399]" strokeWidth={1.6} />
                </div>
                <span className="text-[11px] font-medium">Gerar</span>
              </button>

              <button
                type="button"
                onClick={onClearTerrain}
                className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1 rounded-md hover:bg-[#272930] transition-colors text-[#e6e8ec]"
                title="Limpar terreno atual"
              >
                <div className="w-9 h-9 rounded-md flex items-center justify-center">
                  <Eraser className="w-6 h-6 text-[#f87171]" strokeWidth={1.6} />
                </div>
                <span className="text-[11px] font-medium">Limpar</span>
              </button>
            </div>

            {terrainEnabled && (
              <div className="pt-2 border-t border-[#2c2f36] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onGenerateTerrain(true)}
                    className="studio-btn flex-1 py-1.5 text-[11px] bg-[#272930] hover:bg-[#31343d] border border-[#353841] text-[#e6e8ec]"
                  >
                    <Mountain className="w-3.5 h-3.5 text-[#38bdf8]" />
                    Gerar Ilha
                  </button>
                  <button
                    type="button"
                    onClick={onToggleWater}
                    className={`studio-btn flex-1 py-1.5 text-[11px] border ${
                      showWater
                        ? 'bg-[#1a3450] border-[#389bff] text-[#7ccbff]'
                        : 'bg-[#272930] hover:bg-[#31343d] border-[#353841] text-[#cfd3db]'
                    }`}
                  >
                    <Droplets className="w-3.5 h-3.5" />
                    Água
                  </button>
                </div>

                {showWater && (
                  <label className="block space-y-1 text-[10px] text-[#9ca3af]">
                    <div className="flex justify-between">
                      <span>Nível da Água</span>
                      <span className="font-mono text-[#e6e8ec] tabular-nums">
                        {waterLevel.toFixed(1)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-8}
                      max={8}
                      step={0.2}
                      value={waterLevel}
                      onChange={(e) => onWaterLevelChange(Number(e.target.value))}
                      className="w-full accent-[#389bff]"
                    />
                  </label>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {/* Ferramentas de escultura */}
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'sculpt_up' as const, label: 'Elevar', icon: Mountain },
                { id: 'sculpt_down' as const, label: 'Rebaixar', icon: Mountain },
                { id: 'smooth' as const, label: 'Suavizar', icon: Maximize2 },
                { id: 'flatten' as const, label: 'Achatar', icon: Square },
                { id: 'paint' as const, label: 'Pintar', icon: Paintbrush },
                { id: 'none' as const, label: 'Cursor', icon: Trash2 },
              ].map((tool) => {
                const Icon = tool.icon;
                const active = terrainTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => onTerrainToolChange(tool.id)}
                    className={`flex flex-col items-center justify-center gap-1 py-2 rounded-md border text-[10px] font-medium transition-colors ${
                      active
                        ? 'bg-[#1a3450] border-[#389bff] text-white'
                        : 'bg-[#22242a] border-[#2e3139] text-[#aeb3be] hover:bg-[#2a2d35] hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 ${
                        tool.id === 'sculpt_down' ? 'rotate-180 text-[#f87171]' : ''
                      }`}
                    />
                    <span>{tool.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Sliders de pincel */}
            <div className="space-y-2 pt-1">
              <label className="block space-y-1 text-[10px] text-[#9ca3af]">
                <div className="flex justify-between">
                  <span>Tamanho do Pincel</span>
                  <span className="font-mono text-[#e6e8ec] tabular-nums">{terrainBrushSize}</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={30}
                  value={terrainBrushSize}
                  onChange={(e) => onTerrainBrushSizeChange(Number(e.target.value))}
                  className="w-full accent-[#389bff]"
                />
              </label>

              <label className="block space-y-1 text-[10px] text-[#9ca3af]">
                <div className="flex justify-between">
                  <span>Força</span>
                  <span className="font-mono text-[#e6e8ec] tabular-nums">
                    {terrainStrength.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={2}
                  step={0.1}
                  value={terrainStrength}
                  onChange={(e) => onTerrainStrengthChange(Number(e.target.value))}
                  className="w-full accent-[#389bff]"
                />
              </label>
            </div>

            {/* Materiais */}
            <div className="space-y-1.5 pt-1">
              <div className="text-[10px] font-semibold text-[#9ca3af]">Material</div>
              <div className="grid grid-cols-3 gap-1.5">
                {TERRAIN_MATERIALS.map((tm) => (
                  <button
                    key={tm.id}
                    type="button"
                    onClick={() => {
                      onTerrainMaterialChange(tm.id);
                      onTerrainToolChange('paint');
                    }}
                    className={`flex items-center gap-1.5 px-1.5 py-1 rounded border text-[10px] transition-colors ${
                      terrainMaterial === tm.id
                        ? 'bg-[#1a3450] border-[#389bff] text-white'
                        : 'bg-[#22242a] border-[#2e3139] text-[#c4c9d4] hover:bg-[#2a2d35]'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-sm border border-white/20 shrink-0"
                      style={{ backgroundColor: tm.hex }}
                    />
                    <span className="truncate">{tm.label.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
