import { create } from 'zustand';
import {
  DEFAULT_GLOBAL_MAGNETIC,
  DEFAULT_MAGNETIC_CONFIG,
  DEFAULT_SPARKLINK_COLORS,
  FLASH75_HE_PRO_KEYS,
  FPS_PRESET_CONFIG,
  KEY_GROUPS,
  OFFICE_PRESET_CONFIG,
  SPARKLINK_AXIS_LIST,
  SPARKLINK_LIGHT_MODES,
  ULTRA_001_PRESET_CONFIG,
} from '../devices/flash75HePro';
import {
  MusicRhythmEngine,
  MusicSource,
  MusicStyle,
} from '../audio/musicRhythmEngine';
import {
  encodeBatchKeyRgbPackets,
  encodeCalibration,
  encodeClearCalibration,
  encodeDefKey,
  encodeFactoryReset,
  encodeGetDeviceInfo,
  encodeOsMode,
  encodePollingRate,
  encodeRm6x21,
  encodeSaveCustomLighting,
  encodeSetGlobalMagnetic,
  encodeSetKeyAxis,
  encodeSetKeymap,
  encodeSetLighting,
  encodeSetMagneticKeyPackets,
  encodeSetSingleKeyRgb,
  encodeSetSocd,
  encodeSwitchProfile,
  encodeTopDeadSwitch,
  encodeWinLock,
  HID_USAGE_TABLE,
  hexToBytes,
  parseDefKeyResponse,
  parseRm6x21Travel3Rows,
  resolveLabelToHidUsage,
  syncDynamicHidCodes,
} from '../hid/protocol';
import { IKeyboardTransport, MockHidTransport, WebHidTransport } from '../hid/transport';
import {
  ConnectionMode,
  DeviceInfo,
  DksBinding,
  DriverTab,
  GlobalMagneticConfig,
  HidLogEntry,
  KeyboardProfile,
  LightingConfig,
  MacroDef,
  MagneticKeyConfig,
  MtBinding,
  PerformanceConfig,
  PhysicalKeyDef,
  SocdBinding,
  TglBinding,
} from '../types/keyboard';

const STORAGE_KEY = 'vgn_flash75_he_pro_profiles_v2';

function buildBaseMagnetic(preset: MagneticKeyConfig): Record<number, MagneticKeyConfig> {
  const map: Record<number, MagneticKeyConfig> = {};
  FLASH75_HE_PRO_KEYS.forEach((k) => {
    map[k.id] = { ...preset };
  });
  return map;
}

function buildDefaultKeymapLayer0(): Record<number, string> {
  const map: Record<number, string> = {};
  FLASH75_HE_PRO_KEYS.forEach((k) => {
    map[k.id] = k.label;
  });
  return map;
}

function buildDefaultKeymapFn(): Record<number, string> {
  return {
    1: 'PREV',
    2: 'PLAY/PAUSE',
    3: 'NEXT',
    4: 'MUTE',
    5: 'VOL-',
    6: 'VOL+',
    73: 'WIN_LOCK',
  };
}

function createInitialProfiles(): KeyboardProfile[] {
  const fpsMagnetic = buildBaseMagnetic(DEFAULT_MAGNETIC_CONFIG);
  KEY_GROUPS.fpsCore.forEach((id) => {
    fpsMagnetic[id] = { ...FPS_PRESET_CONFIG };
  });

  const ultraMagnetic = buildBaseMagnetic(DEFAULT_MAGNETIC_CONFIG);
  KEY_GROUPS.wasd.forEach((id) => {
    ultraMagnetic[id] = { ...ULTRA_001_PRESET_CONFIG };
  });

  const defaultMacros: MacroDef[] = [
    {
      id: 'macro-jump-throw',
      name: 'FPS 一键跳投',
      repeatMode: 'once',
      steps: [
        { id: 's1', key: 'SPACE', action: 'down', delayMs: 12 },
        { id: 's2', key: 'MOUSE_L', action: 'up', delayMs: 18 },
        { id: 's3', key: 'SPACE', action: 'up', delayMs: 10 },
      ],
    },
    {
      id: 'macro-quick-peek',
      name: '快速闪身急停',
      repeatMode: 'once',
      steps: [
        { id: 's4', key: 'A', action: 'tap', delayMs: 80 },
        { id: 's5', key: 'D', action: 'tap', delayMs: 45 },
      ],
    },
  ];

  return [
    {
      id: 0,
      name: 'Profile 1 · FPS 电竞',
      globalMagnetic: { ...DEFAULT_GLOBAL_MAGNETIC, actuation: 1.2, pressDead: 0.03, releaseDead: 0.03 },
      magnetic: fpsMagnetic,
      keymapLayer0: buildDefaultKeymapLayer0(),
      keymapFn: buildDefaultKeymapFn(),
      socdBindings: [
        {
          id: 'socd-ad',
          keyA: 46, // A
          keyB: 48, // D
          priority: 'last',
          enabled: true,
        },
      ],
      dksBindings: {},
      mtBindings: {},
      tglBindings: {},
      lighting: {
        mode: 1, // 波纹荡漾
        brightness: 100,
        speed: 75,
        colors: [...DEFAULT_SPARKLINK_COLORS],
        staticColor: 0,
        chroma: false,
        sleepDelay: 0,
        direction: 'ltr',
        perKeyColors: {},
      },
      performance: {
        pollingRate: 8000,
        osMode: 'win',
        winLock: true,
        sleepMinutes: 0,
        highPrecisionMode: true,
      },
      macros: defaultMacros,
    },
    {
      id: 1,
      name: 'Profile 2 · 0.001mm 极限',
      globalMagnetic: { ...DEFAULT_GLOBAL_MAGNETIC, actuation: 0.8, pressDead: 0.01, releaseDead: 0.01, topDeadSwitch: true },
      magnetic: ultraMagnetic,
      keymapLayer0: buildDefaultKeymapLayer0(),
      keymapFn: buildDefaultKeymapFn(),
      socdBindings: [
        {
          id: 'socd-ad-ultra',
          keyA: 46,
          keyB: 48,
          priority: 'last',
          enabled: true,
        },
      ],
      dksBindings: {},
      mtBindings: {},
      tglBindings: {},
      lighting: {
        mode: 5, // 幸运彩虹
        brightness: 100,
        speed: 100,
        colors: [...DEFAULT_SPARKLINK_COLORS],
        staticColor: 1,
        chroma: false,
        sleepDelay: 0,
        direction: 'ltr',
        perKeyColors: {},
      },
      performance: {
        pollingRate: 8000,
        osMode: 'win',
        winLock: true,
        sleepMinutes: 0,
        highPrecisionMode: true,
      },
      macros: defaultMacros,
    },
    {
      id: 2,
      name: 'Profile 3 · 办公码字',
      globalMagnetic: { ...DEFAULT_GLOBAL_MAGNETIC, actuation: 2.0, pressDead: 0.1, releaseDead: 0.1 },
      magnetic: buildBaseMagnetic(OFFICE_PRESET_CONFIG),
      keymapLayer0: buildDefaultKeymapLayer0(),
      keymapFn: buildDefaultKeymapFn(),
      socdBindings: [],
      dksBindings: {},
      mtBindings: {},
      tglBindings: {},
      lighting: {
        mode: 0, // 常亮
        brightness: 50,
        speed: 50,
        colors: [...DEFAULT_SPARKLINK_COLORS],
        staticColor: 6, // 纯白
        chroma: false,
        sleepDelay: 10,
        direction: 'ltr',
        perKeyColors: {},
      },
      performance: {
        pollingRate: 1000,
        osMode: 'win',
        winLock: false,
        sleepMinutes: 10,
        highPrecisionMode: false,
      },
      macros: [],
    },
    {
      id: 3,
      name: 'Profile 4 · 自定义',
      globalMagnetic: { ...DEFAULT_GLOBAL_MAGNETIC },
      magnetic: buildBaseMagnetic(DEFAULT_MAGNETIC_CONFIG),
      keymapLayer0: buildDefaultKeymapLayer0(),
      keymapFn: buildDefaultKeymapFn(),
      socdBindings: [],
      dksBindings: {},
      mtBindings: {},
      tglBindings: {},
      lighting: {
        mode: 7, // 熠熠生辉
        brightness: 75,
        speed: 50,
        colors: [...DEFAULT_SPARKLINK_COLORS],
        staticColor: 0,
        chroma: true,
        sleepDelay: 5,
        direction: 'ltr',
        perKeyColors: {},
      },
      performance: {
        pollingRate: 4000,
        osMode: 'win',
        winLock: false,
        sleepMinutes: 5,
        highPrecisionMode: true,
      },
      macros: [],
    },
  ];
}

function normalizeLighting(raw: Partial<LightingConfig> & { effect?: string; primaryColor?: string }): LightingConfig {
  const mode = typeof raw.mode === 'number' ? raw.mode : 1;
  const colors =
    Array.isArray(raw.colors) && raw.colors.length >= 7
      ? raw.colors.slice(0, 7)
      : [...DEFAULT_SPARKLINK_COLORS];
  return {
    mode,
    brightness: typeof raw.brightness === 'number' ? raw.brightness : 100,
    speed: typeof raw.speed === 'number' ? raw.speed : 75,
    colors,
    staticColor: typeof raw.staticColor === 'number' ? raw.staticColor : 0,
    chroma: Boolean(raw.chroma),
    sleepDelay: typeof raw.sleepDelay === 'number' ? raw.sleepDelay : 0,
    direction: raw.direction === 'rtl' ? 'rtl' : 'ltr',
    perKeyColors: raw.perKeyColors ?? {},
  };
}

function normalizeProfile(raw: Partial<KeyboardProfile>, fallbackId: number): KeyboardProfile {
  const normalizedMag: Record<number, MagneticKeyConfig> = {};
  FLASH75_HE_PRO_KEYS.forEach((k) => {
    const old = raw.magnetic?.[k.id];
    normalizedMag[k.id] = {
      ...DEFAULT_MAGNETIC_CONFIG,
      ...old,
      touchMode: old?.touchMode ?? (old?.rtEnabled ? 'rt' : 'global'),
      axisId: typeof old?.axisId === 'number' ? old.axisId : 0,
    };
  });
  const lighting = normalizeLighting(raw.lighting || {});
  const perfSleep =
    typeof raw.performance?.sleepMinutes === 'number'
      ? raw.performance.sleepMinutes
      : lighting.sleepDelay;

  return {
    id: typeof raw.id === 'number' ? raw.id : fallbackId,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name : `配置 ${fallbackId + 1}`,
    globalMagnetic: { ...DEFAULT_GLOBAL_MAGNETIC, ...(raw.globalMagnetic || {}) },
    magnetic: normalizedMag,
    keymapLayer0: { ...buildDefaultKeymapLayer0(), ...(raw.keymapLayer0 || {}) },
    keymapFn: { ...buildDefaultKeymapFn(), ...(raw.keymapFn || {}) },
    socdBindings: Array.isArray(raw.socdBindings) ? raw.socdBindings : [],
    dksBindings: raw.dksBindings && typeof raw.dksBindings === 'object' ? raw.dksBindings : {},
    mtBindings: raw.mtBindings && typeof raw.mtBindings === 'object' ? raw.mtBindings : {},
    tglBindings: raw.tglBindings && typeof raw.tglBindings === 'object' ? raw.tglBindings : {},
    lighting: { ...lighting, sleepDelay: perfSleep },
    performance: {
      pollingRate:
        raw.performance?.pollingRate === 1000 ||
        raw.performance?.pollingRate === 2000 ||
        raw.performance?.pollingRate === 4000 ||
        raw.performance?.pollingRate === 8000
          ? raw.performance.pollingRate
          : 8000,
      osMode: raw.performance?.osMode === 'mac' ? 'mac' : 'win',
      winLock: Boolean(raw.performance?.winLock),
      sleepMinutes: perfSleep,
      highPrecisionMode: raw.performance?.highPrecisionMode ?? true,
    },
    macros: Array.isArray(raw.macros) ? raw.macros : [],
  };
}

function loadSavedProfiles(): KeyboardProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProfiles();
    const parsed = JSON.parse(raw) as Partial<KeyboardProfile>[];
    if (Array.isArray(parsed) && parsed.length === 4) {
      return parsed.map((p, idx) => normalizeProfile(p || {}, idx));
    }
  } catch {
    // ignore storage errors
  }
  return createInitialProfiles();
}

function saveProfiles(profiles: KeyboardProfile[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
  } catch {
    // ignore storage errors
  }
}

let activeTransport: IKeyboardTransport | null = null;
let calibrationTimerId: number | null = null;
let calibrationPollId: number | null = null;
const musicEngine = new MusicRhythmEngine();
let lastMusicPushTime = 0;
let musicPushing = false;

interface KeyboardState {
  activeTab: DriverTab;
  connectionMode: ConnectionMode;
  deviceInfo: DeviceInfo | null;
  connectionError: string | null;
  profiles: KeyboardProfile[];
  activeProfileIndex: number;
  /** 动态物理键位表（连接实体键盘后自动通过 defKey 与固件 6x21 矩阵 1:1 同步） */
  physicalKeys: PhysicalKeyDef[];
  selectedKeyIds: number[];
  /** 实体按键或滑块触发的实时按压行程 (keyId -> mm) */
  liveTravelMm: Record<number, number>;
  /** 正在校准状态 */
  isCalibrating: boolean;
  /** 本次校准中已按到底 (>3.0mm) 完成校准的按键 ID 列表 */
  calibratedKeyIds: number[];
  /** 校准已持续秒数 */
  calibrationElapsedSec: number;
  /** 真·音乐律动状态 */
  musicActive: boolean;
  musicSource: MusicSource;
  musicStyle: MusicStyle;
  musicSensitivity: number;
  musicBands: number[];
  musicKeyColors: Record<number, string>;
  musicError: string | null;
  /** 正在录制宏（录制期间暂停画布全局按键拦截） */
  isRecordingMacro: boolean;
  /** 诊断抽屉开关 */
  debuggerOpen: boolean;
  logs: HidLogEntry[];

  // Actions
  setActiveTab: (tab: DriverTab) => void;
  setIsRecordingMacro: (recording: boolean) => void;
  setDebuggerOpen: (open: boolean) => void;
  clearLogs: () => void;
  addLog: (direction: HidLogEntry['direction'], summary: string, hex?: string) => void;

  connectMock: () => Promise<void>;
  connectWebHid: (strictFilter?: boolean) => Promise<void>;
  disconnect: () => Promise<void>;
  sendRawHex: (hex: string, reportId?: number) => Promise<void>;

  switchProfile: (index: number) => void;
  selectKey: (keyId: number, multi?: boolean) => void;
  selectKeys: (keyIds: number[]) => void;
  clearSelection: () => void;

  updateGlobalMagnetic: (patch: Partial<GlobalMagneticConfig>) => void;
  updateSelectedMagnetic: (patch: Partial<MagneticKeyConfig>) => void;
  setSelectedAxis: (axisId: number) => void;
  applyMagneticPreset: (preset: 'fps' | 'ultra' | 'office' | 'default', targetIds?: number[]) => void;
  setLiveTravel: (keyId: number, mm: number) => void;
  resetAllLiveTravel: () => void;
  markKeyCalibrated: (keyId: number) => void;
  startCalibration: () => Promise<void>;
  finishCalibration: () => Promise<void>;
  clearCalibrationData: () => Promise<void>;
  runCalibration: () => Promise<void>;

  // Advanced keys
  addOrUpdateSocd: (binding: SocdBinding) => void;
  removeSocd: (id: string) => void;
  setDksBinding: (binding: DksBinding) => void;
  removeDksBinding: (keyId: number) => void;
  setMtBinding: (binding: MtBinding) => void;
  removeMtBinding: (keyId: number) => void;
  setTglBinding: (binding: TglBinding) => void;
  removeTglBinding: (keyId: number) => void;

  // Keymap
  setKeyMapping: (layer: 0 | 1, keyId: number, targetLabel: string) => void;
  resetKeymap: (layer: 0 | 1) => void;

  // Lighting
  updateLighting: (patch: Partial<LightingConfig>) => void;
  setSelectedPerKeyColor: (color: string) => void;
  clearPerKeyColors: () => void;

  // Music Rhythm
  startMusicRhythm: (source: MusicSource) => Promise<void>;
  stopMusicRhythm: () => void;
  setMusicStyle: (style: MusicStyle) => void;
  setMusicSensitivity: (val: number) => void;

  // Performance
  updatePerformance: (patch: Partial<PerformanceConfig>) => void;

  // Macros
  upsertMacro: (macro: MacroDef) => void;
  deleteMacro: (id: string) => void;

  // Profile IO
  exportCurrentProfileJson: () => string;
  importProfileJson: (jsonStr: string) => { ok: boolean; message: string };
  factoryReset: () => Promise<void>;
}

export const useKeyboardStore = create<KeyboardState>((set, get) => {
  const pushLog = (direction: HidLogEntry['direction'], summary: string, hex?: string) => {
    const now = new Date();
    const timestamp = now.toTimeString().slice(0, 8) + '.' + String(now.getMilliseconds()).padStart(3, '0');
    const entry: HidLogEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp,
      direction,
      summary,
      hex,
    };
    set((state) => ({
      logs: [entry, ...state.logs].slice(0, 200),
    }));
  };

  const updateCurrentProfile = (updater: (p: KeyboardProfile) => KeyboardProfile) => {
    set((state) => {
      const nextProfiles = state.profiles.map((p, idx) =>
        idx === state.activeProfileIndex ? updater(p) : p
      );
      saveProfiles(nextProfiles);
      return { profiles: nextProfiles };
    });
  };

  const stopBackgroundActivities = () => {
    if (calibrationTimerId) {
      window.clearInterval(calibrationTimerId);
      calibrationTimerId = null;
    }
    if (calibrationPollId) {
      window.clearInterval(calibrationPollId);
      calibrationPollId = null;
    }
    musicEngine.stop();
    musicPushing = false;
    set({
      isCalibrating: false,
      liveTravelMm: {},
      musicActive: false,
      musicBands: new Array(16).fill(0),
      musicKeyColors: {},
    });
  };

  return {
    activeTab: 'magnetic',
    connectionMode: 'disconnected',
    deviceInfo: null,
    connectionError: null,
    profiles: loadSavedProfiles(),
    activeProfileIndex: 0,
    physicalKeys: [...FLASH75_HE_PRO_KEYS],
    selectedKeyIds: [32, 46, 47, 48], // 默认选中 WASD
    liveTravelMm: {},
    isCalibrating: false,
    calibratedKeyIds: [],
    calibrationElapsedSec: 0,
    musicActive: false,
    musicSource: 'system',
    musicStyle: 'spectrum',
    musicSensitivity: 1.4,
    musicBands: new Array(16).fill(0),
    musicKeyColors: {},
    musicError: null,
    isRecordingMacro: false,
    debuggerOpen: false,
    logs: [],

    setActiveTab: (tab) => set({ activeTab: tab }),
    setIsRecordingMacro: (recording) => set({ isRecordingMacro: recording }),
    setDebuggerOpen: (open) => set({ debuggerOpen: open }),
    clearLogs: () => set({ logs: [] }),
    addLog: pushLog,

    connectMock: async () => {
      stopBackgroundActivities();
      if (activeTransport) {
        await activeTransport.disconnect();
      }
      const mock = new MockHidTransport(pushLog);
      const info = await mock.connect();
      activeTransport = mock;
      set({
        connectionMode: 'mock',
        deviceInfo: info,
        connectionError: null,
      });
      await mock.sendPacket(encodeGetDeviceInfo(), '读取设备与固件信息');
    },

    connectWebHid: async (strictFilter = false) => {
      try {
        stopBackgroundActivities();
        if (activeTransport) {
          await activeTransport.disconnect();
        }
        const transport = new WebHidTransport(pushLog, () => {
          stopBackgroundActivities();
          activeTransport = null;
          set({ connectionMode: 'disconnected', deviceInfo: null });
        });
        const info = await transport.connect(strictFilter);
        activeTransport = transport;
        set({
          connectionMode: 'webhid',
          deviceInfo: info,
          connectionError: null,
        });
        await transport.sendPacket(encodeGetDeviceInfo(), '握手探测：读取固件信息');

        // 自动读取真机 6x21 物理键位矩阵
        const [r01, r23, r45] = [
          await transport.sendPacket(encodeDefKey(0, 1), '同步键盘第 1–2 行键位'),
          await transport.sendPacket(encodeDefKey(2, 3), '同步键盘第 3–4 行键位'),
          await transport.sendPacket(encodeDefKey(4, 5), '同步键盘第 5–6 行键位'),
        ];
        const rowBuckets: { keyValue: number; row: number; col: number }[][] = [[], [], [], [], [], []];
        for (const resp of [r01, r23, r45]) {
          if (!resp) continue;
          const [a, b] = parseDefKeyResponse(resp);
          a.forEach((entry) => {
            if (entry.row >= 0 && entry.row < 6) rowBuckets[entry.row].push(entry);
          });
          b.forEach((entry) => {
            if (entry.row >= 0 && entry.row < 6) rowBuckets[entry.row].push(entry);
          });
        }
        const totalDetected = rowBuckets.reduce((sum, arr) => sum + arr.length, 0);
        if (totalDetected >= 60) {
          const syncedKeys = get().physicalKeys.map((k) => ({ ...k }));
          const rowCounters = [0, 0, 0, 0, 0, 0];
          const syncedLayer0: Record<number, string> = {};

          syncedKeys.forEach((k) => {
            const r = k.row;
            const idxInRow = rowCounters[r]++;
            const hw = rowBuckets[r]?.[idxInRow];
            if (hw) {
              const meta = HID_USAGE_TABLE[hw.keyValue];
              k.hidCode = hw.keyValue;
              k.row = hw.row;
              k.col = hw.col;
              if (meta) {
                k.label = meta.label;
                k.code = meta.code;
              }
            }
            syncedLayer0[k.id] = k.label;
          });

          syncDynamicHidCodes(syncedKeys);
          set({ physicalKeys: syncedKeys });
          updateCurrentProfile((p) => ({
            ...p,
            keymapLayer0: { ...p.keymapLayer0, ...syncedLayer0 },
          }));
          pushLog('INFO', `已自动同步真机键位布局（共识别 ${totalDetected} 颗实体按键）`);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        pushLog('WARN', `连接实体键盘失败: ${msg}`);
        set({ connectionError: msg });
      }
    },

    disconnect: async () => {
      stopBackgroundActivities();
      if (activeTransport) {
        await activeTransport.disconnect();
        activeTransport = null;
      }
      set({ connectionMode: 'disconnected', deviceInfo: null, connectionError: null });
    },

    sendRawHex: async (hex, reportId) => {
      if (!activeTransport || !activeTransport.isConnected) {
        pushLog('WARN', '请先连接实体键盘或演示设备再发送指令');
        return;
      }
      try {
        const bytes = hexToBytes(hex);
        await activeTransport.sendPacket(bytes, '手动发送十六进制指令', reportId);
      } catch (err) {
        pushLog('WARN', `指令解析失败: ${err instanceof Error ? err.message : String(err)}`);
      }
    },

    switchProfile: (index) => {
      if (get().musicActive || get().isCalibrating) {
        stopBackgroundActivities();
      }
      set({ activeProfileIndex: index });
      activeTransport?.sendPacket(encodeSwitchProfile(index), `切换至板载配置 ${index + 1}`);
    },

    selectKey: (keyId, multi = false) => {
      set((state) => {
        if (!multi) {
          return { selectedKeyIds: [keyId] };
        }
        const exists = state.selectedKeyIds.includes(keyId);
        const next = exists
          ? state.selectedKeyIds.filter((id) => id !== keyId)
          : [...state.selectedKeyIds, keyId];
        return { selectedKeyIds: next.length ? next : [keyId] };
      });
    },

    selectKeys: (keyIds) => set({ selectedKeyIds: [...keyIds] }),
    clearSelection: () => set({ selectedKeyIds: [] }),

    updateGlobalMagnetic: (patch) => {
      const { activeProfileIndex } = get();
      updateCurrentProfile((p) => {
        const nextGlobal: GlobalMagneticConfig = { ...p.globalMagnetic, ...patch };
        const nextMag = { ...p.magnetic };
        // 同步更新所有处于 global 模式的按键显示值
        FLASH75_HE_PRO_KEYS.forEach((k) => {
          const cur = nextMag[k.id] ?? DEFAULT_MAGNETIC_CONFIG;
          if (cur.touchMode === 'global') {
            nextMag[k.id] = {
              ...cur,
              actuation: nextGlobal.actuation,
              topDeadzone: nextGlobal.pressDead,
              bottomDeadzone: nextGlobal.releaseDead,
            };
          }
        });
        return { ...p, globalMagnetic: nextGlobal, magnetic: nextMag };
      });

      const nextGlobal = get().profiles[activeProfileIndex].globalMagnetic;
      if (patch.topDeadSwitch !== undefined) {
        activeTransport?.sendPacket(
          encodeTopDeadSwitch(nextGlobal.topDeadSwitch),
          `顶部 0 死区极限模式：${nextGlobal.topDeadSwitch ? '开启' : '关闭'}`
        );
      }
      if (
        patch.actuation !== undefined ||
        patch.pressDead !== undefined ||
        patch.releaseDead !== undefined
      ) {
        activeTransport?.sendPacket(
          encodeSetGlobalMagnetic(nextGlobal),
          `更新全局触发参数（行程 ${nextGlobal.actuation.toFixed(3)}mm / 按下死区 ${nextGlobal.pressDead.toFixed(3)}mm / 抬起死区 ${nextGlobal.releaseDead.toFixed(3)}mm）`
        );
      }
    },

    updateSelectedMagnetic: (patch) => {
      const { selectedKeyIds, activeProfileIndex } = get();
      if (!selectedKeyIds.length) return;

      updateCurrentProfile((p) => {
        const nextMag = { ...p.magnetic };
        selectedKeyIds.forEach((id) => {
          const prev = nextMag[id] ?? DEFAULT_MAGNETIC_CONFIG;
          let nextTouchMode = patch.touchMode ?? prev.touchMode;
          let nextRtEnabled = patch.rtEnabled ?? prev.rtEnabled;
          if (patch.touchMode !== undefined) {
            nextRtEnabled = patch.touchMode === 'rt';
          } else if (patch.rtEnabled !== undefined) {
            nextTouchMode = patch.rtEnabled ? 'rt' : 'single';
          } else if (
            prev.touchMode === 'global' &&
            (patch.actuation !== undefined ||
              patch.topDeadzone !== undefined ||
              patch.bottomDeadzone !== undefined)
          ) {
            nextTouchMode = 'single';
          }

          nextMag[id] = {
            ...prev,
            ...patch,
            touchMode: nextTouchMode,
            rtEnabled: nextRtEnabled,
          };
        });
        return { ...p, magnetic: nextMag };
      });

      const current = get().profiles[activeProfileIndex];
      selectedKeyIds.forEach((id) => {
        const cfg = current.magnetic[id];
        if (cfg) {
          encodeSetMagneticKeyPackets(id, cfg).forEach(({ packet, label }) => {
            activeTransport?.sendPacket(packet, label);
          });
        }
      });
    },

    setSelectedAxis: (axisId) => {
      const { selectedKeyIds } = get();
      if (!selectedKeyIds.length) return;
      const axisName = SPARKLINK_AXIS_LIST.find((a) => a.id === axisId)?.name ?? `轴体 #${axisId}`;
      updateCurrentProfile((p) => {
        const nextMag = { ...p.magnetic };
        selectedKeyIds.forEach((id) => {
          nextMag[id] = { ...(nextMag[id] ?? DEFAULT_MAGNETIC_CONFIG), axisId };
        });
        return { ...p, magnetic: nextMag };
      });
      selectedKeyIds.forEach((id) => {
        activeTransport?.sendPacket(
          encodeSetKeyAxis(id, axisId),
          `设置键#${id} 磁轴轴体 -> ${axisName} (Layout_AXIS=${axisId})`
        );
      });
    },

    applyMagneticPreset: (preset, targetIds) => {
      const ids = targetIds ?? get().selectedKeyIds;
      if (!ids.length) return;
      const cfg =
        preset === 'fps'
          ? FPS_PRESET_CONFIG
          : preset === 'ultra'
          ? ULTRA_001_PRESET_CONFIG
          : preset === 'office'
          ? OFFICE_PRESET_CONFIG
          : DEFAULT_MAGNETIC_CONFIG;

      updateCurrentProfile((p) => {
        const nextMag = { ...p.magnetic };
        ids.forEach((id) => {
          nextMag[id] = { ...cfg };
        });
        return { ...p, magnetic: nextMag };
      });

      ids.forEach((id) => {
        encodeSetMagneticKeyPackets(id, cfg).forEach(({ packet, label }) => {
          activeTransport?.sendPacket(packet, `[${preset.toUpperCase()}] ${label}`);
        });
      });
    },

    setLiveTravel: (keyId, mm) => {
      const clamped = Math.max(0, Math.min(3.8, mm));
      set((state) => {
        // 星闪官方判定：校准中按键行程 > 3.0mm 即标记该键校准完成
        let nextCalibrated = state.calibratedKeyIds;
        if (state.isCalibrating && clamped > 3.0 && !state.calibratedKeyIds.includes(keyId)) {
          nextCalibrated = [...state.calibratedKeyIds, keyId];
        }
        return {
          liveTravelMm: {
            ...state.liveTravelMm,
            [keyId]: clamped,
          },
          calibratedKeyIds: nextCalibrated,
        };
      });
    },

    resetAllLiveTravel: () => {
      set({ liveTravelMm: {} });
    },

    markKeyCalibrated: (keyId) => {
      set((state) =>
        state.calibratedKeyIds.includes(keyId)
          ? state
          : { calibratedKeyIds: [...state.calibratedKeyIds, keyId] }
      );
    },

    startCalibration: async () => {
      if (calibrationTimerId) window.clearInterval(calibrationTimerId);
      if (calibrationPollId) window.clearInterval(calibrationPollId);

      set({ isCalibrating: true, calibratedKeyIds: [], calibrationElapsedSec: 0 });
      await activeTransport?.sendPacket(
        encodeCalibration('start'),
        '开始全键霍尔传感器校准：请依次将按键按至触底'
      );

      calibrationTimerId = window.setInterval(() => {
        set((s) => ({ calibrationElapsedSec: s.calibrationElapsedSec + 1 }));
      }, 1000);

      // 真实 WebHID 连接时，按星闪官方方案周期轮询 RM6X21 前后 6 行真实霍尔行程矩阵
      // 完全不依赖浏览器 keydown，Fn / Win / 右侧功能键 / F1-F12 全部 81 键均可 100% 校准
      if (get().connectionMode === 'webhid' && activeTransport) {
        let polling = false;
        calibrationPollId = window.setInterval(async () => {
          if (!get().isCalibrating || polling || !activeTransport) return;
          polling = true;
          try {
            const p1 = await activeTransport.sendPacketAndWaitMultiple(
              encodeRm6x21(2, 1),
              3,
              '轮询 RM6X21 行程(行0-2)',
              true
            );
            const p2 = await activeTransport.sendPacketAndWaitMultiple(
              encodeRm6x21(2, 2),
              3,
              '轮询 RM6X21 行程(行3-5)',
              true
            );
            const rowsTop = parseRm6x21Travel3Rows(p1);
            const rowsBot = parseRm6x21Travel3Rows(p2);
            if (rowsTop && rowsBot) {
              const matrix = [...rowsTop, ...rowsBot]; // 6 x 21 真实毫米行程矩阵
              const keys = get().physicalKeys;
              const nextLive: Record<number, number> = {};
              const newlyDone: number[] = [];
              keys.forEach((k) => {
                const mm = matrix[k.row]?.[k.col] ?? 0;
                if (mm > 0.02) {
                  nextLive[k.id] = mm;
                }
                if (mm > 3.0) {
                  newlyDone.push(k.id);
                }
              });
              set((state) => {
                const mergedCal =
                  newlyDone.length > 0
                    ? Array.from(new Set([...state.calibratedKeyIds, ...newlyDone]))
                    : state.calibratedKeyIds;
                return {
                  liveTravelMm: nextLive,
                  calibratedKeyIds: mergedCal,
                };
              });
            }
          } finally {
            polling = false;
          }
        }, 110);
      }
    },

    finishCalibration: async () => {
      if (calibrationTimerId) {
        window.clearInterval(calibrationTimerId);
        calibrationTimerId = null;
      }
      if (calibrationPollId) {
        window.clearInterval(calibrationPollId);
        calibrationPollId = null;
      }
      const doneCount = get().calibratedKeyIds.length;
      await activeTransport?.sendPacket(
        encodeCalibration('finish'),
        `完成全键校准并保存（本次校准 ${doneCount}/81 键）`
      );
      set({ isCalibrating: false });
      pushLog('INFO', `全键霍尔传感器校准已保存（本次完成 ${doneCount}/81 键）`);
    },

    clearCalibrationData: async () => {
      await activeTransport?.sendPacket(
        encodeClearCalibration(),
        '重置板载霍尔校准基准'
      );
      set({ calibratedKeyIds: [] });
      pushLog('INFO', '已清除板载校准记录，可重新开始全键或单键校准');
    },

    runCalibration: async () => {
      await get().startCalibration();
      await new Promise((r) => setTimeout(r, 1500));
      await get().finishCalibration();
    },

    addOrUpdateSocd: (binding) => {
      const { activeProfileIndex } = get();
      updateCurrentProfile((p) => {
        const exists = p.socdBindings.some((b) => b.id === binding.id);
        const socdBindings = exists
          ? p.socdBindings.map((b) => (b.id === binding.id ? binding : b))
          : [...p.socdBindings, binding];
        return { ...p, socdBindings };
      });
      const idx = get().profiles[activeProfileIndex].socdBindings.findIndex((b) => b.id === binding.id);
      activeTransport?.sendPacket(
        encodeSetSocd(activeProfileIndex, binding, Math.max(0, idx)),
        `写入 SOCD 急停组 (键#${binding.keyA} ↔ 键#${binding.keyB}, 策略=${binding.priority})`
      );
    },

    removeSocd: (id) => {
      const { activeProfileIndex, profiles } = get();
      const target = profiles[activeProfileIndex].socdBindings.find((b) => b.id === id);
      const targetIdx = profiles[activeProfileIndex].socdBindings.findIndex((b) => b.id === id);
      if (target) {
        activeTransport?.sendPacket(
          encodeSetSocd(activeProfileIndex, { ...target, enabled: false }, Math.max(0, targetIdx)),
          '停用并移除 SOCD 急停组'
        );
      }
      updateCurrentProfile((p) => ({
        ...p,
        socdBindings: p.socdBindings.filter((b) => b.id !== id),
      }));
      pushLog('INFO', '已移除 SOCD 绑定');
    },

    setDksBinding: (binding) => {
      updateCurrentProfile((p) => ({
        ...p,
        dksBindings: { ...p.dksBindings, [binding.keyId]: binding },
      }));
      pushLog('INFO', `已保存键 #${binding.keyId} 的 DKS 动态键程配置`);
    },

    removeDksBinding: (keyId) => {
      updateCurrentProfile((p) => {
        const next = { ...p.dksBindings };
        delete next[keyId];
        return { ...p, dksBindings: next };
      });
    },

    setMtBinding: (binding) => {
      updateCurrentProfile((p) => ({
        ...p,
        mtBindings: { ...p.mtBindings, [binding.keyId]: binding },
      }));
      pushLog('INFO', `已保存键 #${binding.keyId} 的 MT 长短按配置 (${binding.tapKey} / ${binding.holdKey})`);
    },

    removeMtBinding: (keyId) => {
      updateCurrentProfile((p) => {
        const next = { ...p.mtBindings };
        delete next[keyId];
        return { ...p, mtBindings: next };
      });
    },

    setTglBinding: (binding) => {
      updateCurrentProfile((p) => ({
        ...p,
        tglBindings: { ...p.tglBindings, [binding.keyId]: binding },
      }));
      pushLog('INFO', `已保存键 #${binding.keyId} 的 TGL 切换键配置 (${binding.targetKey})`);
    },

    removeTglBinding: (keyId) => {
      updateCurrentProfile((p) => {
        const next = { ...p.tglBindings };
        delete next[keyId];
        return { ...p, tglBindings: next };
      });
    },

    setKeyMapping: (layer, keyId, targetLabel) => {
      const { activeProfileIndex } = get();
      updateCurrentProfile((p) => {
        if (layer === 0) {
          return { ...p, keymapLayer0: { ...p.keymapLayer0, [keyId]: targetLabel } };
        }
        return { ...p, keymapFn: { ...p.keymapFn, [keyId]: targetLabel } };
      });
      const hidUsage = resolveLabelToHidUsage(targetLabel);
      activeTransport?.sendPacket(
        encodeSetKeymap(activeProfileIndex, layer, keyId, hidUsage),
        `写入改键：${layer === 0 ? '主按键层' : 'Fn 组合层'} 键#${keyId} -> ${targetLabel} (0x${hidUsage.toString(16).padStart(2, '0')})`
      );
    },

    resetKeymap: (layer) => {
      updateCurrentProfile((p) =>
        layer === 0
          ? { ...p, keymapLayer0: buildDefaultKeymapLayer0() }
          : { ...p, keymapFn: buildDefaultKeymapFn() }
      );
      pushLog('INFO', `已重置 Layer ${layer} 键位映射为出厂默认`);
    },

    updateLighting: (patch) => {
      const { activeProfileIndex, musicActive } = get();
      if (patch.mode !== undefined && patch.mode !== 999 && musicActive) {
        musicEngine.stop();
        set({ musicActive: false, musicBands: new Array(16).fill(0), musicKeyColors: {} });
      }
      updateCurrentProfile((p) => ({
        ...p,
        lighting: { ...p.lighting, ...patch },
        performance:
          patch.sleepDelay !== undefined
            ? { ...p.performance, sleepMinutes: patch.sleepDelay }
            : p.performance,
      }));
      const nextLighting = get().profiles[activeProfileIndex].lighting;
      if (nextLighting.mode === 999) {
        // 音乐律动模式由 startMusicRhythm 控制
        return;
      }
      const modeName =
        SPARKLINK_LIGHT_MODES.find((m) => m.value === nextLighting.mode)?.name ??
        `Mode ${nextLighting.mode}`;
      activeTransport?.sendPacket(
        encodeSetLighting(activeProfileIndex, nextLighting),
        `更新灯光：${modeName}（亮度 ${nextLighting.brightness}% / 速度 ${nextLighting.speed}%${
          nextLighting.chroma ? ' / 幻彩' : ''
        }）`
      );
    },

    startMusicRhythm: async (source) => {
      const { activeProfileIndex } = get();
      set({ musicError: null });

      // 切换 UI 模式为 999，并让实体键盘切到 Mode 21 (自定义逐键 RGB 接收状态)
      updateCurrentProfile((p) => ({
        ...p,
        lighting: { ...p.lighting, mode: 999 },
      }));
      const curLight = get().profiles[activeProfileIndex].lighting;
      await activeTransport?.sendPacket(
        encodeSetLighting(activeProfileIndex, { ...curLight, mode: 21, brightness: Math.max(50, curLight.brightness) }),
        '开启音乐律动：准备实时动态灯光同步'
      );

      try {
        await musicEngine.start(
          source,
          () => ({
            keys: get().physicalKeys,
            style: get().musicStyle,
            sensitivity: get().musicSensitivity,
          }),
          (frame) => {
            set({
              musicBands: frame.bands,
              musicKeyColors: frame.keyColors,
            });

            // 实体键盘按 ~15 FPS 静默批量刷 KRGB 帧（不写 Flash，不刷屏日志）
            const now = performance.now();
            if (
              get().connectionMode === 'webhid' &&
              activeTransport &&
              !musicPushing &&
              now - lastMusicPushTime >= 66
            ) {
              lastMusicPushTime = now;
              musicPushing = true;
              const pkts = encodeBatchKeyRgbPackets(frame.hardwareEntries);
              activeTransport
                .sendStreamPackets(pkts)
                .finally(() => {
                  musicPushing = false;
                });
            }
          },
          (reason) => {
            set({
              musicActive: false,
              musicBands: new Array(16).fill(0),
              musicKeyColors: {},
              musicError: reason ?? null,
            });
          }
        );

        set({ musicActive: true, musicSource: source, musicError: null });
        pushLog(
          'INFO',
          `真·音乐律动已启动（音源: ${
            source === 'system' ? '系统/网页音频' : source === 'mic' ? '麦克风拾音' : '内置节拍演示'
          }）`
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        set({ musicActive: false, musicError: msg });
        pushLog('WARN', `音乐律动启动失败: ${msg}`);
      }
    },

    stopMusicRhythm: () => {
      musicEngine.stop();
      set({
        musicActive: false,
        musicBands: new Array(16).fill(0),
        musicKeyColors: {},
        musicError: null,
      });
      pushLog('INFO', '已停止音乐律动');
    },

    setMusicStyle: (style) => set({ musicStyle: style }),
    setMusicSensitivity: (val) => set({ musicSensitivity: val }),

    setSelectedPerKeyColor: (color) => {
      const { selectedKeyIds } = get();
      if (!selectedKeyIds.length) return;
      updateCurrentProfile((p) => {
        const nextPerKey = { ...p.lighting.perKeyColors };
        selectedKeyIds.forEach((id) => {
          nextPerKey[id] = color;
        });
        return { ...p, lighting: { ...p.lighting, perKeyColors: nextPerKey } };
      });
      selectedKeyIds.forEach((id) => {
        activeTransport?.sendPacket(
          encodeSetSingleKeyRgb(id, color),
          `写入单键 RGB: 键#${id} -> ${color}`
        );
      });
      activeTransport?.sendPacket(encodeSaveCustomLighting(), '保存自定义单键 RGB 到闪存');
    },

    clearPerKeyColors: () => {
      updateCurrentProfile((p) => ({
        ...p,
        lighting: { ...p.lighting, perKeyColors: {} },
      }));
    },

    updatePerformance: (patch) => {
      const { activeProfileIndex } = get();
      updateCurrentProfile((p) => ({
        ...p,
        performance: { ...p.performance, ...patch },
        lighting:
          patch.sleepMinutes !== undefined
            ? { ...p.lighting, sleepDelay: patch.sleepMinutes }
            : p.lighting,
      }));
      const updatedProfile = get().profiles[activeProfileIndex];
      const nextPerf = updatedProfile.performance;

      // 仅按实际改动字段按需下发，避免勾选开关时误发回报率引起键盘重启
      if (patch.pollingRate !== undefined) {
        activeTransport?.sendPacket(
          encodePollingRate(nextPerf.pollingRate),
          `更新 USB 回报率：${nextPerf.pollingRate}Hz`
        );
      }
      if (patch.osMode !== undefined) {
        activeTransport?.sendPacket(
          encodeOsMode(nextPerf.osMode),
          `切换系统布局：${nextPerf.osMode === 'mac' ? 'macOS' : 'Windows'}`
        );
      }
      if (patch.winLock !== undefined) {
        activeTransport?.sendPacket(
          encodeWinLock(nextPerf.winLock),
          `锁定 Windows 键：${nextPerf.winLock ? '开启' : '关闭'}`
        );
      }
      if (patch.sleepMinutes !== undefined && updatedProfile.lighting.mode !== 999) {
        activeTransport?.sendPacket(
          encodeSetLighting(activeProfileIndex, updatedProfile.lighting),
          `更新无操作灯光休眠：${nextPerf.sleepMinutes === 0 ? '永不休眠' : `${nextPerf.sleepMinutes} 分钟`}`
        );
      }
    },

    upsertMacro: (macro) => {
      updateCurrentProfile((p) => {
        const exists = p.macros.some((m) => m.id === macro.id);
        return {
          ...p,
          macros: exists ? p.macros.map((m) => (m.id === macro.id ? macro : m)) : [...p.macros, macro],
        };
      });
      pushLog('INFO', `已保存宏「${macro.name}」(${macro.steps.length} 步)`);
    },

    deleteMacro: (id) => {
      updateCurrentProfile((p) => ({
        ...p,
        macros: p.macros.filter((m) => m.id !== id),
      }));
    },

    exportCurrentProfileJson: () => {
      const { profiles, activeProfileIndex } = get();
      return JSON.stringify(
        {
          device: 'VGN Flash 75 HE Pro',
          exportedAt: new Date().toISOString(),
          profile: profiles[activeProfileIndex],
        },
        null,
        2
      );
    },

    importProfileJson: (jsonStr) => {
      try {
        const parsed = JSON.parse(jsonStr);
        const imported = (parsed.profile ?? parsed) as Partial<KeyboardProfile>;
        if (!imported || typeof imported !== 'object' || (!imported.magnetic && !imported.lighting)) {
          return { ok: false, message: 'JSON 格式不符合 VGN 闪电75 HE Pro 配置文件规范' };
        }
        updateCurrentProfile((current) => normalizeProfile(imported, current.id));
        pushLog('INFO', `已成功导入配置文件: ${imported.name || '自定义配置'}`);
        return { ok: true, message: '导入成功，已应用到当前板载配置槽位' };
      } catch (err) {
        return {
          ok: false,
          message: `解析 JSON 失败: ${err instanceof Error ? err.message : String(err)}`,
        };
      }
    },

    factoryReset: async () => {
      const fresh = createInitialProfiles();
      saveProfiles(fresh);
      set({ profiles: fresh, activeProfileIndex: 0 });
      await activeTransport?.sendPacket(encodeFactoryReset(), '执行键盘出厂重置');
      pushLog('INFO', '已恢复全部 4 组板载配置至出厂默认值');
    },
  };
});
