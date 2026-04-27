# popWebUp

一个 Chromium MV3 扩展,把 **Arc 浏览器的 Little Arc** 风格链接预览体验带到任意浏览器。按住 **Shift** 点击任意链接即可在当前标签页弹出一个居中 overlay,背景高斯模糊 —— 点击空白处、按 **Esc** 或点 × 即关闭。

> 不开新标签,不切换窗口,看一眼就回去。

## 功能

- **Shift + 左键点击** `<a>` 链接 → 弹出 overlay 预览(`Cmd/Ctrl + 点击` 和 `中键点击` 仍走原生"在新标签打开",作为逃生口)
- **居中卡片**,占视口 85% × 88%,圆角 16px,半透明遮罩 + 12px 高斯模糊
- **顶部工具栏** 显示当前 URL,并有"在新标签打开"按钮
- **多种关闭方式**: 点击模糊区 / 按 `Esc` / 点 `×`
- **悬停预取**: 鼠标悬停链接时,popWebUp 通过 `<link rel="prefetch">` 提前加载页面到 HTTP 缓存,Shift+click 打开时几乎瞬开。三种模式: 始终预取 / 仅按住 Shift 时预取 / 关闭
- **智能回退**: 强 CSP 站点 5 秒加载超时后自动在新标签打开
- **iframe 友好**: 单条 `declarativeNetRequest` 规则剥离子框架响应中的 `X-Frame-Options` 和 `Content-Security-Policy: frame-ancestors`,Google/GitHub/Twitter 等绝大多数站都能正常嵌入
- **设置页**: 启用开关 + 域名黑名单
- 自动跳过 `chrome://` / `chrome-extension://` / `file://` / `about:` / `view-source:` / PDF 页面

## 安装(开发者模式)

```bash
bun install
bun run build
```

在 Chrome / Edge / Brave / Arc / 任意 Chromium 120+ 浏览器中:

1. 打开 `chrome://extensions`
2. 右上角打开 **开发者模式**
3. 点 **加载已解压的扩展程序**
4. 选择 `bun run build` 生成的 `dist/` 目录

## 使用

- 打开任意带链接的网页(例如 https://news.ycombinator.com)
- **Shift + 左键** 点击任意链接 → 弹窗预览
- 点击模糊区域、按 **Esc** 或点 `×` 关闭
- 点工具栏 **New tab** 把预览升级为真正的新标签

## 设置

点击扩展工具栏上的 popWebUp 图标(或在扩展管理页点击"选项")进入设置:

- **启用 popWebUp** — 主开关(关闭后会同时移除 iframe 解锁 DNR 规则)
- **悬停预取**:
  - **悬停即预取(最快)** — 鼠标在链接上停留 80ms 即开始预取,不需要按 Shift
  - **仅按住 Shift 时** — 只有在按住 Shift 悬停时才预取(省带宽)
  - **关闭** — 不预取
- **域名黑名单** — 每行一个 host,子域自动匹配。例如:
  ```
  chase.com
  internal.mycompany.net
  ```

## 开发

```bash
bun run dev         # vite 开发模式(MV3 仍需要重新 build 加载到浏览器)
bun run build       # 生产构建 → dist/
bun run typecheck   # tsc --noEmit
```

## 架构

项目严格遵循 4 层 **原子架构**: `entry → coordinator → molecules → atoms`,依赖单向。

```
src/
├── entry/          L1 — 唯一入口 (background / content / options)
├── coordinator/    L2 — 编排与外部 API 适配 (DNR 规则、消息总线、设置同步、overlay 协调)
├── molecules/      L3 — 业务单元 (链接拦截、overlay 渲染、iframe 加载、设置仓、设置页 UI)
├── atoms/          L4 — 单一职责工具 (DOM、URL、域名匹配、系统页判断、修饰键)
└── styles/         共享 CSS(注入 Shadow DOM)
```

详见 `CLAUDE.md`。

## 安全说明

popWebUp 会删除 **子框架**(iframe)响应中的 `X-Frame-Options` 与 `Content-Security-Policy`,以便嵌入网页。这只在 popWebUp 弹窗内的 iframe 范围内放宽限制,**宿主页面本身不受影响**;且浏览器同源策略依然把 iframe 与宿主隔离。这与 Arc / Sidekick / SidePanel 等同类工具的取舍一致。如果不希望该规则生效,在设置页关闭"启用 popWebUp"即可。

## 路线图(0.1 不做)

- 栈式多层弹窗(Arc 风格的多层 Little Arc)
- 自定义触发键(Shift / Alt / Ctrl)
- 自定义弹窗尺寸 / 模糊强度
- 最近预览历史
- Firefox / Safari 适配

## 许可证

MIT
