export interface ProtocolStep {
  id: string;
  text: string;
  why?: string;
}

export interface RitualProtocol {
  id: string;
  title: string;
  mantra: string;
  category: string;
  steps: ProtocolStep[];
  essentials: string[];
  linkToJoy: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export type MovementEnergy = 'gentle' | 'moderate' | 'energizing';

export interface RitualMovement {
  id: string;
  title: string;
  instructor: string;
  category: string;
  energy: MovementEnergy;
  durationMins: number | null;
  videoUrl: string;
  steps: ProtocolStep[];
  notes: string;
  favorite: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export type JoySlot = 'anytime' | 'before_work' | 'after_work' | 'at_home' | 'weekend';
export type JoyEnergy = 'zero' | 'gentle' | 'energizing';

export interface RitualJoy {
  id: string;
  title: string;
  slot: JoySlot;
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
  anytime: 'Anytime',
  before_work: 'Before Work',
  after_work: 'After Work',
  at_home: 'At Home',
  weekend: 'Weekend',
};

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
