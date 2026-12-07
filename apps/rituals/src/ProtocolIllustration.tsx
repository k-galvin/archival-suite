import React from 'react';

interface ProtocolIllustrationProps {
  id: string;
  title: string;
  size?: number;
}

/**
 * Fine-line cobalt editorial spot illustrations (Archival VOL. 08).
 * Matched by protocol id or title keywords, with a botanical fallback.
 */
export const ProtocolIllustration: React.FC<ProtocolIllustrationProps> = ({
  id,
  title,
  size = 44,
}) => {
  const key = `${id} ${title}`.toLowerCase();

  const common = {
    width: size,
    height: size,
    viewBox: '0 0 48 48',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.15,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };

  // 1. Coming Down With Something — Citrus slice & mint sprig
  if (key.includes('coming') || key.includes('immunity')) {
    return (
      <svg {...common}>
        <circle cx="22" cy="27" r="13" />
        <circle cx="22" cy="27" r="9.5" strokeDasharray="1.5 2.5" />
        <line x1="22" y1="17.5" x2="22" y2="36.5" />
        <line x1="12.5" y1="27" x2="31.5" y2="27" />
        <line x1="15.3" y1="20.3" x2="28.7" y2="33.7" />
        <line x1="28.7" y1="20.3" x2="15.3" y2="33.7" />
        <path d="M31 15c3.5-5 8.5-6 10.5-5.5-.5 2-1.5 7-6.5 9.5-2.2 1.1-4.2.5-4-4Z" />
        <path d="M31 15c2.2-1.5 5-3.2 8-4.2" />
      </svg>
    );
  }

  // 2. Sick Day — Steaming ceramic teacup on saucer
  if (key.includes('sick')) {
    return (
      <svg {...common}>
        <path d="M11 22h21v7a10 10 0 0 1-10 10h-1a10 10 0 0 1-10-10v-7Z" />
        <path d="M32 24h3.5a3.5 3.5 0 0 1 0 7H32" />
        <path d="M8 39.5h28" />
        <path d="M17 17.5c0-2.5 2-2.5 2-5s-2-2.5-2-5" />
        <path d="M23.5 17.5c0-2.5 2-2.5 2-5s-2-2.5-2-5" />
      </svg>
    );
  }

  // 3. Feeling Down — Rising sun over horizon
  if (key.includes('down') || key.includes('mood')) {
    return (
      <svg {...common}>
        <line x1="7" y1="33" x2="41" y2="33" />
        <line x1="13" y1="37.5" x2="35" y2="37.5" strokeOpacity="0.45" />
        <path d="M14 33a10 10 0 0 1 20 0" />
        <line x1="24" y1="10" x2="24" y2="16" />
        <line x1="12.5" y1="15.5" x2="16.2" y2="19.2" />
        <line x1="35.5" y1="15.5" x2="31.8" y2="19.2" />
        <line x1="8" y1="25" x2="12.5" y2="26.2" />
        <line x1="40" y1="25" x2="35.5" y2="26.2" />
      </svg>
    );
  }

  // 4. Low Energy — Botanical stem & gentle breeze
  if (key.includes('low') || key.includes('energy')) {
    return (
      <svg {...common}>
        <path d="M15 39c2-9 7-17 16-26" />
        <path d="M22 28c-6.5-.5-10-4.5-10.5-9.5 5-.5 9.5 2.5 10.5 9.5Z" />
        <path d="M26 20c5.5-1 9.5 1.5 11 6-4.5 2-9 .5-11-6Z" />
        <path d="M10 14c3-2 6-2 9 0" strokeOpacity="0.5" />
        <path d="M29 36c3-1.8 6.5-1.8 9.5 0" strokeOpacity="0.5" />
      </svg>
    );
  }

  // 5. Sunday Reset — Open arched window
  if (key.includes('sunday') || key.includes('reset')) {
    return (
      <svg {...common}>
        <path d="M13 38V21a11 11 0 0 1 22 0v17" />
        <line x1="9" y1="38" x2="39" y2="38" />
        <line x1="24" y1="10" x2="24" y2="38" />
        <line x1="13" y1="24" x2="35" y2="24" />
        <circle cx="29.5" cy="17.5" r="2.2" />
      </svg>
    );
  }

  // 6. Post Travel — Vintage luggage tag & compass star
  if (key.includes('travel')) {
    return (
      <svg {...common}>
        <path d="M15 16h18l3 4v18a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V20l3-4Z" />
        <circle cx="24" cy="21" r="2" />
        <path d="M24 19V10c0-2 2-3 4-2" />
        <path d="M24 26.5l1.2 3.3 3.3 1.2-3.3 1.2-1.2 3.3-1.2-3.3-3.3-1.2 3.3-1.2 1.2-3.3Z" />
      </svg>
    );
  }

  // 7. Can't Sleep — Crescent moon & constellation stars
  if (key.includes('sleep')) {
    return (
      <svg {...common}>
        <path d="M31 31.5A12 12 0 1 1 20.5 11a9.5 9.5 0 0 0 10.5 20.5Z" />
        <path d="M34 12l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9.9-2.4Z" />
        <circle cx="37.5" cy="23" r="1" fill="currentColor" stroke="none" />
        <circle cx="29" cy="10" r="0.9" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  // 8. Headache / Screen Fatigue — Resting closed eyes & calm wave
  if (key.includes('headache') || key.includes('screen')) {
    return (
      <svg {...common}>
        <path d="M9 24c3 4 7 4 10 0" />
        <path d="M29 24c3 4 7 4 10 0" />
        <line x1="11.5" y1="26.5" x2="10.2" y2="29" />
        <line x1="14" y1="27.2" x2="14" y2="30" />
        <line x1="16.5" y1="26.5" x2="17.8" y2="29" />
        <line x1="31.5" y1="26.5" x2="30.2" y2="29" />
        <line x1="34" y1="27.2" x2="34" y2="30" />
        <line x1="36.5" y1="26.5" x2="37.8" y2="29" />
        <path d="M13 15c3.5-2.5 7.5-2.5 11 0s7.5 2.5 11 0" strokeOpacity="0.5" />
      </svg>
    );
  }

  // Fallback — Archival four-point star & botanical ring
  return (
    <svg {...common}>
      <circle cx="24" cy="24" r="13" strokeDasharray="2 3" />
      <path d="M24 14l2.2 7.8L34 24l-7.8 2.2L24 34l-2.2-7.8L14 24l7.8-2.2L24 14Z" />
    </svg>
  );
};
