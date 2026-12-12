import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export const meta = {
  width: 960,
  height: 540,
  fps: 30,
  durationInFrames: 126,
};

export type TerminalLogLine = {
  tag: string;
  text: string;
  tone?: 'info' | 'ok' | 'accent';
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_LOGS: TerminalLogLine[] = [
  { tag: '[1/3]', text: '已拉取待处理订单队列：120 条记录', tone: 'info' },
  { tag: '[2/3]', text: '正在校验核销凭证并自动回填流水...', tone: 'info' },
  { tag: '[OK]', text: '全部 120 单校验通过 · 0 异常拦截', tone: 'ok' },
  { tag: '[DONE]', text: '执行完毕：累计耗时 3.4s（节省人工 2.5 小时）', tone: 'accent' },
];

export const CONFIG = {
  title: '一条命令跑完原本两小时的人工活',
  prompt: '~/workspace $',
  command: 'node run-batch.mjs --orders 120 --auto-verify',
  logs: DEFAULT_LOGS,
  summaryBadge: '全流程 3.4 秒跑完 · 准确率 100%',
  background: '#090D16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function TerminalCommandTrace(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const logs = (cfg.logs.length >= 2 ? cfg.logs : DEFAULT_LOGS).slice(0, 5);

  const winPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 155 },
  });

  const chars = Array.from(cfg.command);
  const typedLen = Math.floor(
    interpolate(frame, [12, 46], [0, chars.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  );
  const visibleCmd = chars.slice(0, typedLen).join('');
  const cursorVisible = frame >= 10 && frame < 52 && frame % 14 < 8;

  const badgePop = spring({
    frame: Math.max(0, frame - 88),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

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
          background: 'radial-gradient(ellipse 85% 75% at 50% 42%, #131D31 0%, #070A12 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 84,
            left: 160,
            right: 160,
            fontSize: 58,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: winPop,
            transform: `translateY(${(1 - winPop) * 18}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Terminal Window */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            right: 160,
            top: 205,
            height: 580,
            borderRadius: 24,
            background: '#0D131F',
            border: '1.5px solid rgba(56, 189, 248, 0.28)',
            boxShadow: '0 28px 80px rgba(0, 0, 0, 0.62)',
            overflow: 'hidden',
            opacity: winPop,
            transform: `scale(${0.94 + 0.06 * winPop})`,
          }}
        >
          {/* Title Bar */}
          <div
            style={{
              height: 68,
              background: '#161F33',
              borderBottom: '1px solid rgba(148, 163, 184, 0.14)',
              display: 'flex',
              alignItems: 'center',
              padding: '0 30px',
              gap: 12,
            }}
          >
            <span style={{ width: 16, height: 16, borderRadius: '50%', background: '#EF4444' }} />
            <span style={{ width: 16, height: 16, borderRadius: '50%', background: '#F59E0B' }} />
            <span style={{ width: 16, height: 16, borderRadius: '50%', background: '#10B981' }} />
            <span
              style={{
                marginLeft: 20,
                fontFamily: cfg.monoFontFamily,
                fontSize: 22,
                fontWeight: 700,
                color: '#94A3B8',
              }}
            >
              automation-runner — zsh
            </span>
          </div>

          {/* Terminal Body */}
          <div style={{ padding: '40px 48px', display: 'flex', flexDirection: 'column', gap: 26 }}>
            {/* Prompt + Command */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 32,
                  fontWeight: 800,
                  color: '#34D399',
                }}
              >
                {cfg.prompt}
              </span>
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 32,
                  fontWeight: 700,
                  color: '#F8FAFC',
                }}
              >
                {visibleCmd}
                {cursorVisible ? (
                  <span
                    style={{
                      display: 'inline-block',
                      width: 16,
                      height: 34,
                      background: '#FACC15',
                      verticalAlign: 'middle',
                      marginLeft: 6,
                    }}
                  />
                ) : null}
              </span>
            </div>

            {/* Output Logs */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22, marginTop: 10 }}>
              {logs.map((lg, idx) => {
                const start = 50 + idx * 10;
                const lp = spring({
                  frame: Math.max(0, frame - start),
                  fps,
                  config: { damping: 18, stiffness: 180 },
                });
                const tagColor =
                  lg.tone === 'ok'
                    ? '#34D399'
                    : lg.tone === 'accent'
                      ? '#FACC15'
                      : '#38BDF8';
                const textColor = lg.tone === 'accent' ? '#FEF08A' : '#CBD5E1';

                return (
                  <div
                    key={`tl-${idx}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 18,
                      opacity: lp,
                      transform: `translateX(${(1 - lp) * 16}px)`,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: cfg.monoFontFamily,
                        fontSize: 28,
                        fontWeight: 900,
                        color: tagColor,
                        minWidth: 112,
                      }}
                    >
                      {lg.tag}
                    </span>
                    <span
                      style={{
                        fontSize: 30,
                        fontWeight: lg.tone === 'accent' ? 900 : 600,
                        color: textColor,
                      }}
                    >
                      {lg.text}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Verdict Pill */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            right: 160,
            top: 822,
            height: 108,
            borderRadius: 20,
            background: 'linear-gradient(90deg, #065F46 0%, #047857 100%)',
            border: '2.5px solid #34D399',
            boxShadow: '0 20px 50px rgba(16, 185, 129, 0.28)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 40,
            fontWeight: 900,
            color: '#FFFFFF',
            opacity: badgePop,
            transform: `translateY(${(1 - badgePop) * 16}px)`,
          }}
        >
          {cfg.summaryBadge}
        </div>
      </div>
    </AbsoluteFill>
  );
}
