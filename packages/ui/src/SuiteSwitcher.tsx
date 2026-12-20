import React from 'react';
import { X } from 'lucide-react';
import './SuiteSwitcher.scss';

export type SuiteAppId =
  | 'home'
  | 'wardrobe'
  | 'guide'
  | 'travel'
  | 'recipes'
  | 'beauty'
  | 'cinema'
  | 'books'
  | 'rituals'
  | 'records';

export interface SuiteVolume {
  id: SuiteAppId;
  volume: string;
  name: string;
  subtitle: string;
  path: string;
}

export const ARCHIVAL_VOLUMES: SuiteVolume[] = [
  {
    id: 'wardrobe',
    volume: 'VOL. 01',
    name: 'Wardrobe',
    subtitle: 'Closet & Packing Capsules',
    path: '/wardrobe',
  },
  {
    id: 'beauty',
    volume: 'VOL. 02',
    name: 'Beauty',
    subtitle: 'Vanity & Rituals',
    path: '/beauty',
  },
  {
    id: 'guide',
    volume: 'VOL. 03',
    name: 'Field Guide',
    subtitle: 'Personal City Index',
    path: '/guide',
  },
  {
    id: 'travel',
    volume: 'VOL. 04',
    name: 'Travel',
    subtitle: 'Itinerary & Trip Archive',
    path: '/travel',
  },
  {
    id: 'books',
    volume: 'VOL. 05',
    name: 'Books',
    subtitle: 'Curated Library & TBR',
    path: '/books',
  },
  {
    id: 'cinema',
    volume: 'VOL. 06',
    name: 'Cinema',
    subtitle: 'Curated Film & Series Archive',
    path: '/cinema',
  },
  {
    id: 'records',
    volume: 'VOL. 07',
    name: 'Records',
    subtitle: 'Favorite Albums & Rotation',
    path: '/records',
  },
  {
    id: 'recipes',
    volume: 'VOL. 08',
    name: 'Kitchen',
    subtitle: 'Fridge, Meal Plan & Recipes',
    path: '/kitchen',
  },
  {
    id: 'rituals',
    volume: 'VOL. 09',
    name: 'Wellness',
    subtitle: 'Protocols, Movement & Leisure',
    path: '/wellness',
  },
];

export interface SuiteSwitcherProps {
  isOpen: boolean;
  activeApp: SuiteAppId;
  onClose: () => void;
  onSelect: (app: SuiteAppId) => void;
}

export const SuiteSwitcher: React.FC<SuiteSwitcherProps> = ({
  isOpen,
  activeApp,
  onClose,
  onSelect,
}) => {
  if (!isOpen) return null;

  return (
    <div className="suite-switcher-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="suite-switcher" onClick={(e) => e.stopPropagation()}>
        <div className="suite-switcher__header">
          <div>
            <span className="archival-overline text-accent">ARCHIVAL SUITE</span>
            <h2 className="suite-switcher__title">Volumes</h2>
          </div>
          <button
            type="button"
            className="suite-switcher__close"
            onClick={onClose}
            aria-label="Close volume switcher"
          >
            <X size={18} />
          </button>
        </div>

        <button
          type="button"
          className={`suite-switcher__item ${activeApp === 'home' ? 'is-active' : ''}`}
          onClick={() => {
            onSelect('home');
            onClose();
          }}
        >
          <span className="suite-switcher__vol font-mono">INDEX</span>
          <div className="suite-switcher__body">
            <span className="suite-switcher__name">Suite Home</span>
            <span className="suite-switcher__sub font-editorial">All volumes overview</span>
          </div>
        </button>

        <div className="suite-switcher__divider" />

        <div className="suite-switcher__list">
          {ARCHIVAL_VOLUMES.map((vol) => (
            <button
              key={vol.id}
              type="button"
              className={`suite-switcher__item ${activeApp === vol.id ? 'is-active' : ''}`}
              onClick={() => {
                onSelect(vol.id);
                onClose();
              }}
            >
              <span className="suite-switcher__vol font-mono">{vol.volume}</span>
              <div className="suite-switcher__body">
                <span className="suite-switcher__name">{vol.name}</span>
                <span className="suite-switcher__sub font-editorial">{vol.subtitle}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
