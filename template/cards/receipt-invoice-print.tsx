import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
  Audio,
  Sequence,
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

  muted: false,
  sfxVolume: 0.66,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  receipt_feed: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAIAAAFnAA8PDw8PDw8PDw8PDxYWFhYWFhYWFhYWFh0dHR0dHR0dHR0dHR0kJCQkJCQkJCQkJCQrKysrKysrKysrKysrMjIyMjIyMjIyMjIyOTk5OTk5OTk5OTk5OT///////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAK+AAAAAAAABZwT+EmKAAAAAAD/+zDEAAAGzJU/FDMAASEKrzsMgAAAAIAQ/+JuAJXd+f/ZohyYACEHJkyd3n/u//He73+4iI/u7jHvWiHIEDgf/lP1ghyjonh/iMPyEtEO7OqmasiswYISAdv/Dl9OI0nA6zBSjKd9DOzqyDxrGHXeELXAM+gQBIafLhFzWzKadyQIykjM3k1OcyECCBc2M6Qs3jR6eYp2dUUk0ST/+zLEBAAIhG19/MQAEQyJsDzEjOIYMfFRNjSCUsVKVwkCO2wcFg8OIrHBNE8cPIuiDC5e47xlb1ksIBbK35ttS+oZYZmxq//AY8oOAZ6VUnXE1UOzMpppJEwMLlR+yAweQB1AWEhCSmyVIT0F1l2lUPk+VADYngERImjGbJ5QBhcWYxppykUntgSKlv+RYE07n3+IKomqhVRFJNIk//syxAQACGRPf+YEchEVEi5+mDAAmAgBMEYBQ6DeAFqFZorGwjHy7HWvnFS2z1KYN4akM9i2tFngiEAkBSIFKjBjv4zWn1RYek7foImVdkrP/3U7qplkIAcfK44NDs+Kx2NKdMcR625ZGrSMSRa5chQIZ9MpormYRL/+WWbApCBh0gb2gwYYQME/Wq+ZqDDESg0WLo21AFottttskv/7MsQDgAh9F4+4IoAZBJFu+5JwAsbbjbTDAA/kvsgxiDi9BJsgdYoaYgcQuKGOyys5UFWGCAgXSpam+IM7LX6WJ0IjE5qferefZGvlZf/4uijREOiqyC6KGVYoEYgIweLgcKm3YSnzWgiaKiQhVGfzjTXIuhfdTGelkdphn/qg+OC0o31WoPEH/Q/xYWqFhYSXaGiZZ1VEIogkCDL/+zDEBQAIjJN15hRykPwN7rzAilIiOeCWJAfjrYeSmsQoTlEblA5ruR0biu7jR3uCh6r/IysOX/v2I/rGJx3dLDIDDFhQWZ6Q3ljul2Z9TREuyqaiUSQBRfjcsL7EgDZwMG0BEoPVxUO2eyY1PM+dAaCIlI2u5A4QGGMhQClHipYNPFhb/FWfFfWkzM/yypvLqYdmNxokBCZPnEP/+zLEBoAI9G+H9PGAMQkS8LcKgALwc5rnIhqmbk4c6lTi5huKeAUGDUIyf9BI7OoE5ZSnYopHQOGFQITOKwIU+so0AE3W//DayMEw4OtdUBhttdY5ZJYmkEgiGgB8+oVGMNIA6B98WqH9Ks8aEYla+cUqCpi7RUmhR2SfieZ//03KGif5PJGjP9GASC3fd6zjnQu8hnZzNMkEDD+v//syxAWACPiTZfyTAAENimy+kjAA7ihgRyRnzApgJcFp6/mTZW0ZJd3Lbf/8vnbHv/cZmZm7s2Xfty2i/EBtQjE4PrC4Qyb6KQhFwvGi82YurC8y6qpcxUSQcP4xz1sQdCqImExUlCpYYWoCtzrNA3VUszcKGiyIVDUSxKCuIgaBkNeIjx6JXfWd8qCoK8NSr4lDRY8q/i8Rw5U03//7MsQDgAhhG04YFAAI8qDeQ4JQAdiNLf4/fLZn/xAJJNRg5NJj/zIKM6Fcgedx/9PoNEeFnSMQv/+7c8fVKPJoSULCEpUf//Fy5bf/0aD0kv/4VEJkMY2UupdDGmMbKVqlLmMaYyiJUAYAhUSDws6l+VqGFmQz2mM3838xm/+UpUAYAmEg8LOC/+ILkE1MQU1FMy4xMDEgKGJldGE=',
  stamp_thud: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAIAAAFnAA8PDw8PDw8PDw8PDxYWFhYWFhYWFhYWFh0dHR0dHR0dHR0dHR0kJCQkJCQkJCQkJCQrKysrKysrKysrKysrMjIyMjIyMjIyMjIyOTk5OTk5OTk5OTk5OT///////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAZoAAAAAAAABZxNhg3wAAAAAAD/+zDEAAAHMQFClBKAAReTcP8MgAIAADVof/5AUn6X853EADD7kIomLoHxd//yN+QhJCejf/9TugfPSpzoJnknD4ugfF3zh8XiZ6wfLn64iIiIiHeGZjQLa5ZAgGAAJt8SyB/E9yBMiRpNRIynSYSG2sd1mELZWy/4fDreJjXq4/rx1t42u/JoAOcBDsRM7FTX/LGTSt///5GkgEL/+zLEA4AH8GdtnMGAMRwPKfqSYADG1R228wTCZCVFQ2uVyusNHaIhh3PsYoatDz2yZmBiBS8eRGKRuUgen6QlGMAFdNRiw6PRapBQ9oR4mWg1IQgSAiXVVJQqFSQgFJCSiVCXVQqkwtFOqkubyZ990a15x//0Xv1/87+TQ0K1KIlQkHQqTPX9XYBpZ+FWihuoGsViKg6BbbarTYLA//syxAQACFxza7ijABEElS1DBNAA2JEIQEANpOPPYBhTbCgnaVQiA+UfLtoWY6BALh2bNMQIT3at/dDowknjQPKoK1FxAIFO9KWeTf/+fAinrsLK2Mt8eqqKpeMiOYuylIjADoFyByElPDirdhPSWROnHRrW7cxJFMyNjJkPV9FJmUdNIUe60AiDWx/4bERj7FmYiZYxAhGNzCfdoP/7MsQGAAiog138kYABCw+ssMMNzpFhEPaFh9MlETaOAoAhJBmkOXJjRtfpAwgcYSKAoq2665ecIMQdUlRh4zuadKqeUY8UDJ+OR7v9hO73bVNJKhBzX2RIeSxG6oyHIrCEcP6HUo7gSSoxkaEPdxAnvSNcGGCCVRjP1KwKRWRIj1xdGWfqJlntSdUlWbt/25s3qXemIQAITcAQrJf/+zDEBgAI6FtR9MMAAREY8jcKIAKLAEiqTSkiPCucD15VODM3Cf85OZrfZa1Zn9kUBCZEFHqbc8UBsWFRQLmmvuXXYSMLfYL5IVR1FUe1pUfD4eizx6IR+MWCoZADdCh/Zg+AOdAcZvHEVLFnRhfd4QQRh/wM+piPB7c8jHOgoFYT/F8iuPHQGJ/hj2hZ3zRcP6jBCsy7qpVUKKH/+zLEA4AIQDdv/JGAARgK6nqSMABIBgRAGAoTLgiBkKjKIEiZchCqqFCzqpbBmcsFVHgaPFQVAoKw6DJUFQVBV4KuLPOqPeVd//iVvwa8GUeomJYmFUQMjs7BlCIhUIRUjGjALmiVwpEj8d3SgsBxMlpdGBCqRLCJyB5SsIkjQwEnNMkPeQPVGyTBMkUQizEpFtB7J5eMWi0OhSJx//syxAOACFiRUbglgADyHh7DgjAAsGApggAAA5aYCxlwwlw2SskrfcDpkwGTXXRSxn3HLaQPOYSa45/9t05LNYNzXU4sBFMKuA3FVh2sjf+khCE5hDmEOIS8ZmoUBahRK7BgImZv4xcY+hQE1Vdm/+qWzFs36rqvG1U6qrxm2Y/2ZeMx0KAmoCdEXljyakxBTUUzLjEwMSAoYmV0Yf/7MsQHg8AAAaQAAAAgAAA0gAAABCAzKaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  receipt_feed: 0.18,
  stamp_thud: 0.159,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'receipt_feed', frame: 18, vol: 0.38, rate: 0.95 }, // 热敏小票吐出第 1 段明细
  { name: 'receipt_feed', frame: 33, vol: 0.38 }, // 热敏小票吐出第 2 段明细
  { name: 'receipt_feed', frame: 48, vol: 0.38, rate: 1.04 }, // 热敏小票吐出第 3 段明细
  { name: 'receipt_feed', frame: 62, vol: 0.38, rate: 1.08 }, // 热敏小票吐出第 4 段明细
  { name: 'stamp_thud', frame: 78, vol: 0.74 }, // 核验实收印章猛砸小票封账
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.66, overrides }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (volume <= 0 || CARD_SFX_CUES.length === 0) return null;
  return (
    <>
      {CARD_SFX_CUES.map((c, idx) => {
        const src = overrides?.[c.name] ?? CARD_SFX_URIS[c.name];
        if (!src) return null;
        const durFrames = Math.min(
          Math.max(4, Math.ceil(((CARD_SFX_DURATIONS[c.name] ?? 0.25) + 0.08) * fps)),
          Math.max(1, durationInFrames - c.frame),
        );
        return (
          <Sequence key={`${c.name}-${c.frame}-${idx}`} from={c.frame} durationInFrames={durFrames} layout="none">
            <Audio src={src} volume={Math.max(0, Math.min(1, c.vol * volume))} playbackRate={c.rate ?? 1} />
          </Sequence>
        );
      })}
    </>
  );
};
// === END SFX ENGINE ===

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
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
