import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Pencil,
  Plus,
  RotateCcw,
  Shuffle,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  DAYS_OF_WEEK,
  JOY_ENERGY_LABELS,
  JOY_SLOT_LABELS,
  MOVEMENT_ENERGY_LABELS,
  MOVEMENT_SITUATIONS,
  PROTOCOL_CATEGORIES,
  SEED_PRACTICES,
  formatJoySlotLabel,
  parseJoySlots,
  type DayKey,
  type JoyEnergy,
  type JoySlot,
  type MovementEnergy,
  type RitualJoy,
  type RitualMovement,
  type RitualPractice,
  type RitualProtocol,
  type WeekDayPlan,
} from './types';
import {
  EMPTY_WEEK_PLAN,
  SEED_JOYS,
  SEED_MOVEMENTS,
  SEED_PROTOCOLS,
} from './seedData';
import {
  deleteJoyCloud,
  deleteMovementCloud,
  deletePracticeCloud,
  deleteProtocolCloud,
  fetchAllRitualsCloud,
  fetchPracticesCloud,
  readLocal,
  upsertJoyCloud,
  upsertMovementCloud,
  upsertPracticeCloud,
  upsertProtocolCloud,
  upsertWeekDayCloud,
  writeLocal,
} from './db';
import { PracticesView } from './PracticesView';
import './rituals.scss';

type ActiveTab = 'protocols' | 'movement' | 'practices' | 'joy';
type DurationBucket = 'all' | 'short' | 'medium' | 'long';

function getTodayKey(): DayKey {
  const map: DayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return map[new Date().getDay()] || 'mon';
}

function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const m =
    url.match(/[?&]v=([a-zA-Z0-9_-]{11})/) ||
    url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/) ||
    url.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

function findLinkedMovement(
  stepText: string,
  movements: RitualMovement[]
): RitualMovement | null {
  const lower = stepText.toLowerCase();
  const isStretchOrMov =
    lower.includes('camilla manor') ||
    lower.includes('stretch') ||
    lower.includes('mobility') ||
    lower.includes('upper back');
  if (!isStretchOrMov) return null;

  const withVideo = movements.filter((m) => Boolean(m.videoUrl));
  if (withVideo.length === 0) return null;

  const durMatch = lower.match(/\b(\d+)\s*[-\s]?(?:min|minute)/);
  const mins = durMatch ? Number(durMatch[1]) : null;

  let best: RitualMovement | null = null;
  let bestScore = 0;

  for (const m of withVideo) {
    let score = 0;
    const mTitle = m.title.toLowerCase();
    if (mins !== null && m.durationMins === mins) score += 6;
    if (lower.includes('hip') && mTitle.includes('hip')) score += 4;
    if (
      (lower.includes('upper back') || lower.includes('neck') || lower.includes('desk')) &&
      (mTitle.includes('upper back') || mTitle.includes('desk'))
    ) {
      score += 5;
    }
    if ((lower.includes('sleep') || lower.includes('evening')) && (mTitle.includes('sleep') || mTitle.includes('evening'))) {
      score += 5;
    }
    if (lower.includes('gentle') && mTitle.includes('gentle')) score += 3;
    if (lower.includes('full-body') && mTitle.includes('full-body')) score += 3;
    if (lower.includes('full body') && mTitle.includes('full body')) score += 3;
    if (lower.includes('morning') && mTitle.includes('morning')) score += 2;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }

  return bestScore >= 5 ? best : null;
}

const MENU_GROUP_ORDER: JoySlot[] = [
  'before_work',
  'after_work',
  'weekend',
];

export interface RitualsAppProps {
  embedded?: boolean;
}

export const RitualsApp: React.FC<RitualsAppProps> = ({ embedded = false }) => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('protocols');

  const [protocols, setProtocols] = useState<RitualProtocol[]>(() =>
    readLocal('protocols', SEED_PROTOCOLS)
  );
  const [movements, setMovements] = useState<RitualMovement[]>(() =>
    readLocal('movements', SEED_MOVEMENTS)
  );
  const [joys, setJoys] = useState<RitualJoy[]>(() => readLocal('joys', SEED_JOYS));
  const [practices, setPractices] = useState<RitualPractice[]>(() =>
    readLocal('practices', SEED_PRACTICES)
  );
  const [practiceComposerTrigger, setPracticeComposerTrigger] = useState(0);
  const [weekPlan, setWeekPlan] = useState<WeekDayPlan[]>(() =>
    readLocal('week', EMPTY_WEEK_PLAN)
  );
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>(() =>
    readLocal('checked', {})
  );

  // Quick-pick popover for Weekly Desk Pad
  const [slotPicker, setSlotPicker] = useState<{
    dayKey: DayKey;
    field: 'beforeWork' | 'afterWork';
    top: number;
    left: number;
  } | null>(null);

  // Desk pad collapse toggle
  const [deskpadOpen, setDeskpadOpen] = useState<boolean>(true);

  // Expanded leisure menu item
  const [expandedJoyId, setExpandedJoyId] = useState<string | null>(null);

  const openSlotPicker = (
    e: React.MouseEvent<HTMLButtonElement>,
    dayKey: DayKey,
    field: 'beforeWork' | 'afterWork'
  ) => {
    if (slotPicker?.dayKey === dayKey && slotPicker?.field === field) {
      setSlotPicker(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const popoverWidth = 220;
    const popoverHeight = 250;
    const left = Math.min(
      Math.max(12, rect.right - popoverWidth),
      window.innerWidth - popoverWidth - 12
    );
    const spaceBelow = window.innerHeight - rect.bottom;
    const top =
      spaceBelow >= popoverHeight + 12
        ? rect.bottom + 6
        : Math.max(12, rect.top - popoverHeight - 6);
    setSlotPicker({ dayKey, field, top, left });
  };

  // Filters
  const [selectedProtocolId, setSelectedProtocolId] = useState<string | null>(null);
  const [movementSituationFilter, setMovementSituationFilter] = useState<string>('all');
  const [movementDurationFilter, setMovementDurationFilter] = useState<DurationBucket>('all');
  const [joySlotFilter, setJoySlotFilter] = useState<'all' | JoySlot>('all');
  const [joyEnergyFilter, setJoyEnergyFilter] = useState<'all' | JoyEnergy>('all');
  const [spotlightJoy, setSpotlightJoy] = useState<RitualJoy | null>(null);

  // Modals
  const [viewingProtocol, setViewingProtocol] = useState<RitualProtocol | null>(null);
  const [editingProtocol, setEditingProtocol] = useState<RitualProtocol | null>(null);
  const [isProtocolFormOpen, setIsProtocolFormOpen] = useState(false);

  const [editingMovement, setEditingMovement] = useState<RitualMovement | null>(null);
  const [isMovementFormOpen, setIsMovementFormOpen] = useState(false);

  const [editingJoy, setEditingJoy] = useState<RitualJoy | null>(null);
  const [isJoyFormOpen, setIsJoyFormOpen] = useState(false);

  const todayKey = useMemo(getTodayKey, []);

  // Debounce timers for weekly desk pad cloud sync (per dayKey)
  const weekSaveTimersRef = useRef<Partial<Record<DayKey, number>>>({});

  // Load from Supabase (and seed cloud on first authenticated visit if empty)
  useEffect(() => {
    let mounted = true;
    fetchAllRitualsCloud().then(async (cloud) => {
      if (!mounted || !cloud) return;

      if (cloud.protocols.length > 0) {
        setProtocols(cloud.protocols);
        writeLocal('protocols', cloud.protocols);
      } else {
        await Promise.all(SEED_PROTOCOLS.map((p) => upsertProtocolCloud(p)));
      }

      if (cloud.movements.length > 0) {
        setMovements(cloud.movements);
        writeLocal('movements', cloud.movements);
      } else {
        await Promise.all(SEED_MOVEMENTS.map((m) => upsertMovementCloud(m)));
      }

      if (cloud.joys.length > 0) {
        setJoys(cloud.joys);
        writeLocal('joys', cloud.joys);
      } else {
        await Promise.all(SEED_JOYS.map((j) => upsertJoyCloud(j)));
      }

      if (cloud.hasWeekRows) {
        setWeekPlan(cloud.week);
        writeLocal('week', cloud.week);
      } else {
        const localWeek = readLocal<WeekDayPlan[]>('week', EMPTY_WEEK_PLAN);
        if (localWeek.some((d) => d.beforeWork.trim() || d.afterWork.trim())) {
          await Promise.all(localWeek.map((d) => upsertWeekDayCloud(d)));
        }
      }
    });

    fetchPracticesCloud().then((remotePractices) => {
      if (!mounted || !remotePractices) return;
      setPractices(remotePractices);
      writeLocal('practices', remotePractices);
    });
    return () => {
      mounted = false;
      Object.values(weekSaveTimersRef.current).forEach((t) => {
        if (t !== undefined) window.clearTimeout(t);
      });
    };
  }, []);

  // Starter sync helpers (non-destructive for existing cloud/local libraries)
  const missingStarterProtocols = useMemo(() => {
    const existingIds = new Set(protocols.map((p) => p.id));
    const existingTitles = protocols.map((p) => p.title.toLowerCase());
    const hasTopic = (keywords: string[]) =>
      existingTitles.some((t) => keywords.some((kw) => t.includes(kw)));

    return SEED_PROTOCOLS.filter((p) => {
      if (existingIds.has(p.id)) return false;
      const t = p.title.toLowerCase();
      if (t.includes('cold') && hasTopic(['coming down', 'cold'])) return false;
      if (t.includes('sick') && hasTopic(['sick'])) return false;
      if (t.includes('headache') && hasTopic(['headache', 'migraine'])) return false;
      if (t.includes('sunburn') && hasTopic(['sunburn', 'too much sun'])) return false;
      if (t.includes('pre-trip') && hasTopic(['pre-trip', 'pre trip'])) return false;
      if (t.includes('jet lag') && hasTopic(['jet lag'])) return false;
      if (t.includes('post travel') && hasTopic(['post travel', 'post-travel'])) return false;
      if (t.includes('sleep') && hasTopic(['sleep'])) return false;
      if ((t.includes('weekly reset') || t.includes('sunday')) && hasTopic(['weekly reset', 'sunday'])) return false;
      if (t.includes('cramps') && hasTopic(['cramps', 'period'])) return false;
      if (t.includes('deep clean') && hasTopic(['deep clean', 'spring clean'])) return false;
      return true;
    });
  }, [protocols]);

  const missingOrLegacyMovementsCount = useMemo(() => {
    const existingMap = new Map(movements.map((m) => [m.id, m]));
    let count = 0;
    for (const seed of SEED_MOVEMENTS) {
      const existing = existingMap.get(seed.id);
      if (!existing || !existing.bestFor) count += 1;
    }
    return count;
  }, [movements]);

  const handleLoadStarterProtocols = async () => {
    if (missingStarterProtocols.length === 0) return;
    const next = [...protocols, ...missingStarterProtocols];
    setProtocols(next);
    writeLocal('protocols', next);
    await Promise.all(missingStarterProtocols.map((p) => upsertProtocolCloud(p)));
  };

  const handleSyncCamillaLibrary = async () => {
    const existingMap = new Map(movements.map((m) => [m.id, m]));
    const toUpsert: RitualMovement[] = [];
    const merged: RitualMovement[] = movements.map((m) => {
      const seed = SEED_MOVEMENTS.find((s) => s.id === m.id);
      if (seed && !m.bestFor) {
        const updated: RitualMovement = {
          ...m,
          bestFor: seed.bestFor,
          category:
            m.category === 'Mobility' || m.category === 'Stretch'
              ? seed.category
              : m.category,
        };
        toUpsert.push(updated);
        return updated;
      }
      return m;
    });

    for (const seed of SEED_MOVEMENTS) {
      if (!existingMap.has(seed.id)) {
        merged.push(seed);
        toUpsert.push(seed);
      }
    }

    if (toUpsert.length === 0) return;
    setMovements(merged);
    writeLocal('movements', merged);
    await Promise.all(toUpsert.map((m) => upsertMovementCloud(m)));
  };

  // Protocol checklist helpers
  const toggleStep = (protocolId: string, stepId: string) => {
    const key = `${protocolId}:${stepId}`;
    setCheckedSteps((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      writeLocal('checked', next);
      return next;
    });
  };

  const resetProtocolChecks = (protocol: RitualProtocol) => {
    setCheckedSteps((prev) => {
      const next = { ...prev };
      for (const s of protocol.steps) {
        delete next[`${protocol.id}:${s.id}`];
      }
      writeLocal('checked', next);
      return next;
    });
  };

  // Save / Delete Protocol
  const handleSaveProtocol = (proto: RitualProtocol) => {
    setProtocols((prev) => {
      const exists = prev.some((p) => p.id === proto.id);
      const next = exists
        ? prev.map((p) => (p.id === proto.id ? proto : p))
        : [...prev, proto];
      writeLocal('protocols', next);
      return next;
    });
    upsertProtocolCloud(proto);
    setSelectedProtocolId(proto.id);
    if (viewingProtocol?.id === proto.id) setViewingProtocol(proto);
    setIsProtocolFormOpen(false);
    setEditingProtocol(null);
  };

  const handleDeleteProtocol = (id: string) => {
    setProtocols((prev) => {
      const next = prev.filter((p) => p.id !== id);
      writeLocal('protocols', next);
      return next;
    });
    deleteProtocolCloud(id);
    setViewingProtocol(null);
  };

  // Save / Delete Movement
  const handleSaveMovement = (mov: RitualMovement) => {
    setMovements((prev) => {
      const exists = prev.some((m) => m.id === mov.id);
      const next = exists ? prev.map((m) => (m.id === mov.id ? mov : m)) : [mov, ...prev];
      writeLocal('movements', next);
      return next;
    });
    upsertMovementCloud(mov);
    setIsMovementFormOpen(false);
    setEditingMovement(null);
  };

  const handleToggleMovementFav = (mov: RitualMovement) => {
    handleSaveMovement({ ...mov, favorite: !mov.favorite });
  };

  const handleDeleteMovement = (id: string) => {
    setMovements((prev) => {
      const next = prev.filter((m) => m.id !== id);
      writeLocal('movements', next);
      return next;
    });
    deleteMovementCloud(id);
  };

  // Save / Delete Joy
  const handleSaveJoy = (joy: RitualJoy) => {
    setJoys((prev) => {
      const exists = prev.some((j) => j.id === joy.id);
      const next = exists ? prev.map((j) => (j.id === joy.id ? joy : j)) : [joy, ...prev];
      writeLocal('joys', next);
      return next;
    });
    upsertJoyCloud(joy);
    setIsJoyFormOpen(false);
    setEditingJoy(null);
  };

  const handleToggleJoyFav = (joy: RitualJoy) => {
    handleSaveJoy({ ...joy, favorite: !joy.favorite });
  };

  const handleDeleteJoy = (id: string) => {
    setJoys((prev) => {
      const next = prev.filter((j) => j.id !== id);
      writeLocal('joys', next);
      return next;
    });
    deleteJoyCloud(id);
    if (spotlightJoy?.id === id) setSpotlightJoy(null);
    if (expandedJoyId?.endsWith(`:${id}`)) setExpandedJoyId(null);
  };

  // Weekly strip updates
  const handleWeekChange = (dayKey: DayKey, field: 'beforeWork' | 'afterWork', value: string) => {
    const existing = weekPlan.find((d) => d.dayKey === dayKey) || {
      dayKey,
      beforeWork: '',
      afterWork: '',
    };
    const updatedDay: WeekDayPlan = { ...existing, [field]: value };

    setWeekPlan((prev) => {
      const next = prev.map((d) => (d.dayKey === dayKey ? { ...d, [field]: value } : d));
      writeLocal('week', next);
      return next;
    });

    const prevTimer = weekSaveTimersRef.current[dayKey];
    if (prevTimer !== undefined) window.clearTimeout(prevTimer);
    weekSaveTimersRef.current[dayKey] = window.setTimeout(() => {
      upsertWeekDayCloud(updatedDay);
      delete weekSaveTimersRef.current[dayKey];
    }, 350);
  };

  const handleClearWeek = () => {
    Object.values(weekSaveTimersRef.current).forEach((t) => {
      if (t !== undefined) window.clearTimeout(t);
    });
    weekSaveTimersRef.current = {};
    setWeekPlan(EMPTY_WEEK_PLAN);
    writeLocal('week', EMPTY_WEEK_PLAN);
    EMPTY_WEEK_PLAN.forEach((d) => upsertWeekDayCloud(d));
  };

  const slotJoyIntoDay = (joy: RitualJoy, dayKey: DayKey) => {
    const isWeekend = dayKey === 'sat' || dayKey === 'sun';
    const slots = parseJoySlots(joy.slot);
    const field: 'beforeWork' | 'afterWork' =
      !isWeekend && slots.includes('before_work') && !slots.includes('after_work')
        ? 'beforeWork'
        : 'afterWork';
    const current = weekPlan.find((d) => d.dayKey === dayKey);
    const existing = current ? current[field].trim() : '';
    const nextVal = existing ? `${existing} · ${joy.title}` : joy.title;
    handleWeekChange(dayKey, field, nextVal);
    if (!deskpadOpen) setDeskpadOpen(true);
  };

  const plannedSlotsCount = useMemo(() => {
    return weekPlan.reduce(
      (acc, d) => acc + (d.beforeWork.trim() ? 1 : 0) + (d.afterWork.trim() ? 1 : 0),
      0
    );
  }, [weekPlan]);

  // Selected protocol for desktop split-pane
  const activeProtocol = useMemo(() => {
    if (protocols.length === 0) return null;
    return protocols.find((p) => p.id === selectedProtocolId) || protocols[0];
  }, [protocols, selectedProtocolId]);

  const activeProtocolIndex = useMemo(() => {
    if (!activeProtocol) return 0;
    const idx = protocols.findIndex((p) => p.id === activeProtocol.id);
    return idx >= 0 ? idx : 0;
  }, [protocols, activeProtocol]);

  const movementSituations = useMemo(() => {
    const ordered: string[] = [...MOVEMENT_SITUATIONS];
    for (const m of movements) {
      if (m.category && !ordered.includes(m.category)) {
        ordered.push(m.category);
      }
    }
    return ordered.filter((c) => movements.some((m) => m.category === c));
  }, [movements]);

  const filteredMovements = useMemo(() => {
    return movements.filter((m) => {
      if (movementSituationFilter !== 'all' && m.category !== movementSituationFilter) {
        return false;
      }
      if (movementDurationFilter !== 'all') {
        const mins = m.durationMins;
        if (mins == null) return false;
        if (movementDurationFilter === 'short' && mins > 12) return false;
        if (movementDurationFilter === 'medium' && (mins < 13 || mins > 20)) return false;
        if (movementDurationFilter === 'long' && mins < 21) return false;
      }
      return true;
    });
  }, [movements, movementSituationFilter, movementDurationFilter]);

  const filteredJoys = useMemo(() => {
    return joys.filter((j) => {
      if (joyEnergyFilter !== 'all' && j.energy !== joyEnergyFilter) return false;
      if (joySlotFilter === 'all') return true;
      return parseJoySlots(j.slot).includes(joySlotFilter);
    });
  }, [joys, joySlotFilter, joyEnergyFilter]);

  const groupedJoys = useMemo(() => {
    if (joySlotFilter !== 'all') {
      return [
        {
          slot: joySlotFilter,
          label: JOY_SLOT_LABELS[joySlotFilter],
          items: filteredJoys,
        },
      ];
    }
    const groups: { slot: JoySlot; label: string; items: RitualJoy[] }[] = [];
    for (const slot of MENU_GROUP_ORDER) {
      const items = filteredJoys.filter((j) => parseJoySlots(j.slot).includes(slot));
      if (items.length > 0) {
        groups.push({ slot, label: JOY_SLOT_LABELS[slot], items });
      }
    }
    return groups;
  }, [filteredJoys, joySlotFilter]);

  const handlePickForMe = () => {
    const pool = filteredJoys.length > 0 ? filteredJoys : joys;
    if (pool.length === 0) return;
    const candidates =
      pool.length > 1 && spotlightJoy
        ? pool.filter((j) => j.id !== spotlightJoy.id)
        : pool;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    setSpotlightJoy(picked);
  };

  const handleSavePractice = (p: RitualPractice) => {
    setPractices((prev) => {
      const exists = prev.some((x) => x.id === p.id);
      const next = exists ? prev.map((x) => (x.id === p.id ? p : x)) : [...prev, p];
      writeLocal('practices', next);
      return next;
    });
    upsertPracticeCloud(p);
  };

  const handleDeletePractice = (id: string) => {
    setPractices((prev) => {
      const next = prev.filter((x) => x.id !== id);
      writeLocal('practices', next);
      return next;
    });
    deletePracticeCloud(id);
  };

  const openContextualAdd = () => {
    if (activeTab === 'protocols') {
      setEditingProtocol(null);
      setIsProtocolFormOpen(true);
    } else if (activeTab === 'movement') {
      setEditingMovement(null);
      setIsMovementFormOpen(true);
    } else if (activeTab === 'practices') {
      setPracticeComposerTrigger((n) => n + 1);
    } else {
      setEditingJoy(null);
      setIsJoyFormOpen(true);
    }
  };

  return (
    <div className={`rituals-app ${embedded ? 'rituals-app--embedded' : ''}`}>
      {/* Sticky Top Bar */}
      <header className="rit-topbar">
        <div className="rit-topbar__inner">
          <div className="rit-topbar__row rit-topbar__row--primary">
            <div className="rit-brand">
              <span className="rit-brand__dot" aria-hidden="true" />
              <span className="rit-brand__name">ARCHIVAL</span>
              <span className="rit-brand__sep" aria-hidden="true">//</span>
              <span className="rit-brand__sub">WELLNESS</span>
            </div>

            <button
              type="button"
              className="rit-btn rit-btn--primary"
              onClick={openContextualAdd}
            >
              <Plus size={14} />
              <span>
                {activeTab === 'protocols'
                  ? 'Add Protocol'
                  : activeTab === 'movement'
                    ? 'Add Routine'
                    : activeTab === 'practices'
                      ? 'Add Practice'
                      : 'Add Idea'}
              </span>
            </button>
          </div>

          <div className="rit-topbar__row rit-topbar__row--tabs">
            <nav className="rit-tabs" aria-label="Wellness sections">
              <button
                type="button"
                className={`rit-tab ${activeTab === 'protocols' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('protocols')}
              >
                Protocols <span className="rit-tab__count">{protocols.length}</span>
              </button>
              <button
                type="button"
                className={`rit-tab ${activeTab === 'movement' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('movement')}
              >
                Movement <span className="rit-tab__count">{movements.length}</span>
              </button>
              <button
                type="button"
                className={`rit-tab ${activeTab === 'practices' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('practices')}
              >
                Practices &amp; Skills <span className="rit-tab__count">{practices.length}</span>
              </button>
              <button
                type="button"
                className={`rit-tab ${activeTab === 'joy' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('joy')}
              >
                Leisure <span className="rit-tab__count">{joys.length}</span>
              </button>
            </nav>
          </div>
        </div>
      </header>

      <main className="rit-main">
        {/* ── TAB 1: PROTOCOLS (EDITORIAL SPLIT-PANE INDEX) ── */}
        {activeTab === 'protocols' && (
          <section className="rit-proto-split">
            {/* Left Index Rail */}
            <aside className="rit-proto-index" aria-label="Protocol index">
              <div className="rit-proto-index__head">
                <span className="rit-proto-index__label">INDEX · {protocols.length}</span>
                {missingStarterProtocols.length > 0 && (
                  <button
                    type="button"
                    className="rit-proto-index__sync"
                    onClick={handleLoadStarterProtocols}
                  >
                    <Sparkles size={10} /> +{missingStarterProtocols.length} New
                  </button>
                )}
              </div>

              <ul className="rit-proto-index__list">
                {protocols.map((proto, index) => {
                  const doneCount = proto.steps.filter(
                    (s) => checkedSteps[`${proto.id}:${s.id}`]
                  ).length;
                  const num = String(index + 1).padStart(2, '0');
                  const isActive = activeProtocol?.id === proto.id;
                  return (
                    <li key={proto.id}>
                      <button
                        type="button"
                        className={`rit-proto-index__item ${isActive ? 'is-active' : ''}`}
                        onClick={() => {
                          setSelectedProtocolId(proto.id);
                          if (window.innerWidth <= 820) {
                            setViewingProtocol(proto);
                          }
                        }}
                      >
                        <span className="rit-proto-index__num">{num}</span>
                        <span className="rit-proto-index__title">{proto.title}</span>
                        <span className="rit-proto-index__count">
                          {doneCount > 0
                            ? `${doneCount}/${proto.steps.length}`
                            : proto.steps.length}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </aside>

            {/* Right Active Protocol Stage (Desktop) */}
            {activeProtocol && (() => {
              const doneCount = activeProtocol.steps.filter(
                (s) => checkedSteps[`${activeProtocol.id}:${s.id}`]
              ).length;
              const pct =
                activeProtocol.steps.length > 0
                  ? Math.round((doneCount / activeProtocol.steps.length) * 100)
                  : 0;
              const activeNum = String(activeProtocolIndex + 1).padStart(2, '0');

              return (
                <article className="rit-proto-sheet">
                  {pct > 0 && (
                    <div
                      className="rit-proto-sheet__progress"
                      style={{ width: `${pct}%` }}
                      aria-hidden="true"
                    />
                  )}

                  <header className="rit-proto-sheet__head">
                    <div className="rit-proto-sheet__id">
                      <span className="rit-proto-sheet__num">{activeNum}</span>
                      <div>
                        <span className="rit-overline">{activeProtocol.category}</span>
                        <h1 className="rit-proto-sheet__title">{activeProtocol.title}</h1>
                      </div>
                    </div>

                    <div className="rit-pill-group">
                      {doneCount > 0 && (
                        <button
                          type="button"
                          className="rit-btn rit-btn--ghost rit-btn--sm"
                          onClick={() => resetProtocolChecks(activeProtocol)}
                        >
                          <RotateCcw size={11} /> Reset
                        </button>
                      )}
                      <button
                        type="button"
                        className="rit-icon-btn"
                        onClick={() => {
                          setEditingProtocol(activeProtocol);
                          setIsProtocolFormOpen(true);
                        }}
                        aria-label="Edit protocol"
                        title="Edit"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="rit-icon-btn"
                        onClick={() => handleDeleteProtocol(activeProtocol.id)}
                        aria-label="Delete protocol"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </header>

                  {activeProtocol.essentials.length > 0 && (
                    <div className="rit-proto-sheet__kit">
                      <span className="rit-proto-sheet__section-label">ON HAND</span>
                      <div className="rit-essentials">
                        {activeProtocol.essentials.map((item) => (
                          <span key={item} className="rit-tag">
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="rit-proto-sheet__steps">
                    <div className="rit-proto-sheet__steps-head">
                      <span className="rit-proto-sheet__section-label">CHECKLIST</span>
                      <span className="rit-proto-sheet__steps-count">
                        {doneCount > 0
                          ? `${doneCount} / ${activeProtocol.steps.length} DONE`
                          : `${activeProtocol.steps.length} STEPS`}
                      </span>
                    </div>

                    <ul className="rit-checklist rit-checklist--sheet">
                      {activeProtocol.steps.map((step, idx) => {
                        const isDone = Boolean(
                          checkedSteps[`${activeProtocol.id}:${step.id}`]
                        );
                        const linkedMov = findLinkedMovement(step.text, movements);
                        return (
                          <li
                            key={step.id}
                            className={`rit-checklist__item ${isDone ? 'is-done' : ''}`}
                            onClick={() => toggleStep(activeProtocol.id, step.id)}
                          >
                            <input
                              type="checkbox"
                              checked={isDone}
                              onChange={() => toggleStep(activeProtocol.id, step.id)}
                              onClick={(e) => e.stopPropagation()}
                            />
                            <span className="rit-checklist__step-num">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <div className="rit-checklist__body">
                              <span className="rit-checklist__text">{step.text}</span>
                              {step.why && (
                                <span className="rit-checklist__why">{step.why}</span>
                              )}
                            </div>
                            {linkedMov && (
                              <a
                                href={linkedMov.videoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rit-checklist__video-link"
                                onClick={(e) => e.stopPropagation()}
                                title={`Watch ${linkedMov.title}`}
                              >
                                Watch <ExternalLink size={11} />
                              </a>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  {activeProtocol.linkToJoy && (
                    <div className="rit-proto-sheet__foot">
                      <button
                        type="button"
                        className="rit-btn rit-btn--primary rit-btn--sm"
                        onClick={() => setActiveTab('joy')}
                      >
                        Open Leisure Menu <ArrowRight size={12} />
                      </button>
                    </div>
                  )}
                </article>
              );
            })()}
          </section>
        )}

        {/* ── TAB 2: MOVEMENT ────────────────────────────── */}
        {activeTab === 'movement' && (
          <section>
            <div className="rit-section-intro">
              <div>
                <span className="rit-overline">VOL. 09 // MOVEMENT LIBRARY</span>
                <h1 className="rit-heading">Pick the routine that fits right now.</h1>
                <p className="rit-subcopy">
                  Camilla Manor’s no-talking stretch, mobility, and mat bodyweight flows—organized by when to do each one.
                </p>
              </div>
              <div className="rit-pill-group">
                {missingOrLegacyMovementsCount > 0 && (
                  <button
                    type="button"
                    className="rit-btn rit-btn--primary rit-btn--sm"
                    onClick={handleSyncCamillaLibrary}
                  >
                    <Sparkles size={11} /> Sync Camilla Library ({missingOrLegacyMovementsCount})
                  </button>
                )}
                <a
                  href="https://www.youtube.com/@CamillaManor"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rit-btn rit-btn--ghost rit-btn--sm"
                >
                  Camilla Manor <ExternalLink size={11} />
                </a>
              </div>
            </div>

            <div className="rit-filters rit-filters--stacked">
              <div className="rit-pill-group">
                <button
                  type="button"
                  className={`rit-pill ${movementSituationFilter === 'all' ? 'is-active' : ''}`}
                  onClick={() => setMovementSituationFilter('all')}
                >
                  All Situations
                </button>
                {movementSituations.map((sit) => (
                  <button
                    key={sit}
                    type="button"
                    className={`rit-pill ${movementSituationFilter === sit ? 'is-active' : ''}`}
                    onClick={() => setMovementSituationFilter(sit)}
                  >
                    {sit}
                  </button>
                ))}
              </div>

              <div className="rit-pill-group">
                {(
                  [
                    { key: 'all', label: 'Any Length' },
                    { key: 'short', label: '≤ 12m' },
                    { key: 'medium', label: '14–20m' },
                    { key: 'long', label: '25m+' },
                  ] as const
                ).map((bucket) => (
                  <button
                    key={bucket.key}
                    type="button"
                    className={`rit-pill rit-pill--subtle ${movementDurationFilter === bucket.key ? 'is-active' : ''}`}
                    onClick={() => setMovementDurationFilter(bucket.key)}
                  >
                    {bucket.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredMovements.length === 0 ? (
              <div className="rit-empty">
                No routines match those filters. Try clearing the duration or situation filter.
              </div>
            ) : (
              <div className="rit-movement-grid">
                {filteredMovements.map((mov) => {
                  const ytId = extractYouTubeId(mov.videoUrl);
                  const thumbUrl = ytId
                    ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`
                    : null;
                  return (
                    <article key={mov.id} className="rit-movement-card">
                      {thumbUrl && (
                        <a
                          href={mov.videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rit-movement-card__thumb"
                          aria-label={`Watch ${mov.title}`}
                        >
                          <img src={thumbUrl} alt={mov.title} loading="lazy" />
                          {mov.durationMins && (
                            <span className="rit-movement-card__duration">
                              {mov.durationMins} MIN
                            </span>
                          )}
                        </a>
                      )}
                      <div className="rit-movement-card__body">
                        <div className="rit-movement-card__meta">
                          <div className="rit-pill-group">
                            <span className="rit-tag rit-tag--cobalt">{mov.category}</span>
                            <span className="rit-tag">{MOVEMENT_ENERGY_LABELS[mov.energy]}</span>
                          </div>
                          <button
                            type="button"
                            className={`rit-icon-btn ${mov.favorite ? 'is-fav' : ''}`}
                            onClick={() => handleToggleMovementFav(mov)}
                            aria-label="Toggle favorite"
                          >
                            <Star size={14} fill={mov.favorite ? 'currentColor' : 'none'} />
                          </button>
                        </div>

                        <h3 className="rit-movement-card__title">{mov.title}</h3>
                        {mov.instructor && (
                          <div className="rit-movement-card__instructor">{mov.instructor}</div>
                        )}

                        {mov.bestFor && (
                          <div className="rit-movement-card__when">
                            <span className="rit-movement-card__when-label">WHEN TO DO THIS</span>
                            <p className="rit-movement-card__when-text">{mov.bestFor}</p>
                          </div>
                        )}

                        {mov.notes && <p className="rit-movement-card__notes">{mov.notes}</p>}

                        <div className="rit-movement-card__actions">
                          {mov.videoUrl ? (
                            <a
                              href={mov.videoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rit-btn rit-btn--primary rit-btn--sm"
                            >
                              Watch <ExternalLink size={11} />
                            </a>
                          ) : (
                            <span />
                          )}

                          <div className="rit-pill-group">
                            <button
                              type="button"
                              className="rit-icon-btn"
                              onClick={() => {
                                setEditingMovement(mov);
                                setIsMovementFormOpen(true);
                              }}
                              aria-label="Edit routine"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              className="rit-icon-btn"
                              onClick={() => handleDeleteMovement(mov.id)}
                              aria-label="Delete routine"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ── TAB 3: LEISURE MENU + STATIONERY WEEKLY DESK PAD ─ */}
        {activeTab === 'joy' && (
          <section>
            {/* Mon–Sun Stationery Desk Pad (collapsible) */}
            <div className={`rit-deskpad ${deskpadOpen ? '' : 'is-collapsed'}`}>
              <div className="rit-deskpad__header">
                <div className="rit-deskpad__title-wrap">
                  <span className="rit-overline">
                    WEEKLY RHYTHM // {plannedSlotsCount > 0 ? `${plannedSlotsCount} SLOTTED` : 'BEFORE & AFTER WORK'}
                  </span>
                  <h2 className="rit-deskpad__title">This Week</h2>
                </div>
                <div className="rit-pill-group">
                  {deskpadOpen && plannedSlotsCount > 0 && (
                    <button
                      type="button"
                      className="rit-btn rit-btn--ghost rit-btn--sm"
                      onClick={handleClearWeek}
                    >
                      <RotateCcw size={11} /> Clear
                    </button>
                  )}
                  <button
                    type="button"
                    className="rit-btn rit-btn--ghost rit-btn--sm"
                    onClick={() => setDeskpadOpen((v) => !v)}
                    aria-expanded={deskpadOpen}
                  >
                    {deskpadOpen ? (
                      <>
                        Hide <ChevronUp size={12} />
                      </>
                    ) : (
                      <>
                        Open Week <ChevronDown size={12} />
                      </>
                    )}
                  </button>
                </div>
              </div>

              {deskpadOpen && (
                <div className="rit-deskpad__grid">
                  {DAYS_OF_WEEK.map((d) => {
                    const plan = weekPlan.find((w) => w.dayKey === d.key) || {
                      dayKey: d.key,
                      beforeWork: '',
                      afterWork: '',
                    };
                    const isToday = d.key === todayKey;
                    const isWeekend = d.key === 'sat' || d.key === 'sun';
                    return (
                      <div
                        key={d.key}
                        className={`rit-deskpad__col ${isToday ? 'is-today' : ''}`}
                      >
                        <div className="rit-deskpad__day">
                          <span>{d.short}</span>
                          {isToday && <span className="rit-deskpad__today-dot" title="Today" />}
                        </div>

                        {isWeekend ? (
                          <div className="rit-deskpad__slot rit-deskpad__slot--weekend">
                            <div className="rit-deskpad__slot-head">
                              <label htmlFor={`after-${d.key}`}>PLANS</label>
                              <button
                                type="button"
                                className="rit-deskpad__pick-btn"
                                title="Pick from Leisure"
                                onClick={(e) => openSlotPicker(e, d.key, 'afterWork')}
                              >
                                <Plus size={11} />
                              </button>
                            </div>
                            <textarea
                              id={`after-${d.key}`}
                              className="rit-deskpad__input rit-deskpad__input--weekend"
                              rows={5}
                              placeholder="Weekend plans…"
                              value={plan.afterWork}
                              onChange={(e) =>
                                handleWeekChange(d.key, 'afterWork', e.target.value)
                              }
                            />
                          </div>
                        ) : (
                          <>
                            <div className="rit-deskpad__slot">
                              <div className="rit-deskpad__slot-head">
                                <label htmlFor={`before-${d.key}`}>AM</label>
                                <button
                                  type="button"
                                  className="rit-deskpad__pick-btn"
                                  title="Pick from Leisure"
                                  onClick={(e) => openSlotPicker(e, d.key, 'beforeWork')}
                                >
                                  <Plus size={11} />
                                </button>
                              </div>
                              <textarea
                                id={`before-${d.key}`}
                                className="rit-deskpad__input"
                                rows={2}
                                placeholder="Before work…"
                                value={plan.beforeWork}
                                onChange={(e) =>
                                  handleWeekChange(d.key, 'beforeWork', e.target.value)
                                }
                              />
                            </div>

                            <div className="rit-deskpad__slot">
                              <div className="rit-deskpad__slot-head">
                                <label htmlFor={`after-${d.key}`}>PM</label>
                                <button
                                  type="button"
                                  className="rit-deskpad__pick-btn"
                                  title="Pick from Leisure"
                                  onClick={(e) => openSlotPicker(e, d.key, 'afterWork')}
                                >
                                  <Plus size={11} />
                                </button>
                              </div>
                              <textarea
                                id={`after-${d.key}`}
                                className="rit-deskpad__input"
                                rows={2}
                                placeholder="After work…"
                                value={plan.afterWork}
                                onChange={(e) =>
                                  handleWeekChange(d.key, 'afterWork', e.target.value)
                                }
                              />
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {slotPicker && (
                <>
                  <div
                    className="rit-deskpad__popover-backdrop"
                    onClick={() => setSlotPicker(null)}
                  />
                  <div
                    className="rit-deskpad__popover"
                    style={{ top: slotPicker.top, left: slotPicker.left }}
                  >
                    {(() => {
                      const isWeekendDay =
                        slotPicker.dayKey === 'sat' || slotPicker.dayKey === 'sun';
                      const allowedSlots: JoySlot[] = isWeekendDay
                        ? ['weekend']
                        : slotPicker.field === 'beforeWork'
                          ? ['before_work']
                          : ['after_work'];
                      const slotRank = (j: RitualJoy) => {
                        const slots = parseJoySlots(j.slot);
                        const idx = allowedSlots.findIndex((s) => slots.includes(s));
                        return idx === -1 ? 99 : idx;
                      };
                      const pickerJoys = joys
                        .filter((j) => slotRank(j) < 99)
                        .sort((a, b) => slotRank(a) - slotRank(b));
                      const plan = weekPlan.find((w) => w.dayKey === slotPicker.dayKey) || {
                        dayKey: slotPicker.dayKey,
                        beforeWork: '',
                        afterWork: '',
                      };
                      const currentVal = plan[slotPicker.field];
                      return pickerJoys.map((j) => (
                        <button
                          key={j.id}
                          type="button"
                          className="rit-deskpad__popover-item"
                          onClick={() => {
                            const next = currentVal.trim()
                              ? `${currentVal.trim()} · ${j.title}`
                              : j.title;
                            handleWeekChange(slotPicker.dayKey, slotPicker.field, next);
                            setSlotPicker(null);
                          }}
                        >
                          {j.title}
                        </button>
                      ));
                    })()}
                  </div>
                </>
              )}
            </div>

            {/* Scannable Leisure Menu Controls */}
            <div className="rit-filters">
              <div className="rit-pill-group">
                {(['all', 'before_work', 'after_work', 'weekend'] as const).map(
                  (slot) => (
                    <button
                      key={slot}
                      type="button"
                      className={`rit-pill ${joySlotFilter === slot ? 'is-active' : ''}`}
                      onClick={() => setJoySlotFilter(slot)}
                    >
                      {slot === 'all' ? 'All Times' : JOY_SLOT_LABELS[slot]}
                    </button>
                  )
                )}
              </div>

              <div className="rit-pill-group">
                {(['all', 'zero', 'gentle', 'energizing'] as const).map((energy) => (
                  <button
                    key={energy}
                    type="button"
                    className={`rit-pill rit-pill--subtle ${joyEnergyFilter === energy ? 'is-active' : ''}`}
                    onClick={() => setJoyEnergyFilter(energy)}
                  >
                    {energy === 'all'
                      ? 'Any Energy'
                      : energy === 'zero'
                        ? 'Zero'
                        : JOY_ENERGY_LABELS[energy]}
                  </button>
                ))}

                <button
                  type="button"
                  className="rit-btn rit-btn--primary rit-btn--sm"
                  onClick={handlePickForMe}
                >
                  <Shuffle size={12} /> Pick for Me
                </button>
              </div>
            </div>

            {spotlightJoy && (
              <div className="rit-spotlight">
                <div>
                  <span className="rit-overline">SUGGESTION FOR RIGHT NOW</span>
                  <div className="rit-spotlight__title">{spotlightJoy.title}</div>
                  {spotlightJoy.notes && (
                    <p className="rit-spotlight__notes">{spotlightJoy.notes}</p>
                  )}
                </div>
                <div className="rit-pill-group">
                  <button
                    type="button"
                    className="rit-btn rit-btn--primary rit-btn--sm"
                    onClick={() => slotJoyIntoDay(spotlightJoy, todayKey)}
                  >
                    + Slot into Today
                  </button>
                  <button
                    type="button"
                    className="rit-btn rit-btn--ghost rit-btn--sm"
                    onClick={handlePickForMe}
                  >
                    Another
                  </button>
                  <button
                    type="button"
                    className="rit-icon-btn"
                    onClick={() => setSpotlightJoy(null)}
                    aria-label="Dismiss suggestion"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            )}

            {/* Editorial Printed-Menu Directory */}
            {groupedJoys.length === 0 ? (
              <div className="rit-empty">
                No leisure ideas match those filters.
              </div>
            ) : (
              <div
                className={`rit-menu-columns ${groupedJoys.length === 1 ? 'rit-menu-columns--single' : ''}`}
              >
                {groupedJoys.map((group) => (
                  <div key={group.slot} className="rit-menu-group">
                    <div className="rit-menu-group__head">
                      <span className="rit-menu-group__title">{group.label}</span>
                      <span className="rit-menu-group__count">{group.items.length}</span>
                    </div>

                    <ul className="rit-menu-list">
                      {group.items.map((joy) => {
                        const rowKey = `${group.slot}:${joy.id}`;
                        const isExpanded = expandedJoyId === rowKey;
                        return (
                          <li
                            key={rowKey}
                            className={`rit-menu-row ${isExpanded ? 'is-expanded' : ''}`}
                          >
                            <div
                              className="rit-menu-row__main"
                              onClick={() =>
                                setExpandedJoyId(isExpanded ? null : rowKey)
                              }
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setExpandedJoyId(isExpanded ? null : rowKey);
                                }
                              }}
                            >
                              <div className="rit-menu-row__left">
                                <button
                                  type="button"
                                  className={`rit-menu-row__fav ${joy.favorite ? 'is-fav' : ''}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleJoyFav(joy);
                                  }}
                                  aria-label="Toggle favorite"
                                >
                                  <Star
                                    size={12}
                                    fill={joy.favorite ? 'currentColor' : 'none'}
                                  />
                                </button>
                                <span className="rit-menu-row__title">{joy.title}</span>
                              </div>

                              <div className="rit-menu-row__right">
                                {joy.duration && (
                                  <span className="rit-menu-row__dur">{joy.duration}</span>
                                )}
                                <span
                                  className={`rit-energy-dot rit-energy-dot--${joy.energy}`}
                                  title={JOY_ENERGY_LABELS[joy.energy]}
                                  aria-label={JOY_ENERGY_LABELS[joy.energy]}
                                />
                                <button
                                  type="button"
                                  className="rit-menu-row__add"
                                  title="Add to Today"
                                  aria-label={`Add ${joy.title} to Today`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    slotJoyIntoDay(joy, todayKey);
                                  }}
                                >
                                  <Plus size={12} />
                                </button>
                              </div>
                            </div>

                            {isExpanded && (
                              <div className="rit-menu-row__drawer">
                                <div className="rit-menu-row__meta-line">
                                  {formatJoySlotLabel(joy.slot)} · {JOY_ENERGY_LABELS[joy.energy]}
                                  {joy.duration ? ` · ${joy.duration}` : ''}
                                </div>
                                {joy.notes && (
                                  <p className="rit-menu-row__notes">{joy.notes}</p>
                                )}
                                <div className="rit-menu-row__drawer-actions">
                                  <button
                                    type="button"
                                    className="rit-btn rit-btn--ghost rit-btn--sm"
                                    onClick={() => slotJoyIntoDay(joy, todayKey)}
                                  >
                                    + Slot into Today
                                  </button>
                                  <div className="rit-pill-group">
                                    <button
                                      type="button"
                                      className="rit-icon-btn"
                                      onClick={() => {
                                        setEditingJoy(joy);
                                        setIsJoyFormOpen(true);
                                      }}
                                      aria-label="Edit idea"
                                    >
                                      <Pencil size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      className="rit-icon-btn"
                                      onClick={() => handleDeleteJoy(joy.id)}
                                      aria-label="Delete idea"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ── TAB 4: PRACTICES & SKILLS ────────────────────── */}
        {activeTab === 'practices' && (
          <PracticesView
            practices={practices}
            onSavePractice={handleSavePractice}
            onDeletePractice={handleDeletePractice}
            composerTrigger={practiceComposerTrigger}
          />
        )}
      </main>

      {/* ── PROTOCOL DETAIL CHECKLIST MODAL ──────────────── */}
      {viewingProtocol && (
        <div
          className="rit-modal-backdrop"
          onClick={() => setViewingProtocol(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="rit-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rit-modal__head">
              <div className="rit-modal__head-left">
                <div>
                  <span className="rit-overline">{viewingProtocol.category}</span>
                  <h2 className="rit-modal__title">{viewingProtocol.title}</h2>
                  {viewingProtocol.mantra && (
                    <p className="rit-protocol-card__mantra" style={{ marginTop: 6 }}>
                      {viewingProtocol.mantra}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                className="rit-icon-btn"
                onClick={() => setViewingProtocol(null)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            {viewingProtocol.essentials.length > 0 && (
              <div>
                <span className="rit-overline">ON HAND</span>
                <div className="rit-essentials">
                  {viewingProtocol.essentials.map((item) => (
                    <span key={item} className="rit-tag">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div>
              <span className="rit-overline">STEPS</span>
              <ul className="rit-checklist">
                {viewingProtocol.steps.map((step) => {
                  const isDone = Boolean(
                    checkedSteps[`${viewingProtocol.id}:${step.id}`]
                  );
                  const linkedMov = findLinkedMovement(step.text, movements);
                  return (
                    <li
                      key={step.id}
                      className={`rit-checklist__item ${isDone ? 'is-done' : ''}`}
                      onClick={() => toggleStep(viewingProtocol.id, step.id)}
                    >
                      <input
                        type="checkbox"
                        checked={isDone}
                        onChange={() => toggleStep(viewingProtocol.id, step.id)}
                        onClick={(e) => e.stopPropagation()}
                      />
                      <div className="rit-checklist__body">
                        <span className="rit-checklist__text">{step.text}</span>
                        {step.why && (
                          <span className="rit-checklist__why">{step.why}</span>
                        )}
                      </div>
                      {linkedMov && (
                        <a
                          href={linkedMov.videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rit-checklist__video-link"
                          onClick={(e) => e.stopPropagation()}
                          title={`Watch ${linkedMov.title}`}
                        >
                          Watch <ExternalLink size={11} />
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            {viewingProtocol.linkToJoy && (
              <button
                type="button"
                className="rit-btn rit-btn--primary"
                onClick={() => {
                  setViewingProtocol(null);
                  setActiveTab('joy');
                }}
              >
                Open Leisure <ArrowRight size={14} />
              </button>
            )}

            <div className="rit-modal__foot">
              <button
                type="button"
                className="rit-btn rit-btn--ghost rit-btn--sm"
                onClick={() => resetProtocolChecks(viewingProtocol)}
              >
                <RotateCcw size={12} /> Reset Checks
              </button>
              <div className="rit-pill-group">
                <button
                  type="button"
                  className="rit-btn rit-btn--ghost rit-btn--sm"
                  onClick={() => {
                    setEditingProtocol(viewingProtocol);
                    setIsProtocolFormOpen(true);
                  }}
                >
                  <Pencil size={12} /> Edit
                </button>
                <button
                  type="button"
                  className="rit-btn rit-btn--danger rit-btn--sm"
                  onClick={() => handleDeleteProtocol(viewingProtocol.id)}
                >
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── PROTOCOL FORM MODAL ──────────────────────────── */}
      {isProtocolFormOpen && (
        <ProtocolFormModal
          initial={editingProtocol}
          nextOrder={protocols.length + 1}
          onClose={() => {
            setIsProtocolFormOpen(false);
            setEditingProtocol(null);
          }}
          onSave={handleSaveProtocol}
        />
      )}

      {/* ── MOVEMENT FORM MODAL ──────────────────────────── */}
      {isMovementFormOpen && (
        <MovementFormModal
          initial={editingMovement}
          nextOrder={movements.length + 1}
          onClose={() => {
            setIsMovementFormOpen(false);
            setEditingMovement(null);
          }}
          onSave={handleSaveMovement}
        />
      )}

      {/* ── JOY FORM MODAL ───────────────────────────────── */}
      {isJoyFormOpen && (
        <JoyFormModal
          initial={editingJoy}
          onClose={() => {
            setIsJoyFormOpen(false);
            setEditingJoy(null);
          }}
          onSave={handleSaveJoy}
        />
      )}
    </div>
  );
};

/* ── Inline Form Modals ──────────────────────────────────────────────────── */

const ProtocolFormModal: React.FC<{
  initial: RitualProtocol | null;
  nextOrder: number;
  onClose: () => void;
  onSave: (p: RitualProtocol) => void;
}> = ({ initial, nextOrder, onClose, onSave }) => {
  const [title, setTitle] = useState(initial?.title || '');
  const [category, setCategory] = useState(initial?.category || 'Body & Relief');
  const [mantra, setMantra] = useState(initial?.mantra || '');
  const [stepsText, setStepsText] = useState(
    initial
      ? initial.steps
          .map((s) => (s.why ? `${s.text} | ${s.why}` : s.text))
          .join('\n')
      : ''
  );
  const [essentialsText, setEssentialsText] = useState(
    initial ? initial.essentials.join(', ') : ''
  );
  const [linkToJoy, setLinkToJoy] = useState(initial?.linkToJoy ?? false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const id = initial?.id || `proto-${Date.now()}`;
    const steps = stepsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, idx) => {
        const [rawText, ...rest] = line.split('|');
        const text = rawText.trim();
        const why = rest.join('|').trim();
        return { id: `${id}-s${idx}`, text, ...(why ? { why } : {}) };
      })
      .filter((s) => s.text);
    const essentials = essentialsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onSave({
      id,
      title: title.trim(),
      category: category.trim() || 'Body & Relief',
      mantra: mantra.trim(),
      steps,
      essentials,
      linkToJoy,
      sortOrder: initial?.sortOrder ?? nextOrder,
    });
  };

  return (
    <div className="rit-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="rit-modal" onClick={(e) => e.stopPropagation()}>
        <div className="rit-modal__head">
          <h2 className="rit-modal__title">
            {initial ? 'Edit Protocol' : 'New Protocol'}
          </h2>
          <button type="button" className="rit-icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <form className="rit-form" onSubmit={handleSubmit}>
          <div className="rit-field-row">
            <div className="rit-field">
              <label>Title</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div className="rit-field">
              <label>Category</label>
              <input
                list="rit-proto-categories"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
              <datalist id="rit-proto-categories">
                {PROTOCOL_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>
          <div className="rit-field">
            <label>When to Open / Strategy</label>
            <input
              value={mantra}
              onChange={(e) => setMantra(e.target.value)}
              placeholder="First sign of a scratchy throat—hit it early tonight…"
            />
          </div>
          <div className="rit-field">
            <label>Steps (one per line; optional “| why” note)</label>
            <textarea
              value={stepsText}
              onChange={(e) => setStepsText(e.target.value)}
              placeholder="Make ginger tea&#10;Take a hot shower&#10;Rest early"
            />
          </div>
          <div className="rit-field">
            <label>On Hand / Essentials (comma-separated)</label>
            <input
              value={essentialsText}
              onChange={(e) => setEssentialsText(e.target.value)}
              placeholder="Tea, Electrolytes, Humidifier"
            />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={linkToJoy}
              onChange={(e) => setLinkToJoy(e.target.checked)}
            />
            Show “Open Leisure” shortcut inside this protocol
          </label>
          <div className="rit-modal__foot">
            <button type="button" className="rit-btn rit-btn--ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="rit-btn rit-btn--primary">
              Save Protocol
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const MovementFormModal: React.FC<{
  initial: RitualMovement | null;
  nextOrder: number;
  onClose: () => void;
  onSave: (m: RitualMovement) => void;
}> = ({ initial, nextOrder, onClose, onSave }) => {
  const [title, setTitle] = useState(initial?.title || '');
  const [instructor, setInstructor] = useState(initial?.instructor || 'Camilla Manor');
  const [category, setCategory] = useState(initial?.category || 'Morning');
  const [energy, setEnergy] = useState<MovementEnergy>(initial?.energy || 'gentle');
  const [durationMins, setDurationMins] = useState(
    initial?.durationMins ? String(initial.durationMins) : '15'
  );
  const [videoUrl, setVideoUrl] = useState(initial?.videoUrl || '');
  const [bestFor, setBestFor] = useState(initial?.bestFor || '');
  const [notes, setNotes] = useState(initial?.notes || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: initial?.id || `mov-${Date.now()}`,
      title: title.trim(),
      instructor: instructor.trim(),
      category: category.trim() || 'Morning',
      energy,
      durationMins: durationMins ? Number(durationMins) : null,
      videoUrl: videoUrl.trim(),
      steps: initial?.steps || [],
      bestFor: bestFor.trim(),
      notes: notes.trim(),
      favorite: initial?.favorite ?? false,
      sortOrder: initial?.sortOrder ?? nextOrder,
    });
  };

  return (
    <div className="rit-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="rit-modal" onClick={(e) => e.stopPropagation()}>
        <div className="rit-modal__head">
          <h2 className="rit-modal__title">
            {initial ? 'Edit Routine' : 'New Movement Routine'}
          </h2>
          <button type="button" className="rit-icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <form className="rit-form" onSubmit={handleSubmit}>
          <div className="rit-field">
            <label>Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="rit-field-row">
            <div className="rit-field">
              <label>Instructor</label>
              <input value={instructor} onChange={(e) => setInstructor(e.target.value)} />
            </div>
            <div className="rit-field">
              <label>Situation</label>
              <input
                list="rit-mov-situations"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
              <datalist id="rit-mov-situations">
                {MOVEMENT_SITUATIONS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
          </div>
          <div className="rit-field-row">
            <div className="rit-field">
              <label>Energy</label>
              <select
                value={energy}
                onChange={(e) => setEnergy(e.target.value as MovementEnergy)}
              >
                <option value="gentle">Gentle</option>
                <option value="moderate">Moderate</option>
                <option value="energizing">Energizing</option>
              </select>
            </div>
            <div className="rit-field">
              <label>Duration (mins)</label>
              <input
                type="number"
                min={1}
                value={durationMins}
                onChange={(e) => setDurationMins(e.target.value)}
              />
            </div>
          </div>
          <div className="rit-field">
            <label>When to Do This</label>
            <input
              value={bestFor}
              onChange={(e) => setBestFor(e.target.value)}
              placeholder="e.g. 5pm right after closing laptop to undo neck & hip tightness…"
            />
          </div>
          <div className="rit-field">
            <label>YouTube / Video URL</label>
            <input
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
            />
          </div>
          <div className="rit-field">
            <label>Notes (optional)</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="rit-modal__foot">
            <button type="button" className="rit-btn rit-btn--ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="rit-btn rit-btn--primary">
              Save Routine
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const JoyFormModal: React.FC<{
  initial: RitualJoy | null;
  onClose: () => void;
  onSave: (j: RitualJoy) => void;
}> = ({ initial, onClose, onSave }) => {
  const [title, setTitle] = useState(initial?.title || '');
  const [slots, setSlots] = useState<JoySlot[]>(() =>
    initial?.slot ? parseJoySlots(initial.slot) : ['after_work']
  );
  const [energy, setEnergy] = useState<JoyEnergy>(initial?.energy || 'gentle');
  const [duration, setDuration] = useState(initial?.duration || '');
  const [notes, setNotes] = useState(initial?.notes || '');

  const toggleSlot = (s: JoySlot) => {
    setSlots((prev) => {
      if (prev.includes(s)) {
        const next = prev.filter((x) => x !== s);
        return next.length > 0 ? next : [s];
      }
      return [...prev, s];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: initial?.id || `joy-${Date.now()}`,
      title: title.trim(),
      slot: slots.join(','),
      energy,
      duration: duration.trim(),
      notes: notes.trim(),
      favorite: initial?.favorite ?? false,
    });
  };

  return (
    <div className="rit-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="rit-modal" onClick={(e) => e.stopPropagation()}>
        <div className="rit-modal__head">
          <h2 className="rit-modal__title">{initial ? 'Edit Idea' : 'Add to Leisure'}</h2>
          <button type="button" className="rit-icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <form className="rit-form" onSubmit={handleSubmit}>
          <div className="rit-field">
            <label>Activity</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Sunset walk, solo coffee + book…"
              required
            />
          </div>
          <div className="rit-field">
            <label>Best Time (select one or more)</label>
            <div className="rit-pill-group">
              {(['before_work', 'after_work', 'weekend'] as const).map(
                (s) => (
                  <button
                    key={s}
                    type="button"
                    className={`rit-pill ${slots.includes(s) ? 'is-active' : ''}`}
                    onClick={() => toggleSlot(s)}
                  >
                    {JOY_SLOT_LABELS[s]}
                  </button>
                )
              )}
            </div>
          </div>
          <div className="rit-field-row">
            <div className="rit-field">
              <label>Energy Needed</label>
              <select
                value={energy}
                onChange={(e) => setEnergy(e.target.value as JoyEnergy)}
              >
                <option value="zero">Zero Energy</option>
                <option value="gentle">Gentle</option>
                <option value="energizing">Energizing</option>
              </select>
            </div>
            <div className="rit-field">
              <label>Duration (optional)</label>
              <input
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="30m, 1h…"
              />
            </div>
          </div>
          <div className="rit-field">
            <label>Notes (optional — shown on click)</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="rit-modal__foot">
            <button type="button" className="rit-btn rit-btn--ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="rit-btn rit-btn--primary">
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RitualsApp;
