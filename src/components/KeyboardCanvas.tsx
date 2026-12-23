import React, { useEffect, useMemo, useState } from 'react';
import { Activity, CheckSquare, Crosshair, Layers, Sparkles, Square } from 'lucide-react';
import {
  DEFAULT_MAGNETIC_CONFIG,
  DEFAULT_SPARKLINK_COLORS,
  KEY_BY_CODE,
  KEY_GROUPS,
  SPARKLINK_LIGHT_MODES,
} from '../devices/flash75HePro';
import { useKeyboardStore } from '../store/useKeyboardStore';

const TOTAL_U_WIDTH = 16;
const TOTAL_U_HEIGHT = 6.2;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2) || 'c0', 16);
  const g = parseInt(clean.slice(2, 4) || 'df', 16);
  const b = parseInt(clean.slice(4, 6) || '16', 16);
  return [r, g, b];
}

function lerpColor(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r}, ${g}, ${b})`;
}

function getRainbowColor(x: number, phaseDeg: number, dir: 'ltr' | 'rtl'): string {
  const sign = dir === 'ltr' ? -1 : 1;
  const hue = (((x / TOTAL_U_WIDTH) * 360 + sign * phaseDeg) % 360 + 360) % 360;
  return `hsl(${Math.round(hue)}, 90%, 58%)`;
}

export const KeyboardCanvas: React.FC = () => {
  const {
    profiles,
    activeProfileIndex,
    physicalKeys,
    selectedKeyIds,
    liveTravelMm,
    activeTab,
    isCalibrating,
    calibratedKeyIds,
    calibrationElapsedSec,
    isRecordingMacro,
    musicActive,
    musicKeyColors,
    selectKey,
    selectKeys,
    clearSelection,
    setLiveTravel,
    resetAllLiveTravel,
    markKeyCalibrated,
  } = useKeyboardStore();

  const dynamicKeyByCode = useMemo(
    () => new Map(physicalKeys.map((k) => [k.code, k])),
    [physicalKeys]
  );

  const profile = profiles[activeProfileIndex];
  const [animPhase, setAnimPhase] = useState(0);
  const [reactiveGlow, setReactiveGlow] = useState<Record<number, number>>({});
  const [lastTestedKeyId, setLastTestedKeyId] = useState<number | null>(null);

  // 动态 RGB 动画引擎（覆盖全部星闪 23 种模式）
  useEffect(() => {
    const mode = profile.lighting.mode;
    const isDynamic =
      (mode >= 1 && mode <= 20) || (mode === 0 && profile.lighting.chroma);
    if (!isDynamic || profile.lighting.brightness === 0) return;

    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const speedFactor = 0.3 + (profile.lighting.speed / 100) * 2.2;
      setAnimPhase((p) => (p + dt * 120 * speedFactor) % 36000);

      if (mode >= 17 && mode <= 20) {
        setReactiveGlow((prev) => {
          const keys = Object.keys(prev);
          if (!keys.length) return prev;
          const next: Record<number, number> = {};
          let changed = false;
          for (const k of keys) {
            const id = Number(k);
            const val = prev[id] - dt * (1.2 + (profile.lighting.speed / 100) * 2);
            if (val > 0.02) {
              next[id] = val;
            }
            changed = true;
          }
          return changed ? next : prev;
        });
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [profile.lighting.mode, profile.lighting.chroma, profile.lighting.speed, profile.lighting.brightness]);

  // 实体键盘敲击联动实时行程测试（拦截 F1-F12 / Tab / 方向键等浏览器默认快捷键）
  useEffect(() => {
    const resolveKeyDef = (e: KeyboardEvent) => {
      const byCode = dynamicKeyByCode.get(e.code) ?? KEY_BY_CODE.get(e.code);
      if (byCode) return byCode;
      // 兼容部分系统/Fn 模式下 F1-F12 通过 e.key 上报
      if (/^F([1-9]|1[0-2])$/.test(e.key)) {
        return dynamicKeyByCode.get(e.key) ?? KEY_BY_CODE.get(e.key);
      }
      return undefined;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isRecordingMacro) return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      const keyDef = resolveKeyDef(e);
      if (!keyDef) return;

      // 拦截 F1-F12、Tab、Alt、Space、方向键等，防止触发浏览器刷新/查找/帮助/全屏/失焦
      if (
        /^F([1-9]|1[0-2])$/.test(keyDef.code) ||
        ['Tab', 'AltLeft', 'AltRight', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ContextMenu'].includes(
          keyDef.code
        )
      ) {
        e.preventDefault();
        e.stopPropagation();
      }

      const cfg = profile.magnetic[keyDef.id] ?? DEFAULT_MAGNETIC_CONFIG;
      const effAct = cfg.touchMode === 'global' ? profile.globalMagnetic.actuation : cfg.actuation;
      setLastTestedKeyId(keyDef.id);
      // 校准模式下按到底部模拟 3.5mm (>3.0mm 官方达标阈值)
      setLiveTravel(keyDef.id, isCalibrating ? 3.5 : Math.max(effAct + 0.8, 2.8));
      setReactiveGlow((prev) => ({ ...prev, [keyDef.id]: 1 }));
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (isRecordingMacro) return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      const keyDef = resolveKeyDef(e);
      if (!keyDef) return;

      if (/^F([1-9]|1[0-2])$/.test(keyDef.code)) {
        e.preventDefault();
        e.stopPropagation();
      }
      setLiveTravel(keyDef.id, 0);
    };

    const onBlur = () => {
      resetAllLiveTravel();
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur);
    };
  }, [profile.magnetic, profile.globalMagnetic.actuation, isCalibrating, isRecordingMacro, dynamicKeyByCode, setLiveTravel, resetAllLiveTravel]);

  const socdKeySet = useMemo(() => {
    const set = new Set<number>();
    profile.socdBindings.forEach((b) => {
      if (b.enabled) {
        set.add(b.keyA);
        set.add(b.keyB);
      }
    });
    return set;
  }, [profile.socdBindings]);

  const primarySelectedId = lastTestedKeyId ?? selectedKeyIds[0] ?? 32;
  const primaryKeyDef = physicalKeys[primarySelectedId] ?? physicalKeys[32];
  const primaryMag = profile.magnetic[primarySelectedId] ?? DEFAULT_MAGNETIC_CONFIG;
  const primaryEffectiveAct =
    primaryMag.touchMode === 'global' ? profile.globalMagnetic.actuation : primaryMag.actuation;
  const currentTravel = liveTravelMm[primarySelectedId] ?? 0;
  const isTriggered = currentTravel >= primaryEffectiveAct;

  return (
    <section className="rounded-2xl border border-white/10 bg-[#141414] p-4">
      {/* 顶部快捷选键 + 行程监测条 / 校准状态条 */}
      {isCalibrating && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#c0df16]/60 bg-[#c0df16]/12 px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2 text-[#c0df16] font-semibold">
            <span className="h-2 w-2 rounded-full bg-[#c0df16] animate-ping" />
            <span>
              全键霍尔传感器校准进行中 — 请依次将按键按至触底（行程达标后自动标绿）
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs text-white">
            <span>
              进度 <strong className="text-[#c0df16]">{calibratedKeyIds.length}</strong> / 81 键
            </span>
            <span className="text-neutral-400">{calibrationElapsedSec}s</span>
          </div>
        </div>
      )}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 flex items-center gap-1 text-xs font-medium text-neutral-400">
            <Crosshair className="h-3.5 w-3.5 text-[#c0df16]" />
            快捷选键
          </span>
          {[
            { label: 'WASD', ids: KEY_GROUPS.wasd },
            { label: 'FPS 核心', ids: KEY_GROUPS.fpsCore },
            { label: '方向键', ids: KEY_GROUPS.arrows },
            { label: '数字区', ids: KEY_GROUPS.numbers },
          ].map((g) => (
            <button
              key={g.label}
              onClick={() => selectKeys(g.ids)}
              className="rounded-lg border border-white/10 bg-[#1e1e1e] px-2.5 py-1 text-xs text-neutral-300 hover:border-[#c0df16]/60 hover:text-[#c0df16] transition"
            >
              {g.label}
            </button>
          ))}
          <button
            onClick={() => selectKeys(KEY_GROUPS.all)}
            className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#1e1e1e] px-2.5 py-1 text-xs text-neutral-300 hover:border-[#c0df16]/60 hover:text-[#c0df16] transition"
          >
            <CheckSquare className="h-3 w-3" />
            全选
          </button>
          <button
            onClick={() => clearSelection()}
            className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#1e1e1e] px-2.5 py-1 text-xs text-neutral-500 hover:text-neutral-200 transition"
          >
            <Square className="h-3 w-3" />
            清空
          </button>
          <span className="ml-1.5 text-xs text-neutral-500">
            已选 <strong className="font-mono text-[#c0df16]">{selectedKeyIds.length}</strong> 键
          </span>
        </div>

        {/* 实时行程测试条 */}
        <div className="flex items-center gap-2.5 rounded-full border border-white/10 bg-black/70 px-3.5 py-1.5">
          <Activity
            className={`h-3.5 w-3.5 ${isTriggered ? 'text-[#c0df16] animate-pulse' : 'text-neutral-500'}`}
          />
          <span className="text-xs text-neutral-400">
            行程测试 <strong className="font-mono text-white">{primaryKeyDef.label}</strong>
          </span>
          <input
            type="range"
            min={0}
            max={3.8}
            step={0.01}
            value={currentTravel}
            onChange={(e) => setLiveTravel(primarySelectedId, parseFloat(e.target.value))}
            className="driver-slider w-24 sm:w-28"
            title="拖动模拟按压行程，或直接敲击实体键盘"
          />
          <span className="w-14 text-right font-mono text-xs text-[#c0df16]">
            {currentTravel.toFixed(2)}mm
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              isTriggered ? 'bg-[#c0df16] text-black' : 'bg-white/10 text-neutral-400'
            }`}
          >
            {isTriggered ? '触发' : '待命'}
          </span>
        </div>
      </div>

      {/* VGN 哑光黑 CNC 铝合金键盘本体 */}
      <div className="relative overflow-x-auto pb-1">
        <div className="mx-auto min-w-[780px] max-w-[1120px] rounded-2xl border border-white/15 bg-gradient-to-b from-[#232323] via-[#171717] to-[#0f0f0f] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_20px_50px_rgba(0,0,0,0.8)]">
          {/* 铭牌状态行 */}
          <div className="mb-2.5 flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold tracking-[0.18em] text-neutral-300">
                VGN · 闪电75 HE Pro
              </span>
              <span className="h-1 w-1 rounded-full bg-[#c0df16]" />
              <span className="text-[10px] text-neutral-500">
                81 键磁轴机械键盘
              </span>
            </div>
            <div className="flex items-center gap-3 font-mono text-[10px] text-neutral-500">
              <span className="flex items-center gap-1 text-[#c0df16]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#c0df16]" />
                {profile.performance.pollingRate}Hz
              </span>
              <span className="flex items-center gap-1">
                <Layers className="h-3 w-3" />
                {profile.performance.osMode.toUpperCase()}
              </span>
              {profile.lighting.mode !== -1 && (
                <span className="flex items-center gap-1 text-neutral-300">
                  <Sparkles className="h-3 w-3 text-[#c0df16]" />
                  {SPARKLINK_LIGHT_MODES.find((m) => m.value === profile.lighting.mode)?.name ?? 'RGB'}{' '}
                  {profile.lighting.brightness}%
                </span>
              )}
            </div>
          </div>

          {/* 81 键矩阵 */}
          <div
            className="relative w-full select-none rounded-xl border border-white/10 bg-[#080808] p-2"
            style={{ aspectRatio: `${TOTAL_U_WIDTH} / ${TOTAL_U_HEIGHT}` }}
          >
            {physicalKeys.map((keyDef) => {
              const isSelected = selectedKeyIds.includes(keyDef.id);
              const isCalibrated = calibratedKeyIds.includes(keyDef.id);
              const mag = profile.magnetic[keyDef.id] ?? DEFAULT_MAGNETIC_CONFIG;
              const effectiveActuation =
                mag.touchMode === 'global' ? profile.globalMagnetic.actuation : mag.actuation;
              const mappedLabel = profile.keymapLayer0[keyDef.id] ?? keyDef.label;
              const isRemapped = mappedLabel !== keyDef.label;
              const travel = liveTravelMm[keyDef.id] ?? 0;
              const pressed = travel >= effectiveActuation;

              const hasSocd = socdKeySet.has(keyDef.id);
              const hasDks = Boolean(profile.dksBindings[keyDef.id]);
              const hasMt = Boolean(profile.mtBindings[keyDef.id]);
              const hasTgl = Boolean(profile.tglBindings[keyDef.id]);

              // 星闪 23 种模式动态 RGB 渲染引擎
              const lMode = profile.lighting.mode;
              const palette =
                Array.isArray(profile.lighting.colors) && profile.lighting.colors.length >= 7
                  ? profile.lighting.colors
                  : DEFAULT_SPARKLINK_COLORS;
              const activeSlotColor =
                palette[Math.max(0, Math.min(6, profile.lighting.staticColor ?? 0))] || '#c0df16';
              const secondarySlotColor = palette[3] || '#22d3ee';

              let glowColor = 'transparent';
              let effectIntensity = profile.lighting.brightness / 100;
              const dirSign = profile.lighting.direction === 'ltr' ? -1 : 1;

              if (musicActive) {
                glowColor = musicKeyColors[keyDef.id] || 'transparent';
                effectIntensity = 1;
              } else if (lMode !== -1 && profile.lighting.brightness > 0) {
                if (lMode === 21) {
                  // 自定义单键 RGB
                  glowColor = profile.lighting.perKeyColors[keyDef.id] || 'transparent';
                } else if (lMode === 0) {
                  // 常亮 (支持 7 色槽或幻彩)
                  glowColor = profile.lighting.chroma
                    ? `hsl(${Math.round(animPhase % 360)}, 90%, 58%)`
                    : activeSlotColor;
                } else if (lMode === 7) {
                  // 熠熠生辉（呼吸，支持单色或幻彩）
                  const breath = (Math.sin((animPhase * Math.PI) / 90) + 1) / 2;
                  glowColor = profile.lighting.chroma
                    ? `hsl(${Math.round((animPhase * 0.6) % 360)}, 90%, 58%)`
                    : activeSlotColor;
                  effectIntensity *= 0.14 + breath * 0.86;
                } else if (lMode === 1 || lMode === 5 || lMode === 6 || lMode === 11) {
                  // 波纹荡漾 / 幸运彩虹 / 闪耀彩虹 / 行云流水
                  glowColor = getRainbowColor(keyDef.x, animPhase, profile.lighting.direction);
                } else if (lMode === 2 || lMode === 9 || lMode === 12) {
                  // 潮起潮落 / 波形变换 / 正弦曲线
                  const wave =
                    (Math.sin(
                      (keyDef.x / TOTAL_U_WIDTH) * Math.PI * 2 + (dirSign * animPhase * Math.PI) / 180
                    ) +
                      1) /
                    2;
                  glowColor = lerpColor(activeSlotColor, secondarySlotColor, wave);
                  effectIntensity *= 0.35 + wave * 0.65;
                } else if (lMode === 3 || lMode === 4 || lMode === 13) {
                  // 涟漪轻漾 / 旋转风暴 / 百花齐放 (极坐标/径向)
                  const dx = keyDef.x - TOTAL_U_WIDTH / 2;
                  const dy = keyDef.y - TOTAL_U_HEIGHT / 2;
                  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
                  const dist = Math.hypot(dx, dy);
                  const hue =
                    lMode === 4
                      ? (((angle + dirSign * animPhase) % 360) + 360) % 360
                      : (((dist * 36 + dirSign * animPhase) % 360) + 360) % 360;
                  glowColor = `hsl(${Math.round(hue)}, 90%, 58%)`;
                } else if (lMode === 15) {
                  // 雨落如注（纵向逐列雨滴）
                  const colOffset = (keyDef.col * 47) % 360;
                  const rain =
                    (Math.sin(((keyDef.y * 55 + dirSign * animPhase + colOffset) * Math.PI) / 180) + 1) / 2;
                  glowColor = `hsl(${Math.round((190 + keyDef.col * 12) % 360)}, 88%, 58%)`;
                  effectIntensity *= rain > 0.55 ? (rain - 0.55) / 0.45 : 0.05;
                } else if (lMode === 8 || lMode === 10 || lMode === 14 || lMode === 16) {
                  // 移动窗格 / 移形换影 / 斑斓镶嵌 / 跃动不息
                  const cell = ((keyDef.row * 3 + keyDef.col) * 32 + dirSign * animPhase) % 360;
                  glowColor = `hsl(${Math.round((cell + 360) % 360)}, 88%, 56%)`;
                } else if (lMode >= 17 && lMode <= 20) {
                  // 踏雪无痕(17) / 踏雪寻梅(18) / 镭射穿云(19) / 水波荡漾(20)
                  let fade = pressed ? 1 : reactiveGlow[keyDef.id] ?? 0;
                  if (lMode === 19 && lastTestedKeyId !== null) {
                    const tested = physicalKeys[lastTestedKeyId];
                    if (tested && tested.row === keyDef.row && (reactiveGlow[lastTestedKeyId] ?? 0) > 0.1) {
                      fade = Math.max(fade, (reactiveGlow[lastTestedKeyId] ?? 0) * 0.75);
                    }
                  } else if ((lMode === 18 || lMode === 20) && lastTestedKeyId !== null) {
                    const tested = physicalKeys[lastTestedKeyId];
                    if (tested && (reactiveGlow[lastTestedKeyId] ?? 0) > 0.1) {
                      const d = Math.hypot(tested.x - keyDef.x, tested.y - keyDef.y);
                      if (d < 3.2) {
                        fade = Math.max(fade, (reactiveGlow[lastTestedKeyId] ?? 0) * (1 - d / 3.4));
                      }
                    }
                  }
                  if (fade > 0.02) {
                    glowColor = `hsl(${Math.round((keyDef.x * 22 + animPhase) % 360)}, 90%, 60%)`;
                    effectIntensity *= fade;
                  }
                }
              }

              const glowOpacity = Math.max(0, Math.min(1, effectIntensity));

              return (
                <button
                  key={keyDef.id}
                  type="button"
                  onClick={(e) => {
                    setLastTestedKeyId(null);
                    if (isCalibrating) {
                      markKeyCalibrated(keyDef.id);
                      setLiveTravel(keyDef.id, 3.5);
                      window.setTimeout(() => setLiveTravel(keyDef.id, 0), 180);
                      return;
                    }
                    selectKey(keyDef.id, e.ctrlKey || e.metaKey || e.shiftKey);
                    if (lMode >= 17 && lMode <= 20) {
                      setLastTestedKeyId(keyDef.id);
                      setReactiveGlow((prev) => ({ ...prev, [keyDef.id]: 1 }));
                    }
                  }}
                  style={{
                    left: `${(keyDef.x / TOTAL_U_WIDTH) * 100}%`,
                    top: `${(keyDef.y / TOTAL_U_HEIGHT) * 100}%`,
                    width: `${(keyDef.w / TOTAL_U_WIDTH) * 100}%`,
                    height: `${(keyDef.h / TOTAL_U_HEIGHT) * 100}%`,
                  }}
                  className="absolute p-[2.5px] focus:outline-none group"
                >
                  <div
                    style={{
                      boxShadow: isCalibrating
                        ? isCalibrated
                          ? 'inset 0 -3px 12px rgba(192,223,22,0.7), 0 0 10px rgba(192,223,22,0.4)'
                          : undefined
                        : glowColor !== 'transparent' && glowOpacity > 0.02
                        ? `inset 0 -3px 13px ${glowColor}, 0 0 ${Math.round(11 * glowOpacity)}px ${glowColor}`
                        : undefined,
                      borderColor:
                        !isCalibrating && !isSelected && !pressed && glowColor !== 'transparent' && glowOpacity > 0.15
                          ? glowColor
                          : undefined,
                      transform: pressed ? 'translateY(1.5px) scale(0.97)' : undefined,
                    }}
                    className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[7px] border px-1.5 py-1 text-left transition-all duration-75 ${
                      isCalibrating
                        ? isCalibrated
                          ? 'border-[#c0df16] bg-[#c0df16]/25'
                          : pressed
                          ? 'border-amber-400 bg-amber-400/20'
                          : 'border-white/15 bg-[#1b1b1b]'
                        : isSelected
                        ? 'border-[#c0df16] bg-[#c0df16]/15 ring-1 ring-[#c0df16]/70'
                        : pressed
                        ? 'border-[#c0df16] bg-[#c0df16]/25'
                        : 'border-white/10 bg-[#0a0a0a] hover:border-white/30 hover:bg-[#191919]'
                    }`}
                  >
                    {/* 按压行程填充 */}
                    {travel > 0 && (
                      <div
                        className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#c0df16]/25 transition-all duration-75"
                        style={{ height: `${Math.min(100, (travel / 3.8) * 100)}%` }}
                      />
                    )}

                    {/* RGB 底边微光 */}
                    {glowColor !== 'transparent' && glowOpacity > 0.02 && (
                      <div
                        className="pointer-events-none absolute inset-x-1 bottom-0 h-[3px] rounded-full"
                        style={{ backgroundColor: glowColor, opacity: glowOpacity }}
                      />
                    )}

                    {/* 第一行：键名 + 高级键角标 */}
                    <div className="relative z-10 flex items-start justify-between gap-0.5">
                      <span
                        className={`truncate font-mono font-semibold leading-none ${
                          mappedLabel.length > 4 ? 'text-[9px]' : 'text-[11px]'
                        } ${isSelected ? 'text-[#c0df16]' : 'text-neutral-100'}`}
                      >
                        {mappedLabel}
                      </span>

                      <div className="flex items-center gap-0.5">
                        {isRemapped && (
                          <span
                            title={`已改键 (原键: ${keyDef.label})`}
                            className="h-1.5 w-1.5 rounded-full bg-amber-400"
                          />
                        )}
                        {hasSocd && (
                          <span className="rounded bg-rose-500/35 px-1 text-[8px] font-bold text-rose-200 leading-tight">
                            S
                          </span>
                        )}
                        {hasDks && (
                          <span className="rounded bg-violet-500/35 px-1 text-[8px] font-bold text-violet-200 leading-tight">
                            D
                          </span>
                        )}
                        {hasMt && (
                          <span className="rounded bg-amber-500/35 px-1 text-[8px] font-bold text-amber-200 leading-tight">
                            M
                          </span>
                        )}
                        {hasTgl && (
                          <span className="rounded bg-emerald-500/35 px-1 text-[8px] font-bold text-emerald-200 leading-tight">
                            T
                          </span>
                        )}
                      </div>
                    </div>

                    {/* 第二行：触发行程 + RT / 校准状态标记 */}
                    <div className="relative z-10 flex items-end justify-between">
                      <span className="font-mono text-[9px] leading-none text-neutral-400">
                        {isCalibrating
                          ? isCalibrated
                            ? '已校准'
                            : '待按底'
                          : activeTab === 'keymap'
                          ? profile.keymapFn[keyDef.id]
                            ? `Fn:${profile.keymapFn[keyDef.id]}`
                            : ''
                          : `${effectiveActuation.toFixed(2)}`}
                      </span>
                      {isCalibrating ? (
                        isCalibrated && (
                          <span className="rounded bg-[#c0df16] px-1 font-mono text-[8px] font-bold text-black leading-tight">
                            ✓
                          </span>
                        )
                      ) : (
                        mag.rtEnabled &&
                        activeTab !== 'keymap' && (
                          <span className="rounded bg-[#c0df16]/25 px-1 font-mono text-[8px] font-bold text-[#c0df16] leading-tight">
                            RT
                          </span>
                        )
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
