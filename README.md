<div align="center">

<img src="assets/logo.svg" alt="talk-stage-kit logo" width="128" />

<h1>talk-stage-kit</h1>

[![Live Demo](https://img.shields.io/badge/Live%20Demo-%E5%9C%A8%E7%BA%BF%E4%BA%A4%E4%BA%92%E7%94%BB%E5%BB%8A-2563EB?style=for-the-badge)](https://0x0xfan.github.io/talk-stage-kit/)
[![Gallery](https://img.shields.io/badge/Cards-200%20%E5%BC%A0%E5%AE%9E%E6%88%98%E5%8A%A8%E6%95%88%E5%8D%A1-0F766E?style=for-the-badge)](#-200-%E5%BC%A0%E5%AE%9E%E6%88%98%E5%8A%A8%E6%95%88%E5%8D%A1%E5%85%A8%E5%9B%BE%E9%89%B4%E6%8C%89-11-%E5%A4%A7%E7%B1%BB%E9%A2%84%E8%A7%88)
[![Remotion](https://img.shields.io/badge/Remotion-TSX%20%E5%8D%95%E6%96%87%E4%BB%B6%E5%8F%AF%E5%A4%8D%E5%88%B6-18181B?style=for-the-badge)](template/cards/)
[![Mode A](https://img.shields.io/badge/%E7%94%BB%E9%9D%A2%E4%B8%B0%E5%AF%8C%E5%BA%A6-%E6%A8%A1%E5%BC%8F%20A%2080%2F20-D9481E?style=for-the-badge)](references/visual-variety-playbook.md)
[![License](https://img.shields.io/badge/License-MIT-15803D?style=for-the-badge)](LICENSE)

**面向无人出镜与口播商业拆解视频的全栈视觉导演引擎 & Agent Skill（v2.5）**  
**200 张动效配方卡 · 12 套参数化风格皮肤 · 24 套跨镜衔接原语（Carries）· 12 种光学转场算子（StageTransition）· 12 套动态字幕 & SRT 解析 · 60 标准化动效词典 · 31 种 44.1kHz 实录 Foley 音效 · 22 条导演出片门禁**

🚀 **[点击在线体验 v2.5 口播舞台导演中枢（GitHub Pages）→](https://0x0xfan.github.io/talk-stage-kit/)**

<a href="https://0x0xfan.github.io/talk-stage-kit/">
  <img src="assets/previews/gallery-hero.png" alt="talk-stage-kit 在线交互画廊预览" width="100%" />
</a>

</div>

---

**talk-stage-kit** 是一套由 **圣矾 (Shengfan)** 在高频知识科普与商业拆解长视频实战中沉淀出的开源视觉组件库与 AI Agent 制作方法论，设计理念对标 [video-talkcraft](https://github.com/Vincentwei1021/video-talkcraft)，并融合 `video-shotcraft`、`remocn`、`remotion-bits`、`remotion-scenes`、`motion-canvas`、`magicui` 等 GitHub 高星开源工程的构图与动效节奏。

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

## ✨ v2.5 导演中枢核心升级（全栈吸收开源生态 + 原创重写商用合规）

- **12 套参数化风格皮肤引擎（[`references/skins.json`](references/skins.json)）**
  - 从原先双套静态色板进化为 **12 套 Token 驱动风格皮肤**（浅色编辑部 / 暗房光学 / 经典白板便签 / 软木侦探看板 / 金融财报蓝 / 终端极客 / 杂志编辑 / 复古报刊 / 瑞士网格 / 新粗野主义 / 发布会大字 / 高级黑金干货）。
  - 画廊实时根据 `tokens` 自动绘出 16:9 样图，并支持一键复制 **皮肤 AI 提示词** 与 **Token JSON**。
- **24 套原创跨镜衔接原语 & 12 种光学转场算子（[`template/carries/`](template/carries/) + [`references/carries.json`](references/carries.json) + [`stage-transitions.tsx`](template/motion-systems/stage-transitions.tsx)）**
  - 吸收一镜到底连续性理念并 **100% 原创 MIT 重写**，拆分为四大衔接家族：`元素承接(8)`（`C01 人物当载体`、`C02 字幕长成卡`、`C04 卡片推镜变新舞台`、`C05 大标题上移变顶栏`、`C08 标签剥离落成清单`、`C11 分屏吞并成全屏`、`C12 荧光高光变分割轨`、`C13 红线牵引大画布平移`）· `数据升维(6)`（`C03 数据条延展成时间轴`、`C06 巨字拆解成算式`、`C09 单轴旋转成四象限`、`C14 环形占比展开成排行条`、`C15 微折线放大成全景趋势`、`C16 漏斗底口翻转成飞轮`）· `实体揭晓(5)`（`C10 纸角掀开露底层`、`C17 档案袋抽纸进详单`、`C18 水墨扩散吞噬切幕`、`C19 胶片片门竖向滚帧`、`C20 手撕锯齿中缝裂幕`）· `空间光学(5)`（`C07 放大镜潜入证据页`、`C21 大字镂空穿镜入实景`、`C22 甩镜动势横切同轴接力`、`C23 机械光圈收缩切镜`、`C24 前后景虚实移焦切换`）；配套 [`stage-transitions.tsx`](template/motion-systems/stage-transitions.tsx) 提供 12 种零依赖可配音场景级光学转场算子，并附 7 条反例警醒（`carryNot`）。
- **12 套动态字幕模板 & SRT 解析协议（[`template/subtitles/`](template/subtitles/) + [`srt-parser.ts`](template/motion-systems/srt-parser.ts)）**
  - 覆盖卡拉 OK 逐词流光、弹簧跳字、荧光笔涂抹、胶囊追踪、编辑部下划线、终端打字机、双语叠底、竖屏 3 词爆款与新闻底条，并给出 Phase 2 透明背景（Alpha MOV/WebM）叠入剪映接口规范（[`references/srt-overlay-spec.md`](references/srt-overlay-spec.md)）。
- **60 标准化动效词典 · 31 实录 Foley 溯源 · 22 条出片门禁 · 11×6 分布矩阵**
  - 画廊 [`gallery/index.html`](gallery/index.html) 升级为 **9 大工作区导演中枢**，支持 `/` 快捷键搜索、弹窗 `←/→` 连续翻卡、一键复制 AI 规格、在线音效 ▶ 试听与反查引用卡，以及浏览器持久化 22 项出片勾选清单。
- **Phase 2 本地透明动效工作台（[`workbench/`](workbench/) · SRT 自动排卡 + Alpha 直出剪映）**
  - 运行 `npm run workbench`（或双击 [`start-workbench.bat`](start-workbench.bat)）启动本地工作台（`http://127.0.0.1:5177`）：导入 `.srt` 自动按模式 A 排卡、垫底本地原片预览安全区、可视化调节浮卡坐标缩放与 12 套皮肤/动态字幕、沉淀偏好记忆，并一键调用 FFmpeg 导出带真透明 Alpha 通道的 **ProRes 4444 `.MOV`（`yuva444p10le`）** 或 **VP9 `.WebM`（`yuva420p`）**，直接拖入剪映叠在原片上方（原片一帧不重压）。
- **专治无人出镜（Faceless）长视频审美疲劳**（11 大品类 × 6 种画风材质 · 200 张动效卡）：
  - 覆盖 **逻辑版式 / 数据算账 / 证据推拉 / 空间光学 / 标题标注 / 警示互动 + 纸媒桌面 / 人物博弈 / 机械原理 / 地理版图 / 电影叙事**，支持无外网 CDN 离线双击即播。

---

## 🖼 200 张实战动效卡全图鉴（按 11 大类预览）

### 1. 逻辑版式（25 张）

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/agent-workflow-steps/"><img src="assets/previews/cards/agent-workflow-steps.png" width="260" alt="自动化多步勾选与结论流" /></a><br/>
      <b>自动化多步勾选与结论流</b> · <code>agent-workflow-steps</code><br/>
      <sub>逐条展示四步自动化排查或利润测算任务，每一步从旋转加载弧变为绿色打勾…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/agent-workflow-steps/">▶ 演示</a> · <a href="template/cards/agent-workflow-steps.tsx">TSX</a> · <a href="references/cards/agent-workflow-steps.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/apple-bento-spotlight/"><img src="assets/previews/cards/apple-bento-spotlight.png" width="260" alt="发布会风钛金 Bento 亮点墙" /></a><br/>
      <b>发布会风钛金 Bento 亮点墙</b> · <code>apple-bento-spotlight</code><br/>
      <sub>Apple 发布会质感 6 格钛金 Bento 面板内置微图表与芯片…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/apple-bento-spotlight/">▶ 演示</a> · <a href="template/cards/apple-bento-spotlight.tsx">TSX</a> · <a href="references/cards/apple-bento-spotlight.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/bento-grid-build/"><img src="assets/previews/cards/bento-grid-build.png" width="260" alt="Bento 模块逐格拼装墙" /></a><br/>
      <b>Bento 模块逐格拼装墙</b> · <code>bento-grid-build</code><br/>
      <sub>不对称大小网格按错峰弹簧拼装落位，外框流光扫描锁定唯一核心利润模块，…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/bento-grid-build/">▶ 演示</a> · <a href="template/cards/bento-grid-build.tsx">TSX</a> · <a href="references/cards/bento-grid-build.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/checklist-stamps/"><img src="assets/previews/cards/checklist-stamps.png" width="260" alt="三列敲章优势墙" /></a><br/>
      <b>三列敲章优势墙</b> · <code>checklist-stamps</code><br/>
      <sub>无箭头三栏独立卡逐列亮起并落下绿色敲章，专治并列优势与零门槛盘点</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/checklist-stamps/">▶ 演示</a> · <a href="template/cards/checklist-stamps.tsx">TSX</a> · <a href="references/cards/checklist-stamps.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/diagonal-split-vs/"><img src="assets/previews/cards/diagonal-split-vs.png" width="260" alt="对角斜切双阵营对峙" /></a><br/>
      <b>对角斜切双阵营对峙</b> · <code>diagonal-split-vs</code><br/>
      <sub>锐利斜切光刃将画面斜劈为深浅双阵营，从左右斜向切入并列定格，强反差对…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/diagonal-split-vs/">▶ 演示</a> · <a href="template/cards/diagonal-split-vs.tsx">TSX</a> · <a href="references/cards/diagonal-split-vs.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/feature-matrix-pk/"><img src="assets/previews/cards/feature-matrix-pk.png" width="260" alt="多方案横评打分矩阵" /></a><br/>
      <b>多方案横评打分矩阵</b> · <code>feature-matrix-pk</code><br/>
      <sub>四款方案 × 五项硬指标同台打分亮灯，金色高亮整列锁定唯一满贯王牌</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/feature-matrix-pk/">▶ 演示</a> · <a href="template/cards/feature-matrix-pk.tsx">TSX</a> · <a href="references/cards/feature-matrix-pk.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/flywheel-closed-loop/"><img src="assets/previews/cards/flywheel-closed-loop.png" width="260" alt="商业闭环飞轮自转图" /></a><br/>
      <b>商业闭环飞轮自转图</b> · <code>flywheel-closed-loop</code><br/>
      <sub>四段弧形箭头首尾相接依次点亮构成正反馈闭环，中心核心引擎加速转动亮出…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/flywheel-closed-loop/">▶ 演示</a> · <a href="template/cards/flywheel-closed-loop.tsx">TSX</a> · <a href="references/cards/flywheel-closed-loop.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/funnel-tiers/"><img src="assets/previews/cards/funnel-tiers.png" width="260" alt="递进漏斗三层级" /></a><br/>
      <b>递进漏斗三层级</b> · <code>funnel-tiers</code><br/>
      <sub>上宽下窄三层漏斗逐级点亮，把低价引流到高客单复利的递进逻辑一眼看穿</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/funnel-tiers/">▶ 演示</a> · <a href="template/cards/funnel-tiers.tsx">TSX</a> · <a href="references/cards/funnel-tiers.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/horizontal-flow-chain/"><img src="assets/previews/cards/horizontal-flow-chain.png" width="260" alt="三步动作链路流" /></a><br/>
      <b>三步动作链路流</b> · <code>horizontal-flow-chain</code><br/>
      <sub>三大动作节点配合虚线弧形箭头描边推进，终点手机实时亮出毫秒级结果回执</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/horizontal-flow-chain/">▶ 演示</a> · <a href="template/cards/horizontal-flow-chain.tsx">TSX</a> · <a href="references/cards/horizontal-flow-chain.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/iceberg-hidden-cost/"><img src="assets/previews/cards/iceberg-hidden-cost.png" width="260" alt="水面上下冰山隐性成本" /></a><br/>
      <b>水面上下冰山隐性成本</b> · <code>iceberg-hidden-cost</code><br/>
      <sub>波浪水面线横贯画面，水面露出 15% 诱饵报价，水下渐暗潜出 85%…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/iceberg-hidden-cost/">▶ 演示</a> · <a href="template/cards/iceberg-hidden-cost.tsx">TSX</a> · <a href="references/cards/iceberg-hidden-cost.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/leaderboard-podium-pk/"><img src="assets/previews/cards/leaderboard-podium-pk.png" width="260" alt="Top3 榜单领奖台揭晓" /></a><br/>
      <b>Top3 榜单领奖台揭晓</b> · <code>leaderboard-podium-pk</code><br/>
      <sub>季军、亚军、冠军三阶立柱按 3→2→1 悬念依次升起，金牌柱冲顶放光…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/leaderboard-podium-pk/">▶ 演示</a> · <a href="template/cards/leaderboard-podium-pk.tsx">TSX</a> · <a href="references/cards/leaderboard-podium-pk.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/pricing-tier-anchor/"><img src="assets/previews/cards/pricing-tier-anchor.png" width="260" alt="三档定价锚点对比卡" /></a><br/>
      <b>三档定价锚点对比卡</b> · <code>pricing-tier-anchor</code><br/>
      <sub>基础版、旗舰推荐版、尊享版三档报价同台列阵，中间主推档位升起锚点光环…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/pricing-tier-anchor/">▶ 演示</a> · <a href="template/cards/pricing-tier-anchor.tsx">TSX</a> · <a href="references/cards/pricing-tier-anchor.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/roadmap-timeline-rail/"><img src="assets/previews/cards/roadmap-timeline-rail.png" width="260" alt="横向里程碑时间轴推进" /></a><br/>
      <b>横向里程碑时间轴推进</b> · <code>roadmap-timeline-rail</code><br/>
      <sub>水平时间轨道从左向右推进发光进度条，依次点亮上下错落的 4 个里程碑…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/roadmap-timeline-rail/">▶ 演示</a> · <a href="template/cards/roadmap-timeline-rail.tsx">TSX</a> · <a href="references/cards/roadmap-timeline-rail.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/text-rewrite-diff/"><img src="assets/previews/cards/text-rewrite-diff.png" width="260" alt="话术删改重写实时对照" /></a><br/>
      <b>话术删改重写实时对照</b> · <code>text-rewrite-diff</code><br/>
      <sub>上方外行自嗨文案先被红线斜划否定压暗，下方绿色内行爆款卡片随之逐字打…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/text-rewrite-diff/">▶ 演示</a> · <a href="template/cards/text-rewrite-diff.tsx">TSX</a> · <a href="references/cards/text-rewrite-diff.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/venn-merge-insight/"><img src="assets/previews/cards/venn-merge-insight.png" width="260" alt="双圆交集破局合流" /></a><br/>
      <b>双圆交集破局合流</b> · <code>venn-merge-insight</code><br/>
      <sub>左右两个能力/需求圆环相向推入重合，中心交集区域爆亮并弹出唯一破局标…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/venn-merge-insight/">▶ 演示</a> · <a href="template/cards/venn-merge-insight.tsx">TSX</a> · <a href="references/cards/venn-merge-insight.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/vs-split-verdict/"><img src="assets/previews/cards/vs-split-verdict.png" width="260" alt="红绿路线二选一" /></a><br/>
      <b>红绿路线二选一</b> · <code>vs-split-verdict</code><br/>
      <sub>左侧红卡踩坑警示与右侧绿卡稳妥方案同屏对峙，右侧出场时左侧自动压暗退…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/vs-split-verdict/">▶ 演示</a> · <a href="template/cards/vs-split-verdict.tsx">TSX</a> · <a href="references/cards/vs-split-verdict.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/accordion-focus-stack/"><img src="assets/previews/cards/accordion-focus-stack.png" width="260" alt="手风琴折叠逐条展开" /></a><br/>
      <b>手风琴折叠逐条展开</b> · <code>accordion-focus-stack</code><br/>
      <sub>四条要点如手风琴条带纵向堆叠，说到哪一条就丝滑撑开显示详注，同时将前…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/accordion-focus-stack/">▶ 演示</a> · <a href="template/cards/accordion-focus-stack.tsx">TSX</a> · <a href="references/cards/accordion-focus-stack.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/branch-decision-tree/"><img src="assets/previews/cards/branch-decision-tree.png" width="260" alt="树状分叉路线推演" /></a><br/>
      <b>树状分叉路线推演</b> · <code>branch-decision-tree</code><br/>
      <sub>同一起点沿贝塞尔分支向右推演出两条结局路径，劣质分支红叉灰化退场，高…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/branch-decision-tree/">▶ 演示</a> · <a href="template/cards/branch-decision-tree.tsx">TSX</a> · <a href="references/cards/branch-decision-tree.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/crosshair-quadrant/"><img src="assets/previews/cards/crosshair-quadrant.png" width="260" alt="十字四象限聚焦诊断" /></a><br/>
      <b>十字四象限聚焦诊断</b> · <code>crosshair-quadrant</code><br/>
      <sub>1.5px 极细十字轴分割四象限，当前诊断象限 100% 荧光划重点…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/crosshair-quadrant/">▶ 演示</a> · <a href="template/cards/crosshair-quadrant.tsx">TSX</a> · <a href="references/cards/crosshair-quadrant.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/domino-chain-reaction/"><img src="assets/previews/cards/domino-chain-reaction.png" width="260" alt="多米诺连锁杠杆推倒" /></a><br/>
      <b>多米诺连锁杠杆推倒</b> · <code>domino-chain-reaction</code><br/>
      <sub>4 块高度递增的立牌像多米诺骨牌一样依次受撞倾倒推开下一级，末端大牌…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/domino-chain-reaction/">▶ 演示</a> · <a href="template/cards/domino-chain-reaction.tsx">TSX</a> · <a href="references/cards/domino-chain-reaction.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/gantt-parallel-tracks/"><img src="assets/previews/cards/gantt-parallel-tracks.png" width="260" alt="多线并行甘特排期条" /></a><br/>
      <b>多线并行甘特排期条</b> · <code>gantt-parallel-tracks</code><br/>
      <sub>四条并行执行轨道在 30 天时间刻度网格上错峰拉出甘特进度条，竖向今…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/gantt-parallel-tracks/">▶ 演示</a> · <a href="template/cards/gantt-parallel-tracks.tsx">TSX</a> · <a href="references/cards/gantt-parallel-tracks.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/kanban-stage-flow/"><img src="assets/previews/cards/kanban-stage-flow.png" width="260" alt="看板三列工单流转迁徙" /></a><br/>
      <b>看板三列工单流转迁徙</b> · <code>kanban-stage-flow</code><br/>
      <sub>「待接单 → 自动执行 → 已结算」三列看板实时流转，核心工单跨列飞…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/kanban-stage-flow/">▶ 演示</a> · <a href="template/cards/kanban-stage-flow.tsx">TSX</a> · <a href="references/cards/kanban-stage-flow.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/left-verdict-rows/"><img src="assets/previews/cards/left-verdict-rows.png" width="260" alt="左论断右三行点亮" /></a><br/>
      <b>左论断右三行点亮</b> · <code>left-verdict-rows</code><br/>
      <sub>左侧竖线定调一句硬核论断，右侧三条横向实证卡片逐行右滑点亮支撑</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/left-verdict-rows/">▶ 演示</a> · <a href="template/cards/left-verdict-rows.tsx">TSX</a> · <a href="references/cards/left-verdict-rows.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/rolodex-flip-cards/"><img src="assets/previews/cards/rolodex-flip-cards.png" width="260" alt="名片滚轮 3D 翻页清单" /></a><br/>
      <b>名片滚轮 3D 翻页清单</b> · <code>rolodex-flip-cards</code><br/>
      <sub>复古机械名片滚轮槽带左右轴孔与中缝折痕，将三到四条核心红线与结论像翻…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/rolodex-flip-cards/">▶ 演示</a> · <a href="template/cards/rolodex-flip-cards.tsx">TSX</a> · <a href="references/cards/rolodex-flip-cards.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/swimlane-role-handoff/"><img src="assets/previews/cards/swimlane-role-handoff.png" width="260" alt="三方跨泳道交付交接图" /></a><br/>
      <b>三方跨泳道交付交接图</b> · <code>swimlane-role-handoff</code><br/>
      <sub>买家端、自动化中枢、源头供应链三条水平泳道分层铺开，接力信号沿跨泳道…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/swimlane-role-handoff/">▶ 演示</a> · <a href="template/cards/swimlane-role-handoff.tsx">TSX</a> · <a href="references/cards/swimlane-role-handoff.md">配方</a>
    </td>
    <td width="33%"></td>
    <td width="33%"></td>
  </tr>
</table>

### 2. 数据算账（29 张）

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/bar-chart-race/"><img src="assets/previews/cards/bar-chart-race.png" width="260" alt="动态排位赛跑条形图" /></a><br/>
      <b>动态排位赛跑条形图</b> · <code>bar-chart-race</code><br/>
      <sub>多个细分赛道或同行店铺在数周关键帧间平滑伸长并实时换位反超，右下角阶…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/bar-chart-race/">▶ 演示</a> · <a href="template/cards/bar-chart-race.tsx">TSX</a> · <a href="references/cards/bar-chart-race.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/cashflow-ledger-loop/"><img src="assets/previews/cards/cashflow-ledger-loop.png" width="260" alt="资金闭环流转分账台" /></a><br/>
      <b>资金闭环流转分账台</b> · <code>cashflow-ledger-loop</code><br/>
      <sub>买家实付入池后按真实比例流向成本与抽佣并沉淀出高亮净现金流，底部虚线…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/cashflow-ledger-loop/">▶ 演示</a> · <a href="template/cards/cashflow-ledger-loop.tsx">TSX</a> · <a href="references/cards/cashflow-ledger-loop.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/chip-select-price/"><img src="assets/previews/cards/chip-select-price.png" width="260" alt="单选压黑原价划线结算" /></a><br/>
      <b>单选压黑原价划线结算</b> · <code>chip-select-price</code><br/>
      <sub>多个选项胶囊整齐展示，选中项瞬间灰闪反黑锁定且其余项原地压暗不重排，…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/chip-select-price/">▶ 演示</a> · <a href="template/cards/chip-select-price.tsx">TSX</a> · <a href="references/cards/chip-select-price.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/compound-snowball-curve/"><img src="assets/previews/cards/compound-snowball-curve.png" width="260" alt="复利滚雪球指数爆发对比" /></a><br/>
      <b>复利滚雪球指数爆发对比</b> · <code>compound-snowball-curve</code><br/>
      <sub>灰线苦力线性收入与橙金复利指数曲线同框赛跑，第 3 月交叉拐点后指数…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/compound-snowball-curve/">▶ 演示</a> · <a href="template/cards/compound-snowball-curve.tsx">TSX</a> · <a href="references/cards/compound-snowball-curve.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/counter-compare-bars/"><img src="assets/previews/cards/counter-compare-bars.png" width="260" alt="双栏滚轮柱状对比" /></a><br/>
      <b>双栏滚轮柱状对比</b> · <code>counter-compare-bars</code><br/>
      <sub>左右双栏标题过冲滑入，等宽数字滚轮与柱状高度同步拉升对比，收尾敲章定…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/counter-compare-bars/">▶ 演示</a> · <a href="template/cards/counter-compare-bars.tsx">TSX</a> · <a href="references/cards/counter-compare-bars.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/donut-share-breakdown/"><img src="assets/previews/cards/donut-share-breakdown.png" width="260" alt="环形饼图占比逐段切分" /></a><br/>
      <b>环形饼图占比逐段切分</b> · <code>donut-share-breakdown</code><br/>
      <sub>多彩圆环扇区顺时针逐段扫出构成比例，核心主扇区向外微弹出并带动圆心大…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/donut-share-breakdown/">▶ 演示</a> · <a href="template/cards/donut-share-breakdown.tsx">TSX</a> · <a href="references/cards/donut-share-breakdown.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/full-bleed-number/"><img src="assets/previews/cards/full-bleed-number.png" width="260" alt="斜带冲击全屏巨字" /></a><br/>
      <b>斜带冲击全屏巨字</b> · <code>full-bleed-number</code><br/>
      <sub>全幅斜角背景带横扫铺开，巨字数据伴随数字滚轮与震屏冲击落定，底部粗横…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/full-bleed-number/">▶ 演示</a> · <a href="template/cards/full-bleed-number.tsx">TSX</a> · <a href="references/cards/full-bleed-number.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/minimal-equation/"><img src="assets/previews/cards/minimal-equation.png" width="260" alt="暖纸无框对照算式" /></a><br/>
      <b>暖纸无框对照算式</b> · <code>minimal-equation</code><br/>
      <sub>暖纸大留白中三项算式依口播重心逐项弹入、水平重心自动回中，配合荧光笔…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/minimal-equation/">▶ 演示</a> · <a href="template/cards/minimal-equation.tsx">TSX</a> · <a href="references/cards/minimal-equation.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/sankey-flow-split/"><img src="assets/previews/cards/sankey-flow-split.png" width="260" alt="桑基图资金流量分流" /></a><br/>
      <b>桑基图资金流量分流</b> · <code>sankey-flow-split</code><br/>
      <sub>左侧 100% 总盘口按真实比例分叉成三条宽度不等的三次贝塞尔丝带，…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/sankey-flow-split/">▶ 演示</a> · <a href="template/cards/sankey-flow-split.tsx">TSX</a> · <a href="references/cards/sankey-flow-split.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/scatter-quadrant-bubbles/"><img src="assets/previews/cards/scatter-quadrant-bubbles.png" width="260" alt="二维气泡散点蓝海定位" /></a><br/>
      <b>二维气泡散点蓝海定位</b> · <code>scatter-quadrant-bubbles</code><br/>
      <sub>竞争烈度与客单毛利二维象限散点气泡陆续弹开，左上角低竞争高毛利蓝海甜…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/scatter-quadrant-bubbles/">▶ 演示</a> · <a href="template/cards/scatter-quadrant-bubbles.tsx">TSX</a> · <a href="references/cards/scatter-quadrant-bubbles.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/slope-trend-shock/"><img src="assets/previews/cards/slope-trend-shock.png" width="260" alt="折线突破坐标轴飙升" /></a><br/>
      <b>折线突破坐标轴飙升</b> · <code>slope-trend-shock</code><br/>
      <sub>折线起初沿平缓刻度稳步爬坡，越过关键拐点后曲线突然冲破原坐标轴天花板…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/slope-trend-shock/">▶ 演示</a> · <a href="template/cards/slope-trend-shock.tsx">TSX</a> · <a href="references/cards/slope-trend-shock.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/slot-machine-price/"><img src="assets/previews/cards/slot-machine-price.png" width="260" alt="价格滚轮错峰急停" /></a><br/>
      <b>价格滚轮错峰急停</b> · <code>slot-machine-price</code><br/>
      <sub>每一位价格数字独立在机械圆柱滚筒中高速飞转，从左到右错峰急停回弹，闪…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/slot-machine-price/">▶ 演示</a> · <a href="template/cards/slot-machine-price.tsx">TSX</a> · <a href="references/cards/slot-machine-price.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/sparkline-kpi-strip/"><img src="assets/previews/cards/sparkline-kpi-strip.png" width="260" alt="四联核心指标微趋势条" /></a><br/>
      <b>四联核心指标微趋势条</b> · <code>sparkline-kpi-strip</code><br/>
      <sub>四块高对比 KPI 卡片同步滚动出核心数值，卡底内嵌 SVG 微型趋…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/sparkline-kpi-strip/">▶ 演示</a> · <a href="template/cards/sparkline-kpi-strip.tsx">TSX</a> · <a href="references/cards/sparkline-kpi-strip.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/stacked-bar-cost-split/"><img src="assets/previews/cards/stacked-bar-cost-split.png" width="260" alt="百元客单成本堆叠切分柱" /></a><br/>
      <b>百元客单成本堆叠切分柱</b> · <code>stacked-bar-cost-split</code><br/>
      <sub>传统实体店、常规铺货、轻量自动化三根 100% 堆叠柱分层长出，顶部…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/stacked-bar-cost-split/">▶ 演示</a> · <a href="template/cards/stacked-bar-cost-split.tsx">TSX</a> · <a href="references/cards/stacked-bar-cost-split.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/tactile-calculator/"><img src="assets/previews/cards/tactile-calculator.png" width="260" alt="拟真物理按键计算器" /></a><br/>
      <b>拟真物理按键计算器</b> · <code>tactile-calculator</code><br/>
      <sub>左侧立体物理按键按口播逐键下陷高亮并同步刷新 LCD 屏，右侧裸字逐…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/tactile-calculator/">▶ 演示</a> · <a href="template/cards/tactile-calculator.tsx">TSX</a> · <a href="references/cards/tactile-calculator.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/unit-grid-proportion/"><img src="assets/previews/cards/unit-grid-proportion.png" width="260" alt="百格点阵比例可视化" /></a><br/>
      <b>百格点阵比例可视化</b> · <code>unit-grid-proportion</code><br/>
      <sub>10×10 百格矩阵铺开代表全体样本，随后目标比例方格依次高亮反色，…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/unit-grid-proportion/">▶ 演示</a> · <a href="template/cards/unit-grid-proportion.tsx">TSX</a> · <a href="references/cards/unit-grid-proportion.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/waterfall-profit-bridge/"><img src="assets/previews/cards/waterfall-profit-bridge.png" width="260" alt="瀑布流利润拆解桥" /></a><br/>
      <b>瀑布流利润拆解桥</b> · <code>waterfall-profit-bridge</code><br/>
      <sub>总售价柱率先立起，随后各项成本像瀑布一样悬空往下逐级扣除，最后一柱落…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/waterfall-profit-bridge/">▶ 演示</a> · <a href="template/cards/waterfall-profit-bridge.tsx">TSX</a> · <a href="references/cards/waterfall-profit-bridge.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/balance-scale-lever/"><img src="assets/previews/cards/balance-scale-lever.png" width="260" alt="动态物理天平杠杆" /></a><br/>
      <b>动态物理天平杠杆</b> · <code>balance-scale-lever</code><br/>
      <sub>物理支点杠杆在静态微晃后受右侧复购总量驱动大幅下沉倾斜，并伴随底层拍…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/balance-scale-lever/">▶ 演示</a> · <a href="template/cards/balance-scale-lever.tsx">TSX</a> · <a href="references/cards/balance-scale-lever.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/break-even-cross-chart/"><img src="assets/previews/cards/break-even-cross-chart.png" width="260" alt="盈亏平衡交叉拐点图" /></a><br/>
      <b>盈亏平衡交叉拐点图</b> · <code>break-even-cross-chart</code><br/>
      <sub>总成本斜线与总营收斜线从左向右交叉推进，交点前铺红示亏损回本期，穿点…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/break-even-cross-chart/">▶ 演示</a> · <a href="template/cards/break-even-cross-chart.tsx">TSX</a> · <a href="references/cards/break-even-cross-chart.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/bullet-target-gauge/"><img src="assets/previews/cards/bullet-target-gauge.png" width="260" alt="子弹图目标达成标尺" /></a><br/>
      <b>子弹图目标达成标尺</b> · <code>bullet-target-gauge</code><br/>
      <sub>四条水平商业子弹图带及格/良好/优秀灰阶底带，实绩深色主条急速拉升冲…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/bullet-target-gauge/">▶ 演示</a> · <a href="template/cards/bullet-target-gauge.tsx">TSX</a> · <a href="references/cards/bullet-target-gauge.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/clock-peak-wheel/"><img src="assets/previews/cards/clock-peak-wheel.png" width="260" alt="24 小时高峰分布轮盘" /></a><br/>
      <b>24 小时高峰分布轮盘</b> · <code>clock-peak-wheel</code><br/>
      <sub>二十四格环形时钟轮盘随亮黄指针顺时针扫过逐小时点亮热度扇区，晚间高峰…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/clock-peak-wheel/">▶ 演示</a> · <a href="template/cards/clock-peak-wheel.tsx">TSX</a> · <a href="references/cards/clock-peak-wheel.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/cohort-retention-matrix/"><img src="assets/previews/cards/cohort-retention-matrix.png" width="260" alt="用户留存群组热力矩阵" /></a><br/>
      <b>用户留存群组热力矩阵</b> · <code>cohort-retention-matrix</code><br/>
      <sub>上下两组 5 月同期群留存热力矩阵同框对比，一次性买断月月掉底，高频…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/cohort-retention-matrix/">▶ 演示</a> · <a href="template/cards/cohort-retention-matrix.tsx">TSX</a> · <a href="references/cards/cohort-retention-matrix.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/conversion-dropoff-bars/"><img src="assets/previews/cards/conversion-dropoff-bars.png" width="260" alt="全链路转化折损阶梯柱" /></a><br/>
      <b>全链路转化折损阶梯柱</b> · <code>conversion-dropoff-bars</code><br/>
      <sub>五级转化竖柱从左至右阶梯下落，柱间连线标出转化率并在最大断崖处亮起红…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/conversion-dropoff-bars/">▶ 演示</a> · <a href="template/cards/conversion-dropoff-bars.tsx">TSX</a> · <a href="references/cards/conversion-dropoff-bars.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/dumbbell-before-after/"><img src="assets/previews/cards/dumbbell-before-after.png" width="260" alt="哑铃图前后跨度对比" /></a><br/>
      <b>哑铃图前后跨度对比</b> · <code>dumbbell-before-after</code><br/>
      <sub>左侧旧状态圆点落定后，连线向右猛然拉长拽出高亮新状态圆点与差值徽章，…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/dumbbell-before-after/">▶ 演示</a> · <a href="template/cards/dumbbell-before-after.tsx">TSX</a> · <a href="references/cards/dumbbell-before-after.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/gauge-meter-surge/"><img src="assets/previews/cards/gauge-meter-surge.png" width="260" alt="弹簧超调仪表盘飙升" /></a><br/>
      <b>弹簧超调仪表盘飙升</b> · <code>gauge-meter-surge</code><br/>
      <sub>三色渐变圆弧仪表盘配合低阻尼弹簧指针猛然飙升并轻微超调回落，同步跳动…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/gauge-meter-surge/">▶ 演示</a> · <a href="template/cards/gauge-meter-surge.tsx">TSX</a> · <a href="references/cards/gauge-meter-surge.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/heatmap-calendar/"><img src="assets/previews/cards/heatmap-calendar.png" width="260" alt="三十五天收益热力日历" /></a><br/>
      <b>三十五天收益热力日历</b> · <code>heatmap-calendar</code><br/>
      <sub>左侧三十五格收益热力矩阵按对角波浪依次点亮并让峰值格发出脉冲金光，右…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/heatmap-calendar/">▶ 演示</a> · <a href="template/cards/heatmap-calendar.tsx">TSX</a> · <a href="references/cards/heatmap-calendar.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/radar-six-dimension/"><img src="assets/previews/cards/radar-six-dimension.png" width="260" alt="六维雷达能力对比图" /></a><br/>
      <b>六维雷达能力对比图</b> · <code>radar-six-dimension</code><br/>
      <sub>蛛网底盘先展开，旧方案灰虚线多边形先落位，新方案亮色多边形由中心弹性…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/radar-six-dimension/">▶ 演示</a> · <a href="template/cards/radar-six-dimension.tsx">TSX</a> · <a href="references/cards/radar-six-dimension.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/tally-marks-volume/"><img src="assets/previews/cards/tally-marks-volume.png" width="260" alt="正字划道高速计数冲击" /></a><br/>
      <b>正字划道高速计数冲击</b> · <code>tally-marks-volume</code><br/>
      <sub>左侧阵列的五笔划道计数（四竖一斜）如手工刻录般高速连划铺满，右侧超大…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/tally-marks-volume/">▶ 演示</a> · <a href="template/cards/tally-marks-volume.tsx">TSX</a> · <a href="references/cards/tally-marks-volume.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/treemap-budget-blocks/"><img src="assets/previews/cards/treemap-budget-blocks.png" width="260" alt="矩形树图盘子切块对比" /></a><br/>
      <b>矩形树图盘子切块对比</b> · <code>treemap-budget-blocks</code><br/>
      <sub>整块行业蛋糕按真实比例被刀切分割成面积悬殊的矩形块，红海巨头旁亮出高…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/treemap-budget-blocks/">▶ 演示</a> · <a href="template/cards/treemap-budget-blocks.tsx">TSX</a> · <a href="references/cards/treemap-budget-blocks.md">配方</a>
    </td>
    <td width="33%"></td>
  </tr>
</table>

### 3. 证据推拉（32 张）

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/browser-search-zoom/"><img src="assets/previews/cards/browser-search-zoom.png" width="260" alt="浏览器地址栏搜索推近结果页" /></a><br/>
      <b>浏览器地址栏搜索推近结果页</b> · <code>browser-search-zoom</code><br/>
      <sub>拟真浏览器地址栏自动键入关键词回车加载结果列表，随即 1.9x 镜头…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/browser-search-zoom/">▶ 演示</a> · <a href="template/cards/browser-search-zoom.tsx">TSX</a> · <a href="references/cards/browser-search-zoom.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/browser-tab-switch/"><img src="assets/previews/cards/browser-tab-switch.png" width="260" alt="浏览器多标签切换抓包" /></a><br/>
      <b>浏览器多标签切换抓包</b> · <code>browser-tab-switch</code><br/>
      <sub>拟真浏览器顶栏三个标签页依次被光标点亮切换，下方视窗横滑切出对应证据…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/browser-tab-switch/">▶ 演示</a> · <a href="template/cards/browser-tab-switch.tsx">TSX</a> · <a href="references/cards/browser-tab-switch.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/cli-pipeline-stream/"><img src="assets/previews/cards/cli-pipeline-stream.png" width="260" alt="双栏终端流水线实时输出框" /></a><br/>
      <b>双栏终端流水线实时输出框</b> · <code>cli-pipeline-stream</code><br/>
      <sub>左栏暗黑 CLI 逐级跑满四道任务进度条，右栏同步实时吐出结构化 J…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/cli-pipeline-stream/">▶ 演示</a> · <a href="template/cards/cli-pipeline-stream.tsx">TSX</a> · <a href="references/cards/cli-pipeline-stream.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/dual-phone-clash/"><img src="assets/previews/cards/dual-phone-clash.png" width="260" alt="双手机左右硬对比" /></a><br/>
      <b>双手机左右硬对比</b> · <code>dual-phone-clash</code><br/>
      <sub>两台钛金属灵动岛手机左右先后入场，先聚焦左机基础版再切到右机企业版，…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/dual-phone-clash/">▶ 演示</a> · <a href="template/cards/dual-phone-clash.tsx">TSX</a> · <a href="references/cards/dual-phone-clash.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/multi-window-cascade/"><img src="assets/previews/cards/multi-window-cascade.png" width="260" alt="桌面多窗口层叠切换聚焦" /></a><br/>
      <b>桌面多窗口层叠切换聚焦</b> · <code>multi-window-cascade</code><br/>
      <sub>三个 macOS 质感工作窗口斜向层叠铺开，前窗退居暗层让位，后排核…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/multi-window-cascade/">▶ 演示</a> · <a href="template/cards/multi-window-cascade.tsx">TSX</a> · <a href="references/cards/multi-window-cascade.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/order-bubble-stream/"><img src="assets/previews/cards/order-bubble-stream.png" width="260" alt="成交订单与私聊气泡联动流" /></a><br/>
      <b>成交订单与私聊气泡联动流</b> · <code>order-bubble-stream</code><br/>
      <sub>左侧微信风客服对话气泡自动应答并抛出拍单链接，右侧实时同步涌出下单、…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/order-bubble-stream/">▶ 演示</a> · <a href="template/cards/order-bubble-stream.tsx">TSX</a> · <a href="references/cards/order-bubble-stream.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/phone-scroll-callout/"><img src="assets/previews/cards/phone-scroll-callout.png" width="260" alt="竖滑视窗牵引标注" /></a><br/>
      <b>竖滑视窗牵引标注</b> · <code>phone-scroll-callout</code><br/>
      <sub>居中钛金属手机视窗平滑向上滚动长清单，依次在 3 个关键条目停靠并在…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/phone-scroll-callout/">▶ 演示</a> · <a href="template/cards/phone-scroll-callout.tsx">TSX</a> · <a href="references/cards/phone-scroll-callout.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/phone-stack-showcase/"><img src="assets/previews/cards/phone-stack-showcase.png" width="260" alt="三端手机 3D 错落切换" /></a><br/>
      <b>三端手机 3D 错落切换</b> · <code>phone-stack-showcase</code><br/>
      <sub>三部竖屏真机框以 3D 透视错落叠放排开，依次推至正中放大高亮并配框…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/phone-stack-showcase/">▶ 演示</a> · <a href="template/cards/phone-stack-showcase.tsx">TSX</a> · <a href="references/cards/phone-stack-showcase.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/receipt-invoice-print/"><img src="assets/previews/cards/receipt-invoice-print.png" width="260" alt="热敏小票逐行打印盖章" /></a><br/>
      <b>热敏小票逐行打印盖章</b> · <code>receipt-invoice-print</code><br/>
      <sub>带锯齿撕口的热敏结算小票从上方出纸槽逐顿吐出明细行，最后红色/绿色实…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/receipt-invoice-print/">▶ 演示</a> · <a href="template/cards/receipt-invoice-print.tsx">TSX</a> · <a href="references/cards/receipt-invoice-print.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/screen-zoom-cursor/"><img src="assets/previews/cards/screen-zoom-cursor.png" width="260" alt="录屏网页变焦点击特写" /></a><br/>
      <b>录屏网页变焦点击特写</b> · <code>screen-zoom-cursor</code><br/>
      <sub>网页截图或真实录屏视频套用同源模糊底床零黑边展示，2.2x 镜头平滑…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/screen-zoom-cursor/">▶ 演示</a> · <a href="template/cards/screen-zoom-cursor.tsx">TSX</a> · <a href="references/cards/screen-zoom-cursor.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/spotlight-zoom-split/"><img src="assets/previews/cards/spotlight-zoom-split.png" width="260" alt="左大字右单窗推拉" /></a><br/>
      <b>左大字右单窗推拉</b> · <code>spotlight-zoom-split</code><br/>
      <sub>左侧纯裸大字结论随停靠点切换，右侧浏览器视窗对高密度报表平滑推拉聚焦…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/spotlight-zoom-split/">▶ 演示</a> · <a href="template/cards/spotlight-zoom-split.tsx">TSX</a> · <a href="references/cards/spotlight-zoom-split.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/table-filter-narrow/"><img src="assets/previews/cards/table-filter-narrow.png" width="260" alt="多行数据表动态筛选收敛" /></a><br/>
      <b>多行数据表动态筛选收敛</b> · <code>table-filter-narrow</code><br/>
      <sub>顶部筛选胶囊条件依次点亮，杂乱数据行平滑折叠淘汰，只留下高毛利蓝海目…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/table-filter-narrow/">▶ 演示</a> · <a href="template/cards/table-filter-narrow.tsx">TSX</a> · <a href="references/cards/table-filter-narrow.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/vox-paper-clash/"><img src="assets/previews/cards/vox-paper-clash.png" width="260" alt="相纸荧光水彩对撞" /></a><br/>
      <b>相纸荧光水彩对撞</b> · <code>vox-paper-clash</code><br/>
      <sub>左侧微倾白边相纸呈现研究报告摘要，两道荧光黄水彩先后扫过关键数据，碳…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/vox-paper-clash/">▶ 演示</a> · <a href="template/cards/vox-paper-clash.tsx">TSX</a> · <a href="references/cards/vox-paper-clash.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/card-fan-spread/"><img src="assets/previews/cards/card-fan-spread.png" width="260" alt="叠放卡堆扇形展开高亮" /></a><br/>
      <b>叠放卡堆扇形展开高亮</b> · <code>card-fan-spread</code><br/>
      <sub>叠成一沓的案例卡片像扑克一样扇形弹开，随后目标卡片上浮居中高亮给出短…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/card-fan-spread/">▶ 演示</a> · <a href="template/cards/card-fan-spread.tsx">TSX</a> · <a href="references/cards/card-fan-spread.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/code-diff-inspector/"><img src="assets/previews/cards/code-diff-inspector.png" width="260" alt="双栏代码与配置 Diff 对比框" /></a><br/>
      <b>双栏代码与配置 Diff 对比框</b> · <code>code-diff-inspector</code><br/>
      <sub>经典 Git Diff 双栏对比框，左侧红标旧版死板参数被激光扫线划…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/code-diff-inspector/">▶ 演示</a> · <a href="template/cards/code-diff-inspector.tsx">TSX</a> · <a href="references/cards/code-diff-inspector.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/context-menu-action/"><img src="assets/previews/cards/context-menu-action.png" width="260" alt="右键菜单精准点选触发动作" /></a><br/>
      <b>右键菜单精准点选触发动作</b> · <code>context-menu-action</code><br/>
      <sub>鼠标右键唤醒毛玻璃快捷菜单，光标下移选中「一键批量测算并上架」后即时…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/context-menu-action/">▶ 演示</a> · <a href="template/cards/context-menu-action.tsx">TSX</a> · <a href="references/cards/context-menu-action.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/dropdown-formula-split/"><img src="assets/previews/cards/dropdown-formula-split.png" width="260" alt="词表荧光提取公式" /></a><br/>
      <b>词表荧光提取公式</b> · <code>dropdown-formula-split</code><br/>
      <sub>左侧搜索下拉词表相纸逐条荧光黄涂抹，右侧同步提炼出“核心场景词 + …</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/dropdown-formula-split/">▶ 演示</a> · <a href="template/cards/dropdown-formula-split.tsx">TSX</a> · <a href="references/cards/dropdown-formula-split.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/echo-blur-bed/"><img src="assets/previews/cards/echo-blur-bed.png" width="260" alt="同源模糊底床主图缓推" /></a><br/>
      <b>同源模糊底床主图缓推</b> · <code>echo-blur-bed</code><br/>
      <sub>用同一张证据图放大模糊做满屏底床消除黑边，前景清晰单据配合大字结论缓…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/echo-blur-bed/">▶ 演示</a> · <a href="template/cards/echo-blur-bed.tsx">TSX</a> · <a href="references/cards/echo-blur-bed.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/file-tree-reveal/"><img src="assets/previews/cards/file-tree-reveal.png" width="260" alt="工程目录树逐级展开定位" /></a><br/>
      <b>工程目录树逐级展开定位</b> · <code>file-tree-reveal</code><br/>
      <sub>左侧 IDE 文件目录树逐层折叠展开并高亮锁定核心配置文件，右侧随即…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/file-tree-reveal/">▶ 演示</a> · <a href="template/cards/file-tree-reveal.tsx">TSX</a> · <a href="references/cards/file-tree-reveal.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/gallery-wall-dolly/"><img src="assets/previews/cards/gallery-wall-dolly.png" width="260" alt="3D 照片墙横扫聚焦" /></a><br/>
      <b>3D 照片墙横扫聚焦</b> · <code>gallery-wall-dolly</code><br/>
      <sub>三到五张实证截图排成微弧形 3D 展墙，镜头匀速横扫后弹簧锁定高亮关…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/gallery-wall-dolly/">▶ 演示</a> · <a href="template/cards/gallery-wall-dolly.tsx">TSX</a> · <a href="references/cards/gallery-wall-dolly.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/logistics-tracking-timeline/"><img src="assets/previews/cards/logistics-tracking-timeline.png" width="260" alt="订单交付节点实时履约时间线" /></a><br/>
      <b>订单交付节点实时履约时间线</b> · <code>logistics-tracking-timeline</code><br/>
      <sub>拟真订单履约详情卡从「下单锁定 → API 校验 → 凭证下发 → …</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/logistics-tracking-timeline/">▶ 演示</a> · <a href="template/cards/logistics-tracking-timeline.tsx">TSX</a> · <a href="references/cards/logistics-tracking-timeline.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/macos-dock-magnify/"><img src="assets/previews/cards/macos-dock-magnify.png" width="260" alt="macOS Dock 栏工具集放大巡检" /></a><br/>
      <b>macOS Dock 栏工具集放大巡检</b> · <code>macos-dock-magnify</code><br/>
      <sub>Apple 风底部毛玻璃 Dock 栏陈列 6 款工具，光标平滑滑过…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/macos-dock-magnify/">▶ 演示</a> · <a href="template/cards/macos-dock-magnify.tsx">TSX</a> · <a href="references/cards/macos-dock-magnify.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/optical-loupe-inspect/"><img src="assets/previews/cards/optical-loupe-inspect.png" width="260" alt="实体光学放大镜巡检" /></a><br/>
      <b>实体光学放大镜巡检</b> · <code>optical-loupe-inspect</code><br/>
      <sub>桌面平铺高密度服务协议明细单，黄铜实体光学放大镜带手柄平滑巡游，镜片…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/optical-loupe-inspect/">▶ 演示</a> · <a href="template/cards/optical-loupe-inspect.tsx">TSX</a> · <a href="references/cards/optical-loupe-inspect.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/paper-tear-split/"><img src="assets/previews/cards/paper-tear-split.png" width="260" alt="锯齿撕纸揭示底层真相" /></a><br/>
      <b>锯齿撕纸揭示底层真相</b> · <code>paper-tear-split</code><br/>
      <sub>上层包装话术纸面先蓄力微震，随锯齿撕裂线从顶到底劈开并向两侧 3D …</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/paper-tear-split/">▶ 演示</a> · <a href="template/cards/paper-tear-split.tsx">TSX</a> · <a href="references/cards/paper-tear-split.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/pip-corner-commentary/"><img src="assets/previews/cards/pip-corner-commentary.png" width="260" alt="画中画角落双视窗协同" /></a><br/>
      <b>画中画角落双视窗协同</b> · <code>pip-corner-commentary</code><br/>
      <sub>主界面缓推展示全局，中途右下角平滑弹出高对比画中画特写窗并引出牵引连…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/pip-corner-commentary/">▶ 演示</a> · <a href="template/cards/pip-corner-commentary.tsx">TSX</a> · <a href="references/cards/pip-corner-commentary.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/polaroid-toss-desk/"><img src="assets/previews/cards/polaroid-toss-desk.png" width="260" alt="拍立得连甩落桌" /></a><br/>
      <b>拍立得连甩落桌</b> · <code>polaroid-toss-desk</code><br/>
      <sub>三到四张带白色相框与底栏手写短注的实拍证据图，带着斜向惯性与倾角依次…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/polaroid-toss-desk/">▶ 演示</a> · <a href="template/cards/polaroid-toss-desk.tsx">TSX</a> · <a href="references/cards/polaroid-toss-desk.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/rack-focus-pair/"><img src="assets/previews/cards/rack-focus-pair.png" width="260" alt="左右双卡焦点接力" /></a><br/>
      <b>左右双卡焦点接力</b> · <code>rack-focus-pair</code><br/>
      <sub>左右两张证据卡通过电影机变焦感景深虚实切换，先看表面说法，再切焦锁定…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/rack-focus-pair/">▶ 演示</a> · <a href="template/cards/rack-focus-pair.tsx">TSX</a> · <a href="references/cards/rack-focus-pair.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/search-dropdown-demo/"><img src="assets/previews/cards/search-dropdown-demo.png" width="260" alt="模拟搜索下拉词筛选" /></a><br/>
      <b>模拟搜索下拉词筛选</b> · <code>search-dropdown-demo</code><br/>
      <sub>仿真搜索框逐字键入词根，弹性弹出联想词下拉列表，光标滑向目标蓝海词完…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/search-dropdown-demo/">▶ 演示</a> · <a href="template/cards/search-dropdown-demo.tsx">TSX</a> · <a href="references/cards/search-dropdown-demo.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/split-compare-slider/"><img src="assets/previews/cards/split-compare-slider.png" width="260" alt="发光中线拉帘对比" /></a><br/>
      <b>发光中线拉帘对比</b> · <code>split-compare-slider</code><br/>
      <sub>经典 Before/After 发光拉杆滑轨配合同源模糊放大底床与侧…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/split-compare-slider/">▶ 演示</a> · <a href="template/cards/split-compare-slider.tsx">TSX</a> · <a href="references/cards/split-compare-slider.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/terminal-command-trace/"><img src="assets/previews/cards/terminal-command-trace.png" width="260" alt="终端命令行实时执行抓包" /></a><br/>
      <b>终端命令行实时执行抓包</b> · <code>terminal-command-trace</code><br/>
      <sub>暗黑终端窗口内命令逐字敲入并回车，系统日志逐行飞出实时汇总结果，结尾…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/terminal-command-trace/">▶ 演示</a> · <a href="template/cards/terminal-command-trace.tsx">TSX</a> · <a href="references/cards/terminal-command-trace.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/wireframe-to-live-ui/"><img src="assets/previews/cards/wireframe-to-live-ui.png" width="260" alt="线框草图扫码蜕变成品页" /></a><br/>
      <b>线框草图扫码蜕变成品页</b> · <code>wireframe-to-live-ui</code><br/>
      <sub>蓝图线框草图先带着尺寸辅助线入场，发光竖直扫描光刃自左向右扫过，光刃…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/wireframe-to-live-ui/">▶ 演示</a> · <a href="template/cards/wireframe-to-live-ui.tsx">TSX</a> · <a href="references/cards/wireframe-to-live-ui.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/xray-scan-reveal/"><img src="assets/previews/cards/xray-scan-reveal.png" width="260" alt="X光透视扫描揭底价" /></a><br/>
      <b>X光透视扫描揭底价</b> · <code>xray-scan-reveal</code><br/>
      <sub>发光 X 光扫描束平滑扫过前台标价面板，光束所过之处实时显露出底层真…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/xray-scan-reveal/">▶ 演示</a> · <a href="template/cards/xray-scan-reveal.tsx">TSX</a> · <a href="references/cards/xray-scan-reveal.md">配方</a>
    </td>
    <td width="33%"></td>
  </tr>
</table>

### 4. 空间光学（23 张）

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/bezier-converge/"><img src="assets/previews/cards/bezier-converge.png" width="260" alt="多源贝塞尔飞线汇聚池" /></a><br/>
      <b>多源贝塞尔飞线汇聚池</b> · <code>bezier-converge</code><br/>
      <sub>左侧三到五个渠道或流量来源沿着发光 SVG 三次贝塞尔曲线发射脉冲光…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/bezier-converge/">▶ 演示</a> · <a href="template/cards/bezier-converge.tsx">TSX</a> · <a href="references/cards/bezier-converge.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/cube-flip-90/"><img src="assets/previews/cards/cube-flip-90.png" width="260" alt="3D 立方体 90° 翻面" /></a><br/>
      <b>3D 立方体 90° 翻面</b> · <code>cube-flip-90</code><br/>
      <sub>白色表面卖点卡悬在空间正中，随 3D 立方体利落旋转 90° 切入深…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/cube-flip-90/">▶ 演示</a> · <a href="template/cards/cube-flip-90.tsx">TSX</a> · <a href="references/cards/cube-flip-90.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/curtain-split-stage/"><img src="assets/previews/cards/curtain-split-stage.png" width="260" alt="双开金属幕门居中拉启" /></a><br/>
      <b>双开金属幕门居中拉启</b> · <code>curtain-split-stage</code><br/>
      <sub>左右两扇深色金属拉丝幕门中缝亮起光束后向两侧高速滑开，内部明亮高能核…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/curtain-split-stage/">▶ 演示</a> · <a href="template/cards/curtain-split-stage.tsx">TSX</a> · <a href="references/cards/curtain-split-stage.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/drone-dive-target/"><img src="assets/previews/cards/drone-dive-target.png" width="260" alt="高空全景俯冲砸进单点特写" /></a><br/>
      <b>高空全景俯冲砸进单点特写</b> · <code>drone-dive-target</code><br/>
      <sub>相机先从高空垂直俯瞰全盘 12 个赛道矩阵，随后像无人机俯冲般急拉并…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/drone-dive-target/">▶ 演示</a> · <a href="template/cards/drone-dive-target.tsx">TSX</a> · <a href="references/cards/drone-dive-target.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/dual-beam-bridge/"><img src="assets/previews/cards/dual-beam-bridge.png" width="260" alt="双侧设备流光粒子桥接" /></a><br/>
      <b>双侧设备流光粒子桥接</b> · <code>dual-beam-bridge</code><br/>
      <sub>左侧三端获客入口发射流光脉冲沿贝塞尔光缆穿过中央 AI 引擎核，同步…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/dual-beam-bridge/">▶ 演示</a> · <a href="template/cards/dual-beam-bridge.tsx">TSX</a> · <a href="references/cards/dual-beam-bridge.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/exploded-layer-stack/"><img src="assets/previews/cards/exploded-layer-stack.png" width="260" alt="3D 轴测页面构件爆炸分解" /></a><br/>
      <b>3D 轴测页面构件爆炸分解</b> · <code>exploded-layer-stack</code><br/>
      <sub>整套系统面板以 3D 轴测平躺，四层结构沿 Z 轴法线错峰炸开悬浮并…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/exploded-layer-stack/">▶ 演示</a> · <a href="template/cards/exploded-layer-stack.tsx">TSX</a> · <a href="references/cards/exploded-layer-stack.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/perspective-plane-3d/"><img src="assets/previews/cards/perspective-plane-3d.png" width="260" alt="3D 透视平面舞台" /></a><br/>
      <b>3D 透视平面舞台</b> · <code>perspective-plane-3d</code><br/>
      <sub>暗房氛围下带 3D 空间倾角悬浮的后台数据面板，配合聚光灯压暗周围区…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/perspective-plane-3d/">▶ 演示</a> · <a href="template/cards/perspective-plane-3d.tsx">TSX</a> · <a href="references/cards/perspective-plane-3d.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/perspective-stack-deck/"><img src="assets/previews/cards/perspective-stack-deck.png" width="260" alt="3D 纵深斜列卡片抽屉轮巡" /></a><br/>
      <b>3D 纵深斜列卡片抽屉轮巡</b> · <code>perspective-stack-deck</code><br/>
      <sub>四张 3D 卡片沿纵深斜向叠成抽屉队列，前卡向左上方翻飞退场，后卡丝…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/perspective-stack-deck/">▶ 演示</a> · <a href="template/cards/perspective-stack-deck.tsx">TSX</a> · <a href="references/cards/perspective-stack-deck.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/quad-montage-grid/"><img src="assets/previews/cards/quad-montage-grid.png" width="260" alt="四宫格错拍并行蒙太奇" /></a><br/>
      <b>四宫格错拍并行蒙太奇</b> · <code>quad-montage-grid</code><br/>
      <sub>2×2 明暗棋盘四宫格同步跑各自微动画（搜索/打勾/增长/弹出），重…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/quad-montage-grid/">▶ 演示</a> · <a href="template/cards/quad-montage-grid.tsx">TSX</a> · <a href="references/cards/quad-montage-grid.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/tilt-3d-hero-card/"><img src="assets/previews/cards/tilt-3d-hero-card.png" width="260" alt="Apple 风 3D 透视光影浮卡" /></a><br/>
      <b>Apple 风 3D 透视光影浮卡</b> · <code>tilt-3d-hero-card</code><br/>
      <sub>暗房空间中大主卡随视角做 3D 俯仰偏转，表面斜向镜面高光缓缓掠过，…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/tilt-3d-hero-card/">▶ 演示</a> · <a href="template/cards/tilt-3d-hero-card.tsx">TSX</a> · <a href="references/cards/tilt-3d-hero-card.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/whip-pan-transition/"><img src="assets/previews/cards/whip-pan-transition.png" width="260" alt="无停顿甩镜推进" /></a><br/>
      <b>无停顿甩镜推进</b> · <code>whip-pan-transition</code><br/>
      <sub>两幕画面之间通过横向甩镜加速推入与结尾微缩出无缝衔接，彻底消除传统 …</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/whip-pan-transition/">▶ 演示</a> · <a href="template/cards/whip-pan-transition.tsx">TSX</a> · <a href="references/cards/whip-pan-transition.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/carousel-3d-ring/"><img src="assets/previews/cards/carousel-3d-ring.png" width="260" alt="3D 旋转木马展架" /></a><br/>
      <b>3D 旋转木马展架</b> · <code>carousel-3d-ring</code><br/>
      <sub>多张证据卡片沿 3D 圆环排成立体展架匀速飞转，随纵深远近渐隐后弹簧…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/carousel-3d-ring/">▶ 演示</a> · <a href="template/cards/carousel-3d-ring.tsx">TSX</a> · <a href="references/cards/carousel-3d-ring.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/depth-blur-rack-shelf/"><img src="assets/previews/cards/depth-blur-rack-shelf.png" width="260" alt="三层纵深展架推镜穿越" /></a><br/>
      <b>三层纵深展架推镜穿越</b> · <code>depth-blur-rack-shelf</code><br/>
      <sub>前中远三层空间展架沿 Z 轴纵向排开，虚拟镜头推穿前层虚化表面卖点，…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/depth-blur-rack-shelf/">▶ 演示</a> · <a href="template/cards/depth-blur-rack-shelf.tsx">TSX</a> · <a href="references/cards/depth-blur-rack-shelf.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/fluted-glass-reveal/"><img src="assets/previews/cards/fluted-glass-reveal.png" width="260" alt="长虹玻璃折射扫过显影" /></a><br/>
      <b>长虹玻璃折射扫过显影</b> · <code>fluted-glass-reveal</code><br/>
      <sub>竖向长虹压花玻璃棱镜幕布遮罩在画面前方形成光学折射模糊，随后棱镜幕向…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/fluted-glass-reveal/">▶ 演示</a> · <a href="template/cards/fluted-glass-reveal.tsx">TSX</a> · <a href="references/cards/fluted-glass-reveal.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/fly-through-words/"><img src="assets/previews/cards/fly-through-words.png" width="260" alt="Z轴穿越文字空间" /></a><br/>
      <b>Z轴穿越文字空间</b> · <code>fly-through-words</code><br/>
      <sub>三到四层中文关键词沿 Z 轴纵深排列在暗色聚光空间，镜头高速穿过前几…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/fly-through-words/">▶ 演示</a> · <a href="template/cards/fly-through-words.tsx">TSX</a> · <a href="references/cards/fly-through-words.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/holo-prism-badge/"><img src="assets/previews/cards/holo-prism-badge.png" width="260" alt="全息棱镜徽章高光旋转舞台" /></a><br/>
      <b>全息棱镜徽章高光旋转舞台</b> · <code>holo-prism-badge</code><br/>
      <sub>暗房中央一枚 3D 全息棱镜盾徽缓缓偏转折射流光边线，四周放射弹出四…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/holo-prism-badge/">▶ 演示</a> · <a href="template/cards/holo-prism-badge.tsx">TSX</a> · <a href="references/cards/holo-prism-badge.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/iris-aperture-focus/"><img src="assets/previews/cards/iris-aperture-focus.png" width="260" alt="相机光圈缩孔聚光切入" /></a><br/>
      <b>相机光圈缩孔聚光切入</b> · <code>iris-aperture-focus</code><br/>
      <sub>相机八叶光圈叶片先收缩锁定中心亮眼，随后疾速绽放铺开明亮主舞台，干脆…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/iris-aperture-focus/">▶ 演示</a> · <a href="template/cards/iris-aperture-focus.tsx">TSX</a> · <a href="references/cards/iris-aperture-focus.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/louver-blinds-wipe/"><img src="assets/previews/cards/louver-blinds-wipe.png" width="260" alt="百叶窗光栅同步翻转切景" /></a><br/>
      <b>百叶窗光栅同步翻转切景</b> · <code>louver-blinds-wipe</code><br/>
      <sub>八条等宽竖向百叶条带从左至右波浪翻转 180°，将旧的表面认知页秩序…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/louver-blinds-wipe/">▶ 演示</a> · <a href="template/cards/louver-blinds-wipe.tsx">TSX</a> · <a href="references/cards/louver-blinds-wipe.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/mosaic-grid-reframe/"><img src="assets/previews/cards/mosaic-grid-reframe.png" width="260" alt="多图网格推近聚焦" /></a><br/>
      <b>多图网格推近聚焦</b> · <code>mosaic-grid-reframe</code><br/>
      <sub>四到六张实测截图排成整齐矩阵，随后镜头带 3D 纵深推近锁定唯一核心…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/mosaic-grid-reframe/">▶ 演示</a> · <a href="template/cards/mosaic-grid-reframe.tsx">TSX</a> · <a href="references/cards/mosaic-grid-reframe.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/orbit-ring-ecosystem/"><img src="assets/previews/cards/orbit-ring-ecosystem.png" width="260" alt="中心核心多卫星轨道公转" /></a><br/>
      <b>中心核心多卫星轨道公转</b> · <code>orbit-ring-ecosystem</code><br/>
      <sub>中心主引擎发光脉冲锚定舞台中央，外围四颗业务/流量卫星沿双环虚线轨道…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/orbit-ring-ecosystem/">▶ 演示</a> · <a href="template/cards/orbit-ring-ecosystem.tsx">TSX</a> · <a href="references/cards/orbit-ring-ecosystem.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/origami-fold-reveal/"><img src="assets/previews/cards/origami-fold-reveal.png" width="260" alt="3D 折纸对折展开揭示画面" /></a><br/>
      <b>3D 折纸对折展开揭示画面</b> · <code>origami-fold-reveal</code><br/>
      <sub>折叠封面卡沿垂直与水平中缝铰链逐次 3D 翻开摊平，从一张表面小卡翻…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/origami-fold-reveal/">▶ 演示</a> · <a href="template/cards/origami-fold-reveal.tsx">TSX</a> · <a href="references/cards/origami-fold-reveal.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/parallax-layer-stack/"><img src="assets/previews/cards/parallax-layer-stack.png" width="260" alt="多层空间景深视差" /></a><br/>
      <b>多层空间景深视差</b> · <code>parallax-layer-stack</code><br/>
      <sub>背景坐标点阵、中景主数据看板与前景悬浮标签卡沿 Z 轴错位视差滑动，…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/parallax-layer-stack/">▶ 演示</a> · <a href="template/cards/parallax-layer-stack.tsx">TSX</a> · <a href="references/cards/parallax-layer-stack.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/split-blade-wipe/"><img src="assets/previews/cards/split-blade-wipe.png" width="260" alt="斜刀双幕光学切景" /></a><br/>
      <b>斜刀双幕光学切景</b> · <code>split-blade-wipe</code><br/>
      <sub>暗调旧现状被 14 度斜切光刃从左向右丝滑揭开，揭示浅色编辑部新场景…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/split-blade-wipe/">▶ 演示</a> · <a href="template/cards/split-blade-wipe.tsx">TSX</a> · <a href="references/cards/split-blade-wipe.md">配方</a>
    </td>
    <td width="33%"></td>
  </tr>
</table>

### 5. 标题标注（22 张）

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/chapter-index-toc/"><img src="assets/previews/cards/chapter-index-toc.png" width="260" alt="动态目录高亮接力翻篇" /></a><br/>
      <b>动态目录高亮接力翻篇</b> · <code>chapter-index-toc</code><br/>
      <sub>四大章节目录条左对齐整齐展开，已讲完章节打绿勾退暗，当前新章节亮起朱…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/chapter-index-toc/">▶ 演示</a> · <a href="template/cards/chapter-index-toc.tsx">TSX</a> · <a href="references/cards/chapter-index-toc.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/chapter-slate-minimal/"><img src="assets/previews/cards/chapter-slate-minimal.png" width="260" alt="极简留白章节切屏" /></a><br/>
      <b>极简留白章节切屏</b> · <code>chapter-slate-minimal</code><br/>
      <sub>85% 极简呼吸留白底床配合超大章节号 02 与精炼主标题破土滑入，…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/chapter-slate-minimal/">▶ 演示</a> · <a href="template/cards/chapter-slate-minimal.tsx">TSX</a> · <a href="references/cards/chapter-slate-minimal.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/hand-drawn-markers/"><img src="assets/previews/cards/hand-drawn-markers.png" width="260" alt="手绘圈选与下划线标注" /></a><br/>
      <b>手绘圈选与下划线标注</b> · <code>hand-drawn-markers</code><br/>
      <sub>在干净报告摘要卡上依次生长出荧光红圈、波浪双层下划线、斜劈叉号与手绘…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/hand-drawn-markers/">▶ 演示</a> · <a href="template/cards/hand-drawn-markers.tsx">TSX</a> · <a href="references/cards/hand-drawn-markers.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/kinetic-caption-styles/"><img src="assets/previews/cards/kinetic-caption-styles.png" width="260" alt="无框动态字幕四式" /></a><br/>
      <b>无框动态字幕四式</b> · <code>kinetic-caption-styles</code><br/>
      <sub>960×540 舞台分四格同屏演示四种无框高对比字幕风格，词级开口同…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/kinetic-caption-styles/">▶ 演示</a> · <a href="template/cards/kinetic-caption-styles.tsx">TSX</a> · <a href="references/cards/kinetic-caption-styles.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/kinetic-word-bounce/"><img src="assets/previews/cards/kinetic-word-bounce.png" width="260" alt="高能逐词卡点大字弹跳" /></a><br/>
      <b>高能逐词卡点大字弹跳</b> · <code>kinetic-word-bounce</code><br/>
      <sub>七枚重磅核心短词按口播重音依次从行底破出并弹性放缩，最后关键词铺上亮…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/kinetic-word-bounce/">▶ 演示</a> · <a href="template/cards/kinetic-word-bounce.tsx">TSX</a> · <a href="references/cards/kinetic-word-bounce.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/mask-reveal-headline/"><img src="assets/previews/cards/mask-reveal-headline.png" width="260" alt="编辑部遮罩破土标题" /></a><br/>
      <b>编辑部遮罩破土标题</b> · <code>mask-reveal-headline</code><br/>
      <sub>暗房呼吸微颗粒底床上，三行重磅观点大字从隐形行高遮罩中破土升起并错峰…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/mask-reveal-headline/">▶ 演示</a> · <a href="template/cards/mask-reveal-headline.tsx">TSX</a> · <a href="references/cards/mask-reveal-headline.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/slab-impact-stack/"><img src="assets/previews/cards/slab-impact-stack.png" width="260" alt="重磅粗体大字逐行砸落堆叠" /></a><br/>
      <b>重磅粗体大字逐行砸落堆叠</b> · <code>slab-impact-stack</code><br/>
      <sub>三行超大粗体短句按口播重音错峰从天而降砸落堆叠，最后一行亮起全幅反色…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/slab-impact-stack/">▶ 演示</a> · <a href="template/cards/slab-impact-stack.tsx">TSX</a> · <a href="references/cards/slab-impact-stack.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/split-flap-board/"><img src="assets/previews/cards/split-flap-board.png" width="260" alt="机场机械翻牌大字" /></a><br/>
      <b>机场机械翻牌大字</b> · <code>split-flap-board</code><br/>
      <sub>模拟机场航站楼机械翻牌牌面，各字格带中缝铰链错峰上下翻折滚动，最终齐…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/split-flap-board/">▶ 演示</a> · <a href="template/cards/split-flap-board.tsx">TSX</a> · <a href="references/cards/split-flap-board.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/stamp-verdict-seal/"><img src="assets/previews/cards/stamp-verdict-seal.png" width="260" alt="巨大红蓝实体印章重砸定论" /></a><br/>
      <b>巨大红蓝实体印章重砸定论</b> · <code>stamp-verdict-seal</code><br/>
      <sub>简练审查结论单据铺开逐行读完后，一枚带双线边框与轻微压痕的巨大实体印…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/stamp-verdict-seal/">▶ 演示</a> · <a href="template/cards/stamp-verdict-seal.tsx">TSX</a> · <a href="references/cards/stamp-verdict-seal.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/strikethrough-price-drop/"><img src="assets/previews/cards/strikethrough-price-drop.png" width="260" alt="多级划价跳水压低大字" /></a><br/>
      <b>多级划价跳水压低大字</b> · <code>strikethrough-price-drop</code><br/>
      <sub>价格从 ¥199 到 ¥68 再到 ¥14.2 三级连续红线斜划压小…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/strikethrough-price-drop/">▶ 演示</a> · <a href="template/cards/strikethrough-price-drop.tsx">TSX</a> · <a href="references/cards/strikethrough-price-drop.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/title-demote-stage/"><img src="assets/previews/cards/title-demote-stage.png" width="260" alt="大字标题缩退让位主舞台" /></a><br/>
      <b>大字标题缩退让位主舞台</b> · <code>title-demote-stage</code><br/>
      <sub>超大章节标题居中停留 0.6s 冲击立锚，随即丝滑缩小退居左上角变为…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/title-demote-stage/">▶ 演示</a> · <a href="template/cards/title-demote-stage.tsx">TSX</a> · <a href="references/cards/title-demote-stage.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/typewriter-error-fix/"><img src="assets/previews/cards/typewriter-error-fix.png" width="260" alt="打字退格涂改纠偏金句" /></a><br/>
      <b>打字退格涂改纠偏金句</b> · <code>typewriter-error-fix</code><br/>
      <sub>在句中主语位置先逐字敲出常见误区词，停顿一拍后红色斜线划掉并退格清空…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/typewriter-error-fix/">▶ 演示</a> · <a href="template/cards/typewriter-error-fix.tsx">TSX</a> · <a href="references/cards/typewriter-error-fix.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/word-slot-cycle/"><img src="assets/previews/cards/word-slot-cycle.png" width="260" alt="句中词槽垂直滚轮替换" /></a><br/>
      <b>句中词槽垂直滚轮替换</b> · <code>word-slot-cycle</code><br/>
      <sub>固定句式左右两端稳稳托住，句中高亮胶囊词槽垂直滚轮连续翻换 4 个适…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/word-slot-cycle/">▶ 演示</a> · <a href="template/cards/word-slot-cycle.tsx">TSX</a> · <a href="references/cards/word-slot-cycle.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/bracket-reticle-callout/"><img src="assets/previews/cards/bracket-reticle-callout.png" width="260" alt="四角取景框线收缩锁定" /></a><br/>
      <b>四角取景框线收缩锁定</b> · <code>bracket-reticle-callout</code><br/>
      <sub>四枚 L 型高亮取景角标从外扩位置向中心目标文字精准收缩咬合，配细激…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/bracket-reticle-callout/">▶ 演示</a> · <a href="template/cards/bracket-reticle-callout.tsx">TSX</a> · <a href="references/cards/bracket-reticle-callout.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/countdown-arc-burst/"><img src="assets/previews/cards/countdown-arc-burst.png" width="260" alt="圆弧倒计时收口炸开" /></a><br/>
      <b>圆弧倒计时收口炸开</b> · <code>countdown-arc-burst</code><br/>
      <sub>粗圆弧进度环顺时针高速扫完 `3 → 2 → 1` 脉冲倒数，归零瞬…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/countdown-arc-burst/">▶ 演示</a> · <a href="template/cards/countdown-arc-burst.tsx">TSX</a> · <a href="references/cards/countdown-arc-burst.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/editorial-pull-quote/"><img src="assets/previews/cards/editorial-pull-quote.png" width="260" alt="杂志巨型引号金句定调" /></a><br/>
      <b>杂志巨型引号金句定调</b> · <code>editorial-pull-quote</code><br/>
      <sub>暖米白编辑部纸面铺开巨大衬线引号，权威商业金句逐行显影后，核心半句自…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/editorial-pull-quote/">▶ 演示</a> · <a href="template/cards/editorial-pull-quote.tsx">TSX</a> · <a href="references/cards/editorial-pull-quote.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/glossy-tag-cloud/"><img src="assets/previews/cards/glossy-tag-cloud.png" width="260" alt="高频痛点词云聚拢消隐" /></a><br/>
      <b>高频痛点词云聚拢消隐</b> · <code>glossy-tag-cloud</code><br/>
      <sub>十枚行业热词胶囊散布全屏随后杂音词逐枚压暗退散，唯一破局王牌词云放大…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/glossy-tag-cloud/">▶ 演示</a> · <a href="template/cards/glossy-tag-cloud.tsx">TSX</a> · <a href="references/cards/glossy-tag-cloud.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/neon-marquee-ribbon/"><img src="assets/previews/cards/neon-marquee-ribbon.png" width="260" alt="双轨对向斜角跑马灯宣言" /></a><br/>
      <b>双轨对向斜角跑马灯宣言</b> · <code>neon-marquee-ribbon</code><br/>
      <sub>上下两条微倾高对比跑马灯文字带反向匀速滚过，正中独立黑金主卡片猛然弹…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/neon-marquee-ribbon/">▶ 演示</a> · <a href="template/cards/neon-marquee-ribbon.tsx">TSX</a> · <a href="references/cards/neon-marquee-ribbon.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/redact-reveal-bars/"><img src="assets/previews/cards/redact-reveal-bars.png" width="260" alt="机密黑条依次拉开解密" /></a><br/>
      <b>机密黑条依次拉开解密</b> · <code>redact-reveal-bars</code><br/>
      <sub>档案卡片上两到五条黑色机密遮挡条依次向右唰地收缩拉开，逐句露底价、复…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/redact-reveal-bars/">▶ 演示</a> · <a href="template/cards/redact-reveal-bars.tsx">TSX</a> · <a href="references/cards/redact-reveal-bars.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/spotlight-tv-off/"><img src="assets/previews/cards/spotlight-tv-off.png" width="260" alt="聚光灯金句+电视关机收束" /></a><br/>
      <b>聚光灯金句+电视关机收束</b> · <code>spotlight-tv-off</code><br/>
      <sub>顶部柔光聚光灯从左向右扫过再弹簧锁定中心金句，收尾模拟老式 CRT …</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/spotlight-tv-off/">▶ 演示</a> · <a href="template/cards/spotlight-tv-off.tsx">TSX</a> · <a href="references/cards/spotlight-tv-off.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/text-as-window-mask/"><img src="assets/previews/cards/text-as-window-mask.png" width="260" alt="巨型文字镂空透视窗" /></a><br/>
      <b>巨型文字镂空透视窗</b> · <code>text-as-window-mask</code><br/>
      <sub>暗色幕布上镂空出巨型粗体核心词，透过笔画内部看到流动的彩色数据网格，…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/text-as-window-mask/">▶ 演示</a> · <a href="template/cards/text-as-window-mask.tsx">TSX</a> · <a href="references/cards/text-as-window-mask.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/vertical-ticker-facts/"><img src="assets/previews/cards/vertical-ticker-facts.png" width="260" alt="垂直滚动事实核查滚动条" /></a><br/>
      <b>垂直滚动事实核查滚动条</b> · <code>vertical-ticker-facts</code><br/>
      <sub>新闻快讯风垂直滚动视窗依次将五条硬核实证事实推过中央发光取景框，每条…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/vertical-ticker-facts/">▶ 演示</a> · <a href="template/cards/vertical-ticker-facts.tsx">TSX</a> · <a href="references/cards/vertical-ticker-facts.md">配方</a>
    </td>
    <td width="33%"></td>
    <td width="33%"></td>
  </tr>
</table>

### 6. 警示互动（19 张）

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/bookmark-folder-save/"><img src="assets/previews/cards/bookmark-folder-save.png" width="260" alt="干货一键收藏归档动效" /></a><br/>
      <b>干货一键收藏归档动效</b> · <code>bookmark-folder-save</code><br/>
      <sub>干货清单大卡微缩收拢成精致文档缩略图，沿抛物弧线精准飞入底部收藏夹触…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/bookmark-folder-save/">▶ 演示</a> · <a href="template/cards/bookmark-folder-save.tsx">TSX</a> · <a href="references/cards/bookmark-folder-save.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/chat-flow-dialogue/"><img src="assets/previews/cards/chat-flow-dialogue.png" width="260" alt="拟真聊单对话流" /></a><br/>
      <b>拟真聊单对话流</b> · <code>chat-flow-dialogue</code><br/>
      <sub>还原真实手机聊单界面，对方消息前自动播放“正在输入…”三点跳动气泡，…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/chat-flow-dialogue/">▶ 演示</a> · <a href="template/cards/chat-flow-dialogue.tsx">TSX</a> · <a href="references/cards/chat-flow-dialogue.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/comment-reply-pin/"><img src="assets/previews/cards/comment-reply-pin.png" width="260" alt="评论区置顶精选与作者回复" /></a><br/>
      <b>评论区置顶精选与作者回复</b> · <code>comment-reply-pin</code><br/>
      <sub>拟真评论区高赞质疑留言先弹出并点亮赞数，随即下方滑出带「置顶作者回复…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/comment-reply-pin/">▶ 演示</a> · <a href="template/cards/comment-reply-pin.tsx">TSX</a> · <a href="references/cards/comment-reply-pin.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/coupon-checkout-stamp/"><img src="assets/previews/cards/coupon-checkout-stamp.png" width="260" alt="优惠核销支付确认卡" /></a><br/>
      <b>优惠核销支付确认卡</b> · <code>coupon-checkout-stamp</code><br/>
      <sub>结算卡片内优惠券标签滑入吸附，原价划除同时应付金额跳降至底价，光标点…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/coupon-checkout-stamp/">▶ 演示</a> · <a href="template/cards/coupon-checkout-stamp.tsx">TSX</a> · <a href="references/cards/coupon-checkout-stamp.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/hazard-redline-board/"><img src="assets/previews/cards/hazard-redline-board.png" width="260" alt="黄黑警戒红线清单" /></a><br/>
      <b>黄黑警戒红线清单</b> · <code>hazard-redline-board</code><br/>
      <sub>黄黑斜纹警戒牌重锤压阵，下方 01/02/03 无框大字铁律逐行硬核…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/hazard-redline-board/">▶ 演示</a> · <a href="template/cards/hazard-redline-board.tsx">TSX</a> · <a href="references/cards/hazard-redline-board.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/lower-third-id-bar/"><img src="assets/previews/cards/lower-third-id-bar.png" width="260" alt="极简质感身份线索角标条" /></a><br/>
      <b>极简质感身份线索角标条</b> · <code>lower-third-id-bar</code><br/>
      <sub>贴于实拍/录屏底幕左下方的极简双行铭牌条，竖向亮色标尺率先伸展，随后…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/lower-third-id-bar/">▶ 演示</a> · <a href="template/cards/lower-third-id-bar.tsx">TSX</a> · <a href="references/cards/lower-third-id-bar.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/notification-toast-stack/"><img src="assets/previews/cards/notification-toast-stack.png" width="260" alt="连环消息弹窗堆叠提醒" /></a><br/>
      <b>连环消息弹窗堆叠提醒</b> · <code>notification-toast-stack</code><br/>
      <sub>仿系统推送通知横幅从上方依次弹入堆叠，新提醒入场时旧提醒丝滑下移微缩…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/notification-toast-stack/">▶ 演示</a> · <a href="template/cards/notification-toast-stack.tsx">TSX</a> · <a href="references/cards/notification-toast-stack.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/payment-success-ripple/"><img src="assets/previews/cards/payment-success-ripple.png" width="260" alt="收款到账波纹提示卡" /></a><br/>
      <b>收款到账波纹提示卡</b> · <code>payment-success-ripple</code><br/>
      <sub>翠绿大勾伴随三圈同心扩散波纹在中央收银台卡片弹出，单笔到账金额滚升落…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/payment-success-ripple/">▶ 演示</a> · <a href="template/cards/payment-success-ripple.tsx">TSX</a> · <a href="references/cards/payment-success-ripple.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/poll-bar-vote/"><img src="assets/previews/cards/poll-bar-vote.png" width="260" alt="观众二选一投票实时涨条" /></a><br/>
      <b>观众二选一投票实时涨条</b> · <code>poll-bar-vote</code><br/>
      <sub>居中共鸣投票白卡弹出二选一争议问题，两条百分比进度条实时竞速涨开 `…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/poll-bar-vote/">▶ 演示</a> · <a href="template/cards/poll-bar-vote.tsx">TSX</a> · <a href="references/cards/poll-bar-vote.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/triple-charge-overlay/"><img src="assets/previews/cards/triple-charge-overlay.png" width="260" alt="居中柔焦三连互动卡" /></a><br/>
      <b>居中柔焦三连互动卡</b> · <code>triple-charge-overlay</code><br/>
      <sub>保留底层微网格/内容连续性的柔焦暗底之上弹出居中磨砂白卡，拟真光标依…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/triple-charge-overlay/">▶ 演示</a> · <a href="template/cards/triple-charge-overlay.tsx">TSX</a> · <a href="references/cards/triple-charge-overlay.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/battery-drain-meter/"><img src="assets/previews/cards/battery-drain-meter.png" width="260" alt="时间精力电量消耗对比条" /></a><br/>
      <b>时间精力电量消耗对比条</b> · <code>battery-drain-meter</code><br/>
      <sub>左右两枚拟真电池格同步动态充放电，人工苦力模式电量狂掉至 12% 泛…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/battery-drain-meter/">▶ 演示</a> · <a href="template/cards/battery-drain-meter.tsx">TSX</a> · <a href="references/cards/battery-drain-meter.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/countdown-deadline-banner/"><img src="assets/previews/cards/countdown-deadline-banner.png" width="260" alt="限时窗口期红利倒计时横幅" /></a><br/>
      <b>限时窗口期红利倒计时横幅</b> · <code>countdown-deadline-banner</code><br/>
      <sub>顶部黑黄斜纹窗口期警报横幅配合机械翻页倒计时推进，底部红利进度条收缩…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/countdown-deadline-banner/">▶ 演示</a> · <a href="template/cards/countdown-deadline-banner.tsx">TSX</a> · <a href="references/cards/countdown-deadline-banner.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/crumple-toss-away/"><img src="assets/previews/cards/crumple-toss-away.png" width="260" alt="打叉揉纸团抛飞淘汰" /></a><br/>
      <b>打叉揉纸团抛飞淘汰</b> · <code>crumple-toss-away</code><br/>
      <sub>先在错误玩法卡上干脆利落打上双笔粗红叉，随即整张卡片定格感揉皱成多面…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/crumple-toss-away/">▶ 演示</a> · <a href="template/cards/crumple-toss-away.tsx">TSX</a> · <a href="references/cards/crumple-toss-away.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/danmu-consensus-stream/"><img src="assets/previews/cards/danmu-consensus-stream.png" width="260" alt="实感弹幕评论共鸣墙" /></a><br/>
      <b>实感弹幕评论共鸣墙</b> · <code>danmu-consensus-stream</code><br/>
      <sub>多条真实弹幕与评论气泡分三层轨道从右向左错速飘过，最核心那条高频疑问…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/danmu-consensus-stream/">▶ 演示</a> · <a href="template/cards/danmu-consensus-stream.tsx">TSX</a> · <a href="references/cards/danmu-consensus-stream.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/live-status-pulse/"><img src="assets/previews/cards/live-status-pulse.png" width="260" alt="实时系统状态灯巡检条" /></a><br/>
      <b>实时系统状态灯巡检条</b> · <code>live-status-pulse</code><br/>
      <sub>仿服务健康监控面板的 24 格心跳竖条从左向右依次点亮，对比正常通道…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/live-status-pulse/">▶ 演示</a> · <a href="template/cards/live-status-pulse.tsx">TSX</a> · <a href="references/cards/live-status-pulse.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/signal-strength-bars/"><img src="assets/previews/cards/signal-strength-bars.png" width="260" alt="五格信号满格诊断仪" /></a><br/>
      <b>五格信号满格诊断仪</b> · <code>signal-strength-bars</code><br/>
      <sub>像手机五格信号灯一样逐格点亮对比四项核心健康指标，左侧脆断红 2 格…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/signal-strength-bars/">▶ 演示</a> · <a href="template/cards/signal-strength-bars.tsx">TSX</a> · <a href="references/cards/signal-strength-bars.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/visual-collage-beat/"><img src="assets/previews/cards/visual-collage-beat.png" width="260" alt="大主角节拍串讲台" /></a><br/>
      <b>大主角节拍串讲台</b> · <code>visual-collage-beat</code><br/>
      <sub>取消小字堆砌的纯正中大主角串讲舞台，每拍仅高亮一个高识别 SVG 图…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/visual-collage-beat/">▶ 演示</a> · <a href="template/cards/visual-collage-beat.tsx">TSX</a> · <a href="references/cards/visual-collage-beat.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/voice-waveform-callout/"><img src="assets/previews/cards/voice-waveform-callout.png" width="260" alt="声波律动同步重点卡" /></a><br/>
      <b>声波律动同步重点卡</b> · <code>voice-waveform-callout</code><br/>
      <sub>24 根确定性律动声波柱随进度条起伏推进，上方同期逐词点亮核心原声金…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/voice-waveform-callout/">▶ 演示</a> · <a href="template/cards/voice-waveform-callout.tsx">TSX</a> · <a href="references/cards/voice-waveform-callout.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/warning-modal-confirm/"><img src="assets/previews/cards/warning-modal-confirm.png" width="260" alt="系统高危弹窗拦截与取消" /></a><br/>
      <b>系统高危弹窗拦截与取消</b> · <code>warning-modal-confirm</code><br/>
      <sub>红色高危操作确认弹窗弹出，光标先探向「继续执行」随后悬停急转，果断点…</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/warning-modal-confirm/">▶ 演示</a> · <a href="template/cards/warning-modal-confirm.tsx">TSX</a> · <a href="references/cards/warning-modal-confirm.md">配方</a>
    </td>
    <td width="33%"></td>
    <td width="33%"></td>
  </tr>
</table>

### 7. 纸媒桌面（10 张 · 画风：`实体纸媒`）

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/corkboard-red-string/"><img src="assets/previews/cards/corkboard-red-string.png" width="260" alt="侦探软木板红线线索墙" /></a><br/>
      <b>侦探软木板红线线索墙</b> · <code>corkboard-red-string</code><br/>
      <sub>软木线索板四张图钉纸卡落位，鲜红毛线按因果串联至中心核心真相卡</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/corkboard-red-string/">▶ 演示</a> · <a href="template/cards/corkboard-red-string.tsx">TSX</a> · <a href="references/cards/corkboard-red-string.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/manila-dossier-pull/"><img src="assets/previews/cards/manila-dossier-pull.png" width="260" alt="机密牛皮纸档案袋抽页" /></a><br/>
      <b>机密牛皮纸档案袋抽页</b> · <code>manila-dossier-pull</code><br/>
      <sub>牛皮纸档案袋平滑抽出账单报告，荧光亮底加实盘核实印章定格揭秘</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/manila-dossier-pull/">▶ 演示</a> · <a href="template/cards/manila-dossier-pull.tsx">TSX</a> · <a href="references/cards/manila-dossier-pull.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/newspaper-frontpage-zoom/"><img src="assets/previews/cards/newspaper-frontpage-zoom.png" width="260" alt="老式报纸头版推近圈画" /></a><br/>
      <b>老式报纸头版推近圈画</b> · <code>newspaper-frontpage-zoom</code><br/>
      <sub>复古三栏报纸推近主稿段落，荧光条与手绘红笔椭圆圈定核心证据句</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/newspaper-frontpage-zoom/">▶ 演示</a> · <a href="template/cards/newspaper-frontpage-zoom.tsx">TSX</a> · <a href="references/cards/newspaper-frontpage-zoom.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/whiteboard-sketch-flow/"><img src="assets/previews/cards/whiteboard-sketch-flow.png" width="260" alt="手绘白板马克笔推导图" /></a><br/>
      <b>手绘白板马克笔推导图</b> · <code>whiteboard-sketch-flow</code><br/>
      <sub>铝框白板黑蓝红马克笔逐笔手绘三大节点与弯曲箭头，红笔圈定核心拐点</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/whiteboard-sketch-flow/">▶ 演示</a> · <a href="template/cards/whiteboard-sketch-flow.tsx">TSX</a> · <a href="references/cards/whiteboard-sketch-flow.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/desk-calendar-flip/"><img src="assets/previews/cards/desk-calendar-flip.png" width="260" alt="台历金属环狂翻岁月轴" /></a><br/>
      <b>台历金属环狂翻岁月轴</b> · <code>desk-calendar-flip</code><br/>
      <sub>桌面金属双环活页台历高速翻过周期，红圈定格关键拐点日期与复盘卡</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/desk-calendar-flip/">▶ 演示</a> · <a href="template/cards/desk-calendar-flip.tsx">TSX</a> · <a href="references/cards/desk-calendar-flip.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/sticky-note-cluster/"><img src="assets/previews/cards/sticky-note-cluster.png" width="260" alt="便利贴痛点墙聚拢归类" /></a><br/>
      <b>便利贴痛点墙聚拢归类</b> · <code>sticky-note-cluster</code><br/>
      <sub>六张折角便利贴从散落状态飞移归类为伪痛点与真实刚需两列去伪存真</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/sticky-note-cluster/">▶ 演示</a> · <a href="template/cards/sticky-note-cluster.tsx">TSX</a> · <a href="references/cards/sticky-note-cluster.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/blueprint-index-cards/"><img src="assets/previews/cards/blueprint-index-cards.png" width="260" alt="索引卡盒弹跳抽签档案" /></a><br/>
      <b>索引卡盒弹跳抽签档案</b> · <code>blueprint-index-cards</code><br/>
      <sub>档案盒内五张带耳标索引卡依次翻检，命中王牌模型抽出居中红边放大</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/blueprint-index-cards/">▶ 演示</a> · <a href="template/cards/blueprint-index-cards.tsx">TSX</a> · <a href="references/cards/blueprint-index-cards.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/cash-stack-comparison/"><img src="assets/previews/cards/cash-stack-comparison.png" width="260" alt="实体钞票筹码叠高对比" /></a><br/>
      <b>实体钞票筹码叠高对比</b> · <code>cash-stack-comparison</code><br/>
      <sub>立体纸币砖逐沓叠高对比，右侧高塔冲破基线砸出 8.5 倍净留存收益差</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/cash-stack-comparison/">▶ 演示</a> · <a href="template/cards/cash-stack-comparison.tsx">TSX</a> · <a href="references/cards/cash-stack-comparison.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/book-page-turn-reveal/"><img src="assets/previews/cards/book-page-turn-reveal.png" width="260" alt="精装书页 3D 翻开揭秘" /></a><br/>
      <b>精装书页 3D 翻开揭秘</b> · <code>book-page-turn-reveal</code><br/>
      <sub>摊开的精装厚书右页沿书脊 3D 翻向左侧，新对开页呈献核心法则与荧光</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/book-page-turn-reveal/">▶ 演示</a> · <a href="template/cards/book-page-turn-reveal.tsx">TSX</a> · <a href="references/cards/book-page-turn-reveal.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/vinyl-cassette-rewind/"><img src="assets/previews/cards/vinyl-cassette-rewind.png" width="260" alt="复古磁带转盘倒带溯源" /></a><br/>
      <b>复古磁带转盘倒带溯源</b> · <code>vinyl-cassette-rewind</code><br/>
      <sub>复古磁带双轮逆向高速倒带，机械计数器清零后弹出初始转折点判词</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/vinyl-cassette-rewind/">▶ 演示</a> · <a href="template/cards/vinyl-cassette-rewind.tsx">TSX</a> · <a href="references/cards/vinyl-cassette-rewind.md">配方</a>
    </td>
    <td width="33%"></td>
    <td width="33%"></td>
  </tr>
</table>

### 8. 人物博弈（10 张 · 画风：`人物群像`）

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/isotype-crowd-ratio/"><img src="assets/previews/cards/isotype-crowd-ratio.png" width="260" alt="百人小人点阵比例图" /></a><br/>
      <b>百人小人点阵比例图</b> · <code>isotype-crowd-ratio</code><br/>
      <sub>10×10 百人剪影方阵中 8 名玩家亮起暖橙高光，引出 8% 拿走 80% 利润</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/isotype-crowd-ratio/">▶ 演示</a> · <a href="template/cards/isotype-crowd-ratio.tsx">TSX</a> · <a href="references/cards/isotype-crowd-ratio.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/persona-profile-card/"><img src="assets/previews/cards/persona-profile-card.png" width="260" alt="用户画像人物档案卡" /></a><br/>
      <b>用户画像人物档案卡</b> · <code>persona-profile-card</code><br/>
      <sub>左侧几何人物档案卡亮明标签，右侧逐条展开三大卡点与支付意愿仪表条</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/persona-profile-card/">▶ 演示</a> · <a href="template/cards/persona-profile-card.tsx">TSX</a> · <a href="references/cards/persona-profile-card.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/stakeholder-web-graph/"><img src="assets/previews/cards/stakeholder-web-graph.png" width="260" alt="多方利益关系蜘蛛网" /></a><br/>
      <b>多方利益关系蜘蛛网</b> · <code>stakeholder-web-graph</code><br/>
      <sub>买家、平台、中介与操盘四方博弈图谱，脉冲光流揭示直连砍摩擦净利差</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/stakeholder-web-graph/">▶ 演示</a> · <a href="template/cards/stakeholder-web-graph.tsx">TSX</a> · <a href="references/cards/stakeholder-web-graph.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/social-pyramid-climb/"><img src="assets/previews/cards/social-pyramid-climb.png" width="260" alt="阶层金字塔人群跃迁图" /></a><br/>
      <b>阶层金字塔人群跃迁图</b> · <code>social-pyramid-climb</code><br/>
      <sub>四层生态金字塔展开人群占比，底层金色光点越层冲破封锁跃入顶层 2%</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/social-pyramid-climb/">▶ 演示</a> · <a href="template/cards/social-pyramid-climb.tsx">TSX</a> · <a href="references/cards/social-pyramid-climb.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/debate-duel-avatars/"><img src="assets/previews/cards/debate-duel-avatars.png" width="260" alt="双角色匿名头像交锋台" /></a><br/>
      <b>双角色匿名头像交锋台</b> · <code>debate-duel-avatars</code><br/>
      <sub>左右两位几何头像角色轮流发言交锋，红叉否决外行直觉，底部金卡定调</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/debate-duel-avatars/">▶ 演示</a> · <a href="template/cards/debate-duel-avatars.tsx">TSX</a> · <a href="references/cards/debate-duel-avatars.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/team-org-handoff/"><img src="assets/previews/cards/team-org-handoff.png" width="260" alt="一人公司 vs 传统架构图" /></a><br/>
      <b>一人公司 vs 传统架构图</b> · <code>team-org-handoff</code><br/>
      <sub>左侧 10 人层级树压暗收缩，右侧「1 人 + 3 代理节点」高速协同运转</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/team-org-handoff/">▶ 演示</a> · <a href="template/cards/team-org-handoff.tsx">TSX</a> · <a href="references/cards/team-org-handoff.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/crowd-funnel-filter/"><img src="assets/previews/cards/crowd-funnel-filter.png" width="260" alt="千人漏斗淘汰筛人动效" /></a><br/>
      <b>千人漏斗淘汰筛人动效</b> · <code>crowd-funnel-filter</code><br/>
      <sub>24 名粒子小人穿过三道滤栅向两侧淘汰泛粉，核心高复购客户留入底池</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/crowd-funnel-filter/">▶ 演示</a> · <a href="template/cards/crowd-funnel-filter.tsx">TSX</a> · <a href="references/cards/crowd-funnel-filter.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/trust-bridge-handshake/"><img src="assets/previews/cards/trust-bridge-handshake.png" width="260" alt="买卖双边信任断层桥" /></a><br/>
      <b>买卖双边信任断层桥</b> · <code>trust-bridge-handshake</code><br/>
      <sub>客户与交付方隔断崖对望，三块实证与兜底桥板凌空落位打通信任闭环</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/trust-bridge-handshake/">▶ 演示</a> · <a href="template/cards/trust-bridge-handshake.tsx">TSX</a> · <a href="references/cards/trust-bridge-handshake.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/viral-word-of-mouth/"><img src="assets/previews/cards/viral-word-of-mouth.png" width="260" alt="人际口碑裂变树状扩散" /></a><br/>
      <b>人际口碑裂变树状扩散</b> · <code>viral-word-of-mouth</code><br/>
      <sub>中心种子用户发光后按 1→3→9→27 级联点亮整张零广告口碑扩散网</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/viral-word-of-mouth/">▶ 演示</a> · <a href="template/cards/viral-word-of-mouth.tsx">TSX</a> · <a href="references/cards/viral-word-of-mouth.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/audience-attention-drop/"><img src="assets/previews/cards/audience-attention-drop.png" width="260" alt="观众群像留存离场曲线" /></a><br/>
      <b>观众群像留存离场曲线</b> · <code>audience-attention-drop</code><br/>
      <sub>上排 20 位观众剪影随时间轴分批离席，同步联动勾勒前 3 秒留存断崖</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/audience-attention-drop/">▶ 演示</a> · <a href="template/cards/audience-attention-drop.tsx">TSX</a> · <a href="references/cards/audience-attention-drop.md">配方</a>
    </td>
    <td width="33%"></td>
    <td width="33%"></td>
  </tr>
</table>

### 9. 机械原理（10 张 · 画风：`工业原理`）

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/conveyor-factory-line/"><img src="assets/previews/cards/conveyor-factory-line.png" width="260" alt="自动化传送带加工流水线" /></a><br/>
      <b>自动化传送带加工流水线</b> · <code>conveyor-factory-line</code><br/>
      <sub>工业履带滚轮转动，原始订单块依次穿过清洗/组装/质检三龙门变成品</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/conveyor-factory-line/">▶ 演示</a> · <a href="template/cards/conveyor-factory-line.tsx">TSX</a> · <a href="references/cards/conveyor-factory-line.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/interlocking-gears-drive/"><img src="assets/previews/cards/interlocking-gears-drive.png" width="260" alt="三联咬合齿轮杠杆引擎" /></a><br/>
      <b>三联咬合齿轮杠杆引擎</b> · <code>interlocking-gears-drive</code><br/>
      <sub>精确齿比三连齿轮反向咬合转动，右侧杠杆仪跳涨 5.4× 系统倍增收益</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/interlocking-gears-drive/">▶ 演示</a> · <a href="template/cards/interlocking-gears-drive.tsx">TSX</a> · <a href="references/cards/interlocking-gears-drive.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/blueprint-cross-section/"><img src="assets/previews/cards/blueprint-cross-section.png" width="260" alt="工业蓝图剖面透视拆解" /></a><br/>
      <b>工业蓝图剖面透视拆解</b> · <code>blueprint-cross-section</code><br/>
      <sub>普鲁士蓝网格纸上白色等距工程剖面逐笔绘制，四向引线标出精密层级</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/blueprint-cross-section/">▶ 演示</a> · <a href="template/cards/blueprint-cross-section.tsx">TSX</a> · <a href="references/cards/blueprint-cross-section.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/pipe-valve-routing/"><img src="assets/previews/cards/pipe-valve-routing.png" width="260" alt="多闸门管道流量分流器" /></a><br/>
      <b>多闸门管道流量分流器</b> · <code>pipe-valve-routing</code><br/>
      <sub>两枚损耗支路红阀门旋死停流，全量青绿水流集中灌入核心主管道冲向 100%</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/pipe-valve-routing/">▶ 演示</a> · <a href="template/cards/pipe-valve-routing.tsx">TSX</a> · <a href="references/cards/pipe-valve-routing.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/blackbox-neural-pulse/"><img src="assets/previews/cards/blackbox-neural-pulse.png" width="260" alt="AI 黑盒内部推理脉冲网" /></a><br/>
      <b>AI 黑盒内部推理脉冲网</b> · <code>blackbox-neural-pulse</code><br/>
      <sub>黑盒外壳滑开露出 3 层神经元网络，蓝紫推理脉冲激活并输出精准决策</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/blackbox-neural-pulse/">▶ 演示</a> · <a href="template/cards/blackbox-neural-pulse.tsx">TSX</a> · <a href="references/cards/blackbox-neural-pulse.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/hydraulic-press-compress/"><img src="assets/previews/cards/hydraulic-press-compress.png" width="260" alt="液压机降维压缩提纯器" /></a><br/>
      <b>液压机降维压缩提纯器</b> · <code>hydraulic-press-compress</code><br/>
      <sub>压力表飙红下工业液压头下压，将臃肿繁杂流程压扁提纯成黄金高纯核心</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/hydraulic-press-compress/">▶ 演示</a> · <a href="template/cards/hydraulic-press-compress.tsx">TSX</a> · <a href="references/cards/hydraulic-press-compress.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/pendulum-momentum-cradle/"><img src="assets/previews/cards/pendulum-momentum-cradle.png" width="260" alt="牛顿摆势能传导连锁器" /></a><br/>
      <b>牛顿摆势能传导连锁器</b> · <code>pendulum-momentum-cradle</code><br/>
      <sub>左球下落一撞无损穿透中间三球，瞬间把末端结果球高高撞飞放光</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/pendulum-momentum-cradle/">▶ 演示</a> · <a href="template/cards/pendulum-momentum-cradle.tsx">TSX</a> · <a href="references/cards/pendulum-momentum-cradle.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/circuit-breaker-fuse/"><img src="assets/previews/cards/circuit-breaker-fuse.png" width="260" alt="电路保险丝过载熔断图" /></a><br/>
      <b>电路保险丝过载熔断图</b> · <code>circuit-breaker-fuse</code><br/>
      <sub>PCB 主线过载火花熔断，底部绿色冗余备用闸门 0.2s 自动合闸无缝续电</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/circuit-breaker-fuse/">▶ 演示</a> · <a href="template/cards/circuit-breaker-fuse.tsx">TSX</a> · <a href="references/cards/circuit-breaker-fuse.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/ratchet-lock-growth/"><img src="assets/previews/cards/ratchet-lock-growth.png" width="260" alt="棘轮单向锁死防回撤器" /></a><br/>
      <b>棘轮单向锁死防回撤器</b> · <code>ratchet-lock-growth</code><br/>
      <sub>锯齿棘轮顺时针三段推进并被止回棘爪死锁，逆向冲击当场弹回防退步</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/ratchet-lock-growth/">▶ 演示</a> · <a href="template/cards/ratchet-lock-growth.tsx">TSX</a> · <a href="references/cards/ratchet-lock-growth.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/prism-light-refraction/"><img src="assets/previews/cards/prism-light-refraction.png" width="260" alt="光学三棱镜流量折射分光" /></a><br/>
      <b>光学三棱镜流量折射分光</b> · <code>prism-light-refraction</code><br/>
      <sub>纯白宽光束射入玻璃三棱镜，物理色散出四层对应产品梯度的彩色光谱带</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/prism-light-refraction/">▶ 演示</a> · <a href="template/cards/prism-light-refraction.tsx">TSX</a> · <a href="references/cards/prism-light-refraction.md">配方</a>
    </td>
    <td width="33%"></td>
    <td width="33%"></td>
  </tr>
</table>

### 10. 地理版图（10 张 · 画风：`工业原理`）

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/geo-flight-arcs/"><img src="assets/previews/cards/geo-flight-arcs.png" width="260" alt="跨区供应链航线弧线飞跃" /></a><br/>
      <b>跨区供应链航线弧线飞跃</b> · <code>geo-flight-arcs</code><br/>
      <sub>点阵大陆底图上点亮源头基地，三条抛物线航线直飞三大消费枢纽激起波纹</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/geo-flight-arcs/">▶ 演示</a> · <a href="template/cards/geo-flight-arcs.tsx">TSX</a> · <a href="references/cards/geo-flight-arcs.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/radar-territory-expand/"><img src="assets/previews/cards/radar-territory-expand.png" width="260" alt="同心圆商圈下沉扩张雷达" /></a><br/>
      <b>同心圆商圈下沉扩张雷达</b> · <code>radar-territory-expand</code><br/>
      <sub>极坐标雷达逐环扩开核心试跑/同城辐射/下沉广域蓝海，倍增放大 18×</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/radar-territory-expand/">▶ 演示</a> · <a href="template/cards/radar-territory-expand.tsx">TSX</a> · <a href="references/cards/radar-territory-expand.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/map-pin-cluster-drop/"><img src="assets/previews/cards/map-pin-cluster-drop.png" width="260" alt="区域网点图钉批量落位" /></a><br/>
      <b>区域网点图钉批量落位</b> · <code>map-pin-cluster-drop</code><br/>
      <sub>暖米社论地形底图上 12 枚水滴图钉弹跳砸落，右上角同步飙升 328 城</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/map-pin-cluster-drop/">▶ 演示</a> · <a href="template/cards/map-pin-cluster-drop.tsx">TSX</a> · <a href="references/cards/map-pin-cluster-drop.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/route-detour-vs-direct/"><img src="assets/previews/cards/route-detour-vs-direct.png" width="260" alt="曲折绕路 vs 直线穿透路线图" /></a><br/>
      <b>曲折绕路 vs 直线穿透路线图</b> · <code>route-detour-vs-direct</code><br/>
      <sub>红线绕行四个低效中转站 vs 青绿激光直线一箭穿心标出省时 92%</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/route-detour-vs-direct/">▶ 演示</a> · <a href="template/cards/route-detour-vs-direct.tsx">TSX</a> · <a href="references/cards/route-detour-vs-direct.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/regional-heat-spread/"><img src="assets/previews/cards/regional-heat-spread.png" width="260" alt="六边形蜂窝区域热力蔓延" /></a><br/>
      <b>六边形蜂窝区域热力蔓延</b> · <code>regional-heat-spread</code><br/>
      <sub>37 枚六边形片区从种子核心格向外四圈梯度传染变亮展现渗透过程</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/regional-heat-spread/">▶ 演示</a> · <a href="template/cards/regional-heat-spread.tsx">TSX</a> · <a href="references/cards/regional-heat-spread.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/timezone-global-relay/"><img src="assets/previews/cards/timezone-global-relay.png" width="260" alt="全球跨时区 24H 接力带" /></a><br/>
      <b>全球跨时区 24H 接力带</b> · <code>timezone-global-relay</code><br/>
      <sub>24 小时经线带白昼弧光东移，美洲/欧洲/亚太三班无缝接棒 24×7 结算</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/timezone-global-relay/">▶ 演示</a> · <a href="template/cards/timezone-global-relay.tsx">TSX</a> · <a href="references/cards/timezone-global-relay.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/border-arbitrage-bridge/"><img src="assets/previews/cards/border-arbitrage-bridge.png" width="260" alt="跨区信息差价格落差桥" /></a><br/>
      <b>跨区信息差价格落差桥</b> · <code>border-arbitrage-bridge</code><br/>
      <sub>隔海两板块亮出 ¥14 vs ¥58 报价，悬索金桥连通吃透 4.1 倍信息差</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/border-arbitrage-bridge/">▶ 演示</a> · <a href="template/cards/border-arbitrage-bridge.tsx">TSX</a> · <a href="references/cards/border-arbitrage-bridge.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/elevation-contour-peak/"><img src="assets/previews/cards/elevation-contour-peak.png" width="260" alt="等高线地形攀登突围图" /></a><br/>
      <b>等高线地形攀登突围图</b> · <code>elevation-contour-peak</code><br/>
      <sub>层叠地形等高线路径从红海低谷沿山脊攀登，高毛利顶峰插下黄金标旗</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/elevation-contour-peak/">▶ 演示</a> · <a href="template/cards/elevation-contour-peak.tsx">TSX</a> · <a href="references/cards/elevation-contour-peak.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/hub-spoke-logistics/"><img src="assets/previews/cards/hub-spoke-logistics.png" width="260" alt="中心枢纽辐射状物流网络" /></a><br/>
      <b>中心枢纽辐射状物流网络</b> · <code>hub-spoke-logistics</code><br/>
      <sub>中央调度中枢向八方卫星站点放射脉动光束展现统仓集约高效分发力</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/hub-spoke-logistics/">▶ 演示</a> · <a href="template/cards/hub-spoke-logistics.tsx">TSX</a> · <a href="references/cards/hub-spoke-logistics.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/city-tier-migration/"><img src="assets/previews/cards/city-tier-migration.png" width="260" alt="一线至下沉城市梯度迁徙" /></a><br/>
      <b>一线至下沉城市梯度迁徙</b> · <code>city-tier-migration</code><br/>
      <sub>发光增量弧线引导流量逃离拥挤一线红海，大批注入 +48% 增速县域圈</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/city-tier-migration/">▶ 演示</a> · <a href="template/cards/city-tier-migration.tsx">TSX</a> · <a href="references/cards/city-tier-migration.md">配方</a>
    </td>
    <td width="33%"></td>
    <td width="33%"></td>
  </tr>
</table>

### 11. 电影叙事（10 张 · 画风：`电影叙事`）

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/film-rewind-hook/"><img src="assets/previews/cards/film-rewind-hook.png" width="260" alt="开头三秒胶片倒带悬念钩" /></a><br/>
      <b>开头三秒胶片倒带悬念钩</b> · <code>film-rewind-hook</code><br/>
      <sub>35mm 胶片齿孔疾退与时间码狂拨归零，闪白急停砸出全片核心悬念钩子</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/film-rewind-hook/">▶ 演示</a> · <a href="template/cards/film-rewind-hook.tsx">TSX</a> · <a href="references/cards/film-rewind-hook.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/year-odometer-jump/"><img src="assets/previews/cards/year-odometer-jump.png" width="260" alt="时代年份机械巨轮大跨越" /></a><br/>
      <b>时代年份机械巨轮大跨越</b> · <code>year-odometer-jump</code><br/>
      <sub>机械年份巨轮从 2019 咔哒滚跳至 2026，气氛由冷灰切换炙金压出判词</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/year-odometer-jump/">▶ 演示</a> · <a href="template/cards/year-odometer-jump.tsx">TSX</a> · <a href="references/cards/year-odometer-jump.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/freeze-frame-redpen/"><img src="assets/previews/cards/freeze-frame-redpen.png" width="260" alt="画面急停定格红笔急批" /></a><br/>
      <b>画面急停定格红笔急批</b> · <code>freeze-frame-redpen</code><br/>
      <sub>宣传单推进中段突然定格抽色压上 PAUSE，粗红笔迅速画圈揪出押金陷阱</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/freeze-frame-redpen/">▶ 演示</a> · <a href="template/cards/freeze-frame-redpen.tsx">TSX</a> · <a href="references/cards/freeze-frame-redpen.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/documentary-act-title/"><img src="assets/previews/cards/documentary-act-title.png" width="260" alt="A24 纪录片黑场大字章节幕" /></a><br/>
      <b>A24 纪录片黑场大字章节幕</b> · <code>documentary-act-title</code><br/>
      <sub>2.39:1 宽银幕电影黑遮幅合拢，中心极简衬线大字伴随字距舒展定场</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/documentary-act-title/">▶ 演示</a> · <a href="template/cards/documentary-act-title.tsx">TSX</a> · <a href="references/cards/documentary-act-title.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/spotlight-stage-reveal/"><img src="assets/previews/cards/spotlight-stage-reveal.png" width="260" alt="黑暗舞台三束聚光灯巡亮" /></a><br/>
      <b>黑暗舞台三束聚光灯巡亮</b> · <code>spotlight-stage-reveal</code><br/>
      <sub>漆黑剧场舞台上三束圆锥聚光灯依次打亮三大核心支柱，中柱金光加冕</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/spotlight-stage-reveal/">▶ 演示</a> · <a href="template/cards/spotlight-stage-reveal.tsx">TSX</a> · <a href="references/cards/spotlight-stage-reveal.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/cliffhanger-blur-unlock/"><img src="assets/previews/cards/cliffhanger-blur-unlock.png" width="260" alt="悬念毛玻璃渐清揭秘幕" /></a><br/>
      <b>悬念毛玻璃渐清揭秘幕</b> · <code>cliffhanger-blur-unlock</code><br/>
      <sub>重度磨砂雾面与密码锁读条满格瞬间弹开消散，露出一目了然 78.4% 底牌</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/cliffhanger-blur-unlock/">▶ 演示</a> · <a href="template/cards/cliffhanger-blur-unlock.tsx">TSX</a> · <a href="references/cards/cliffhanger-blur-unlock.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/heartbeat-tension-flatline/"><img src="assets/previews/cards/heartbeat-tension-flatline.png" width="260" alt="心电监护张力脉动反转" /></a><br/>
      <b>心电监护张力脉动反转</b> · <code>heartbeat-tension-flatline</code><br/>
      <sub>医用示波器波形濒临拉平红警，注入重启动作瞬间恢复强劲青绿生命脉搏</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/heartbeat-tension-flatline/">▶ 演示</a> · <a href="template/cards/heartbeat-tension-flatline.tsx">TSX</a> · <a href="references/cards/heartbeat-tension-flatline.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/split-screen-parallel-day/"><img src="assets/previews/cards/split-screen-parallel-day.png" width="260" alt="电影感同日双线平行剪辑" /></a><br/>
      <b>电影感同日双线平行剪辑</b> · <code>split-screen-parallel-day</code><br/>
      <sub>中轴时钟同步走过 09:00→15:00→23:00，左右平行对比苦熬 vs 自动杠杆</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/split-screen-parallel-day/">▶ 演示</a> · <a href="template/cards/split-screen-parallel-day.tsx">TSX</a> · <a href="references/cards/split-screen-parallel-day.md">配方</a>
    </td>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/flashback-vignette-quote/"><img src="assets/previews/cards/flashback-vignette-quote.png" width="260" alt="回忆暗角胶片旁白定格" /></a><br/>
      <b>回忆暗角胶片旁白定格</b> · <code>flashback-vignette-quote</code><br/>
      <sub>暖琥珀电影暗角与光斑衬托当事人顿悟证言，搭配经典纪录片黄字字幕条</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/flashback-vignette-quote/">▶ 演示</a> · <a href="template/cards/flashback-vignette-quote.tsx">TSX</a> · <a href="references/cards/flashback-vignette-quote.md">配方</a>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/plot-twist-shatter-flip/"><img src="assets/previews/cards/plot-twist-shatter-flip.png" width="260" alt="认知反转屏裂翻转定调" /></a><br/>
      <b>认知反转屏裂翻转定调</b> · <code>plot-twist-shatter-flip</code><br/>
      <sub>常识误区卡片突遭闪电裂纹劈开，零反字 3D 翻面砸出高反差颠覆真相</sub><br/>
      <a href="https://0x0xfan.github.io/talk-stage-kit/demos/plot-twist-shatter-flip/">▶ 演示</a> · <a href="template/cards/plot-twist-shatter-flip.tsx">TSX</a> · <a href="references/cards/plot-twist-shatter-flip.md">配方</a>
    </td>
    <td width="33%"></td>
    <td width="33%"></td>
  </tr>
</table>

---

## 🚀 快速预览与使用

### 方式一：直接在线预览（GitHub Pages）

- **全量交互画廊**：[https://0x0xfan.github.io/talk-stage-kit/](https://0x0xfan.github.io/talk-stage-kit/)
- 支持暗/亮主题切换、11 大品类 × 6 种画风材质交叉过滤、关键字检索、实时倍速播放、WebAudio 拟音开关，以及一键复制 Remotion TSX 源码。

### 方式二：本地零依赖离线预览

1. 克隆本仓库：
   ```bash
   git clone https://github.com/0x0xfan/talk-stage-kit.git
   cd talk-stage-kit
   ```
2. **直接用浏览器打开** [`gallery/index.html`](gallery/index.html)（无需 `npm install`，无需启动服务器，`file://` 下全部 200 个动效交互演示离线即播）。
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
│   ├── taxonomy.md                   # 11 大类 200 张卡总索引（含语义与画风映射）
│   ├── visual-variety-playbook.md    # 「模式 A」80/20 画面丰富度与词级锚点手册
│   ├── design-language.md            # 双视觉语言令牌、安全区与中性卡蒙皮契约
│   ├── demo-spec.md                  # 配方卡 / TSX / HTML Demo 编写与校验规范
│   └── cards/                        # 200 份配方卡 Markdown（意图、参数表、已知坑）
├── template/
│   ├── cards/                        # 200 份单文件自包含 Remotion TSX（复制即用）
│   ├── motion-systems/               # 词级锚点、3D 透视/放大镜/光刃物理算子、甩镜过渡
│   └── components/                   # 底部字幕条、四式无框动态字幕、顶部章节进度条
├── demos/
│   ├── _lib/                         # 离线演示外壳（demo-shell.css/js + WebAudio sfx.js）
│   └── <slug>/index.html             # 200 个可离线独立播放的 16:9 HTML/CSS/SVG 演示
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
不需要改任何内部路径！`template/cards/` 下所有 200 个 TSX 文件均只 `import` 了 `"react"` 和 `"remotion"`，内置了演示用的 SVG 占位图与模拟数据，复制单个文件到你的 Remotion 工程即可跑通，随后替换顶部 `CONFIG` 常量与真实图片路径即可。

---

## 🙏 致谢与开源署名

- **开源整理与实战沉淀**：**圣矾 (Shengfan)**
- **方法论与画廊形态灵感致敬**：[Vincentwei1021/video-talkcraft](https://github.com/Vincentwei1021/video-talkcraft) · [Remotion](https://www.remotion.dev/)

如果这个组件库帮你少踩了几个“PPT 感视频”的坑，欢迎点一个 Star ⭐，也欢迎提 PR 贡献更多高表现力的口播舞台卡片！
