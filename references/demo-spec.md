# 配方卡、Remotion TSX 与 HTML Demo 编写规范（Demo Spec）

每张收录进 `talk-stage-kit` 的动效卡必须同时交付 **三件套**：
1. `references/cards/<slug>.md` —— 配方说明书
2. `template/cards/<slug>.tsx` —— 单文件自包含 Remotion 组件
3. `demos/<slug>/index.html` —— 离线可播 16:9 演示页

---

## 一、配方卡 Markdown 规范（`references/cards/<slug>.md`）

顶部必须包含标准 YAML Frontmatter：

```yaml
---
name: funnel-tiers
标题: 递进漏斗三层级
优先级: P0
类别: 逻辑版式
语义: 商业层级, 递进漏斗, 流量转化
输入: 文
时长: 4.5s
能量: 中
代码: template/cards/funnel-tiers.tsx
demo: demos/funnel-tiers/index.html
一句话: 上宽下窄三层漏斗逐级点亮，把低价引流到高客单复利的递进逻辑一眼看穿
---
```

**合法 `类别` 枚举（11 大类）**：`逻辑版式` / `数据算账` / `证据推拉` / `空间光学` / `标题标注` / `警示互动` / `纸媒桌面` / `人物博弈` / `机械原理` / `地理版图` / `电影叙事`。

**推荐 `画风` 枚举（6 种材质流派）**：`科技界面` / `数据图表` / `实体纸媒` / `人物群像` / `工业原理` / `电影叙事`（未显式声明时由 `build-gallery.mjs` 按语义自动归类）。

正文固定包含五节：
- `## 意图与适用场景`
- `## 动效结构与时间轴`
- `## 核心参数`（Markdown 表格，含 `muted` / `sfxVolume` 控音参数）
- `## 音效设计与混音建议`（注明情境音效触发帧、预设名、混音建议，或「克制留白」）
- `## 已知坑与避雷`

---

## 二、自包含 Remotion TSX 规范（`template/cards/<slug>.tsx`）

1. **单文件自包含**：只允许 `import` `"react"` 和 `"remotion"`，**严禁**跨文件 import 外部 helper、样式或图片 URL。演示用的手机/网页/图标统一用内联 SVG 或 CSS 构造，真实工程中通过 props / `CONFIG` 传入 `staticFile(...)`。
2. **标准导出契约**：
   - `export const meta = { width: 960, height: 540, fps: 30, durationInFrames: <N> };`
   - `export const CONFIG = { ..., muted: false, sfxVolume: <mix>, sfxOverrides: {} };`（置顶可配置文案、颜色、节奏与控音参数；支持通过 `props.muted` 一键静音、`props.sfxVolume` 调音、`props.sfxOverrides` 传入外部 `staticFile()`）
   - `export default function <ComponentName>(props?: ...) { ... }`
3. **100% 确定性**：所有状态从 `useCurrentFrame()` 与 `useVideoConfig()` 推导；严禁 `Math.random()`、`Date.now()`、`new Date()`、CSS `transition` 或 `animation`。内置情境音效引擎通过 44.1kHz 实录 Foley `data:audio/mpeg;base64,...` + `<Sequence layout="none"><Audio /></Sequence>` 实现帧级精准发声（12 张克制留白卡 `sfxVolume: 0`）。
4. **TypeScript 严格过检**：必须通过 `tsc -p tsconfig.json --noEmit`（`strict: true`）。

---

## 三、离线 HTML Demo 规范（`demos/<slug>/index.html`）

1. **零外网依赖**：只允许引入 `../_lib/demo-shell.css`、`../_lib/demo-shell.js`、`../_lib/sfx.js`；**严禁**任何 `http://` 或 `https://` 外链（字体/CDN/图片）。
2. **统一 960×540 舞台**：全部画面画在 `<div id="stage">`（宽 `960px`、高 `540px`）内，由 `demo-shell.js` 自动做响应式等比缩放；支持画廊 `?embed=1` 嵌入模式、`?sound=1&vol=...` 试听模式与 `?t=<sec>` / `?poster=1` 定格截图模式。
3. **与 TSX 视觉/声学同步**：配色、文字排版、核心动画曲线与关键时间点与对应的 `template/cards/<slug>.tsx` 保持一致，并使用标准 `{ t, name, vol, rate }` `cues` 触发 `sfx.js` 31 种 44.1kHz 实录 Foley 情境拟音（克制留白镜头置 `cues: []`）。

---

## 四、目录构建与自动化门禁

新增或修改卡片后，执行：

```bash
npm run build:gallery   # 重新生成 gallery/catalog.js 与 gallery/catalog.json
npm run verify          # 检查 200 卡三件套齐全、TSX/HTML 合约与全仓脱敏扫描
npm run typecheck       # 对所有 template/**/*.ts(x) 跑 tsc --strict
```
