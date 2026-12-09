export type DriverTab =
  | 'magnetic'
  | 'advanced'
  | 'keymap'
  | 'lighting'
  | 'macro'
  | 'performance';

export type ConnectionMode = 'disconnected' | 'mock' | 'webhid';

export interface PhysicalKeyDef {
  /** 键盘矩阵/逻辑键唯一索引 (0..80) */
  id: number;
  /** 浏览器 KeyboardEvent.code，便于实体键盘实时测试 */
  code: string;
  /** 主键帽显示字符 */
  label: string;
  /** 副字符（可选） */
  subLabel?: string;
  /** 默认标准 USB HID Usage ID */
  hidCode: number;
  /** X 坐标 (单位: u) */
  x: number;
  /** Y 坐标 (单位: u) */
  y: number;
  /** 宽度 (单位: u) */
  w: number;
  /** 高度 (单位: u) */
  h: number;
  /** 矩阵行 */
  row: number;
  /** 矩阵列 */
  col: number;
}

export type KeyTouchMode = 'global' | 'single' | 'rt';

export interface GlobalMagneticConfig {
  /** 全局触发行程 mm (0.100 - 3.800) */
  actuation: number;
  /** 全局按下死区 mm (0.000 - 0.500) */
  pressDead: number;
  /** 全局抬起死区 mm (0.000 - 0.500) */
  releaseDead: number;
  /** 星闪顶部 0 死区极限模式开关 (ORDER_TYPE_TOP_DEAD_SWITCH = 52) */
  topDeadSwitch: boolean;
}

export interface SparklinkAxisDef {
  id: number;
  name: string;
  brand: string;
  totalTravelMm: number;
  desc: string;
}

export interface MagneticKeyConfig {
  /** 星闪三态触发模式: global(全局) / single(单键) / rt(快速触发) */
  touchMode: KeyTouchMode;
  /** 触发行程 mm (0.100 - 3.800) */
  actuation: number;
  /** 是否开启 Rapid Trigger (快速触发) */
  rtEnabled: boolean;
  /** RT 按下灵敏度 mm (0.001 - 2.000) */
  rtPress: number;
  /** RT 抬起重置灵敏度 mm (0.001 - 2.000) */
  rtRelease: number;
  /** 连续快速触发 (Continuous RT) */
  continuousRt: boolean;
  /** 单键按下死区 mm (0.000 - 0.500) */
  topDeadzone: number;
  /** 单键抬起死区 mm (0.000 - 0.500) */
  bottomDeadzone: number;
  /** 绑定轴体编号 (Layout_AXIS = 25) */
  axisId: number;
}

export type AdvancedKeyType = 'none' | 'socd' | 'dks' | 'mt' | 'tgl';

export type SocdPriority = 'last' | 'neutral' | 'keyA' | 'keyB';

export interface SocdBinding {
  id: string;
  keyA: number;
  keyB: number;
  priority: SocdPriority;
  enabled: boolean;
}

export interface DksBinding {
  keyId: number;
  /** 4个行程点 (mm): 轻按、重按、轻抬、全抬 */
  points: [number, number, number, number];
  /** 对应触发的 HID 键码名 */
  actions: [string, string, string, string];
}

export interface MtBinding {
  keyId: number;
  tapKey: string;
  holdKey: string;
  holdDelayMs: number;
}

export interface TglBinding {
  keyId: number;
  targetKey: string;
}

export interface SparklinkLightModeDef {
  /** 星闪官方固件 mode 编号 (-1=关闭, 0=常亮, 1..20=动态, 21=单键自定义) */
  value: number;
  code: string;
  name: string;
  category: 'static' | 'dynamic' | 'reactive' | 'custom' | 'off';
  disableDirection?: boolean;
  disableColor?: boolean;
  disableChroma?: boolean;
  disableSpeed?: boolean;
  disableLuminance?: boolean;
}

export interface LightingConfig {
  /** 星闪官方固件 mode 值 (-1 | 0..21) */
  mode: number;
  /** 亮度百分比 0-100 (映射到星闪硬件 0..4 档) */
  brightness: number;
  /** 速度百分比 0-100 (映射到星闪硬件 0..4 档) */
  speed: number;
  /** 7 组星闪官方色槽 */
  colors: string[];
  /** 当前选中的静态色槽索引 (0..6) */
  staticColor: number;
  /** 幻彩循环开关 (开启时硬件 staticColor = 7) */
  chroma: boolean;
  /** 灯光休眠时间 (分钟, 0 = 永不休眠) */
  sleepDelay: number;
  /** 流动方向 */
  direction: 'ltr' | 'rtl';
  /** 单键自定义 RGB (mode = 21 时生效) */
  perKeyColors: Record<number, string>;
}

export type PollingRate = 1000 | 2000 | 4000 | 8000;

export interface PerformanceConfig {
  pollingRate: PollingRate;
  osMode: 'win' | 'mac';
  winLock: boolean;
  sleepMinutes: number; // 0 表示永不休眠
  highPrecisionMode: boolean; // 0.001mm 赛事级精度模式
}

export interface MacroStep {
  id: string;
  key: string;
  action: 'down' | 'up' | 'tap';
  delayMs: number;
}

export interface MacroDef {
  id: string;
  name: string;
  repeatMode: 'once' | 'hold' | 'toggle';
  steps: MacroStep[];
}

export interface KeyboardProfile {
  id: number;
  name: string;
  globalMagnetic: GlobalMagneticConfig;
  magnetic: Record<number, MagneticKeyConfig>;
  keymapLayer0: Record<number, string>;
  keymapFn: Record<number, string>;
  socdBindings: SocdBinding[];
  dksBindings: Record<number, DksBinding>;
  mtBindings: Record<number, MtBinding>;
  tglBindings: Record<number, TglBinding>;
  lighting: LightingConfig;
  performance: PerformanceConfig;
  macros: MacroDef[];
}

export interface DeviceInfo {
  productName: string;
  vendorId: number;
  productId: number;
  firmwareVersion: string;
  protocolVersion: string;
  usagePage: number;
  usage: number;
  reportSize: number;
}

export interface HidLogEntry {
  id: string;
  timestamp: string;
  direction: 'TX' | 'RX' | 'INFO' | 'WARN';
  summary: string;
  hex?: string;
}
