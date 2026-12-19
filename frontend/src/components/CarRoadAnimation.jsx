import { useId } from 'react';

const STAR_POSITIONS = [
  { top: '12%', left: '12%', delay: '0s' },
  { top: '20%', left: '28%', delay: '0.7s' },
  { top: '9%', left: '48%', delay: '1.3s' },
  { top: '22%', left: '64%', delay: '0.4s' },
  { top: '13%', left: '76%', delay: '1.7s' },
  { top: '16%', left: '88%', delay: '0.9s' },
  { top: '26%', left: '38%', delay: '1.1s' },
];

function SceneryUnit() {
  return (
    <div className="scenery-unit">
      <span className="scenery-tree" />
      <span className="scenery-lamp" />
      <span className="scenery-tree tree-sm" />
      <span className="scenery-building" />
      <span className="scenery-lamp" />
      <span className="scenery-tree" />
      <span className="scenery-tree tree-sm" />
      <span className="scenery-lamp" />
      <span className="scenery-building bldg-tall" />
      <span className="scenery-tree" />
    </div>
  );
}

function CarSvg({ width, height, uid }) {
  const bodyGradId = `carBodyGrad-${uid}`;
  const beamGradId = `headlightBeam-${uid}`;
  const glassGradId = `glassGrad-${uid}`;

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 104 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={bodyGradId} x1="10" y1="8" x2="88" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2dd4bf" />
          <stop offset="55%" stopColor="#14b8a6" />
          <stop offset="100%" stopColor="#0f766e" />
        </linearGradient>
        <linearGradient id={beamGradId} x1="84" y1="23" x2="104" y2="23" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(254, 240, 138, 0.78)" />
          <stop offset="100%" stopColor="rgba(254, 240, 138, 0)" />
        </linearGradient>
        <linearGradient id={glassGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#083344" />
          <stop offset="100%" stopColor="#164e63" />
        </linearGradient>
      </defs>

      <ellipse cx="47" cy="37" rx="35" ry="3.2" fill="rgba(2, 20, 24, 0.55)" />
      <polygon points="84,22 104,13 104,33" fill={`url(#${beamGradId})`} />
      <circle cx="10" cy="24" r="4.5" fill="rgba(251, 113, 133, 0.38)" />

      <path
        d="M10 25C10 21.5 12.6 19 16.2 18.4L24.5 10.8C27 8.6 30 7.6 33.6 7.6H53.5C57.6 7.6 61.2 9.2 63.8 11.8L71 18.2H78C82.2 18.2 85.2 21 85.2 24.8V28.5C85.2 30.1 84 31.2 82.2 31.2H12.5C11.1 31.2 10 30 10 28.5V25Z"
        fill={`url(#${bodyGradId})`}
        stroke="#ccfbf1"
        strokeWidth="1.4"
      />
      <path d="M16 25.2H79" stroke="rgba(204, 251, 241, 0.45)" strokeWidth="1.2" strokeLinecap="round" />

      <path
        d="M27.5 17.6L33.2 11.4H44.5V17.6H27.5Z"
        fill={`url(#${glassGradId})`}
        stroke="rgba(153, 246, 228, 0.45)"
        strokeWidth="0.7"
      />
      <path
        d="M47.5 11.4H54.2C56.4 11.4 58.3 12.3 59.8 13.7L64 17.6H47.5V11.4Z"
        fill={`url(#${glassGradId})`}
        stroke="rgba(153, 246, 228, 0.45)"
        strokeWidth="0.7"
      />

      <rect x="47" y="21" width="4.5" height="1.4" rx="0.7" fill="#ccfbf1" opacity="0.8" />
      <rect x="10.2" y="21" width="3.8" height="4.8" rx="1.2" fill="#fb7185" />
      <rect x="81" y="21" width="4.2" height="4.8" rx="1.2" fill="#fef08a" />

      <g className="car-wheel" style={{ transformOrigin: '24.5px 31.5px' }}>
        <circle cx="24.5" cy="31.5" r="6.6" fill="#042f34" stroke="#ccfbf1" strokeWidth="1.6" />
        <circle cx="24.5" cy="31.5" r="2.3" fill="#5eead4" />
        <line x1="24.5" y1="26" x2="24.5" y2="37" stroke="#5eead4" strokeWidth="1.1" />
        <line x1="19" y1="31.5" x2="30" y2="31.5" stroke="#5eead4" strokeWidth="1.1" />
      </g>

      <g className="car-wheel" style={{ transformOrigin: '68.5px 31.5px' }}>
        <circle cx="68.5" cy="31.5" r="6.6" fill="#042f34" stroke="#ccfbf1" strokeWidth="1.6" />
        <circle cx="68.5" cy="31.5" r="2.3" fill="#5eead4" />
        <line x1="68.5" y1="26" x2="68.5" y2="37" stroke="#5eead4" strokeWidth="1.1" />
        <line x1="63" y1="31.5" x2="74" y2="31.5" stroke="#5eead4" strokeWidth="1.1" />
      </g>
    </svg>
  );
}

/**
 * Animated scenic road with sky, parallax hills, roadside trees/lamps, and a driving car.
 * Supports card mode and full-viewport background mode (`fullscreen`).
 */
export default function CarRoadAnimation({
  fromLabel = 'Farid Town',
  toLabel = 'COMSATS Sahiwal',
  compact = false,
  fullscreen = false,
}) {
  const uid = useId().replace(/:/g, '');
  const visibleStars = fullscreen ? STAR_POSITIONS : STAR_POSITIONS.slice(0, 5);

  const track = (
    <div className={`road-track ${fullscreen ? 'road-track-fullscreen' : ''}`}>
      <div className={`sky-sun-glow ${fullscreen ? 'sky-sun-glow-lg' : ''}`} />
      <div className={`sky-moon ${fullscreen ? 'sky-moon-lg' : ''}`} />
      {visibleStars.map((star, idx) => (
        <span
          key={idx}
          className="sky-star"
          style={{ top: star.top, left: star.left, animationDelay: star.delay }}
        />
      ))}

      <div className="sky-cloud cloud-1" />
      <div className="sky-cloud cloud-2" />
      <div className="sky-cloud cloud-3" />

      <svg
        className={`scenery-hills ${fullscreen ? 'scenery-hills-lg' : ''}`}
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
      >
        <path
          d="M0 120 L0 72 Q90 30 190 65 T390 55 T600 75 T820 40 T1030 68 T1200 50 L1200 120 Z"
          fill="rgba(13, 148, 136, 0.28)"
        />
        <path
          d="M0 120 L0 86 Q130 52 270 80 T530 70 T780 86 T1040 60 T1200 82 L1200 120 Z"
          fill="rgba(6, 78, 82, 0.5)"
        />
      </svg>

      <div className={`roadside-scenery ${fullscreen ? 'roadside-scenery-lg' : ''}`}>
        <SceneryUnit />
        <SceneryUnit />
      </div>

      <div className={`road-asphalt ${fullscreen ? 'road-asphalt-lg' : ''}`} />
      <div className={`road-dashes ${fullscreen ? 'road-dashes-lg' : ''}`} />

      <span className="wind-streak wind-1" />
      <span className="wind-streak wind-2" />
      <span className="wind-streak wind-3" />

      <div className={`driving-car ${fullscreen ? 'driving-car-fullscreen' : ''}`}>
        <span className="car-puff puff-1" />
        <span className="car-puff puff-2" />
        <CarSvg width={fullscreen ? 168 : 104} height={fullscreen ? 70 : 44} uid={uid} />
      </div>
    </div>
  );

  if (fullscreen) {
    return (
      <div className="road-scene-fullscreen" aria-hidden="true">
        {track}
      </div>
    );
  }

  return (
    <div className={`road-scene ${compact ? 'road-scene-compact' : ''}`} aria-hidden="true">
      <div className="d-flex justify-content-between align-items-center mb-2 px-1 position-relative" style={{ zIndex: 2 }}>
        <span className="road-pin-label">
          <span className="live-dot me-2" />
          {fromLabel}
        </span>
        <span className="road-live-pill">
          <span className="road-live-sparkle me-1">✦</span>
          Live Campus Route
        </span>
        <span className="road-pin-label">
          {toLabel}
          <span className="road-dest-pin ms-1">📍</span>
        </span>
      </div>
      {track}
    </div>
  );
}
