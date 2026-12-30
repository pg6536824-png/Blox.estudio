import React from 'react';
import { SceneNode } from '../types/studio';

interface GuiOverlayProps {
  nodes: SceneNode[];
  selectedId: string | null;
  isPlaying: boolean;
  onSelect: (id: string) => void;
  onButtonClick: (node: SceneNode) => void;
}

export const GuiOverlay: React.FC<GuiOverlayProps> = ({
  nodes,
  selectedId,
  isPlaying,
  onSelect,
  onButtonClick,
}) => {
  const guiNodes = nodes.filter(
    (n) =>
      n.visible &&
      (n.className === 'TextLabel' || n.className === 'TextButton' || n.className === 'Frame'),
  );

  if (guiNodes.length === 0) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {guiNodes.map((n) => {
        const [px, py] = n.guiPos ?? [50, 10];
        const [w, h] = n.guiSize ?? [220, 38];
        const alpha = 1 - (n.guiBgTransparency ?? 0.3);
        const isSel = selectedId === n.id && !isPlaying;

        return (
          <div
            key={n.id}
            onClick={(e) => {
              e.stopPropagation();
              if (isPlaying && n.className === 'TextButton') {
                onButtonClick(n);
              } else if (!isPlaying) {
                onSelect(n.id);
              }
            }}
            style={{
              left: `${px}%`,
              top: `${py}%`,
              width: `${w}px`,
              height: `${h}px`,
              transform: 'translate(-50%, -50%)',
              backgroundColor: hexToRgba(n.guiBgColor || '#1b1d21', alpha),
              color: n.guiTextColor || '#ffffff',
              borderRadius: `${n.guiRadius ?? 6}px`,
              fontSize: `${n.guiFontSize ?? 13}px`,
            }}
            className={`pointer-events-auto absolute flex items-center justify-center font-medium px-3 select-none transition-shadow ${
              n.className === 'TextButton' ? 'cursor-pointer hover:brightness-110 active:scale-[0.98]' : 'cursor-pointer'
            } ${isSel ? 'ring-2 ring-[#00a2ff]' : 'border border-white/15'}`}
          >
            {n.className !== 'Frame' && <span className="truncate">{n.guiText || n.name}</span>}
          </div>
        );
      })}
    </div>
  );
};

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(27,29,33,${alpha})`;
  return `rgba(${(num >> 16) & 255},${(num >> 8) & 255},${num & 255},${alpha})`;
}
