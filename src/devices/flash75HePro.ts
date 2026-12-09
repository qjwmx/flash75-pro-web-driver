import {
  GlobalMagneticConfig,
  MagneticKeyConfig,
  PhysicalKeyDef,
  SparklinkAxisDef,
  SparklinkLightModeDef,
} from '../types/keyboard';

export const DEFAULT_GLOBAL_MAGNETIC: GlobalMagneticConfig = {
  actuation: 1.5,
  pressDead: 0.05,
  releaseDead: 0.05,
  topDeadSwitch: false,
};

/** VGN 闪电75 HE Pro 支持的星闪热插拔磁轴轴体列表 (Layout_AXIS = 25) */
export const SPARKLINK_AXIS_LIST: SparklinkAxisDef[] = [
  { id: 0, name: '磁玉 Pro 轴 (原装)', brand: '佳达隆', totalTravelMm: 3.5, desc: '闪电75 HE Pro 原装，高磁通稳精度' },
  { id: 1, name: '磁玉 Gaming 轴', brand: '佳达隆', totalTravelMm: 3.5, desc: '麻将音短行程电竞磁轴' },
  { id: 2, name: '万磁王轴', brand: 'TTC', totalTravelMm: 3.5, desc: '长弹簧强回弹，FPS 高频连点' },
  { id: 3, name: '凯华神源磁轴', brand: '凯华', totalTravelMm: 3.8, desc: '线性顺滑，全行程均衡' },
  { id: 4, name: '佳达隆磁白轴', brand: '佳达隆', totalTravelMm: 4.0, desc: '轻压力克数，办公游戏兼顾' },
];

export const DEFAULT_SPARKLINK_COLORS: string[] = [
  '#c0df16',
  '#ff0000',
  '#00ff00',
  '#00d4ff',
  '#7f00ff',
  '#ff8800',
  '#ffffff',
];

/**
 * 星闪 (Sparklink) 官方 VGN 闪电75 HE Pro 完整 23 种灯光模式表
 * value 直接对应固件 KB2_CMD_PRGB (24) 的 mode 字段
 */
export const SPARKLINK_LIGHT_MODES: SparklinkLightModeDef[] = [
  { value: 0, code: 'cl', name: '常亮', category: 'static', disableDirection: true, disableSpeed: true },
  { value: 1, code: 'bwd', name: '波纹荡漾', category: 'dynamic', disableChroma: true, disableColor: true },
  { value: 2, code: 'cqcl', name: '潮起潮落', category: 'dynamic', disableChroma: true, disableColor: true },
  { value: 3, code: 'lyq', name: '涟漪轻漾', category: 'dynamic', disableChroma: true, disableColor: true },
  { value: 4, code: 'xzfb', name: '旋转风暴', category: 'dynamic', disableChroma: true, disableColor: true },
  { value: 5, code: 'xych', name: '幸运彩虹', category: 'dynamic', disableChroma: true, disableColor: true },
  { value: 6, code: 'sych', name: '闪耀彩虹', category: 'dynamic', disableChroma: true, disableColor: true },
  { value: 7, code: 'yyh', name: '熠熠生辉', category: 'dynamic' },
  { value: 8, code: 'ydcg', name: '移动窗格', category: 'dynamic', disableChroma: true, disableColor: true },
  { value: 9, code: 'bbd', name: '波形变换', category: 'dynamic', disableChroma: true, disableColor: true },
  { value: 10, code: 'yxhy', name: '移形换影', category: 'dynamic', disableChroma: true, disableColor: true },
  { value: 11, code: 'xyls', name: '行云流水', category: 'dynamic', disableChroma: true, disableColor: true },
  { value: 12, code: 'zxqx', name: '正弦曲线', category: 'dynamic', disableChroma: true, disableColor: true },
  { value: 13, code: 'bhqf', name: '百花齐放', category: 'dynamic', disableChroma: true, disableColor: true },
  { value: 14, code: 'blxq', name: '斑斓镶嵌', category: 'dynamic', disableChroma: true, disableColor: true },
  { value: 15, code: 'ylrz', name: '雨落如注', category: 'dynamic', disableChroma: true, disableColor: true },
  { value: 16, code: 'ydbx', name: '跃动不息', category: 'dynamic', disableChroma: true, disableColor: true },
  { value: 17, code: 'txwh', name: '踏雪无痕', category: 'reactive', disableChroma: true, disableColor: true },
  { value: 18, code: 'txxm', name: '踏雪寻梅', category: 'reactive', disableChroma: true, disableColor: true },
  { value: 19, code: 'lscy', name: '镭射穿云', category: 'reactive', disableChroma: true, disableColor: true },
  { value: 20, code: 'sbd', name: '水波荡漾', category: 'reactive', disableChroma: true, disableColor: true },
  { value: 21, code: 'zdy', name: '自定义单键', category: 'custom', disableSpeed: true, disableDirection: true, disableChroma: true },
  { value: 999, code: 'yyld', name: '音乐律动', category: 'dynamic', disableSpeed: true, disableLuminance: true, disableDirection: true, disableChroma: true },
  { value: -1, code: 'close', name: '关闭背光', category: 'off', disableSpeed: true, disableLuminance: true, disableChroma: true, disableDirection: true, disableColor: true },
];

export const SPARKLINK_SLEEP_OPTIONS: { label: string; value: number }[] = [
  { label: '永不休眠', value: 0 },
  { label: '1 分钟', value: 1 },
  { label: '2 分钟', value: 2 },
  { label: '3 分钟', value: 3 },
  { label: '5 分钟', value: 5 },
  { label: '10 分钟', value: 10 },
  { label: '15 分钟', value: 15 },
  { label: '20 分钟', value: 20 },
  { label: '25 分钟', value: 25 },
  { label: '30 分钟', value: 30 },
  { label: '45 分钟', value: 45 },
  { label: '60 分钟', value: 60 },
  { label: '120 分钟', value: 120 },
];

export const DEVICE_SPEC = {
  modelName: 'VGN 闪电75 HE Pro',
  englishName: 'VGN Flash 75 HE Pro',
  keyCount: 81,
  maxTravelMm: 3.8,
  minActuationMm: 0.1,
  maxActuationMm: 3.8,
  precisionMm: 0.001,
  /** 官方 VGN Flash75 HE Pro VID=0x25AA (9642) PID=0x1001 (4097) UsagePage=0xFFA0 (65440) */
  knownVendorIds: [0x25aa, 0x1ca6, 0x3554, 0x373b],
  knownProductIds: [0x1001, 0x0103, 0x0104, 0x0105],
  preferredUsagePages: [0xffa0, 0xffb0, 0xff60, 0xff00],
  reportSize: 64,
};

export const DEFAULT_MAGNETIC_CONFIG: MagneticKeyConfig = {
  touchMode: 'global',
  actuation: 1.5,
  rtEnabled: false,
  rtPress: 0.2,
  rtRelease: 0.2,
  continuousRt: false,
  topDeadzone: 0.05,
  bottomDeadzone: 0.05,
  axisId: 0,
};

export const FPS_PRESET_CONFIG: MagneticKeyConfig = {
  touchMode: 'rt',
  actuation: 0.2,
  rtEnabled: true,
  rtPress: 0.05,
  rtRelease: 0.05,
  continuousRt: true,
  topDeadzone: 0.02,
  bottomDeadzone: 0.02,
  axisId: 0,
};

export const ULTRA_001_PRESET_CONFIG: MagneticKeyConfig = {
  touchMode: 'rt',
  actuation: 0.1,
  rtEnabled: true,
  rtPress: 0.01,
  rtRelease: 0.01,
  continuousRt: true,
  topDeadzone: 0.01,
  bottomDeadzone: 0.01,
  axisId: 0,
};

export const OFFICE_PRESET_CONFIG: MagneticKeyConfig = {
  touchMode: 'global',
  actuation: 2.0,
  rtEnabled: false,
  rtPress: 0.3,
  rtRelease: 0.3,
  continuousRt: false,
  topDeadzone: 0.1,
  bottomDeadzone: 0.1,
  axisId: 0,
};

/**
 * VGN 闪电75 HE Pro 官方 81 键无旋钮 75% 紧凑配列（总宽 16u，1:1 对齐官方图）
 * Row 0: 15 keys (含 Print Screen + Del)
 * Row 1: 15 keys (右侧 Insert)
 * Row 2: 15 keys (右侧 PgUp)
 * Row 3: 14 keys (右侧 PgDn)
 * Row 4: 13 keys (↑ 右侧留空，无 End)
 * Row 5: 9 keys  (Left Ctrl/Win/Alt + Space + Right Alt + Fn + ←↓→)
 * Total = 81 keys (id 0..80)
 */
export const FLASH75_HE_PRO_KEYS: PhysicalKeyDef[] = [
  // Row 0 (15 keys: id 0..14)
  { id: 0, code: 'Escape', label: 'Esc', hidCode: 0x29, x: 0, y: 0, w: 1, h: 1, row: 0, col: 0 },
  { id: 1, code: 'F1', label: 'F1', hidCode: 0x3a, x: 1.25, y: 0, w: 1, h: 1, row: 0, col: 1 },
  { id: 2, code: 'F2', label: 'F2', hidCode: 0x3b, x: 2.25, y: 0, w: 1, h: 1, row: 0, col: 2 },
  { id: 3, code: 'F3', label: 'F3', hidCode: 0x3c, x: 3.25, y: 0, w: 1, h: 1, row: 0, col: 3 },
  { id: 4, code: 'F4', label: 'F4', hidCode: 0x3d, x: 4.25, y: 0, w: 1, h: 1, row: 0, col: 4 },
  { id: 5, code: 'F5', label: 'F5', hidCode: 0x3e, x: 5.5, y: 0, w: 1, h: 1, row: 0, col: 5 },
  { id: 6, code: 'F6', label: 'F6', hidCode: 0x3f, x: 6.5, y: 0, w: 1, h: 1, row: 0, col: 6 },
  { id: 7, code: 'F7', label: 'F7', hidCode: 0x40, x: 7.5, y: 0, w: 1, h: 1, row: 0, col: 7 },
  { id: 8, code: 'F8', label: 'F8', hidCode: 0x41, x: 8.5, y: 0, w: 1, h: 1, row: 0, col: 8 },
  { id: 9, code: 'F9', label: 'F9', hidCode: 0x42, x: 9.75, y: 0, w: 1, h: 1, row: 0, col: 9 },
  { id: 10, code: 'F10', label: 'F10', hidCode: 0x43, x: 10.75, y: 0, w: 1, h: 1, row: 0, col: 10 },
  { id: 11, code: 'F11', label: 'F11', hidCode: 0x44, x: 11.75, y: 0, w: 1, h: 1, row: 0, col: 11 },
  { id: 12, code: 'F12', label: 'F12', hidCode: 0x45, x: 12.75, y: 0, w: 1, h: 1, row: 0, col: 12 },
  { id: 13, code: 'PrintScreen', label: 'Print Screen', hidCode: 0x46, x: 14, y: 0, w: 1, h: 1, row: 0, col: 13 },
  { id: 14, code: 'Delete', label: 'Del', hidCode: 0x4c, x: 15, y: 0, w: 1, h: 1, row: 0, col: 14 },

  // Row 1 (15 keys: id 15..29)
  { id: 15, code: 'Backquote', label: '`~', hidCode: 0x35, x: 0, y: 1.15, w: 1, h: 1, row: 1, col: 0 },
  { id: 16, code: 'Digit1', label: '1!', hidCode: 0x1e, x: 1, y: 1.15, w: 1, h: 1, row: 1, col: 1 },
  { id: 17, code: 'Digit2', label: '2@', hidCode: 0x1f, x: 2, y: 1.15, w: 1, h: 1, row: 1, col: 2 },
  { id: 18, code: 'Digit3', label: '3#', hidCode: 0x20, x: 3, y: 1.15, w: 1, h: 1, row: 1, col: 3 },
  { id: 19, code: 'Digit4', label: '4$', hidCode: 0x21, x: 4, y: 1.15, w: 1, h: 1, row: 1, col: 4 },
  { id: 20, code: 'Digit5', label: '5%', hidCode: 0x22, x: 5, y: 1.15, w: 1, h: 1, row: 1, col: 5 },
  { id: 21, code: 'Digit6', label: '6^', hidCode: 0x23, x: 6, y: 1.15, w: 1, h: 1, row: 1, col: 6 },
  { id: 22, code: 'Digit7', label: '7&', hidCode: 0x24, x: 7, y: 1.15, w: 1, h: 1, row: 1, col: 7 },
  { id: 23, code: 'Digit8', label: '8*', hidCode: 0x25, x: 8, y: 1.15, w: 1, h: 1, row: 1, col: 8 },
  { id: 24, code: 'Digit9', label: '9(', hidCode: 0x26, x: 9, y: 1.15, w: 1, h: 1, row: 1, col: 9 },
  { id: 25, code: 'Digit0', label: '0)', hidCode: 0x27, x: 10, y: 1.15, w: 1, h: 1, row: 1, col: 10 },
  { id: 26, code: 'Minus', label: '-_', hidCode: 0x2d, x: 11, y: 1.15, w: 1, h: 1, row: 1, col: 11 },
  { id: 27, code: 'Equal', label: '=+', hidCode: 0x2e, x: 12, y: 1.15, w: 1, h: 1, row: 1, col: 12 },
  { id: 28, code: 'Backspace', label: 'Backspace', hidCode: 0x2a, x: 13, y: 1.15, w: 2, h: 1, row: 1, col: 13 },
  { id: 29, code: 'Insert', label: 'Insert', hidCode: 0x49, x: 15, y: 1.15, w: 1, h: 1, row: 1, col: 14 },

  // Row 2 (15 keys: id 30..44)
  { id: 30, code: 'Tab', label: 'Tab', hidCode: 0x2b, x: 0, y: 2.15, w: 1.5, h: 1, row: 2, col: 0 },
  { id: 31, code: 'KeyQ', label: 'Q', hidCode: 0x14, x: 1.5, y: 2.15, w: 1, h: 1, row: 2, col: 1 },
  { id: 32, code: 'KeyW', label: 'W', hidCode: 0x1a, x: 2.5, y: 2.15, w: 1, h: 1, row: 2, col: 2 },
  { id: 33, code: 'KeyE', label: 'E', hidCode: 0x08, x: 3.5, y: 2.15, w: 1, h: 1, row: 2, col: 3 },
  { id: 34, code: 'KeyR', label: 'R', hidCode: 0x15, x: 4.5, y: 2.15, w: 1, h: 1, row: 2, col: 4 },
  { id: 35, code: 'KeyT', label: 'T', hidCode: 0x17, x: 5.5, y: 2.15, w: 1, h: 1, row: 2, col: 5 },
  { id: 36, code: 'KeyY', label: 'Y', hidCode: 0x1c, x: 6.5, y: 2.15, w: 1, h: 1, row: 2, col: 6 },
  { id: 37, code: 'KeyU', label: 'U', hidCode: 0x18, x: 7.5, y: 2.15, w: 1, h: 1, row: 2, col: 7 },
  { id: 38, code: 'KeyI', label: 'I', hidCode: 0x0c, x: 8.5, y: 2.15, w: 1, h: 1, row: 2, col: 8 },
  { id: 39, code: 'KeyO', label: 'O', hidCode: 0x12, x: 9.5, y: 2.15, w: 1, h: 1, row: 2, col: 9 },
  { id: 40, code: 'KeyP', label: 'P', hidCode: 0x13, x: 10.5, y: 2.15, w: 1, h: 1, row: 2, col: 10 },
  { id: 41, code: 'BracketLeft', label: '[{', hidCode: 0x2f, x: 11.5, y: 2.15, w: 1, h: 1, row: 2, col: 11 },
  { id: 42, code: 'BracketRight', label: ']}', hidCode: 0x30, x: 12.5, y: 2.15, w: 1, h: 1, row: 2, col: 12 },
  { id: 43, code: 'Backslash', label: '\\|', hidCode: 0x31, x: 13.5, y: 2.15, w: 1.5, h: 1, row: 2, col: 13 },
  { id: 44, code: 'PageUp', label: 'PgUp', hidCode: 0x4b, x: 15, y: 2.15, w: 1, h: 1, row: 2, col: 14 },

  // Row 3 (14 keys: id 45..58)
  { id: 45, code: 'CapsLock', label: 'Caps Lock', hidCode: 0x39, x: 0, y: 3.15, w: 1.75, h: 1, row: 3, col: 0 },
  { id: 46, code: 'KeyA', label: 'A', hidCode: 0x04, x: 1.75, y: 3.15, w: 1, h: 1, row: 3, col: 1 },
  { id: 47, code: 'KeyS', label: 'S', hidCode: 0x16, x: 2.75, y: 3.15, w: 1, h: 1, row: 3, col: 2 },
  { id: 48, code: 'KeyD', label: 'D', hidCode: 0x07, x: 3.75, y: 3.15, w: 1, h: 1, row: 3, col: 3 },
  { id: 49, code: 'KeyF', label: 'F', hidCode: 0x09, x: 4.75, y: 3.15, w: 1, h: 1, row: 3, col: 4 },
  { id: 50, code: 'KeyG', label: 'G', hidCode: 0x0a, x: 5.75, y: 3.15, w: 1, h: 1, row: 3, col: 5 },
  { id: 51, code: 'KeyH', label: 'H', hidCode: 0x0b, x: 6.75, y: 3.15, w: 1, h: 1, row: 3, col: 6 },
  { id: 52, code: 'KeyJ', label: 'J', hidCode: 0x0d, x: 7.75, y: 3.15, w: 1, h: 1, row: 3, col: 7 },
  { id: 53, code: 'KeyK', label: 'K', hidCode: 0x0e, x: 8.75, y: 3.15, w: 1, h: 1, row: 3, col: 8 },
  { id: 54, code: 'KeyL', label: 'L', hidCode: 0x0f, x: 9.75, y: 3.15, w: 1, h: 1, row: 3, col: 9 },
  { id: 55, code: 'Semicolon', label: ';:', hidCode: 0x33, x: 10.75, y: 3.15, w: 1, h: 1, row: 3, col: 10 },
  { id: 56, code: 'Quote', label: '\'"', hidCode: 0x34, x: 11.75, y: 3.15, w: 1, h: 1, row: 3, col: 11 },
  { id: 57, code: 'Enter', label: 'Enter', hidCode: 0x28, x: 12.75, y: 3.15, w: 2.25, h: 1, row: 3, col: 12 },
  { id: 58, code: 'PageDown', label: 'PgDn', hidCode: 0x4e, x: 15, y: 3.15, w: 1, h: 1, row: 3, col: 14 },

  // Row 4 (13 keys: id 59..71 — ↑ 右侧留空)
  { id: 59, code: 'ShiftLeft', label: 'Left Shift', hidCode: 0xe1, x: 0, y: 4.15, w: 2.25, h: 1, row: 4, col: 0 },
  { id: 60, code: 'KeyZ', label: 'Z', hidCode: 0x1d, x: 2.25, y: 4.15, w: 1, h: 1, row: 4, col: 1 },
  { id: 61, code: 'KeyX', label: 'X', hidCode: 0x1b, x: 3.25, y: 4.15, w: 1, h: 1, row: 4, col: 2 },
  { id: 62, code: 'KeyC', label: 'C', hidCode: 0x06, x: 4.25, y: 4.15, w: 1, h: 1, row: 4, col: 3 },
  { id: 63, code: 'KeyV', label: 'V', hidCode: 0x19, x: 5.25, y: 4.15, w: 1, h: 1, row: 4, col: 4 },
  { id: 64, code: 'KeyB', label: 'B', hidCode: 0x05, x: 6.25, y: 4.15, w: 1, h: 1, row: 4, col: 5 },
  { id: 65, code: 'KeyN', label: 'N', hidCode: 0x11, x: 7.25, y: 4.15, w: 1, h: 1, row: 4, col: 6 },
  { id: 66, code: 'KeyM', label: 'M', hidCode: 0x10, x: 8.25, y: 4.15, w: 1, h: 1, row: 4, col: 7 },
  { id: 67, code: 'Comma', label: ',<', hidCode: 0x36, x: 9.25, y: 4.15, w: 1, h: 1, row: 4, col: 8 },
  { id: 68, code: 'Period', label: '.>', hidCode: 0x37, x: 10.25, y: 4.15, w: 1, h: 1, row: 4, col: 9 },
  { id: 69, code: 'Slash', label: '/?', hidCode: 0x38, x: 11.25, y: 4.15, w: 1, h: 1, row: 4, col: 10 },
  { id: 70, code: 'ShiftRight', label: 'Right Shift', hidCode: 0xe5, x: 12.25, y: 4.15, w: 1.75, h: 1, row: 4, col: 11 },
  { id: 71, code: 'ArrowUp', label: '↑', hidCode: 0x52, x: 14, y: 4.15, w: 1, h: 1, row: 4, col: 13 },

  // Row 5 (9 keys: id 72..80)
  { id: 72, code: 'ControlLeft', label: 'Left Ctrl', hidCode: 0xe0, x: 0, y: 5.15, w: 1.25, h: 1, row: 5, col: 0 },
  { id: 73, code: 'MetaLeft', label: 'Left Win', hidCode: 0xe3, x: 1.25, y: 5.15, w: 1.25, h: 1, row: 5, col: 1 },
  { id: 74, code: 'AltLeft', label: 'Left Alt', hidCode: 0xe2, x: 2.5, y: 5.15, w: 1.25, h: 1, row: 5, col: 2 },
  { id: 75, code: 'Space', label: 'Space', hidCode: 0x2c, x: 3.75, y: 5.15, w: 6.25, h: 1, row: 5, col: 5 },
  { id: 76, code: 'AltRight', label: 'Right Alt', hidCode: 0xe6, x: 10, y: 5.15, w: 1.25, h: 1, row: 5, col: 9 },
  { id: 77, code: 'Fn', label: 'Fn', hidCode: 0xfe, x: 11.25, y: 5.15, w: 1.25, h: 1, row: 5, col: 10 },
  { id: 78, code: 'ArrowLeft', label: '←', hidCode: 0x50, x: 13, y: 5.15, w: 1, h: 1, row: 5, col: 12 },
  { id: 79, code: 'ArrowDown', label: '↓', hidCode: 0x51, x: 14, y: 5.15, w: 1, h: 1, row: 5, col: 13 },
  { id: 80, code: 'ArrowRight', label: '→', hidCode: 0x4f, x: 15, y: 5.15, w: 1, h: 1, row: 5, col: 14 },
];

export const KEY_BY_ID = new Map<number, PhysicalKeyDef>(
  FLASH75_HE_PRO_KEYS.map((k) => [k.id, k])
);

export const KEY_BY_CODE = new Map<string, PhysicalKeyDef>(
  FLASH75_HE_PRO_KEYS.map((k) => [k.code, k])
);

/** 常用按键组快选 */
export const KEY_GROUPS = {
  wasd: [32, 46, 47, 48], // W A S D
  fpsCore: [32, 46, 47, 48, 59, 72, 75, 31, 33, 34, 49, 62], // WASD + LShift/LCtrl/Space/QERFC
  arrows: [71, 78, 79, 80],
  numbers: [16, 17, 18, 19, 20, 21, 22, 23, 24, 25],
  all: FLASH75_HE_PRO_KEYS.map((k) => k.id),
};

/** 改键面板可选键值分类 */
export const REMAP_KEY_CATEGORIES: { title: string; keys: string[] }[] = [
  {
    title: '字母键',
    keys: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
  },
  {
    title: '数字与符号',
    keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', '[', ']', '\\', ';', "'", ',', '.', '/', '`'],
  },
  {
    title: '控制与功能键',
    keys: ['ESC', 'TAB', 'CAPS', 'SHIFT', 'CTRL', 'WIN', 'ALT', 'SPACE', 'ENTER', 'BACKSPACE', 'DEL', 'HOME', 'END', 'PGUP', 'PGDN', 'FN', '↑', '↓', '←', '→'],
  },
  {
    title: 'F 功能区',
    keys: ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'],
  },
  {
    title: '多媒体与系统',
    keys: ['VOL+', 'VOL-', 'MUTE', 'PLAY/PAUSE', 'NEXT', 'PREV', 'CALC', 'SCREENSHOT', 'DISABLED'],
  },
  {
    title: '鼠标模拟',
    keys: ['MOUSE_L', 'MOUSE_R', 'MOUSE_M', 'WHEEL_UP', 'WHEEL_DOWN', 'MOUSE_B4', 'MOUSE_B5'],
  },
];
