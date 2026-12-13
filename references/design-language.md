# 视觉设计语言、12 套风格皮肤令牌与中性卡蒙皮契约（Design Language）

本组件库以**浅色编辑部**与**暗房光学**两套主旗帜语言为基座，并进一步抽象出 **12 套可直接落地的结构化风格皮肤（[`references/skins.json`](skins.json)）**。所有动效卡在合入成片时，均按「**中性卡蒙皮契约**」统一替换配色、底纹、字体与圆角，同时锁死运动命门。

---

## 一、两大主旗帜基准令牌（Baseline Tokens）

### 1. 浅色编辑部零卡片流（`S01 light-editorial` · 大屏高可读默认）
适用于知识科普、商业拆解、大屏横版（16:9）中长视频，强调用「纸面呼吸留白 + 裸字层级 + 真图窗口」替代层层套娃卡片框：

| Token | 色值 / 规范 | 用途 |
| :--- | :--- | :--- |
| `bg` | `#EEF2F7`（渐变 `#F7F9FC → #EEF2F7 → #E3EAF3`） | 浅雾银工作室微网格底床（配合 `40px` 十字准星微漂移） |
| `ink` | `#18181B` | 极简裸字主标题、核心数字、强对比黑字幕底条 |
| `muted` | `#64748B` | 次级辅助注解与尾部说明 |
| `accent` | `#D9481E` / `#DC2626` | 关键结论高亮、警示红框、手绘红圈 |
| `highlight` | `#FACC15` | 荧光水彩涂抹（`mix-blend-mode: multiply`）与字幕关键词高亮 |
| `accent2` | `#2563EB` | 链路节点强调、信息流主色调 |

### 2. 暗房光学物理流（`S02 darkroom-cinema` · 强情绪短片/开场钩子）
适用于暗调商业观察、开场 13 秒强冲击、竖版（9:16）或横版无外壳视觉片段：

| Token | 色值 / 规范 | 用途 |
| :--- | :--- | :--- |
| `bg` | `#0C0E14` / `#141110` | 暗房底床，叠加确定性 `FilmGrainVignette` 胶片颗粒与呼吸暗角 |
| `ink` | `#F5F2EB` | 暖白标题、高对比数字、数据卡片底色 |
| `accent` | `#F59E0B` | 聚光灯高光圈、琥珀金边框、重点数字 |
| `accent2` | `#FF5338` | 警示标签、荧光马克笔批注 |

---

## 二、12 套参数化风格皮肤矩阵（`references/skins.json`）

画廊的「**风格皮肤（12）**」标签页会根据以下 Token 自动实时渲染 16:9 样图，并支持一键复制 AI 提示词与 Token JSON：

| 编号 | 风格名 | 英文名 | 底色 `bg` | 强调 `accent` | 卡片形态 `cardStyle` | 典型适配赛道 / 叙事场景 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `S01` | 浅色编辑部 | Light Editorial | `#EEF2F7` | `#D9481E` | `editorial` | 商业拆解、知识科普、全片默认底床 |
| `S02` | 暗房光学 | Darkroom Cinema | `#0C0E14` | `#F59E0B` | `cinema` | 开场 13 秒强钩子、商业内幕、光学显微 |
| `S03` | 经典白板便签 | Whiteboard Notes | `#FAF8F3` | `#E2483D` | `note` | 方法论清单、避坑点名、轻斜便签涂鸦 |
| `S04` | 软木侦探看板 | Corkboard Dossier | `#C79B6B` | `#DC2626` | `dossier` | 红线串联案情、证据档案、时间线破案 |
| `S05` | 金融财报蓝 | Financial Ledger | `#F4F6FA` | `#1E40AF` | `ledger` | 现金流拆解、定价模型、投研级数字透视 |
| `S06` | 终端极客 | Dev Terminal | `#090D16` | `#22C55E` | `terminal` | AI Agent 工作流、CLI 管线、代码 Diff |
| `S07` | 杂志编辑 | Editorial Magazine | `#F6F3EC` | `#B91C1C` | `magazine` | 高端期刊引述、消费洞察、零圆角发丝框 |
| `S08` | 复古报刊 | Vintage Broadsheet | `#EAE2D0` | `#991B1B` | `broadsheet` | 历史年份周期、政策原件高亮、行业对照 |
| `S09` | 瑞士网格 | Swiss Grid | `#F2F2EE` | `#FF3B00` | `swiss` | 国际主义模块分格、系统结构图、零投影 |
| `S10` | 新粗野主义 | Neo-Brutalism | `#FFF6D6` | `#FF4D00` | `brutal` | 短视频强对比吐槽、硬描边硬阴影撞色 |
| `S11` | 发布会大字 | Keynote Stage | `#090B10` | `#3B82F6` | `bento` | Bento 聚光发布、年度结论、科技数字秀 |
| `S12` | 高级黑金干货 | Obsidian Gold | `#111216` | `#E5B85C` | `goldcard` | 高客单顾问口播、深炭压底+暖米白卡 |

### Token 结构标准（Schema）

```json
{
  "bg": "#FAF8F3",
  "texture": "grid | dots | cork | ledger | scanline | paper | newsprint | crosshair | spotlight | vignette | subtle",
  "surface": "#FFFFFF",
  "ink": "#22252B",
  "cardInk": "#22252B",
  "muted": "#7A828E",
  "accent": "#E2483D",
  "accent2": "#2F6FDB",
  "highlight": "#FFDD40",
  "notes": ["#FFE98A", "#C4E1FF", "#CDEDBB", "#FFC9C2"],
  "cardStyle": "editorial | cinema | note | dossier | ledger | terminal | magazine | broadsheet | swiss | brutal | bento | goldcard",
  "radius": 4,
  "shadow": "none | soft | crisp | hard | deep | glow | pin",
  "titleFont": "sans | serif | mono",
  "bodyFont": "sans | serif | mono",
  "titleWeight": 800,
  "tilt": 1
}
```

---

## 三、安全区与排版预算

1. **16:9 横屏（1920×1080 / 演示基准 960×540）**：
   - 顶部章节进度条区：`0 ~ 58px`（1080p 基准）；主体元素 `top >= 84px`。
   - 底部字幕保护带：常规底条字幕占位 `bottom: 42px`（约 `42 ~ 140px`）；主体内容底部保持在 `y <= 910px`（`540px` 舞台下建议预留底部 `60px` 呼吸区）。
   - 单屏核心字数：常规焦点页 `<= 25` 字，关键数字与主标题在 `1920×1080` 下字号 `>= 48px`（`960×540` 舞台等比 `>= 24px`），保证 PC 与电视大屏一眼看清。
2. **9:16 竖屏（1080×1920）**：
   - 底部 `0 ~ 320px` 为短视频平台账号/文案遮挡区，无框字幕默认上移至 `bottom: 360px`。
   - 左右边缘各保留至少 `48px` 安全留白，严禁贴边截断。

---

## 四、中性卡蒙皮契约（Skinning Contract）

本库 `template/cards/` 与 `template/carries/` 中的组件均为**中性呈现**：
- **可改（皮肤层）**：背景底色、纹理材质（`texture`）、强调色（`accent` / `accent2` / `highlight`）、字体家族、圆角半径（`radius`）、阴影（`shadow`）、截图框体类型（`browser` / `phone` / `clean`）、内部演示文案与数据。
- **不可改（运动命门）**：缓动曲线（如 `power2Out`、`outBack`、阻尼弹簧参数）、入场→落定→退场节奏比、关键词提前 `leadFrames = -6` 预滑入机制、手绘描边 `pathLength={100}` 生长方式、镜头衔接处的「存活元素」。
- **严禁事项**：严禁使用 `Math.random()`、`Date.now()` 或无参 `new Date()`，保证任意帧重复渲染 100% 逐像素一致。
