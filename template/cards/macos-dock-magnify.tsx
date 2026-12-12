import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 135,
};

export type DockTool = {
  abbr: string;
  name: string;
  role: string;
  metric: string;
  note: string;
  color: string;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_TOOLS: DockTool[] = [
  {
    abbr: 'SPY',
    name: '选品词根雷达',
    role: '抓取长尾蓝海词',
    metric: '5 分钟出表',
    note: '自动剔除红海高竞争大词，只留转化高的精准长尾需求',
    color: '#38BDF8',
  },
  {
    abbr: 'AI',
    name: '智能话术助手',
    role: '自动生成高转化文案',
    metric: '点击 +42%',
    note: '针对不同买家痛点生成 3 套首屏钩子，无需人工瞎猜',
    color: '#A78BFA',
  },
  {
    abbr: 'PRC',
    name: '动态毛利计算器',
    role: '实时比对上游底价',
    metric: '保底 45% 利',
    note: '自动扣除通道与技术费，低于安全毛利线直接预警',
    color: '#FBBF24',
  },
  {
    abbr: 'BOT',
    name: 'API 自动履约引擎',
    role: '24 小时无人值守发码',
    metric: '1.8 秒交付',
    note: '核心王牌工具：买家付款瞬间自动回调核销并回执，零人工盯盘',
    color: '#10B981',
  },
  {
    abbr: 'LED',
    name: '云端对账台账',
    role: '每日流水自动归档',
    metric: '0 漏算',
    note: '每笔收入成本纯利自动落账，月底不用对着表格对半天',
    color: '#F472B6',
  },
  {
    abbr: 'CRM',
    name: '老客复购提醒器',
    role: '到期前自动续费触达',
    metric: '复购 52%',
    note: '在会员到期前 3 天温和提醒续费，把一锤子变成长期现金流',
    color: '#FB923C',
  },
];

export const CONFIG = {
  title: '整套自动化流水线，核心就靠这 6 个效率工具',
  tools: DEFAULT_TOOLS,
  targetIdx: 3,
  background: '#080D18',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function MacosDockMagnify(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const tools = (cfg.tools.length >= 5 ? cfg.tools : DEFAULT_TOOLS).slice(0, 6);

  const titlePop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const dockPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 15, stiffness: 165 },
  });

  // Sweeping dock hover index: 0 -> 5 -> targetIdx (3)
  const sweepVal =
    frame < 64
      ? interpolate(frame, [18, 64], [0, tools.length - 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.cubic),
        })
      : interpolate(frame, [64, 84], [tools.length - 1, cfg.targetIdx], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.cubic),
        });

  const activeIdx = Math.max(0, Math.min(tools.length - 1, Math.round(sweepVal)));
  const activeTool = tools[activeIdx];
  const isLocked = frame >= 82;

  const lockPhase = interpolate(frame, [80, 96], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const iconBase = 138;
  const iconGap = 42;
  const dockContentW = tools.length * iconBase + (tools.length - 1) * iconGap;
  const dockStartX = (1920 - dockContentW) / 2;
  const dockTop = 766;

  return (
    <AbsoluteFill style={{ background: cfg.background, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 1920,
          height: 1080,
          marginLeft: -960,
          marginTop: -540,
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
          background:
            'radial-gradient(ellipse 80% 70% at 50% 45%, #16223A 0%, #080D18 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 120,
            right: 120,
            textAlign: 'center',
            fontSize: 54,
            fontWeight: 900,
            color: '#F8FAFC',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Center active tool spotlight card */}
        <div
          style={{
            position: 'absolute',
            left: 330,
            top: 230,
            width: 1260,
            height: 410,
            borderRadius: 30,
            background:
              'linear-gradient(155deg, rgba(30,41,59,0.86) 0%, rgba(15,23,42,0.96) 100%)',
            border: `2.5px solid ${activeTool.color}${isLocked ? 'EE' : '77'}`,
            boxShadow: `0 26px 70px rgba(0,0,0,0.5), 0 0 ${24 + lockPhase * 32}px ${activeTool.color}33`,
            padding: '44px 52px',
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 48,
            opacity: dockPop,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 36, flex: 1 }}>
            <div
              style={{
                width: 152,
                height: 152,
                borderRadius: 34,
                background: `linear-gradient(145deg, ${activeTool.color}, ${activeTool.color}99)`,
                boxShadow: `0 18px 42px ${activeTool.color}44`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: cfg.monoFontFamily,
                fontSize: 44,
                fontWeight: 900,
                color: '#0B1120',
                flexShrink: 0,
              }}
            >
              {activeTool.abbr}
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span
                  style={{
                    padding: '5px 16px',
                    borderRadius: 999,
                    background: `${activeTool.color}22`,
                    color: activeTool.color,
                    fontSize: 20,
                    fontWeight: 900,
                  }}
                >
                  {isLocked ? '★ 最核心引擎' : `工具 0${activeIdx + 1}`}
                </span>
                <span style={{ fontSize: 24, fontWeight: 700, color: '#94A3B8' }}>
                  {activeTool.role}
                </span>
              </div>

              <div
                style={{
                  fontSize: 48,
                  fontWeight: 900,
                  color: '#F8FAFC',
                  marginTop: 12,
                }}
              >
                {activeTool.name}
              </div>
              <div
                style={{
                  fontSize: 25,
                  fontWeight: 600,
                  color: '#CBD5E1',
                  marginTop: 12,
                  lineHeight: 1.45,
                }}
              >
                {activeTool.note}
              </div>
            </div>
          </div>

          <div
            style={{
              textAlign: 'right',
              paddingLeft: 36,
              borderLeft: '1.5px solid rgba(148,163,184,0.2)',
              flexShrink: 0,
            }}
          >
            <div style={{ fontSize: 21, fontWeight: 700, color: '#94A3B8' }}>
              实测效率增益
            </div>
            <div
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 54,
                fontWeight: 900,
                color: activeTool.color,
                marginTop: 10,
              }}
            >
              {activeTool.metric}
            </div>
          </div>
        </div>

        {/* Frosted glass macOS Dock tray (no overflow:hidden so icons lift cleanly) */}
        <div
          style={{
            position: 'absolute',
            left: dockStartX - 64,
            top: dockTop + 26,
            width: dockContentW + 128,
            height: 164,
            borderRadius: 36,
            background: 'rgba(30, 41, 59, 0.58)',
            border: '1.5px solid rgba(255, 255, 255, 0.16)',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
            opacity: dockPop,
            transform: `translateY(${(1 - dockPop) * 32}px)`,
          }}
        />

        {/* 6 Dock icons with Gaussian wave magnification */}
        {tools.map((tl, idx) => {
          const dist = Math.abs(sweepVal - idx);
          const wave = Math.exp(-(dist * dist) / 0.9);
          const mag = 1 + wave * 0.44;
          const liftY = -wave * 34;
          const cx = dockStartX + idx * (iconBase + iconGap) + iconBase / 2;
          const isAct = idx === activeIdx;

          return (
            <React.Fragment key={`dk-${idx}`}>
              <div
                style={{
                  position: 'absolute',
                  left: cx - iconBase / 2,
                  top: dockTop,
                  width: iconBase,
                  height: iconBase,
                  borderRadius: 30,
                  background: `linear-gradient(145deg, ${tl.color}, ${tl.color}AA)`,
                  border: isAct
                    ? '3px solid #FFFFFF'
                    : '1.5px solid rgba(255,255,255,0.28)',
                  boxShadow: isAct
                    ? `0 20px 44px ${tl.color}66`
                    : '0 10px 24px rgba(0,0,0,0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 34,
                  fontWeight: 900,
                  color: '#0B1120',
                  opacity: dockPop,
                  transform: `translateY(${(1 - dockPop) * 32 + liftY}px) scale(${mag})`,
                  zIndex: isAct ? 15 : 5,
                }}
              >
                {tl.abbr}
              </div>

              {/* Active indicator dot below icon */}
              <div
                style={{
                  position: 'absolute',
                  left: cx - 5,
                  top: dockTop + 162,
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: isAct ? tl.color : 'rgba(148,163,184,0.35)',
                  opacity: dockPop,
                }}
              />
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
