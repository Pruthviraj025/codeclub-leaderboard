import { useId } from 'react';

export default function ThemeToggleIcon({ showSun, size = 17 }) {
  const maskId = useId().replace(/:/g, '');
  const color = showSun ? '#FCD34D' : '#6D28D9';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="theme-icon-morph"
      style={{
        color,
        flexShrink: 0,
        transform: showSun ? 'rotate(0deg)' : 'rotate(-15deg)',
        transition: 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1), color 0.4s ease'
      }}
    >
      <defs>
        <mask id={maskId}>
          <rect x="0" y="0" width="24" height="24" fill="white" />
          {/* Top-left cutout slides out to morph crescent moon -> full sun disc */}
          <circle
            cx={showSun ? -4 : 8.5}
            cy={showSun ? -4 : 8.5}
            r={showSun ? 4 : 6.5}
            fill="black"
            className="theme-icon-morph-part"
            style={{
              transition:
                'cx 0.6s cubic-bezier(0.22, 1, 0.36, 1), cy 0.6s cubic-bezier(0.22, 1, 0.36, 1), r 0.6s cubic-bezier(0.22, 1, 0.36, 1)'
            }}
          />
        </mask>
      </defs>

      {/* Central disc / crescent moon */}
      <circle
        cx="12"
        cy="12"
        r={showSun ? 5.2 : 7.8}
        fill="currentColor"
        mask={`url(#${maskId})`}
        className="theme-icon-morph-part"
        style={{
          transition: 'r 0.6s cubic-bezier(0.22, 1, 0.36, 1)'
        }}
      />

      {/* 8 rounded sun rays */}
      <g
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        className="theme-icon-morph-part"
        style={{
          transformOrigin: '12px 12px',
          opacity: showSun ? 1 : 0,
          transform: showSun ? 'scale(1) rotate(0deg)' : 'scale(0.5) rotate(-45deg)',
          transition:
            'opacity 0.4s ease, transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)'
        }}
      >
        <line x1="12" y1="2" x2="12" y2="3.8" />
        <line x1="12" y1="20.2" x2="12" y2="22" />
        <line x1="2" y1="12" x2="3.8" y2="12" />
        <line x1="20.2" y1="12" x2="22" y2="12" />
        <line x1="4.93" y1="4.93" x2="6.2" y2="6.2" />
        <line x1="17.8" y1="17.8" x2="19.07" y2="19.07" />
        <line x1="19.07" y1="4.93" x2="17.8" y2="6.2" />
        <line x1="6.2" y1="17.8" x2="4.93" y2="19.07" />
      </g>
    </svg>
  );
}
