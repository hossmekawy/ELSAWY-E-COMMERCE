interface GuaranteeBadgeProps {
  size?: number
}

export default function GuaranteeBadge({ size = 90 }: GuaranteeBadgeProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 90 90"
      role="img"
      aria-label="ضمان 3 سنوات — 3-Year Guarantee"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        {/* Stamp edge distress */}
        <filter id="gb-distress" x="-6%" y="-6%" width="112%" height="112%" colorInterpolationFilters="sRGB">
          <feTurbulence type="turbulence" baseFrequency="0.05 0.07" numOctaves={3} seed={7} stitchTiles="stitch" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale={1.2} xChannelSelector="R" yChannelSelector="G" />
        </filter>

        {/* Grain overlay — feComposite clips noise to the circle shape, no gray square bleed */}
        <filter id="gb-grain" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency={0.75} numOctaves={3} stitchTiles="stitch" result="noise" />
          <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1 0 0 0 0" in="noise" result="wn" />
          <feComposite in="wn" in2="SourceGraphic" operator="in" />
        </filter>

        {/*
          Top arc r=33: baseline sits just inside the inner ring (r=35.5).
          Characters extend outward ~6px → land in the ring band (r=33→39),
          clearly between inner ring (35.5) and outer ring (42). sweep=1 = clockwise 9→12→3.

          Bottom arc r=37: characters extend inward ~6px (r=37→31), well inside
          the circle. sweep=0 = CCW 9→6→3.
        */}
        <path id="gb-top" d="M 12,45 A 33,33 0 0,1 78,45" />
        <path id="gb-bot" d="M 8,45 A 37,37 0 0,0 82,45" />
      </defs>

      <g filter="url(#gb-distress)">
        {/* Outer ring */}
        <circle cx="45" cy="45" r="42" fill="none" stroke="#B91C1C" strokeWidth="3" />
        {/* Inner ring */}
        <circle cx="45" cy="45" r="35.5" fill="none" stroke="#B91C1C" strokeWidth="0.75" />

        {/* Curved top text — WARRANTY on the top arc, mirrors GUARANTEE at bottom */}
        <text fill="#B91C1C" fontSize="8" fontWeight="700" letterSpacing="2" fontFamily="inherit">
          <textPath href="#gb-top" startOffset="50%" textAnchor="middle">
            WARRANTY
          </textPath>
        </text>

        {/* Center diagonal banner */}
        <g transform="rotate(-8 45 45)">
          <rect x="5" y="36" width="80" height="18" rx="1" fill="#B91C1C" />
          <text
            x="45"
            y="45"
            textAnchor="middle"
            dominantBaseline="middle"
            fill="white"
            fontSize="13"
            fontWeight="700"
            fontFamily="inherit"
          >
            3 سنوات
          </text>
        </g>

        {/* Curved bottom text — Latin works correctly on textPath */}
        <text fill="#B91C1C" fontSize="7.5" fontWeight="600" letterSpacing="1.5" fontFamily="inherit">
          <textPath href="#gb-bot" startOffset="50%" textAnchor="middle">
            GUARANTEE
          </textPath>
        </text>
      </g>

      {/* Grain overlay at 15% opacity — clipped to circle by feComposite */}
      <circle cx="45" cy="45" r="42" fill="#B91C1C" filter="url(#gb-grain)" opacity="0.15" />
    </svg>
  )
}
