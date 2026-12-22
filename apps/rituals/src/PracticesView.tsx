import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { PracticeDomain, RitualPractice } from './types';

interface PracticesViewProps {
  practices: RitualPractice[];
  onSavePractice: (p: RitualPractice) => void;
  onDeletePractice: (id: string) => void;
  composerTrigger: number;
}

function formatShortDate(iso: string): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export const PracticesView: React.FC<PracticesViewProps> = ({
  practices,
  onSavePractice,
  onDeletePractice,
  composerTrigger,
}) => {
  const [domainFilter, setDomainFilter] = useState<'all' | PracticeDomain>('all');
  const [milestoneDrafts, setMilestoneDrafts] = useState<Record<string, string>>({});

  // Edit / New modal state
  const [editing, setEditing] = useState<RitualPractice | null>(null);
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [lastTrigger, setLastTrigger] = useState(composerTrigger);

  if (composerTrigger !== lastTrigger) {
    setLastTrigger(composerTrigger);
    setEditing(null);
    setIsNewOpen(true);
  }

  const visiblePractices = useMemo(() => {
    if (domainFilter === 'all') return practices;
    return practices.filter((p) => p.domain === domainFilter);
  }, [practices, domainFilter]);

  const movementCount = useMemo(
    () => practices.filter((p) => p.domain === 'movement').length,
    [practices]
  );
  const skillCount = useMemo(
    () => practices.filter((p) => p.domain === 'skill').length,
    [practices]
  );

  function handleAddMilestone(practice: RitualPractice) {
    const text = (milestoneDrafts[practice.id] || '').trim();
    if (!text) return;
    const today = new Date().toISOString().slice(0, 10);
    const updated: RitualPractice = {
      ...practice,
      milestones: [
        { id: `ms-${Date.now()}`, date: today, text },
        ...practice.milestones,
      ],
      updatedAt: new Date().toISOString(),
    };
    onSavePractice(updated);
    setMilestoneDrafts((prev) => ({ ...prev, [practice.id]: '' }));
  }

  function handleDeleteMilestone(practice: RitualPractice, milestoneId: string) {
    onSavePractice({
      ...practice,
      milestones: practice.milestones.filter((m) => m.id !== milestoneId),
      updatedAt: new Date().toISOString(),
    });
  }

  return (
    <section className="rit-practices" aria-label="Practices and Skills">
      <div className="rit-practices__head">
        <div>
          <span className="rit-overline">2027 SLOW-BURN PROGRESSIONS</span>
          <h1 className="rit-practices__title">Practices &amp; Skills</h1>
          <p className="rit-practices__sub">
            Zero-streak benchmarks for movement milestones and skills you’re building at your own pace.
          </p>
        </div>

        <div className="rit-pill-group">
          <button
            type="button"
            className={`rit-pill ${domainFilter === 'all' ? 'is-active' : ''}`}
            onClick={() => setDomainFilter('all')}
          >
            All ({practices.length})
          </button>
          <button
            type="button"
            className={`rit-pill ${domainFilter === 'movement' ? 'is-active' : ''}`}
            onClick={() => setDomainFilter('movement')}
          >
            Movement ({movementCount})
          </button>
          <button
            type="button"
            className={`rit-pill ${domainFilter === 'skill' ? 'is-active' : ''}`}
            onClick={() => setDomainFilter('skill')}
          >
            Skills ({skillCount})
          </button>
        </div>
      </div>

      <div className="rit-practices__grid">
        {visiblePractices.map((practice) => (
          <article key={practice.id} className="rit-practice-card">
            <div className="rit-practice-card__top">
              <div>
                <span className={`rit-practice-badge is-${practice.domain}`}>
                  {practice.domain === 'movement' ? 'MOVEMENT' : 'SKILL'}
                </span>
                <h2 className="rit-practice-card__title">{practice.title}</h2>
              </div>

              <div className="rit-practice-card__actions">
                <button
                  type="button"
                  className="rit-icon-btn"
                  onClick={() => {
                    setEditing(practice);
                    setIsNewOpen(true);
                  }}
                  aria-label={`Edit ${practice.title}`}
                >
                  <Pencil size={13} />
                </button>
                <button
                  type="button"
                  className="rit-icon-btn"
                  onClick={() => onDeletePractice(practice.id)}
                  aria-label={`Delete ${practice.title}`}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>

            {practice.currentStage && (
              <div className="rit-practice-block">
                <span className="rit-practice-label">CURRENT STAGE</span>
                <p className="rit-practice-stage">{practice.currentStage}</p>
              </div>
            )}

            {practice.nextStep && (
              <div className="rit-practice-next">
                <span className="rit-practice-next__kicker">
                  <ArrowRight size={10} /> NEXT TINY STEP
                </span>
                <p className="rit-practice-next__text">{practice.nextStep}</p>
              </div>
            )}

            {practice.notes && (
              <p className="rit-practice-notes">{practice.notes}</p>
            )}

            {/* Quick Milestone / Session Log */}
            <div className="rit-practice-log">
              <span className="rit-practice-label">
                RECENT NOTES &amp; MILESTONES ({practice.milestones.length})
              </span>

              <div className="rit-practice-log__add">
                <input
                  type="text"
                  value={milestoneDrafts[practice.id] || ''}
                  onChange={(e) =>
                    setMilestoneDrafts((prev) => ({
                      ...prev,
                      [practice.id]: e.target.value,
                    }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddMilestone(practice);
                    }
                  }}
                  placeholder="Log a session, rep PR, or milestone..."
                  aria-label={`Log milestone for ${practice.title}`}
                />
                <button
                  type="button"
                  className="rit-practice-log__btn"
                  onClick={() => handleAddMilestone(practice)}
                  aria-label="Add milestone"
                >
                  <Plus size={12} />
                </button>
              </div>

              {practice.milestones.length > 0 && (
                <ul className="rit-practice-milestones">
                  {practice.milestones.slice(0, 5).map((ms) => (
                    <li key={ms.id} className="rit-practice-milestone">
                      <span className="rit-practice-milestone__date">
                        {formatShortDate(ms.date)}
                      </span>
                      <span className="rit-practice-milestone__text">{ms.text}</span>
                      <button
                        type="button"
                        className="rit-practice-milestone__del"
                        onClick={() => handleDeleteMilestone(practice, ms.id)}
                        aria-label="Remove milestone"
                      >
                        <X size={10} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </article>
        ))}
      </div>

      {isNewOpen && (
        <PracticeFormModal
          initial={editing}
          nextOrder={practices.length}
          onClose={() => {
            setIsNewOpen(false);
            setEditing(null);
          }}
          onSave={(saved) => {
            onSavePractice(saved);
            setIsNewOpen(false);
            setEditing(null);
          }}
        />
      )}
    </section>
  );
};

const PracticeFormModal: React.FC<{
  initial: RitualPractice | null;
  nextOrder: number;
  onClose: () => void;
  onSave: (p: RitualPractice) => void;
}> = ({ initial, nextOrder, onClose, onSave }) => {
  const [title, setTitle] = useState(initial?.title || '');
  const [domain, setDomain] = useState<PracticeDomain>(initial?.domain || 'movement');
  const [currentStage, setCurrentStage] = useState(initial?.currentStage || '');
  const [nextStep, setNextStep] = useState(initial?.nextStep || '');
  const [notes, setNotes] = useState(initial?.notes || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: initial?.id || `prac-${Date.now()}`,
      title: title.trim(),
      domain,
      currentStage: currentStage.trim(),
      nextStep: nextStep.trim(),
      notes: notes.trim(),
      milestones: initial?.milestones || [],
      sortOrder: initial?.sortOrder ?? nextOrder,
      createdAt: initial?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div
      className="rit-modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <form
        className="rit-modal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="rit-modal__head">
          <div className="rit-modal__head-left">
            <div>
              <span className="rit-overline">2027 PRACTICE</span>
              <h2 className="rit-modal__title">
                {initial ? `Edit ${initial.title}` : 'New Practice or Skill'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            className="rit-icon-btn"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="rit-form-grid">
          <label className="rit-field">
            <span className="rit-overline">NAME</span>
            <input
              type="text"
              className="rit-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Push-Ups, Surfing, French..."
              required
            />
          </label>

          <div className="rit-field">
            <span className="rit-overline">DOMAIN</span>
            <div className="rit-pill-group">
              <button
                type="button"
                className={`rit-pill ${domain === 'movement' ? 'is-active' : ''}`}
                onClick={() => setDomain('movement')}
              >
                Movement
              </button>
              <button
                type="button"
                className={`rit-pill ${domain === 'skill' ? 'is-active' : ''}`}
                onClick={() => setDomain('skill')}
              >
                Skill
              </button>
            </div>
          </div>

          <label className="rit-field">
            <span className="rit-overline">CURRENT STAGE</span>
            <input
              type="text"
              className="rit-input"
              value={currentStage}
              onChange={(e) => setCurrentStage(e.target.value)}
              placeholder="Where you are right now..."
            />
          </label>

          <label className="rit-field">
            <span className="rit-overline">NEXT TINY STEP</span>
            <input
              type="text"
              className="rit-input"
              value={nextStep}
              onChange={(e) => setNextStep(e.target.value)}
              placeholder="Smallest next action..."
            />
          </label>

          <label className="rit-field">
            <span className="rit-overline">NOTES</span>
            <textarea
              className="rit-textarea"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Helpful context, cues, or resources..."
            />
          </label>
        </div>

        <div className="rit-modal__foot">
          <button type="button" className="rit-btn rit-btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="rit-btn rit-btn--primary">
            <Check size={13} /> Save Practice
          </button>
        </div>
      </form>
    </div>
  );
};
