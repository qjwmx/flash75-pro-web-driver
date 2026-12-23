import React, { useEffect, useState } from 'react';
import { Circle, Plus, Save, Square, Trash2 } from 'lucide-react';
import { useKeyboardStore } from '../../store/useKeyboardStore';
import { MacroDef, MacroStep } from '../../types/keyboard';

export const MacroPanel: React.FC = () => {
  const {
    profiles,
    activeProfileIndex,
    upsertMacro,
    deleteMacro,
    setIsRecordingMacro,
  } = useKeyboardStore();
  const macros = profiles[activeProfileIndex].macros;

  const [selectedId, setSelectedId] = useState<string>(macros[0]?.id ?? '');
  const [name, setName] = useState(macros[0]?.name ?? '新建游戏宏');
  const [repeatMode, setRepeatMode] = useState<MacroDef['repeatMode']>(macros[0]?.repeatMode ?? 'once');
  const [steps, setSteps] = useState<MacroStep[]>(macros[0]?.steps ?? []);
  const [recording, setRecording] = useState(false);

  // 切换配置槽位时自动同步宏列表与右侧编辑区
  useEffect(() => {
    const first = macros[0];
    setSelectedId(first?.id ?? '');
    setName(first?.name ?? '新建游戏宏');
    setRepeatMode(first?.repeatMode ?? 'once');
    setSteps(first?.steps ?? []);
    setRecording(false);
  }, [activeProfileIndex]);

  // 同步录制状态到全局，避免画布拦截录制按键；组件卸载时自动恢复
  useEffect(() => {
    setIsRecordingMacro(recording);
    return () => setIsRecordingMacro(false);
  }, [recording, setIsRecordingMacro]);

  const loadMacro = (m: MacroDef) => {
    setSelectedId(m.id);
    setName(m.name);
    setRepeatMode(m.repeatMode);
    setSteps(m.steps);
    setRecording(false);
  };

  const handleCreateNew = () => {
    const id = `macro-${Date.now()}`;
    setSelectedId(id);
    setName('未命名宏');
    setRepeatMode('once');
    setSteps([]);
  };

  useEffect(() => {
    if (!recording) return;
    let lastTime = performance.now();

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      e.preventDefault();
      e.stopPropagation();
      const now = performance.now();
      const delayMs = Math.max(5, Math.min(2000, Math.round(now - lastTime)));
      lastTime = now;
      setSteps((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          key: e.key.length === 1 ? e.key.toUpperCase() : e.code.toUpperCase(),
          action: 'tap',
          delayMs,
        },
      ]);
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [recording]);

  const handleSave = () => {
    const id = selectedId || `macro-${Date.now()}`;
    upsertMacro({
      id,
      name: name.trim() || '未命名宏',
      repeatMode,
      steps,
    });
    setSelectedId(id);
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* 左侧宏列表 */}
      <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-4 lg:col-span-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">板载宏列表 ({macros.length})</h3>
          <button
            onClick={handleCreateNew}
            className="flex items-center gap-1 rounded-lg bg-[#c0df16]/15 px-2.5 py-1 text-xs font-medium text-[#c0df16] border border-[#c0df16]/50 hover:bg-[#c0df16]/30 transition"
          >
            <Plus className="h-3.5 w-3.5" />
            新建
          </button>
        </div>

        <div className="space-y-2">
          {macros.map((m) => (
            <div
              key={m.id}
              onClick={() => loadMacro(m)}
              className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-xs transition ${
                selectedId === m.id
                  ? 'border-[#c0df16]/70 bg-[#c0df16]/15 text-white'
                  : 'border-white/10 bg-[#222222] text-neutral-300 hover:border-white/15'
              }`}
            >
              <div>
                <div className="font-semibold">{m.name}</div>
                <div className="text-[10px] text-neutral-400">{m.steps.length} 个步骤</div>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteMacro(m.id);
                  if (selectedId === m.id) {
                    const remaining = macros.filter((item) => item.id !== m.id);
                    const next = remaining[0];
                    setSelectedId(next?.id ?? '');
                    setName(next?.name ?? '新建游戏宏');
                    setRepeatMode(next?.repeatMode ?? 'once');
                    setSteps(next?.steps ?? []);
                    setRecording(false);
                  }
                }}
                className="rounded p-1 text-neutral-500 hover:bg-rose-500/20 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 右侧编辑器 */}
      <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-4 lg:col-span-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="宏名称"
              className="rounded-lg border border-white/15 bg-[#222222] px-3 py-1.5 text-xs text-white focus:border-[#c0df16] focus:outline-none"
            />
            <select
              value={repeatMode}
              onChange={(e) => setRepeatMode(e.target.value as MacroDef['repeatMode'])}
              className="rounded-lg border border-white/15 bg-[#222222] px-2.5 py-1.5 text-xs text-neutral-200"
            >
              <option value="once">执行一次</option>
              <option value="hold">按住循环</option>
              <option value="toggle">按一次循环/再按停止</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setRecording(!recording)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                recording
                  ? 'bg-rose-500 text-white animate-pulse'
                  : 'border border-rose-500/40 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25'
              }`}
            >
              {recording ? <Square className="h-3 w-3" /> : <Circle className="h-3 w-3 fill-current" />}
              {recording ? '停止录制（请按键）' : '开始录制按键'}
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 rounded-lg bg-[#c0df16] px-3 py-1.5 text-xs font-semibold text-black hover:bg-[#d2f028] transition"
            >
              <Save className="h-3.5 w-3.5" />
              保存宏
            </button>
          </div>
        </div>

        <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
          {steps.length === 0 ? (
            <div className="rounded-lg border border-dashed border-white/10 py-10 text-center text-xs text-neutral-500">
              点击上方「开始录制按键」并敲击键盘，自动生成按键序列与延迟
            </div>
          ) : (
            steps.map((s, idx) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-lg border border-white/10 bg-[#222222] px-3 py-1.5 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="w-5 font-mono text-neutral-500">#{idx + 1}</span>
                  <span className="rounded bg-[#c0df16]/15 px-2 py-0.5 font-mono font-bold text-[#c0df16]">
                    {s.key}
                  </span>
                  <select
                    value={s.action}
                    onChange={(e) =>
                      setSteps((prev) =>
                        prev.map((item) =>
                          item.id === s.id
                            ? { ...item, action: e.target.value as MacroStep['action'] }
                            : item
                        )
                      )
                    }
                    className="rounded border border-white/15 bg-[#0e0e0e] px-1.5 py-0.5 text-[11px] text-neutral-300"
                  >
                    <option value="tap">单次点击</option>
                    <option value="down">按下</option>
                    <option value="up">抬起</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-neutral-400">延迟</span>
                  <input
                    type="number"
                    min={1}
                    max={5000}
                    value={s.delayMs}
                    onChange={(e) =>
                      setSteps((prev) =>
                        prev.map((item) =>
                          item.id === s.id ? { ...item, delayMs: Number(e.target.value) || 1 } : item
                        )
                      )
                    }
                    className="w-16 rounded border border-white/15 bg-[#0e0e0e] px-1.5 py-0.5 text-right font-mono text-amber-300"
                  />
                  <span className="font-mono text-[11px] text-neutral-500">ms</span>
                  <button
                    onClick={() => setSteps((prev) => prev.filter((item) => item.id !== s.id))}
                    className="text-neutral-500 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
