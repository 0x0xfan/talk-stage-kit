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
  durationInFrames: 120,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  eyebrow: 'WINDOW ALERT · 红利窗口期监测',
  title: '每一波信息差窗口，都在按天快速收窄',
  barLabel: '当前赛道红利剩余空间',
  startPct: 86,
  endPct: 24,
  earlyTitle: '窗口早期入局',
  earlyMetric: '64%',
  earlyNote: '同行少 · 客单稳 · 自然流量好拿',
  lateTitle: '红海晚期跟风',
  lateMetric: '12%',
  lateNote: '全员打价格战 · 辛苦一天赚吆喝',
  bottomCallout: '趁多数人还没搭起自动化，先把标准品链路跑通',
  background: '#090D16',
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.64,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  alert_warn: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAMAAAIDwApKSkpKSkpKT09PT09PT09UFBQUFBQUFBkZGRkZGRkZGR3d3d3d3d3d4uLi4uLi4uLnp6enp6enp6esrKysrKysrLFxcXFxcXFxdnZ2dnZ2dnZ2ezs7Ozs7Ozs//////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAOEAAAAAAAACA8HV6pzAAAAAAD/+zDEAAAHBE0MFaSACRWLZ1M5AAAzZ80qs1qkBNzAKDlZj7eD2SgMtN5QOhANcaBRB7I3P/XCgIChhMVgmCZOghCEIQhBuYeHh4YAAAAABIACzkogARgQOCgyBSPLBANbtsweI07Tk5BBQCAeSMDhxlSli0lcqnJh0HLwwAXwGUiiZpECCCQtAo4uUct7WT5iZrU2AAABTJaJg87/+zLEBINIQFU4fcyAIQgJpk3PbIBnZSOmeZmnZtj3GUQwYbBAOQKlIOHBggDSF6TAwJGhFCzAkfu7HoTyZhz6GBv05GXf/4Ytbj88t24igNXAwIMi9k/6ZDK4PNrfA2xgeQMMAZSLnJn5CNCEEMfLdK2DEQopFzE14iJKSXPb7psdvLbeT4If3n8/d+cXqcmKAAABPUkBAwHjMQkQ//syxAaDSIRTNG7p5yEdDGbN7Rz1YCjGYdf4YxQ2YNCEFxRoUwsUBVcyJiOofCmleiuyTeuFv1Z5oYg8GgMuDgoGqdszQw7dsqtm1UmAWFEIAAEHnMT4DQwFgLzBRMANK8IUwSQDAscDbhaUKixaC1AGkz2oEcwIGOKuX/Drdu7ZBb4qS/i/YMcvUBrsBJnE/xx8yiwAB5UzzBq0Tv/7MsQEg0icUS5O+2QBBwnlQd9shJoCwULhjDeBwCh0GCuAaX4CWkQgJgwWDil8BDBmWBjgkDATdiveDwTp0ERbC81NcILfjf8/57tSWjWb0KpA0HTDa8TroczBgcjFbODdFFSMA8DcOHQkZIhcHEJEALrGKs1gFSIFHw2wNiEuVDxVJ7bZYA6bNn7e87z8rX0ElUAT+MMzC4I5Mfb/+zDEBQNH/EkmLHtAmPoH4sK48AAJ0wNAkjDtQuNKEWoVBBMREH1I8aMUPFjDNjbXwUxUsNXuDoMEMxc2xDcHZtrRdcmz//9V47QgAxkcaGMkya8ZIdXTiuyPBpYzomTEA2MHB4eL5igPpCGAQMDgcFAaYOBJfkICVi2qXylVrinoj5XRiyodg0r/5o0CGNgc/+xOH8ypqBZ/0/n/+zLECQAHWJMQGbiAAV+H5Ws68ACKATebwG2KQ/FKDJlD/IgQc+h/5FzeZl//83AYeb+XcBHf8MKDBR3/pAAgEAgQFAgFggYAMCglM0WRMQlgNsJ8MPIGNb7cEmrYeZLgcCgLNvhUMHAVMIw3FhTMNQZEguMMARVU2nxZhbBxRnPWWS91GNaE335362X/6v/uts+v/10AAA4AAAAC//syxAOCR4xFM13WACjxiOSFn2wMUAAcGxpOrYQDBgSDJ5kNRhcHoKAotqMgYJAQ35gSILZREBIGECXxdcUgwWhrGyw93URalejQXmZ1xnhHjGA4C4YSYxp0sAWJXnpOIYBiBoAxS5BwXY4xg62EvsSGg3ZACJcToiDKNfbFf7qYotwV2u6hACQAAHQHxkhk1lAEBh4mKmvoCuNK5//7MsQLAsdYQyzIe2Bg4ohlga9sDCo8NBYqZBxgSCwIYVYTF40DLMSSDxcp7GwIU2VH8dYbp+anV7QCIMNTMZIqQwIAdTEzZDNEQMkxcUOoFFhA4XFkEEiJ240PBZnzCLE7KVnTaOsyk5I9Mo7r/ov7eSphYiCQMAg5ksBxmE1ZiYEwspoVQAJMw4aMKbRYXBNGZ2SO6ZjnDTiQcjj/+zDEFQLHLEMmD28E6NYIJVXdmLUsvNaJHSx8GI8y+Ys/KeThQoMKxnN846MlwzOuNlPoxJNqJg2PLeGPGha8diQcShYGNIXUmGiyelRJsoS5M0Se7POzR2FI8DA0GgMNuYJAjBjIRYGaSIgZZJnPoABBzQx0wIBBGGFQkLgB4ocBSAmEsfATq+BoZFmpvfbdanSYEEph+aGhOJT/+zLEIQPHJEEkD23k4OqII8HPbAiYGgOhrcpaGX0F0cPoiAmLfmSCichsACEVxC3m3kTwqV1F3rdYwHBtIrLRa1ue+a6RrQCFxhCnpj3ORgCm5m8RzmRkHeYOwgwVcAyojR6NJvjIwQwSJHiJdKC2Zc1+Ulm9p11X9fVv/Zya8YTIydaPeGE+Zn/0dKiOeqeAm5jCJoTCBE3mkfod//syxCsDxug/Gg77YgjqhiKB3WCQFlJlMXFhlL6ffd8npnQmWAyW/alejp/d/0//0DGUz8NTIo8M9PU0skjl8GDmuQBAs+VUltB4ZekKiV2pbhEodpYZiuNK4GQVdEQKhrlTst//vLPLVUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MsQ2A8cEMQgNcwCAAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=',
  receipt_feed: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAIAAAFnAA8PDw8PDw8PDw8PDxYWFhYWFhYWFhYWFh0dHR0dHR0dHR0dHR0kJCQkJCQkJCQkJCQrKysrKysrKysrKysrMjIyMjIyMjIyMjIyOTk5OTk5OTk5OTk5OT///////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAK+AAAAAAAABZwT+EmKAAAAAAD/+zDEAAAGzJU/FDMAASEKrzsMgAAAAIAQ/+JuAJXd+f/ZohyYACEHJkyd3n/u//He73+4iI/u7jHvWiHIEDgf/lP1ghyjonh/iMPyEtEO7OqmasiswYISAdv/Dl9OI0nA6zBSjKd9DOzqyDxrGHXeELXAM+gQBIafLhFzWzKadyQIykjM3k1OcyECCBc2M6Qs3jR6eYp2dUUk0ST/+zLEBAAIhG19/MQAEQyJsDzEjOIYMfFRNjSCUsVKVwkCO2wcFg8OIrHBNE8cPIuiDC5e47xlb1ksIBbK35ttS+oZYZmxq//AY8oOAZ6VUnXE1UOzMpppJEwMLlR+yAweQB1AWEhCSmyVIT0F1l2lUPk+VADYngERImjGbJ5QBhcWYxppykUntgSKlv+RYE07n3+IKomqhVRFJNIk//syxAQACGRPf+YEchEVEi5+mDAAmAgBMEYBQ6DeAFqFZorGwjHy7HWvnFS2z1KYN4akM9i2tFngiEAkBSIFKjBjv4zWn1RYek7foImVdkrP/3U7qplkIAcfK44NDs+Kx2NKdMcR625ZGrSMSRa5chQIZ9MpormYRL/+WWbApCBh0gb2gwYYQME/Wq+ZqDDESg0WLo21AFottttskv/7MsQDgAh9F4+4IoAZBJFu+5JwAsbbjbTDAA/kvsgxiDi9BJsgdYoaYgcQuKGOyys5UFWGCAgXSpam+IM7LX6WJ0IjE5qferefZGvlZf/4uijREOiqyC6KGVYoEYgIweLgcKm3YSnzWgiaKiQhVGfzjTXIuhfdTGelkdphn/qg+OC0o31WoPEH/Q/xYWqFhYSXaGiZZ1VEIogkCDL/+zDEBQAIjJN15hRykPwN7rzAilIiOeCWJAfjrYeSmsQoTlEblA5ruR0biu7jR3uCh6r/IysOX/v2I/rGJx3dLDIDDFhQWZ6Q3ljul2Z9TREuyqaiUSQBRfjcsL7EgDZwMG0BEoPVxUO2eyY1PM+dAaCIlI2u5A4QGGMhQClHipYNPFhb/FWfFfWkzM/yypvLqYdmNxokBCZPnEP/+zLEBoAI9G+H9PGAMQkS8LcKgALwc5rnIhqmbk4c6lTi5huKeAUGDUIyf9BI7OoE5ZSnYopHQOGFQITOKwIU+so0AE3W//DayMEw4OtdUBhttdY5ZJYmkEgiGgB8+oVGMNIA6B98WqH9Ks8aEYla+cUqCpi7RUmhR2SfieZ//03KGif5PJGjP9GASC3fd6zjnQu8hnZzNMkEDD+v//syxAWACPiTZfyTAAENimy+kjAA7ihgRyRnzApgJcFp6/mTZW0ZJd3Lbf/8vnbHv/cZmZm7s2Xfty2i/EBtQjE4PrC4Qyb6KQhFwvGi82YurC8y6qpcxUSQcP4xz1sQdCqImExUlCpYYWoCtzrNA3VUszcKGiyIVDUSxKCuIgaBkNeIjx6JXfWd8qCoK8NSr4lDRY8q/i8Rw5U03//7MsQDgAhhG04YFAAI8qDeQ4JQAdiNLf4/fLZn/xAJJNRg5NJj/zIKM6Fcgedx/9PoNEeFnSMQv/+7c8fVKPJoSULCEpUf//Fy5bf/0aD0kv/4VEJkMY2UupdDGmMbKVqlLmMaYyiJUAYAhUSDws6l+VqGFmQz2mM3838xm/+UpUAYAmEg8LOC/+ILkE1MQU1FMy4xMDEgKGJldGE=',
  stamp_thud: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAIAAAFnAA8PDw8PDw8PDw8PDxYWFhYWFhYWFhYWFh0dHR0dHR0dHR0dHR0kJCQkJCQkJCQkJCQrKysrKysrKysrKysrMjIyMjIyMjIyMjIyOTk5OTk5OTk5OTk5OT///////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAZoAAAAAAAABZxNhg3wAAAAAAD/+zDEAAAHMQFClBKAAReTcP8MgAIAADVof/5AUn6X853EADD7kIomLoHxd//yN+QhJCejf/9TugfPSpzoJnknD4ugfF3zh8XiZ6wfLn64iIiIiHeGZjQLa5ZAgGAAJt8SyB/E9yBMiRpNRIynSYSG2sd1mELZWy/4fDreJjXq4/rx1t42u/JoAOcBDsRM7FTX/LGTSt///5GkgEL/+zLEA4AH8GdtnMGAMRwPKfqSYADG1R228wTCZCVFQ2uVyusNHaIhh3PsYoatDz2yZmBiBS8eRGKRuUgen6QlGMAFdNRiw6PRapBQ9oR4mWg1IQgSAiXVVJQqFSQgFJCSiVCXVQqkwtFOqkubyZ990a15x//0Xv1/87+TQ0K1KIlQkHQqTPX9XYBpZ+FWihuoGsViKg6BbbarTYLA//syxAQACFxza7ijABEElS1DBNAA2JEIQEANpOPPYBhTbCgnaVQiA+UfLtoWY6BALh2bNMQIT3at/dDowknjQPKoK1FxAIFO9KWeTf/+fAinrsLK2Mt8eqqKpeMiOYuylIjADoFyByElPDirdhPSWROnHRrW7cxJFMyNjJkPV9FJmUdNIUe60AiDWx/4bERj7FmYiZYxAhGNzCfdoP/7MsQGAAiog138kYABCw+ssMMNzpFhEPaFh9MlETaOAoAhJBmkOXJjRtfpAwgcYSKAoq2665ecIMQdUlRh4zuadKqeUY8UDJ+OR7v9hO73bVNJKhBzX2RIeSxG6oyHIrCEcP6HUo7gSSoxkaEPdxAnvSNcGGCCVRjP1KwKRWRIj1xdGWfqJlntSdUlWbt/25s3qXemIQAITcAQrJf/+zDEBgAI6FtR9MMAAREY8jcKIAKLAEiqTSkiPCucD15VODM3Cf85OZrfZa1Zn9kUBCZEFHqbc8UBsWFRQLmmvuXXYSMLfYL5IVR1FUe1pUfD4eizx6IR+MWCoZADdCh/Zg+AOdAcZvHEVLFnRhfd4QQRh/wM+piPB7c8jHOgoFYT/F8iuPHQGJ/hj2hZ3zRcP6jBCsy7qpVUKKH/+zLEA4AIQDdv/JGAARgK6nqSMABIBgRAGAoTLgiBkKjKIEiZchCqqFCzqpbBmcsFVHgaPFQVAoKw6DJUFQVBV4KuLPOqPeVd//iVvwa8GUeomJYmFUQMjs7BlCIhUIRUjGjALmiVwpEj8d3SgsBxMlpdGBCqRLCJyB5SsIkjQwEnNMkPeQPVGyTBMkUQizEpFtB7J5eMWi0OhSJx//syxAOACFiRUbglgADyHh7DgjAAsGApggAAA5aYCxlwwlw2SskrfcDpkwGTXXRSxn3HLaQPOYSa45/9t05LNYNzXU4sBFMKuA3FVh2sjf+khCE5hDmEOIS8ZmoUBahRK7BgImZv4xcY+hQE1Vdm/+qWzFs36rqvG1U6qrxm2Y/2ZeMx0KAmoCdEXljyakxBTUUzLjEwMSAoYmV0Yf/7MsQHg8AAAaQAAAAgAAA0gAAABCAzKaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  alert_warn: 0.28,
  receipt_feed: 0.18,
  stamp_thud: 0.159,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'alert_warn', frame: 8, vol: 0.58 }, // 窗口期黑黄警报横幅亮起
  { name: 'receipt_feed', frame: 36, vol: 0.42 }, // 机械倒计时翻页推进
  { name: 'stamp_thud', frame: 70, vol: 0.66 }, // 红利窗口收缩对比结论定格
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.64, overrides }) => {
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

export default function CountdownDeadlineBanner(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const cardPop = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  // Window shrinks from startPct -> endPct across f20..70
  const shrinkP = interpolate(frame, [20, 70], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const curPct = Math.round(cfg.startPct - (cfg.startPct - cfg.endPct) * shrinkP);
  const isCritical = curPct <= 40;

  const cmpPop = spring({
    frame: Math.max(0, frame - 36),
    fps,
    config: { damping: 15, stiffness: 170 },
  });

  const footPop = spring({
    frame: Math.max(0, frame - 70),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const barColor = isCritical ? '#F97316' : '#10B981';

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
            'radial-gradient(ellipse 80% 70% at 50% 45%, #261B16 0%, #090D16 80%)',
          fontFamily: cfg.fontFamily,
          overflow: 'hidden',
        }}
      >
        {/* Main Window Alert Container */}
        <div
          style={{
            position: 'absolute',
            left: 160,
            top: 106,
            width: 1600,
            height: 868,
            borderRadius: 30,
            background: '#0F172A',
            border: '2px solid rgba(245, 158, 11, 0.5)',
            boxShadow: '0 30px 76px rgba(0, 0, 0, 0.6)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            opacity: cardPop,
            transform: `scale(${0.9 + 0.1 * cardPop})`,
          }}
        >
          {/* Top hazard stripe accent */}
          <div
            style={{
              height: 16,
              backgroundImage:
                'repeating-linear-gradient(-45deg, #F59E0B 0px, #F59E0B 24px, #111827 24px, #111827 48px)',
            }}
          />

          <div
            style={{
              padding: '40px 64px 48px',
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <span
                style={{
                  padding: '6px 20px',
                  borderRadius: 999,
                  background: 'rgba(245, 158, 11, 0.18)',
                  border: '1px solid rgba(245, 158, 11, 0.5)',
                  color: '#FBBF24',
                  fontFamily: cfg.monoFontFamily,
                  fontSize: 21,
                  fontWeight: 900,
                  letterSpacing: '0.06em',
                }}
              >
                {cfg.eyebrow}
              </span>
              <div
                style={{
                  fontSize: 56,
                  fontWeight: 900,
                  color: '#F8FAFC',
                  marginTop: 18,
                  letterSpacing: '-0.02em',
                }}
              >
                {cfg.title}
              </div>
            </div>

            {/* Shrinking Window Bar */}
            <div
              style={{
                padding: '30px 36px',
                borderRadius: 22,
                background: 'rgba(30, 41, 59, 0.68)',
                border: '1.5px solid rgba(148, 163, 184, 0.2)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  marginBottom: 18,
                }}
              >
                <span style={{ fontSize: 27, fontWeight: 800, color: '#E2E8F0' }}>
                  {cfg.barLabel}
                </span>
                <span
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 52,
                    fontWeight: 900,
                    color: barColor,
                  }}
                >
                  剩余 {curPct}%
                </span>
              </div>

              <div
                style={{
                  height: 36,
                  borderRadius: 18,
                  background: 'rgba(15, 23, 42, 0.9)',
                  overflow: 'hidden',
                  border: '1px solid rgba(148,163,184,0.2)',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${curPct}%`,
                    borderRadius: 18,
                    background: isCritical
                      ? 'linear-gradient(90deg, #DC2626 0%, #F97316 100%)'
                      : 'linear-gradient(90deg, #059669 0%, #34D399 100%)',
                    boxShadow: `0 0 22px ${barColor}66`,
                  }}
                />
              </div>
            </div>

            {/* Early vs Late comparison */}
            <div
              style={{
                display: 'flex',
                gap: 32,
                opacity: cmpPop,
                transform: `translateY(${(1 - cmpPop) * 18}px)`,
              }}
            >
              <div
                style={{
                  flex: 1,
                  padding: '28px 34px',
                  borderRadius: 22,
                  background: 'rgba(16, 185, 129, 0.14)',
                  border: '2px solid rgba(52, 211, 153, 0.55)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: 30, fontWeight: 900, color: '#6EE7B7' }}>
                    {cfg.earlyTitle}
                  </div>
                  <div style={{ fontSize: 21, fontWeight: 700, color: '#CBD5E1', marginTop: 8 }}>
                    {cfg.earlyNote}
                  </div>
                </div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 72,
                    fontWeight: 900,
                    color: '#34D399',
                  }}
                >
                  {cfg.earlyMetric}
                </div>
              </div>

              <div
                style={{
                  flex: 1,
                  padding: '28px 34px',
                  borderRadius: 22,
                  background: 'rgba(239, 68, 68, 0.12)',
                  border: '1.5px solid rgba(248, 113, 113, 0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: 30, fontWeight: 900, color: '#FCA5A5' }}>
                    {cfg.lateTitle}
                  </div>
                  <div style={{ fontSize: 21, fontWeight: 700, color: '#94A3B8', marginTop: 8 }}>
                    {cfg.lateNote}
                  </div>
                </div>
                <div
                  style={{
                    fontFamily: cfg.monoFontFamily,
                    fontSize: 72,
                    fontWeight: 900,
                    color: '#F87171',
                  }}
                >
                  {cfg.lateMetric}
                </div>
              </div>
            </div>

            {/* Bottom action callout */}
            <div
              style={{
                height: 78,
                borderRadius: 18,
                background: '#F59E0B',
                color: '#090D16',
                fontSize: 30,
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 12px 32px rgba(245, 158, 11, 0.35)',
                opacity: footPop,
                transform: `scale(${0.9 + 0.1 * footPop})`,
              }}
            >
              ⚡ {cfg.bottomCallout}
            </div>
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
