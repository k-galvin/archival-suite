import React, { useState } from 'react';
import { Lock, CheckCircle2 } from 'lucide-react';
import { Session } from '@supabase/supabase-js';
import { SuiteAppId } from '@archival/ui';
import './SuiteHomeView.scss';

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

        <img
          className="celia-bag-front"
          src="/home/bag_front.png"
          alt=""
          aria-hidden="true"
          draggable={false}
        />
      </div>
    </div>
  );
};
