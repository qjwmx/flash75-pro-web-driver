// W3C WebHID API Global TypeScript declarations

declare global {
  interface HIDDeviceFilter {
    vendorId?: number;
    productId?: number;
    usagePage?: number;
    usage?: number;
  }

  interface HIDDeviceRequestOptions {
    filters: HIDDeviceFilter[];
    exclusionFilters?: HIDDeviceFilter[];
  }

  interface HIDReportItem {
    isAbsolute: boolean;
    isArray: boolean;
    isBufferedBytes: boolean;
    isConstant: boolean;
    isLinear: boolean;
    isRange: boolean;
    isVolatile: boolean;
    hasNull: boolean;
    hasPreferredState: boolean;
    wrap: boolean;
    usages?: number[];
    usageMinimum?: number;
    usageMaximum?: number;
    reportSize: number;
    reportCount: number;
    unitExponent: number;
    unitSystem: string;
    unitFactorLengthExponent: number;
    unitFactorMassExponent: number;
    unitFactorTimeExponent: number;
    unitFactorTemperatureExponent: number;
    unitFactorCurrentExponent: number;
    unitFactorLuminousIntensityExponent: number;
    logicalMinimum: number;
    logicalMaximum: number;
    physicalMinimum: number;
    physicalMaximum: number;
    strings?: string[];
  }

  interface HIDReportInfo {
    reportId: number;
    items: HIDReportItem[];
  }

  interface HIDCollectionInfo {
    usage: number;
    usagePage: number;
    type: number;
    children: HIDCollectionInfo[];
    inputReports: HIDReportInfo[];
    outputReports: HIDReportInfo[];
    featureReports: HIDReportInfo[];
  }

  interface HIDInputReportEvent extends Event {
    readonly device: HIDDevice;
    readonly reportId: number;
    readonly data: DataView;
  }

  interface HIDConnectionEvent extends Event {
    readonly device: HIDDevice;
  }

  interface HIDDevice extends EventTarget {
    readonly opened: boolean;
    readonly vendorId: number;
    readonly productId: number;
    readonly productName: string;
    readonly collections: HIDCollectionInfo[];
    oninputreport: ((this: HIDDevice, ev: HIDInputReportEvent) => unknown) | null;
    open(): Promise<void>;
    close(): Promise<void>;
    forget(): Promise<void>;
    sendReport(reportId: number, data: BufferSource): Promise<void>;
    sendFeatureReport(reportId: number, data: BufferSource): Promise<void>;
    receiveFeatureReport(reportId: number): Promise<DataView>;
    addEventListener(
      type: 'inputreport',
      listener: (ev: HIDInputReportEvent) => void,
      options?: boolean | AddEventListenerOptions
    ): void;
    removeEventListener(
      type: 'inputreport',
      listener: (ev: HIDInputReportEvent) => void,
      options?: boolean | EventListenerOptions
    ): void;
  }

  interface HID extends EventTarget {
    onconnect: ((this: HID, ev: HIDConnectionEvent) => unknown) | null;
    ondisconnect: ((this: HID, ev: HIDConnectionEvent) => unknown) | null;
    getDevices(): Promise<HIDDevice[]>;
    requestDevice(options: HIDDeviceRequestOptions): Promise<HIDDevice[]>;
  }

  interface Navigator {
    readonly hid?: HID;
  }
}

export {};

