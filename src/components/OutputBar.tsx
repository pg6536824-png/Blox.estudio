import {
  Bookmark,
  GripVertical,
  History,
  Play,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { OutputEntry } from '../types/studio';

interface OutputBarProps {
  logs: OutputEntry[];
  showDrawer: boolean;
  onToggleDrawer: () => void;
  onRunCommand: (cmd: string) => void;
  onClear: () => void;
}

export const OutputBar: React.FC<OutputBarProps> = ({
  logs,
  showDrawer,
  onToggleDrawer,
  onRunCommand,
  onClear,
}) => {
  const [command, setCommand] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [mode, setMode] = useState<'CommandBar' | 'Output'>('CommandBar');
  const [standalone, setStandalone] = useState(false);

  const levelColor = (level: OutputEntry['level']) => {
    switch (level) {
      case 'error':
        return 'text-[#f87171]';
      case 'warn':
        return 'text-[#fbbf24]';
      case 'success':
        return 'text-[#4ade80]';
      case 'print':
        return 'text-[#7ccbff]';
      default:
        return 'text-[#cfd3db]';
    }
  };

  const execute = () => {
    const trimmed = command.trim();
    if (!trimmed) return;
    onRunCommand(trimmed);
    setCmdHistory((prev) => [trimmed, ...prev.slice(0, 29)]);
    setHistoryIndex(-1);
    setCommand('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      if (cmdHistory.length === 0) return;
      e.preventDefault();
      const nextIdx = Math.min(cmdHistory.length - 1, historyIndex + 1);
      setHistoryIndex(nextIdx);
      setCommand(cmdHistory[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      if (historyIndex <= 0) {
        setHistoryIndex(-1);
        setCommand('');
        return;
      }
      e.preventDefault();
      const nextIdx = historyIndex - 1;
      setHistoryIndex(nextIdx);
      setCommand(cmdHistory[nextIdx]);
    }
  };

  return (
    <div className="shrink-0 bg-[#1a1b1f] border-t border-[#2c2f36] select-none">
      {/* Drawer expansível de Output acima da barra de comando */}
      {(showDrawer || mode === 'Output') && (
        <div className="h-36 flex flex-col bg-[#16171a] border-b border-[#2c2f36]">
          <div className="h-6 px-2.5 flex items-center justify-between bg-[#1f2126] border-b border-[#2c2f36]">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#e6e8ec]">
              <Terminal className="w-3 h-3 text-[#389bff]" />
              <span>Output ({logs.length})</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onClear}
                title="Limpar Output"
                className="p-0.5 text-[#8e939e] hover:text-white rounded"
              >
                <Trash2 className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (mode === 'Output') setMode('CommandBar');
                  if (showDrawer) onToggleDrawer();
                }}
                title="Ocultar Output"
                className="p-0.5 text-[#8e939e] hover:text-white rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-1.5 font-mono text-[11px] space-y-0.5 select-text">
            {logs.length === 0 ? (
              <div className="text-[#6b7280] text-[11px]">Nenhuma saída registrada.</div>
            ) : (
              logs.map((entry) => (
                <div key={entry.id} className="flex items-start gap-2">
                  <span className="text-[#5a606c] tabular-nums shrink-0">{entry.time}</span>
                  <span className={levelColor(entry.level)}>{entry.message}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* CommandBar horizontal em largura total (fiel ao print) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          execute();
        }}
        className="h-9 flex items-center px-2 gap-2 bg-[#1c1e22]"
      >
        <GripVertical className="w-3.5 h-3.5 text-[#5a606c] shrink-0" />
        <input
          type="text"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder='Execute um comando ou use ↑/↓ para histórico (ex: print("Olá"), spawn("Part"), night())'
          className="flex-1 min-w-0 bg-transparent text-[11px] text-[#e6e8ec] placeholder:text-[#6b7280] outline-none font-mono"
        />

        <div className="flex items-center gap-1.5 shrink-0 pl-2 border-l border-[#2c2f36]">
          <button
            type="button"
            onClick={onToggleDrawer}
            title="Abrir / fechar Output"
            className={`p-1.5 rounded transition-colors ${
              showDrawer ? 'bg-[#2c313c] text-white' : 'text-[#8e939e] hover:text-white hover:bg-[#272930]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (cmdHistory.length > 0) setCommand(cmdHistory[0]);
            }}
            title="Último comando"
            className="p-1.5 rounded text-[#8e939e] hover:text-white hover:bg-[#272930] transition-colors"
          >
            <History className="w-3.5 h-3.5" />
          </button>

          <button
            type="submit"
            className="studio-btn px-2 py-1 text-[11px] text-[#e6e8ec] hover:bg-[#2a2d36] font-medium"
          >
            <Play className="w-3 h-3 fill-current" />
            <span className="hidden sm:inline">Run</span>
          </button>

          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as 'CommandBar' | 'Output')}
            aria-label="Modo da barra inferior"
            className="studio-input px-2 py-1 text-[11px] bg-[#1a1c20] border-[#30333b] hidden md:block"
          >
            <option value="CommandBar">CommandBar</option>
            <option value="Output">Output</option>
          </select>

          <label className="hidden lg:flex items-center gap-1.5 text-[11px] text-[#8e939e] pl-1 cursor-pointer">
            <input
              type="checkbox"
              checked={standalone}
              onChange={(e) => setStandalone(e.target.checked)}
              className="accent-[#389bff] w-3 h-3"
            />
            <span>Standalone</span>
          </label>
        </div>
      </form>
    </div>
  );
};
