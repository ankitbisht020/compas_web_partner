type Tone = 'color' | 'light';

const TONES = {
  // Navy line work with a terracotta needle, for light backgrounds.
  color: { line: '#1B2A3A', accent: '#C8623A', fill: '#FFFFFF', hub: '#FFFFFF' },
  // White line work with a peach needle, for navy backgrounds.
  light: { line: '#FFFFFF', accent: '#FFAE8C', fill: 'transparent', hub: '#1B2A3A' },
} as const;

/** The Monogram mark: compass points, a "C" arc and a diagonal needle (same as the app's). */
export function LogoMark({ size = 32, tone = 'color' }: { size?: number; tone?: Tone }) {
  const c = TONES[tone];
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <path d="M66.7 32.1A26 26 0 1 0 66.7 71.9" fill="none" stroke={c.line} strokeWidth={5} strokeLinecap="round" />
      <path d="M62 40A17 17 0 1 0 62 64" fill="none" stroke={c.accent} strokeWidth={5} strokeLinecap="round" />
      <polygon points="50,6 55,26 45,26" fill={c.fill} stroke={c.line} strokeWidth={3.5} strokeLinejoin="round" />
      <polygon points="50,98 55,78 45,78" fill={c.fill} stroke={c.line} strokeWidth={3.5} strokeLinejoin="round" />
      <polygon points="4,52 24,47 24,57" fill={c.fill} stroke={c.line} strokeWidth={3.5} strokeLinejoin="round" />
      <polygon points="24,81 52.6,54.4 47.4,49.6" fill={c.line} />
      <polygon points="80,20 52.6,54.4 47.4,49.6" fill={c.accent} stroke={c.line} strokeWidth={2.5} strokeLinejoin="round" />
      <circle cx={50} cy={52} r={4.5} fill={c.hub} stroke={c.line} strokeWidth={3} />
    </svg>
  );
}

/** Mark, wordmark and "for Organisers". */
export function Logo({ tone = 'color' }: { tone?: Tone }) {
  const text = tone === 'color' ? 'text-navy' : 'text-white';
  return (
    <div>
      <div className={`flex items-center gap-2 ${text}`}>
        <LogoMark size={32} tone={tone} />
        <span className="font-serif text-[22px] leading-none tracking-wide">COMPASS</span>
      </div>
      <p className={`mt-2 text-xs font-semibold ${tone === 'color' ? 'text-text-2' : 'text-white/80'}`}>for Organisers</p>
    </div>
  );
}
