import React from 'react';
import { Cpu, Plug, PlugZap, Unplug, Usb } from 'lucide-react';
import { useKeyboardStore } from '../store/useKeyboardStore';
import { WebHidTransport } from '../hid/transport';

export const TopBar: React.FC = () => {
  const {
    connectionMode,
    deviceInfo,
    profiles,
    activeProfileIndex,
    connectWebHid,
    connectMock,
    disconnect,
    switchProfile,
  } = useKeyboardStore();

  const hidSupported = WebHidTransport.isSupported();
  const activeProfile = profiles[activeProfileIndex];

  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-black/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-6">
        {/* 左侧设备状态胶囊 */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-[#171717] px-3 py-1.5">
            <span
              className={`h-2 w-2 rounded-full ${
                connectionMode === 'webhid'
                  ? 'bg-[#c0df16] shadow-vgn-glow-sm'
                  : connectionMode === 'mock'
                  ? 'bg-emerald-400'
                  : 'bg-neutral-600'
              }`}
            />
            <span className="text-xs font-semibold text-white">
              {deviceInfo ? deviceInfo.productName : 'VGN 闪电75 HE Pro'}
            </span>
            <span className="hidden sm:inline rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-[#c0df16]">
              {activeProfile.performance.pollingRate}Hz
            </span>
          </div>

          {deviceInfo && (
            <span className="hidden xl:inline font-mono text-[11px] text-neutral-500">
              VID 0x{deviceInfo.vendorId.toString(16).padStart(4, '0')} · PID 0x
              {deviceInfo.productId.toString(16).padStart(4, '0')}
            </span>
          )}
        </div>

        {/* 中间板载配置 Profile 切换 */}
        <div className="flex items-center gap-1 rounded-full border border-white/10 bg-[#151515] p-1">
          {profiles.map((p, idx) => {
            const active = activeProfileIndex === idx;
            return (
              <button
                key={p.id}
                onClick={() => switchProfile(idx)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  active
                    ? 'bg-[#c0df16] text-black font-bold shadow-vgn-glow-sm'
                    : 'text-neutral-400 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                配置 {idx + 1}
              </button>
            );
          })}
        </div>

        {/* 右侧连接控制 */}
        <div className="flex items-center gap-2">
          {connectionMode === 'disconnected' ? (
            <>
              <button
                onClick={() => connectWebHid(false)}
                disabled={!hidSupported}
                title={hidSupported ? '通过 Chrome/Edge WebHID 连接有线键盘' : '当前浏览器不支持 WebHID'}
                className="flex items-center gap-1.5 rounded-full bg-[#c0df16] px-4 py-1.5 text-xs font-bold text-black hover:bg-[#d2f028] disabled:opacity-40 transition shadow-vgn-glow-sm"
              >
                <Usb className="h-3.5 w-3.5" />
                连接实体键盘
              </button>
              <button
                onClick={() => connectMock()}
                className="flex items-center gap-1.5 rounded-full border border-white/15 bg-[#1a1a1a] px-3 py-1.5 text-xs font-medium text-neutral-300 hover:border-white/30 hover:text-white transition"
              >
                <Cpu className="h-3.5 w-3.5" />
                演示模式
              </button>
            </>
          ) : (
            <>
              {connectionMode === 'mock' && (
                <button
                  onClick={() => connectWebHid(false)}
                  disabled={!hidSupported}
                  className="flex items-center gap-1.5 rounded-full bg-[#c0df16] px-4 py-1.5 text-xs font-bold text-black hover:bg-[#d2f028] disabled:opacity-40 transition shadow-vgn-glow-sm"
                >
                  <Usb className="h-3.5 w-3.5" />
                  连接实体键盘
                </button>
              )}
              <span
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border ${
                  connectionMode === 'webhid'
                    ? 'border-[#c0df16]/50 bg-[#c0df16]/15 text-[#c0df16]'
                    : 'border-white/15 bg-[#1a1a1a] text-neutral-300'
                }`}
              >
                {connectionMode === 'webhid' ? (
                  <PlugZap className="h-3.5 w-3.5" />
                ) : (
                  <Plug className="h-3.5 w-3.5 text-emerald-400" />
                )}
                {connectionMode === 'webhid' ? 'WebHID 已连接' : '演示模式'}
              </span>
              <button
                onClick={() => disconnect()}
                title="断开连接"
                className="flex items-center gap-1 rounded-full border border-white/15 bg-[#1a1a1a] px-3 py-1.5 text-xs text-neutral-400 hover:border-rose-500/50 hover:text-rose-300 transition"
              >
                <Unplug className="h-3.5 w-3.5" />
                断开
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
