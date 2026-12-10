import React, { useState } from 'react';
import { Lock, CheckCircle2, ArrowUpRight } from 'lucide-react';
import { Session } from '@supabase/supabase-js';
import { SuiteAppId } from '@archival/ui';
import './SuiteHomeView.scss';

const MOBILE_VOLUMES: { id: SuiteAppId; vol: string; label: string }[] = [
  { id: 'wardrobe', vol: '01', label: 'Wardrobe' },
  { id: 'beauty', vol: '02', label: 'Beauty' },
  { id: 'guide', vol: '03', label: 'Field Guide' },
  { id: 'travel', vol: '04', label: 'Travel' },
  { id: 'books', vol: '05', label: 'Books' },
  { id: 'cinema', vol: '06', label: 'Cinema' },
  { id: 'records', vol: '07', label: 'Records' },
  { id: 'recipes', vol: '08', label: 'Recipes' },
  { id: 'rituals', vol: '09', label: 'Wellness' },
];

interface SuiteHomeViewProps {
  session: Session | null;
  onSelectApp: (app: SuiteAppId) => void;
  onOpenAuth: () => void;
}

export const SuiteHomeView: React.FC<SuiteHomeViewProps> = ({
  session,
  onSelectApp,
  onOpenAuth,
}) => {
  const [hoveredSection, setHoveredSection] = useState<string | null>(null);

  return (
    <div className="suite-home-flatlay">
      <div className="suite-home-flatlay__top-right">
        <span
          className={`suite-home-flatlay__whisper font-editorial ${hoveredSection ? 'is-visible' : ''}`}
          aria-live="polite"
        >
          {hoveredSection || ''}
        </span>

        <button
          type="button"
          className="suite-home-flatlay__auth"
          onClick={onOpenAuth}
          title={session ? `Signed in as ${session.user.email}` : 'Sign in'}
          aria-label={session ? 'Account' : 'Sign in'}
        >
          {session ? <CheckCircle2 size={14} className="text-accent" /> : <Lock size={14} />}
        </button>
      </div>

      <nav className="suite-home-flatlay__mobile-index" aria-label="Archival Volumes">
        {MOBILE_VOLUMES.map((item) => (
          <button
            key={item.id}
            type="button"
            className="suite-home-flatlay__mobile-row"
            onClick={() => onSelectApp(item.id)}
          >
            <span className="suite-home-flatlay__mobile-vol font-mono">{item.vol}</span>
            <span className="suite-home-flatlay__mobile-label font-editorial">{item.label}</span>
            <ArrowUpRight size={15} className="suite-home-flatlay__mobile-arrow" />
          </button>
        ))}
      </nav>

      <div className="suite-home-flatlay__canvas">
        <img
          className="celia-bag-back"
          src="/home/bag.png"
          alt="Paloma Wool Celia Bag"
          draggable={false}
        />

        <button
          type="button"
          className="spill-item item-brochure"
          onClick={() => onSelectApp('guide')}
          onMouseEnter={() => setHoveredSection('Field Guide')}
          onMouseLeave={() => setHoveredSection(null)}
          onFocus={() => setHoveredSection('Field Guide')}
          onBlur={() => setHoveredSection(null)}
          aria-label="Open Field Guide"
        >
          <img src="/home/brochure.png" alt="Designmuseum Danmark brochure" draggable={false} />
        </button>

        <button
          type="button"
          className="spill-item item-book"
          onClick={() => onSelectApp('books')}
          onMouseEnter={() => setHoveredSection('Books')}
          onMouseLeave={() => setHoveredSection(null)}
          onFocus={() => setHoveredSection('Books')}
          onBlur={() => setHoveredSection(null)}
          aria-label="Open Books"
        >
          <img src="/home/book.png" alt="Real Estate by Deborah Levy" draggable={false} />
        </button>

        <button
          type="button"
          className="spill-item item-passport"
          onClick={() => onSelectApp('travel')}
          onMouseEnter={() => setHoveredSection('Travel')}
          onMouseLeave={() => setHoveredSection(null)}
          onFocus={() => setHoveredSection('Travel')}
          onBlur={() => setHoveredSection(null)}
          aria-label="Open Travel"
        >
          <img src="/home/passport.png" alt="Passport and boarding pass" draggable={false} />
        </button>

        <button
          type="button"
          className="spill-item item-ticket"
          onClick={() => onSelectApp('cinema')}
          onMouseEnter={() => setHoveredSection('Cinema')}
          onMouseLeave={() => setHoveredSection(null)}
          onFocus={() => setHoveredSection('Cinema')}
          onBlur={() => setHoveredSection(null)}
          aria-label="Open Cinema"
        >
          <img src="/home/ticket.png" alt="Vintage cinema ticket" draggable={false} />
        </button>

        <button
          type="button"
          className="spill-item item-sunglasses"
          onClick={() => onSelectApp('wardrobe')}
          onMouseEnter={() => setHoveredSection('Wardrobe')}
          onMouseLeave={() => setHoveredSection(null)}
          onFocus={() => setHoveredSection('Wardrobe')}
          onBlur={() => setHoveredSection(null)}
          aria-label="Open Wardrobe"
        >
          <img src="/home/sunglasses.png" alt="A.KJAERBEDE Winnie Sunglasses" draggable={false} />
        </button>

        <button
          type="button"
          className="spill-item item-lipstick"
          onClick={() => onSelectApp('beauty')}
          onMouseEnter={() => setHoveredSection('Beauty')}
          onMouseLeave={() => setHoveredSection(null)}
          onFocus={() => setHoveredSection('Beauty')}
          onBlur={() => setHoveredSection(null)}
          aria-label="Open Beauty"
        >
          <img src="/home/lipstick.png" alt="Gold lipstick" draggable={false} />
        </button>

        <button
          type="button"
          className="spill-item item-grocery"
          onClick={() => onSelectApp('recipes')}
          onMouseEnter={() => setHoveredSection('Recipes')}
          onMouseLeave={() => setHoveredSection(null)}
          onFocus={() => setHoveredSection('Recipes')}
          onBlur={() => setHoveredSection(null)}
          aria-label="Open Recipes"
        >
          <img src="/home/grocery.png" alt="Handwritten grocery list" draggable={false} />
        </button>

        <button
          type="button"
          className="spill-item item-tea"
          onClick={() => onSelectApp('rituals')}
          onMouseEnter={() => setHoveredSection('Wellness')}
          onMouseLeave={() => setHoveredSection(null)}
          onFocus={() => setHoveredSection('Wellness')}
          onBlur={() => setHoveredSection(null)}
          aria-label="Open Wellness"
        >
          <img src="/home/tea.png" alt="Pacific Coast Mint tea packet" draggable={false} />
        </button>

        <img
          className="celia-bag-front"
          src="/home/bag_front.png"
          alt=""
          aria-hidden="true"
          draggable={false}
        />

        <button
          type="button"
          className="spill-item item-headphones"
          onClick={() => onSelectApp('records')}
          onMouseEnter={() => setHoveredSection('Records')}
          onMouseLeave={() => setHoveredSection(null)}
          onFocus={() => setHoveredSection('Records')}
          onBlur={() => setHoveredSection(null)}
          aria-label="Open Records"
        >
          <img src="/home/headphones.png" alt="Wired earbuds" draggable={false} />
        </button>
      </div>
    </div>
  );
};
