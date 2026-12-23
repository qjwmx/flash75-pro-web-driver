import { DEVICE_SPEC } from '../devices/flash75HePro';
import { DeviceInfo } from '../types/keyboard';
import { bytesToHex, computeSparklinkChecksum } from './protocol';

export type LogCallback = (
  direction: 'TX' | 'RX' | 'INFO' | 'WARN',
  summary: string,
  hex?: string
) => void;

export interface IKeyboardTransport {
  readonly mode: 'mock' | 'webhid';
  readonly isConnected: boolean;
  readonly deviceInfo: DeviceInfo | null;
  connect(): Promise<DeviceInfo>;
  disconnect(): Promise<void>;
  sendPacket(packet: Uint8Array, summary: string, reportId?: number): Promise<Uint8Array | null>;
  sendStreamPackets(packets: Uint8Array[]): Promise<void>;
  sendPacketAndWaitMultiple(
    packet: Uint8Array,
    expectedCount: number,
    summary: string,
    silentLog?: boolean
  ): Promise<Uint8Array[]>;
}

/**
 * 离线虚拟设备（Mock）：无需实体键盘即可完整体验驱动全部功能与协议报文收发
 */
export class MockHidTransport implements IKeyboardTransport {
  readonly mode = 'mock' as const;
  private connected = false;
  private info: DeviceInfo | null = null;
  private onLog: LogCallback;

  constructor(onLog: LogCallback) {
    this.onLog = onLog;
  }

  get isConnected() {
    return this.connected;
  }

  get deviceInfo() {
    return this.info;
  }

  async connect(): Promise<DeviceInfo> {
    this.connected = true;
    this.info = {
      productName: 'VGN 闪电75 HE Pro（演示设备）',
      vendorId: 0x25aa,
      productId: 0x1001,
      firmwareVersion: 'v2.4.8',
      protocolVersion: '标准通信',
      usagePage: 0xffa0,
      usage: 0x0001,
      reportSize: DEVICE_SPEC.reportSize,
    };
    this.onLog('INFO', '已进入 VGN 闪电75 HE Pro 演示模式');
    return this.info;
  }

  async disconnect(): Promise<void> {
    this.connected = false;
    this.info = null;
    this.onLog('INFO', '已断开虚拟设备连接');
  }

  async sendPacket(packet: Uint8Array, summary: string): Promise<Uint8Array | null> {
    if (!this.connected) return null;
    this.onLog('TX', `演示发送：${summary}`, bytesToHex(packet.slice(0, 20)) + ' ...');

    // 构造模拟回包
    await new Promise((r) => setTimeout(r, 12));
    const ack = new Uint8Array(DEVICE_SPEC.reportSize);
    ack[0] = 0x5c;
    ack[1] = 1;
    ack[2] = packet[2];
    ack[3] = computeSparklinkChecksum(1, packet[2], [0]);
    ack[4] = 0x00;
    this.onLog('RX', `演示响应：${summary}`, bytesToHex(ack.slice(0, 12)) + ' ...');
    return ack;
  }

  async sendStreamPackets(): Promise<void> {
    // 虚拟设备静默消费流式帧
  }

  async sendPacketAndWaitMultiple(): Promise<Uint8Array[]> {
    return [];
  }
}

/**
 * 真实浏览器 WebHID 硬件通信引擎
 * - 自动过滤并优先选择 Vendor-Defined HID 通道 (Usage Page >= 0xFF00)
 * - 串行队列防并发丢包
 * - 自动监听设备拔出事件与实时 inputreport
 */
export class WebHidTransport implements IKeyboardTransport {
  readonly mode = 'webhid' as const;
  private device: HIDDevice | null = null;
  private info: DeviceInfo | null = null;
  private reportId = 0x00;
  private queue: Promise<unknown> = Promise.resolve();
  private waitingResolvers: ((data: Uint8Array) => void)[] = [];
  private onLog: LogCallback;
  private onDisconnectCb?: () => void;

  constructor(onLog: LogCallback, onDisconnectCb?: () => void) {
    this.onLog = onLog;
    this.onDisconnectCb = onDisconnectCb;
  }

  get isConnected() {
    return Boolean(this.device?.opened);
  }

  get deviceInfo() {
    return this.info;
  }

  static isSupported(): boolean {
    return typeof navigator !== 'undefined' && 'hid' in navigator && Boolean(navigator.hid);
  }

  private handleInputReport = (event: HIDInputReportEvent) => {
    const bytes = new Uint8Array(
      event.data.buffer,
      event.data.byteOffset,
      event.data.byteLength
    );
    if (this.waitingResolvers.length > 0) {
      const resolve = this.waitingResolvers.shift()!;
      resolve(bytes);
    } else {
      this.onLog(
        'RX',
        `InputReport (id=0x${event.reportId.toString(16)}, ${bytes.length}B)`,
        bytesToHex(bytes.slice(0, 24)) + (bytes.length > 24 ? ' ...' : '')
      );
    }
  };

  private handleGlobalDisconnect = (event: HIDConnectionEvent) => {
    if (this.device && event.device === this.device) {
      this.onLog('WARN', `检测到硬件断开: ${this.device.productName}`);
      this.device.removeEventListener('inputreport', this.handleInputReport);
      navigator.hid?.removeEventListener('disconnect', this.handleGlobalDisconnect as EventListener);
      this.device = null;
      this.info = null;
      this.waitingResolvers.length = 0;
      this.onDisconnectCb?.();
    }
  };

  async connect(strictVendorFilter = false): Promise<DeviceInfo> {
    if (!WebHidTransport.isSupported() || !navigator.hid) {
      throw new Error('当前浏览器不支持 WebHID，请使用 Chrome 或 Edge 浏览器打开');
    }

    const filters = strictVendorFilter
      ? [
          { vendorId: 0x25aa, productId: 0x1001, usagePage: 0xffa0, usage: 1 },
          { vendorId: 0x1ca6, usagePage: 0xffb0, usage: 1 },
        ]
      : [
          { vendorId: 0x25aa, productId: 0x1001, usagePage: 0xffa0, usage: 1 },
          { usagePage: 0xffa0, usage: 1 },
          { usagePage: 0xffb0, usage: 1 },
        ];

    this.onLog('INFO', '正在请求浏览器连接键盘设备...');
    let devices = await navigator.hid.requestDevice({ filters });
    if (!devices.length) {
      // 若用户设备 PID 不同，回退到全设备选择
      devices = await navigator.hid.requestDevice({ filters: [] });
    }
    if (!devices.length) {
      throw new Error('未选择任何 HID 设备');
    }

    // 优先挑选 VGN Flash75 官方配置通道 (UsagePage 0xFFA0, Usage 1)
    const chosen =
      devices.find((d) =>
        d.collections.some((c) => c.usagePage === 0xffa0 && c.usage === 1)
      ) ??
      devices.find((d) =>
        d.collections.some((c) => c.usagePage >= 0xff00 && (c.outputReports.length > 0 || c.featureReports.length > 0))
      ) ??
      devices.find((d) => d.collections.some((c) => c.usagePage >= 0xff00)) ??
      devices[0];

    if (!chosen.opened) {
      await chosen.open();
    }

    const vendorCol =
      chosen.collections.find((c) => c.usagePage === 0xffa0 && c.usage === 1) ??
      chosen.collections.find((c) => c.usagePage >= 0xff00) ??
      chosen.collections[0];

    // 官方 Sparklink 协议固定使用 ReportId = 0
    this.reportId = 0x00;

    chosen.addEventListener('inputreport', this.handleInputReport);
    navigator.hid.addEventListener('disconnect', this.handleGlobalDisconnect as EventListener);

    this.device = chosen;
    this.info = {
      productName: chosen.productName || 'VGN 闪电75 HE Pro',
      vendorId: chosen.vendorId,
      productId: chosen.productId,
      firmwareVersion: '已通过 WebHID 读取',
      protocolVersion: 'WebHID Vendor Channel',
      usagePage: vendorCol?.usagePage ?? 0,
      usage: vendorCol?.usage ?? 0,
      reportSize: DEVICE_SPEC.reportSize,
    };

    this.onLog('INFO', `已连接实体键盘：${this.info.productName}`);

    return this.info;
  }

  async disconnect(): Promise<void> {
    navigator.hid?.removeEventListener('disconnect', this.handleGlobalDisconnect as EventListener);
    this.waitingResolvers.length = 0;
    if (this.device) {
      this.device.removeEventListener('inputreport', this.handleInputReport);
      if (this.device.opened) {
        await this.device.close();
      }
      this.device = null;
      this.info = null;
      this.onLog('INFO', '已断开实体键盘连接');
    }
  }

  private waitOneResponse(timeoutMs = 350): { promise: Promise<Uint8Array | null>; cancel: () => void } {
    let cancelFn = () => undefined;
    const promise = new Promise<Uint8Array | null>((resolve) => {
      let settled = false;
      const cleanup = () => {
        window.clearTimeout(timer);
        const idx = this.waitingResolvers.indexOf(resolver);
        if (idx !== -1) this.waitingResolvers.splice(idx, 1);
      };
      const resolver = (data: Uint8Array) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(data);
      };
      const timer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(null);
      }, timeoutMs);
      cancelFn = () => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(null);
      };
      this.waitingResolvers.push(resolver);
    });
    return { promise, cancel: cancelFn };
  }

  sendPacket(
    packet: Uint8Array,
    summary: string,
    overrideReportId?: number
  ): Promise<Uint8Array | null> {
    const task = async (): Promise<Uint8Array | null> => {
      if (!this.device || !this.device.opened) {
        this.onLog('WARN', `发送失败（设备未连接）: ${summary}`);
        return null;
      }
      const rid = overrideReportId ?? this.reportId;
      this.onLog(
        'TX',
        `${summary}`,
        bytesToHex(packet.slice(0, 24)) + (packet.length > 24 ? ' ...' : '')
      );

      const waiter = this.waitOneResponse(400);

      try {
        await this.device.sendReport(rid, packet as unknown as BufferSource);
      } catch (err) {
        waiter.cancel();
        this.onLog(
          'WARN',
          `发送指令异常: ${err instanceof Error ? err.message : String(err)}`
        );
        return null;
      }

      const resp = await waiter.promise;
      if (resp) {
        this.onLog(
          'RX',
          `回包 (${resp.length}B)`,
          bytesToHex(resp.slice(0, 24)) + (resp.length > 24 ? ' ...' : '')
        );
      }
      return resp;
    };

    const next = this.queue.then(task, task);
    this.queue = next.catch(() => undefined);
    return next;
  }

  async sendStreamPackets(packets: Uint8Array[]): Promise<void> {
    if (!this.device || !this.device.opened) return;
    for (const pkt of packets) {
      try {
        await this.device.sendReport(this.reportId, pkt as unknown as BufferSource);
      } catch {
        break;
      }
    }
  }

  sendPacketAndWaitMultiple(
    packet: Uint8Array,
    expectedCount: number,
    summary: string,
    silentLog = false
  ): Promise<Uint8Array[]> {
    const task = async (): Promise<Uint8Array[]> => {
      if (!this.device || !this.device.opened) return [];
      if (!silentLog) {
        this.onLog('TX', summary, bytesToHex(packet.slice(0, 12)));
      }
      const waiters = Array.from({ length: expectedCount }, () => this.waitOneResponse(350));
      try {
        await this.device.sendReport(this.reportId, packet as unknown as BufferSource);
      } catch {
        waiters.forEach((w) => w.cancel());
        return [];
      }
      const results = await Promise.all(waiters.map((w) => w.promise));
      return results.filter((r): r is Uint8Array => r !== null);
    };
    const next = this.queue.then(task, task);
    this.queue = next.catch(() => undefined);
    return next;
  }
}
