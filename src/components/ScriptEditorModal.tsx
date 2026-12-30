import { Download, FileCode2, Play, Plus, X } from 'lucide-react';
import React, { useState } from 'react';
import { SCRIPT_TEMPLATES } from '../data/catalog';
import { downloadTextFile } from '../engine/exporters';
import { SceneNode } from '../types/studio';

interface ScriptEditorModalProps {
  scripts: SceneNode[];
  activeScriptId: string | null;
  onSelectScript: (id: string) => void;
  onUpdateSource: (id: string, source: string) => void;
  onCreateScriptFromTemplate: (name: string, type: 'Script' | 'LocalScript', source: string) => void;
  onRunScriptTest: (script: SceneNode) => void;
  onClose: () => void;
}

export const ScriptEditorModal: React.FC<ScriptEditorModalProps> = ({
  scripts,
  activeScriptId,
  onSelectScript,
  onUpdateSource,
  onCreateScriptFromTemplate,
  onRunScriptTest,
  onClose,
}) => {
  const [showSnippets, setShowSnippets] = useState(false);
  const current = scripts.find((s) => s.id === activeScriptId) ?? scripts[0] ?? null;
  const lines = (current?.source || '').split('\n');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-5xl h-[82vh] flex flex-col rounded-lg border border-[#3d424d] bg-[#1e2024] shadow-2xl overflow-hidden">
        {/* Topo */}
        <div className="h-10 px-3 flex items-center justify-between bg-[#252830] border-b border-[#343840]">
          <div className="flex items-center gap-2">
            <FileCode2 className="w-4 h-4 text-[#38bdf8]" />
            <span className="text-xs font-semibold text-white">Editor de Scripts Luau</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSnippets((v) => !v)}
              className="studio-btn px-2.5 py-1 text-xs bg-[#2f333c] hover:bg-[#3e434e] text-[#e6e8ec]"
            >
              <Plus className="w-3.5 h-3.5" />
              Templates Luau
            </button>
            {current && (
              <>
                <button
                  type="button"
                  onClick={() => onRunScriptTest(current)}
                  className="studio-btn px-2.5 py-1 text-xs bg-[#2ea043] hover:bg-[#268a38] text-white font-semibold"
                >
                  <Play className="w-3.5 h-3.5" />
                  Testar Script
                </button>
                <button
                  type="button"
                  onClick={() => downloadTextFile(current.source || '', `${current.name}.lua`)}
                  className="studio-btn px-2.5 py-1 text-xs bg-[#00a2ff] hover:bg-[#008ce0] text-white"
                >
                  <Download className="w-3.5 h-3.5" />
                  .lua
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-[#9ca3af] hover:text-white rounded"
              title="Fechar editor"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Abas de scripts */}
        <div className="h-8 flex items-center gap-0.5 px-2 bg-[#1a1c21] border-b border-[#343840] overflow-x-auto">
          {scripts.map((scr) => (
            <button
              key={scr.id}
              type="button"
              onClick={() => onSelectScript(scr.id)}
              className={`px-3 h-8 text-[11px] flex items-center gap-1.5 border-t-2 whitespace-nowrap ${
                current?.id === scr.id
                  ? 'border-[#00a2ff] bg-[#1e2024] text-white'
                  : 'border-transparent text-[#9ca3af] hover:text-white'
              }`}
            >
              <FileCode2 className="w-3 h-3 text-[#60a5fa]" />
              <span>{scr.name}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 flex min-h-0">
          {/* Código */}
          {current ? (
            <div className="flex-1 flex min-w-0 font-mono text-[13px] leading-6 bg-[#16181d]">
              <div className="w-12 py-3 pr-2 text-right select-none text-[#5d6473] bg-[#1b1d23] border-r border-[#2b2f38] overflow-hidden">
                {lines.map((_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>
              <textarea
                value={current.source || ''}
                onChange={(e) => onUpdateSource(current.id, e.target.value)}
                spellCheck={false}
                className="flex-1 p-3 bg-transparent text-[#d4e0f0] outline-none resize-none leading-6 font-mono text-[13px]"
              />
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-sm text-[#9ca3af] gap-3">
              <p>Nenhum script neste projeto ainda.</p>
              <button
                type="button"
                onClick={() => setShowSnippets(true)}
                className="studio-btn px-4 py-2 text-xs bg-[#00a2ff] text-white font-semibold"
              >
                Criar de um Template
              </button>
            </div>
          )}

          {/* Barra lateral de Templates */}
          {showSnippets && (
            <aside className="w-64 shrink-0 border-l border-[#343840] bg-[#22252b] overflow-y-auto p-3 space-y-2">
              <div className="text-xs font-semibold text-white mb-1">Scripts Prontos</div>
              {SCRIPT_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    onCreateScriptFromTemplate(tpl.name.replace('.lua', ''), tpl.type, tpl.source);
                    setShowSnippets(false);
                  }}
                  className="w-full text-left p-2.5 rounded border border-[#343840] bg-[#2a2d35] hover:border-[#00a2ff] transition-colors"
                >
                  <div className="text-xs font-semibold text-[#7ccbff]">{tpl.name}</div>
                  <div className="text-[10px] text-[#9ca3af] mt-0.5">{tpl.type} · {tpl.description}</div>
                </button>
              ))}
            </aside>
          )}
        </div>
      </div>
    </div>
  );
};
