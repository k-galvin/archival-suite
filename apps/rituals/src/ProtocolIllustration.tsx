import React from 'react';

interface ProtocolIllustrationProps {
  id: string;
  title: string;
  size?: number;
}

function resolveIllustrationSrc(id: string, title: string): string | null {
  const key = `${id} ${title}`.toLowerCase();
  if (key.includes('coming') || key.includes('cold') || key.includes('immunity')) return '/rituals/coming-down.jpg';
  if (key.includes('sick')) return '/rituals/sick-day.jpg';
  if (key.includes('headache') || key.includes('screen') || key.includes('migraine')) return '/rituals/headache.jpg';
  if (key.includes('jet') || key.includes('travel') || key.includes('flight')) return '/rituals/post-travel.jpg';
  if (key.includes('sleep') || key.includes('insomnia')) return '/rituals/cant-sleep.jpg';
  if (key.includes('spring') || key.includes('clean') || key.includes('sunday') || key.includes('reset')) return '/rituals/sunday-reset.jpg';
  if (key.includes('down') || key.includes('mood')) return '/rituals/feeling-down.jpg';
  if (key.includes('low') || key.includes('energy')) return '/rituals/low-energy.jpg';
  return null;
}

/**
 * Painterly editorial gouache/watercolor spot illustrations for VOL. 08 Rituals.
 * Uses mix-blend-mode: multiply so pure white paper blends seamlessly into #fcfcfb cards.
 */
export const ProtocolIllustration: React.FC<ProtocolIllustrationProps> = ({
  id,
  title,
  size = 76,
}) => {
  const src = resolveIllustrationSrc(id, title);

  if (src) {
    return (
      <img
        src={src}
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        className="rit-spot-img"
        loading="lazy"
        draggable={false}
      />
    );
  }

  return (
    <svg
      width={Math.round(size * 0.65)}
      height={Math.round(size * 0.65)}
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.15}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="13" strokeDasharray="2 3" />
      <path d="M24 14l2.2 7.8L34 24l-7.8 2.2L24 34l-2.2-7.8L14 24l7.8-2.2L24 14Z" />
    </svg>
  );
};
