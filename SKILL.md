---
name: talk-stage-kit
description: 无人出镜与口播商业拆解视频舞台组件库 skill：11 大品类 · 6 种画风材质 · 200 张实战动效配方卡（含逻辑版式/数据算账/证据推拉/空间光学/标题标注/警示互动 + 纸媒桌面/人物博弈/机械原理/地理版图/电影叙事五大破圈赛道）+「模式 A」80/20 防撞脸机制 + 词级「开口即亮」锚点 + 自包含 Remotion TSX 与离线 HTML 预览。当用户要求设计无人出镜或口播分镜、丰富画面表现、避免模板撞脸、或挑选 Remotion 动效组件时激活。
---

# talk-stage-kit — 口播舞台组件与丰富度 Skill

本 Skill 将实战验证过的口播视觉编排经验压缩为「**语义选卡 → 模式 A 防撞脸 → 词级开口锚点 → 单文件 TSX 蒙皮 → 抽帧验收 → 新道具反哺**」六步工作流。

## 核心纪律（必读）

1. **禁止“万金油版式通吃”**：不能把“层级递进”“路线对比”“并列优势”全塞进同一个横排三箭头组件。先查 [`references/visual-variety-playbook.md`](references/visual-variety-playbook.md) 的语义映射表再选卡。
2. **模式 A（80% 轮换 + 20% 造件）**：
   - 80% 常规段从本库 200 张卡（11 大品类 · 6 种画风材质）中按语义与材质防撞脸轮换；
   - 20% 高光段每期新造 1~2 个贴合选题的专属视觉道具（如专属定价表、费用拆解条、实机仪表盘），并按 [`references/demo-spec.md`](references/demo-spec.md) 规范沉淀进组件库。
3. **同卡同片不连用、重点结构最多 1 次**：相邻两段纯图文/逻辑幕严禁连用同一家族舞台；单期视频内每一种逻辑版式（漏斗/红绿对照/敲章墙/左论断竖列/横排流）与物理天平最多各出现 1 次。
4. **词级锚点绑「前半句前 4 字实词」**：驱动卡片亮起、节点弹出或对勾敲章的锚点（`WordAnchor`），必须绑定在该分句前 4 字内的核心实词上，**严禁绑在句尾总结词**，确保“开口即亮”。
5. **中性卡进片必须蒙皮**：[`template/cards/`](template/cards/) 中的 TSX 使用中性演示数据与配色；合入正式影片时，按 [`references/design-language.md`](references/design-language.md) 统一替换为本片的色板、字体与真实截图，但保留其运动曲线与时序命门。
6. **情境音效按需定制、严禁千篇一律铺入场音**：
   - 全库 200 张卡已完成**情境音效帧级绑定**（31 种 44.1kHz 实录 Foley + 物理建模无损音效 + `assets/sfx/*.wav` 离线包 + [`template/motion-systems/sfx-engine.tsx`](template/motion-systems/sfx-engine.tsx)），Remotion 渲染出片与 HTML 预览均帧级对齐发声；
   - **严禁**对纯静态/沉稳叙事镜头硬塞入场音（`documentary-act-title`、`chapter-slate-minimal`、`flashback-vignette-quote`、`echo-blur-bed`、`lower-third-id-bar`、`kinetic-caption-styles`、`parallax-layer-stack`、`voice-waveform-callout`、`editorial-pull-quote`、`mask-reveal-headline`、`perspective-plane-3d`、`title-demote-stage` 共 12 卡保持「克制留白」）；
   - 混入成片口播时，可通过 `props.muted` 一键静音，或通过 `props.sfxVolume`（推荐 `0.44~0.74`）微调与人声的响度平衡，也可通过 `props.sfxOverrides` 传入外部 `staticFile(...)` 音频。

---

## 六步标准制作流程

### Step 1：按口播语义切分节拍（Beat Sheet）
- 读完口播逐字稿，以 **3~6 秒一个视觉重心** 切分语义拍，标出每一拍的核心意图：
  - `证据推拉`（真实网页/手机截图/长表滚屏）→ 占全片总时长 `>= 60%`
  - `逻辑表达`（漏斗/对比/清单/因果流/四象限）
  - `数字算账`（算式/计算器/天平杠杆/巨字冲击/柱状对比）
  - `空间与转场`（3D 透视/多层视差/斜刀切景/甩镜过渡）
  - `标题与标注`（章节留白页/破土标题/手绘圈画/动态字幕）
  - `警示与互动`（红线警戒/居中三连卡/大主角节拍串讲）
  - **五大破圈无人出镜赛道（Faceless Tracks · 消灭同质 UI 疲劳）**：`纸媒桌面`（软木板/档案袋/报纸/白板/台历/钞票）· `人物博弈`（百人小人阵/画像/蜘蛛网/金字塔/口碑网）· `机械原理`（传送带/齿轮/蓝图/管道/黑盒/液压/棘轮/棱镜）· `地理版图`（航线/雷达/图钉/绕路对比/蜂窝/时区/价差桥/等高线/枢纽/城市迁徙）· `电影叙事`（倒带/年份跨越/急停红批/A24黑场/聚光灯/毛玻璃/心电/平行日/回忆暗角/反转碎裂）

### Step 2：对照语义表选卡并做防撞脸审查
打开 [`references/taxonomy.md`](references/taxonomy.md) 与 [`references/visual-variety-playbook.md`](references/visual-variety-playbook.md)：
- 给每一拍指派 `<slug>`；
- 检查相邻两拍的 `类别` 与具体卡片是否重复；
- 确保全片没有连续超过 `4~6 秒` 的纯文字无图空转。

### Step 3：绑定词级「开口即亮」锚点
若采用字级时间轴驱动（参考 [`template/motion-systems/word-anchor.ts`](template/motion-systems/word-anchor.ts)）：
- 使用 `resolveAnchorLocalFrame(anchor, captions, actFrom, actDuration)` 计算触发帧；
- `anchor.word` 必取该分句前半句前 4 字内的实词（默认 `leadFrames = -6`，提前 0.2s 预滑入）。

### Step 4：复制单文件 TSX 并按片内风格档蒙皮
- 从 `template/cards/<slug>.tsx` 复制对应单文件组件到你的 Remotion 工程；
- 所有外部可调内容集中在该文件顶部的 `CONFIG` 常量中；
- 若需把演示用 SVG 占位替换为真实截图，保留原有 `translate3d + scale` 推拉逻辑与框体安全边距，只替换图片源与 ROI 坐标；
- 若采用全片统一底层算子（如 `PerspectivePlaneRig`、`OpticalLoupe`、`WhipTransitionStage`），可直接复用 `template/motion-systems/` 与 `template/components/`。

### Step 5：关键句中点抽帧自检
- 切勿只在第 0 帧或末尾抽帧！必须在每个关键交互节点**触发后 10~20 帧（句中点）**抽取静帧目检：
  - 确认卡片/高亮/敲章已 100% 亮起；
  - 确认文字无裁切、无重叠；
  - 确认主体不遮挡顶部章节条（`y: 0~58px`）与底部字幕安全区（横屏 `bottom >= 42px` / 竖屏 `bottom >= 360px`）。

### Step 6：沉淀本片新造的 1~2 个专属道具
- 遇到现有 200 张卡无法贴切表达的新题材结构（例如多平台费率矩阵、时序甘特图、实时工单流）：
  1. 先写独立卡文档 `references/cards/<new-slug>.md`；
  2. 实现单文件自包含 `template/cards/<new-slug>.tsx` 与离线 `demos/<new-slug>/index.html`；
  3. 运行 `npm run build:gallery && npm run verify && npm run typecheck` 更新画廊并过门禁。
