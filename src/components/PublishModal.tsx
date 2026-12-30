import { Box, CheckCircle2, Download, FileCode2, FileJson, Globe, X } from 'lucide-react';
import React, { useState } from 'react';
import { playSynthSound } from '../engine/audioSynth';
import {
  downloadTextFile,
  exportNodesToObj,
  exportProjectToRbxlx,
  exportScriptsToLua,
  serializeProject,
} from '../engine/exporters';
import { StudioProject } from '../types/studio';

interface PublishModalProps {
  project: StudioProject;
  onUpdateProjectMeta: (name: string, description: string) => void;
  onClose: () => void;
  onLog: (level: 'info' | 'success', msg: string) => void;
}

export const PublishModal: React.FC<PublishModalProps> = ({
  project,
  onUpdateProjectMeta,
  onClose,
  onLog,
}) => {
  const [name, setName] = useState(project.name);
  const [desc, setDesc] = useState(project.description);
  const [exportedLabel, setExportedLabel] = useState<string | null>(null);

  const safeFile = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'meu_jogo_roblox';

  const saveMeta = () => onUpdateProjectMeta(name.trim() || project.name, desc.trim());

  const handleRbxlx = () => {
    saveMeta();
    const xml = exportProjectToRbxlx(name.trim() || project.name, project.nodes, project.lighting);
    downloadTextFile(xml, `${safeFile}.rbxlx`, 'application/xml;charset=utf-8');
    playSynthSound('publish', 0.25);
    setExportedLabel(`Arquivo "${safeFile}.rbxlx" baixado! Abra no Roblox Studio oficial via Arquivo > Abrir do Arquivo.`);
    onLog('success', `Place exportado como ${safeFile}.rbxlx (compatível com Roblox Studio).`);
  };

  const handleObj = () => {
    saveMeta();
    const obj = exportNodesToObj(project.nodes);
    downloadTextFile(obj, `${safeFile}.obj`, 'text/plain;charset=utf-8');
    playSynthSound('click', 0.2);
    setExportedLabel(`Modelo 3D "${safeFile}.obj" exportado com sucesso!`);
    onLog('success', `Malha 3D exportada como ${safeFile}.obj.`);
  };

  const handleLua = () => {
    const lua = exportScriptsToLua(project.nodes);
    downloadTextFile(lua, `${safeFile}_scripts.lua`, 'text/plain;charset=utf-8');
    playSynthSound('click', 0.2);
    setExportedLabel(`Scripts exportados em "${safeFile}_scripts.lua"!`);
    onLog('success', `Scripts exportados em ${safeFile}_scripts.lua.`);
  };

  const handleJson = () => {
    saveMeta();
    const json = serializeProject({ ...project, name: name.trim() || project.name, description: desc.trim() });
    downloadTextFile(json, `${safeFile}.json`, 'application/json;charset=utf-8');
    playSynthSound('click', 0.2);
    setExportedLabel(`Backup completo salvo em "${safeFile}.json"!`);
    onLog('success', `Backup do projeto salvo como ${safeFile}.json.`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-xl rounded-lg border border-[#3d424d] bg-[#22242a] shadow-2xl overflow-hidden">
        <div className="h-11 px-4 flex items-center justify-between bg-[#1c1e22] border-b border-[#343840]">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#00a2ff]" />
            <h2 className="text-sm font-semibold text-white">Exportar e Publicar no Roblox</h2>
          </div>
          <button type="button" onClick={onClose} className="text-[#9ca3af] hover:text-white p-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-3">
            <label className="block">
              <span className="block text-xs font-medium text-[#cfd3db] mb-1">Nome da Experiência</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="studio-input w-full px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-[#cfd3db] mb-1">Descrição</span>
              <textarea
                rows={2}
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                className="studio-input w-full px-3 py-2 text-xs resize-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleRbxlx}
              className="flex items-start gap-3 p-3 rounded-md border border-[#00a2ff]/60 bg-[#0d6ec4]/20 hover:bg-[#0d6ec4]/35 text-left transition-colors"
            >
              <Download className="w-5 h-5 text-[#4db8ff] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-white">Place Roblox (.rbxlx)</div>
                <div className="text-[11px] text-[#a5c5e0] mt-0.5">
                  Abre direto no Roblox Studio oficial com todas as peças, luzes e scripts.
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={handleObj}
              className="flex items-start gap-3 p-3 rounded-md border border-[#3a3e46] bg-[#2a2d35] hover:border-[#00a2ff] text-left transition-colors"
            >
              <Box className="w-5 h-5 text-[#fbbf24] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-white">Modelo 3D (.obj)</div>
                <div className="text-[11px] text-[#9ca3af] mt-0.5">
                  Importe no Roblox Studio (Importar 3D) ou no Blender.
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={handleLua}
              className="flex items-start gap-3 p-3 rounded-md border border-[#3a3e46] bg-[#2a2d35] hover:border-[#00a2ff] text-left transition-colors"
            >
              <FileCode2 className="w-5 h-5 text-[#34d399] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-white">Scripts Luau (.lua)</div>
                <div className="text-[11px] text-[#9ca3af] mt-0.5">
                  Pacote com todos os scripts do projeto.
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={handleJson}
              className="flex items-start gap-3 p-3 rounded-md border border-[#3a3e46] bg-[#2a2d35] hover:border-[#00a2ff] text-left transition-colors"
            >
              <FileJson className="w-5 h-5 text-[#c084fc] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-white">Backup Completo (.json)</div>
                <div className="text-[11px] text-[#9ca3af] mt-0.5">
                  Inclui terreno esculpido, UI e configurações.
                </div>
              </div>
            </button>
          </div>

          <div className="rounded-md bg-[#191b20] border border-[#323640] p-3 text-[11px] text-[#b4bac6] leading-relaxed">
            <strong className="text-white block mb-1">Como publicar no seu perfil oficial do Roblox:</strong>
            1. Clique em <strong>Place Roblox (.rbxlx)</strong> acima.<br />
            2. Abra o <strong>Roblox Studio oficial</strong> e vá em <em>Arquivo → Abrir do Arquivo</em>.<br />
            3. Pressione <strong>Alt+P</strong> (<em>Publicar no Roblox</em>) conectado à sua conta oficial.
          </div>

          {exportedLabel && (
            <div className="flex items-center gap-2 rounded-md bg-[#163322] border border-[#2ea043]/60 px-3 py-2 text-xs text-[#9ce3a9]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{exportedLabel}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
