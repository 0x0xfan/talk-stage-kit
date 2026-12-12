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
  durationInFrames: 126,
};

export type ReceiptRow = {
  name: string;
  amount: string;
  isDeduction?: boolean;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

const DEFAULT_ROWS: ReceiptRow[] = [
  { name: '客户实付订单金额', amount: '¥59.90' },
  { name: '源头接口结算成本', amount: '-¥11.80', isDeduction: true },
  { name: '平台技术服务费', amount: '-¥3.50', isDeduction: true },
  { name: '云端自动履约分摊', amount: '-¥2.00', isDeduction: true },
];

export const CONFIG = {
  headline: '把每一分成本扒干净，实收多少一目了然',
  subHeadline: '每一笔数字都经得起逐行打票核对，不靠模糊估算画饼',
  receiptTitle: '自动化订单结算凭据',
  orderNo: 'NO.2026-0894',
  rows: DEFAULT_ROWS,
  totalLabel: '单笔实收纯利',
  totalValue: '¥42.60',
  stampText: '已核验结算',
  accentColor: '#D9481E',
  background: '#0F172A',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,
};

export default function ReceiptInvoicePrint(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const rows = (cfg.rows.length >= 3 ? cfg.rows : DEFAULT_ROWS).slice(0, 5);

  const leftPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 150 },
  });

  const feedP = interpolate(frame, [10, 74], [0.14, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const stampPop = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 10, stiffness: 220, mass: 0.7 },
  });

  const ticketW = 680;
  const fullTicketH = 740;
  const visibleH = fullTicketH * feedP;

  // Zigzag sawtooth points for bottom edge
  const teethCount = 24;
  const toothW = ticketW / teethCount;
  const sawPath = Array.from({ length: teethCount + 1 })
    .map((_, i) => `${i === 0 ? 'M' : 'L'} ${(i * toothW).toFixed(1)} ${i % 2 === 0 ? 0 : 14}`)
    .join(' ');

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
          background: 'radial-gradient(ellipse 85% 75% at 65% 45%, #1E293B 0%, #090D16 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Left Editorial Column */}
        <div
          style={{
            position: 'absolute',
            left: 140,
            top: 260,
            width: 720,
            opacity: leftPop,
            transform: `translateY(${(1 - leftPop) * 20}px)`,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '8px 22px',
              borderRadius: 999,
              background: 'rgba(250, 204, 21, 0.14)',
              border: '1.5px solid rgba(250, 204, 21, 0.45)',
              color: '#FACC15',
              fontSize: 26,
              fontWeight: 900,
              marginBottom: 28,
            }}
          >
            逐笔透明核账
          </div>
          <div
            style={{
              fontSize: 64,
              fontWeight: 900,
              color: '#F8FAFC',
              lineHeight: 1.24,
            }}
          >
            {cfg.headline}
          </div>
          <div
            style={{
              fontSize: 32,
              fontWeight: 600,
              color: '#94A3B8',
              marginTop: 28,
              lineHeight: 1.5,
            }}
          >
            {cfg.subHeadline}
          </div>
        </div>

        {/* Printer Slot Lip */}
        <div
          style={{
            position: 'absolute',
            left: 1030,
            top: 120,
            width: 740,
            height: 28,
            borderRadius: 14,
            background: 'linear-gradient(180deg, #334155 0%, #0F172A 100%)',
            border: '2px solid rgba(148, 163, 184, 0.35)',
            boxShadow: '0 14px 30px rgba(0, 0, 0, 0.6)',
            zIndex: 20,
          }}
        />

        {/* Clip Viewport Below Slot */}
        <div
          style={{
            position: 'absolute',
            left: 1060,
            top: 134,
            width: ticketW,
            height: visibleH + 24,
            overflow: 'hidden',
            zIndex: 10,
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              bottom: 14,
              width: ticketW,
              height: fullTicketH,
              background: '#FAF8F2',
              color: '#18181B',
              padding: '46px 48px',
              boxSizing: 'border-box',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.48)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  borderBottom: '3px dashed #CBD5E1',
                  paddingBottom: 24,
                }}
              >
                <span style={{ fontSize: 36, fontWeight: 900 }}>{cfg.receiptTitle}</span>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 24,
                    fontWeight: 700,
                    color: '#64748B',
                  }}
                >
                  {cfg.orderNo}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 24,
                  marginTop: 32,
                }}
              >
                {rows.map((r, idx) => {
                  const rowPop = spring({
                    frame: Math.max(0, frame - (18 + idx * 11)),
                    fps,
                    config: { damping: 18, stiffness: 170 },
                  });
                  return (
                    <div
                      key={`rc-${idx}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        opacity: rowPop,
                        transform: `translateY(${(1 - rowPop) * 10}px)`,
                      }}
                    >
                      <span style={{ fontSize: 30, fontWeight: 700, color: '#334155' }}>
                        {r.name}
                      </span>
                      <span
                        style={{
                          fontFamily: cfg.monoFontFamily,
                          fontSize: 32,
                          fontWeight: 900,
                          color: r.isDeduction ? '#DC2626' : '#18181B',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {r.amount}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                borderTop: '3px dashed #18181B',
                paddingTop: 28,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
              }}
            >
              <span style={{ fontSize: 34, fontWeight: 900, color: '#18181B' }}>
                {cfg.totalLabel}
              </span>
              <span
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 72,
                  fontWeight: 900,
                  color: '#15803D',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {cfg.totalValue}
              </span>
            </div>

            {/* Stamp placed cleanly on upper-right area away from totalValue */}
            <div
              style={{
                position: 'absolute',
                right: 48,
                top: 120,
                padding: '10px 24px',
                borderRadius: 12,
                border: `4px solid ${cfg.accentColor}`,
                color: cfg.accentColor,
                fontSize: 32,
                fontWeight: 900,
                background: 'rgba(250, 248, 242, 0.92)',
                opacity: stampPop,
                transform: `rotate(-11deg) scale(${1.5 - 0.5 * stampPop})`,
              }}
            >
              {cfg.stampText}
            </div>
          </div>

          {/* Bottom Sawtooth */}
          <svg
            width={ticketW}
            height={16}
            style={{ position: 'absolute', left: 0, bottom: 0 }}
          >
            <path d={`${sawPath} L ${ticketW} 0 L 0 0 Z`} fill="#FAF8F2" />
          </svg>
        </div>
      </div>
    </AbsoluteFill>
  );
}
