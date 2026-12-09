import React, { useState } from 'react';
import { Keyboard, RotateCcw } from 'lucide-react';
import { KEY_BY_ID, REMAP_KEY_CATEGORIES } from '../../devices/flash75HePro';
import { useKeyboardStore } from '../../store/useKeyboardStore';

export const KeymapPanel: React.FC = () => {
  const { profiles, activeProfileIndex, selectedKeyIds, setKeyMapping, resetKeymap } =
    useKeyboardStore();
  const [layer, setLayer] = useState<0 | 1>(0);

  const profile = profiles[activeProfileIndex];
  const primaryId = selectedKeyIds[0] ?? 32;
  const primaryKey = KEY_BY_ID.get(primaryId);
  const currentMapped =
    layer === 0
      ? profile.keymapLayer0[primaryId] ?? primaryKey?.label
      : profile.keymapFn[primaryId] ?? '未绑定';

  const applyToSelected = (label: string) => {
    selectedKeyIds.forEach((id) => setKeyMapping(layer, id, label));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#1a1a1a] p-3">
        <div className="flex items-center gap-2">
          <Keyboard className="h-4 w-4 text-[#c0df16]" />
          <div className="flex rounded-lg border border-white/15 bg-[#222222] p-0.5 text-xs">
            <button
              onClick={() => setLayer(0)}
              className={`rounded-md px-3 py-1 font-medium transition ${
                layer === 0 ? 'bg-[#c0df16] text-black' : 'text-neutral-400 hover:text-white'
              }`}
            >
              主层 (Layer 0)
            </button>
            <button
              onClick={() => setLayer(1)}
              className={`rounded-md px-3 py-1 font-medium transition ${
                layer === 1 ? 'bg-violet-500 text-white' : 'text-neutral-400 hover:text-white'
              }`}
            >
              Fn 组合层
            </button>
          </div>
          <span className="text-xs text-neutral-400">
            选中键 <strong className="font-mono text-white">{primaryKey?.label}</strong> 当前输出：
            <strong className="font-mono text-[#c0df16]">{currentMapped}</strong>
          </span>
        </div>

        <button
          onClick={() => resetKeymap(layer)}
          className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#262626] px-3 py-1.5 text-xs text-neutral-300 hover:text-white transition"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          重置当前层
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {REMAP_KEY_CATEGORIES.map((cat) => (
          <div
            key={cat.title}
            className="rounded-xl border border-white/10 bg-[#1a1a1a] p-3.5"
          >
            <h4 className="mb-2.5 text-xs font-semibold text-neutral-300">{cat.title}</h4>
            <div className="flex flex-wrap gap-1.5">
              {cat.keys.map((k) => (
                <button
                  key={k}
                  onClick={() => applyToSelected(k)}
                  className={`rounded-md border px-2 py-1 font-mono text-[11px] transition ${
                    currentMapped === k
                      ? 'border-[#c0df16] bg-[#c0df16]/15 text-[#c0df16]'
                      : 'border-white/10 bg-[#222222] text-neutral-300 hover:border-[#c0df16]/60 hover:text-white'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
