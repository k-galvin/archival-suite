import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { Layers, User } from 'lucide-react';
import {
  ARCHIVAL_VOLUMES,
  SuiteAppId,
  SuiteSpine,
  SuiteSwitcher,
} from '@archival/ui';
import { getAuthSession, onAuthStateChange } from '@archival/supabase';
import { SuiteHomeView } from './components/SuiteHomeView';
import { SuiteAuthModal } from './components/SuiteAuthModal';
import { SuiteLoginGate } from './components/SuiteLoginGate';
import './App.scss';

const ClosetApp = lazy(() =>
  import('@closet/index').then((m) => ({ default: m.ClosetApp || m.App }))
);
const FieldGuideApp = lazy(() =>
  import('@field-guide/index').then((m) => ({ default: m.FieldGuideApp || m.App }))
);
const TravelApp = lazy(() =>
  import('@travel/index').then((m) => ({ default: m.TravelApp || m.App }))
);
const RecipesApp = lazy(() =>
  import('@recipes/index').then((m) => ({ default: m.RecipesApp || m.App }))
);
const BeautyApp = lazy(() =>
  import('@beauty/index').then((m) => ({ default: m.BeautyApp || m.App }))
);
const CinemaApp = lazy(() =>
  import('@cinema/index').then((m) => ({ default: m.CinemaApp || m.App }))
);
const BooksApp = lazy(() =>
  import('@books/index').then((m) => ({ default: m.BooksApp || m.App }))
);
const RitualsApp = lazy(() =>
  import('@rituals/index').then((m) => ({ default: m.RitualsApp || m.App }))
);
const RecordsApp = lazy(() =>
  import('@records/index').then((m) => ({ default: m.RecordsApp || m.App }))
);

const PATH_TO_APP: Record<string, SuiteAppId> = {
  '/': 'home',
  '/week': 'home',
  '/wardrobe': 'wardrobe',
  '/closet': 'wardrobe',
  '/guide': 'guide',
  '/field-guide': 'guide',
  '/travel': 'travel',
  '/kitchen': 'recipes',
  '/recipes': 'recipes',
  '/beauty': 'beauty',
  '/cinema': 'cinema',
  '/movies': 'cinema',
  '/books': 'books',
  '/library': 'books',
  '/wellness': 'rituals',
  '/rituals': 'rituals',
  '/care': 'rituals',
  '/records': 'records',
  '/music': 'records',
};

const APP_TO_PATH: Record<SuiteAppId, string> = {
  home: '/',
  wardrobe: '/wardrobe',
  guide: '/guide',
  travel: '/travel',
  recipes: '/kitchen',
  beauty: '/beauty',
  cinema: '/cinema',
  books: '/books',
  rituals: '/wellness',
  records: '/records',
};

const getAppFromLocation = (): SuiteAppId => {
  const params = new URLSearchParams(window.location.search);
  if (params.has('guide')) return 'guide';
  const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
  return PATH_TO_APP[cleanPath] || 'home';
};

const isWeekRoute = (): boolean => {
  const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
  return cleanPath === '/week';
};

export const App: React.FC = () => {
  const [activeApp, setActiveApp] = useState<SuiteAppId>(getAppFromLocation);
  const [weeklyOpen, setWeeklyOpen] = useState<boolean>(isWeekRoute);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const isReadOnlyShare = new URLSearchParams(window.location.search).has('guide');

  useEffect(() => {
    let mounted = true;
    getAuthSession().then((s) => {
      if (mounted) {
        setSession(s);
        setAuthChecked(true);
      }
    });
    const unsub = onAuthStateChange((s) => {
      if (mounted) {
        setSession(s);
        setAuthChecked(true);
      }
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setActiveApp(getAppFromLocation());
      setWeeklyOpen(isWeekRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openWeeklySheet = () => {
    setActiveApp('home');
    setWeeklyOpen(true);
    if (window.location.pathname !== '/week') {
      window.history.pushState({}, '', '/week');
    }
  };

  const closeWeeklySheet = () => {
    setWeeklyOpen(false);
    if (window.location.pathname === '/week') {
      window.history.pushState({}, '', '/');
    }
  };

  const navigateToApp = (app: SuiteAppId) => {
    const nextPath = APP_TO_PATH[app] || '/';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setActiveApp(app);
    setWeeklyOpen(false);
    window.scrollTo(0, 0);
  };

  const activeVolumeObj = ARCHIVAL_VOLUMES.find((v) => v.id === activeApp);
  const activeVolumeLabel =
    activeApp === 'home' ? 'INDEX' : activeVolumeObj?.volume || 'SUITE';
  const activeMobileLabel =
    activeApp === 'home'
      ? 'INDEX'
      : activeVolumeObj?.name.toUpperCase() || 'SUITE';

  // Hard auth gate: everything except shared Field Guide links (?guide=...) requires login.
  if (!isReadOnlyShare) {
    if (!authChecked) {
      return (
        <div className="suite-loading" style={{ minHeight: '100dvh' }}>
          <span className="suite-loading__dot" />
        </div>
      );
    }
    if (!session) {
      return <SuiteLoginGate />;
    }
  }

  return (
    <div className="suite-shell">
      {!isReadOnlyShare && (
        <SuiteSpine
          activeVolume={activeVolumeLabel}
          onOpenSwitcher={() => setSwitcherOpen(true)}
        />
      )}

      {!isReadOnlyShare && (
        <div className="suite-mobile-bar">
          <div className="suite-mobile-bar__left">
            <button
              type="button"
              className="suite-mobile-bar__brand"
              onClick={() => navigateToApp('home')}
              aria-label="Go to Archival Suite home"
            >
              <span className="suite-mobile-bar__dot" />
              <span className="font-mono">ARCHIVAL</span>
            </button>

            <span className="suite-mobile-bar__sep font-mono" aria-hidden="true">/</span>

            <button
              type="button"
              className="suite-mobile-bar__vol-btn font-mono"
              onClick={() => setSwitcherOpen(true)}
              aria-label="Switch Archival Volume"
            >
              <span>{activeMobileLabel}</span>
              <Layers size={13} />
            </button>
          </div>

          <button
            type="button"
            className="suite-mobile-bar__auth"
            onClick={() => setAuthModalOpen(true)}
            aria-label="Account"
          >
            <User size={15} className={session ? 'text-accent' : ''} />
          </button>
        </div>
      )}

      <main className={`suite-shell__stage ${isReadOnlyShare ? 'is-readonly' : ''}`}>
        <Suspense
          fallback={
            <div className="suite-loading">
              <span className="suite-loading__dot" />
            </div>
          }
        >
          {activeApp === 'home' && (
            <SuiteHomeView
              session={session}
              onSelectApp={navigateToApp}
              onOpenAuth={() => setAuthModalOpen(true)}
              weeklyOpen={weeklyOpen}
              onOpenWeekly={openWeeklySheet}
              onCloseWeekly={closeWeeklySheet}
            />
          )}
          {activeApp === 'wardrobe' && <ClosetApp embedded />}
          {activeApp === 'guide' && <FieldGuideApp embedded />}
          {activeApp === 'travel' && <TravelApp embedded />}
          {activeApp === 'recipes' && <RecipesApp embedded />}
          {activeApp === 'beauty' && <BeautyApp embedded />}
          {activeApp === 'cinema' && <CinemaApp embedded />}
          {activeApp === 'books' && <BooksApp embedded />}
          {activeApp === 'rituals' && <RitualsApp embedded />}
          {activeApp === 'records' && <RecordsApp embedded />}
        </Suspense>
      </main>

      <SuiteSwitcher
        isOpen={switcherOpen}
        activeApp={activeApp}
        onClose={() => setSwitcherOpen(false)}
        onSelect={navigateToApp}
      />

      <SuiteAuthModal
        isOpen={authModalOpen}
        session={session}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
};

export default App;
