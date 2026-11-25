<div align="center">

<img src="assets/logo.svg" alt="talk-stage-kit logo" width="128" />

<h1>talk-stage-kit</h1>

[![Gallery](https://img.shields.io/badge/Gallery-28%20%E5%BC%A0%E5%AE%9E%E6%88%98%E5%8A%A8%E6%95%88%E5%8D%A1-2563EB)](#-%E5%BF%AB%E9%80%9F%E9%A2%84%E8%A7%88)
[![Remotion](https://img.shields.io/badge/Remotion-TSX%20%E5%8D%95%E6%96%87%E4%BB%B6%E5%8F%AF%E5%A4%8D%E5%88%B6-18181B)](template/cards/)
[![Mode A](https://img.shields.io/badge/%E7%94%BB%E9%9D%A2%E4%B8%B0%E5%AF%8C%E5%BA%A6-%E6%A8%A1%E5%BC%8F%20A%2080%2F20-D9481E)](references/visual-variety-playbook.md)
[![License](https://img.shields.io/badge/License-MIT-15803D)](LICENSE)

**面向口播与商业拆解视频的舞台组件库 & Agent Skill**  
**28 张实战动效配方卡 · 模式 A 防撞脸机制 · 词级「开口即亮」锚点 · 离线交互画廊 + 自包含 Remotion TSX**

</div>

---

**talk-stage-kit** 是一套由 **圣矾 (Shengfan)** 在高频知识科普与商业拆解长视频实战中沉淀出的开源视觉组件库与 AI Agent 制作方法论，设计理念对标 [video-talkcraft](https://github.com/Vincentwei1021/video-talkcraft)。

它解决的不是「做一个炫酷片头」，而是中长口播视频最致命的三个工程痛点：
1. **怎么摆脱全片套同一个横排三箭头的 PPT 感？** → 内置「模式 A」画面丰富度体系（80% 按口播语义防撞脸轮换 + 20% 每期新造 1~2 个题材专属视觉道具反哺入库）。
2. **怎么让画面动效不慢半拍？** → 词级锚点规范（`WordAnchor` 强制绑定前半句前 4 字实词，开口即亮，杜绝念完大半句卡片还发灰）。
3. **怎么让团队和 AI 助手零门槛参考与复用？** → 每张卡同时提供 **离线可播 HTML 演示**（双击 `gallery/index.html` 即可看效果）+ **单文件自包含 Remotion TSX 源码**（只依赖 `react` 与 `remotion`，复制即用）+ **配方说明书**（适用场景、参数表、已知坑）。

---

## ✨ 核心特性

- **28 张高频实战动效配方卡（6 大类）**
  - **逻辑版式（6）**：递进漏斗三层级、红绿路线二选一、三列敲章优势墙、左论断右三行点亮、三步动作链路流、十字四象限聚焦诊断
  - **数据算账（5）**：暖纸无框对照算式、拟真物理按键计算器、动态物理天平杠杆、斜带冲击全屏巨字、双栏滚轮柱状对比
  - **证据推拉（6）**：左大字右单窗推拉、相纸荧光水彩对撞、双手机左右硬对比、竖滑视窗牵引标注、实体光学放大镜巡检、词表荧光提取公式
  - **空间光学（4）**：3D 透视平面舞台、多层空间景深视差、斜刀双幕光学切景、无停顿甩镜推进
  - **标题标注（4）**：极简留白章节切屏、编辑部遮罩破土标题、手绘圈选与下划线标注、无框动态字幕四式
  - **警示互动（3）**：黄黑警戒红线清单、居中柔焦三连互动卡、大主角节拍串讲台
- **双设计语言体系（浅色编辑部零卡片 + 暗房光学物理）**
  - **浅色编辑部流（Light Editorial）**：浅雾银网格底床 `#EEF2F7` + 去边框裸字排版 + 实图单窗口连续推拉 + 荧光黄水彩涂抹，适合 PC/电视大屏高密度信息拆解。
  - **暗房光学流（Darkroom Cinema）**：微颗粒暗角 + 3D 透视平面 + 金属光学放大镜 + 斜切光刃转场，适合强情绪、强视觉冲击的商业观察与开场钩子。
- **零构建离线交互画廊（`gallery/index.html`）**
  - 支持直接双击本地 HTML（`file://` 协议零跨域报错）或一键部署到 GitHub Pages。
  - 按 6 大分类 / 关键词检索、实时调节倍速、开关轻拟音（WebAudio 合成，零外部音频依赖）、一键查看并复制对应 Remotion TSX 源码。
- **即插即用的 AI Agent Skill（`SKILL.md`）**
  - 可直接交给 Claude Code / Codex / Antigravity / Cursor 读取，让 AI 按语义选卡、绑词级锚点、防连用撞脸、输出单文件 TSX。

---

## 🚀 快速预览

### 方式一：本地零依赖直接打开画廊

1. 下载或克隆本仓库：
   ```bash
   git clone https://github.com/0x0xfan/talk-stage-kit.git
   cd talk-stage-kit
   ```
2. **直接用浏览器打开** [`gallery/index.html`](gallery/index.html)（无需 `npm install`，无需启动服务器，`file://` 下全部 28 个动效交互演示离线即播）。

### 方式二：在本地 HTTP 服务预览（或部署 GitHub Pages）

```bash
npx serve .
# 浏览器打开 http://localhost:3000/gallery/
```

仓库根目录已提供 [`index.html`](index.html) 自动跳转至 `gallery/index.html`，推送到 GitHub 并开启 Pages（Branch `main` / `/ (root)`）即可直接作为在线动效画廊访问。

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
├── README.md                         # 本说明文档
├── SKILL.md                          # AI Agent 入口：六步防撞脸分镜与造件规范
├── LICENSE                           # MIT License（圣矾 Shengfan）
├── package.json                      # build:gallery / verify / typecheck 脚本
├── tsconfig.json                     # Remotion TSX 严格类型检查配置
├── assets/
│   └── logo.svg                      # 项目矢量标识
├── references/
│   ├── taxonomy.md                   # 6 大类 28 张卡总索引（含语义与输入映射）
│   ├── visual-variety-playbook.md    # 「模式 A」80/20 画面丰富度与词级锚点手册
│   ├── design-language.md            # 双视觉语言令牌、安全区与中性卡蒙皮契约
│   ├── demo-spec.md                  # 配方卡 / TSX / HTML Demo 编写与校验规范
│   └── cards/                        # 28 份配方卡 Markdown（意图、参数表、已知坑）
├── template/
│   ├── cards/                        # 28 份单文件自包含 Remotion TSX（复制即用）
│   ├── motion-systems/               # 词级锚点、3D 透视/放大镜/光刃物理算子、甩镜过渡
│   └── components/                   # 底部字幕条、四式无框动态字幕、顶部章节进度条
├── demos/
│   ├── _lib/                         # 离线演示外壳（demo-shell.css/js + WebAudio sfx.js）
│   └── <slug>/index.html             # 28 个可离线独立播放的 16:9 HTML/CSS/SVG 演示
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
不需要改任何内部路径！`template/cards/` 下所有 28 个 TSX 文件均只 `import` 了 `"react"` 和 `"remotion"`，内置了演示用的 SVG 占位图与模拟数据，复制单个文件到你的 Remotion 工程即可跑通，随后替换顶部 `CONFIG` 常量与真实图片路径即可。

---

## 🙏 致谢与开源署名

- **开源整理与实战沉淀**：**圣矾 (Shengfan)**
- **方法论与画廊形态灵感致敬**：[Vincentwei1021/video-talkcraft](https://github.com/Vincentwei1021/video-talkcraft) · [Remotion](https://www.remotion.dev/)

如果这个组件库帮你少踩了几个“PPT 感视频”的坑，欢迎点一个 Star ⭐，也欢迎提 PR 贡献更多高表现力的口播舞台卡片！
