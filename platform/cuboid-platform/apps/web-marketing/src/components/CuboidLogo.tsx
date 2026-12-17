export function CuboidLogo({
  width = 40,
  height = 40,
  className = '',
}: {
  width?: number;
  height?: number;
  className?: string;
}) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Cuboid FX Logo"
    >
      <defs>
        <linearGradient id="cuboidBadgeBg" x1="12" y1="8" x2="108" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D4ED8" />
          <stop offset="55%" stopColor="#123B82" />
          <stop offset="100%" stopColor="#0A2252" />
        </linearGradient>
        <linearGradient id="cuboidTopFace" x1="60" y1="36" x2="60" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DBEAFE" />
        </linearGradient>
        <linearGradient id="cuboidLeftFace" x1="39" y1="52" x2="58" y2="82" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EFF6FF" />
          <stop offset="100%" stopColor="#BFDBFE" />
        </linearGradient>
        <linearGradient id="cuboidRightFace" x1="62" y1="52" x2="81" y2="82" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DBEAFE" />
          <stop offset="100%" stopColor="#93C5FD" />
        </linearGradient>
      </defs>

      {/* Brand-compliant Royal Cobalt tile with crisp Sapphire rim so logo pops on dark & light backgrounds */}
      <rect
        x="4"
        y="4"
        width="112"
        height="112"
        rx="26"
        fill="url(#cuboidBadgeBg)"
        stroke="#60A5FA"
        strokeOpacity="0.65"
        strokeWidth="2.5"
      />

      {/* Iconic Cuboid Split Shield Perimeter (Inverted High-Contrast White) */}
      <path
        d="M55.5 19.5 L25 32.5 V59.5 C25 78.5 38.5 92.8 55.5 100.5"
        stroke="#FFFFFF"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M64.5 19.5 L95 32.5 V59.5 C95 78.5 81.5 92.8 64.5 100.5"
        stroke="#FFFFFF"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Centered 3-Face Isometric Cube (Faithful to Cuboid LogoMark) */}
      {/* Top Diamond */}
      <polygon points="60,36 81,48 60,60 39,48" fill="url(#cuboidTopFace)" />
      {/* Left Vertical Face */}
      <polygon points="39,51.5 58.2,62.5 58.2,84.5 39,73.5" fill="url(#cuboidLeftFace)" />
      {/* Right Vertical Face */}
      <polygon points="81,51.5 61.8,62.5 61.8,84.5 81,73.5" fill="url(#cuboidRightFace)" />
    </svg>
  );
}
