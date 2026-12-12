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
  durationInFrames: 132,
};

export type DossierRow = {
  label: string;
  value: string;
  highlight?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  folderLabel: '内部核查档案 · 编号 XJ-204',
  docTitle: '真实履约成本结构拆解单',
  rows: [
    { label: '对外公开引流报价', value: '¥99.00 / 单' },
    { label: '实际源头拿货底价', value: '¥14.20 / 单' },
    { label: '隐性高毛利后端留存', value: '74.5% 净利', highlight: true },
  ] as DossierRow[],
  stampText: '实盘核实',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function ManilaDossierPull(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const envIn = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const pullP = interpolate(frame, [26, 62], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const hlP = interpolate(frame, [66, 86], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const stampPop = spring({
    frame: Math.max(0, frame - 84),
    fps,
    config: { damping: 12, stiffness: 260 },
  });

  const envY = interpolate(pullP, [0, 1], [320, 600]) + (1 - envIn) * 180;
  const docY = interpolate(pullP, [0, 1], [420, 92]) + (1 - envIn) * 180;

  return (
    <AbsoluteFill style={{ background: '#16241E', overflow: 'hidden' }}>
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
            'radial-gradient(ellipse at 50% 35%, #23382F 0%, #13201A 72%, #0C1511 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        {/* Subtle cutting-mat grid */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.09,
            backgroundImage:
              'linear-gradient(#A7F3D0 1px, transparent 1px), linear-gradient(90deg, #A7F3D0 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        {/* Back flap of manila folder */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: envY - 90,
            width: 1060,
            height: 220,
            marginLeft: -530,
            background: '#C49558',
            borderRadius: '20px 20px 0 0',
            boxShadow: '0 -6px 24px rgba(0,0,0,0.35)',
            opacity: envIn,
          }}
        />

        {/* Extracted classified document */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: docY,
            width: 960,
            height: 620,
            marginLeft: -480,
            background: '#FBFBF7',
            borderRadius: 10,
            border: '2px solid #D6D3CD',
            boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
            padding: '54px 68px',
            boxSizing: 'border-box',
            opacity: envIn,
          }}
        >
          {/* Paper ruled lines */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: 0.25,
              backgroundImage: 'linear-gradient(transparent 39px, #93C5FD 40px)',
              backgroundSize: '100% 40px',
              pointerEvents: 'none',
            }}
          />

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '4px solid #1E293B',
              paddingBottom: 20,
              marginBottom: 34,
              position: 'relative',
            }}
          >
            <div style={{ fontSize: 42, fontWeight: 900, color: '#0F172A' }}>
              {cfg.docTitle}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 24, position: 'relative' }}>
            {cfg.rows.slice(0, 3).map((row, idx) => (
              <div
                key={idx}
                style={{
                  position: 'relative',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '22px 26px',
                  borderRadius: 10,
                  background: row.highlight ? 'transparent' : 'rgba(241, 245, 249, 0.85)',
                  border: row.highlight ? '3px solid #DC2626' : '1px solid #CBD5E1',
                  overflow: 'hidden',
                }}
              >
                {row.highlight && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: `${hlP * 100}%`,
                      background: 'rgba(254, 240, 138, 0.85)',
                      zIndex: 0,
                    }}
                  />
                )}
                <span
                  style={{
                    fontSize: 30,
                    fontWeight: 800,
                    color: '#1E293B',
                    position: 'relative',
                    zIndex: 1,
                  }}
                >
                  {row.label}
                </span>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 38,
                    fontWeight: 900,
                    color: row.highlight ? '#B91C1C' : '#0F172A',
                    position: 'relative',
                    zIndex: 1,
                  }}
                >
                  {row.value}
                </span>
              </div>
            ))}
          </div>

          {/* Red verification stamp */}
          <div
            style={{
              position: 'absolute',
              right: 66,
              top: 38,
              padding: '8px 26px',
              border: '5px solid #DC2626',
              borderRadius: 10,
              color: '#DC2626',
              fontSize: 32,
              fontWeight: 900,
              letterSpacing: '0.08em',
              background: 'rgba(254, 226, 226, 0.25)',
              transform: `rotate(-8deg) scale(${1.4 - stampPop * 0.4})`,
              opacity: stampPop,
              zIndex: 4,
            }}
          >
            {cfg.stampText}
          </div>
        </div>

        {/* Front pocket of manila folder */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: envY,
            width: 1060,
            height: 540,
            marginLeft: -530,
            background: 'linear-gradient(180deg, #E2B679 0%, #CFA05E 100%)',
            borderTop: '4px solid #F1CF9B',
            borderRadius: '0 0 20px 20px',
            boxShadow: '0 -14px 38px rgba(0,0,0,0.42)',
            padding: '54px 64px',
            boxSizing: 'border-box',
            opacity: envIn,
            zIndex: 5,
          }}
        >
          {/* Red string & clasp button */}
          <div
            style={{
              position: 'absolute',
              top: 26,
              left: '50%',
              marginLeft: -22,
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: 'radial-gradient(circle at 35% 35%, #FCA5A5 0%, #B91C1C 80%)',
              border: '4px solid #FDE68A',
              boxShadow: '0 4px 10px rgba(0,0,0,0.3)',
            }}
          />
          <div
            style={{
              marginTop: 58,
              padding: '20px 30px',
              border: '3px dashed rgba(92, 57, 22, 0.45)',
              borderRadius: 10,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span
              style={{
                fontSize: 32,
                fontWeight: 900,
                color: '#432810',
                letterSpacing: '0.04em',
              }}
            >
              {cfg.folderLabel}
            </span>
            <span
              style={{
                fontFamily: cfg.monoFontFamily,
                fontSize: 22,
                fontWeight: 800,
                color: '#7C4D1E',
              }}
            >
              CONFIDENTIAL
            </span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
}
