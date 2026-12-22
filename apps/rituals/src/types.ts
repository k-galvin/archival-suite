export interface ProtocolStep {
  id: string;
  text: string;
  why?: string;
}

export interface RitualProtocol {
  id: string;
  title: string;
  /** Short situational trigger / strategy line */
  mantra: string;
  category: string;
  steps: ProtocolStep[];
  essentials: string[];
  linkToJoy: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export const PROTOCOL_CATEGORIES = [
  'Body & Relief',
  'Travel & Sleep',
  'Home',
] as const;

export type MovementEnergy = 'gentle' | 'moderate' | 'energizing';

export const MOVEMENT_SITUATIONS = [
  'Morning',
  'Desk & Neck',
  'Hips & Travel',
  'Recovery & Sleep',
  'Strength & Core',
  'Full Reset',
] as const;

export interface RitualMovement {
  id: string;
  title: string;
  instructor: string;
  category: string;
  energy: MovementEnergy;
  durationMins: number | null;
  videoUrl: string;
  steps: ProtocolStep[];
  /** Prescriptive trigger: when to reach for this routine */
  bestFor?: string;
  notes: string;
  favorite: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

const BEST_FOR_SEP = '\n---\n';

export function encodeMovementNotes(bestFor: string | undefined, notes: string): string {
  const bf = (bestFor || '').trim();
  const n = (notes || '').trim();
  if (!bf) return n;
  return n ? `${bf}${BEST_FOR_SEP}${n}` : `${bf}${BEST_FOR_SEP}`;
}

export function decodeMovementNotes(raw: string): { bestFor: string; notes: string } {
  const str = String(raw || '');
  const idx = str.indexOf(BEST_FOR_SEP);
  if (idx === -1) {
    return { bestFor: '', notes: str.trim() };
  }
  return {
    bestFor: str.slice(0, idx).trim(),
    notes: str.slice(idx + BEST_FOR_SEP.length).trim(),
  };
}

export type JoySlot = 'before_work' | 'after_work' | 'weekend';
export type JoyEnergy = 'zero' | 'gentle' | 'energizing';

export interface RitualJoy {
  id: string;
  title: string;
  /** Single JoySlot or comma-separated JoySlots, e.g. 'after_work,weekend' */
  slot: string;
  energy: JoyEnergy;
  duration: string;
  notes: string;
  favorite: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface WeekDayPlan {
  dayKey: DayKey;
  beforeWork: string;
  afterWork: string;
  updatedAt?: string;
}

export const DAYS_OF_WEEK: { key: DayKey; short: string; label: string }[] = [
  { key: 'mon', short: 'MON', label: 'Monday' },
  { key: 'tue', short: 'TUE', label: 'Tuesday' },
  { key: 'wed', short: 'WED', label: 'Wednesday' },
  { key: 'thu', short: 'THU', label: 'Thursday' },
  { key: 'fri', short: 'FRI', label: 'Friday' },
  { key: 'sat', short: 'SAT', label: 'Saturday' },
  { key: 'sun', short: 'SUN', label: 'Sunday' },
];

export const JOY_SLOT_LABELS: Record<JoySlot, string> = {
  before_work: 'Before Work',
  after_work: 'After Work',
  weekend: 'Weekend',
};

const VALID_JOY_SLOTS = new Set<string>(Object.keys(JOY_SLOT_LABELS));

export function parseJoySlots(slot: string): JoySlot[] {
  const rawParts = String(slot || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const out = new Set<JoySlot>();
  for (const p of rawParts) {
    if (p === 'anytime') {
      out.add('before_work');
      out.add('after_work');
      out.add('weekend');
    } else if (p === 'at_home') {
      out.add('after_work');
      out.add('weekend');
    } else if (VALID_JOY_SLOTS.has(p)) {
      out.add(p as JoySlot);
    }
  }
  return out.size > 0 ? Array.from(out) : ['after_work'];
}

export function formatJoySlotLabel(slot: string): string {
  return parseJoySlots(slot)
    .map((s) => JOY_SLOT_LABELS[s])
    .join(' / ');
}

export const MOVEMENT_ENERGY_LABELS: Record<MovementEnergy, string> = {
  gentle: 'Gentle',
  moderate: 'Moderate',
  energizing: 'Energizing',
};

export const JOY_ENERGY_LABELS: Record<JoyEnergy, string> = {
  zero: 'Zero Energy',
  gentle: 'Gentle',
  energizing: 'Energizing',
};

export type PracticeDomain = 'movement' | 'skill';

export interface PracticeMilestone {
  id: string;
  date: string; // YYYY-MM-DD
  text: string;
}

export interface RitualPractice {
  id: string;
  title: string;
  domain: PracticeDomain;
  currentStage: string;
  nextStep: string;
  notes: string;
  milestones: PracticeMilestone[];
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export const SEED_PRACTICES: RitualPractice[] = [
  {
    id: 'prac-pushups',
    title: 'Push-Ups',
    domain: 'movement',
    currentStage: 'Building up to full reps',
    nextStep: 'Do 2–3 quick sets after a walk or before showering',
    notes: 'Focus on clean form & scapular stability.',
    milestones: [],
    sortOrder: 0,
  },
  {
    id: 'prac-running',
    title: 'Running',
    domain: 'movement',
    currentStage: 'Getting back into it for endorphins & community',
    nextStep: 'Try a local run club or an easy coastal jog this weekend',
    notes: 'Treadmill after work on weekdays; outdoors in daylight on weekends.',
    milestones: [],
    sortOrder: 1,
  },
  {
    id: 'prac-yoga',
    title: 'Yoga Practice',
    domain: 'movement',
    currentStage: 'Building strength & flexibility gradually',
    nextStep: 'Schedule 1 class or 20-min flow this week',
    notes: 'Pair with Pilates for fun and thoracic/hip opening.',
    milestones: [],
    sortOrder: 2,
  },
  {
    id: 'prac-surfing',
    title: 'Surfing',
    domain: 'skill',
    currentStage: 'Keep learning & getting comfortable in the water',
    nextStep: 'Consider booking another lesson',
    notes: '',
    milestones: [],
    sortOrder: 3,
  },
  {
    id: 'prac-ceramics',
    title: 'Ceramics',
    domain: 'skill',
    currentStage: 'Ready to get back to the wheel',
    nextStep: 'Sign up for another class or look into a studio membership',
    notes: '',
    milestones: [],
    sortOrder: 4,
  },
  {
    id: 'prac-french',
    title: 'French',
    domain: 'skill',
    currentStage: 'Dipping toes in — low commitment basics',
    nextStep: 'Pick a beginner audio lesson or 10-min morning routine',
    notes: 'Keep it light and fun.',
    milestones: [],
    sortOrder: 5,
  },
];
