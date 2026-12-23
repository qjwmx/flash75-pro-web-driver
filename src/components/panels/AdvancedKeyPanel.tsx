import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, Layers, Plus, Trash2, Zap } from 'lucide-react';
import { useKeyboardStore } from '../../store/useKeyboardStore';
import { SocdPriority } from '../../types/keyboard';

export const AdvancedKeyPanel: React.FC = () => {
  const {
    profiles,
    activeProfileIndex,
    physicalKeys,
    selectedKeyIds,
    addOrUpdateSocd,
    removeSocd,
    setDksBinding,
    removeDksBinding,
    setMtBinding,
    removeMtBinding,
    setTglBinding,
    removeTglBinding,
  } = useKeyboardStore();

  const profile = profiles[activeProfileIndex];
  const primaryId = selectedKeyIds[0] ?? 32;
  const primaryKey = physicalKeys.find((k) => k.id === primaryId);

  const [subTab, setSubTab] = useState<'socd' | 'dks' | 'mt' | 'tgl'>('socd');

  // SOCD 表单
  const [socdKeyA, setSocdKeyA] = useState(46); // A
  const [socdKeyB, setSocdKeyB] = useState(48); // D
  const [socdPriority, setSocdPriority] = useState<SocdPriority>('last');

  // DKS 表单
  const existingDks = profile.dksBindings[primaryId];
  const [dksActions, setDksActions] = useState<[string, string, string, string]>(
    existingDks?.actions ?? ['W', 'SHIFT', '', '']
  );

  // MT 表单
  const existingMt = profile.mtBindings[primaryId];
  const [mtTap, setMtTap] = useState(existingMt?.tapKey ?? primaryKey?.label ?? 'CAPS');
  const [mtHold, setMtHold] = useState(existingMt?.holdKey ?? 'CTRL');
  const [mtDelay, setMtDelay] = useState(existingMt?.holdDelayMs ?? 180);

  // TGL 表单
  const existingTgl = profile.tglBindings[primaryId];
  const [tglTarget, setTglTarget] = useState(existingTgl?.targetKey ?? primaryKey?.label ?? 'SHIFT');

  // 切换选中键或切换配置槽位时，自动刷新 DKS / MT / TGL 表单数据
  useEffect(() => {
    setDksActions(existingDks?.actions ? [...existingDks.actions] as [string, string, string, string] : [primaryKey?.label?.toUpperCase() ?? 'W', 'SHIFT', '', '']);
    setMtTap(existingMt?.tapKey ?? primaryKey?.label?.toUpperCase() ?? 'CAPS');
    setMtHold(existingMt?.holdKey ?? 'CTRL');
    setMtDelay(existingMt?.holdDelayMs ?? 180);
    setTglTarget(existingTgl?.targetKey ?? primaryKey?.label?.toUpperCase() ?? 'SHIFT');
  }, [primaryId, activeProfileIndex, existingDks, existingMt, existingTgl, primaryKey?.label]);

  return (
    <div className="space-y-4">
      {/* 子模式切换 */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'socd', label: 'SOCD 急停', desc: 'FPS 反向急停' },
          { id: 'dks', label: 'DKS 动态键程', desc: '单键4段触发' },
          { id: 'mt', label: 'MT 长短按复用', desc: '轻按/长按双功能' },
          { id: 'tgl', label: 'TGL 切换开关', desc: '按一次保持常按' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setSubTab(item.id as typeof subTab)}
            className={`rounded-xl border px-3.5 py-2 text-left transition ${
              subTab === item.id
                ? 'border-[#c0df16]/70 bg-[#c0df16]/15 text-[#c0df16]'
                : 'border-white/10 bg-[#1a1a1a] text-neutral-400 hover:border-white/15 hover:text-neutral-200'
            }`}
          >
            <div className="text-xs font-semibold">{item.label}</div>
            <div className="text-[10px] opacity-75">{item.desc}</div>
          </button>
        ))}
      </div>

      {/* SOCD 面板 */}
      {subTab === 'socd' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-4 lg:col-span-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
              <ArrowLeftRight className="h-4 w-4 text-rose-400" />
              新建 SOCD 急停绑定组
            </h3>
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-neutral-400">按键 A</span>
                  <select
                    value={socdKeyA}
                    onChange={(e) => setSocdKeyA(Number(e.target.value))}
                    className="w-full rounded-lg border border-white/15 bg-[#222222] px-2.5 py-1.5 text-white"
                  >
                    {physicalKeys.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-neutral-400">按键 B</span>
                  <select
                    value={socdKeyB}
                    onChange={(e) => setSocdKeyB(Number(e.target.value))}
                    className="w-full rounded-lg border border-white/15 bg-[#222222] px-2.5 py-1.5 text-white"
                  >
                    {physicalKeys.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-neutral-400">同时按下时的优先级策略</span>
                <select
                  value={socdPriority}
                  onChange={(e) => setSocdPriority(e.target.value as SocdPriority)}
                  className="w-full rounded-lg border border-white/15 bg-[#222222] px-2.5 py-1.5 text-white"
                >
                  <option value="last">后输入优先（FPS 极速急停推荐）</option>
                  <option value="neutral">中立抵消（同时按下均不输出）</option>
                  <option value="keyA">按键 A 优先</option>
                  <option value="keyB">按键 B 优先</option>
                </select>
              </label>

              {socdKeyA === socdKeyB && (
                <p className="text-[11px] text-amber-300">按键 A 与按键 B 不能选择同一个按键</p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  disabled={socdKeyA === socdKeyB}
                  onClick={() =>
                    addOrUpdateSocd({
                      id: `socd-${socdKeyA}-${socdKeyB}`,
                      keyA: socdKeyA,
                      keyB: socdKeyB,
                      priority: socdPriority,
                      enabled: true,
                    })
                  }
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#c0df16] py-2 font-semibold text-black hover:bg-[#d2f028] disabled:opacity-40 transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                  添加 SOCD 组
                </button>
                <button
                  onClick={() =>
                    addOrUpdateSocd({
                      id: 'socd-ws',
                      keyA: 32,
                      keyB: 47,
                      priority: 'last',
                      enabled: true,
                    })
                  }
                  className="rounded-lg border border-white/15 bg-[#262626] px-3 py-2 text-neutral-200 hover:border-[#c0df16]/50 transition"
                >
                  + W/S
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-4 lg:col-span-7">
            <h3 className="mb-3 text-sm font-semibold text-white">
              已激活的 SOCD 组合 ({profile.socdBindings.length})
            </h3>
            {profile.socdBindings.length === 0 ? (
              <div className="rounded-lg border border-dashed border-white/10 py-10 text-center text-xs text-neutral-500">
                当前配置暂无 SOCD 绑定
              </div>
            ) : (
              <div className="space-y-2">
                {profile.socdBindings.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-[#222222] px-3 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="rounded bg-rose-500/20 px-2 py-0.5 font-mono font-bold text-rose-300">
                        {physicalKeys.find((k) => k.id === b.keyA)?.label ?? b.keyA} ↔{' '}
                        {physicalKeys.find((k) => k.id === b.keyB)?.label ?? b.keyB}
                      </span>
                      <span className="text-neutral-400">
                        策略：
                        <strong className="text-neutral-200">
                          {b.priority === 'last'
                            ? '后输入优先'
                            : b.priority === 'neutral'
                            ? '中立抵消'
                            : b.priority === 'keyA'
                            ? '键A优先'
                            : '键B优先'}
                        </strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => addOrUpdateSocd({ ...b, enabled: !b.enabled })}
                        className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                          b.enabled
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-800 text-neutral-400'
                        }`}
                      >
                        {b.enabled ? '已启用' : '已暂停'}
                      </button>
                      <button
                        onClick={() => removeSocd(b.id)}
                        className="rounded p-1 text-neutral-500 hover:bg-rose-500/15 hover:text-rose-400 transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* DKS 面板 */}
      {subTab === 'dks' && (
        <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Layers className="h-4 w-4 text-violet-400" />
                DKS 动态键程 — 当前选中键：{primaryKey?.label}
              </h3>
              <p className="text-xs text-neutral-400">
                根据按压深度触发不同键值（例如轻按 1.2mm 静步 W，重按 3.2mm 奔跑 Shift+W）
              </p>
            </div>
            {existingDks && (
              <button
                onClick={() => removeDksBinding(primaryId)}
                className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-xs text-rose-300"
              >
                清除此键 DKS
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            {['轻按触发 (1.2mm)', '重按触底 (3.2mm)', '轻抬触发 (2.4mm)', '完全抬起 (0.5mm)'].map(
              (title, idx) => (
                <div
                  key={title}
                  className="rounded-lg border border-white/10 bg-[#222222] p-3 text-xs"
                >
                  <div className="mb-2 text-neutral-400">{title}</div>
                  <input
                    value={dksActions[idx]}
                    onChange={(e) => {
                      const next = [...dksActions] as [string, string, string, string];
                      next[idx] = e.target.value.toUpperCase();
                      setDksActions(next);
                    }}
                    placeholder="留空不触发"
                    className="w-full rounded border border-white/15 bg-[#0e0e0e] px-2 py-1.5 font-mono text-[#c0df16] focus:border-[#c0df16] focus:outline-none"
                  />
                </div>
              )
            )}
          </div>

          <button
            onClick={() =>
              setDksBinding({
                keyId: primaryId,
                points: [1.2, 3.2, 2.4, 0.5],
                actions: dksActions,
              })
            }
            className="mt-4 rounded-lg bg-violet-500 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-400 transition"
          >
            保存 DKS 到「{primaryKey?.label}」键
          </button>
        </div>
      )}

      {/* MT 面板 */}
      {subTab === 'mt' && (
        <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Zap className="h-4 w-4 text-amber-400" />
              MT 长按/短按复用 — 当前选中键：{primaryKey?.label}
            </h3>
            {existingMt && (
              <button
                onClick={() => removeMtBinding(primaryId)}
                className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-xs text-rose-300"
              >
                清除此键 MT
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            <label className="space-y-1">
              <span className="text-neutral-400">短按输出键值</span>
              <input
                value={mtTap}
                onChange={(e) => setMtTap(e.target.value.toUpperCase())}
                className="w-full rounded-lg border border-white/15 bg-[#222222] px-2.5 py-1.5 font-mono text-[#c0df16]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-neutral-400">长按输出键值</span>
              <input
                value={mtHold}
                onChange={(e) => setMtHold(e.target.value.toUpperCase())}
                className="w-full rounded-lg border border-white/15 bg-[#222222] px-2.5 py-1.5 font-mono text-amber-300"
              />
            </label>
            <label className="space-y-1">
              <span className="text-neutral-400">长按判定时间 (ms)</span>
              <input
                type="number"
                min={50}
                max={1000}
                value={mtDelay}
                onChange={(e) => setMtDelay(Number(e.target.value))}
                className="w-full rounded-lg border border-white/15 bg-[#222222] px-2.5 py-1.5 font-mono text-white"
              />
            </label>
          </div>
          <button
            onClick={() =>
              setMtBinding({
                keyId: primaryId,
                tapKey: mtTap,
                holdKey: mtHold,
                holdDelayMs: mtDelay,
              })
            }
            className="mt-4 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-black hover:bg-amber-400 transition"
          >
            保存 MT 到「{primaryKey?.label}」键
          </button>
        </div>
      )}

      {/* TGL 面板 */}
      {subTab === 'tgl' && (
        <div className="rounded-xl border border-white/10 bg-[#1a1a1a] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              TGL 切换开关 — 当前选中键：{primaryKey?.label}
            </h3>
            {existingTgl && (
              <button
                onClick={() => removeTglBinding(primaryId)}
                className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-xs text-rose-300"
              >
                清除此键 TGL
              </button>
            )}
          </div>
          <p className="mb-3 text-xs text-neutral-400">
            按一次持续触发目标键（例如自动奔跑/持续下蹲），再按一次释放。
          </p>
          <div className="flex items-center gap-2">
            <input
              value={tglTarget}
              onChange={(e) => setTglTarget(e.target.value.toUpperCase())}
              className="w-48 rounded-lg border border-white/15 bg-[#222222] px-3 py-1.5 font-mono text-xs text-emerald-300"
            />
            <button
              onClick={() => setTglBinding({ keyId: primaryId, targetKey: tglTarget })}
              className="rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-black hover:bg-emerald-400 transition"
            >
              应用 TGL
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
