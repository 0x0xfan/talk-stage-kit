# 口播舞台动效分类体系与 60 卡总清单（Taxonomy）

本库共收录 **6 大类 · 60 张实战动效配方卡**。每张卡均包含：
- **配方卡文档**：`references/cards/<slug>.md`（意图、动效结构、参数表、已知坑）
- **自包含 Remotion TSX**：`template/cards/<slug>.tsx`（仅依赖 `react` 与 `remotion`，复制单文件即用）
- **离线 HTML 演示**：`demos/<slug>/index.html`（`960×540` 离线可播、带配乐拟音与参数化节奏）

---

## 一、按类别总览（60 张）

### 1. 逻辑版式（`logic` · 10 张）
| Slug | 标题 | 优先级 | 适用口播语义 | 输入 |
| :--- | :--- | :---: | :--- | :--- |
| `funnel-tiers` | 递进漏斗三层级 | P0 | 入口流量 → 中间转化 → 后端高客单复利递进 | 文 |
| `vs-split-verdict` | 红绿路线二选一 | P0 | 错误踩坑方案 ❌ vs 正确高性价比方案 ✅ | 文 |
| `checklist-stamps` | 三列敲章优势墙 | P0 | 零门槛、并列 3 项核心优势（无箭头敲章） | 文 |
| `left-verdict-rows` | 左论断右三行点亮 | P1 | 1 句核心判断 + 3 条并列事实论据逐行亮起 | 文 |
| `horizontal-flow-chain` | 三步动作链路流 | P0 | 真实先后发生的三步自动化或交付链路 | 文 |
| `crosshair-quadrant` | 十字四象限聚焦诊断 | P1 | 四种常见卡点诊断与对应解法，唯一象限凸显 | 文 |
| `rolodex-flip-cards` | 名片滚轮 3D 翻页清单 | P1 | 连续 3D 翻页输出 3~5 条核心红线或关键原则 | 文 |
| `diagonal-split-vs` | 对角斜切双阵营对峙 | P0 | 锐利斜切光刃撕裂画面，强反差对比两条商业路径 | 数 + 文 |
| `text-rewrite-diff` | 话术删改重写实时对照 | P0 | 上卡外行原文红线划掉压暗，下卡绿色内行话术逐字打字吐出 | 文 |
| `agent-workflow-steps` | 自动化多步勾选与结论流 | P0 | 逐行加载旋转变绿勾亮结果 Tag，底部卡片流式吐出结论 | 文 |

### 2. 数据算账（`data` · 11 张）
| Slug | 标题 | 优先级 | 适用口播语义 | 输入 |
| :--- | :--- | :---: | :--- | :--- |
| `minimal-equation` | 暖纸无框对照算式 | P0 | 价格差/成本差直观推导（A − B = 净利） | 数 + 文 |
| `tactile-calculator` | 拟真物理按键计算器 | P0 | 逐笔累加收入/扣除成本，按一下算出一行账 | 数 + 文 |
| `balance-scale-lever` | 动态物理天平杠杆 | P1 | 单次小利 vs 复购总量杠杆失衡倾斜对比 | 数 + 文 |
| `full-bleed-number` | 斜带冲击全屏巨字 | P0 | 抛出一记震撼核心数据（如 84.6%、3.2 倍） | 数 |
| `counter-compare-bars` | 双栏滚轮柱状对比 | P0 | 两组核心数值同台滚动增长与柱高对比 | 数 + 文 |
| `slot-machine-price` | 价格滚轮错峰急停 | P0 | 老虎机式数字滚筒从左到右错峰急停亮出底价 | 数 + 文 |
| `gauge-meter-surge` | 弹簧超调仪表盘飙升 | P1 | 三色弧形仪表盘配合低阻尼指针飙升回弹示数 | 数 + 文 |
| `bar-chart-race` | 动态排位赛跑条形图 | P0 | 4~5 条赛道/店铺数据按关键帧平滑换位反超与数字递增 | 数 + 文 |
| `chip-select-price` | 单选压黑原价划线结算 | P0 | 标签单选灰闪反黑其余压暗，下方红线划掉原价放大底价 | 数 + 文 |
| `heatmap-calendar` | 三十五天收益热力日历 | P1 | 35 格热力矩阵按对角波浪弹亮，峰值格发光并出汇总大数 | 数 + 文 |
| `clock-peak-wheel` | 24 小时高峰分布轮盘 | P1 | 24 格环形时钟轮盘指针扫过点亮高峰黄金时段扇区 | 数 + 文 |

### 3. 证据推拉（`evidence` · 17 张）
| Slug | 标题 | 优先级 | 适用口播语义 | 输入 |
| :--- | :--- | :---: | :--- | :--- |
| `spotlight-zoom-split` | 左大字右单窗推拉 | P0 | 右侧浏览器/手机截图连续平滑推拉聚焦 + 左侧大字结论 | 图 + 文 |
| `vox-paper-clash` | 相纸荧光水彩对撞 | P0 | 微倾白边相纸逐行荧光黄涂抹 + 右侧核心价差大字 | 图 + 数 |
| `dual-phone-clash` | 双手机左右硬对比 | P0 | 两个方案/两种商品手机界面同屏左右硬对比 | 图 + 文 |
| `phone-scroll-callout` | 竖滑视窗牵引标注 | P0 | 长清单/长报表在屏幕内平滑下滑并左右牵引标签 | 图 + 文 |
| `optical-loupe-inspect` | 实体光学放大镜巡检 | P1 | 金属光学放大镜在文档/数据表上巡游并折射放大细节 | 图 |
| `dropdown-formula-split` | 词表荧光提取公式 | P1 | 左侧词表逐条荧光涂抹 + 右侧提炼出公式组合 | 图 + 文 |
| `echo-blur-bed` | 同源模糊底床主图缓推 | P1 | 同一张竖屏凭单放大虚化铺底，前景清晰图缓推展示 | 图 + 文 |
| `gallery-wall-dolly` | 3D 照片墙横扫聚焦 | P1 | 3~5 张实证截图排成微弧展墙，镜头横扫锁定焦点卡 | 图 + 文 |
| `card-fan-spread` | 叠放卡堆扇形展开高亮 | P1 | 扑克叠放卡片扇形弹开后抽出目标卡上浮高亮 | 图 + 文 |
| `rack-focus-pair` | 左右双卡焦点接力 | P1 | 左右双卡电影变焦式景深虚实切换，先抑后扬反转 | 图 + 文 |
| `split-compare-slider` | 发光中线拉帘对比 | P1 | 发光滑轨中线左右往复清扫，同框拉出价差对比 | 图 + 文 |
| `xray-scan-reveal` | X光透视扫描揭底价 | P1 | 发光扫描光束穿透前台报价层实时露出底层真实底价 | 图 + 文 |
| `paper-tear-split` | 锯齿撕纸揭示底层真相 | P1 | 表层纸面蓄力微震后沿锯齿向两侧翻卷撕开露底牌 | 图 + 文 |
| `polaroid-toss-desk` | 拍立得连甩落桌 | P1 | 3~4 张带手写短注的白边实拍相纸依次甩落桌面摊开 | 图 + 文 |
| `search-dropdown-demo` | 模拟搜索下拉词筛选 | P1 | 搜索框自动键入词根弹出联想词，光标点击锁定蓝海词 | 数 + 文 |
| `screen-zoom-cursor` | 录屏网页变焦点击特写 | P0 | 录屏或网页配同源模糊底床零黑边 2.2x 变焦 + 光标点击波纹 | 图 + 文 |
| `phone-stack-showcase` | 三端手机 3D 错落切换 | P0 | 3 部竖屏真机框 3D 错落叠放依次推中高亮，框外独立短注 | 图 + 文 |

### 4. 空间光学（`cinema` · 9 张）
| Slug | 标题 | 优先级 | 适用口播语义 | 输入 |
| :--- | :--- | :---: | :--- | :--- |
| `perspective-plane-3d` | 3D 透视平面舞台 | P0 | 暗房 3D 倾角浮动视窗 + 聚光压暗周围区域 | 图 |
| `parallax-layer-stack` | 多层空间景深视差 | P1 | 背景纹理、主视窗、前景数据卡片 Z 轴错位视差漂移 | 图 + 文 |
| `split-blade-wipe` | 斜刀双幕光学切景 | P1 | 斜角光刃裁切转场，把旧场景丝滑斜切进新场景 | 图 + 文 |
| `whip-pan-transition` | 无停顿甩镜推进 | P0 | 快节奏镜头甩切与微推拉衔接，消除场间死停顿 | 容器 |
| `carousel-3d-ring` | 3D 旋转木马展架 | P1 | 多张卡片排成环形立体展架飞转并锁定目标核心卡 | 图 + 文 |
| `cube-flip-90` | 3D 立方体 90° 翻面 | P0 | 表面卖点立方体 90° 硬朗翻转切入深色底层真相 | 图 + 文 |
| `mosaic-grid-reframe` | 多图网格推近聚焦 | P1 | 4~6 图网格矩阵 3D 推近锁定唯一主角，配角灰化退后 | 图 + 文 |
| `fly-through-words` | Z轴穿越文字空间 | P1 | 3~5 层关键词沿 Z 轴纵深排布，高速穿越定格金句 | 文 |
| `bezier-converge` | 多源贝塞尔飞线汇聚池 | P0 | 左侧 3~5 个来源沿发光贝塞尔曲线发射脉冲汇聚进核心大池 | 数 + 文 |

### 5. 标题标注（`typography` · 8 张）
| Slug | 标题 | 优先级 | 适用口播语义 | 输入 |
| :--- | :--- | :---: | :--- | :--- |
| `chapter-slate-minimal` | 极简留白章节切屏 | P0 | 大幕切换，85% 呼吸留白 + 超大编号与精炼章节名 | 文 |
| `mask-reveal-headline` | 编辑部遮罩破土标题 | P0 | 隐形行高遮罩内大字破土升起 + 胶片微颗粒呼吸 | 文 |
| `hand-drawn-markers` | 手绘圈选与下划线标注 | P0 | 荧光/红笔手绘圆圈、波浪下划线、弯箭头、叉号生长 | 文 / 图 |
| `kinetic-caption-styles` | 无框动态字幕四式 | P0 | 马克笔涂抹 / KTV 逐词弹跳 / 编辑部下划线 / 打字印章 | 字幕 |
| `redact-reveal-bars` | 机密黑条依次拉开解密 | P1 | 档案黑条逐条向右收缩拉开，依次揭晓底价与内幕词 | 文 |
| `spotlight-tv-off` | 聚光灯金句+电视关机收束 | P1 | 顶部聚光灯摇摆照亮核心金句，片尾荧光横线关机收束 | 文 |
| `split-flap-board` | 机场机械翻牌大字 | P0 | 带中缝铰链翻牌格错峰翻折，拍停亮出核心金额或结论 | 数 + 文 |
| `title-demote-stage` | 大字标题缩退让位主舞台 | P0 | 巨字居中停留 0.6s 后缩小退居左上角眉题，无缝衔接正文要点 | 图 + 文 |

### 6. 警示互动（`signals` · 5 张）
| Slug | 标题 | 优先级 | 适用口播语义 | 输入 |
| :--- | :--- | :---: | :--- | :--- |
| `hazard-redline-board` | 黄黑警戒红线清单 | P0 | 避坑三条铁律 / 合规红线快速提醒（紧凑 <=4s） | 文 |
| `triple-charge-overlay` | 居中柔焦三连互动卡 | P0 | 中段/片头引导点赞、关注、收藏三连，不断流覆盖 | 互动 |
| `visual-collage-beat` | 大主角节拍串讲台 | P1 | 连续点名 3~4 个品牌/工具/案例的卡点大主角串讲 | 图标 + 文 |
| `chat-flow-dialogue` | 拟真聊单对话流 | P0 | 还原真实聊单谈判界面，含对方正在输入三点跳动指示 | 文 |
| `crumple-toss-away` | 打叉揉纸团抛飞淘汰 | P1 | 错误玩法先打粗红叉再定格揉成纸团抛飞，浮现正解 | 图 + 文 |

---

## 二、按口播意图速查（防撞脸选卡）

| 我现在要讲的内容 | 首选卡 | 备选卡（防连续撞脸） |
| :--- | :--- | :--- |
| **抛出惊人核心数字** | `full-bleed-number` | `slot-machine-price` / `split-flap-board` / `minimal-equation` |
| **拆一笔单价/毛利账** | `tactile-calculator` | `gauge-meter-surge` / `counter-compare-bars` |
| **对比 A/B 两种路线优劣** | `vs-split-verdict` | `diagonal-split-vs` / `text-rewrite-diff` / `rack-focus-pair` |
| **揭穿表面报价与真实底价** | `xray-scan-reveal` | `cube-flip-90` / `paper-tear-split` / `chip-select-price` / `split-compare-slider` |
| **证明一个网页或录屏实操是真的** | `screen-zoom-cursor` | `spotlight-zoom-split` / `echo-blur-bed` / `perspective-plane-3d` |
| **多端/多组实证图里对比或锁定主角** | `phone-stack-showcase` | `gallery-wall-dolly` / `mosaic-grid-reframe` / `carousel-3d-ring` |
| **多源汇流 / 数据排位赛跑 / 时空分布** | `bezier-converge` | `bar-chart-race` / `heatmap-calendar` / `clock-peak-wheel` |
| **从长图/长表格里挑出 3 个重点** | `phone-scroll-callout` | `polaroid-toss-desk` / `vox-paper-clash` |
| **拆自动化流程 / 还原聊单与搜索** | `agent-workflow-steps` | `chat-flow-dialogue` / `search-dropdown-demo` |
| **总结 3 条零门槛优势或原则** | `checklist-stamps` | `rolodex-flip-cards` / `left-verdict-rows` / `redact-reveal-bars` |
| **先否定踩坑玩法再给正解** | `crumple-toss-away` | `hazard-redline-board` / `crosshair-quadrant` |
| **章节缩退转场 / 金句收尾** | `title-demote-stage` | `spotlight-tv-off` / `fly-through-words` / `chapter-slate-minimal` |
| **号召观众点赞/关注/收藏** | `triple-charge-overlay` | — |
