import React, { useState } from 'react';
import { Send, Terminal, Trash2, X } from 'lucide-react';
import { useKeyboardStore } from '../store/useKeyboardStore';

export const ProtocolDebugger: React.FC = () => {
  const { debuggerOpen, setDebuggerOpen, logs, clearLogs, sendRawHex, deviceInfo } =
    useKeyboardStore();
  const [rawHex, setRawHex] = useState('5C 06 01 97 01 02 03 04 FF FF');
  const [reportIdHex, setReportIdHex] = useState('00');

  if (!debuggerOpen) return null;

  const handleSend = () => {
    const rid = parseInt(reportIdHex, 16);
    sendRawHex(rawHex, Number.isNaN(rid) ? 0 : rid);
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/15 bg-[#0e0e0e]/95 backdrop-blur-lg shadow-2xl">
      <div className="mx-auto max-w-[1440px] px-4 py-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-violet-400" />
            <span className="text-xs font-semibold text-white">
              WebHID 协议诊断与报文收发台
            </span>
            {deviceInfo && (
              <span className="rounded bg-[#262626] px-2 py-0.5 font-mono text-[11px] text-neutral-400">
                UsagePage 0x{deviceInfo.usagePage.toString(16)} · Usage 0x
                {deviceInfo.usage.toString(16)} · {deviceInfo.reportSize}B
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-neutral-400">ReportID 0x</span>
              <input
                value={reportIdHex}
                onChange={(e) => setReportIdHex(e.target.value)}
                className="w-10 rounded border border-white/15 bg-[#222222] px-1.5 py-1 font-mono text-xs text-[#c0df16] focus:border-[#c0df16] focus:outline-none"
              />
              <input
                value={rawHex}
                onChange={(e) => setRawHex(e.target.value)}
                placeholder="输入十六进制报文，如 AA 55 01 00"
                className="w-60 sm:w-80 rounded border border-white/15 bg-[#222222] px-2 py-1 font-mono text-xs text-white focus:border-[#c0df16] focus:outline-none"
              />
              <button
                onClick={handleSend}
                className="flex items-center gap-1 rounded bg-violet-500 px-2.5 py-1 text-xs font-medium text-white hover:bg-violet-400 transition"
              >
                <Send className="h-3 w-3" />
                发送
              </button>
            </div>
            <button
              onClick={clearLogs}
              title="清空日志"
              className="rounded border border-white/15 p-1 text-neutral-400 hover:text-white transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setDebuggerOpen(false)}
              title="收起诊断台"
              className="rounded border border-white/15 p-1 text-neutral-400 hover:text-white transition"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="h-44 overflow-y-auto rounded-lg border border-white/10 bg-black/60 p-2 font-mono text-[11px]">
          {logs.length === 0 ? (
            <div className="flex h-full items-center justify-center text-neutral-500">
              暂无 HID 通信日志。连接实体键盘或启用模拟模式后，所有 64 字节收发报文会实时记录在此。
            </div>
          ) : (
            <div className="space-y-1">
              {logs.map((item) => (
                <div key={item.id} className="flex flex-wrap items-baseline gap-2 leading-relaxed">
                  <span className="text-slate-600">{item.timestamp}</span>
                  <span
                    className={`w-10 text-center rounded px-1 text-[10px] font-bold ${
                      item.direction === 'TX'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : item.direction === 'RX'
                        ? 'bg-[#c0df16]/15 text-[#c0df16]'
                        : item.direction === 'WARN'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-slate-700/60 text-neutral-300'
                    }`}
                  >
                    {item.direction}
                  </span>
                  <span className="text-neutral-200">{item.summary}</span>
                  {item.hex && <span className="text-neutral-500 break-all">{item.hex}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
