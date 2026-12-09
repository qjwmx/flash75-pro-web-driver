import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Clock,
  Eraser,
  Mic,
  MonitorSpeaker,
  Music,
  Palette,
  Play,
  Rainbow,
  Sparkles,
  Square,
  Sun,
} from 'lucide-react';
import {
  DEFAULT_SPARKLINK_COLORS,
  SPARKLINK_LIGHT_MODES,
  SPARKLINK_SLEEP_OPTIONS,
} from '../../devices/flash75HePro';
import { MusicStyle } from '../../audio/musicRhythmEngine';
import { useKeyboardStore } from '../../store/useKeyboardStore';

const BRIGHTNESS_LEVELS = [0, 25, 50, 75, 100];
const SPEED_LEVELS = [0, 25, 50, 75, 100];

export const LightingPanel: React.FC = () => {
  const {
    profiles,
    activeProfileIndex,
    selectedKeyIds,
    musicActive,
    musicSource,
    musicStyle,
    musicSensitivity,
    musicBands,
    musicError,
    updateLighting,
    setSelectedPerKeyColor,
    clearPerKeyColors,
    startMusicRhythm,
    stopMusicRhythm,
    setMusicStyle,
    setMusicSensitivity,
  } = useKeyboardStore();

  const lighting = profiles[activeProfileIndex].lighting;
  const activeModeDef =
    SPARKLINK_LIGHT_MODES.find((m) => m.value === lighting.mode) ?? SPARKLINK_LIGHT_MODES[0];

  const [brushColor, setBrushColor] = useState('#c0df16');
  const [filterCat, setFilterCat] = useState<'all' | 'dynamic' | 'reactive' | 'static'>('all');

  const colors =
    Array.isArray(lighting.colors) && lighting.colors.length >= 7
      ? lighting.colors
      : DEFAULT_SPARKLINK_COLORS;
  const selectedSlot = Math.max(0, Math.min(6, lighting.staticColor ?? 0));
  const currentSlotColor = colors[selectedSlot] || '#c0df16';

  const filteredModes = SPARKLINK_LIGHT_MODES.filter((m) => {
    if (filterCat === 'all') return true;
    if (filterCat === 'static') return m.category === 'static' || m.category === 'custom' || m.category === 'off';
    return m.category === filterCat;
  });

  const handleSlotColorChange = (hex: string) => {
    const nextColors = [...colors];
    nextColors[selectedSlot] = hex;
    updateLighting({ colors: nextColors, chroma: false });
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* 左侧：星闪官方全部 23 种灯效模式 */}
      <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-4 lg:col-span-7">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#c0df16]" />
            <h3 className="text-sm font-semibold text-white">星闪官方灯效 ({SPARKLINK_LIGHT_MODES.length} 种)</h3>
            <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-[#c0df16]">
              Mode {lighting.mode}
            </span>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#111111] p-0.5 text-[11px]">
            {[
              { id: 'all', label: '全部' },
              { id: 'dynamic', label: '动态流光' },
              { id: 'reactive', label: '按键交互' },
              { id: 'static', label: '静态/自定义' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterCat(tab.id as typeof filterCat)}
                className={`rounded-md px-2 py-1 transition ${
                  filterCat === tab.id
                    ? 'bg-[#c0df16] font-bold text-black'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid max-h-[340px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
          {filteredModes.map((m) => {
            const active = lighting.mode === m.value;
            return (
              <button
                key={m.value}
                onClick={() => updateLighting({ mode: m.value })}
                className={`flex flex-col justify-between rounded-xl border px-3 py-2.5 text-left transition ${
                  active
                    ? 'border-[#c0df16] bg-[#c0df16]/15 text-[#c0df16] shadow-vgn-glow-sm'
                    : 'border-white/10 bg-[#222222] text-neutral-300 hover:border-white/25 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold truncate">{m.name}</span>
                  <span
                    className={`font-mono text-[9px] ${
                      active ? 'text-[#c0df16]' : 'text-neutral-500'
                    }`}
                  >
                    {m.value >= 0 ? `#${m.value}` : 'OFF'}
                  </span>
                </div>
                <span className="mt-1 text-[10px] text-neutral-500">
                  {m.category === 'reactive'
                    ? '按键触发'
                    : m.category === 'custom'
                    ? '逐键独立RGB'
                    : m.category === 'static'
                    ? '单色 / 幻彩'
                    : m.category === 'off'
                    ? '关闭全部背光'
                    : '动态光效'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 右侧：真·音乐律动 / 亮度 / 速度 / 方向 / 7色槽 & 幻彩 / 休眠 / 单键自定义 */}
      <div className="space-y-3.5 lg:col-span-5">
        {/* 真·音乐律动控制台 (Web Audio FFT + KRGB 实时推帧) */}
        <div
          className={`rounded-xl border p-4 space-y-3 transition ${
            musicActive || lighting.mode === 999
              ? 'border-[#c0df16] bg-[#1a1a1a] shadow-vgn-glow-sm'
              : 'border-white/10 bg-[#1a1a1a]'
          }`}
        >
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-white">
              <Music className="h-4 w-4 text-[#c0df16]" />
              真·音乐律动（实时 FFT 频谱推帧）
            </h3>
            {musicActive ? (
              <button
                type="button"
                onClick={() => stopMusicRhythm()}
                className="flex items-center gap-1 rounded-full bg-rose-500/20 border border-rose-500/50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/30 transition"
              >
                <Square className="h-3 w-3 fill-current" />
                停止律动
              </button>
            ) : (
              <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-neutral-400">
                Mode 999 → KRGB
              </span>
            )}
          </div>

          {/* 16 段实时频谱条 */}
          <div className="flex h-12 items-end gap-1 rounded-lg border border-white/10 bg-black/70 px-2 py-1.5">
            {musicBands.map((val, idx) => (
              <div
                key={idx}
                className="flex-1 rounded-t-sm transition-all duration-75"
                style={{
                  height: `${Math.max(8, Math.round(val * 100))}%`,
                  backgroundColor: musicActive
                    ? `hsl(${Math.round((72 + (idx / 15) * 240) % 360)}, 92%, 56%)`
                    : 'rgba(255,255,255,0.12)',
                }}
              />
            ))}
          </div>

          {/* 3 种音源启动按钮 */}
          <div className="grid grid-cols-3 gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => startMusicRhythm('system')}
              className={`flex items-center justify-center gap-1 rounded-lg py-2 font-semibold transition ${
                musicActive && musicSource === 'system'
                  ? 'bg-[#c0df16] text-black'
                  : 'border border-[#c0df16]/50 bg-[#c0df16]/15 text-[#c0df16] hover:bg-[#c0df16]/25'
              }`}
            >
              <MonitorSpeaker className="h-3.5 w-3.5" />
              捕获系统音频
            </button>
            <button
              type="button"
              onClick={() => startMusicRhythm('mic')}
              className={`flex items-center justify-center gap-1 rounded-lg py-2 font-semibold transition ${
                musicActive && musicSource === 'mic'
                  ? 'bg-[#c0df16] text-black'
                  : 'border border-white/15 bg-[#222222] text-neutral-200 hover:border-white/30'
              }`}
            >
              <Mic className="h-3.5 w-3.5" />
              麦克风拾音
            </button>
            <button
              type="button"
              onClick={() => startMusicRhythm('demo')}
              className={`flex items-center justify-center gap-1 rounded-lg py-2 font-semibold transition ${
                musicActive && musicSource === 'demo'
                  ? 'bg-[#c0df16] text-black'
                  : 'border border-white/15 bg-[#222222] text-neutral-300 hover:border-white/30'
              }`}
            >
              <Play className="h-3.5 w-3.5" />
              节拍演示
            </button>
          </div>

          {/* 律动样式 + 灵敏度 */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1">
              {[
                { id: 'spectrum' as MusicStyle, label: '频谱瀑布' },
                { id: 'energy' as MusicStyle, label: '低音脉冲' },
                { id: 'center_wave' as MusicStyle, label: '中心声波' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setMusicStyle(st.id)}
                  className={`rounded-md px-2 py-1 transition ${
                    musicStyle === st.id
                      ? 'bg-[#c0df16] font-bold text-black'
                      : 'border border-white/10 bg-[#222222] text-neutral-400 hover:text-white'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-neutral-400">灵敏度</span>
              <input
                type="range"
                min={0.5}
                max={3.0}
                step={0.1}
                value={musicSensitivity}
                onChange={(e) => setMusicSensitivity(parseFloat(e.target.value))}
                className="driver-slider w-20"
              />
              <span className="w-8 font-mono text-[#c0df16]">{musicSensitivity.toFixed(1)}x</span>
            </div>
          </div>

          {musicError ? (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
              {musicError}
            </div>
          ) : (
            <p className="text-[10px] text-neutral-500">
              提示：点「捕获系统音频」后，在浏览器弹窗选择任意屏幕/音乐标签页并勾选「分享音频」，实体键盘即随音乐同步跳动。
            </p>
          )}
        </div>

        {/* 亮度、速度、方向 */}
        <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-4 space-y-3.5">
          {/* 亮度 0-4 档 */}
          <div className={activeModeDef.disableLuminance ? 'opacity-35 pointer-events-none' : ''}>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-neutral-200">
                <Sun className="h-3.5 w-3.5 text-[#c0df16]" />
                背光亮度（星闪 5 档）
              </span>
              <span className="font-mono text-[#c0df16]">
                {Math.round((lighting.brightness / 100) * 4)} / 4 档 ({lighting.brightness}%)
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {BRIGHTNESS_LEVELS.map((val, idx) => (
                <button
                  key={val}
                  onClick={() => updateLighting({ brightness: val })}
                  className={`rounded-lg border py-1 font-mono text-[11px] transition ${
                    Math.round((lighting.brightness / 100) * 4) === idx
                      ? 'border-[#c0df16] bg-[#c0df16] font-bold text-black'
                      : 'border-white/10 bg-[#222222] text-neutral-400 hover:text-white'
                  }`}
                >
                  {val}%
                </button>
              ))}
            </div>
          </div>

          {/* 速度 0-4 档 + 方向 */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div
              className={`sm:col-span-8 ${
                activeModeDef.disableSpeed ? 'opacity-35 pointer-events-none' : ''
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="text-neutral-200">灯效速度</span>
                <span className="font-mono text-[#c0df16]">
                  {Math.round((lighting.speed / 100) * 4) + 1} 档
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {SPEED_LEVELS.map((val, idx) => (
                  <button
                    key={val}
                    onClick={() => updateLighting({ speed: val })}
                    className={`rounded-lg border py-1 font-mono text-[11px] transition ${
                      Math.round((lighting.speed / 100) * 4) === idx
                        ? 'border-[#c0df16] bg-[#c0df16] font-bold text-black'
                        : 'border-white/10 bg-[#222222] text-neutral-400 hover:text-white'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <div
              className={`sm:col-span-4 ${
                activeModeDef.disableDirection ? 'opacity-35 pointer-events-none' : ''
              }`}
            >
              <div className="mb-1.5 text-xs text-neutral-200">灯效方向</div>
              <button
                type="button"
                onClick={() =>
                  updateLighting({ direction: lighting.direction === 'ltr' ? 'rtl' : 'ltr' })
                }
                className="flex w-full items-center justify-center gap-1 rounded-lg border border-white/15 bg-[#222222] py-1.5 text-xs text-neutral-200 hover:border-[#c0df16] hover:text-[#c0df16] transition"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                {lighting.direction === 'ltr' ? '左 → 右' : '右 → 左'}
              </button>
            </div>
          </div>

          {/* 休眠时间 */}
          <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#222222] px-3 py-2 text-xs">
            <span className="flex items-center gap-1.5 text-neutral-300">
              <Clock className="h-3.5 w-3.5 text-neutral-400" />
              无操作背光休眠
            </span>
            <select
              value={lighting.sleepDelay}
              onChange={(e) => updateLighting({ sleepDelay: Number(e.target.value) })}
              className="rounded border border-white/15 bg-[#141414] px-2 py-1 font-mono text-xs text-[#c0df16] focus:outline-none"
            >
              {SPARKLINK_SLEEP_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 7 组官方色槽 + 幻彩开关（常亮 / 熠熠生辉可用） */}
        <div
          className={`rounded-xl border border-white/10 bg-[#1a1a1a] p-4 ${
            activeModeDef.disableColor ? 'opacity-40 pointer-events-none' : ''
          }`}
        >
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-white">
              <Palette className="h-3.5 w-3.5 text-[#c0df16]" />
              官方 7 色槽 & 幻彩模式
            </h3>
            <button
              type="button"
              disabled={activeModeDef.disableChroma}
              onClick={() => updateLighting({ chroma: !lighting.chroma })}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                lighting.chroma
                  ? 'bg-[#c0df16] text-black'
                  : 'border border-white/15 bg-[#222222] text-neutral-300 hover:border-white/30'
              }`}
            >
              <Rainbow className="h-3 w-3" />
              {lighting.chroma ? '幻彩已开启' : '开启幻彩'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {colors.slice(0, 7).map((hex, idx) => {
                const isActive = !lighting.chroma && selectedSlot === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => updateLighting({ staticColor: idx, chroma: false })}
                    style={{ backgroundColor: hex }}
                    title={`色槽 ${idx + 1}: ${hex}`}
                    className={`h-7 w-7 rounded-full border-2 transition ${
                      isActive
                        ? 'scale-110 border-[#c0df16] ring-2 ring-[#c0df16]/50'
                        : 'border-black/70 ring-1 ring-white/25 hover:scale-105'
                    }`}
                  />
                );
              })}
            </div>

            <label className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#222222] px-2 py-1 text-[11px] text-neutral-300 cursor-pointer">
              <span>调色</span>
              <input
                type="color"
                value={currentSlotColor}
                onChange={(e) => handleSlotColorChange(e.target.value)}
                className="h-5 w-7 cursor-pointer border-0 bg-transparent"
              />
            </label>
          </div>
        </div>

        {/* 自定义单键 RGB (Mode 21) */}
        <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold text-white">
              自定义单键 RGB（Mode 21 · KRGB）
            </h3>
            <button
              onClick={() => clearPerKeyColors()}
              className="flex items-center gap-1 text-[11px] text-neutral-400 hover:text-rose-300 transition"
            >
              <Eraser className="h-3 w-3" />
              清空单键色
            </button>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={brushColor}
              onChange={(e) => setBrushColor(e.target.value)}
              className="h-8 w-11 cursor-pointer rounded border border-white/15 bg-[#222222]"
            />
            <button
              onClick={() => {
                if (lighting.mode !== 21) {
                  updateLighting({ mode: 21 });
                }
                setSelectedPerKeyColor(brushColor);
              }}
              className="flex-1 rounded-lg bg-[#c0df16] py-2 text-xs font-bold text-black hover:bg-[#d2f028] transition"
            >
              涂色到选中的 {selectedKeyIds.length} 个按键并保存
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
