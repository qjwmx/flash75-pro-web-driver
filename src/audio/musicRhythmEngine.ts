import { PhysicalKeyDef } from '../types/keyboard';

export type MusicSource = 'system' | 'mic' | 'demo';
export type MusicStyle = 'spectrum' | 'energy' | 'center_wave';

export interface MusicFrame {
  /** 16 段归一化频谱能量 (0..1) */
  bands: number[];
  /** 每个按键的 RGB 颜色字符串 (#RRGGBB 或 rgb(...)) */
  keyColors: Record<number, string>;
  /** 用于直接推送给实体键盘的 RGB 数组 */
  hardwareEntries: { hidCode: number; r: number; g: number; b: number }[];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0,
    g = 0,
    b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

/**
 * Web Audio API 音乐律动实时频谱引擎
 * - 支持系统/标签页音频捕获 (getDisplayMedia)
 * - 支持麦克风拾音 (getUserMedia)
 * - 支持内置节拍演示模式 (demo)
 */
export class MusicRhythmEngine {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private stream: MediaStream | null = null;
  private freqData: Uint8Array | null = null;
  private rafId: number | null = null;
  private running = false;
  private sourceMode: MusicSource = 'demo';
  private demoPhase = 0;

  async start(
    source: MusicSource,
    getConfig: () => {
      keys: PhysicalKeyDef[];
      style: MusicStyle;
      sensitivity: number;
    },
    onFrame: (frame: MusicFrame) => void,
    onStop?: (reason?: string) => void
  ): Promise<void> {
    this.stop();
    this.sourceMode = source;

    if (source === 'system') {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        throw new Error('当前浏览器不支持系统音频捕获，请使用 Chrome 或 Edge');
      }
      const media = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        } as MediaTrackConstraints,
      });

      const audioTracks = media.getAudioTracks();
      if (audioTracks.length === 0) {
        media.getTracks().forEach((t) => t.stop());
        throw new Error('未检测到音频轨：请在浏览器弹窗中勾选「分享系统音频」或「分享标签页音频」');
      }

      // 停掉视频轨（仅保留音频轨以节省性能，若浏览器要求保留则静音忽略）
      media.getVideoTracks().forEach((vt) => {
        vt.onended = () => {
          this.stop();
          onStop?.('系统音频分享已结束');
        };
      });
      audioTracks[0].onended = () => {
        this.stop();
        onStop?.('音频流已停止');
      };

      this.stream = media;
      await this.setupAnalyser(new MediaStream(audioTracks));
    } else if (source === 'mic') {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('当前浏览器不支持麦克风权限');
      }
      const media = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      this.stream = media;
      await this.setupAnalyser(media);
    }

    this.running = true;
    let lastTime = performance.now();

    const loop = (now: number) => {
      if (!this.running) return;
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      this.demoPhase += dt;

      const { keys, style, sensitivity } = getConfig();
      const bands = this.sample16Bands(sensitivity);
      const frame = this.computeKeyFrame(keys, bands, style);
      onFrame(frame);
      this.rafId = requestAnimationFrame(loop);
    };

    this.rafId = requestAnimationFrame(loop);
  }

  private async setupAnalyser(stream: MediaStream) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.audioCtx = new AudioCtx();
    if (this.audioCtx.state === 'suspended') {
      await this.audioCtx.resume();
    }
    const src = this.audioCtx.createMediaStreamSource(stream);
    this.analyser = this.audioCtx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.72;
    src.connect(this.analyser);
    this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
  }

  private sample16Bands(sensitivity: number): number[] {
    const bands: number[] = new Array(16).fill(0);
    if (this.sourceMode === 'demo' || !this.analyser || !this.freqData) {
      // 内置 128 BPM 电子节拍模拟波形
      const t = this.demoPhase;
      const beat = Math.pow(Math.max(0, Math.sin(t * Math.PI * 2.13)), 3);
      for (let i = 0; i < 16; i++) {
        const wave = (Math.sin(t * 4.5 - i * 0.45) + 1) * 0.35;
        const bassBoost = i < 4 ? beat * 0.85 : beat * 0.35;
        bands[i] = Math.min(1, (wave + bassBoost) * sensitivity * 0.85);
      }
      return bands;
    }

    this.analyser.getByteFrequencyData(this.freqData as Uint8Array<ArrayBuffer>);
    // 前 64 个 bin 覆盖人耳主要音乐频段 (60Hz ~ 11kHz)，每 4 个 bin 聚合为 1 列
    for (let i = 0; i < 16; i++) {
      let sum = 0;
      const start = i * 3 + 1;
      for (let j = 0; j < 3; j++) {
        sum += this.freqData[start + j] ?? 0;
      }
      const avg = sum / (3 * 255);
      bands[i] = Math.min(1, Math.pow(avg, 0.85) * sensitivity);
    }
    return bands;
  }

  private computeKeyFrame(
    keys: PhysicalKeyDef[],
    bands: number[],
    style: MusicStyle
  ): MusicFrame {
    const keyColors: Record<number, string> = {};
    const hardwareEntries: { hidCode: number; r: number; g: number; b: number }[] = [];

    const avgEnergy = bands.reduce((a, b) => a + b, 0) / bands.length;
    const bassEnergy = (bands[0] + bands[1] + bands[2]) / 3;

    for (const k of keys) {
      const colIndex = Math.max(0, Math.min(15, Math.floor(k.x)));
      const bandVal = bands[colIndex];
      let r = 0,
        g = 0,
        b = 0;

      if (style === 'spectrum') {
        // Row 5 (底行) -> Row 0 (顶行) 从下往上燃起频谱柱
        const rowHeightFromBottom = (5 - k.row) / 5; // 0.0 (底) .. 1.0 (顶)
        const activeThreshold = bandVal * 1.15;
        if (activeThreshold > rowHeightFromBottom) {
          const intensity = Math.min(1, (activeThreshold - rowHeightFromBottom) * 3.5);
          // VGN 荧光绿 -> 青 -> 紫 -> 玫红光谱
          const hue = (72 + (colIndex / 15) * 260) % 360;
          [r, g, b] = hslToRgb(hue, 0.95, 0.15 + intensity * 0.42);
        } else {
          // 微弱底色氛围灯
          r = 12;
          g = 16;
          b = 10;
        }
      } else if (style === 'energy') {
        // 重低音脉冲：全键随鼓点爆发亮度
        const hue = (75 + this.demoPhase * 35 + bassEnergy * 120) % 360;
        const lightness = 0.06 + Math.min(0.54, (bassEnergy * 0.7 + avgEnergy * 0.3) * 0.65);
        [r, g, b] = hslToRgb(hue, 0.95, lightness);
      } else {
        // center_wave：从键盘正中向两侧扩散声波
        const distNorm = Math.abs(k.x + k.w / 2 - 8) / 8; // 0 (中心) .. 1 (边缘)
        const mirrorBand = bands[Math.min(15, Math.floor(distNorm * 14))];
        if (mirrorBand > distNorm * 0.75) {
          const hue = (80 + distNorm * 220 + this.demoPhase * 25) % 360;
          [r, g, b] = hslToRgb(hue, 0.95, 0.18 + mirrorBand * 0.4);
        } else {
          r = 10;
          g = 14;
          b = 12;
        }
      }

      keyColors[k.id] = `rgb(${r}, ${g}, ${b})`;
      hardwareEntries.push({ hidCode: k.hidCode, r, g, b });
    }

    return { bands, keyColors, hardwareEntries };
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => undefined);
      this.audioCtx = null;
    }
    this.analyser = null;
    this.freqData = null;
  }
}
