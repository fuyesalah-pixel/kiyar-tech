/**
 * Official Kiyar Tech brand mark.
 * Geometry matches the provided KIYAR TECH logo:
 * - Slate rounded square
 * - White "K" stroke
 * - Orange node at top-right
 */
export function BrandMark({ size = 44, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <rect x="0" y="0" width="120" height="120" rx="28" fill="var(--slate)" />
      <rect x="30" y="26" width="14" height="68" rx="7" fill="#FFFFFF" />
      <path d="M50 62 L78 34" stroke="#FFFFFF" strokeWidth="14" strokeLinecap="round" fill="none" />
      <path d="M50 58 L84 92" stroke="#FFFFFF" strokeWidth="14" strokeLinecap="round" fill="none" />
      <circle cx="90" cy="28" r="10" fill="var(--accent)" />
    </svg>
  )
}

export function BrandWordmark({ size = 44, showTagline = false, light = false }) {
  return (
    <span className="brand-lockup" style={{ display: 'inline-flex', alignItems: 'center', gap: size * 0.32 }}>
      <BrandMark size={size} />
      <span className="brand-wordmark" style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
        <span
          style={{
            fontFamily: 'var(--font)',
            fontWeight: 800,
            fontSize: size * 0.46,
            letterSpacing: '0.04em',
            color: light ? '#FFFFFF' : 'var(--slate)',
            textTransform: 'uppercase',
          }}
        >
          Kiyar <span style={{ color: 'var(--accent)' }}>Tech</span>
        </span>
        {showTagline && (
          <span
            style={{
              fontFamily: 'var(--font)',
              fontWeight: 500,
              fontSize: size * 0.2,
              letterSpacing: '0.22em',
              color: light ? 'rgba(255,255,255,0.65)' : 'var(--ink-muted)',
              textTransform: 'uppercase',
              marginTop: size * 0.16,
            }}
          >
            Digital Solutions
          </span>
        )}
      </span>
    </span>
  )
}
