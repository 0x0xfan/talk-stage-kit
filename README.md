<div align="center">

<img src="assets/logo.svg" alt="talk-stage-kit logo" width="128" />

<h1>talk-stage-kit</h1>

[![Live Demo](https://img.shields.io/badge/Live%20Demo-%E5%9C%A8%E7%BA%BF%E4%BA%A4%E4%BA%92%E7%94%BB%E5%BB%8A-2563EB?style=for-the-badge)](https://0x0xfan.github.io/talk-stage-kit/)
[![Gallery](https://img.shields.io/badge/Cards-60%20%E5%BC%A0%E5%AE%9E%E6%88%98%E5%8A%A8%E6%95%88%E5%8D%A1-0F766E?style=for-the-badge)](#-60-%E5%BC%A0%E5%AE%9E%E6%88%98%E5%8A%A8%E6%95%88%E5%8D%A1%E5%85%A8%E5%9B%BE%E9%89%B4%E6%8C%89-6-%E5%A4%A7%E7%B1%BB%E9%A2%84%E8%A7%88)
[![Remotion](https://img.shields.io/badge/Remotion-TSX%20%E5%8D%95%E6%96%87%E4%BB%B6%E5%8F%AF%E5%A4%8D%E5%88%B6-18181B?style=for-the-badge)](template/cards/)
[![Mode A](https://img.shields.io/badge/%E7%94%BB%E9%9D%A2%E4%B8%B0%E5%AF%8C%E5%BA%A6-%E6%A8%A1%E5%BC%8F%20A%2080%2F20-D9481E?style=for-the-badge)](references/visual-variety-playbook.md)
[![License](https://img.shields.io/badge/License-MIT-15803D?style=for-the-badge)](LICENSE)

**面向口播与商业拆解视频的舞台组件库 & Agent Skill**  
**60 张实战动效配方卡 · 模式 A 防撞脸机制 · 词级「开口即亮」锚点 · 离线交互画廊 + 自包含 Remotion TSX**

🚀 **[点击在线体验 60 张动效交互画廊（GitHub Pages）→](https://0x0xfan.github.io/talk-stage-kit/)**

<a href="https://0x0xfan.github.io/talk-stage-kit/">
  <img src="assets/previews/gallery-hero.png" alt="talk-stage-kit 在线交互画廊预览" width="100%" />
</a>

</div>

---

**talk-stage-kit** 是一套由 **圣矾 (Shengfan)** 在高频知识科普与商业拆解长视频实战中沉淀出的开源视觉组件库与 AI Agent 制作方法论，设计理念对标 [video-talkcraft](https://github.com/Vincentwei1021/video-talkcraft)。

它解决的不是「做一个炫酷片头」，而是中长口播视频最致命的三个工程痛点：
1. **怎么摆脱全片套同一个横排三箭头的 PPT 感？** → 内置「模式 A」画面丰富度体系（80% 按口播语义防撞脸轮换 + 20% 每期新造 1~2 个题材专属视觉道具反哺入库）。
2. **怎么让画面动效不慢半拍？** → 词级锚点规范（`WordAnchor` 强制绑定前半句前 4 字实词，开口即亮，杜绝念完大半句卡片还发灰）。
3. **怎么让团队和 AI 助手零门槛参考与复用？** → 每张卡同时提供 **离线可播 HTML 演示**（支持在线画廊与本地双击播放）+ **单文件自包含 Remotion TSX 源码**（只依赖 `react` 与 `remotion`，复制即用）+ **配方说明书**（适用场景、参数表、已知坑）。

---

## 🎬 精选动效实录（点击即玩）

每个大类精选 1 张高复用代表卡的真实录制动图。**点击图片可直接进入对应卡片的在线交互播放器**（支持拖拽进度条、调倍速、开关 WebAudio 拟音）：

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/funnel-tiers/">
        <img src="assets/previews/gifs/funnel-tiers.gif" width="280" alt="递进漏斗三层级动效预览" />
      </a><br/>
      <sub>逻辑版式</sub> · <b>递进漏斗三层级</b><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/funnel-tiers/">▶ 在线演示</a> · <a href="template/cards/funnel-tiers.tsx">TSX 源码</a> · <a href="references/cards/funnel-tiers.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/tactile-calculator/">
        <img src="assets/previews/gifs/tactile-calculator.gif" width="280" alt="拟真物理按键计算器动效预览" />
      </a><br/>
      <sub>数据算账</sub> · <b>拟真物理按键计算器</b><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/tactile-calculator/">▶ 在线演示</a> · <a href="template/cards/tactile-calculator.tsx">TSX 源码</a> · <a href="references/cards/tactile-calculator.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/spotlight-zoom-split/">
        <img src="assets/previews/gifs/spotlight-zoom-split.gif" width="280" alt="左大字右单窗推拉动效预览" />
      </a><br/>
      <sub>证据推拉</sub> · <b>左大字右单窗推拉</b><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/spotlight-zoom-split/">▶ 在线演示</a> · <a href="template/cards/spotlight-zoom-split.tsx">TSX 源码</a> · <a href="references/cards/spotlight-zoom-split.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/perspective-plane-3d/">
        <img src="assets/previews/gifs/perspective-plane-3d.gif" width="280" alt="3D 透视平面舞台动效预览" />
      </a><br/>
      <sub>空间光学</sub> · <b>3D 透视平面舞台</b><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/perspective-plane-3d/">▶ 在线演示</a> · <a href="template/cards/perspective-plane-3d.tsx">TSX 源码</a> · <a href="references/cards/perspective-plane-3d.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/hand-drawn-markers/">
        <img src="assets/previews/gifs/hand-drawn-markers.gif" width="280" alt="手绘圈选与下划线标注动效预览" />
      </a><br/>
      <sub>标题标注</sub> · <b>手绘圈选与下划线标注</b><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/hand-drawn-markers/">▶ 在线演示</a> · <a href="template/cards/hand-drawn-markers.tsx">TSX 源码</a> · <a href="references/cards/hand-drawn-markers.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/triple-charge-overlay/">
        <img src="assets/previews/gifs/triple-charge-overlay.gif" width="280" alt="居中柔焦三连互动卡动效预览" />
      </a><br/>
      <sub>警示互动</sub> · <b>居中柔焦三连互动卡</b><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/triple-charge-overlay/">▶ 在线演示</a> · <a href="template/cards/triple-charge-overlay.tsx">TSX 源码</a> · <a href="references/cards/triple-charge-overlay.md">配方</a>
    </td>
  </tr>
</table>

---

## ✨ 核心特性

- **双设计语言体系（浅色编辑部零卡片 + 暗房光学物理）**
  - **浅色编辑部流（Light Editorial）**：浅雾银网格底床 `#EEF2F7` + 去边框裸字排版 + 实图单窗口连续推拉 + 荧光黄水彩涂抹，适合 PC/电视大屏高密度信息拆解。
  - **暗房光学流（Darkroom Cinema）**：微颗粒暗角 + 3D 透视平面 + 金属光学放大镜 + 斜切光刃转场，适合强情绪、强视觉冲击的商业观察与开场钩子。
- **零构建离线交互画廊（[`gallery/index.html`](gallery/index.html)）**
  - 已部署至 [GitHub Pages 在线画廊](https://0x0xfan.github.io/talk-stage-kit/)，也支持本地双击 HTML（`file://` 协议零跨域报错）。
  - 按 6 大分类 / 关键词检索、实时调节倍速、开关轻拟音（WebAudio 合成，零外部音频依赖）、一键查看并复制对应 Remotion TSX 源码。
- **即插即用的 AI Agent Skill（[`SKILL.md`](SKILL.md)）**
  - 可直接交给 Claude Code / Codex / Antigravity / Cursor 读取，让 AI 按语义选卡、绑词级锚点、防连用撞脸、输出单文件 TSX。

---

## 🖼 60 张实战动效卡全图鉴（按 6 大类预览）

### 1. 逻辑版式（10 张）

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/funnel-tiers/"><img src="assets/previews/cards/funnel-tiers.png" width="260" alt="递进漏斗三层级" /></a><br/>
      <b>递进漏斗三层级</b> · <code>funnel-tiers</code><br/>
      <sub>入口流量 → 中间转化 → 后端高客单复利递进</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/funnel-tiers/">▶ 演示</a> · <a href="template/cards/funnel-tiers.tsx">TSX</a> · <a href="references/cards/funnel-tiers.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/vs-split-verdict/"><img src="assets/previews/cards/vs-split-verdict.png" width="260" alt="红绿路线二选一" /></a><br/>
      <b>红绿路线二选一</b> · <code>vs-split-verdict</code><br/>
      <sub>错误踩坑方案 ❌ vs 正确高性价比方案 ✅</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/vs-split-verdict/">▶ 演示</a> · <a href="template/cards/vs-split-verdict.tsx">TSX</a> · <a href="references/cards/vs-split-verdict.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/checklist-stamps/"><img src="assets/previews/cards/checklist-stamps.png" width="260" alt="三列敲章优势墙" /></a><br/>
      <b>三列敲章优势墙</b> · <code>checklist-stamps</code><br/>
      <sub>零门槛、并列 3 项核心优势（无箭头敲章）</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/checklist-stamps/">▶ 演示</a> · <a href="template/cards/checklist-stamps.tsx">TSX</a> · <a href="references/cards/checklist-stamps.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/left-verdict-rows/"><img src="assets/previews/cards/left-verdict-rows.png" width="260" alt="左论断右三行点亮" /></a><br/>
      <b>左论断右三行点亮</b> · <code>left-verdict-rows</code><br/>
      <sub>1 句核心判断 + 3 条并列事实论据逐行亮起</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/left-verdict-rows/">▶ 演示</a> · <a href="template/cards/left-verdict-rows.tsx">TSX</a> · <a href="references/cards/left-verdict-rows.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/horizontal-flow-chain/"><img src="assets/previews/cards/horizontal-flow-chain.png" width="260" alt="三步动作链路流" /></a><br/>
      <b>三步动作链路流</b> · <code>horizontal-flow-chain</code><br/>
      <sub>真实先后发生的三步自动化或交付链路</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/horizontal-flow-chain/">▶ 演示</a> · <a href="template/cards/horizontal-flow-chain.tsx">TSX</a> · <a href="references/cards/horizontal-flow-chain.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/crosshair-quadrant/"><img src="assets/previews/cards/crosshair-quadrant.png" width="260" alt="十字四象限聚焦诊断" /></a><br/>
      <b>十字四象限聚焦诊断</b> · <code>crosshair-quadrant</code><br/>
      <sub>四种常见卡点诊断与对应解法，唯一象限凸显</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/crosshair-quadrant/">▶ 演示</a> · <a href="template/cards/crosshair-quadrant.tsx">TSX</a> · <a href="references/cards/crosshair-quadrant.md">配方</a>
    </td>
  </tr>
</table>

> **新增入库（+4 张）**：
> - **名片滚轮 3D 翻页清单** `rolodex-flip-cards` — 机械轴孔翻页槽 3D 上下翻出核心红线清单（[▶ 演示](demos/rolodex-flip-cards/index.html) · [TSX](template/cards/rolodex-flip-cards.tsx) · [配方](references/cards/rolodex-flip-cards.md)）
> - **对角斜切双阵营对峙** `diagonal-split-vs` — 锐利斜切光刃撕裂深浅双阵营强对比（[▶ 演示](demos/diagonal-split-vs/index.html) · [TSX](template/cards/diagonal-split-vs.tsx) · [配方](references/cards/diagonal-split-vs.md)）
> - **话术删改重写实时对照** `text-rewrite-diff` — 上卡外行原文红线划掉压暗，下卡绿色内行爆款话术实时打字重写（[▶ 演示](demos/text-rewrite-diff/index.html) · [TSX](template/cards/text-rewrite-diff.tsx) · [配方](references/cards/text-rewrite-diff.md)）
> - **自动化多步勾选与结论流** `agent-workflow-steps` — 四步任务从旋转加载变绿勾亮结果 Tag，底部卡片流式吐出结论（[▶ 演示](demos/agent-workflow-steps/index.html) · [TSX](template/cards/agent-workflow-steps.tsx) · [配方](references/cards/agent-workflow-steps.md)）

### 2. 数据算账（11 张）

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/minimal-equation/"><img src="assets/previews/cards/minimal-equation.png" width="260" alt="暖纸无框对照算式" /></a><br/>
      <b>暖纸无框对照算式</b> · <code>minimal-equation</code><br/>
      <sub>价格差/成本差直观推导（A − B = 净利）</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/minimal-equation/">▶ 演示</a> · <a href="template/cards/minimal-equation.tsx">TSX</a> · <a href="references/cards/minimal-equation.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/tactile-calculator/"><img src="assets/previews/cards/tactile-calculator.png" width="260" alt="拟真物理按键计算器" /></a><br/>
      <b>拟真物理按键计算器</b> · <code>tactile-calculator</code><br/>
      <sub>逐笔累加收入/扣除成本，按一下算出一行账</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/tactile-calculator/">▶ 演示</a> · <a href="template/cards/tactile-calculator.tsx">TSX</a> · <a href="references/cards/tactile-calculator.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/balance-scale-lever/"><img src="assets/previews/cards/balance-scale-lever.png" width="260" alt="动态物理天平杠杆" /></a><br/>
      <b>动态物理天平杠杆</b> · <code>balance-scale-lever</code><br/>
      <sub>单次小利 vs 复购总量杠杆失衡倾斜对比</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/balance-scale-lever/">▶ 演示</a> · <a href="template/cards/balance-scale-lever.tsx">TSX</a> · <a href="references/cards/balance-scale-lever.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/full-bleed-number/"><img src="assets/previews/cards/full-bleed-number.png" width="260" alt="斜带冲击全屏巨字" /></a><br/>
      <b>斜带冲击全屏巨字</b> · <code>full-bleed-number</code><br/>
      <sub>抛出一记震撼核心数据（如 84.6%、3.2 倍）</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/full-bleed-number/">▶ 演示</a> · <a href="template/cards/full-bleed-number.tsx">TSX</a> · <a href="references/cards/full-bleed-number.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/counter-compare-bars/"><img src="assets/previews/cards/counter-compare-bars.png" width="260" alt="双栏滚轮柱状对比" /></a><br/>
      <b>双栏滚轮柱状对比</b> · <code>counter-compare-bars</code><br/>
      <sub>两组核心数值同台滚动增长与柱高对比</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/counter-compare-bars/">▶ 演示</a> · <a href="template/cards/counter-compare-bars.tsx">TSX</a> · <a href="references/cards/counter-compare-bars.md">配方</a>
    </td>
    <td align="center" width="33%">
      <sub>更多数据算账道具可按「模式 A」每期新造反哺入库</sub><br/>
      <a href="references/visual-variety-playbook.md">📖 查看模式 A 造件规范</a>
    </td>
  </tr>
</table>

> **新增入库（+6 张）**：
> - **价格滚轮错峰急停** `slot-machine-price` — 老虎机机械滚筒从左到右错峰急停回弹锁死底价（[▶ 演示](demos/slot-machine-price/index.html) · [TSX](template/cards/slot-machine-price.tsx) · [配方](references/cards/slot-machine-price.md)）
> - **弹簧超调仪表盘飙升** `gauge-meter-surge` — 三色圆弧刻度盘配合低阻尼弹簧指针超调飙升（[▶ 演示](demos/gauge-meter-surge/index.html) · [TSX](template/cards/gauge-meter-surge.tsx) · [配方](references/cards/gauge-meter-surge.md)）
> - **动态排位赛跑条形图** `bar-chart-race` — 多赛道在关键帧间平滑换位反超与实时数字递增（[▶ 演示](demos/bar-chart-race/index.html) · [TSX](template/cards/bar-chart-race.tsx) · [配方](references/cards/bar-chart-race.md)）
> - **单选压黑原价划线结算** `chip-select-price` — 选项灰闪反黑其余压暗，下方红线划掉原价放大底价（[▶ 演示](demos/chip-select-price/index.html) · [TSX](template/cards/chip-select-price.tsx) · [配方](references/cards/chip-select-price.md)）
> - **三十五天收益热力日历** `heatmap-calendar` — 热力矩阵对角波浪点亮并脉冲标出峰值，右侧输出总大数（[▶ 演示](demos/heatmap-calendar/index.html) · [TSX](template/cards/heatmap-calendar.tsx) · [配方](references/cards/heatmap-calendar.md)）
> - **24 小时高峰分布轮盘** `clock-peak-wheel` — 24 格环形时钟轮盘指针扫过点亮黄金时段扇区（[▶ 演示](demos/clock-peak-wheel/index.html) · [TSX](template/cards/clock-peak-wheel.tsx) · [配方](references/cards/clock-peak-wheel.md)）

### 3. 证据推拉（17 张）

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/spotlight-zoom-split/"><img src="assets/previews/cards/spotlight-zoom-split.png" width="260" alt="左大字右单窗推拉" /></a><br/>
      <b>左大字右单窗推拉</b> · <code>spotlight-zoom-split</code><br/>
      <sub>右侧截图连续平滑推拉聚焦 + 左侧大字结论</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/spotlight-zoom-split/">▶ 演示</a> · <a href="template/cards/spotlight-zoom-split.tsx">TSX</a> · <a href="references/cards/spotlight-zoom-split.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/vox-paper-clash/"><img src="assets/previews/cards/vox-paper-clash.png" width="260" alt="相纸荧光水彩对撞" /></a><br/>
      <b>相纸荧光水彩对撞</b> · <code>vox-paper-clash</code><br/>
      <sub>微倾白边相纸逐行荧光涂抹 + 右侧价差大字</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/vox-paper-clash/">▶ 演示</a> · <a href="template/cards/vox-paper-clash.tsx">TSX</a> · <a href="references/cards/vox-paper-clash.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/dual-phone-clash/"><img src="assets/previews/cards/dual-phone-clash.png" width="260" alt="双手机左右硬对比" /></a><br/>
      <b>双手机左右硬对比</b> · <code>dual-phone-clash</code><br/>
      <sub>两个方案/两种商品手机界面同屏左右硬对比</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/dual-phone-clash/">▶ 演示</a> · <a href="template/cards/dual-phone-clash.tsx">TSX</a> · <a href="references/cards/dual-phone-clash.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/phone-scroll-callout/"><img src="assets/previews/cards/phone-scroll-callout.png" width="260" alt="竖滑视窗牵引标注" /></a><br/>
      <b>竖滑视窗牵引标注</b> · <code>phone-scroll-callout</code><br/>
      <sub>长清单/长报表在屏幕内平滑下滑并左右牵引标签</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/phone-scroll-callout/">▶ 演示</a> · <a href="template/cards/phone-scroll-callout.tsx">TSX</a> · <a href="references/cards/phone-scroll-callout.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/optical-loupe-inspect/"><img src="assets/previews/cards/optical-loupe-inspect.png" width="260" alt="实体光学放大镜巡检" /></a><br/>
      <b>实体光学放大镜巡检</b> · <code>optical-loupe-inspect</code><br/>
      <sub>金属光学放大镜在文档/数据表上巡游折射放大</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/optical-loupe-inspect/">▶ 演示</a> · <a href="template/cards/optical-loupe-inspect.tsx">TSX</a> · <a href="references/cards/optical-loupe-inspect.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/dropdown-formula-split/"><img src="assets/previews/cards/dropdown-formula-split.png" width="260" alt="词表荧光提取公式" /></a><br/>
      <b>词表荧光提取公式</b> · <code>dropdown-formula-split</code><br/>
      <sub>左侧词表逐条荧光涂抹 + 右侧提炼出公式组合</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/dropdown-formula-split/">▶ 演示</a> · <a href="template/cards/dropdown-formula-split.tsx">TSX</a> · <a href="references/cards/dropdown-formula-split.md">配方</a>
    </td>
  </tr>
</table>

> **新增入库（+11 张）**：
> - **同源模糊底床主图缓推** `echo-blur-bed` — 同源背景虚化铺满画幅消除黑边，前景清晰单据缓推（[▶ 演示](demos/echo-blur-bed/index.html) · [TSX](template/cards/echo-blur-bed.tsx) · [配方](references/cards/echo-blur-bed.md)）
> - **3D 照片墙横扫聚焦** `gallery-wall-dolly` — 3~5 张实证截图排成微弧展墙横扫锁定焦点卡（[▶ 演示](demos/gallery-wall-dolly/index.html) · [TSX](template/cards/gallery-wall-dolly.tsx) · [配方](references/cards/gallery-wall-dolly.md)）
> - **叠放卡堆扇形展开高亮** `card-fan-spread` — 叠放卡堆扑克式扇形展开并抽出目标卡片高亮（[▶ 演示](demos/card-fan-spread/index.html) · [TSX](template/cards/card-fan-spread.tsx) · [配方](references/cards/card-fan-spread.md)）
> - **左右双卡焦点接力** `rack-focus-pair` — 左右双卡电影变焦景深切换先抑后扬反转（[▶ 演示](demos/rack-focus-pair/index.html) · [TSX](template/cards/rack-focus-pair.tsx) · [配方](references/cards/rack-focus-pair.md)）
> - **发光中线拉帘对比** `split-compare-slider` — 同源模糊放大底床 + 侧翼价签配合发光中线往复拉帘对比（[▶ 演示](demos/split-compare-slider/index.html) · [TSX](template/cards/split-compare-slider.tsx) · [配方](references/cards/split-compare-slider.md)）
> - **X光透视扫描揭底价** `xray-scan-reveal` — 发光扫描光束穿透前台报价层实时露出底层底价（[▶ 演示](demos/xray-scan-reveal/index.html) · [TSX](template/cards/xray-scan-reveal.tsx) · [配方](references/cards/xray-scan-reveal.md)）
> - **锯齿撕纸揭示底层真相** `paper-tear-split` — 表层纸面蓄力微震后沿锯齿向两侧撕开露底牌（[▶ 演示](demos/paper-tear-split/index.html) · [TSX](template/cards/paper-tear-split.tsx) · [配方](references/cards/paper-tear-split.md)）
> - **拍立得连甩落桌** `polaroid-toss-desk` — 3~4 张带手写短注的白边实拍相纸依次甩落桌面（[▶ 演示](demos/polaroid-toss-desk/index.html) · [TSX](template/cards/polaroid-toss-desk.tsx) · [配方](references/cards/polaroid-toss-desk.md)）
> - **模拟搜索下拉词筛选** `search-dropdown-demo` — 仿真搜索框逐字键入弹出联想词并点击锁定蓝海词（[▶ 演示](demos/search-dropdown-demo/index.html) · [TSX](template/cards/search-dropdown-demo.tsx) · [配方](references/cards/search-dropdown-demo.md)）
> - **录屏网页变焦点击特写** `screen-zoom-cursor` — 支持真机录屏/截图 2.2x 变焦跟焦与光标波纹点击特写（[▶ 演示](demos/screen-zoom-cursor/index.html) · [TSX](template/cards/screen-zoom-cursor.tsx) · [配方](references/cards/screen-zoom-cursor.md)）
> - **三端手机 3D 错落切换** `phone-stack-showcase` — 3 部竖屏真机框 3D 错落叠放依次推中高亮与外置短注（[▶ 演示](demos/phone-stack-showcase/index.html) · [TSX](template/cards/phone-stack-showcase.tsx) · [配方](references/cards/phone-stack-showcase.md)）

### 4. 空间光学（9 张）

<table>
  <tr>
    <td align="center" width="50%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/perspective-plane-3d/"><img src="assets/previews/cards/perspective-plane-3d.png" width="340" alt="3D 透视平面舞台" /></a><br/>
      <b>3D 透视平面舞台</b> · <code>perspective-plane-3d</code><br/>
      <sub>暗房 3D 倾角浮动视窗 + 聚光压暗周围区域</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/perspective-plane-3d/">▶ 演示</a> · <a href="template/cards/perspective-plane-3d.tsx">TSX</a> · <a href="references/cards/perspective-plane-3d.md">配方</a>
    </td>
    <td align="center" width="50%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/parallax-layer-stack/"><img src="assets/previews/cards/parallax-layer-stack.png" width="340" alt="多层空间景深视差" /></a><br/>
      <b>多层空间景深视差</b> · <code>parallax-layer-stack</code><br/>
      <sub>背景纹理、主视窗、前景数据卡片 Z 轴错位视差漂移</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/parallax-layer-stack/">▶ 演示</a> · <a href="template/cards/parallax-layer-stack.tsx">TSX</a> · <a href="references/cards/parallax-layer-stack.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/split-blade-wipe/"><img src="assets/previews/cards/split-blade-wipe.png" width="340" alt="斜刀双幕光学切景" /></a><br/>
      <b>斜刀双幕光学切景</b> · <code>split-blade-wipe</code><br/>
      <sub>斜角光刃裁切转场，把旧场景丝滑斜切进新场景</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/split-blade-wipe/">▶ 演示</a> · <a href="template/cards/split-blade-wipe.tsx">TSX</a> · <a href="references/cards/split-blade-wipe.md">配方</a>
    </td>
    <td align="center" width="50%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/whip-pan-transition/"><img src="assets/previews/cards/whip-pan-transition.png" width="340" alt="无停顿甩镜推进" /></a><br/>
      <b>无停顿甩镜推进</b> · <code>whip-pan-transition</code><br/>
      <sub>快节奏镜头甩切与微推拉衔接，消除场间死停顿</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/whip-pan-transition/">▶ 演示</a> · <a href="template/cards/whip-pan-transition.tsx">TSX</a> · <a href="references/cards/whip-pan-transition.md">配方</a>
    </td>
  </tr>
</table>

> **新增入库（+5 张）**：
> - **3D 旋转木马展架** `carousel-3d-ring` — 3~5 张卡片沿 3D 圆环匀速飞转并弹簧锁死目标核心卡（[▶ 演示](demos/carousel-3d-ring/index.html) · [TSX](template/cards/carousel-3d-ring.tsx) · [配方](references/cards/carousel-3d-ring.md)）
> - **3D 立方体 90° 翻面** `cube-flip-90` — 浅色表面卖点随 3D 立方体翻转 90° 切入深色真实底价（[▶ 演示](demos/cube-flip-90/index.html) · [TSX](template/cards/cube-flip-90.tsx) · [配方](references/cards/cube-flip-90.md)）
> - **多图网格推近聚焦** `mosaic-grid-reframe` — 4~6 张证据图矩阵推近重组锁定唯一核心证据（[▶ 演示](demos/mosaic-grid-reframe/index.html) · [TSX](template/cards/mosaic-grid-reframe.tsx) · [配方](references/cards/mosaic-grid-reframe.md)）
> - **Z轴穿越文字空间** `fly-through-words` — 3~5 层关键词沿 Z 轴纵深排布高速穿越定格金句（[▶ 演示](demos/fly-through-words/index.html) · [TSX](template/cards/fly-through-words.tsx) · [配方](references/cards/fly-through-words.md)）
> - **多源贝塞尔飞线汇聚池** `bezier-converge` — 左侧多条来源沿发光贝塞尔弧线发射脉冲汇聚撞击核心大池（[▶ 演示](demos/bezier-converge/index.html) · [TSX](template/cards/bezier-converge.tsx) · [配方](references/cards/bezier-converge.md)）

### 5. 标题标注（8 张）

<table>
  <tr>
    <td align="center" width="50%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/chapter-slate-minimal/"><img src="assets/previews/cards/chapter-slate-minimal.png" width="340" alt="极简留白章节切屏" /></a><br/>
      <b>极简留白章节切屏</b> · <code>chapter-slate-minimal</code><br/>
      <sub>大幕切换，85% 呼吸留白 + 超大编号与精炼章节名</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/chapter-slate-minimal/">▶ 演示</a> · <a href="template/cards/chapter-slate-minimal.tsx">TSX</a> · <a href="references/cards/chapter-slate-minimal.md">配方</a>
    </td>
    <td align="center" width="50%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/mask-reveal-headline/"><img src="assets/previews/cards/mask-reveal-headline.png" width="340" alt="编辑部遮罩破土标题" /></a><br/>
      <b>编辑部遮罩破土标题</b> · <code>mask-reveal-headline</code><br/>
      <sub>隐形行高遮罩内大字破土升起 + 胶片微颗粒呼吸</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/mask-reveal-headline/">▶ 演示</a> · <a href="template/cards/mask-reveal-headline.tsx">TSX</a> · <a href="references/cards/mask-reveal-headline.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/hand-drawn-markers/"><img src="assets/previews/cards/hand-drawn-markers.png" width="340" alt="手绘圈选与下划线标注" /></a><br/>
      <b>手绘圈选与下划线标注</b> · <code>hand-drawn-markers</code><br/>
      <sub>荧光/红笔手绘圆圈、波浪下划线、弯箭头、叉号生长</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/hand-drawn-markers/">▶ 演示</a> · <a href="template/cards/hand-drawn-markers.tsx">TSX</a> · <a href="references/cards/hand-drawn-markers.md">配方</a>
    </td>
    <td align="center" width="50%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/kinetic-caption-styles/"><img src="assets/previews/cards/kinetic-caption-styles.png" width="340" alt="无框动态字幕四式" /></a><br/>
      <b>无框动态字幕四式</b> · <code>kinetic-caption-styles</code><br/>
      <sub>马克笔涂抹 / KTV 逐词弹跳 / 编辑部下划线 / 打字印章</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/kinetic-caption-styles/">▶ 演示</a> · <a href="template/cards/kinetic-caption-styles.tsx">TSX</a> · <a href="references/cards/kinetic-caption-styles.md">配方</a>
    </td>
  </tr>
</table>

> **新增入库（+4 张）**：
> - **机密黑条依次拉开解密** `redact-reveal-bars` — 档案黑条逐条向右收缩拉开揭晓底价与内幕词（[▶ 演示](demos/redact-reveal-bars/index.html) · [TSX](template/cards/redact-reveal-bars.tsx) · [配方](references/cards/redact-reveal-bars.md)）
> - **聚光灯金句+电视关机收束** `spotlight-tv-off` — 顶部聚光灯摇摆锁心照亮金句，收尾复古电视关机荧光收束（[▶ 演示](demos/spotlight-tv-off/index.html) · [TSX](template/cards/spotlight-tv-off.tsx) · [配方](references/cards/spotlight-tv-off.md)）
> - **机场机械翻牌大字** `split-flap-board` — 带中缝铰链翻牌格错峰上下翻折拍停亮出核心结论（[▶ 演示](demos/split-flap-board/index.html) · [TSX](template/cards/split-flap-board.tsx) · [配方](references/cards/split-flap-board.md)）
> - **大字标题缩退让位主舞台** `title-demote-stage` — 章节大字居中停留 0.6s 后缩小退居左上角眉题，无缝让位正文要点（[▶ 演示](demos/title-demote-stage/index.html) · [TSX](template/cards/title-demote-stage.tsx) · [配方](references/cards/title-demote-stage.md)）

### 6. 警示互动（5 张）

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/hazard-redline-board/"><img src="assets/previews/cards/hazard-redline-board.png" width="260" alt="黄黑警戒红线清单" /></a><br/>
      <b>黄黑警戒红线清单</b> · <code>hazard-redline-board</code><br/>
      <sub>避坑三条铁律 / 合规红线快速提醒（紧凑 <=4s）</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/hazard-redline-board/">▶ 演示</a> · <a href="template/cards/hazard-redline-board.tsx">TSX</a> · <a href="references/cards/hazard-redline-board.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/triple-charge-overlay/"><img src="assets/previews/cards/triple-charge-overlay.png" width="260" alt="居中柔焦三连互动卡" /></a><br/>
      <b>居中柔焦三连互动卡</b> · <code>triple-charge-overlay</code><br/>
      <sub>中段/片头引导点赞、关注、收藏三连，不断流覆盖</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/triple-charge-overlay/">▶ 演示</a> · <a href="template/cards/triple-charge-overlay.tsx">TSX</a> · <a href="references/cards/triple-charge-overlay.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/visual-collage-beat/"><img src="assets/previews/cards/visual-collage-beat.png" width="260" alt="大主角节拍串讲台" /></a><br/>
      <b>大主角节拍串讲台</b> · <code>visual-collage-beat</code><br/>
      <sub>连续点名 3~4 个品牌/工具/案例的卡点大主角串讲</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/visual-collage-beat/">▶ 演示</a> · <a href="template/cards/visual-collage-beat.tsx">TSX</a> · <a href="references/cards/visual-collage-beat.md">配方</a>
    </td>
  </tr>
</table>

> **新增入库（+2 张）**：
> - **拟真聊单对话流** `chat-flow-dialogue` — 还原真实手机聊单界面，带对方正在输入三点跳动气泡（[▶ 演示](demos/chat-flow-dialogue/index.html) · [TSX](template/cards/chat-flow-dialogue.tsx) · [配方](references/cards/chat-flow-dialogue.md)）
> - **打叉揉纸团抛飞淘汰** `crumple-toss-away` — 错误玩法先打粗红叉再定格揉成纸团抛飞浮现正解（[▶ 演示](demos/crumple-toss-away/index.html) · [TSX](template/cards/crumple-toss-away.tsx) · [配方](references/cards/crumple-toss-away.md)）

---

## 🚀 快速预览与使用

### 方式一：直接在线预览（GitHub Pages）

- **全量交互画廊**：[https://0x0xfan.github.io/talk-stage-kit/](https://0x0xfan.github.io/talk-stage-kit/)
- 支持暗/亮主题切换、6 大分类过滤、关键字检索、实时倍速播放、WebAudio 拟音开关，以及一键复制 Remotion TSX 源码。

### 方式二：本地零依赖离线预览

1. 克隆本仓库：
   ```bash
   git clone https://github.com/0x0xfan/talk-stage-kit.git
   cd talk-stage-kit
   ```
2. **直接用浏览器打开** [`gallery/index.html`](gallery/index.html)（无需 `npm install`，无需启动服务器，`file://` 下全部 60 个动效交互演示离线即播）。
3. 或使用本地 HTTP 服务：
   ```bash
   npx serve .
   # 浏览器打开 http://localhost:3000/gallery/
   ```

### 方式三：作为 AI Agent Skill 使用

在你的 AI 编程助手（Claude Code / Codex / Antigravity）中安装或引用本仓库的 [`SKILL.md`](SKILL.md)：

```bash
# 软链到全局 skills 目录示例
ln -s "$(pwd)" ~/.claude/skills/talk-stage-kit
```

然后向 Agent 下达指令：

```text
请阅读 talk-stage-kit 的 SKILL.md 和 references/visual-variety-playbook.md，
帮我把这份口播稿拆成不撞脸的分镜，并从 template/cards/ 挑选匹配的 Remotion 组件蒙皮实现。
```

---

## 🗂 目录结构

```text
talk-stage-kit/
├── index.html                        # GitHub Pages 根入口（跳转 gallery/index.html）
├── README.md                         # 本说明文档（含实时预览图鉴与在线入口）
├── SKILL.md                          # AI Agent 入口：六步防撞脸分镜与造件规范
├── LICENSE                           # MIT License（圣矾 Shengfan）
├── package.json                      # build:gallery / verify / typecheck 脚本
├── tsconfig.json                     # Remotion TSX 严格类型检查配置
├── assets/
│   ├── logo.svg                      # 项目矢量标识
│   └── previews/                     # README 预览截图、静态图与代表 GIF
├── references/
│   ├── taxonomy.md                   # 6 大类 60 张卡总索引（含语义与输入映射）
│   ├── visual-variety-playbook.md    # 「模式 A」80/20 画面丰富度与词级锚点手册
│   ├── design-language.md            # 双视觉语言令牌、安全区与中性卡蒙皮契约
│   ├── demo-spec.md                  # 配方卡 / TSX / HTML Demo 编写与校验规范
│   └── cards/                        # 60 份配方卡 Markdown（意图、参数表、已知坑）
├── template/
│   ├── cards/                        # 60 份单文件自包含 Remotion TSX（复制即用）
│   ├── motion-systems/               # 词级锚点、3D 透视/放大镜/光刃物理算子、甩镜过渡
│   └── components/                   # 底部字幕条、四式无框动态字幕、顶部章节进度条
├── demos/
│   ├── _lib/                         # 离线演示外壳（demo-shell.css/js + WebAudio sfx.js）
│   └── <slug>/index.html             # 60 个可离线独立播放的 16:9 HTML/CSS/SVG 演示
├── gallery/
│   ├── index.html                    # 单页交互画廊（暗/亮主题、实时播放、源码复制）
│   ├── catalog.js                    # file:// 离线直读目录数据（由脚本自动生成）
│   └── catalog.json                  # 标准 JSON 目录索引
└── scripts/
    ├── build-gallery.mjs             # 扫描 cards/*.md + template/cards/*.tsx 生成画廊数据
    └── verify-repo.mjs               # 完整性、自包含契约、离线合规与脱敏门禁脚本
```

---

## 🛠 校验与二次扩展

如果你往库里新增第 29、第 30 张卡（或把每期新造的 1~2 个专属视觉道具沉淀进来），只需补齐对应 `.md` / `.tsx` / `demos/<slug>/index.html`，然后执行三连校验：

```bash
npm run build:gallery
npm run verify
npm run typecheck
```

---

## ❓ 常见问题（FAQ）

**1. 这是一个直接一键生成视频的软件吗？**  
不是。它是给视频创作者、Remotion 开发者和 AI Agent 参考与复用的**动效舞台组件库 + 排版方法论**。人类可以直接在画廊看动效、抄源码；AI Agent 可以按 `SKILL.md` 和 `references/taxonomy.md` 自动选卡写片。

**2. 为什么每张卡都要写两份（HTML Demo + Remotion TSX）？**  
HTML Demo 让人「打开网页就能秒看效果、拖进度条、听拟音」，无需安装 Node/Remotion 环境；Remotion TSX 则保证「零外部依赖、纯帧号驱动（`useCurrentFrame()`）、可直接进工程渲染 4K/1080p 成片」。

**3. 复用 `template/cards/` 里的 TSX 需要改哪些依赖？**  
不需要改任何内部路径！`template/cards/` 下所有 60 个 TSX 文件均只 `import` 了 `"react"` 和 `"remotion"`，内置了演示用的 SVG 占位图与模拟数据，复制单个文件到你的 Remotion 工程即可跑通，随后替换顶部 `CONFIG` 常量与真实图片路径即可。

---

## 🙏 致谢与开源署名

- **开源整理与实战沉淀**：**圣矾 (Shengfan)**
- **方法论与画廊形态灵感致敬**：[Vincentwei1021/video-talkcraft](https://github.com/Vincentwei1021/video-talkcraft) · [Remotion](https://www.remotion.dev/)

如果这个组件库帮你少踩了几个“PPT 感视频”的坑，欢迎点一个 Star ⭐，也欢迎提 PR 贡献更多高表现力的口播舞台卡片！
