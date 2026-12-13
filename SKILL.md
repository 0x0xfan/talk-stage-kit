---
name: talk-stage-kit
description: 口播舞台导演引擎 & Remotion 组件库 skill（v2.5）：11 大品类 · 6 种画风材质 · 200 张动效配方卡 + 12 套参数化风格皮肤 + 24 套跨卡镜头衔接（Carries）+ 12 种光学转场算子 + 12 套动态字幕（含 SRT 解析协议）+ 60 标准化动效词典 + 31 种实录 Foley 音效 + 22 条出片自检清单。
---

# talk-stage-kit — 口播舞台导演引擎 & 组件 Skill（v2.5）

本 Skill 将实战验证过的口播视觉编排经验压缩为「**定皮肤 → 语义选卡 → 跨卡衔接 → 词级字幕与开口锚点 → 情境拟音 → 22 条自检出片**」全链路工作流。

## 核心纪律（必读）

1. **先锁定 1 套风格皮肤（[`references/skins.json`](references/skins.json)）**：每期成片从 `S01~S12`（浅色编辑部 / 暗房光学 / 经典白板便签 / 软木侦探看板 / 金融财报蓝 / 终端极客 / 杂志编辑 / 复古报刊 / 瑞士网格 / 新粗野主义 / 发布会大字 / 高级黑金干货）中只锁定 **1 套主皮肤**，统一底色、强调色与圆角边界。
2. **禁止“万金油版式通吃” & 模式 A（80% 轮换 + 20% 造件）**：先查 [`references/visual-variety-playbook.md`](references/visual-variety-playbook.md) 再选卡；80% 从 200 卡中按语义与材质防撞脸轮换，20% 新造专属视觉道具反哺入库。
3. **同卡不连用、段间优先用衔接（Carries · [`references/carries.json`](references/carries.json) + [`stage-transitions.tsx`](template/motion-systems/stage-transitions.tsx)）**：相邻段优先使用 `C01~C24` 四大衔接家族（元素承接 8 / 数据升维 6 / 实体揭晓 5 / 空间光学 5）与 12 种 `<StageTransition>` 场景级光学转场算子，保证上一帧存活元素长进下一帧，消灭生硬淡出换片。
4. **词级锚点绑「前半句前 4 字实词」 + 12 套动态字幕**：使用 [`word-anchor.ts`](template/motion-systems/word-anchor.ts)（默认 `leadFrames = -6`）与 [`srt-parser.ts`](template/motion-systems/srt-parser.ts) 驱动 [`template/subtitles/`](template/subtitles/) 12 套字幕。
5. **情境音效按需定制 & 22 条出片门禁**：31 种 44.1kHz 实录 Foley（溯源见 [`assets/sfx/SOURCES.md`](assets/sfx/SOURCES.md)）配合 12 张静谧留白卡（`sfxVolume: 0`）；交付前对照 [`references/qa-rules.json`](references/qa-rules.json) 22 条门禁及画廊自检清单逐项过审。
6. **SRT 透明动效工作台直出剪映（[`workbench/`](workbench/)）**：需要给实拍口播原片无损叠加动效时，运行 `npm run workbench` 导入 `.srt`，用模式 A 智能排卡并导出 ProRes 4444 `.MOV` / VP9 `.WebM` 透明通道成片。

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
