import React from 'react';
import { AlertTriangle, Cpu, Gauge, Laptop, Lock, RotateCcw } from 'lucide-react';
import { useKeyboardStore } from '../../store/useKeyboardStore';
import { PollingRate } from '../../types/keyboard';

const POLLING_RATES: { rate: PollingRate; latency: string; tag?: string }[] = [
  { rate: 1000, latency: '1.000 ms' },
  { rate: 2000, latency: '0.500 ms' },
  { rate: 4000, latency: '0.250 ms' },
  { rate: 8000, latency: '0.125 ms', tag: '赛事推荐' },
];

export const PerformancePanel: React.FC = () => {
  const { profiles, activeProfileIndex, updatePerformance, factoryReset } = useKeyboardStore();
  const perf = profiles[activeProfileIndex].performance;

  const handleReset = () => {
    if (window.confirm('确认恢复全部 4 组板载配置至出厂默认值吗？')) {
      factoryReset();
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* 回报率 */}
      <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-4 lg:col-span-7">
        <h3 className="mb-1 flex items-center gap-2 text-sm font-semibold text-white">
          <Gauge className="h-4 w-4 text-[#c0df16]" />
          USB 轮询率 (Polling Rate)
        </h3>
        <p className="mb-3 text-xs text-neutral-400">
          VGN 闪电75 HE Pro 原生支持最高 8000Hz 有线轮询率，理论扫描延迟低至 0.125ms
        </p>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {POLLING_RATES.map((item) => (
            <button
              key={item.rate}
              onClick={() => updatePerformance({ pollingRate: item.rate })}
              className={`relative rounded-xl border p-3 text-left transition ${
                perf.pollingRate === item.rate
                  ? 'border-[#c0df16] bg-[#c0df16]/15 text-[#c0df16] shadow-vgn-glow-sm'
                  : 'border-white/10 bg-[#222222] text-neutral-300 hover:border-white/15'
              }`}
            >
              {item.tag && (
                <span className="absolute right-2 top-2 rounded bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-bold text-rose-300">
                  {item.tag}
                </span>
              )}
              <div className="font-mono text-base font-bold">{item.rate}Hz</div>
              <div className="mt-1 font-mono text-[11px] text-neutral-400">{item.latency}</div>
            </button>
          ))}
        </div>

        {/* 赛事级精度与系统模式 */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#222222] px-3.5 py-3 text-xs">
            <div>
              <div className="flex items-center gap-1.5 font-semibold text-white">
                <Cpu className="h-3.5 w-3.5 text-violet-400" />
                0.001mm 赛事精度模式
              </div>
              <div className="mt-0.5 text-[11px] text-neutral-400">
                开启后行程与 RT 支持 0.001mm 精细步进
              </div>
            </div>
            <input
              type="checkbox"
              checked={perf.highPrecisionMode}
              onChange={(e) => updatePerformance({ highPrecisionMode: e.target.checked })}
              className="h-4 w-4 accent-[#c0df16]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#222222] px-3.5 py-3 text-xs">
            <div>
              <div className="flex items-center gap-1.5 font-semibold text-white">
                <Lock className="h-3.5 w-3.5 text-amber-400" />
                锁定 Windows 键
              </div>
              <div className="mt-0.5 text-[11px] text-neutral-400">防止 FPS 游戏激战时误触切出桌面</div>
            </div>
            <input
              type="checkbox"
              checked={perf.winLock}
              onChange={(e) => updatePerformance({ winLock: e.target.checked })}
              className="h-4 w-4 accent-[#c0df16]"
            />
          </label>
        </div>
      </div>

      {/* 系统适配与恢复出厂 */}
      <div className="space-y-4 lg:col-span-5">
        <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-4">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
            <Laptop className="h-4 w-4 text-emerald-400" />
            系统布局与休眠
          </h3>
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              {(['win', 'mac'] as const).map((os) => (
                <button
                  key={os}
                  onClick={() => updatePerformance({ osMode: os })}
                  className={`rounded-lg border py-2 font-semibold transition ${
                    perf.osMode === os
                      ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                      : 'border-white/10 bg-[#222222] text-neutral-400 hover:text-white'
                  }`}
                >
                  {os === 'win' ? 'Windows 模式' : 'macOS 模式'}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#222222] px-3 py-2">
              <span className="text-neutral-300">无操作灯光休眠</span>
              <select
                value={perf.sleepMinutes}
                onChange={(e) => updatePerformance({ sleepMinutes: Number(e.target.value) })}
                className="rounded border border-white/15 bg-[#0e0e0e] px-2 py-1 text-[#c0df16]"
              >
                <option value={0}>永不休眠</option>
                <option value={3}>3 分钟</option>
                <option value={5}>5 分钟</option>
                <option value={10}>10 分钟</option>
                <option value={30}>30 分钟</option>
              </select>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-rose-300">
            <AlertTriangle className="h-4 w-4" />
            恢复出厂设置
          </div>
          <p className="mb-3 text-xs text-neutral-400">
            将清除全部 4 组板载配置的磁轴参数、SOCD、改键与自定义灯效并重置为出厂默认状态。
          </p>
          <button
            onClick={handleReset}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重置键盘全部配置
          </button>
        </div>
      </div>
    </div>
  );
};
