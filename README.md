# VGN 闪电75 HE Pro — WebHID 网页驱动

基于 **React + TypeScript + Tailwind CSS + Zustand + 原生 WebHID API + Web Audio API** 开发的 **VGN 闪电75 HE Pro**（81 键无旋钮磁轴键盘，Sparklink 星闪方案）网页驱动。

## 核心特性
- **1:1 还原官方 81 键 75% 布局**：对齐 `Print Screen / Del / Insert / PgUp / PgDn` 官方配列，连接实体键盘后自动通过 `KB2_CMD_DEFKEY (43)` 与真机 6×21 物理矩阵同步。
- **VGN HUB 工业暗黑风格 UI**：纯黑炭灰层级 + VGN 标志性荧光酸橙绿 `#C0DF16` + 左侧导航工作台。
- **星闪官方磁轴与 RT 调参**：
  - 三态触发模式：`全局触发 (KB2_CMD_DB)` / `单键触发 (Layout_DB0)` / `RT 快速触发 (Layout_RTP/RTR)`；
  - 支持 `0.100mm–3.800mm`、`0.001mm` 赛事级精度微调、RT 按下/抬起同步锁定、顶部 0 死区开关（`ORDER_TYPE_TOP_DEAD_SWITCH`）、磁轴轴体曲线匹配（`Layout_AXIS`）。
- **星闪官方全键霍尔校准**：支持 `0x0C` 开始校准、`RM6X21` 6×21 实时行程矩阵轮询（`>3.0mm` 自动标绿，含 `Fn`/`Win` 全键可校准）、`0x0D` 保存校准、`0x04` 清除板载校准。
- **星闪 23 种官方 RGB 灯效 + 真·音乐律动**：
  - 完整支持 `Mode 0–21` + `关闭(-1)` + 5 档亮度/速度 + 7 组 BGR 色槽 + 幻彩模式 + 13 档背光休眠 + 单键自定义 `KRGB`；
  - 内置 **真·音乐律动（Web Audio 16 段 FFT 频谱）**：支持捕获系统/网页音频、麦克风拾音与内置节拍演示，通过 `KB2_CMD_KRGB (42)` 高速批量推帧实时驱动实体键盘。
- **高级键 / 改键 / 宏 / 性能**：SOCD 急停、DKS 4 段动态键程、MT 长短按、TGL 切换键、Layer 0 / Fn 双层改键、可视化宏录制器、1000Hz–8000Hz 轮询率、4 组板载配置与 JSON 导入导出。
- **内置 HID 协议诊断台**：支持离线虚拟演示模式与真实 WebHID 64 字节收发报文实时查看。

## 本地运行
```bash
npm install
npm run dev
```
使用 Chrome 或 Edge 访问 `http://localhost:5173`，点击右上角「连接实体键盘」通过有线 WebHID 接入你的 VGN 闪电75 HE Pro（使用前请关闭其他占用 HID 通道的驱动页面）。

## 在线构建
```bash
npm run build
```
构建产物位于 `dist/`，可直接部署到 GitHub Pages / Vercel / Cloudflare Pages（HTTPS 下自动支持 WebHID）。
