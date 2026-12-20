import React, { useMemo, useState } from 'react';
import { Lock, CheckCircle2, ArrowUpRight, Calendar } from 'lucide-react';
import { Session } from '@supabase/supabase-js';
import { ARCHIVAL_VOLUMES, SuiteAppId } from '@archival/ui';
import { formatWeekRangeLabel, getMondayIso } from '../lib/weeklySheets';
import { WeeklyPlannerSheet } from './WeeklyPlannerSheet';
import './SuiteHomeView.scss';

const MOBILE_VOLUMES = ARCHIVAL_VOLUMES.map((v) => ({
  id: v.id,
  vol: v.volume.replace(/^VOL\.\s*/, ''),
  label: v.name,
}));

interface SuiteHomeViewProps {
  session: Session | null;
  onSelectApp: (app: SuiteAppId) => void;
  onOpenAuth: () => void;
  weeklyOpen: boolean;
  onOpenWeekly: () => void;
  onCloseWeekly: () => void;
}

export const SuiteHomeView: React.FC<SuiteHomeViewProps> = ({
  session,
  onSelectApp,
  onOpenAuth,
  weeklyOpen,
  onOpenWeekly,
  onCloseWeekly,
}) => {
  const [hoveredSection, setHoveredSection] = useState<string | null>(null);
  const currentWeekRange = useMemo(() => formatWeekRangeLabel(getMondayIso(new Date())), []);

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
        <button
          type="button"
          className="suite-home-flatlay__mobile-week-pill"
          onClick={onOpenWeekly}
        >
          <span className="suite-home-flatlay__mobile-week-left">
            <Calendar size={13} />
            <span className="font-mono">THIS WEEK</span>
          </span>
          <span className="suite-home-flatlay__mobile-week-range font-editorial">
            {currentWeekRange}
          </span>
          <ArrowUpRight size={14} className="suite-home-flatlay__mobile-week-arrow" />
        </button>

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
          className="spill-item item-planner"
          onClick={onOpenWeekly}
          onMouseEnter={() => setHoveredSection('This Week')}
          onMouseLeave={() => setHoveredSection(null)}
          onFocus={() => setHoveredSection('This Week')}
          onBlur={() => setHoveredSection(null)}
          aria-label="Open This Week Planner"
        >
          <img src="/home/planner.png" alt="Important Flowers 2027 weekly planner" draggable={false} />
        </button>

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
          onMouseEnter={() => setHoveredSection('Kitchen')}
          onMouseLeave={() => setHoveredSection(null)}
          onFocus={() => setHoveredSection('Kitchen')}
          onBlur={() => setHoveredSection(null)}
          aria-label="Open Kitchen"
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

      <WeeklyPlannerSheet
        open={weeklyOpen}
        session={session}
        onClose={onCloseWeekly}
        onOpenAuth={onOpenAuth}
      />
    </div>
  );
};
