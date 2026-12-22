import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import {
  ChevronLeft,
  ChevronRight,
  X,
  Check,
  RotateCcw,
  Plus,
  GripVertical,
  Sparkles,
} from 'lucide-react';
import {
  WEEK_DAYS,
  WeekDayKey,
  WeeklySheet,
  RhythmStamp,
  createEmptyDays,
  deleteRhythmStampCloud,
  fetchRhythmStampsCloud,
  fetchWeeklySheetCloud,
  formatIsoDate,
  formatWeekRangeLabel,
  getDateForDayOffset,
  getMondayIso,
  makeItemId,
  readLocalRhythmStamps,
  readLocalWeeklySheet,
  shiftWeekIso,
  upsertRhythmStampCloud,
  upsertWeeklySheetCloud,
  writeLocalRhythmStamps,
  writeLocalWeeklySheet,
} from '../lib/weeklySheets';
import './WeeklyPlannerSheet.scss';

interface WeeklyPlannerSheetProps {
  open: boolean;
  session: Session | null;
  onClose: () => void;
  onOpenAuth: () => void;
}

export const WeeklyPlannerSheet: React.FC<WeeklyPlannerSheetProps> = ({
  open,
  session,
  onClose,
  onOpenAuth,
}) => {
  const todayIso = useMemo(() => formatIsoDate(new Date()), []);
  const currentWeekStart = useMemo(() => getMondayIso(new Date()), []);

  const [weekStart, setWeekStart] = useState<string>(currentWeekStart);
  const [sheet, setSheet] = useState<WeeklySheet>(() => readLocalWeeklySheet(currentWeekStart));
  const [drafts, setDrafts] = useState<Record<WeekDayKey, string>>({
    mon: '',
    tue: '',
    wed: '',
    thu: '',
    fri: '',
    sat: '',
    sun: '',
  });
  const [syncState, setSyncState] = useState<'idle' | 'saving' | 'saved' | 'local'>('idle');
  const [confirmClear, setConfirmClear] = useState(false);
  const [stampsOpen, setStampsOpen] = useState(false);
  const [stamps, setStamps] = useState<RhythmStamp[]>(() => readLocalRhythmStamps());
  const [newStampLabel, setNewStampLabel] = useState('');
  const [stampTargetDay, setStampTargetDay] = useState<WeekDayKey>(() => {
    const dayMap: WeekDayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    return dayMap[new Date().getDay()] || 'mon';
  });
  const [recentStampFeedback, setRecentStampFeedback] = useState<string | null>(null);
  const [dragArmedId, setDragArmedId] = useState<string | null>(null);
  const [dragging, setDragging] = useState<{ dayKey: WeekDayKey; itemId: string } | null>(null);
  const [dropTarget, setDropTarget] = useState<{
    dayKey: WeekDayKey;
    index: number;
  } | null>(null);

  const saveTimerRef = useRef<number | null>(null);
  const latestSheetRef = useRef<WeeklySheet>(sheet);
  latestSheetRef.current = sheet;

  // Load week from local cache immediately, then hydrate from Supabase if newer
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const local = readLocalWeeklySheet(weekStart);
    setSheet(local);
    setConfirmClear(false);
    setDrafts({ mon: '', tue: '', wed: '', thu: '', fri: '', sat: '', sun: '' });

    if (!session) {
      setSyncState('local');
      return;
    }

    fetchWeeklySheetCloud(weekStart).then((remote) => {
      if (cancelled) return;
      if (remote) {
        const localTime = Date.parse(local.updatedAt) || 0;
        const remoteTime = Date.parse(remote.updatedAt) || 0;
        if (remoteTime >= localTime) {
          setSheet(remote);
          writeLocalWeeklySheet(remote);
        }
        setSyncState('saved');
      } else {
        setSyncState('idle');
      }
    });

    fetchRhythmStampsCloud().then((remoteStamps) => {
      if (cancelled || !remoteStamps) return;
      setStamps(remoteStamps);
      writeLocalRhythmStamps(remoteStamps);
    });

    return () => {
      cancelled = true;
    };
  }, [open, weekStart, session]);

  // Escape to close
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  // Flush pending debounced save on unmount or week switch
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const persistSheet = useCallback(
    (next: WeeklySheet) => {
      setSheet(next);
      writeLocalWeeklySheet(next);

      if (!session) {
        setSyncState('local');
        return;
      }

      setSyncState('saving');
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = window.setTimeout(async () => {
        const ok = await upsertWeeklySheetCloud(next);
        setSyncState(ok ? 'saved' : 'local');
      }, 450);
    },
    [session]
  );

  const mutateSheet = useCallback(
    (updater: (prev: WeeklySheet) => WeeklySheet) => {
      const next = updater(latestSheetRef.current);
      persistSheet({
        ...next,
        updatedAt: new Date().toISOString(),
      });
    },
    [persistSheet]
  );

  const handleAddItem = (dayKey: WeekDayKey) => {
    const text = (drafts[dayKey] || '').trim();
    if (!text) return;
    mutateSheet((prev) => ({
      ...prev,
      days: {
        ...prev.days,
        [dayKey]: {
          ...prev.days[dayKey],
          items: [...prev.days[dayKey].items, { id: makeItemId(), text, done: false }],
        },
      },
    }));
    setDrafts((prev) => ({ ...prev, [dayKey]: '' }));
  };

  const handleApplyStamp = (label: string, dayKey: WeekDayKey = stampTargetDay) => {
    const clean = label.trim();
    if (!clean) return;
    mutateSheet((prev) => ({
      ...prev,
      days: {
        ...prev.days,
        [dayKey]: {
          ...prev.days[dayKey],
          items: [...prev.days[dayKey].items, { id: makeItemId(), text: clean, done: false }],
        },
      },
    }));
    const dayMeta = WEEK_DAYS.find((d) => d.key === dayKey);
    setRecentStampFeedback(`Stamped "${clean}" → ${dayMeta?.short || dayKey.toUpperCase()}`);
    window.setTimeout(() => {
      setRecentStampFeedback((prev) =>
        prev === `Stamped "${clean}" → ${dayMeta?.short || dayKey.toUpperCase()}` ? null : prev
      );
    }, 1800);
  };

  const handleAddCustomStamp = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newStampLabel.trim();
    if (!label) return;
    const stamp: RhythmStamp = {
      id: `stamp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label,
      category: 'movement',
      sortOrder: stamps.length,
    };
    const next = [...stamps, stamp];
    setStamps(next);
    writeLocalRhythmStamps(next);
    setNewStampLabel('');
    if (session) {
      upsertRhythmStampCloud(stamp);
    }
  };

  const handleRemoveStamp = (id: string) => {
    const next = stamps.filter((s) => s.id !== id);
    setStamps(next);
    writeLocalRhythmStamps(next);
    if (session) {
      deleteRhythmStampCloud(id);
    }
  };

  const handleToggleItemDone = (dayKey: WeekDayKey, itemId: string) => {
    mutateSheet((prev) => ({
      ...prev,
      days: {
        ...prev.days,
        [dayKey]: {
          ...prev.days[dayKey],
          items: prev.days[dayKey].items.map((it) =>
            it.id === itemId ? { ...it, done: !it.done } : it
          ),
        },
      },
    }));
  };

  const handleEditItemText = (dayKey: WeekDayKey, itemId: string, text: string) => {
    mutateSheet((prev) => ({
      ...prev,
      days: {
        ...prev.days,
        [dayKey]: {
          ...prev.days[dayKey],
          items: prev.days[dayKey].items.map((it) =>
            it.id === itemId ? { ...it, text } : it
          ),
        },
      },
    }));
  };

  const handleRemoveItem = (dayKey: WeekDayKey, itemId: string) => {
    mutateSheet((prev) => ({
      ...prev,
      days: {
        ...prev.days,
        [dayKey]: {
          ...prev.days[dayKey],
          items: prev.days[dayKey].items.filter((it) => it.id !== itemId),
        },
      },
    }));
  };

  const handleMoveItem = useCallback(
    (sourceDay: WeekDayKey, itemId: string, targetDay: WeekDayKey, targetIndex: number) => {
      mutateSheet((prev) => {
        const sourceItems = [...prev.days[sourceDay].items];
        const fromIndex = sourceItems.findIndex((it) => it.id === itemId);
        if (fromIndex === -1) return prev;

        const [moved] = sourceItems.splice(fromIndex, 1);

        if (sourceDay === targetDay) {
          const adjustedIndex = fromIndex < targetIndex ? targetIndex - 1 : targetIndex;
          const clamped = Math.max(0, Math.min(adjustedIndex, sourceItems.length));
          if (clamped === fromIndex) return prev;
          sourceItems.splice(clamped, 0, moved);
          return {
            ...prev,
            days: {
              ...prev.days,
              [sourceDay]: {
                ...prev.days[sourceDay],
                items: sourceItems,
              },
            },
          };
        }

        const targetItems = [...prev.days[targetDay].items];
        const clamped = Math.max(0, Math.min(targetIndex, targetItems.length));
        targetItems.splice(clamped, 0, moved);

        return {
          ...prev,
          days: {
            ...prev.days,
            [sourceDay]: {
              ...prev.days[sourceDay],
              items: sourceItems,
            },
            [targetDay]: {
              ...prev.days[targetDay],
              items: targetItems,
            },
          },
        };
      });
    },
    [mutateSheet]
  );

  const handleDragStart = (
    e: React.DragEvent<HTMLLIElement>,
    dayKey: WeekDayKey,
    itemId: string
  ) => {
    setDragging({ dayKey, itemId });
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', JSON.stringify({ dayKey, itemId }));
  };

  const handleItemDragOver = (
    e: React.DragEvent<HTMLLIElement>,
    dayKey: WeekDayKey,
    index: number
  ) => {
    if (!dragging) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    const rect = e.currentTarget.getBoundingClientRect();
    const isAfter = e.clientY > rect.top + rect.height / 2;
    const nextIndex = isAfter ? index + 1 : index;
    setDropTarget((prev) =>
      prev && prev.dayKey === dayKey && prev.index === nextIndex
        ? prev
        : { dayKey, index: nextIndex }
    );
  };

  const handleDayDragOver = (
    e: React.DragEvent<HTMLElement>,
    dayKey: WeekDayKey,
    itemCount: number
  ) => {
    if (!dragging) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDropTarget((prev) =>
      prev && prev.dayKey === dayKey && prev.index === itemCount
        ? prev
        : { dayKey, index: itemCount }
    );
  };

  const handleDropOnDay = (e: React.DragEvent<HTMLElement>, fallbackDay: WeekDayKey) => {
    e.preventDefault();
    if (!dragging) return;
    const targetDay = dropTarget?.dayKey ?? fallbackDay;
    const targetIndex =
      dropTarget?.index ?? latestSheetRef.current.days[targetDay].items.length;
    handleMoveItem(dragging.dayKey, dragging.itemId, targetDay, targetIndex);
    setDragging(null);
    setDropTarget(null);
    setDragArmedId(null);
  };

  const handleDragEnd = () => {
    setDragging(null);
    setDropTarget(null);
    setDragArmedId(null);
  };

  const handleToggleCrossOffDay = (dayKey: WeekDayKey) => {
    mutateSheet((prev) => ({
      ...prev,
      days: {
        ...prev.days,
        [dayKey]: {
          ...prev.days[dayKey],
          crossedOff: !prev.days[dayKey].crossedOff,
        },
      },
    }));
  };

  const handleNotesChange = (value: string) => {
    mutateSheet((prev) => ({
      ...prev,
      notes: value,
    }));
  };

  const handleClearWeek = () => {
    mutateSheet((prev) => ({
      ...prev,
      days: createEmptyDays(),
      notes: '',
    }));
    setConfirmClear(false);
  };

  if (!open) return null;

  const isCurrentWeek = weekStart === currentWeekStart;
  const weekRangeLabel = formatWeekRangeLabel(weekStart);
  const yearLabel = weekStart.slice(0, 4);
  const crossedCount = WEEK_DAYS.filter((d) => sheet.days[d.key]?.crossedOff).length;
  const hasAnyContent =
    WEEK_DAYS.some(
      (d) => (sheet.days[d.key]?.items.length || 0) > 0 || sheet.days[d.key]?.crossedOff
    ) || Boolean(sheet.notes.trim());

  return (
    <div
      className="weekly-sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Weekly Desk Pad"
      onClick={onClose}
    >
      <div className="weekly-sheet" onClick={(e) => e.stopPropagation()}>
        {/* Watercolor wash header band */}
        <header className="weekly-sheet__header">
          <img
            src="/home/week_wash.png"
            alt=""
            aria-hidden="true"
            className="weekly-sheet__wash"
            draggable={false}
          />

          <div className="weekly-sheet__header-inner">
            <div className="weekly-sheet__title-group">
              <div className="weekly-sheet__kicker font-mono">
                <span>THIS WEEK</span>
                <span className="weekly-sheet__kicker-sep">·</span>
                <span>{yearLabel}</span>
                {crossedCount > 0 && (
                  <>
                    <span className="weekly-sheet__kicker-sep">·</span>
                    <span>{crossedCount}/7 PASSED</span>
                  </>
                )}
              </div>

              <div className="weekly-sheet__nav-row">
                <button
                  type="button"
                  className="weekly-sheet__nav-btn"
                  onClick={() => setWeekStart((w) => shiftWeekIso(w, -1))}
                  aria-label="Previous week"
                  title="Previous week"
                >
                  <ChevronLeft size={16} />
                </button>

                <h2 className="weekly-sheet__range font-editorial">{weekRangeLabel}</h2>

                <button
                  type="button"
                  className="weekly-sheet__nav-btn"
                  onClick={() => setWeekStart((w) => shiftWeekIso(w, 1))}
                  aria-label="Next week"
                  title="Next week"
                >
                  <ChevronRight size={16} />
                </button>

                {!isCurrentWeek && (
                  <button
                    type="button"
                    className="weekly-sheet__today-pill font-mono"
                    onClick={() => setWeekStart(currentWeekStart)}
                  >
                    TODAY
                  </button>
                )}
              </div>
            </div>

            <div className="weekly-sheet__header-actions">
              <button
                type="button"
                className={`weekly-sheet__text-btn font-mono ${stampsOpen ? 'is-active' : ''}`}
                onClick={() => setStampsOpen((v) => !v)}
                title="Toggle 2027 Rhythm Stamps tray"
                aria-expanded={stampsOpen}
              >
                <Sparkles size={12} />
                <span>RHYTHM STAMPS</span>
              </button>

              {hasAnyContent && !confirmClear && (
                <button
                  type="button"
                  className="weekly-sheet__text-btn font-mono"
                  onClick={() => setConfirmClear(true)}
                  title="Clear this week's sheet"
                >
                  <RotateCcw size={12} />
                  <span>CLEAR</span>
                </button>
              )}

              {confirmClear && (
                <div className="weekly-sheet__confirm-clear">
                  <button
                    type="button"
                    className="weekly-sheet__confirm-yes font-mono"
                    onClick={handleClearWeek}
                  >
                    CLEAR SHEET
                  </button>
                  <button
                    type="button"
                    className="weekly-sheet__text-btn font-mono"
                    onClick={() => setConfirmClear(false)}
                  >
                    CANCEL
                  </button>
                </div>
              )}

              <button
                type="button"
                className="weekly-sheet__close"
                onClick={onClose}
                aria-label="Close weekly sheet"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        </header>

        {/* Collapsible Rhythm Stamps Tray */}
        {stampsOpen && (
          <section className="weekly-stamps" aria-label="Rhythm Stamps">
            <div className="weekly-stamps__top">
              <div className="weekly-stamps__label-wrap">
                <span className="weekly-stamps__kicker font-mono">RHYTHM STAMPS</span>
                <span className="weekly-stamps__hint font-editorial">
                  {recentStampFeedback || 'Tap a stamp to add to the selected day'}
                </span>
              </div>

              <div className="weekly-stamps__days" role="group" aria-label="Target day for stamps">
                {WEEK_DAYS.map((d) => (
                  <button
                    key={d.key}
                    type="button"
                    className={`weekly-stamps__day-pill font-mono ${
                      stampTargetDay === d.key ? 'is-selected' : ''
                    }`}
                    onClick={() => setStampTargetDay(d.key)}
                    title={`Stamp to ${d.label}`}
                  >
                    {d.short}
                  </button>
                ))}
              </div>
            </div>

            <div className="weekly-stamps__chips">
              {stamps.map((stamp) => (
                <div key={stamp.id} className="weekly-stamps__chip-wrap">
                  <button
                    type="button"
                    className="weekly-stamps__chip"
                    onClick={() => handleApplyStamp(stamp.label)}
                    title={`Add "${stamp.label}" to ${stampTargetDay.toUpperCase()}`}
                  >
                    <Plus size={10} />
                    <span>{stamp.label}</span>
                  </button>
                  <button
                    type="button"
                    className="weekly-stamps__chip-del"
                    onClick={() => handleRemoveStamp(stamp.id)}
                    aria-label={`Remove "${stamp.label}" stamp`}
                    title="Remove stamp"
                  >
                    <X size={9} />
                  </button>
                </div>
              ))}

              <form className="weekly-stamps__add-form" onSubmit={handleAddCustomStamp}>
                <input
                  type="text"
                  className="weekly-stamps__add-input"
                  placeholder="+ Custom stamp..."
                  value={newStampLabel}
                  onChange={(e) => setNewStampLabel(e.target.value)}
                  aria-label="Create custom rhythm stamp"
                />
                {newStampLabel.trim() && (
                  <button type="submit" className="weekly-stamps__add-btn font-mono">
                    ADD
                  </button>
                )}
              </form>
            </div>
          </section>
        )}

        {/* Mon–Sun one-view stationery grid */}
        <div className="weekly-sheet__grid">
          {WEEK_DAYS.map(({ key, short, label, offset }) => {
            const dateObj = getDateForDayOffset(weekStart, offset);
            const dateIso = formatIsoDate(dateObj);
            const dayNum = dateObj.getDate();
            const isToday = dateIso === todayIso;
            const isPast = dateIso < todayIso;
            const dayData = sheet.days[key] || { items: [], crossedOff: false };
            const isCrossed = dayData.crossedOff;

            return (
              <section
                key={key}
                className={`weekly-day ${isToday ? 'is-today' : ''} ${
                  isPast ? 'is-past' : ''
                } ${isCrossed ? 'is-crossed' : ''} ${
                  dropTarget?.dayKey === key ? 'is-drop-day' : ''
                }`}
                aria-label={label}
                onDragOver={(e) => handleDayDragOver(e, key, dayData.items.length)}
                onDrop={(e) => handleDropOnDay(e, key)}
              >
                {/* Hand-drawn watercolor/ink diagonal stroke when day is crossed off */}
                {isCrossed && (
                  <svg
                    className="weekly-day__strike-svg"
                    viewBox="0 0 240 160"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M 14 142 C 74 106, 158 58, 226 18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 22 146 C 84 111, 162 64, 222 26"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                      opacity="0.45"
                    />
                  </svg>
                )}

                <div className="weekly-day__head">
                  <div className="weekly-day__label-wrap">
                    <span className="weekly-day__short font-mono">{short}</span>
                    <span className="weekly-day__num font-editorial">{dayNum}</span>
                    {isToday && <span className="weekly-day__today-dot" title="Today" />}
                  </div>

                  <button
                    type="button"
                    className={`weekly-day__cross-btn font-mono ${isCrossed ? 'is-active' : ''}`}
                    onClick={() => handleToggleCrossOffDay(key)}
                    title={isCrossed ? 'Uncross day' : 'Cross off passed day'}
                    aria-pressed={isCrossed}
                  >
                    {isCrossed ? (
                      <>
                        <Check size={11} />
                        <span>DONE</span>
                      </>
                    ) : (
                      <span>{isPast ? 'CROSS OFF' : '✓'}</span>
                    )}
                  </button>
                </div>

                <ul className="weekly-day__items">
                  {dayData.items.map((item, idx) => {
                    const isDraggingItem = dragging?.itemId === item.id;
                    const showDropBefore =
                      dropTarget?.dayKey === key && dropTarget.index === idx;
                    const showDropAfter =
                      dropTarget?.dayKey === key &&
                      idx === dayData.items.length - 1 &&
                      dropTarget.index === dayData.items.length;

                    return (
                      <li
                        key={item.id}
                        draggable={dragArmedId === item.id}
                        onDragStart={(e) => handleDragStart(e, key, item.id)}
                        onDragOver={(e) => handleItemDragOver(e, key, idx)}
                        onDrop={(e) => handleDropOnDay(e, key)}
                        onDragEnd={handleDragEnd}
                        className={`weekly-day__item ${item.done ? 'is-done' : ''} ${
                          isDraggingItem ? 'is-dragging' : ''
                        } ${showDropBefore ? 'is-drop-before' : ''} ${
                          showDropAfter ? 'is-drop-after' : ''
                        }`}
                      >
                        <button
                          type="button"
                          className="weekly-day__drag-handle"
                          onMouseDown={() => setDragArmedId(item.id)}
                          onMouseUp={() => setDragArmedId(null)}
                          onKeyDown={(e) => {
                            if (e.key === 'ArrowUp' && idx > 0) {
                              e.preventDefault();
                              handleMoveItem(key, item.id, key, idx - 1);
                            } else if (
                              e.key === 'ArrowDown' &&
                              idx < dayData.items.length - 1
                            ) {
                              e.preventDefault();
                              handleMoveItem(key, item.id, key, idx + 2);
                            }
                          }}
                          aria-label={`Reorder "${item.text || 'item'}" (drag or press arrow keys)`}
                          title="Drag to reorder or move to another day"
                        >
                          <GripVertical size={11} />
                        </button>

                        <button
                          type="button"
                          className="weekly-day__bullet"
                          onClick={() => handleToggleItemDone(key, item.id)}
                          aria-label={item.done ? 'Mark undone' : 'Mark done'}
                        >
                          <span className="weekly-day__bullet-dot" />
                        </button>

                        <input
                          type="text"
                          className="weekly-day__item-input"
                          value={item.text}
                          onChange={(e) => handleEditItemText(key, item.id, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Backspace' && item.text === '') {
                              e.preventDefault();
                              handleRemoveItem(key, item.id);
                            } else if (e.altKey && e.key === 'ArrowUp' && idx > 0) {
                              e.preventDefault();
                              handleMoveItem(key, item.id, key, idx - 1);
                            } else if (
                              e.altKey &&
                              e.key === 'ArrowDown' &&
                              idx < dayData.items.length - 1
                            ) {
                              e.preventDefault();
                              handleMoveItem(key, item.id, key, idx + 2);
                            }
                          }}
                          aria-label={`Edit item on ${label}`}
                        />

                        <button
                          type="button"
                          className="weekly-day__remove"
                          onClick={() => handleRemoveItem(key, item.id)}
                          aria-label="Remove item"
                          tabIndex={-1}
                        >
                          <X size={11} />
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <div className="weekly-day__add-row">
                  <Plus size={11} className="weekly-day__add-icon" />
                  <input
                    type="text"
                    className="weekly-day__add-input"
                    placeholder="Add plan..."
                    value={drafts[key]}
                    onChange={(e) =>
                      setDrafts((prev) => ({ ...prev, [key]: e.target.value }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddItem(key);
                      }
                    }}
                    onBlur={() => {
                      if (drafts[key].trim()) handleAddItem(key);
                    }}
                    aria-label={`Add plan for ${label}`}
                  />
                </div>
              </section>
            );
          })}

          {/* 8th slot in the 4x2 grid: loose "Notes / Sometime This Week" pad */}
          <section className="weekly-day weekly-day--notes" aria-label="Weekly Notes">
            <div className="weekly-day__head">
              <div className="weekly-day__label-wrap">
                <span className="weekly-day__short font-mono">NOTES</span>
                <span className="weekly-day__notes-sub font-editorial">sometime this week</span>
              </div>
            </div>

            <textarea
              className="weekly-day__notes-input"
              placeholder="Errands, ideas, things to remember..."
              value={sheet.notes}
              onChange={(e) => handleNotesChange(e.target.value)}
              rows={5}
            />
          </section>
        </div>

        <footer className="weekly-sheet__footer font-mono">
          <span className="weekly-sheet__hint">
            Drag handles to reorder or move between days · Tap ✓ to cross off a day
          </span>

          {session ? (
            <span className="weekly-sheet__sync">
              {syncState === 'saving' ? 'SAVING…' : 'SYNCED'}
            </span>
          ) : (
            <button
              type="button"
              className="weekly-sheet__sync-btn font-mono"
              onClick={onOpenAuth}
            >
              LOCAL ONLY · SIGN IN TO SYNC
            </button>
          )}
        </footer>
      </div>
    </div>
  );
};
