import React, { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Flame,
  Gauge,
  Globe,
  Link2,
  Link2Off,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import {
  DEFAULT_MAGNETIC_CONFIG,
  KEY_BY_ID,
  SPARKLINK_AXIS_LIST,
} from '../../devices/flash75HePro';
import { useKeyboardStore } from '../../store/useKeyboardStore';
import { KeyTouchMode } from '../../types/keyboard';

export const MagneticPanel: React.FC = () => {
  const {
    profiles,
    activeProfileIndex,
    selectedKeyIds,
    liveTravelMm,
    isCalibrating,
    calibratedKeyIds,
    calibrationElapsedSec,
    updateGlobalMagnetic,
    updateSelectedMagnetic,
    setSelectedAxis,
    applyMagneticPreset,
    startCalibration,
    finishCalibration,
    clearCalibrationData,
  } = useKeyboardStore();

  const profile = profiles[activeProfileIndex];
  const globalCfg = profile.globalMagnetic;
  const primaryId = selectedKeyIds[0] ?? 32;
  const primaryKey = KEY_BY_ID.get(primaryId);
  const cfg = profile.magnetic[primaryId] ?? DEFAULT_MAGNETIC_CONFIG;
  const travel = liveTravelMm[primaryId] ?? 0;

  const [rtLinked, setRtLinked] = useState(true);
  const step = profile.performance.highPrecisionMode ? 0.001 : 0.05;
  const fineStep = profile.performance.highPrecisionMode ? 0.001 : 0.01;

  const clamp = (val: number, min: number, max: number) =>
    Number(Math.min(max, Math.max(min, val)).toFixed(3));

  const handleTouchModeSwitch = (mode: KeyTouchMode) => {
    updateSelectedMagnetic({ touchMode: mode, rtEnabled: mode === 'rt' });
  };

  const handleRtPressChange = (val: number) => {
    const v = clamp(val, 0.001, 2.0);
    updateSelectedMagnetic(rtLinked ? { rtPress: v, rtRelease: v } : { rtPress: v });
  };

  const handleRtReleaseChange = (val: number) => {
    const v = clamp(val, 0.001, 2.0);
    updateSelectedMagnetic(rtLinked ? { rtPress: v, rtRelease: v } : { rtRelease: v });
  };

  const activeAxis =
    SPARKLINK_AXIS_LIST.find((a) => a.id === cfg.axisId) ?? SPARKLINK_AXIS_LIST[0];

  const effectiveActuation = cfg.touchMode === 'global' ? globalCfg.actuation : cfg.actuation;
  const effectiveTopDz = cfg.touchMode === 'global' ? globalCfg.pressDead : cfg.topDeadzone;
  const effectiveBotDz = cfg.touchMode === 'global' ? globalCfg.releaseDead : cfg.bottomDeadzone;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* 左侧主控制区 */}
      <div className="space-y-4 lg:col-span-8">
        {/* 星闪官方三态触发模式切换 + 快捷预设 */}
        <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-neutral-400">
              当前目标：
              <strong className="ml-1 text-[#c0df16]">
                {selectedKeyIds.length === 1
                  ? `${primaryKey?.label ?? ''} 键`
                  : `${selectedKeyIds.length} 个选中按键`}
              </strong>
              <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-neutral-300">
                {cfg.touchMode === 'global'
                  ? '全局触发 (Mode 0)'
                  : cfg.touchMode === 'single'
                  ? '单键触发 (Mode 1)'
                  : 'RT 快速触发 (Mode 2)'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => applyMagneticPreset('fps')}
                className="flex items-center gap-1 rounded-lg border border-[#c0df16]/50 bg-[#c0df16]/15 px-2.5 py-1 text-xs font-medium text-[#c0df16] hover:bg-[#c0df16]/25 transition"
              >
                <Flame className="h-3.5 w-3.5" />
                FPS 急停
              </button>
              <button
                onClick={() => applyMagneticPreset('ultra')}
                className="flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-xs font-medium text-rose-200 hover:bg-rose-500/25 transition"
              >
                <Zap className="h-3.5 w-3.5" />
                0.001mm 极限
              </button>
              <button
                onClick={() => applyMagneticPreset('office')}
                className="rounded-lg border border-white/15 bg-[#262626] px-2.5 py-1 text-xs text-neutral-300 hover:text-white transition"
              >
                办公 2.0mm
              </button>
            </div>
          </div>

          {/* 星闪三模式选择器 */}
          <div className="grid grid-cols-3 gap-2">
            {[
              {
                id: 'global' as KeyTouchMode,
                title: '全局触发',
                sub: '跟随全局行程 (KB2_CMD_DB)',
                icon: Globe,
              },
              {
                id: 'single' as KeyTouchMode,
                title: '单键触发',
                sub: '独立行程与死区 (Layout_DB0)',
                icon: Target,
              },
              {
                id: 'rt' as KeyTouchMode,
                title: 'RT 快速触发',
                sub: '动态按下/抬起重置 (RTP/RTR)',
                icon: Sparkles,
              },
            ].map((item) => {
              const Icon = item.icon;
              const active = cfg.touchMode === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTouchModeSwitch(item.id)}
                  className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition ${
                    active
                      ? 'border-[#c0df16] bg-[#c0df16]/15 text-[#c0df16] shadow-vgn-glow-sm'
                      : 'border-white/10 bg-[#222222] text-neutral-300 hover:border-white/25'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{item.title}</div>
                    <div className="text-[10px] text-neutral-400 truncate">{item.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 模式 A：全局触发面板 */}
        {cfg.touchMode === 'global' && (
          <div className="space-y-3.5 rounded-xl border border-white/10 bg-[#1a1a1a] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Globe className="h-4 w-4 text-[#c0df16]" />
                  全局触发行程 (Global Actuation)
                </h3>
                <p className="text-xs text-neutral-400">
                  对所有处于「全局触发」模式的按键统一生效，直接写入星闪全局寄存器
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => updateGlobalMagnetic({ actuation: clamp(globalCfg.actuation - fineStep, 0.1, 3.8) })}
                  className="rounded border border-white/15 bg-[#222222] px-2 py-1 font-mono text-xs text-neutral-300 hover:border-[#c0df16]"
                >
                  -{fineStep}
                </button>
                <input
                  type="number"
                  min={0.1}
                  max={3.8}
                  step={step}
                  value={Number(globalCfg.actuation.toFixed(3))}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v)) updateGlobalMagnetic({ actuation: clamp(v, 0.1, 3.8) });
                  }}
                  className="w-24 rounded-lg border border-[#c0df16]/50 bg-[#222222] px-2.5 py-1 text-right font-mono text-sm font-semibold text-[#c0df16] focus:outline-none"
                />
                <button
                  onClick={() => updateGlobalMagnetic({ actuation: clamp(globalCfg.actuation + fineStep, 0.1, 3.8) })}
                  className="rounded border border-white/15 bg-[#222222] px-2 py-1 font-mono text-xs text-neutral-300 hover:border-[#c0df16]"
                >
                  +{fineStep}
                </button>
                <span className="font-mono text-xs text-neutral-400">mm</span>
              </div>
            </div>

            <input
              type="range"
              min={0.1}
              max={3.8}
              step={step}
              value={globalCfg.actuation}
              onChange={(e) => updateGlobalMagnetic({ actuation: parseFloat(e.target.value) })}
              className="driver-slider w-full"
            />

            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
              <div className="rounded-lg border border-white/10 bg-[#222222] p-3">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-neutral-300">全局按下死区 (Press Deadzone)</span>
                  <span className="font-mono text-amber-300">{globalCfg.pressDead.toFixed(3)} mm</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.5}
                  step={0.005}
                  value={globalCfg.pressDead}
                  onChange={(e) => updateGlobalMagnetic({ pressDead: parseFloat(e.target.value) })}
                  className="driver-slider w-full"
                />
              </div>

              <div className="rounded-lg border border-white/10 bg-[#222222] p-3">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-neutral-300">全局抬起死区 (Release Deadzone)</span>
                  <span className="font-mono text-amber-300">{globalCfg.releaseDead.toFixed(3)} mm</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.5}
                  step={0.005}
                  value={globalCfg.releaseDead}
                  onChange={(e) => updateGlobalMagnetic({ releaseDead: parseFloat(e.target.value) })}
                  className="driver-slider w-full"
                />
              </div>
            </div>
          </div>
        )}

        {/* 模式 B / C：单键触发 & RT 快速触发面板 */}
        {(cfg.touchMode === 'single' || cfg.touchMode === 'rt') && (
          <>
            {/* 首次触发行程 */}
            <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Gauge className="h-4 w-4 text-[#c0df16]" />
                    {cfg.touchMode === 'rt' ? '首次触发行程 (Initial Actuation)' : '单键触发行程 (Single Travel)'}
                  </h3>
                  <p className="text-xs text-neutral-400">
                    支持 0.100mm – 3.800mm（当前精度步进 {step}mm）
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => updateSelectedMagnetic({ actuation: clamp(cfg.actuation - fineStep, 0.1, 3.8) })}
                    className="rounded border border-white/15 bg-[#222222] px-2 py-1 font-mono text-xs text-neutral-300 hover:border-[#c0df16]"
                  >
                    -{fineStep}
                  </button>
                  <input
                    type="number"
                    min={0.1}
                    max={3.8}
                    step={step}
                    value={Number(cfg.actuation.toFixed(3))}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v)) updateSelectedMagnetic({ actuation: clamp(v, 0.1, 3.8) });
                    }}
                    className="w-24 rounded-lg border border-[#c0df16]/50 bg-[#222222] px-2.5 py-1 text-right font-mono text-sm font-semibold text-[#c0df16] focus:outline-none"
                  />
                  <button
                    onClick={() => updateSelectedMagnetic({ actuation: clamp(cfg.actuation + fineStep, 0.1, 3.8) })}
                    className="rounded border border-white/15 bg-[#222222] px-2 py-1 font-mono text-xs text-neutral-300 hover:border-[#c0df16]"
                  >
                    +{fineStep}
                  </button>
                  <span className="font-mono text-xs text-neutral-400">mm</span>
                </div>
              </div>

              <input
                type="range"
                min={0.1}
                max={3.8}
                step={step}
                value={cfg.actuation}
                onChange={(e) => updateSelectedMagnetic({ actuation: parseFloat(e.target.value) })}
                className="driver-slider w-full"
              />
            </div>

            {/* RT 灵敏度面板（仅 RT 模式展示） */}
            {cfg.touchMode === 'rt' && (
              <div className="rounded-xl border border-[#c0df16]/35 bg-[#1a1a1a] p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                      <Sparkles className="h-4 w-4 text-[#c0df16]" />
                      星闪 RT 快速触发灵敏度 (Layout_RTP / Layout_RTR)
                    </h3>
                    <p className="text-xs text-neutral-400">
                      按下达到 RT 按下灵敏度立即触发，抬起达到 RT 抬起灵敏度瞬间断触
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRtLinked(!rtLinked)}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                      rtLinked
                        ? 'bg-[#c0df16] text-black'
                        : 'border border-white/15 bg-[#222222] text-neutral-300'
                    }`}
                  >
                    {rtLinked ? <Link2 className="h-3.5 w-3.5" /> : <Link2Off className="h-3.5 w-3.5" />}
                    {rtLinked ? '按下/抬起同步' : '独立调节'}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-white/10 bg-[#222222] p-3">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="text-neutral-300">RT 按下触发灵敏度</span>
                      <span className="font-mono font-bold text-[#c0df16]">
                        {cfg.rtPress.toFixed(3)} mm
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.001}
                      max={2.0}
                      step={step}
                      value={cfg.rtPress}
                      onChange={(e) => handleRtPressChange(parseFloat(e.target.value))}
                      className="driver-slider w-full"
                    />
                  </div>

                  <div className="rounded-lg border border-white/10 bg-[#222222] p-3">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="text-neutral-300">RT 抬起重置灵敏度</span>
                      <span className="font-mono font-bold text-violet-300">
                        {cfg.rtRelease.toFixed(3)} mm
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.001}
                      max={2.0}
                      step={step}
                      value={cfg.rtRelease}
                      onChange={(e) => handleRtReleaseChange(parseFloat(e.target.value))}
                      className="driver-slider w-full"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 单键死区 */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-3.5">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-neutral-200">单键按下死区 (Layout_DP)</span>
                  <span className="font-mono text-amber-300">{cfg.topDeadzone.toFixed(3)} mm</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.5}
                  step={0.005}
                  value={cfg.topDeadzone}
                  onChange={(e) => updateSelectedMagnetic({ topDeadzone: parseFloat(e.target.value) })}
                  className="driver-slider w-full"
                />
              </div>

              <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-3.5">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-neutral-200">单键抬起死区 (Layout_DR)</span>
                  <span className="font-mono text-amber-300">{cfg.bottomDeadzone.toFixed(3)} mm</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.5}
                  step={0.005}
                  value={cfg.bottomDeadzone}
                  onChange={(e) => updateSelectedMagnetic({ bottomDeadzone: parseFloat(e.target.value) })}
                  className="driver-slider w-full"
                />
              </div>
            </div>
          </>
        )}

        {/* 星闪顶部 0 死区开关 + 磁轴轴体匹配 */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#1a1a1a] px-4 py-3 text-xs">
            <div>
              <div className="font-semibold text-white">顶部 0 死区极限模式</div>
              <div className="mt-0.5 text-[11px] text-neutral-400">
                ORDER_TYPE_TOP_DEAD_SWITCH · 解除顶部防误触保护
              </div>
            </div>
            <input
              type="checkbox"
              checked={globalCfg.topDeadSwitch}
              onChange={(e) => updateGlobalMagnetic({ topDeadSwitch: e.target.checked })}
              className="h-4 w-4 accent-[#c0df16]"
            />
          </label>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#1a1a1a] px-4 py-3 text-xs">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-semibold text-white">
                <Cpu className="h-3.5 w-3.5 text-[#c0df16]" />
                磁轴轴体曲线 (Layout_AXIS)
              </div>
              <div className="mt-0.5 truncate text-[11px] text-neutral-400">{activeAxis.desc}</div>
            </div>
            <select
              value={cfg.axisId}
              onChange={(e) => setSelectedAxis(Number(e.target.value))}
              className="shrink-0 rounded-lg border border-white/15 bg-[#222222] px-2.5 py-1.5 text-xs text-[#c0df16] focus:outline-none"
            >
              {SPARKLINK_AXIS_LIST.map((axis) => (
                <option key={axis.id} value={axis.id}>
                  {axis.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 右侧：磁轴行程剖面预览 + 星闪两段式霍尔校准 */}
      <div className="flex flex-col justify-between gap-4 lg:col-span-4">
        <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-4">
          <div className="mb-1 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">磁轴行程剖面预览</h3>
            <span className="font-mono text-[10px] text-neutral-400">
              {activeAxis.totalTravelMm.toFixed(1)}mm 总行程
            </span>
          </div>
          <p className="mb-4 text-xs text-neutral-400">
            敲击实体键盘「{primaryKey?.label}」或拖动上方行程条实时观测
          </p>

          <div className="relative mx-auto h-52 w-40 rounded-xl border border-white/15 bg-[#101010] p-2 overflow-hidden">
            {/* 顶部死区 */}
            <div
              className="absolute inset-x-0 top-0 bg-amber-500/20 border-b border-amber-400/50"
              style={{ height: `${(effectiveTopDz / 3.8) * 100}%` }}
            />
            {/* 底部死区 */}
            <div
              className="absolute inset-x-0 bottom-0 bg-amber-500/20 border-t border-amber-400/50"
              style={{ height: `${(effectiveBotDz / 3.8) * 100}%` }}
            />
            {/* 触发点标线 */}
            <div
              className="absolute inset-x-0 border-t-2 border-dashed border-[#c0df16] z-10"
              style={{ top: `${(effectiveActuation / 3.8) * 100}%` }}
            >
              <span className="absolute right-1 -top-4 rounded bg-[#c0df16]/25 px-1 font-mono text-[10px] text-[#c0df16]">
                触发 {effectiveActuation.toFixed(2)}mm
              </span>
            </div>
            {/* RT 灵敏区间提示 */}
            {cfg.touchMode === 'rt' && (
              <div
                className="absolute inset-x-0 bg-violet-500/15 border-b border-violet-400/40"
                style={{
                  top: `${(effectiveActuation / 3.8) * 100}%`,
                  height: `${Math.min(40, (cfg.rtPress / 3.8) * 100)}%`,
                }}
              />
            )}
            {/* 当前按压深度 */}
            <div
              className={`absolute inset-x-2 top-0 rounded-b-lg transition-all duration-75 ${
                travel >= effectiveActuation
                  ? 'bg-[#c0df16]/35 border-b-2 border-[#c0df16]'
                  : 'bg-white/15 border-b-2 border-white/50'
              }`}
              style={{ height: `${(travel / 3.8) * 100}%` }}
            />

            <div className="relative z-20 flex h-full flex-col items-center justify-center pointer-events-none">
              <span className="font-mono text-2xl font-bold text-white">
                {primaryKey?.label}
              </span>
              <span className="mt-1 font-mono text-xs text-neutral-300">
                {travel.toFixed(2)} / 3.80mm
              </span>
            </div>
          </div>
        </div>

        {/* 星闪官方霍尔传感器校准工作台 */}
        <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ShieldAlert className="h-4 w-4 text-[#c0df16]" />
              星闪霍尔按键校准
            </div>
            <span className="font-mono text-xs text-[#c0df16]">
              {calibratedKeyIds.length} / 81
              {isCalibrating ? ` · ${calibrationElapsedSec}s` : ''}
            </span>
          </div>

          {/* 校准进度条 */}
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#c0df16] transition-all duration-200"
              style={{ width: `${Math.round((calibratedKeyIds.length / 81) * 100)}%` }}
            />
          </div>

          <p className="text-[11px] text-neutral-400 leading-relaxed">
            {isCalibrating
              ? '1. 逐个将需校准的按键完全按到底（行程 >3.0mm 键帽变绿即达标）\n2. 全部按完后点击下方「完成校准并保存」写入板载闪存。'
              : '更换磁轴或 0.001mm 触发出现微漂时，点击开始校准，按官方星闪流程逐键按到底部重定标。'}
          </p>

          <div className="flex flex-col gap-2">
            {!isCalibrating ? (
              <button
                onClick={() => startCalibration()}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#c0df16] py-2 text-xs font-bold text-black hover:bg-[#d2f028] transition shadow-vgn-glow-sm"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                开始校准 (0x0C · RM6X21 监测)
              </button>
            ) : (
              <button
                onClick={() => finishCalibration()}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#c0df16] py-2 text-xs font-bold text-black hover:bg-[#d2f028] transition shadow-vgn-glow-sm"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                完成校准并保存 (0x0D)
              </button>
            )}

            <button
              onClick={() => clearCalibrationData()}
              disabled={isCalibrating}
              className="w-full rounded-lg border border-white/15 bg-[#222222] py-1.5 text-[11px] text-neutral-400 hover:border-rose-500/40 hover:text-rose-300 disabled:opacity-40 transition"
            >
              清除板载校准数据 (0x04)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
