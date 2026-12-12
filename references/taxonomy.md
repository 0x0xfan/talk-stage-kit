# 口播舞台动效分类体系与 150 卡总清单（Taxonomy）

本库共收录 **6 大类 · 150 张实战动效配方卡**。每张卡均包含：
- **配方卡文档**：`references/cards/<slug>.md`（意图、动效结构、参数表、已知坑）
- **自包含 Remotion TSX**：`template/cards/<slug>.tsx`（仅依赖 `react` 与 `remotion`，复制单文件即用）
- **离线 HTML 演示**：`demos/<slug>/index.html`（`960×540` 离线可播、带配乐拟音与参数化节奏）

---

## 一、按类别总览（150 张）

### 1. 逻辑版式（`logic` · 25 张）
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
| `bento-grid-build` | Bento 模块逐格拼装墙 | P0 | 不对称大小网格错峰弹簧拼装，流光扫描锁定唯一核心利润格 | 文 |
| `venn-merge-insight` | 双圆交集破局合流 | P0 | 左右两个能力/需求圆环推入重合，中心交集爆亮弹出破局定位 | 文 |
| `branch-decision-tree` | 树状分叉路线推演 | P1 | 同一起点推演两条分叉结局，劣质分支红叉灰化淘汰 | 文 |
| `roadmap-timeline-rail` | 横向里程碑时间轴推进 | P0 | 水平轨道推进光条依次点亮上下错落 4 个阶段里程碑 | 文 |
| `domino-chain-reaction` | 多米诺连锁杠杆推倒 | P1 | 4 块递增立牌依次受撞倾倒，末端砸出指数级放大倍数 | 数 + 文 |
| `accordion-focus-stack` | 手风琴折叠逐条展开 | P1 | 4 条要点纵向手风琴接力展开详注，前条平滑折叠让位 | 文 |
| `feature-matrix-pk` | 多方案横评打分矩阵 | P0 | 四款方案 × 五项硬指标同台打分亮灯，金边整列锁定唯一王牌 | 文 |
| `leaderboard-podium-pk` | Top3 榜单领奖台揭晓 | P0 | 季军/亚军/冠军三阶立柱按 3→2→1 悬念升起，冠军冲顶放光 | 文 |
| `flywheel-closed-loop` | 商业闭环飞轮自转图 | P0 | 四段弧形箭头首尾相接依次点亮构成正反馈闭环与复利引擎 | 文 |
| `iceberg-hidden-cost` | 水面上下冰山隐性成本 | P0 | 水面露出 15% 诱饵报价，水下渐暗潜出 85% 庞大隐性代价 | 文 |
| `pricing-tier-anchor` | 三档定价锚点对比卡 | P0 | 基础/旗舰/尊享三档报价对比，推荐中档升起锚点光环划除原价 | 文 |
| `kanban-stage-flow` | 看板三列工单流转迁徙 | P1 | 待处理→自动执行→已结算三列看板卡片真实跨列飞入计数跳涨 | 文 |
| `apple-bento-spotlight` | 发布会风钛金 Bento 亮点墙 | P0 | Apple 发布会质感 6 格钛金 Bento 内置微图表与金属扫光巡游 | 文 |
| `swimlane-role-handoff` | 三方跨泳道交付交接图 | P1 | 买家端/自动中枢/源头上游三条水平泳道接力信号穿行闭环 | 文 |
| `gantt-parallel-tracks` | 多线并行甘特排期条 | P1 | 四条并行执行轨道在 30 天时间网格错峰生长并标出放量交汇点 | 文 |

### 2. 数据算账（`data` · 29 张）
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
| `waterfall-profit-bridge` | 瀑布流利润拆解桥 | P0 | 总售价柱立起后逐级悬空扣除各项成本，末柱落地封顶净利 | 数 + 文 |
| `sankey-flow-split` | 桑基图资金流量分流 | P0 | 左侧 100% 总盘口按真实比例分叉成三条贝塞尔流量丝带 | 数 + 文 |
| `radar-six-dimension` | 六维雷达能力对比图 | P1 | 灰虚线旧方案与高光新方案六维蛛网弹性张开全面对比 | 数 + 文 |
| `dumbbell-before-after` | 哑铃图前后跨度对比 | P1 | 左侧旧起点拉长连杆拽出右侧高亮终点圆与差值徽章 | 数 + 文 |
| `slope-trend-shock` | 折线突破坐标轴飙升 | P0 | 曲线越过拐点冲破原天花板，坐标轴自动重缩放让位飙升 | 数 + 文 |
| `donut-share-breakdown` | 环形饼图占比逐段切分 | P0 | 圆环扇区顺时针扫出比例，核心主扇区弹出带动圆心大字 | 数 + 文 |
| `treemap-budget-blocks` | 矩形树图盘子切块对比 | P1 | 行业盘子按面积切分成大小悬殊矩形块，高亮细分利基肥肉 | 数 + 文 |
| `tally-marks-volume` | 正字划道高速计数冲击 | P1 | 20 组四竖一斜划道矩阵高速连划铺满，右侧总数同步飙升 | 数 + 文 |
| `unit-grid-proportion` | 百格点阵比例可视化 | P0 | 10×10 百格矩阵按目标比例逐格反色点亮，具象化幸存者比例 | 数 + 文 |
| `cashflow-ledger-loop` | 资金闭环流转分账台 | P0 | 总流水进分账池劈叉流向成本与净现金流，底部回流箭形成闭环 | 数 + 文 |
| `cohort-retention-matrix` | 用户留存群组热力矩阵 | P1 | 上下两组 5 月同期群留存热力对比，直观拉开复购率 15 倍差 | 数 + 文 |
| `bullet-target-gauge` | 子弹图目标达成标尺 | P1 | 四条水平商业子弹图带灰阶区间，实绩主条飙升冲破红色目标线 | 数 + 文 |
| `scatter-quadrant-bubbles` | 二维气泡散点蓝海定位 | P0 | 竞争烈度 × 毛利率散点气泡弹开，左上角低卷高利甜区脉冲锁定 | 数 + 文 |
| `compound-snowball-curve` | 复利滚雪球指数爆发对比 | P0 | 灰线线性收入 vs 橙金指数曲线交叉反超，拉出 6.4 倍剪刀差 | 数 + 文 |
| `sparkline-kpi-strip` | 四联核心指标微趋势条 | P0 | 四块 KPI 面板滚出核心数值，卡底内嵌 SVG 微型折线光点描边 | 数 + 文 |
| `stacked-bar-cost-split` | 百元客单成本堆叠切分柱 | P0 | 三根 100% 堆叠柱分层生长对比结构，顶部纯利色块高光封顶 | 数 + 文 |
| `conversion-dropoff-bars` | 全链路转化折损阶梯柱 | P1 | 五级转化竖柱阶梯下落标出转化率，最大断崖处红框警报锁定 | 数 + 文 |
| `break-even-cross-chart` | 盈亏平衡交叉拐点图 | P1 | 成本线与营收线交叉推进，交点前红区示亏损、穿点后翠绿爆利 | 数 + 文 |

### 3. 证据推拉（`evidence` · 32 张）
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
| `browser-tab-switch` | 浏览器多标签切换抓包 | P0 | 拟真浏览器顶栏 3 个标签页被光标依次点切滑出证据页 | 图 + 文 |
| `receipt-invoice-print` | 热敏小票逐行打印盖章 | P0 | 锯齿热敏结算单从出纸槽逐顿吐出明细行并砸落核验印章 | 数 + 文 |
| `table-filter-narrow` | 多行数据表动态筛选收敛 | P0 | 顶部筛选胶囊依次激活，杂音行折叠淘汰只留蓝海高毛利行 | 图 + 文 |
| `terminal-command-trace` | 终端命令行实时执行抓包 | P1 | 暗黑终端窗口命令逐字敲入回车后日志弹现并汇总人话结果 | 文 |
| `wireframe-to-live-ui` | 线框草图扫码蜕变成品页 | P1 | 蓝图线框草稿被发光扫描光刃横扫实时镀金蜕变为成品页面 | 图 + 文 |
| `pip-corner-commentary` | 画中画角落双视窗协同 | P1 | 主界面缓推同时右下角弹出高亮画中画小窗，连线展示同步反馈 | 图 + 文 |
| `multi-window-cascade` | 桌面多窗口层叠切换聚焦 | P0 | 三个 macOS 工作窗口斜向层叠桌面，后排窗口带景深抽至前景放大 | 图 + 文 |
| `browser-search-zoom` | 浏览器地址栏搜索推近结果页 | P0 | 地址栏自动键入关键词回车刷新列表，随即推近锁定高毛利目标行 | 图 + 文 |
| `order-bubble-stream` | 成交订单与私聊气泡联动流 | P0 | 左侧私聊对话气泡自动秒回，右侧同步涌出下单发码入账三连流 | 文 |
| `code-diff-inspector` | 双栏代码与配置 Diff 对比框 | P1 | 左侧红标旧参数与右侧绿标新配置逐行对照，亮出优化收益胶囊 | 文 |
| `context-menu-action` | 右键菜单精准点选触发动作 | P1 | 光标唤醒右键毛玻璃菜单点选「一键测算」，右侧吐出执行结果台 | 图 + 文 |
| `cli-pipeline-stream` | 双栏终端流水线实时输出框 | P0 | 左栏 CLI 跑满四道进度条，右栏同步吐出结构化 JSON 清洗战果 | 文 |
| `file-tree-reveal` | 工程目录树逐级展开定位 | P1 | 左侧 IDE 目录树逐层展开锁定核心规则文件，右侧切出摘要预览 | 文 |
| `macos-dock-magnify` | macOS Dock 栏工具集放大巡检 | P1 | 底部毛玻璃 Dock 光标滑过引发波浪物理放大，上方亮出工具详卡 | 文 |
| `logistics-tracking-timeline` | 订单交付节点实时履约时间线 | P1 | 拟真履约详情卡从付款到入账四节点纵向连线点亮并标精确耗时 | 文 |

### 4. 空间光学（`cinema` · 23 张）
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
| `exploded-layer-stack` | 3D 轴测页面构件爆炸分解 | P0 | 3/4 轴测平面沿 Z 轴法线错峰炸开拆解四层架构再合体扫光 | 图 + 文 |
| `drone-dive-target` | 高空全景俯冲砸进单点特写 | P0 | 高空俯瞰 12 赛道矩阵随后无人机俯冲减速定格唯一突破口 | 图 + 文 |
| `orbit-ring-ecosystem` | 中心核心多卫星轨道公转 | P1 | 中心主引擎脉冲锚定，外围 4 颗卫星沿双环轨道顺时针公转 | 文 |
| `iris-aperture-focus` | 相机光圈缩孔聚光切入 | P1 | 机械光圈先收缩对焦中心再疾速绽放铺开明亮主舞台 | 图 + 文 |
| `fluted-glass-reveal` | 长虹玻璃折射扫过显影 | P1 | 竖向压花长虹玻璃棱镜幕布向右滑移褪去，背后高清真相锐利显影 | 图 + 文 |
| `quad-montage-grid` | 四宫格错拍并行蒙太奇 | P0 | 2×2 棋盘格四线微动效错开 4~6 帧并行轰炸制造副歌高潮 | 图 + 文 |
| `tilt-3d-hero-card` | Apple 风 3D 透视光影浮卡 | P0 | 暗房大主卡随视角 3D 俯仰偏转，斜扫镜面高光并浮出 Z 轴指标 | 图 + 文 |
| `perspective-stack-deck` | 3D 纵深斜列卡片抽屉轮巡 | P0 | 四张 3D 卡片沿纵深斜向叠成抽屉队列，前卡翻飞退场后卡补位 | 图 + 文 |
| `origami-fold-reveal` | 3D 折纸对折展开揭示画面 | P1 | 折叠封面沿左右铰链 3D 翻开摊平，展开为三栏商业链路大白板 | 图 + 文 |
| `louver-blinds-wipe` | 百叶窗光栅同步翻转切景 | P1 | 八条等宽竖向百叶条带波浪翻转 180°，秩序切入高亮新解法舞台 | 图 + 文 |
| `dual-beam-bridge` | 双侧设备流光粒子桥接 | P0 | 左三端入口发射流光穿过中央 AI 引擎核，同步桥接至右三交付端 | 文 |
| `depth-blur-rack-shelf` | 三层纵深展架推镜穿越 | P1 | 前中远三层展架沿 Z 轴纵向排开，镜头推穿前层虚化锁定核心层 | 图 + 文 |
| `holo-prism-badge` | 全息棱镜徽章高光旋转舞台 | P1 | 中央 3D 全息棱镜盾徽微摆折射彩虹边光，四周放射弹出四大壁垒 | 文 |
| `curtain-split-stage` | 双开金属幕门居中拉启 | P0 | 左右两扇金属拉丝幕门中缝发光后高速滑开，推入明亮核心大舞台 | 图 + 文 |

### 5. 标题标注（`typography` · 22 张）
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
| `word-slot-cycle` | 句中词槽垂直滚轮替换 | P0 | 固定句架稳住重心，高亮胶囊词槽垂直滚轮连续切换 4 场景词 | 文 |
| `slab-impact-stack` | 重磅粗体大字逐行砸落堆叠 | P0 | 3 行超大粗字重音砸落堆叠，末行横扫反色色带定调金句 | 文 |
| `bracket-reticle-callout` | 四角取景框线收缩锁定 | P1 | 四枚 L 型高亮角标向中心目标条款精准收缩咬合并扫光确认 | 文 |
| `typewriter-error-fix` | 打字退格涂改纠偏金句 | P0 | 句中先敲出误区词再红线划除退格抹掉，高速打出高光正解 | 文 |
| `text-as-window-mask` | 巨型文字镂空透视窗 | P1 | 暗幕巨型镂空字内流动渐变纹理，镜头穿字放大打开新舞台 | 图 + 文 |
| `neon-marquee-ribbon` | 双轨对向斜角跑马灯宣言 | P1 | 上下微倾双跑马灯反向匀速滚动夹出中央黑金核心主卡 | 文 |
| `countdown-arc-burst` | 圆弧倒计时收口炸开 | P1 | 圆弧进度环配合 `3→2→1` 脉冲扫完，归零扩圈爆出核心结论 | 数 + 文 |
| `strikethrough-price-drop` | 多级划价跳水压低大字 | P0 | 价格三级连续红线斜划退位，最终底价带荧光爆框居中砸出落差 | 数 + 文 |
| `kinetic-word-bounce` | 高能逐词卡点大字弹跳 | P0 | 六枚核心短词按重音破出弹跳落位，关键词斜刷明黄/朱红反白带 | 文 |
| `editorial-pull-quote` | 杂志巨型引号金句定调 | P1 | 暖米纸面巨大衬线引号下金句逐行显影，核心半句自动刷亮暖黄 | 文 |
| `glossy-tag-cloud` | 高频痛点词云聚拢消隐 | P1 | 行业热词胶囊散布随后杂音退散，唯一王牌词云放大居中亮金边 | 文 |
| `chapter-index-toc` | 动态目录高亮接力翻篇 | P0 | 四章目录条已讲完打勾退暗，当前新章亮起朱红指示条接力翻篇 | 文 |
| `vertical-ticker-facts` | 垂直滚动事实核查滚动条 | P1 | 滚动视窗将五条实证事实依次推过中央焦点框，进框自动放大定停 | 数 + 文 |
| `stamp-verdict-seal` | 巨大红蓝实体印章重砸定论 | P0 | 评估单据铺开读完三依据后，巨大实体印章从高空 Z 轴重砸定音 | 文 |

### 6. 警示互动（`signals` · 19 张）
| Slug | 标题 | 优先级 | 适用口播语义 | 输入 |
| :--- | :--- | :---: | :--- | :--- |
| `hazard-redline-board` | 黄黑警戒红线清单 | P0 | 避坑三条铁律 / 合规红线快速提醒（紧凑 <=4s） | 文 |
| `triple-charge-overlay` | 居中柔焦三连互动卡 | P0 | 中段/片头引导点赞、关注、收藏三连，不断流覆盖 | 互动 |
| `visual-collage-beat` | 大主角节拍串讲台 | P1 | 连续点名 3~4 个品牌/工具/案例的卡点大主角串讲 | 图标 + 文 |
| `chat-flow-dialogue` | 拟真聊单对话流 | P0 | 还原真实聊单谈判界面，含对方正在输入三点跳动指示 | 文 |
| `crumple-toss-away` | 打叉揉纸团抛飞淘汰 | P1 | 错误玩法先打粗红叉再定格揉成纸团抛飞，浮现正解 | 图 + 文 |
| `notification-toast-stack` | 连环消息弹窗堆叠提醒 | P0 | 系统推送横幅从顶部依次弹入把旧提醒下推，营造爆单/警报实感 | 文 |
| `danmu-consensus-stream` | 实感弹幕评论共鸣墙 | P1 | 三轨道弹幕气泡错速飘过，核心高频质疑居停放大并出正面回答 | 文 |
| `live-status-pulse` | 实时系统状态灯巡检条 | P1 | 24 格心跳监控竖条对比稳定全绿通道与频发红灯脆弱链路 | 文 |
| `coupon-checkout-stamp` | 优惠核销支付确认卡 | P0 | 优惠券滑入吸附后实付价滚降，光标点击确认支付变绿成功 | 数 + 文 |
| `voice-waveform-callout` | 声波律动同步重点卡 | P1 | 24 根确定性声波柱随进度起伏，上方原声金句同步涂亮关键词 | 文 |
| `lower-third-id-bar` | 极简质感身份线索角标条 | P0 | 实拍/录屏底幕左下极简双行铭牌，带进出完整伸展收合动画 | 文 |
| `poll-bar-vote` | 观众二选一投票实时涨条 | P0 | 居中投票白卡弹出二选一争议题，双条竞速涨开 18% vs 82% 胜出 | 文 |
| `comment-reply-pin` | 评论区置顶精选与作者回复 | P0 | 高赞质疑评论先弹出，随即滑出带作者置顶红标的回复与自取蓝链 | 文 |
| `warning-modal-confirm` | 系统高危弹窗拦截与取消 | P1 | 高危弹窗光标先探向继续按钮随后急转，点击拦截风险切换安全绿 | 文 |
| `payment-success-ripple` | 收款到账波纹提示卡 | P0 | 翠绿大勾伴随三圈扩散波纹弹出到账金额，同步累加今日入账笔数 | 数 + 文 |
| `battery-drain-meter` | 时间精力电量消耗对比条 | P1 | 左右双电池格同步充放电，人工苦力掉至 12% 红警 vs 自动稳留 92% | 数 + 文 |
| `signal-strength-bars` | 五格信号满格诊断仪 | P1 | 五格阶梯信号灯逐格点亮对比弱信号 1 格脆断 vs 满格 5 格稳态 | 数 + 文 |
| `bookmark-folder-save` | 干货一键收藏归档动效 | P0 | 干货清单卡缩拢飞入底部收藏夹触发弹跳 +1 徽章，提示先存再看 | 互动 |
| `countdown-deadline-banner` | 限时窗口期红利倒计时横幅 | P1 | 斜纹窗口警报框展示红利剩余空间收缩，对比早入 64% vs 晚跟 12% | 数 + 文 |

---

## 二、按口播意图速查（防撞脸选卡）

| 我现在要讲的内容 | 首选卡 | 备选卡（防连续撞脸） |
| :--- | :--- | :--- |
| **抛出惊人核心数字** | `full-bleed-number` | `slot-machine-price` / `split-flap-board` / `strikethrough-price-drop` / `unit-grid-proportion` / `tally-marks-volume` |
| **拆一笔单价/毛利/现金流账** | `waterfall-profit-bridge` | `cashflow-ledger-loop` / `stacked-bar-cost-split` / `receipt-invoice-print` / `tactile-calculator` / `minimal-equation` |
| **拆盘子占比/留存/转化漏斗** | `donut-share-breakdown` | `conversion-dropoff-bars` / `cohort-retention-matrix` / `sankey-flow-split` / `treemap-budget-blocks` / `bullet-target-gauge` |
| **对比 A/B 路线或工具横评 PK** | `feature-matrix-pk` | `leaderboard-podium-pk` / `vs-split-verdict` / `pricing-tier-anchor` / `radar-six-dimension` / `battery-drain-meter` / `signal-strength-bars` |
| **展现拐点爆发或回本/复利差** | `compound-snowball-curve` | `break-even-cross-chart` / `slope-trend-shock` / `bar-chart-race` / `sparkline-kpi-strip` / `scatter-quadrant-bubbles` |
| **揭穿表面报价与隐性成本** | `iceberg-hidden-cost` | `xray-scan-reveal` / `louver-blinds-wipe` / `origami-fold-reveal` / `fluted-glass-reveal` / `depth-blur-rack-shelf` |
| **多窗口/浏览器/终端实操抓包** | `browser-search-zoom` | `multi-window-cascade` / `cli-pipeline-stream` / `order-bubble-stream` / `context-menu-action` / `code-diff-inspector` / `file-tree-reveal` |
| **多工具盘点 / Bento / 3D 展示** | `apple-bento-spotlight` | `macos-dock-magnify` / `tilt-3d-hero-card` / `perspective-stack-deck` / `bento-grid-build` / `dual-beam-bridge` / `holo-prism-badge` |
| **商业闭环 / 泳道交接 / 并行排期** | `flywheel-closed-loop` | `swimlane-role-handoff` / `kanban-stage-flow` / `gantt-parallel-tracks` / `bezier-converge` / `logistics-tracking-timeline` |
| **从长图/词云里筛选核心重点** | `glossy-tag-cloud` | `table-filter-narrow` / `phone-scroll-callout` / `search-dropdown-demo` / `vertical-ticker-facts` |
| **推翻误区/金句定调/印章拍板** | `stamp-verdict-seal` | `kinetic-word-bounce` / `editorial-pull-quote` / `typewriter-error-fix` / `text-rewrite-diff` / `curtain-split-stage` |
| **章节目录过桥与互动/收藏/投票** | `chapter-index-toc` | `poll-bar-vote` / `comment-reply-pin` / `bookmark-folder-save` / `triple-charge-overlay` / `countdown-deadline-banner` |
| **高危拦截/到账波纹/弹幕声波** | `payment-success-ripple` | `warning-modal-confirm` / `notification-toast-stack` / `danmu-consensus-stream` / `live-status-pulse` / `lower-third-id-bar` |
