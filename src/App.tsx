import React, { useEffect, useRef } from 'react';
import {
  AlertCircle,
  Cpu,
  Download,
  Gauge,
  Keyboard,
  Layers,
  PlaySquare,
  Sparkles,
  Terminal,
  Upload,
} from 'lucide-react';
import { TopBar } from './components/TopBar';
import { KeyboardCanvas } from './components/KeyboardCanvas';
import { ProtocolDebugger } from './components/ProtocolDebugger';
import { MagneticPanel } from './components/panels/MagneticPanel';
import { AdvancedKeyPanel } from './components/panels/AdvancedKeyPanel';
import { KeymapPanel } from './components/panels/KeymapPanel';
import { LightingPanel } from './components/panels/LightingPanel';
import { MacroPanel } from './components/panels/MacroPanel';
import { PerformancePanel } from './components/panels/PerformancePanel';
import { useKeyboardStore } from './store/useKeyboardStore';
import { DriverTab } from './types/keyboard';

const NAV_ITEMS: {
  id: DriverTab;
  label: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'magnetic', label: '磁轴设置', sub: '行程 / RT', icon: Gauge },
  { id: 'advanced', label: '高级按键', sub: 'SOCD / DKS', icon: Layers },
  { id: 'keymap', label: '按键设置', sub: '改键 / Fn', icon: Keyboard },
  { id: 'lighting', label: '灯光设置', sub: 'RGB 灯效', icon: Sparkles },
  { id: 'macro', label: '宏管理', sub: '录制 / 序列', icon: PlaySquare },
  { id: 'performance', label: '设备设置', sub: '8K / 系统', icon: Cpu },
];

export default function App() {
  const {
    activeTab,
    setActiveTab,
    connectionMode,
    connectionError,
    connectMock,
    debuggerOpen,
    setDebuggerOpen,
    activeProfileIndex,
    exportCurrentProfileJson,
    importProfileJson,
  } = useKeyboardStore();

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (connectionMode === 'disconnected') {
      connectMock();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleExport = () => {
    const content = exportCurrentProfileJson();
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vgn-flash75-he-pro-profile-${activeProfileIndex + 1}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importProfileJson(text);
    alert(res.message);
    e.target.value = '';
  };

  return (
    <div className="flex min-h-screen bg-black text-white">
      {/* VGN HUB 左侧垂直导航栏 */}
      <aside className="sticky top-0 z-30 flex h-screen w-[76px] shrink-0 flex-col justify-between border-r border-white/10 bg-[#111111] px-2.5 py-4 lg:w-[208px] lg:px-3.5">
        <div className="space-y-6">
          {/* VGN HUB Brand Logo */}
          <div className="flex items-center justify-center gap-2.5 px-1 lg:justify-start">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#c0df16] font-mono text-sm font-black tracking-tighter text-black shadow-vgn-glow-sm">
              VGN
            </div>
            <div className="hidden lg:block">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-extrabold tracking-wide text-white">VGN HUB</span>
                <span className="rounded bg-white/10 px-1 py-0.5 font-mono text-[9px] text-[#c0df16]">
                  WEB
                </span>
              </div>
              <div className="text-[10px] text-neutral-500">FLASH 75 HE PRO</div>
            </div>
          </div>

          {/* 导航菜单 */}
          <nav className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  title={item.label}
                  className={`group flex w-full items-center justify-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-all lg:justify-start lg:px-3.5 ${
                    active
                      ? 'bg-[#c0df16] text-black font-bold shadow-vgn-glow-sm'
                      : 'text-neutral-400 hover:bg-white/[0.07] hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${
                      active ? 'text-black' : 'text-neutral-400 group-hover:text-white'
                    }`}
                  />
                  <div className="hidden min-w-0 lg:block">
                    <div className="truncate text-[13px] leading-tight">{item.label}</div>
                    <div
                      className={`truncate text-[10px] leading-tight mt-0.5 ${
                        active ? 'text-black/70 font-medium' : 'text-neutral-500'
                      }`}
                    >
                      {item.sub}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* 底部工具按钮 */}
        <div className="space-y-1.5 border-t border-white/10 pt-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleImportFile}
          />
          <div className="grid grid-cols-1 gap-1.5 lg:grid-cols-2">
            <button
              onClick={() => fileInputRef.current?.click()}
              title="导入配置 JSON"
              className="flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#1a1a1a] py-2 text-[11px] text-neutral-300 hover:border-white/25 hover:text-white transition"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">导入</span>
            </button>
            <button
              onClick={handleExport}
              title="导出当前配置 JSON"
              className="flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#1a1a1a] py-2 text-[11px] text-neutral-300 hover:border-white/25 hover:text-white transition"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">导出</span>
            </button>
          </div>
          <button
            onClick={() => setDebuggerOpen(!debuggerOpen)}
            title="HID 协议诊断台"
            className={`flex w-full items-center justify-center gap-2 rounded-lg border py-2 text-[11px] font-medium transition lg:justify-start lg:px-3 ${
              debuggerOpen
                ? 'border-[#c0df16]/60 bg-[#c0df16]/15 text-[#c0df16]'
                : 'border-white/10 bg-[#1a1a1a] text-neutral-400 hover:border-white/25 hover:text-white'
            }`}
          >
            <Terminal className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden lg:inline">HID 协议诊断台</span>
          </button>
        </div>
      </aside>

      {/* 右侧主工作区 */}
      <div className={`flex min-w-0 flex-1 flex-col ${debuggerOpen ? 'pb-60' : 'pb-8'}`}>
        <TopBar />

        <main className="mx-auto w-full max-w-[1360px] flex-1 space-y-4 px-4 pt-4 lg:px-6">
          {connectionError && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{connectionError}</span>
            </div>
          )}

          {/* 上半区：81键闪电75 HE Pro 键盘预览 */}
          <KeyboardCanvas />

          {/* 下半区：当前功能面板 */}
          <section className="rounded-2xl border border-white/10 bg-[#141414] p-4 lg:p-5">
            {activeTab === 'magnetic' && <MagneticPanel />}
            {activeTab === 'advanced' && <AdvancedKeyPanel />}
            {activeTab === 'keymap' && <KeymapPanel />}
            {activeTab === 'lighting' && <LightingPanel />}
            {activeTab === 'macro' && <MacroPanel />}
            {activeTab === 'performance' && <PerformancePanel />}
          </section>
        </main>
      </div>

      <ProtocolDebugger />
    </div>
  );
}
