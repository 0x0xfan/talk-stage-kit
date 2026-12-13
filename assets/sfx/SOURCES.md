# 音效资产版权溯源与动作映射规范（SFX Sources & Action Map）

本目录收录了 `talk-stage-kit` 全库 **31 个定制情境音效预设**（完整列表见 [`manifest.json`](manifest.json)）。全部音频经过统一母带处理，以保证跨卡音量一致、不刺耳、无底噪爆音。

---

## 一、音频工程规格

- **采样规格**：`44,100 Hz` · `16-bit PCM` · Mono 单声道 WAV（同时提供内联 Base64 MP3 离线包 `bank.json` 与 [`../../demos/_lib/sfx.js`](../../demos/_lib/sfx.js)）
- **声学处理**：120Hz 高通滤波（消除低频喷麦与轰鸣）· 自动去除首尾静音 · 2ms 淡入 / 25ms 淡出防爆音 · 峰值归一化
- **混音建议**：叠加真人主口播使用时，建议通过 `props.sfxVolume` 设为 `0.44 ~ 0.74`，避免掩盖语音辅音清晰度

---

## 二、视觉动作 ↔ 音效别名映射表（Action Map）

编写分镜脚本或调用 AI 排卡时，既可直接使用精确预设名，也可使用标准化动作动词（由 [`demos/_lib/sfx.js`](../../demos/_lib/sfx.js) 自动路由）：

| 视觉动作动词（Action） | 路由预设（Preset） | 典型口播与动效使用场景 |
| :--- | :--- | :--- |
| `pop` / `bubble` | `msg_bubble` | 聊天气泡、弹幕、轻标签弹出 |
| `click` | `mouse_click` | 清单勾选、UI 按钮切换、下拉点击 |
| `tick` | `num_tick` | 计数器逐位跳动、刻度递增 |
| `stamp` / `hit` | `stamp_thud` | 印章敲击、红线批注、结论盖章 |
| `heavy` | `heavy_press` | 电影大字重砸、关键数据定锤 |
| `ding` / `ok` | `check_ok` | 任务核验完成、成功反馈、片尾收藏 |
| `chime` | `reveal_chime` | 水晶高亮揭晓、Bento 核心聚焦 |
| `swipe` / `paper_slide` | `paper_rustle` | 档案翻页、便利贴入场、纸张滑出 |
| `tear` | `paper_tear` | 撕纸分屏、旧观念划破反转 |
| `marker_write` / `scribble` | `pen_scribble` | 马克笔涂抹高亮、手绘红圈划重点 |
| `whoosh` | `curtain_whoosh` | 甩镜转场、人物层平滑推拉、大幕拉开 |
| `keyboard` | `key_mech` | 终端指令敲入、逐字打字机 |
| `enter` | `key_enter` | 回车确认提交、命令行执行完成 |
| `coin` | `coin_cash` | 营收/分润/客单到账、盈利对比 |
| `scan` | `scan_laser` | X 光透视扫描、数据行定位追踪 |
| `shutter` | `shutter_snap` | 拍立得拍照、光学光圈锁焦 |
| `rewind` | `tape_rewind` | 磁带倒带钩子、时间回溯开场 |
| `heartbeat` | `heartbeat_pulse` | 风险预警脉搏、危机心电拐点 |

---

## 三、全量 31 预设来源与授权清单

| 预设名 (`name`) | 中文名 | 家族 (`family`) | 时长 (ms) | 来源（Source） | 授权状态 |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `key_mech` | 机械键盘敲击 | 键入打印 | 95 | Mixkit Foley (Single key press in a laptop) | Mixkit Free Sound Effects License（可商用） |
| `key_enter` | 回车确认重键 | 键入打印 | 114 | Mixkit Foley (Hard single key press in a laptop) | Mixkit Free Sound Effects License（可商用） |
| `type_backspace` | 退格删改轻敲 | 键入打印 | 120 | Mixkit Foley (Single key type) | Mixkit Free Sound Effects License（可商用） |
| `receipt_feed` | 热敏出纸/机械翻牌 | 键入打印 | 180 | Mixkit Foley (Retract clock mechanism) | Mixkit Free Sound Effects License（可商用） |
| `num_tick` | 数字跳动微点 | 数字金融 | 57 | Mixkit Foley (Single classic click) | Mixkit Free Sound Effects License（可商用） |
| `reel_stop` | 滚轮急停卡锁 | 数字金融 | 122 | Mixkit Foley (Quick lock sound) | Mixkit Free Sound Effects License（可商用） |
| `coin_cash` | 真币碰撞/到账鸣响 | 数字金融 | 480 | Mixkit Foley (Clinking coins) | Mixkit Free Sound Effects License（可商用） |
| `calc_press` | 计算器物理按键 | 数字金融 | 115 | Mixkit Foley (Light switch sound) | Mixkit Free Sound Effects License（可商用） |
| `msg_bubble` | 温润气泡消息弹出 | 界面交互 | 220 | Mixkit Foley (Water bubble) | Mixkit Free Sound Effects License（可商用） |
| `toast_notify` | 现代轻通知提示 | 界面交互 | 240 | Mixkit Foley (Dry pop up notification alert) | Mixkit Free Sound Effects License（可商用） |
| `mouse_click` | 鼠标点击勾选 | 界面交互 | 84 | Mixkit Foley (Modern click box check) | Mixkit Free Sound Effects License（可商用） |
| `check_ok` | 柔和完成确认音 | 界面交互 | 280 | Mixkit Foley (Click melodic tone) | Mixkit Free Sound Effects License（可商用） |
| `reveal_chime` | 水晶通透高光揭晓 | 界面交互 | 520 | Mixkit Foley (Crystal chime) | Mixkit Free Sound Effects License（可商用） |
| `stamp_thud` | 实体印章/订书重砸 | 重击警报 | 159 | Mixkit Foley (Stapling paper) | Mixkit Free Sound Effects License（可商用） |
| `heavy_press` | 电影沉重落定重击 | 重击警报 | 360 | Mixkit Foley (Impact of a blow) | Mixkit Free Sound Effects License（可商用） |
| `heartbeat_pulse` | 真实心电脉搏跳动 | 重击警报 | 380 | Mixkit Foley (Human single heart beat) | Mixkit Free Sound Effects License（可商用） |
| `alert_warn` | 温润双脉冲警示 | 重击警报 | 280 | 44.1kHz procedural warm pulse (原创合成) | MIT（本库原创合成） |
| `spark_zap` | 金属电弧熔断瞬态 | 重击警报 | 320 | Mixkit Foley (Small metallic sci fi drop) | Mixkit Free Sound Effects License（可商用） |
| `glass_shatter` | 晶裂爆发反转揭幕 | 重击警报 | 420 | Mixkit Foley (Magic sparkle poof hit) | Mixkit Free Sound Effects License（可商用） |
| `scan_laser` | X光/数据扫描仪 | 科技扫描 | 520 | Mixkit Foley (Data scaner) | Mixkit Free Sound Effects License（可商用） |
| `radar_ping` | 温润雷达声呐回响 | 科技扫描 | 460 | Mixkit Foley (Water sci fi bleep) | Mixkit Free Sound Effects License（可商用） |
| `data_flow` | 科技滑流脉冲 | 科技扫描 | 420 | Mixkit Foley (Technology transition slide) | Mixkit Free Sound Effects License（可商用） |
| `meter_rise` | 科技上扬蓄能提示 | 科技扫描 | 480 | Mixkit Foley (Cybernetic technology affirmation) | Mixkit Free Sound Effects License（可商用） |
| `paper_rustle` | 真实纸页翻动抽出 | 纸媒机械 | 251 | Mixkit Foley (Page turn single) | Mixkit Free Sound Effects License（可商用） |
| `paper_tear` | 锐利锯齿撕纸声 | 纸媒机械 | 260 | Mixkit Foley (Paper quick slice) | Mixkit Free Sound Effects License（可商用） |
| `pen_scribble` | 马克笔/粉笔运笔摩擦 | 纸媒机械 | 260 | Mixkit Foley (Chalk line sound) | Mixkit Free Sound Effects License（可商用） |
| `gear_ratchet` | 金属齿轮棘轮卡锁 | 纸媒机械 | 280 | Mixkit Foley (Gear metallic lock sound) | Mixkit Free Sound Effects License（可商用） |
| `shutter_snap` | 机械快门/光圈咔嚓 | 电影光学 | 140 | Mixkit Foley (Quick switch click) | Mixkit Free Sound Effects License（可商用） |
| `tape_rewind` | 胶片/磁带倒带声 | 电影光学 | 580 | Mixkit Foley (Fast tape rewind cinematic transition) | Mixkit Free Sound Effects License（可商用） |
| `tv_poweroff` | 电子锁断/CRT关机 | 电影光学 | 360 | Mixkit Foley (Computer digital lock) | Mixkit Free Sound Effects License（可商用） |
| `curtain_whoosh` | 干脆电影风切/甩镜 | 电影光学 | 240 | Mixkit Foley (Fast transitions swoosh) | Mixkit Free Sound Effects License（可商用） |

---

## 四、CC0 拓展推荐来源（按需扩库）

1. **Kenney Interface Sounds（CC0）**：极度一致的 UI 点击、弹出、切换、确认音，适合界面交互扩展。
2. **Freesound（严格筛选 `license:"Creative Commons 0"`）**：检索 `marker`、`pencil`、`paper`、`stamp`、`tape`、`crumple` 获取实录白板纸媒拟音，下载后经本仓库 `scripts/build-sfx.mjs` 规范导入。
