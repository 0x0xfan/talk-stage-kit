# 口播舞台动效分类体系与 28 卡总清单（Taxonomy）

本库共收录 **6 大类 · 28 张实战动效配方卡**。每张卡均包含：
- **配方卡文档**：`references/cards/<slug>.md`（意图、动效结构、参数表、已知坑）
- **自包含 Remotion TSX**：`template/cards/<slug>.tsx`（仅依赖 `react` 与 `remotion`，复制单文件即用）
- **离线 HTML 演示**：`demos/<slug>/index.html`（`960×540` 离线可播、带配乐拟音与参数化节奏）

---

## 一、按类别总览（28 张）

### 1. 逻辑版式（`logic` · 6 张）
| Slug | 标题 | 优先级 | 适用口播语义 | 输入 |
| :--- | :--- | :---: | :--- | :--- |
| `funnel-tiers` | 递进漏斗三层级 | P0 | 入口流量 → 中间转化 → 后端高客单复利递进 | 文 |
| `vs-split-verdict` | 红绿路线二选一 | P0 | 错误踩坑方案 ❌ vs 正确高性价比方案 ✅ | 文 |
| `checklist-stamps` | 三列敲章优势墙 | P0 | 零门槛、并列 3 项核心优势（无箭头敲章） | 文 |
| `left-verdict-rows` | 左论断右三行点亮 | P1 | 1 句核心判断 + 3 条并列事实论据逐行亮起 | 文 |
| `horizontal-flow-chain` | 三步动作链路流 | P0 | 真实先后发生的三步自动化或交付链路 | 文 |
| `crosshair-quadrant` | 十字四象限聚焦诊断 | P1 | 四种常见卡点诊断与对应解法，唯一象限凸显 | 文 |

### 2. 数据算账（`data` · 5 张）
| Slug | 标题 | 优先级 | 适用口播语义 | 输入 |
| :--- | :--- | :---: | :--- | :--- |
| `minimal-equation` | 暖纸无框对照算式 | P0 | 价格差/成本差直观推导（A − B = 净利） | 数 + 文 |
| `tactile-calculator` | 拟真物理按键计算器 | P0 | 逐笔累加收入/扣除成本，按一下算出一行账 | 数 + 文 |
| `balance-scale-lever` | 动态物理天平杠杆 | P1 | 单次小利 vs 复购总量杠杆失衡倾斜对比 | 数 + 文 |
| `full-bleed-number` | 斜带冲击全屏巨字 | P0 | 抛出一记震撼核心数据（如 84.6%、3.2 倍） | 数 |
| `counter-compare-bars` | 双栏滚轮柱状对比 | P0 | 两组核心数值同台滚动增长与柱高对比 | 数 + 文 |

### 3. 证据推拉（`evidence` · 6 张）
| Slug | 标题 | 优先级 | 适用口播语义 | 输入 |
| :--- | :--- | :---: | :--- | :--- |
| `spotlight-zoom-split` | 左大字右单窗推拉 | P0 | 右侧浏览器/手机截图连续平滑推拉聚焦 + 左侧大字结论 | 图 + 文 |
| `vox-paper-clash` | 相纸荧光水彩对撞 | P0 | 微倾白边相纸逐行荧光黄涂抹 + 右侧核心价差大字 | 图 + 数 |
| `dual-phone-clash` | 双手机左右硬对比 | P0 | 两个方案/两种商品手机界面同屏左右硬对比 | 图 + 文 |
| `phone-scroll-callout` | 竖滑视窗牵引标注 | P0 | 长清单/长报表在屏幕内平滑下滑并左右牵引标签 | 图 + 文 |
| `optical-loupe-inspect` | 实体光学放大镜巡检 | P1 | 金属光学放大镜在文档/数据表上巡游并折射放大细节 | 图 |
| `dropdown-formula-split` | 词表荧光提取公式 | P1 | 左侧词表逐条荧光涂抹 + 右侧提炼出公式组合 | 图 + 文 |

### 4. 空间光学（`cinema` · 4 张）
| Slug | 标题 | 优先级 | 适用口播语义 | 输入 |
| :--- | :--- | :---: | :--- | :--- |
| `perspective-plane-3d` | 3D 透视平面舞台 | P0 | 暗房 3D 倾角浮动视窗 + 聚光压暗周围区域 | 图 |
| `parallax-layer-stack` | 多层空间景深视差 | P1 | 背景纹理、主视窗、前景数据卡片 Z 轴错位视差漂移 | 图 + 文 |
| `split-blade-wipe` | 斜刀双幕光学切景 | P1 | 斜角光刃裁切转场，把旧场景丝滑斜切进新场景 | 图 + 文 |
| `whip-pan-transition` | 无停顿甩镜推进 | P0 | 快节奏镜头甩切与微推拉衔接，消除场间死停顿 | 容器 |

### 5. 标题标注（`typography` · 4 张）
| Slug | 标题 | 优先级 | 适用口播语义 | 输入 |
| :--- | :--- | :---: | :--- | :--- |
| `chapter-slate-minimal` | 极简留白章节切屏 | P0 | 大幕切换，85% 呼吸留白 + 超大编号与精炼章节名 | 文 |
| `mask-reveal-headline` | 编辑部遮罩破土标题 | P0 | 隐形行高遮罩内大字破土升起 + 胶片微颗粒呼吸 | 文 |
| `hand-drawn-markers` | 手绘圈选与下划线标注 | P0 | 荧光/红笔手绘圆圈、波浪下划线、弯箭头、叉号生长 | 文 / 图 |
| `kinetic-caption-styles` | 无框动态字幕四式 | P0 | 马克笔涂抹 / KTV 逐词弹跳 / 编辑部下划线 / 打字印章 | 字幕 |

### 6. 警示互动（`signals` · 3 张）
| Slug | 标题 | 优先级 | 适用口播语义 | 输入 |
| :--- | :--- | :---: | :--- | :--- |
| `hazard-redline-board` | 黄黑警戒红线清单 | P0 | 避坑三条铁律 / 合规红线快速提醒（紧凑 <=4s） | 文 |
| `triple-charge-overlay` | 居中柔焦三连互动卡 | P0 | 中段/片头引导点赞、关注、收藏三连，不断流覆盖 | 互动 |
| `visual-collage-beat` | 大主角节拍串讲台 | P1 | 连续点名 3~4 个品牌/工具/案例的卡点大主角串讲 | 图标 + 文 |

---

## 二、按口播意图速查（防撞脸选卡）

| 我现在要讲的内容 | 首选卡 | 备选卡（防连续撞脸） |
| :--- | :--- | :--- |
| **抛出惊人核心数字** | `full-bleed-number` | `minimal-equation` |
| **拆一笔单价/毛利账** | `tactile-calculator` | `counter-compare-bars` |
| **对比 A/B 两种路线优劣** | `vs-split-verdict` | `dual-phone-clash` / `balance-scale-lever` |
| **证明一个网页或后台是真的** | `spotlight-zoom-split` | `perspective-plane-3d` / `optical-loupe-inspect` |
| **从长图/长表格里挑出 3 个重点** | `phone-scroll-callout` | `vox-paper-clash` |
| **总结 3 条零门槛优势或原则** | `checklist-stamps` | `left-verdict-rows` |
| **提示风险/避坑红线** | `hazard-redline-board` | `crosshair-quadrant` |
| **号召观众点赞/关注/收藏** | `triple-charge-overlay` | — |
