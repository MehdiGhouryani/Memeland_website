type MemeLandEmblemSceneProps = {
  alt: string;
};

/**
 * Decorative, vector-built brand artwork for the About page.
 *
 * The scene deliberately reuses the approved geometric M identity rather than
 * introducing a second mascot or a token-like coin illustration.
 */
export function MemeLandEmblemScene({ alt }: MemeLandEmblemSceneProps) {
  return (
    <div className="memeland-emblem-scene" role="img" aria-label={alt}>
      <svg
        className="memeland-emblem-scene__artwork"
        viewBox="0 0 640 560"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <radialGradient id="memeland-scene-aura">
            <stop offset="0" stopColor="var(--scene-aura-core)" />
            <stop offset=".52" stopColor="var(--scene-aura-mid)" />
            <stop offset="1" stopColor="var(--scene-aura-edge)" />
          </radialGradient>
          <linearGradient id="memeland-scene-orbit" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--scene-orbit-start)" stopOpacity=".08" />
            <stop offset=".48" stopColor="var(--scene-orbit-mid)" />
            <stop offset="1" stopColor="var(--scene-orbit-end)" stopOpacity=".12" />
          </linearGradient>
          <linearGradient id="memeland-scene-metal" x1=".12" y1="0" x2=".9" y2="1">
            <stop offset="0" stopColor="var(--scene-metal-light)" />
            <stop offset=".34" stopColor="var(--scene-metal-mid)" />
            <stop offset=".68" stopColor="var(--scene-metal-deep)" />
            <stop offset="1" stopColor="var(--scene-metal-shadow)" />
          </linearGradient>
          <linearGradient id="memeland-scene-metal-edge" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="var(--scene-edge-start)" />
            <stop offset=".5" stopColor="var(--scene-edge-mid)" />
            <stop offset="1" stopColor="var(--scene-edge-end)" />
          </linearGradient>
          <linearGradient id="memeland-scene-emblem" x1=".12" y1="0" x2=".86" y2="1">
            <stop offset="0" stopColor="var(--scene-emblem-highlight)" />
            <stop offset=".28" stopColor="var(--scene-emblem-light)" />
            <stop offset=".64" stopColor="var(--scene-emblem-mid)" />
            <stop offset="1" stopColor="var(--scene-emblem-deep)" />
          </linearGradient>
          <linearGradient id="memeland-scene-emblem-side" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--scene-side-light)" />
            <stop offset="1" stopColor="var(--scene-side-deep)" />
          </linearGradient>
          <linearGradient id="memeland-scene-glass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--scene-glass-light)" stopOpacity=".76" />
            <stop offset=".48" stopColor="var(--scene-glass-mid)" stopOpacity=".22" />
            <stop offset="1" stopColor="var(--scene-glass-deep)" stopOpacity=".08" />
          </linearGradient>
          <filter id="memeland-scene-soft-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="16" />
          </filter>
          <filter id="memeland-scene-tight-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
          <filter id="memeland-scene-shadow" x="-40%" y="-40%" width="180%" height="200%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="13" result="blur" />
            <feOffset dy="17" result="offset" />
            <feComponentTransfer>
              <feFuncA type="linear" slope=".34" />
            </feComponentTransfer>
            <feMerge>
              <feMergeNode />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <circle cx="320" cy="270" r="222" fill="url(#memeland-scene-aura)" opacity=".9" />
        <circle cx="320" cy="270" r="150" fill="var(--scene-inner-glow)" filter="url(#memeland-scene-soft-glow)" />

        <g className="memeland-emblem-scene__orbit memeland-emblem-scene__orbit--outer">
          <ellipse
            cx="320"
            cy="278"
            rx="238"
            ry="88"
            fill="none"
            stroke="url(#memeland-scene-orbit)"
            strokeWidth="2"
          />
          <ellipse
            cx="320"
            cy="278"
            rx="238"
            ry="88"
            fill="none"
            stroke="var(--scene-orbit-fine)"
            strokeWidth="1"
            strokeDasharray="2 15"
            strokeLinecap="round"
          />
        </g>
        <g className="memeland-emblem-scene__orbit memeland-emblem-scene__orbit--inner">
          <ellipse
            cx="320"
            cy="278"
            rx="190"
            ry="124"
            fill="none"
            stroke="var(--scene-orbit-soft)"
            strokeWidth="1.5"
          />
        </g>

        <g className="memeland-emblem-scene__particles" aria-hidden="true">
          <circle cx="122" cy="251" r="4" fill="var(--scene-particle)" />
          <circle cx="122" cy="251" r="12" fill="var(--scene-particle)" opacity=".38" filter="url(#memeland-scene-tight-glow)" />
          <circle cx="521" cy="216" r="3" fill="var(--scene-particle-warm)" />
          <circle cx="521" cy="216" r="10" fill="var(--scene-particle-warm)" opacity=".35" filter="url(#memeland-scene-tight-glow)" />
          <circle cx="474" cy="363" r="3.5" fill="var(--scene-particle)" />
          <circle cx="176" cy="391" r="2.5" fill="var(--scene-particle-warm)" />
          <path d="M318 88v20m-10-10h20" stroke="var(--scene-particle)" strokeWidth="1.5" strokeLinecap="round" opacity=".68" />
          <path d="M499 326v13m-6.5-6.5h13" stroke="var(--scene-particle)" strokeWidth="1.2" strokeLinecap="round" opacity=".48" />
        </g>

        <g className="memeland-emblem-scene__pedestal" filter="url(#memeland-scene-shadow)">
          <ellipse cx="320" cy="443" rx="170" ry="31" fill="var(--scene-shadow)" opacity=".56" />
          <path
            d="M174 393c0-22 65-40 146-40s146 18 146 40v39c0 23-65 41-146 41s-146-18-146-41z"
            fill="url(#memeland-scene-metal)"
            stroke="var(--scene-metal-stroke)"
            strokeWidth="1.5"
          />
          <ellipse cx="320" cy="393" rx="146" ry="40" fill="url(#memeland-scene-metal)" stroke="url(#memeland-scene-metal-edge)" strokeWidth="2" />
          <ellipse cx="320" cy="393" rx="126" ry="29" fill="var(--scene-platform-inset)" stroke="var(--scene-platform-line)" strokeWidth="1.2" />
          <ellipse cx="320" cy="389" rx="101" ry="20" fill="url(#memeland-scene-glass)" stroke="var(--scene-glass-stroke)" strokeWidth="1.5" />
          <path d="M183 416c52 22 222 22 274 0" fill="none" stroke="var(--scene-metal-highlight)" strokeWidth="2" opacity=".62" />
          <path d="M198 438c56 20 188 20 244 0" fill="none" stroke="var(--scene-metal-lowlight)" strokeWidth="1.2" opacity=".64" />
          <path d="M215 466c55 17 155 17 210 0" fill="none" stroke="var(--scene-metal-lowlight)" strokeWidth="1" opacity=".35" />
        </g>

        <g className="memeland-emblem-scene__emblem">
          <path
            d="M182 337 262 210 320 292 378 210 458 337 405 337 376 289 320 365 264 289 235 337z"
            transform="translate(0 17)"
            fill="url(#memeland-scene-emblem-side)"
            opacity=".98"
          />
          <path
            d="M182 337 262 210 320 292 378 210 458 337 405 337 376 289 320 365 264 289 235 337z"
            fill="url(#memeland-scene-emblem)"
            stroke="var(--scene-emblem-outline)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="m210 321 61-96 49 69 49-69 61 96h-22l-39-59-49 67-49-67-39 59z"
            fill="var(--scene-emblem-reflection)"
            opacity=".44"
          />
          <path
            d="m262 210 58 82 58-82"
            fill="none"
            stroke="var(--scene-emblem-highlight-line)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity=".9"
          />
          <path
            d="m264 289 56 76 56-76"
            fill="none"
            stroke="var(--scene-emblem-shadow-line)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity=".58"
          />
          <path d="M189 337h46l27-43" fill="none" stroke="var(--scene-edge-start)" strokeWidth="2" strokeLinecap="round" opacity=".76" />
          <path d="M451 337h-46l-27-43" fill="none" stroke="var(--scene-edge-end)" strokeWidth="2" strokeLinecap="round" opacity=".72" />
          <path d="M262 210 320 292 378 210" fill="none" stroke="var(--scene-emblem-glow)" strokeWidth="12" strokeLinejoin="round" filter="url(#memeland-scene-tight-glow)" opacity=".44" />
        </g>

        <path
          d="M155 478c87 24 243 24 330 0"
          fill="none"
          stroke="var(--scene-floor-line)"
          strokeWidth="1"
          opacity=".62"
        />
        <path
          d="M226 496c58 10 130 10 188 0"
          fill="none"
          stroke="var(--scene-floor-line)"
          strokeWidth="1"
          opacity=".36"
        />
      </svg>
      <span className="memeland-emblem-scene__label" aria-hidden="true">
        MEMELAND <span>INTELLIGENCE CORE</span>
      </span>
    </div>
  );
}
