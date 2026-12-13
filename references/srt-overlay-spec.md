# Phase 2 工程规划：SRT 字幕驱动排卡与透明动效层直出剪映协议

> 本规范沉淀了「字幕解析 → AI 自动编排 → 风格偏好沉淀 → Alpha 透明叠层直出剪映」的标准化接口（核心 TS 类型见 [`template/motion-systems/srt-parser.ts`](../template/motion-systems/srt-parser.ts)），供后续连接本地编辑器与 FFmpeg 渲染管线使用。

---

## 一、核心痛点与工作流

传统全片重压会破坏口播人像真机实拍的清晰度与色准。**透明动效工作台模式**只输出带 Alpha 通道（透明底）的舞台动效层 + 音效轨，原片人物在剪映中一帧不重压：

1. **输入 `.srt` 字幕**：通过 `parseSrt(raw)` 与 `expandCueToWordTokens(cue, fps, keywords)` 生成严格帧级对齐的时间表。
2. **AI 导演排卡（输出 `OverlayPlan` JSON）**：
   - 自动给 `3~6` 秒的语义拍分配 `cardSlug`（选自 200 张动效卡）；
   - 在段间交界处分配 `carryId`（选自 10 套衔接原语）；
   - 全局锁定 1 套 `skinId`（12 套皮肤之一）与 `subtitleStyleId`（12 套动态字幕之一）；
   - 默认设 `alphaBackground: true`（隐藏纯色底床，仅渲染半透明/实心卡片主体、图形与底条字幕）。
3. **透明通道渲染参数（FFmpeg / Remotion）**：
   - **Mac / Windows 剪映专业版首选（ProRes 4444 MOV）**：
     `npx remotion render StageOverlay out.mov --codec=prores --prores-profile=4444 --image-format=png --pixel-format=yuva444p10le`
   - **轻量跨平台透明 WebM（VP9 + Alpha）**：
     `npx remotion render StageOverlay out.webm --codec=vp9 --image-format=png --pixel-format=yuva420p`
4. **偏好记忆 Schema（Preference Memory）**：
   - 记录编导常用的：默认皮肤（如 `S01` / `S12`）、高频首选 `cardSlug`、静音与否及 `sfxVolume`（推荐 `0.56`）、字幕避让安全区高度（横屏 `bottom: 48px` / 竖屏 `bottom: 360px`）。
