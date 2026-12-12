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

const DIGIT_STRIP = [
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
];

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export const CONFIG = {
  title: '把隐形通道费全剥掉，真实结算底价惊人',
  value: '0.58',
  prefix: '¥',
  suffix: '元 / 天',
  subtitle: '对照前台 ¥38.00/月，单日真实拿货成本不到六毛钱',
  startFrame: 6,
  baseStopFrame: 32,
  staggerFrames: 8,
  accentColor: '#D9481E',
  background: '#0F172A',
  fontFamily: SYSTEM_SANS,
  monoFontFamily: SYSTEM_MONO,

  muted: false,
  sfxVolume: 0.68,
  sfxOverrides: {} as Record<string, string>,
};


// === TALK-STAGE-KIT SFX ENGINE ===
const CARD_SFX_URIS: Record<string, string> = {
  reel_stop: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAGAAAEYgBNTU1NTU1NTU1NTU1NTU1NcHBwcHBwcHBwcHBwcHBwcHCUlJSUlJSUlJSUlJSUlJSUuLi4uLi4uLi4uLi4uLi4uLjc3Nzc3Nzc3Nzc3Nzc3Nzc3P////////////////////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAO+AAAAAAAABGIcIJXYAAAAAAD/+zDEAAAHBEE4VYSAASAQ7fcyoAIAYANI1vAhByweKGwSvHTa/FMX3Yeu9nb935QAcAYGwTFaPVEArFaNvRACAPnxACDogDGo50YIdDaAP2oGHwHA4GAAAAABgBGmI6IMulZK8EAVxYmqinUNtwxyBJ+MC206F6BN4RCsAt2MURYihFDP/BucYiKK/+PTiElkP6AmCKoBxTjAABf/+zLEAwIIMDM2/cMAKPkF446yIAC5I1LkKhQxyZjWMoPd8I5yujOpQMPBNCGCGvX4zDtmVAEJw4klsU6KTCjkw3FQNFUBXCmILsU4a3ftf8AAAJgLYvwkM+4hSAUZ6YkkAk+QgooKifmGpdGpdlMGAhQdEoNB0qCobeCoKxKCsRAziJlKaujMfosss+3/ov+MQaIwoxQF/3HpSIiM//syxAcACLyXTBm5AAEejKu3MvACxVv+efg8y2MoEcQYXwPNBvblwnEw/MTaLM9A0XFbk2RAg//lstFcvF3+/pF4xETfygjDBr/mStsiKAIllsttggAAAAAAByGkgSLbYZF8EiJ5KkyfP2IMYaPeoaOq8J8XMJKBowanMQw4EbBg4/ZT1iL6dfPn28byuaLuK8JeLrq1/K4YBmDEX//7MsQEAAgYu0oZuYABHY+ogzjQAP2XmRBBpEh/1OHZSRowBmjADgC1f3C94guL7/FKDKEaOP/ybKROGBj/+T51I0Uj//m4mCAD/5M4ZMOBsaBrO3ZaFswuKDGqkKoIcC4iCePgZhMNGh14JI8wIAWWAFEAPwDmE6MWBPRwiUki5jxjE4liayLJedLpkpKr/Owkn9qlVQBRww7jhKb/+zDEA4EGuD8WXZGAASCiH9jwjQEs+ru2dVqarS2dZv7O3cIxhgJxNE+4mg9USOkTsFeeOuMPDSlcZ3+v7rda3FavoBAAGBORyMyVYpZZWGiXWFhekdhwM2zqqxp+3GhsepSa0tSX61JjwoCrVVgrnV9m6vsx+TRyZmMmh7cZm+NyoKaplPcMN8FJKgDYS0BdQCLE1EhsMiECeFT/+zLECAAJJFDwDD0gSMsL1uTzDGF1EqoKsTJUtwifisGrSautW3FliqGUklpKopkqliUWlL5uMnXTHY+w8Z8LhXxuWuHWFRf6aK+KyblIQiRdYAK6USLUA8YtEkDFwtVLLY5GUoIFUMjstjkassBOJRA1cNVFVTKqSrttWqmyrFdMQU1FMy4xMDEgKGJldGEgMylVVVVVVVVVVVVV',
  coin_cash: 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYyLjE5LjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAAUAAAM9AAaGhoaJiYmJiYyMjIyMj4+Pj4+SkpKSkpWVlZWVmJiYmJibm5ubm56enp6eoeHh4eHk5OTk5Ofn5+fn6urq6urt7e3t7fDw8PDw8/Pz8/P29vb29vn5+fn5/Pz8/Pz//////8AAAAATGF2YzYyLjM1AAAAAAAAAAAAAAAAJAUQAAAAAAAADPS4YYUHAAAAAAD/+zDEAAAG/PExFBEACReT7v8EYAIAA7AA//43P87znf5Dnf85znfbqd6ZCanOd/U5zzn+d5CNU553o3Q7oQk7kAxbwHYB+AAAAZYAEAAO4PEOzqqKrW1xxxBoAAfzt3AIAw5Mn0R64kmWSAX3sQeKjTKlA8tLMYpmfD+zHf5q83Y1PGz/umDJsYmsw0XFz//P+A3/n07n4T/tv/j/+zLEBIAH6TVaGAQAAScSrncKsAKt5vnr/iSF0jSKS3k89iKiIvlDdYop+9dp3sTzd7tRxxUB6MOVMtLT9CxQgz/zkNY4BX/6+ibA2Gw2u0stjSRSCQKIA8SAlM4m5sWBDrLexe0DGmTRmUTuhjH0PgDApgn9/dRPvvs0j6283zsOA+9xaZ6SByoyQvNzi/360EfIkfx//9v9BZZb//syxAQACFSFkbhjABEWDe+/njACHG4kGgACi+35ATHaQ5M0zJcxze+WO8V/0ZRqbfK/fttb/lv984iRlfKrqDwCUBWsWmMFXIYzzH4Sf1xdTDu7MkkSRVDdQ/iYrB4syFl9fvVbAzDgvGYCMIHBiHBSTpqqNhm7lNdvuqhxctOwEeEqTs9XIrhpD//UanlFQ1Xip0qqzey9unYomv/7MsQDgAgEN2nmJGiBGAlsfBYMMEQGFg9hUOZzYr0XmBYkHXktIyRaPKxAjKnqNqojDJlIYC54iudg4LjXHEkTXtW3VLQ5cb3PYzQ+hL5fVV3DpaQUDQ2rQkwtHZoT4SyyfmMMR4SgoOI5B1VOm5gseAoHACi4wECI82D8wYcpTiiHHz6Xk3n1s03TBReuiPerGPTVvclkh3RG2QT/+zDEBAAIJG1p5JhnARYJL/zzDVIODqZG0iGqUgndgMLThAgnbGJ/ueiE7i5n+iIUXfMQxoQiEVCj32GOisfNv15xOKBANEAGPveGNfVFTMw7uq2NtpUVZCnO5bVqsVSHKVpWjg2AoBLMIbetNqyzqsLIpSIGIzY0LgwQcGKwuTPwiGFGlnWLgS50lPlFIVWLyf96zeyamYdHGij/+zLEBAAIEFtx5IRyAR+GbbwWGCkKJFQJbAMkmQLYSERtukgYYxRyU01JUpu85sR3ijPiVxAxFToQDdqEvY14hNvtZJLCPpldyLfrcWnf36qXg3IiUcDPE7wEB0EAQB8srLTihEgDKRolXPuwFSRdMKRcNrqc28Rs/KF2tfVs5mvvq3nV5ukrTJ1sS+kHkKPe7/8z/1XP7vyrh11y//syxAOAB8yXd+SEcMDrhe38ZiQIZJAxZRgBhNp0DIYPDqTSskZjXZIwounQSsrRsSYqxFk4Xm/P0nSUwRhCNOFGfwoCtQoQ1Ie4/Vn/3blO6VoggYUEHg4FkD59oLEqwusSBdIuTWeunAY+beLCN9iAAiFlKaqx2Kl0WVEHn9G9p11qe7/6lYmYmIdlWRpIigqHQxHcJmrFxcLlSf/7MsQKgAeMO3fmJEkQ6QXt/ASAOkWDQ1BNddic3bk8SepNkUiE01MdWLEs9UJrQ0FBthYsv7cY3b/+k6EREw7spxtJFYAk0JWnxgAVXDjSxEiR7cioMPah5ETzrCxt0X40LcaNQsaNrrirr8S9O1jUC3LHdijCCrvLy6lrGWQcEmrLuvlQcYIGsmjJNFqezebUgqmbGYaKtOiz7VP/+zDEEwAHfD1f4ATAAO+PbLwBDAgEIhUgsLuwmUqZigo1gvpFDi91CKs0GBth11LfxJIgFE7jSe4QVAsDcFxQTEhiTxQx4UxLUmEOxMVPvPkUcoTR9iV6xDRBFRs2l4VMyZDGAJmuCwy82pc3GUAYMgdnr5UBBgAVQa3ghEGIA/lHCeTTewWAZQIIKE8QODyQ877pQzqc9c+LpIL/+zLEGoAHbDdh4JgFgNOHsHQzCLIWsCUlKmV7//+7WSNhKjcUDlg8Cos5CI7vnOLSUnD0BBAzch6kHxwREInfKH34q5n/3TkpTmBzpDv1ZOoGiIdzRE5UAJn5BgdlQ+bYJIlCsPALbW0Edcyu+7UrFMke7aHq88/y81TDbNea//////kT/p/8yi2nnc2suZZNmUgANkFNigAQswxA//syxCYAB0EPdcYEV1jtom18YIrgFIpp7LJrjNbPfjsz7B42QCBl7eNs2QIa9l/U+Wi9cvT//+uvuqlh3GU1rZ7PyIZNWWQKIJqSqTQpIZixclQy8nlMMHrU9Eco0g1DCNzIbK/6o1pk9maa6P6bf/9H/////+owoNU5GXNZdVkzEPM0thdOrcJQADTHiQAhupxAgTtEPzgYEg1zgf/7MsQvAAeNE2/0koABqaZt/xKAAHi4qDUGysfYLw7EpRtB6pwpli99jXW5sc9TeWMGw1wU1NWeZ/pwNlER5uaibm0kbxV1XGOuIf5zOTEcUMrjMT//lheP/2FDBd2qqqm7mJqZiZi7bbWyWyABRF9XUisVpLTMpCgLDaQIgZObqtY1LzjR4G8RR9HcCYQzxISxFSeRVTQmkGqmsW7/+zDEH4AN1NmX+PWAEO6Hrj+SMADnKtttuumR5oSZNpiz/HZqdl6b67uWo307lV2+53fxupiSqINQ+XUHAkYyrgz1kmbm3UxCKbhKIHBYyJkIOBoVVpYVNpqoccKluwETYUU4DBp5Hfw0WJFg6sY1sEtYVpDXnlt//3KPDAVem9WM3byoUwdJJAYrSSLpBI0skFdSZDNCsOJWkmb/+zLEDYAHhENl4wRwQO4IbLwEjDjVj1yhGUE7u8y54ueIBqnpjGOBy1W5S3v5NulPDQmBufQGdvblux5kIAALSEZ9hwy6DCQrgoTrpt5xyr9k1GBEF3PQ/xesiMY5KDRcqn09zXrINCGkgEdFaLhAEUoM7u/rqFmpRAw4CZZrHuxAKCR/SRNWg2H2gkhH/5GRiY6AwZ4TvnBswFxG//syxBWAB2xda+CYY8DiBW28FJgYu9c4vZX7AJtXZexvoKKHc1P93buXDattAMMgAEoJt84JJUAEQc40WjZdhw+oobWD4jCzng+uUoSF0KKEYgdpz9ja1+v/+cYb12iIdnVkSWNomCqsBYHRLCwQCwWx/fLg4g0IylpstD6rT367G0qhdLLz0KGJz/rR4IZhEex2bHAzQLbrvbHE+f/7MsQfgAuZFXfmGFpQ64iwfJMNioAkS6Irq5k4giSRdrM1+pHvVH/Tvpr2T/0rMw43piqq6qnVbY5AMNiyCQByQUjAVA8ZiDYhSkeEFLs+qWfbJAZQJhEis3hRVbHqOFgKOW60kXk8f///QvzieZmZh2ZP74xNM7RZ6GtCJGSFGL6qZVwRF0CE0NBLIHsYESCIGnHCKgICgnURhV7/+zDEF4AIYDd5wLzBUQAGbbwWJBLyJRgdeBijHIPJBNzhr/Qqz/kn6VeHd2VVJIkkiCMWCMWT0jDZQQnSyAX6pVYq3VNIWwjMgw0KBuKiJriqmJWqYZdM0LqJyBK4Nt7Dc49q/rOBJ+ma3e/tuWcSZIYq3MOwOjRKLEQyTiiJCMrIZLsNWNIhpRoq40wO4JcNrcCj0Fmrc0t87Wn/+zLEGYAHhDNn4aUkwOqIrDwAmADAJHvyOp+ErMsFVt1uRLVJwocAvMDl7u8tJLUXzTsRdf2ism1kguUGn7yi6SlZVKhdYoYLh7VQ2YJpC6rTtF39ZoVdogqazdl4RJNkDDz5x/vLDUejqxqLtp5l4Oh8Digu51wFQLMS6GHguaexKg8KhYAo3UGVN///O7l2DYfCsV8xMiAAAAHC//syxCIABuwvY/SxgAG/o+jzFrAAjnzcFzteTB9eQXjvAg3eAeN4OlVWSidJZXA/DaCSQo6/2mpDmhaOR3FZAGhP/jIQkWSSGOnFThu2P/yWYJk2h6AoUuOmznjx/+4YG4+sg6okqw9yiyP///SYRR1okj/2w952Kv5jcxspZSzGhQFylLTL/9SlZAICYMBCpYYCYxjP/loGAiy4mv/7MMQSA8ZAyOocAQAIAAA0gAAABBSIb//kd0F+KbCGQvNyTEFNRTMuMTAxIChiZXRhIDMpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqg==',
};

const CARD_SFX_DURATIONS: Record<string, number> = {
  reel_stop: 0.122,
  coin_cash: 0.48,
};

const CARD_SFX_CUES: Array<{ name: string; frame: number; vol: number; rate?: number }> = [
  { name: 'reel_stop', frame: 32, vol: 0.62, rate: 0.95 }, // 第 1 位数字滚轮急停锁死
  { name: 'reel_stop', frame: 40, vol: 0.66, rate: 1.02 }, // 第 2 位数字滚轮急停锁死
  { name: 'reel_stop', frame: 48, vol: 0.7, rate: 1.08 }, // 第 3 位数字滚轮急停锁死
  { name: 'coin_cash', frame: 52, vol: 0.68 }, // 底座震颤锁定真实底价
];

const StageSfxLayer: React.FC<{
  volume?: number;
  overrides?: Record<string, string>;
}> = ({ volume = 0.68, overrides }) => {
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

export default function SlotMachinePrice(props?: Partial<typeof CONFIG>) {
  const cfg = { ...CONFIG, ...props };
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = Math.min(width / 1920, height / 1080);

  const chars = String(cfg.value).split('');
  const digitIndices = chars
    .map((c, idx) => (/\d/.test(c) ? idx : -1))
    .filter((idx) => idx >= 0);

  const lastStopFrame =
    cfg.baseStopFrame + Math.max(0, digitIndices.length - 1) * cfg.staggerFrames;

  const enterProgress = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const slamImpact = spring({
    frame: Math.max(0, frame - (lastStopFrame + 4)),
    fps,
    config: { damping: 11, stiffness: 260 },
  });

  const subtitleProgress = spring({
    frame: Math.max(0, frame - (lastStopFrame + 10)),
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  const digitCount = Math.max(1, chars.length);
  const cellHeight = digitCount > 6 ? 180 : 216;
  const cellWidth = digitCount > 6 ? 116 : 148;
  const fontSize = digitCount > 6 ? 128 : 156;

  const housingScale =
    frame >= lastStopFrame + 4
      ? 1 + Math.sin(clamp01(slamImpact) * Math.PI) * 0.035
      : 0.94 + enterProgress * 0.06;

  let digitRank = 0;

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
          background: cfg.background,
          overflow: 'hidden',
          fontFamily: cfg.fontFamily,
        }}
      >
        {cfg.title ? (
          <div
            style={{
              position: 'absolute',
              top: 96,
              left: 120,
              right: 120,
              textAlign: 'center',
              fontFamily: cfg.fontFamily,
              fontSize: 56,
              fontWeight: 900,
              color: '#F8FAFC',
              letterSpacing: '0.02em',
              opacity: enterProgress,
              transform: `translateY(${(1 - enterProgress) * 18}px)`,
            }}
          >
            {cfg.title}
          </div>
        ) : null}

        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: cfg.title ? 40 : 0,
            paddingBottom: 70,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              padding: '38px 54px',
              borderRadius: 34,
              background: '#182234',
              border: `3px solid ${
                frame >= lastStopFrame ? cfg.accentColor : 'rgba(248, 250, 252, 0.14)'
              }`,
              boxShadow:
                frame >= lastStopFrame
                  ? `0 32px 84px rgba(0, 0, 0, 0.55), 0 0 60px ${cfg.accentColor}38`
                  : '0 28px 72px rgba(0, 0, 0, 0.45)',
              transform: `scale(${housingScale})`,
              opacity: enterProgress,
            }}
          >
            {cfg.prefix ? (
              <div
                style={{
                  fontFamily: cfg.monoFontFamily,
                  fontSize: Math.round(fontSize * 0.68),
                  fontWeight: 900,
                  color: '#FACC15',
                  marginRight: 6,
                  lineHeight: 1,
                }}
              >
                {cfg.prefix}
              </div>
            ) : null}

            {chars.map((char, idx) => {
              const isDigit = /\d/.test(char);
              if (!isDigit) {
                return (
                  <div
                    key={`sep-${idx}`}
                    style={{
                      fontFamily: cfg.monoFontFamily,
                      fontSize: Math.round(fontSize * 0.85),
                      fontWeight: 900,
                      color: '#F8FAFC',
                      lineHeight: 1,
                      padding: '0 4px',
                      alignSelf: 'flex-end',
                      marginBottom: 24,
                    }}
                  >
                    {char}
                  </div>
                );
              }

              const rank = digitRank;
              digitRank += 1;
              const targetDigit = Number(char);
              const stopFrame = cfg.baseStopFrame + rank * cfg.staggerFrames;
              const targetRow = 20 + targetDigit;

              const spinProgress = interpolate(
                frame,
                [cfg.startFrame, stopFrame],
                [0, 1],
                {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                  easing: Easing.out(Easing.cubic),
                },
              );

              const bounceSpring = spring({
                frame: Math.max(0, frame - stopFrame),
                fps,
                config: { damping: 10, stiffness: 320 },
              });

              const overshootOffset =
                frame >= stopFrame
                  ? (1 - bounceSpring) *
                    18 *
                    Math.sin(clamp01((frame - stopFrame) / 8) * Math.PI)
                  : 0;

              const translateY = -(spinProgress * targetRow * cellHeight) + overshootOffset;
              const isLocked = frame >= stopFrame;
              const lockFlash = isLocked
                ? interpolate(frame, [stopFrame, stopFrame + 10], [0.55, 0], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  })
                : 0;

              return (
                <div
                  key={`reel-${idx}`}
                  style={{
                    width: cellWidth,
                    height: cellHeight,
                    borderRadius: 20,
                    background: '#0B1220',
                    border: isLocked
                      ? `2.5px solid ${cfg.accentColor}`
                      : '2px solid rgba(255, 255, 255, 0.12)',
                    position: 'relative',
                    overflow: 'hidden',
                    boxShadow:
                      'inset 0 14px 24px rgba(0,0,0,0.65), inset 0 -14px 24px rgba(0,0,0,0.65)',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      top: 0,
                      transform: `translateY(${translateY}px)`,
                    }}
                  >
                    {DIGIT_STRIP.map((d, dIdx) => (
                      <div
                        key={`d-${dIdx}`}
                        style={{
                          height: cellHeight,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontFamily: cfg.monoFontFamily,
                          fontSize,
                          fontWeight: 900,
                          fontVariantNumeric: 'tabular-nums',
                          color: isLocked ? '#FACC15' : '#F8FAFC',
                        }}
                      >
                        {d}
                      </div>
                    ))}
                  </div>

                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background:
                        'linear-gradient(180deg, rgba(11,18,32,0.78) 0%, rgba(11,18,32,0) 24%, rgba(11,18,32,0) 76%, rgba(11,18,32,0.78) 100%)',
                      pointerEvents: 'none',
                    }}
                  />

                  {lockFlash > 0.01 ? (
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background: cfg.accentColor,
                        opacity: lockFlash * 0.35,
                        pointerEvents: 'none',
                      }}
                    />
                  ) : null}
                </div>
              );
            })}

            {cfg.suffix ? (
              <div
                style={{
                  fontFamily: cfg.fontFamily,
                  fontSize: Math.round(fontSize * 0.44),
                  fontWeight: 800,
                  color: '#F8FAFC',
                  marginLeft: 6,
                  alignSelf: 'flex-end',
                  marginBottom: 22,
                }}
              >
                {cfg.suffix}
              </div>
            ) : null}
          </div>

          {cfg.subtitle ? (
            <div
              style={{
                marginTop: 44,
                fontFamily: cfg.fontFamily,
                fontSize: 38,
                fontWeight: 700,
                color: '#F8FAFC',
                opacity: subtitleProgress,
                transform: `translateY(${(1 - subtitleProgress) * 20}px)`,
                letterSpacing: '0.02em',
              }}
            >
              {cfg.subtitle}
            </div>
          ) : null}
        </div>
      </div>
      {!(props?.muted ?? CONFIG.muted) && (props?.sfxVolume ?? CONFIG.sfxVolume) > 0 && (
        <StageSfxLayer volume={props?.sfxVolume ?? CONFIG.sfxVolume} overrides={props?.sfxOverrides ?? CONFIG.sfxOverrides} />
      )}
    </AbsoluteFill>
  );
}
