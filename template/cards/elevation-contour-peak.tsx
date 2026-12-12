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
  durationInFrames: 138,
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const SYSTEM_MONO =
  '"JetBrains Mono", "Roboto Mono", "Noto Sans Mono CJK SC", monospace';

export const CONFIG = {
  title: '脱离低价内卷泥潭：沿着差异化山脊线爬上高利润制高点',
  valleyText: '底层盆地：同质化拼低价（毛利 < 10%）',
  peakTag: '海拔 800m · 利润制高点',
  peakTitle: '独家自动服务体系 · 享 70% 定价权',
  waypoints: [
    { x: 500, y: 740, title: '海拔 200m · 跳出单纯卖货', trig: 28 },
    { x: 860, y: 565, title: '海拔 500m · 叠加省心工具链', trig: 50 },
    { x: 1210, y: 405, title: '海拔 800m · 占领复购制高点', trig: 72 },
  ],
  startFrame: 4,
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.58,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  meter_rise: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAUAAAM9AAaGhoaJiYmJiYyMjIyMj4+Pj4+SkpKSkpWVlZWVmJiYmJibm5ubm56enp6eoeHh4eHk5OTk5Ofn5+fn6urq6urt7e3t7fDw8PDw8/Pz8/P29vb29vn5+fn5/Pz8/Pz//////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAUQAAAAAAAADPRuWQ+qAAAAAAD/+zDEAAAHbP9HlBEACQcKbvMMYAAACMAAcAAH/U8AEMAABBJznf/k6nO/5zyAYtyEIRlIRlOc7znf//Ic8hCEZSEb//znOeRlADA8f/gDIfs9C2clmqCpNQBAB31AsGvIIC9Z1BajnUBnyXtvZB8xk3aPXTGjaioBASjJgTlDC0ANIOOOOIBsGTf+fFcU0GVhlarWyRtpNtNpQUH/+zLEBIAIfO1/vMEAERMUb3zDDVCBSEsfUMtoCRKI2KGFZde0ccQR3lUpzJdHcvW7OylF1KVzK6rWpuZ2KdDHv+lLf0m//9CBbzf6nKcwPZsu7OqodjltMC4Qh8CZYP5imKp2a0ugaUSqXMClXMpqgaOzFYQM003NNT3bKydP6pKydAwSYQY7hgxmrQzc8iLMR/w7TYZmNVJTJpMt//syxAQAB/xNg+SYLREglbE89gx6KgFRCfNhUyCQauSMhcRCYH3yYIvo4W/32s7CJh6Y1TggLlkITvazktIaWEqP/4LA6RDZoWFuzDUu7uysqG3JI1RCHKn4CAXy2Eg6FIoP+sSkgnu6rxQdVXpOI5op3rpL6YyGb1Uex5NQRTu5J71vM+ZGgcVTLyYt7fOGUuYFv5mphmZVQhqfQP/7MsQEAAgslXnEmGsBGRDvPPEmIIAHPBQRk5QgFZRs7YEEAqaTpkkc2Tzt2lHdkWYWBlKXhriqojQtNxwN55CLBGYnBnmULTg+fpO/qTbvDsioQEhFBYLyZQ5vOF8RZ/uMajDBncpW2HWXUhzqFRis9nOlc769L7gjZw7VIUAmB4jImUv1u3P6FcNPzPLuWHQEjnda9+akKIwSFAj/+zDEBAAIaQFxZIxPyQ6KsbyTDY5ITAiXGoEquMoY2cRLRINFDzU0cldII/0MODJTMlPNjNCRrBdsqlJ99smpnW/7+t16ztL5CnOhCohxZeHZnZmVEaSSIgBQVgyWJhNopQgIZK8XUDlkrPLSRC0iEttCIWVIKKy42ePrPiJ5FLIWRKMCsqa1g/BYUUfJU5uWN/8z33+1jdUoYND/+zLEBAAIPIGBhJhqsRUJrjyTDOjzQWImh4QCERBoVIApGTRKXcSpbMJ4x5KZH/bGqryT/p0pisi9cqNDrDPxFBYI4iT0CYqd+NIGBRM1WTcw7IpRkkpcLIjoaFAkJwQQB0Q5RAADAgM0QQZJFDzdN+sMgInTZ6lq2B8H3tTsSh695tsfmhRK66FIiehSCA8TkhbNqv7M+wBChNpI//syxAQACAkBcIKYYUD8hrJ+kjAG5ULRkKnNig29nJ2QsybpWxXjF/3v8ppbTQ7NwCxqCJ7KwUtPYtSfSvYV/Ps3inFVOyx9whNzrErmIh4dlVJGiSYMARUCwxEHlcODobijfsSHoCMCAoFkQdCTnmWATQfJmBhBhldTI5riK3jzOlY1y3oJXfW2lf3V///2F320FkjbltjsAAoFA//7MsQIAAlgt5O4YoARDJJt7xKAACnwiKcymBgrEP5hdysLAMLKtrrMJfzCJWpWZsuZWLSdBQUPsmqGNxRWcWVkQoLLcJUBgHxwy3hQazSN1tIyWQxMAkEgtGuWj2wQnL8DDEUvbWTH4RkWU13KCkj6laPr05qlWpX/8ysyuVqRWecEkJhpGtLB0TvAyDr1egP+5arbX6yNpEokQSX/+zDEBIAHQEt5vJEAEQIJLbi0jDDBMoB4aEiMBkTBAgOhtIxwAQHA+FEok9hJh1AgDIehBMIgQBk2Pdsu/FkgMWJp///rp5hpdlQtqABAMkAYAAZ5tGQCQ5qFDHkwTQ0hqIvNUoonrqUhJcMkYMljbbVktP5lVaSj5M4Glh0RgIoCo8eF/oqqmVaUUVSaTAoTH4Pi0mnLBYrkcc//+zLECoAIRGFr5gT0APKRrfQUiDql+JZXGWp25CAKcJVShaRuGC+rJHHipl6pVOXjrptaHCoaXK1ti68qG8GqP8xNrdZQkUUiaJASJxADrIjgTE6NypVVCQrJKlcrBCOVsupW/K3qWu/04QOYAEAOXf+6UpOBpx79I5SvJoh2V4dmZWJZIkwgLaEbSkrGtAQz1M2VmTpW0VL8s6Ab//syxA8AB5hPc+CwQdDsGCu8gwiwU2OQ6OFMQ0Wgql9U7YkuKl0KtHpen//HFHvKjQV4aCKuXmmQGiAAMPewUkBYKAETNTIgiw77KMTFGm+k2xtvTJtuU2Zd7pQodYM7L/9CKhRf6Sp+rBW36a42B4mIh3dY2wQULRm2CSAQ9PTlhQcuLIzsUFNGoeoXvnv4ieu5q4JVQdS9Lx5yv//7MsQXAAdgX3PgMQGw8QoqeMMN0JaW6xj4v4Y+Zme/bWk2l4e5Yk7oEJrtnSVYvsBUaLjssvmJkeFwQEt2WBYTppu/wOWkKRwTh+dOtW/bXypEKhIClnE3P+xS7/oqB4mZqJNbWoQgJvPHkIyQlZMABJ4JT2gS/xwMJjszJ1VtwKvdX/n2IYmxxSOanJUh8xlNv73irP3339oPDxH/+zDEHwAHXHlV4CTAgN4ULnyTCT4RDNa0wQB/JpUwgaXE8IhNO0F5rmfwiETk9rnDt0y5KuCSO1DKyN6f7w7nesgcX/+mj/vzNQi6y8ymm1NQnD/abTTo4TrY5psKoJQtXf6SEt4itJEZAfZv4xsAQhIgsKguHGV9bgqqb0o/icH/V1fNgwO7xDs0bRIAH7/+I2OaBIk6NW/R0wH/+zLEKQAHZH1f5IR0gOofrfxgjj6ydEyX9dERXM/f/+Fx3YlI////6j+UDoFc2IWIQLK4gEya0VIXb/73SNpEAaQdzaWdJNNYPxmXkmS7tYG0prz5nnk01Kc/yUTYOMaOAkg4MGg//sxgH/t3wQzao0TKblsGaJiYZFiABAA2d2qYQBVmoahZosrVZdzCju1k73IpyX+Sz927FaGA//syxDIAB4CHZaCkZdjrEeo8BIg4nKGB4Khqo6eZXEsrb/+VDSiwagV3mKmFaoIoEC4mQy8oHQOWCKBCgc/Gs/l6ZhdPvb+0DMUHE4uJQyOSlaktFnsod4kn+YSvJWLir1bqqwJvdpXjUoa7iRGIT2oimTUICQ9gKjUUSqPBYCkjbazoiCgdlgKPMtS0sLyp7qsbrqqA7lvUJ3ILGv/7MsQ6gAeAWVPgBMCg6oao8AYYaNVVALbbkL1ABnTyQMBqQUngaDkgtzQisXs2UvDHwiyZ6cneIKJClYWLDQM0YX/YetUtrUruUU3i6rbaUgmNuOS3a1biQpIAgAAe3t7BByBxR0sRC0Ac+WRlQeQrEsjj6lFKCKAZheWy+YXIhMO2i2iEtWtTPcbhUpLcZ8T4Ih0bs+tuhrI+PkT/+zDEQwAHPHU9lDGAAbeXp/cMwADi8/JkT/Tu5nR7TKzfNo4BwE4XWEFHYMIKAmYAIY/Gt5yxATksrUAoB/zUsJaKhJo0EUnCmA0NySLiys2mreY1q9O62TNawHR9G09a1tqcmK4GnijOIknlgqd9yqwZ5qHcxNoOagD54QRAgtjpi3oV3f4iE5oicrovjf/AoFm/+Y3sAKB9ECz/+zLEMoAHWG9FnLYAAOSYqzwwmtgHSB6jwts1jBhQ5LwfPyITa7IgOB+8wSsgchQOjReQuCzYqvSXrfVf5615oSpI55+9kiJYkz//+paGQMpMzBjwLA0PDRX3bqwZvguwgPs0KJ3iZkRCaVGs22USv8lSz5RQqhB0MpHlTVnojtuu30fRW0cYqygQVmUKCfySXk30iOqu0DXqP+J///syxDyABxivT2MIekDvl2bkFIlpppppUoaQeaLA1B4MB+JjjShqXfzF1/+N3Z4SmiIMBEwySJI0o+4SNKHHc1/bP7KDU2VVTEFNRTMuMTAxIChiZXRhIDMpVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7MMRGA8bIvw4EANhIAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==',
  stamp_thud: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAIAAAFnAA8PDw8PDw8PDw8PDxYWFhYWFhYWFhYWFh0dHR0dHR0dHR0dHR0kJCQkJCQkJCQkJCQrKysrKysrKysrKysrMjIyMjIyMjIyMjIyOTk5OTk5OTk5OTk5OT///////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAZoAAAAAAAABZxNhg3wAAAAAAD/+zDEAAAHMQFClBKAAReTcP8MgAIAADVof/5AUn6X853EADD7kIomLoHxd//yN+QhJCejf/9TugfPSpzoJnknD4ugfF3zh8XiZ6wfLn64iIiIiHeGZjQLa5ZAgGAAJt8SyB/E9yBMiRpNRIynSYSG2sd1mELZWy/4fDreJjXq4/rx1t42u/JoAOcBDsRM7FTX/LGTSt///5GkgEL/+zLEA4AH8GdtnMGAMRwPKfqSYADG1R228wTCZCVFQ2uVyusNHaIhh3PsYoatDz2yZmBiBS8eRGKRuUgen6QlGMAFdNRiw6PRapBQ9oR4mWg1IQgSAiXVVJQqFSQgFJCSiVCXVQqkwtFOqkubyZ990a15x//0Xv1/87+TQ0K1KIlQkHQqTPX9XYBpZ+FWihuoGsViKg6BbbarTYLA//syxAQACFxza7ijABEElS1DBNAA2JEIQEANpOPPYBhTbCgnaVQiA+UfLtoWY6BALh2bNMQIT3at/dDowknjQPKoK1FxAIFO9KWeTf/+fAinrsLK2Mt8eqqKpeMiOYuylIjADoFyByElPDirdhPSWROnHRrW7cxJFMyNjJkPV9FJmUdNIUe60AiDWx/4bERj7FmYiZYxAhGNzCfdoP/7MsQGAAiog138kYABCw+ssMMNzpFhEPaFh9MlETaOAoAhJBmkOXJjRtfpAwgcYSKAoq2665ecIMQdUlRh4zuadKqeUY8UDJ+OR7v9hO73bVNJKhBzX2RIeSxG6oyHIrCEcP6HUo7gSSoxkaEPdxAnvSNcGGCCVRjP1KwKRWRIj1xdGWfqJlntSdUlWbt/25s3qXemIQAITcAQrJf/+zDEBgAI6FtR9MMAAREY8jcKIAKLAEiqTSkiPCucD15VODM3Cf85OZrfZa1Zn9kUBCZEFHqbc8UBsWFRQLmmvuXXYSMLfYL5IVR1FUe1pUfD4eizx6IR+MWCoZADdCh/Zg+AOdAcZvHEVLFnRhfd4QQRh/wM+piPB7c8jHOgoFYT/F8iuPHQGJ/hj2hZ3zRcP6jBCsy7qpVUKKH/+zLEA4AIQDdv/JGAARgK6nqSMABIBgRAGAoTLgiBkKjKIEiZchCqqFCzqpbBmcsFVHgaPFQVAoKw6DJUFQVBV4KuLPOqPeVd//iVvwa8GUeomJYmFUQMjs7BlCIhUIRUjGjALmiVwpEj8d3SgsBxMlpdGBCqRLCJyB5SsIkjQwEnNMkPeQPVGyTBMkUQizEpFtB7J5eMWi0OhSJx//syxAOACFiRUbglgADyHh7DgjAAsGApggAAA5aYCxlwwlw2SskrfcDpkwGTXXRSxn3HLaQPOYSa45/9t05LNYNzXU4sBFMKuA3FVh2sjf+khCE5hDmEOIS8ZmoUBahRK7BgImZv4xcY+hQE1Vdm/+qWzFs36rqvG1U6qrxm2Y/2ZeMx0KAmoCdEXljyakxBTUUzLjEwMSAoYmV0Yf/7MsQHg8AAAaQAAAAgAAA0gAAABCAzKaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  meter_rise: 0.48,
  stamp_thud: 0.159,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'meter_rise', frame: 22, vol: 0.44 }, // 路径沿地形等高线突破低谷攀登
  { name: 'stamp_thud', frame: 84, vol: 0.64 }, // 登顶峰值高地插下高毛利标旗
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.58, overrides }) => {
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

export default function ElevationContourPeak(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const hdrP = spring({
    frame: Math.max(0, frame - cfg.startFrame),
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  const climbP = interpolate(frame, [20, 88], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

  const flagP = spring({
    frame: Math.max(0, frame - 84),
    fps,
    config: { damping: 15, stiffness: 175 },
  });

  return (
    <AbsoluteFill style={{ background: '#0E1410', overflow: 'hidden' }}>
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
          background: 'radial-gradient(ellipse at 68% 36%, #1C2E21 0%, #0A100C 100%)',
          fontFamily: cfg.fontFamily,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 52,
            left: 110,
            right: 110,
            textAlign: 'center',
            fontSize: 45,
            fontWeight: 900,
            color: '#F8FAFC',
            opacity: hdrP,
            transform: `translateY(${(1 - hdrP) * 16}px)`,
          }}
        >
          {cfg.title}
        </div>

        {/* Topographic Contour Lines + Climbing Route SVG */}
        <svg width="1920" height="1080" viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0 }}>
          {/* Organic nested elevation contours centering toward top-right peak (1320, 390) */}
          <ellipse cx="1160" cy="480" rx="720" ry="380" transform="rotate(-14 1160 480)" fill="rgba(52, 211, 153, 0.04)" stroke="rgba(110, 231, 183, 0.16)" strokeWidth="2.5" />
          <ellipse cx="1210" cy="450" rx="560" ry="300" transform="rotate(-14 1210 450)" fill="rgba(52, 211, 153, 0.05)" stroke="rgba(110, 231, 183, 0.22)" strokeWidth="2.5" />
          <ellipse cx="1250" cy="425" rx="410" ry="225" transform="rotate(-14 1250 425)" fill="rgba(52, 211, 153, 0.06)" stroke="rgba(110, 231, 183, 0.28)" strokeWidth="2.5" />
          <ellipse cx="1280" cy="405" rx="270" ry="150" transform="rotate(-14 1280 405)" fill="rgba(245, 158, 11, 0.08)" stroke="rgba(251, 191, 36, 0.42)" strokeWidth="3" />
          <ellipse cx="1305" cy="390" rx="145" ry="82" transform="rotate(-14 1305 390)" fill="rgba(245, 158, 11, 0.16)" stroke="#FBBF24" strokeWidth="3.5" />

          {/* Valley dark zone in bottom-left */}
          <ellipse cx="360" cy="790" rx="240" ry="110" fill="rgba(239, 68, 68, 0.1)" stroke="rgba(248, 113, 113, 0.4)" strokeWidth="2.5" strokeDasharray="10 8" />

          {/* Ridge Climbing Path */}
          <path
            d="M 320 790 Q 410 780 500 740 Q 680 660 860 565 Q 1040 475 1210 405"
            fill="none"
            stroke="#F97316"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={1300}
            strokeDashoffset={(1 - climbP) * 1300}
          />

          {/* Waypoint circles */}
          <circle cx="320" cy="790" r="14" fill="#EF4444" stroke="#FFFFFF" strokeWidth="3" />
          {cfg.waypoints.map((w, wi) => {
            const p = spring({
              frame: Math.max(0, frame - w.trig),
              fps,
              config: { damping: 14, stiffness: 180 },
            });
            return (
              <circle
                key={wi}
                cx={w.x}
                cy={w.y}
                r={wi === 2 ? 18 : 13}
                fill={wi === 2 ? '#FBBF24' : '#FB923C'}
                stroke="#FFFFFF"
                strokeWidth="4"
                opacity={p}
              />
            );
          })}

          {/* Summit Flag Pole */}
          {flagP > 0.1 && (
            <g transform={`translate(1210, 405) scale(${flagP})`}>
              <line x1="0" y1="0" x2="0" y2="-115" stroke="#FEF08A" strokeWidth="6" strokeLinecap="round" />
              <polygon points="0,-115 96,-88 0,-60" fill="#F59E0B" />
            </g>
          )}
        </svg>

        {/* Bottom-left Red Ocean Valley Tag */}
        <div
          style={{
            position: 'absolute',
            left: 110,
            bottom: 84,
            padding: '16px 28px',
            borderRadius: 14,
            background: 'rgba(127, 29, 29, 0.85)',
            border: '2px solid #EF4444',
            fontSize: 25,
            fontWeight: 900,
            color: '#FECACA',
          }}
        >
          ▼ {cfg.valleyText}
        </div>

        {/* Waypoint Cards */}
        {cfg.waypoints.slice(0, 2).map((w, wi) => {
          const p = spring({
            frame: Math.max(0, frame - w.trig),
            fps,
            config: { damping: 16, stiffness: 170 },
          });
          return (
            <div
              key={wi}
              style={{
                position: 'absolute',
                left: w.x - 160,
                top: w.y + 28,
                padding: '12px 22px',
                borderRadius: 12,
                background: 'rgba(15, 23, 42, 0.92)',
                border: '1.5px solid #FB923C',
                fontSize: 23,
                fontWeight: 900,
                color: '#FFEDD5',
                opacity: p,
                transform: `translateY(${(1 - p) * 10}px)`,
                whiteSpace: 'nowrap',
              }}
            >
              {w.title}
            </div>
          );
        })}

        {/* Summit Peak Callout Card (Right) */}
        <div
          style={{
            position: 'absolute',
            right: 76,
            top: 230,
            width: 465,
            padding: '32px 34px',
            borderRadius: 22,
            background: 'linear-gradient(155deg, rgba(245, 158, 11, 0.24) 0%, rgba(15, 23, 42, 0.95) 100%)',
            border: '2.5px solid #FBBF24',
            boxShadow: '0 24px 56px rgba(245, 158, 11, 0.3)',
            boxSizing: 'border-box',
            opacity: flagP,
            transform: `translateY(${(1 - flagP) * 18}px)`,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '6px 16px',
              borderRadius: 999,
              background: '#F59E0B',
              color: '#111827',
              fontFamily: cfg.monoFontFamily,
              fontSize: 20,
              fontWeight: 900,
              marginBottom: 14,
            }}
          >
            {cfg.peakTag}
          </div>
          <div style={{ fontSize: 34, fontWeight: 900, color: '#FEFCE8', lineHeight: 1.35 }}>
            {cfg.peakTitle}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
