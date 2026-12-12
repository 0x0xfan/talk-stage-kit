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
  durationInFrames: 135,
};

export type TactileTheme = 'paper' | 'darkroom';

export type RedactLineItem = {
  prefix?: string;
  secret: string;
  suffix?: string;
  revealAtFrame?: number;
};

const SYSTEM_SANS =
  '"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

const CLAMP = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

const DEFAULT_LINES: RedactLineItem[] = [
  { prefix: '第一步：真实采购底价只有', secret: '每天 ¥0.58', suffix: '而不是包月 ¥38' },
  { prefix: '第二步：靠前端低价引流，锁住', secret: '34.2% 复购钩子' },
  { prefix: '第三步：长周期升级单净毛利', secret: '高达 44%', suffix: '才是核心利润池' },
];

export const CONFIG = {
  lines: DEFAULT_LINES,
  headline: '撕开行业隐瞒的三条真实成本线',
  theme: 'paper' as TactileTheme,
  accentColor: '#C83E2B',
  fontFamily: SYSTEM_SANS,
  startFrame: 0,

  muted: false,
  sfxVolume: 0.6,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  paper_tear: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAALAAAHcgAtLS0tLS0tLS1CQkJCQkJCQkJXV1dXV1dXV1dsbGxsbGxsbGyBgYGBgYGBgYGWlpaWlpaWlparq6urq6urq6vAwMDAwMDAwMDV1dXV1dXV1dXq6urq6urq6ur///////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAJ2AAAAAAAAB3Jqf6aCAAAAAAD/+zDEAAAHiJUwFJQAAQKLqoMegACHXIxWCYrbIATDeqYRhcNyBWH4/ksOxey3vl3eHf+XeHeETd970T/e9K3tBc8cCAIcQfLn4nUD4f//xAcvEwnZGOMTYwVtjc0at71Bjg8BEoGyYXhbnr4ZR/2v+UG2HiS0LBAHDd7GkFgCkIcNjkPKAwt4D4yOCCHvBP1P2Plovj/f74plmGz/+zLEBQAIgGt5uIKAARKObTeYgAIQCgAMuQH5JbHs9mSHaVbK4oczncYVFlo2iinKTaCiIoExdkuB2te1m/ZFm9U4CCioq0X3TXz6QrqqrSiakcQJADGTAXy4PqRYdkqI1sHJw02pcRjLkaEpyDantjdRlR8TEf38e0nziFiIE0vGAMuRqe9U4lVuwWkzXavWw1yliVZWZmZsygAO//syxASACKhFa+WkQ8EJD2/0l41iOSoBKwBFgoFWzh8fJnICxA2s7o2LXIdbYYQEC6kLesqUUHAgEBWTf+XVxOIFh5TsIsB8fLrezgqQcxkHtrG5pNI2iSx7OEIC5VIXYIO4nOS8WANXEvE1SNl4yqVg05fPO4Q3cQ5G6QQHxc1tHoPJOeGL/7byT9c8npxAZ1pcpQiWVUdWb5tkGv/7MsQEgAhwaXvgMEGBGhFu/MMIuDBHJAHic2RXmD35Mqg4JxARYQSqMh/Umep5YJ9oQhUIGaXBxTn1rOMm85UET7cQKDCeIX0TQLroFWELuFRCRTaRFEBicQwOpTEaBk6MI0IngoyhBjvbcnObmlmNDGUdrMz7wy+kHu8UwuPD9wNqEJFsWYdEq3Kh4XbpFEvVE6tba6hjc0QzWoj/+zDEA4AIcDd14L2AQP6G7nwWDDAABieVhFjWM04vZgMpMj9cmIvqYr49lniIUgyZXShofLC5q5rbw0SVSZaLglIl1NFBtxRb0bORn1R5m5qJYkeFQgWNAgCiTAzZJA/GJkLlpVdTsrkqKAuqWY4Oa1gEoBUtINqQMYlN4Rt3yL7EjUCkmlYNIjyhfVsremdKqol2RnZlWxskFCX/+zLEBQAIYFeP4KRhsRMecDS2CLqBgKAQQB0RGx8TPChGaItUBTQQk+d9B4fa+DANaJk6o0WLjWzb1r203MaLjWNW5NaEDmAPSm9jjxAWVyyzSNIlYfACQqD2GBJuTgVPlA9qUbqw4LCtJG7ZeaWRv1bdC4kzmfSZL2Rza3qmf60Tf+29S10Tqu2n+OiEq0eeKFYNVUVEJVsSQBwD//syxAUAB2RzdeAwYYDvDu20FIw4oWFwyRcfonEjsJwueczSIiGihunw+9pYQqXPeedFvPkWu8mX+yeeqHSy2kr3/95d1FzAIEUoBAAAkwHWAXHS4pRrtTmL6+a7l4GNHE7dsWyf8Uq3Pk/JGCsBaOYnb1mYZVJNHnVipKo0vqW31ZkiWSNEeksgqicJw+3MVHFkGRwYYU3bwKgol//7MsQNgAdMd3HmDE6A5QrttJCKgOntApSd0L6XvXbzLBnccxOrbulhtSjitEdY4P1siv1TstJKewoAGj3MgOiIW0kNwMKoDEyjsxvl5JnwhBd0yJOmpMMDz2qNamk7qc1p0MWhJfJaL/+86y1a+dphKERBAEEDgMiSpOSH77Ct0B60HoeZDGySsX97Nk3iQHI10O1PLqpNJkEWZ1j/+zDEF4AHaEtloLEBAPIGLTaYMACXM3ILXm+9WSqWleW/32ts3abJYG3K5JfKECANierJ5mvbbu+EEjIowQYLgcPz6x4HAgIGBByAoZebPv/9ChRgXPhcXRd00sUip2l3iIdnhwhm11o11g1AAQLEdKrvb6DnHeTd1Y5uqQuQ6IVt1f6Wg6xipFpg4TUkCcJcbmvWPMT0fGYxJXX/+zLEHwAN1QON+YaAGO4FqTeSMAAkMggEqcTRRLtFnatZgowVbMavzBFjY0Jhqn1JL763PmR1GtaKkkvq/5sbuNd/zDCodILkPqJRAA9iklJC4pCoIokSxETPUomEAQVhFCwdwUO5ZbqQkNYdFt1pG5obfPUCo0Mu52kRKkeL6c1VAISckehSJAG0YpHRUKkQaFU8REUUMYo8z/R2//syxA2AB1BJOaCkRwDsGyFAkA5JDAtKqasFdCg6EjxIGnuDSY87WAhztT2wkewa6sjh2ep4pIBMQnkSc3IjpkiehyNXGtv//tbKTfyHfhrykf7Wk1VjWSlzUmh+sMmhrHIM4mLb3fKKlvSimO/YpUxBTUUzLjEwMSAoYmV0YSAzKVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==',
  coin_cash: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAUAAAM9AAaGhoaJiYmJiYyMjIyMj4+Pj4+SkpKSkpWVlZWVmJiYmJibm5ubm56enp6eoeHh4eHk5OTk5Ofn5+fn6urq6urt7e3t7fDw8PDw8/Pz8/P29vb29vn5+fn5/Pz8/Pz//////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAUQAAAAAAAADPS4YYUHAAAAAAD/+zDEAAAG/PExFBEACReT7v8EYAIAA7AA//43P87znf5Dnf85znfbqd6ZCanOd/U5zzn+d5CNU553o3Q7oQk7kAxbwHYB+AAAAZYAEAAO4PEOzqqKrW1xxxBoAAfzt3AIAw5Mn0R64kmWSAX3sQeKjTKlA8tLMYpmfD+zHf5q83Y1PGz/umDJsYmsw0XFz//P+A3/n07n4T/tv/j/+zLEBIAH6TVaGAQAAScSrncKsAKt5vnr/iSF0jSKS3k89iKiIvlDdYop+9dp3sTzd7tRxxUB6MOVMtLT9CxQgz/zkNY4BX/6+ibA2Gw2u0stjSRSCQKIA8SAlM4m5sWBDrLexe0DGmTRmUTuhjH0PgDApgn9/dRPvvs0j6283zsOA+9xaZ6SByoyQvNzi/360EfIkfx//9v9BZZb//syxAQACFSFkbhjABEWDe+/njACHG4kGgACi+35ATHaQ5M0zJcxze+WO8V/0ZRqbfK/fttb/lv984iRlfKrqDwCUBWsWmMFXIYzzH4Sf1xdTDu7MkkSRVDdQ/iYrB4syFl9fvVbAzDgvGYCMIHBiHBSTpqqNhm7lNdvuqhxctOwEeEqTs9XIrhpD//UanlFQ1Xip0qqzey9unYomv/7MsQDgAgEN2nmJGiBGAlsfBYMMEQGFg9hUOZzYr0XmBYkHXktIyRaPKxAjKnqNqojDJlIYC54iudg4LjXHEkTXtW3VLQ5cb3PYzQ+hL5fVV3DpaQUDQ2rQkwtHZoT4SyyfmMMR4SgoOI5B1VOm5gseAoHACi4wECI82D8wYcpTiiHHz6Xk3n1s03TBReuiPerGPTVvclkh3RG2QT/+zDEBAAIJG1p5JhnARYJL/zzDVIODqZG0iGqUgndgMLThAgnbGJ/ueiE7i5n+iIUXfMQxoQiEVCj32GOisfNv15xOKBANEAGPveGNfVFTMw7uq2NtpUVZCnO5bVqsVSHKVpWjg2AoBLMIbetNqyzqsLIpSIGIzY0LgwQcGKwuTPwiGFGlnWLgS50lPlFIVWLyf96zeyamYdHGij/+zLEBAAIEFtx5IRyAR+GbbwWGCkKJFQJbAMkmQLYSERtukgYYxRyU01JUpu85sR3ijPiVxAxFToQDdqEvY14hNvtZJLCPpldyLfrcWnf36qXg3IiUcDPE7wEB0EAQB8srLTihEgDKRolXPuwFSRdMKRcNrqc28Rs/KF2tfVs5mvvq3nV5ukrTJ1sS+kHkKPe7/8z/1XP7vyrh11y//syxAOAB8yXd+SEcMDrhe38ZiQIZJAxZRgBhNp0DIYPDqTSskZjXZIwounQSsrRsSYqxFk4Xm/P0nSUwRhCNOFGfwoCtQoQ1Ie4/Vn/3blO6VoggYUEHg4FkD59oLEqwusSBdIuTWeunAY+beLCN9iAAiFlKaqx2Kl0WVEHn9G9p11qe7/6lYmYmIdlWRpIigqHQxHcJmrFxcLlSf/7MsQKgAeMO3fmJEkQ6QXt/ASAOkWDQ1BNddic3bk8SepNkUiE01MdWLEs9UJrQ0FBthYsv7cY3b/+k6EREw7spxtJFYAk0JWnxgAVXDjSxEiR7cioMPah5ETzrCxt0X40LcaNQsaNrrirr8S9O1jUC3LHdijCCrvLy6lrGWQcEmrLuvlQcYIGsmjJNFqezebUgqmbGYaKtOiz7VP/+zDEEwAHfD1f4ATAAO+PbLwBDAgEIhUgsLuwmUqZigo1gvpFDi91CKs0GBth11LfxJIgFE7jSe4QVAsDcFxQTEhiTxQx4UxLUmEOxMVPvPkUcoTR9iV6xDRBFRs2l4VMyZDGAJmuCwy82pc3GUAYMgdnr5UBBgAVQa3ghEGIA/lHCeTTewWAZQIIKE8QODyQ877pQzqc9c+LpIL/+zLEGoAHbDdh4JgFgNOHsHQzCLIWsCUlKmV7//+7WSNhKjcUDlg8Cos5CI7vnOLSUnD0BBAzch6kHxwREInfKH34q5n/3TkpTmBzpDv1ZOoGiIdzRE5UAJn5BgdlQ+bYJIlCsPALbW0Edcyu+7UrFMke7aHq88/y81TDbNea//////kT/p/8yi2nnc2suZZNmUgANkFNigAQswxA//syxCYAB0EPdcYEV1jtom18YIrgFIpp7LJrjNbPfjsz7B42QCBl7eNs2QIa9l/U+Wi9cvT//+uvuqlh3GU1rZ7PyIZNWWQKIJqSqTQpIZixclQy8nlMMHrU9Eco0g1DCNzIbK/6o1pk9maa6P6bf/9H/////+owoNU5GXNZdVkzEPM0thdOrcJQADTHiQAhupxAgTtEPzgYEg1zgf/7MsQvAAeNE2/0koABqaZt/xKAAHi4qDUGysfYLw7EpRtB6pwpli99jXW5sc9TeWMGw1wU1NWeZ/pwNlER5uaibm0kbxV1XGOuIf5zOTEcUMrjMT//lheP/2FDBd2qqqm7mJqZiZi7bbWyWyABRF9XUisVpLTMpCgLDaQIgZObqtY1LzjR4G8RR9HcCYQzxISxFSeRVTQmkGqmsW7/+zDEH4AN1NmX+PWAEO6Hrj+SMADnKtttuumR5oSZNpiz/HZqdl6b67uWo307lV2+53fxupiSqINQ+XUHAkYyrgz1kmbm3UxCKbhKIHBYyJkIOBoVVpYVNpqoccKluwETYUU4DBp5Hfw0WJFg6sY1sEtYVpDXnlt//3KPDAVem9WM3byoUwdJJAYrSSLpBI0skFdSZDNCsOJWkmb/+zLEDYAHhENl4wRwQO4IbLwEjDjVj1yhGUE7u8y54ueIBqnpjGOBy1W5S3v5NulPDQmBufQGdvblux5kIAALSEZ9hwy6DCQrgoTrpt5xyr9k1GBEF3PQ/xesiMY5KDRcqn09zXrINCGkgEdFaLhAEUoM7u/rqFmpRAw4CZZrHuxAKCR/SRNWg2H2gkhH/5GRiY6AwZ4TvnBswFxG//syxBWAB2xda+CYY8DiBW28FJgYu9c4vZX7AJtXZexvoKKHc1P93buXDattAMMgAEoJt84JJUAEQc40WjZdhw+oobWD4jCzng+uUoSF0KKEYgdpz9ja1+v/+cYb12iIdnVkSWNomCqsBYHRLCwQCwWx/fLg4g0IylpstD6rT367G0qhdLLz0KGJz/rR4IZhEex2bHAzQLbrvbHE+f/7MsQfgAuZFXfmGFpQ64iwfJMNioAkS6Irq5k4giSRdrM1+pHvVH/Tvpr2T/0rMw43piqq6qnVbY5AMNiyCQByQUjAVA8ZiDYhSkeEFLs+qWfbJAZQJhEis3hRVbHqOFgKOW60kXk8f///QvzieZmZh2ZP74xNM7RZ6GtCJGSFGL6qZVwRF0CE0NBLIHsYESCIGnHCKgICgnURhV7/+zDEF4AIYDd5wLzBUQAGbbwWJBLyJRgdeBijHIPJBNzhr/Qqz/kn6VeHd2VVJIkkiCMWCMWT0jDZQQnSyAX6pVYq3VNIWwjMgw0KBuKiJriqmJWqYZdM0LqJyBK4Nt7Dc49q/rOBJ+ma3e/tuWcSZIYq3MOwOjRKLEQyTiiJCMrIZLsNWNIhpRoq40wO4JcNrcCj0Fmrc0t87Wn/+zLEGYAHhDNn4aUkwOqIrDwAmADAJHvyOp+ErMsFVt1uRLVJwocAvMDl7u8tJLUXzTsRdf2ism1kguUGn7yi6SlZVKhdYoYLh7VQ2YJpC6rTtF39ZoVdogqazdl4RJNkDDz5x/vLDUejqxqLtp5l4Oh8Digu51wFQLMS6GHguaexKg8KhYAo3UGVN///O7l2DYfCsV8xMiAAAAHC//syxCIABuwvY/SxgAG/o+jzFrAAjnzcFzteTB9eQXjvAg3eAeN4OlVWSidJZXA/DaCSQo6/2mpDmhaOR3FZAGhP/jIQkWSSGOnFThu2P/yWYJk2h6AoUuOmznjx/+4YG4+sg6okqw9yiyP///SYRR1okj/2w952Kv5jcxspZSzGhQFylLTL/9SlZAICYMBCpYYCYxjP/loGAiy4mv/7MMQSA8ZAyOocAQAIAAA0gAAABBSIb//kd0F+KbCGQvNyTEFNRTMuMTAxIChiZXRhIDMpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqg==',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  paper_tear: 0.26,
  coin_cash: 0.48,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'paper_tear', frame: 24, vol: 0.48, rate: 0.96 }, // 第 1 条机密黑条拉开解密
  { name: 'paper_tear', frame: 52, vol: 0.52, rate: 1.03 }, // 第 2 条机密黑条拉开解密
  { name: 'coin_cash', frame: 80, vol: 0.58 }, // 末条底价机密全面揭晓
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.6, overrides }) => {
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

export default function RedactRevealBars(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const t = Math.max(0, frame - cfg.startFrame);
  const total = Math.max(1, durationInFrames - cfg.startFrame);

  const isDark = cfg.theme === 'darkroom';
  const palette = isDark
    ? {
        bgGradient:
          'radial-gradient(ellipse 82% 70% at 50% 42%, #1C202A 0%, #0A0C10 80%)',
        surface: '#171A22',
        surfaceBorder: 'rgba(255, 255, 255, 0.12)',
        ink: '#F5F5F7',
        muted: 'rgba(245, 245, 247, 0.66)',
        accent: cfg.accentColor || '#FACC15',
        shadow: '0 26px 70px rgba(0, 0, 0, 0.52)',
      }
    : {
        bgGradient:
          'radial-gradient(ellipse 85% 75% at 50% 38%, #FAF9F4 0%, #E9E5DB 84%)',
        surface: '#FFFFFF',
        surfaceBorder: 'rgba(24, 24, 27, 0.10)',
        ink: '#18181B',
        muted: '#52525B',
        accent: cfg.accentColor || '#C83E2B',
        shadow: '0 22px 60px rgba(24, 24, 27, 0.14)',
      };

  const safeLines = (cfg.lines.length ? cfg.lines : DEFAULT_LINES).slice(0, 5);
  const count = Math.max(1, safeLines.length);
  const lead = Math.round(fps * 0.35);
  const revealDur = Math.max(10, Math.round(fps * 0.42));
  const usable = Math.max(1, total - lead - Math.round(fps * 0.8));
  const step = usable / count;

  const barColor = isDark ? '#F4F4F5' : '#141417';
  const secretBg = isDark ? 'rgba(250, 204, 21, 0.16)' : 'rgba(200, 62, 43, 0.11)';

  const cardEnter = spring({
    frame: t,
    fps,
    config: { damping: 20, stiffness: 150, mass: 0.9 },
  });
  const exitDur = Math.min(12, Math.round(total * 0.08));
  const exitOpacity = interpolate(t, [total - exitDur, total], [1, 0], {
    ...CLAMP,
    easing: Easing.in(Easing.quad),
  });

  return (
    <AbsoluteFill style={{ background: palette.bgGradient, overflow: 'hidden' }}>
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
          fontFamily: cfg.fontFamily,
          opacity: exitOpacity,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '72px 160px 158px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 1460,
            backgroundColor: palette.surface,
            border: `1.5px solid ${palette.surfaceBorder}`,
            borderRadius: 24,
            boxShadow: palette.shadow,
            padding: '64px 80px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            gap: 38,
            opacity: cardEnter,
            transform: `translateY(${((1 - cardEnter) * 20).toFixed(2)}px)`,
          }}
        >
          {cfg.headline ? (
            <div
              style={{
                fontSize: 38,
                fontWeight: 800,
                color: palette.muted,
                paddingBottom: 22,
                borderBottom: `1.5px solid ${palette.surfaceBorder}`,
              }}
            >
              {cfg.headline}
            </div>
          ) : null}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
            {safeLines.map((line, i) => {
              const startAt = line.revealAtFrame ?? Math.round(lead + i * step);
              const revealed = interpolate(t, [startAt, startAt + revealDur], [0, 1], {
                ...CLAMP,
                easing: Easing.inOut(Easing.cubic),
              });

              return (
                <div
                  key={`${i}-${line.secret}`}
                  style={{
                    fontSize: 48,
                    fontWeight: 700,
                    lineHeight: 1.45,
                    color: palette.ink,
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'baseline',
                    gap: '0 10px',
                  }}
                >
                  {line.prefix ? <span>{line.prefix}</span> : null}
                  <span
                    style={{
                      position: 'relative',
                      display: 'inline-block',
                      padding: '2px 14px',
                      borderRadius: 8,
                      backgroundColor: revealed > 0.1 ? secretBg : 'transparent',
                    }}
                  >
                    <span
                      style={{
                        color: palette.accent,
                        fontWeight: 900,
                        visibility: revealed > 0 ? 'visible' : 'hidden',
                        clipPath:
                          revealed >= 1
                            ? undefined
                            : `inset(-20% ${((1 - revealed) * 100).toFixed(2)}% -20% -20%)`,
                      }}
                    >
                      {line.secret}
                    </span>
                    {revealed < 1 ? (
                      <span
                        style={{
                          position: 'absolute',
                          left: -4,
                          right: -4,
                          top: '8%',
                          bottom: '6%',
                          backgroundColor: barColor,
                          borderRadius: 6,
                          transformOrigin: 'right center',
                          transform: `scaleX(${(1 - revealed).toFixed(4)})`,
                        }}
                      />
                    ) : null}
                  </span>
                  {line.suffix ? <span>{line.suffix}</span> : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
