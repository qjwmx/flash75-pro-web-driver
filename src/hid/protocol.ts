import {
  GlobalMagneticConfig,
  LightingConfig,
  MagneticKeyConfig,
  PerformanceConfig,
  PhysicalKeyDef,
  SocdBinding,
} from '../types/keyboard';
import { DEFAULT_SPARKLINK_COLORS, DEVICE_SPEC, KEY_BY_ID } from '../devices/flash75HePro';

/**
 * VGN 闪电75 HE Pro (VID=0x25AA, PID=0x1001, UsagePage=0xFFA0, ReportId=0)
 * 真实 Sparklink 64 字节 HID 二进制协议实现（提取自官方 VGN Web HUB）
 *
 * 帧格式 (64 Bytes, sendReport(0, packet)):
 * [0]     帧头 0x5C (92)
 * [1]     载荷长度 (LEN)
 * [2]     顶层命令字 (KB2_CMD_*)
 * [3]     校验和: (53 + 92 + LEN + CMD + (LEN > 0 && LEN <= 252 ? payload[LEN - 1] : 0)) & 0xFF
 * [4..63] 载荷数据 (零填充至 64 字节)
 */
export const KB2_CMD = {
  CMD: 0,           // 通用控制命令 (OrderType)
  SYNC: 1,          // 设备握手同步
  RM6X21: 18,       // 6x21 实时霍尔行程与校准矩阵读取
  PRGB: 24,         // 主区 RGB 灯效设置
  LOGORGB: 25,      // Logo RGB
  MACRO: 32,        // 宏数据
  MACRO_MODE: 33,   // 宏模式
  KEY: 35,          // 单键参数/改键/行程/RT (Layout)
  MT: 36,           // MT 长短按
  TGL: 37,          // TGL 切换
  DKS: 38,          // DKS 动态键程
  DB: 41,           // 全局触发行程与上下死区
  KRGB: 42,         // 单键自定义 RGB
  DEFKEY: 43,       // 恢复默认键位
  SOCD: 44,         // SOCD 急停
} as const;

export const ORDER_TYPE = {
  PROTOCOL_VERSION: 1,
  SAVING_PARAMETER: 2,
  CLEAR_CALIBRATION_DATA: 4, // 清除霍尔校准数据
  START_CALIBRATION: 12,
  CLOSE_CALIBRATION: 13,
  RESTORE_FACTORY_SETTINGS: 17,
  LOCK_WIN_KEY: 32,
  PRECISION_STROKE: 37,
  KEYBOARD_NAME: 38,
  SET_WIN_MODEL: 48,
  SET_MAC_MODEL: 49,
  TOP_DEAD_SWITCH: 52, // 顶部 0 死区保护开关
  ROES: 80,         // 回报率
  CONFIG: 112,      // 切换板载配置 Profile (0..3)
} as const;

export const KEY_LAYOUT = {
  Fn0: 0,
  Fn1: 1,
  DB0: 4,     // 单键触发行程 (um)
  Mode: 8,    // 触发模式 (high 4bit: 0=global, 1=single, 2=rt | low 4bit: advancedMode)
  RTP: 20,    // RT 按下灵敏度 (um)
  RTR: 21,    // RT 抬起重置灵敏度 (um)
  DP: 22,     // 单键按下死区 (um)
  DR: 23,     // 单键抬起死区 (um)
  AXIS: 25,   // 磁轴轴体 ID
} as const;

export function bytesToHex(bytes: Uint8Array | ArrayLike<number>): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join(' ');
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.replace(/[^0-9a-fA-F]/g, '');
  if (clean.length % 2 !== 0) {
    throw new Error('Hex 字符串长度必须为偶数');
  }
  const out = new Uint8Array(Math.max(DEVICE_SPEC.reportSize, clean.length / 2));
  for (let i = 0; i < clean.length / 2 && i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/** 官方 Sparklink 校验和公式 (sn) */
export function computeSparklinkChecksum(len: number, cmd: number, payload: number[]): number {
  let sum = 53 + 92 + len + cmd;
  if (len > 0 && len <= 252) {
    sum += payload[len - 1] & 0xff;
  }
  return sum & 0xff;
}

/** 构造官方 64 字节 Sparklink 数据包 (an) */
function buildSparklinkPacket(cmd: number, payload: number[]): Uint8Array {
  const len = payload.length;
  const checksum = computeSparklinkChecksum(len, cmd, payload);
  const packet = new Uint8Array(DEVICE_SPEC.reportSize).fill(0);
  packet[0] = 0x5c; // 92
  packet[1] = len & 0xff;
  packet[2] = cmd & 0xff;
  packet[3] = checksum;
  for (let i = 0; i < len && i + 4 < packet.length; i++) {
    packet[4 + i] = payload[i] & 0xff;
  }
  return packet;
}

function encodeMicrons(mm: number): [number, number] {
  const um = Math.max(0, Math.min(4000, Math.round(mm * 1000)));
  return [um & 0xff, (um >> 8) & 0xff];
}

function parseHexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2) || 'c0', 16);
  const g = parseInt(clean.slice(2, 4) || 'df', 16);
  const b = parseInt(clean.slice(4, 6) || '16', 16);
  return [r, g, b];
}

function buildOrderPacket(orderType: number, args: number[] = []): Uint8Array {
  return buildSparklinkPacket(KB2_CMD.CMD, [orderType, ...args, 0xff, 0xff]);
}

const dynamicHidCodeMap = new Map<number, number>();

/** 将真机 defKey() 读出的动态键码同步到协议层 */
export function syncDynamicHidCodes(keys: PhysicalKeyDef[]): void {
  dynamicHidCodeMap.clear();
  for (const k of keys) {
    dynamicHidCodeMap.set(k.id, k.hidCode);
  }
}

function getHidCode(keyId: number): number {
  return dynamicHidCodeMap.get(keyId) ?? KEY_BY_ID.get(keyId)?.hidCode ?? keyId;
}

/** 改键面板标签 -> 标准 USB HID Usage ID 映射表 */
const LABEL_TO_HID_USAGE: Record<string, number> = {
  A: 0x04, B: 0x05, C: 0x06, D: 0x07, E: 0x08, F: 0x09, G: 0x0a, H: 0x0b,
  I: 0x0c, J: 0x0d, K: 0x0e, L: 0x0f, M: 0x10, N: 0x11, O: 0x12, P: 0x13,
  Q: 0x14, R: 0x15, S: 0x16, T: 0x17, U: 0x18, V: 0x19, W: 0x1a, X: 0x1b,
  Y: 0x1c, Z: 0x1d,
  '1': 0x1e, '2': 0x1f, '3': 0x20, '4': 0x21, '5': 0x22,
  '6': 0x23, '7': 0x24, '8': 0x25, '9': 0x26, '0': 0x27,
  ENTER: 0x28, ESC: 0x29, BACKSPACE: 0x2a, TAB: 0x2b, SPACE: 0x2c,
  '-': 0x2d, '=': 0x2e, '[': 0x2f, ']': 0x30, '\\': 0x31,
  ';': 0x33, "'": 0x34, '`': 0x35, ',': 0x36, '.': 0x37, '/': 0x38,
  CAPS: 0x39, 'CAPS LOCK': 0x39,
  F1: 0x3a, F2: 0x3b, F3: 0x3c, F4: 0x3d, F5: 0x3e, F6: 0x3f,
  F7: 0x40, F8: 0x41, F9: 0x42, F10: 0x43, F11: 0x44, F12: 0x45,
  'PRINT SCREEN': 0x46, PRTSC: 0x46, SCREENSHOT: 0x46,
  INS: 0x49, INSERT: 0x49, HOME: 0x4a, PGUP: 0x4b,
  DEL: 0x4c, DELETE: 0x4c, END: 0x4d, PGDN: 0x4e,
  '→': 0x4f, '←': 0x50, '↓': 0x51, '↑': 0x52,
  CTRL: 0xe0, 'LEFT CTRL': 0xe0, SHIFT: 0xe1, 'LEFT SHIFT': 0xe1,
  ALT: 0xe2, 'LEFT ALT': 0xe2, WIN: 0xe3, 'LEFT WIN': 0xe3,
  'RIGHT CTRL': 0xe4, 'RIGHT SHIFT': 0xe5, 'RIGHT ALT': 0xe6, 'RIGHT WIN': 0xe7,
  FN: 0xfe,
  DISABLED: 0x00,
  // 常见多媒体/鼠标控制扩展码
  'PLAY/PAUSE': 0xcd, NEXT: 0xb5, PREV: 0xb6, MUTE: 0xe2,
  'VOL+': 0xe9, 'VOL-': 0xea, CALC: 0x92,
  MOUSE_L: 0xf1, MOUSE_R: 0xf2, MOUSE_M: 0xf3,
  WHEEL_UP: 0xf4, WHEEL_DOWN: 0xf5, MOUSE_B4: 0xf6, MOUSE_B5: 0xf7,
};

export function resolveLabelToHidUsage(label: string): number {
  const upper = label.trim().toUpperCase();
  if (upper in LABEL_TO_HID_USAGE) {
    return LABEL_TO_HID_USAGE[upper];
  }
  // 兼容双字符键帽如 "1!" -> "1"
  if (upper.length === 2 && upper[0] in LABEL_TO_HID_USAGE) {
    return LABEL_TO_HID_USAGE[upper[0]];
  }
  return 0x00;
}

/** 设备握手同步包 (KB2_CMD_SYNC) */
export function encodeGetDeviceInfo(): Uint8Array {
  return buildSparklinkPacket(KB2_CMD.SYNC, [1, 2, 3, 4, 0xff, 0xff]);
}

/** 切换板载配置 Profile 0..3 */
export function encodeSwitchProfile(profileIndex: number): Uint8Array {
  return buildOrderPacket(ORDER_TYPE.CONFIG, [profileIndex & 0x03]);
}

/**
 * 真实星闪 (Sparklink) VGN 闪电75 HE Pro RGB 主区灯效编码 (KB2_CMD_PRGB = 24)
 * 严格遵循官方 BGR + 0xFF 7色槽、flags 位图、0-4 亮度/速度挡位、mode 0..21、chroma(staticColor=7) 及 sleepDelay
 */
export function encodeSetLighting(_profileIndex: number, cfg: LightingConfig): Uint8Array {
  const isOff = cfg.mode === -1 || cfg.brightness === 0;
  const open = !isOff;
  const direction = cfg.direction === 'rtl';
  const superResponse = false;

  const palette =
    Array.isArray(cfg.colors) && cfg.colors.length >= 7
      ? cfg.colors
      : DEFAULT_SPARKLINK_COLORS;

  const colorBytes: number[] = [];
  for (let i = 0; i < 7; i++) {
    const [r, g, b] = parseHexToRgb(palette[i] || '#ffffff');
    // 星闪官方协议严格为 B, G, R, 0xFF 顺序
    colorBytes.push(b, g, r, 0xff);
  }

  let flags = 0;
  if (open) flags |= 1;
  if (direction) flags |= 2;
  if (superResponse) flags |= 16;

  // 官方亮度与速度为 0..4 挡位
  const luminance = isOff ? 0 : Math.max(0, Math.min(4, Math.round((cfg.brightness / 100) * 4)));
  const speed = Math.max(0, Math.min(4, Math.round((cfg.speed / 100) * 4)));
  const mode = isOff ? 0 : Math.max(0, Math.min(21, cfg.mode));
  const sleepDelay = Math.max(0, Math.min(120, cfg.sleepDelay ?? 0));

  // 官方规则: dynamic (1..20) 且非熠熠生辉(7) 时 staticColor=0; static(0)或熠熠生辉(7)支持 chroma(7) 或 0..6 色槽
  const supportsColor = mode === 0 || mode === 7;
  const staticColor = supportsColor
    ? cfg.chroma
      ? 7
      : Math.max(0, Math.min(6, cfg.staticColor ?? 0))
    : 0;

  const payload = [
    1,             // 1 = 写入 (jr(false))
    0, 0, 0, 0,    // 4 字节保留
    ...colorBytes, // 28 字节 (7 * 4)
    0, 0, 0, 0,    // 4 字节保留
    flags,
    luminance,
    mode,
    speed,
    sleepDelay,
    staticColor,
  ];

  return buildSparklinkPacket(KB2_CMD.PRGB, payload);
}

/** 写入单键自定义 RGB (KB2_CMD_KRGB = 42) */
export function encodeSetSingleKeyRgb(keyId: number, hexColor: string): Uint8Array {
  const [r, g, b] = parseHexToRgb(hexColor);
  return buildSparklinkPacket(KB2_CMD.KRGB, [1, getHidCode(keyId), r, g, b]);
}

/**
 * 星闪批量单键实时刷色 (KB2_CMD_KRGB = 42，不写 Flash，专用于音乐律动高速推帧)
 * 每包最多 14 颗键 (1 + 14*4 = 57B)，自动拆分为多包
 */
export function encodeBatchKeyRgbPackets(
  entries: { hidCode: number; r: number; g: number; b: number }[]
): Uint8Array[] {
  const CHUNK_SIZE = 14;
  const packets: Uint8Array[] = [];
  for (let i = 0; i < entries.length; i += CHUNK_SIZE) {
    const chunk = entries.slice(i, i + CHUNK_SIZE);
    const payload: number[] = [1]; // 1 = 写入
    for (const item of chunk) {
      payload.push(item.hidCode & 0xff, item.r & 0xff, item.g & 0xff, item.b & 0xff);
    }
    const pkt = buildSparklinkPacket(KB2_CMD.KRGB, payload);
    // 官方 cmdKRGB 规范：尾部未用字节填 0xFF
    for (let j = 4 + payload.length; j < pkt.length; j++) {
      pkt[j] = 0xff;
    }
    packets.push(pkt);
  }
  return packets;
}

/** 保存单键自定义 RGB 到闪存 (key=254, r=254, g=254, b=254) */
export function encodeSaveCustomLighting(): Uint8Array {
  return buildSparklinkPacket(KB2_CMD.KRGB, [1, 254, 254, 254, 254]);
}

/** 全局触发行程 & 死区 (KB2_CMD_DB = 41) */
export function encodeSetGlobalMagnetic(cfg: GlobalMagneticConfig): Uint8Array {
  const [actLo, actHi] = encodeMicrons(cfg.actuation);
  const [topLo, topHi] = encodeMicrons(cfg.pressDead);
  const [botLo, botHi] = encodeMicrons(cfg.releaseDead);
  return buildSparklinkPacket(KB2_CMD.DB, [
    1,
    0, 0,
    actLo, actHi,
    topLo, topHi,
    botLo, botHi,
    0, 0, 0, 0, 0, 0,
  ]);
}

/** 星闪顶部 0 死区开关 (ORDER_TYPE_TOP_DEAD_SWITCH = 52) */
export function encodeTopDeadSwitch(enabled: boolean): Uint8Array {
  return buildOrderPacket(ORDER_TYPE.TOP_DEAD_SWITCH, [enabled ? 1 : 0]);
}

/** 单键轴体选择 (Layout_AXIS = 25) */
export function encodeSetKeyAxis(keyId: number, axisId: number): Uint8Array {
  return encodeKeyLayout(keyId, KEY_LAYOUT.AXIS, axisId);
}

/** 单键 Layout 参数包 (KB2_CMD_KEY = 35) */
export function encodeKeyLayout(keyId: number, layout: number, value: number): Uint8Array {
  return buildSparklinkPacket(KB2_CMD.KEY, [
    1,
    getHidCode(keyId),
    layout & 0xff,
    value & 0xff,
    (value >> 8) & 0xff,
  ]);
}

/**
 * 严格按星闪官方三模式 (global=0 / single=1 / rt=2) 生成单键磁轴下发包
 */
export function encodeSetMagneticKeyPackets(
  keyId: number,
  cfg: MagneticKeyConfig
): { packet: Uint8Array; label: string }[] {
  const touchCode = cfg.touchMode === 'rt' ? 2 : cfg.touchMode === 'single' ? 1 : 0;
  const modeVal = touchCode << 4;
  const actUm = Math.round(cfg.actuation * 1000);
  const rtpUm = Math.round(cfg.rtPress * 1000);
  const rtrUm = Math.round(cfg.rtRelease * 1000);
  const dpUm = Math.round(cfg.topDeadzone * 1000);
  const drUm = Math.round(cfg.bottomDeadzone * 1000);

  const list: { packet: Uint8Array; label: string }[] = [
    {
      packet: encodeKeyLayout(keyId, KEY_LAYOUT.Mode, modeVal),
      label: `键#${keyId} 切换星闪模式 (${cfg.touchMode.toUpperCase()})`,
    },
  ];

  if (cfg.touchMode === 'single' || cfg.touchMode === 'rt') {
    list.push(
      { packet: encodeKeyLayout(keyId, KEY_LAYOUT.DB0, actUm), label: `键#${keyId} 触发行程 ${cfg.actuation.toFixed(3)}mm` },
      { packet: encodeKeyLayout(keyId, KEY_LAYOUT.DP, dpUm), label: `键#${keyId} 按下死区 ${cfg.topDeadzone.toFixed(3)}mm` },
      { packet: encodeKeyLayout(keyId, KEY_LAYOUT.DR, drUm), label: `键#${keyId} 抬起死区 ${cfg.bottomDeadzone.toFixed(3)}mm` }
    );
  }

  if (cfg.touchMode === 'rt') {
    list.push(
      { packet: encodeKeyLayout(keyId, KEY_LAYOUT.RTP, rtpUm), label: `键#${keyId} RT按下 ${cfg.rtPress.toFixed(3)}mm` },
      { packet: encodeKeyLayout(keyId, KEY_LAYOUT.RTR, rtrUm), label: `键#${keyId} RT抬起 ${cfg.rtRelease.toFixed(3)}mm` }
    );
  }
  return list;
}

/** SOCD 急停绑定 (KB2_CMD_SOCD = 44) */
export function encodeSetSocd(_profileIndex: number, binding: SocdBinding, _slotIndex: number): Uint8Array {
  const modeMap = { last: 0, neutral: 1, keyA: 2, keyB: 3 } as const;
  const hidA = getHidCode(binding.keyA);
  const hidB = getHidCode(binding.keyB);
  return buildSparklinkPacket(KB2_CMD.SOCD, [
    1,
    binding.keyA,
    binding.keyB,
    hidA & 0xff,
    (hidA >> 8) & 0xff,
    hidB & 0xff,
    (hidB >> 8) & 0xff,
    binding.enabled ? 1 : 0,
    modeMap[binding.priority],
    0, 0,
  ]);
}

/** 改键 (KB2_CMD_KEY = 35, Layout_Fn0 / Layout_Fn1) */
export function encodeSetKeymap(
  _profileIndex: number,
  layer: 0 | 1,
  keyId: number,
  hidUsage: number
): Uint8Array {
  return encodeKeyLayout(keyId, layer === 0 ? KEY_LAYOUT.Fn0 : KEY_LAYOUT.Fn1, hidUsage);
}

/** 单独设置 USB 回报率 (ORDER_TYPE_ROES = 80) */
export function encodePollingRate(rate: PerformanceConfig['pollingRate']): Uint8Array {
  const rateCode = rate === 8000 ? 0 : rate === 4000 ? 1 : rate === 2000 ? 2 : 3;
  return buildOrderPacket(ORDER_TYPE.ROES, [rateCode]);
}

/** 单独设置系统模式 (Win = 48 / Mac = 49) */
export function encodeOsMode(osMode: PerformanceConfig['osMode']): Uint8Array {
  return buildOrderPacket(
    osMode === 'mac' ? ORDER_TYPE.SET_MAC_MODEL : ORDER_TYPE.SET_WIN_MODEL,
    [1]
  );
}

/** 单独设置锁定 Windows 键 (ORDER_TYPE_LOCK_WIN_KEY = 32) */
export function encodeWinLock(locked: boolean): Uint8Array {
  return buildOrderPacket(ORDER_TYPE.LOCK_WIN_KEY, [locked ? 1 : 0]);
}

/** 性能与系统模式批量设置 (兼容导出) */
export function encodeSetPerformance(_profileIndex: number, cfg: PerformanceConfig): Uint8Array[] {
  return [
    encodePollingRate(cfg.pollingRate),
    encodeOsMode(cfg.osMode),
    encodeWinLock(cfg.winLock),
  ];
}

export function encodeCalibration(action: 'start' | 'finish'): Uint8Array {
  return buildOrderPacket(
    action === 'start' ? ORDER_TYPE.START_CALIBRATION : ORDER_TYPE.CLOSE_CALIBRATION
  );
}

/** 清除键盘板载霍尔校准数据 (ORDER_TYPE_CLEAR_CALIBRATION_DATA = 4) */
export function encodeClearCalibration(): Uint8Array {
  return buildOrderPacket(ORDER_TYPE.CLEAR_CALIBRATION_DATA);
}

/**
 * 星闪 6x21 实时行程/校准矩阵查询包 (KB2_CMD_RM6X21 = 18)
 * subType: 2=实时行程(mm), 3=按键状态, 6=校准值 | page: 1(前3行) / 2(后3行)
 */
export function encodeRm6x21(subType: 2 | 3 | 6, page: 1 | 2): Uint8Array {
  return buildSparklinkPacket(KB2_CMD.RM6X21, [subType, page, 0xff, 0xff]);
}

/**
 * 标准 USB HID Usage ID -> 键帽标签与 KeyboardEvent.code 映射表
 * 用于解析 KB2_CMD_DEFKEY (43) 从实体键盘固件读出的真实按键布局
 */
export const HID_USAGE_TABLE: Record<number, { label: string; code: string }> = {
  0x04: { label: 'A', code: 'KeyA' },
  0x05: { label: 'B', code: 'KeyB' },
  0x06: { label: 'C', code: 'KeyC' },
  0x07: { label: 'D', code: 'KeyD' },
  0x08: { label: 'E', code: 'KeyE' },
  0x09: { label: 'F', code: 'KeyF' },
  0x0a: { label: 'G', code: 'KeyG' },
  0x0b: { label: 'H', code: 'KeyH' },
  0x0c: { label: 'I', code: 'KeyI' },
  0x0d: { label: 'J', code: 'KeyJ' },
  0x0e: { label: 'K', code: 'KeyK' },
  0x0f: { label: 'L', code: 'KeyL' },
  0x10: { label: 'M', code: 'KeyM' },
  0x11: { label: 'N', code: 'KeyN' },
  0x12: { label: 'O', code: 'KeyO' },
  0x13: { label: 'P', code: 'KeyP' },
  0x14: { label: 'Q', code: 'KeyQ' },
  0x15: { label: 'R', code: 'KeyR' },
  0x16: { label: 'S', code: 'KeyS' },
  0x17: { label: 'T', code: 'KeyT' },
  0x18: { label: 'U', code: 'KeyU' },
  0x19: { label: 'V', code: 'KeyV' },
  0x1a: { label: 'W', code: 'KeyW' },
  0x1b: { label: 'X', code: 'KeyX' },
  0x1c: { label: 'Y', code: 'KeyY' },
  0x1d: { label: 'Z', code: 'KeyZ' },
  0x1e: { label: '1', code: 'Digit1' },
  0x1f: { label: '2', code: 'Digit2' },
  0x20: { label: '3', code: 'Digit3' },
  0x21: { label: '4', code: 'Digit4' },
  0x22: { label: '5', code: 'Digit5' },
  0x23: { label: '6', code: 'Digit6' },
  0x24: { label: '7', code: 'Digit7' },
  0x25: { label: '8', code: 'Digit8' },
  0x26: { label: '9', code: 'Digit9' },
  0x27: { label: '0', code: 'Digit0' },
  0x28: { label: 'ENTER', code: 'Enter' },
  0x29: { label: 'ESC', code: 'Escape' },
  0x2a: { label: 'BACKSPACE', code: 'Backspace' },
  0x2b: { label: 'TAB', code: 'Tab' },
  0x2c: { label: 'SPACE', code: 'Space' },
  0x2d: { label: '-', code: 'Minus' },
  0x2e: { label: '=', code: 'Equal' },
  0x2f: { label: '[', code: 'BracketLeft' },
  0x30: { label: ']', code: 'BracketRight' },
  0x31: { label: '\\', code: 'Backslash' },
  0x33: { label: ';', code: 'Semicolon' },
  0x34: { label: "'", code: 'Quote' },
  0x35: { label: '`', code: 'Backquote' },
  0x36: { label: ',', code: 'Comma' },
  0x37: { label: '.', code: 'Period' },
  0x38: { label: '/', code: 'Slash' },
  0x39: { label: 'CAPS', code: 'CapsLock' },
  0x3a: { label: 'F1', code: 'F1' },
  0x3b: { label: 'F2', code: 'F2' },
  0x3c: { label: 'F3', code: 'F3' },
  0x3d: { label: 'F4', code: 'F4' },
  0x3e: { label: 'F5', code: 'F5' },
  0x3f: { label: 'F6', code: 'F6' },
  0x40: { label: 'F7', code: 'F7' },
  0x41: { label: 'F8', code: 'F8' },
  0x42: { label: 'F9', code: 'F9' },
  0x43: { label: 'F10', code: 'F10' },
  0x44: { label: 'F11', code: 'F11' },
  0x45: { label: 'F12', code: 'F12' },
  0x46: { label: 'Print Screen', code: 'PrintScreen' },
  0x47: { label: 'ScrLk', code: 'ScrollLock' },
  0x48: { label: 'Pause', code: 'Pause' },
  0x49: { label: 'Insert', code: 'Insert' },
  0x4a: { label: 'Home', code: 'Home' },
  0x4b: { label: 'PgUp', code: 'PageUp' },
  0x4c: { label: 'Del', code: 'Delete' },
  0x4d: { label: 'End', code: 'End' },
  0x4e: { label: 'PgDn', code: 'PageDown' },
  0x4f: { label: '→', code: 'ArrowRight' },
  0x50: { label: '←', code: 'ArrowLeft' },
  0x51: { label: '↓', code: 'ArrowDown' },
  0x52: { label: '↑', code: 'ArrowUp' },
  0x65: { label: 'Menu', code: 'ContextMenu' },
  0xe0: { label: 'Left Ctrl', code: 'ControlLeft' },
  0xe1: { label: 'Left Shift', code: 'ShiftLeft' },
  0xe2: { label: 'Left Alt', code: 'AltLeft' },
  0xe3: { label: 'Left Win', code: 'MetaLeft' },
  0xe4: { label: 'Right Ctrl', code: 'ControlRight' },
  0xe5: { label: 'Right Shift', code: 'ShiftRight' },
  0xe6: { label: 'Right Alt', code: 'AltRight' },
  0xe7: { label: 'Right Win', code: 'MetaRight' },
  0xf0: { label: 'Fn', code: 'Fn' },
  0xf1: { label: 'Fn', code: 'Fn' },
  0xfe: { label: 'Fn', code: 'Fn' },
  0xff: { label: 'Fn', code: 'Fn' },
};

/** 读取键盘真实物理键位矩阵 (KB2_CMD_DEFKEY = 43) */
export function encodeDefKey(rowA: number, rowB: number): Uint8Array {
  return buildSparklinkPacket(KB2_CMD.DEFKEY, [0, rowA, rowB]);
}

export interface DefKeyEntry {
  keyValue: number;
  row: number;
  col: number;
}

/** 解析 KB2_CMD_DEFKEY (43) 回包：返回两行有效按键的 (keyValue, row, col) */
export function parseDefKeyResponse(packet: Uint8Array): [DefKeyEntry[], DefKeyEntry[]] {
  // 去掉 4 字节帧头 [0x5C, len, cmd, checksum]
  const payload = packet.length >= 49 && packet[0] === 0x5c ? packet.slice(4) : packet;
  const rowA = payload[1] ?? 0;
  const rowB = payload[23] ?? 1;
  const keysA = payload.slice(2, 23);
  const keysB = payload.slice(24, 45);
  const resA: DefKeyEntry[] = [];
  const resB: DefKeyEntry[] = [];

  keysA.forEach((keyValue, col) => {
    if (keyValue !== 0 && keyValue !== 255) {
      resA.push({ keyValue, row: rowA, col });
    }
  });
  keysB.forEach((keyValue, col) => {
    if (keyValue !== 0 && keyValue !== 255) {
      resB.push({ keyValue, row: rowB, col });
    }
  });
  return [resA, resB];
}

/**
 * 解析星闪 RM6X21 3 连 64 字节分包回包为 3 行 x 21 列毫米行程数组
 * 对应官方 sparklink.js getRm6X21data(raw.slice(4))
 */
export function parseRm6x21Travel3Rows(packets: Uint8Array[]): number[][] | null {
  if (!packets.length) return null;
  const totalLen = packets.reduce((acc, p) => acc + p.length, 0);
  const merged = new Uint8Array(totalLen);
  let offset = 0;
  for (const p of packets) {
    merged.set(p, offset);
    offset += p.length;
  }
  const body = merged.slice(4); // 跳过首包 4 字节帧头
  if (body.length < 2 + 3 * 21 * 2) return null;
  const subType = body[1];
  if (subType !== 2 && subType !== 6) return null;

  const data = body.slice(2);
  const rows: number[][] = [];
  for (let r = 0; r < 3; r++) {
    const rowArr: number[] = [];
    for (let c = 0; c < 21; c++) {
      const idx = 2 * r * 21 + 2 * c;
      const um = (data[idx + 1] << 8) | data[idx];
      rowArr.push(Number((um / 1000).toFixed(3)));
    }
    rows.push(rowArr);
  }
  return rows;
}

export function encodeFactoryReset(): Uint8Array {
  return buildOrderPacket(ORDER_TYPE.RESTORE_FACTORY_SETTINGS);
}
