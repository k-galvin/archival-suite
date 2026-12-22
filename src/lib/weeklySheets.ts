import { getAuthenticatedClient } from '@archival/supabase';

export type WeekDayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface WeeklyItem {
  id: string;
  text: string;
  done?: boolean;
}

export interface WeeklyDayData {
  items: WeeklyItem[];
  crossedOff: boolean;
}

export interface WeeklySheet {
  weekStart: string; // YYYY-MM-DD (Monday)
  days: Record<WeekDayKey, WeeklyDayData>;
  notes: string;
  updatedAt: string;
}

export interface RhythmStamp {
  id: string;
  label: string;
  category: 'movement' | 'peace' | 'skills' | 'life';
  sortOrder: number;
}

export const DEFAULT_RHYTHM_STAMPS: RhythmStamp[] = [
  { id: 'stamp-coastal-walk', label: 'Coastal solo walk', category: 'movement', sortOrder: 0 },
  { id: 'stamp-treadmill', label: 'Treadmill walk', category: 'movement', sortOrder: 1 },
  { id: 'stamp-run', label: 'Run', category: 'movement', sortOrder: 2 },
  { id: 'stamp-yoga', label: 'Yoga practice', category: 'movement', sortOrder: 3 },
  { id: 'stamp-pilates', label: 'Pilates', category: 'movement', sortOrder: 4 },
  { id: 'stamp-pushups', label: 'Push-ups', category: 'movement', sortOrder: 5 },
  { id: 'stamp-grocery-walk', label: 'Walk for groceries', category: 'movement', sortOrder: 6 },
  { id: 'stamp-unplug', label: 'Unplug before bed', category: 'peace', sortOrder: 7 },
  { id: 'stamp-photo', label: 'Take a photo today', category: 'life', sortOrder: 8 },
  { id: 'stamp-surf', label: 'Surf session', category: 'skills', sortOrder: 9 },
  { id: 'stamp-ceramics', label: 'Ceramics', category: 'skills', sortOrder: 10 },
  { id: 'stamp-french', label: 'French basics', category: 'skills', sortOrder: 11 },
  { id: 'stamp-solo-date', label: 'Monthly journaling solo date', category: 'peace', sortOrder: 12 },
];

const STAMPS_STORAGE_KEY = 'archival_weekly_rhythm_stamps_v1';

export const WEEK_DAYS: { key: WeekDayKey; short: string; label: string; offset: number }[] = [
  { key: 'mon', short: 'MON', label: 'Monday', offset: 0 },
  { key: 'tue', short: 'TUE', label: 'Tuesday', offset: 1 },
  { key: 'wed', short: 'WED', label: 'Wednesday', offset: 2 },
  { key: 'thu', short: 'THU', label: 'Thursday', offset: 3 },
  { key: 'fri', short: 'FRI', label: 'Friday', offset: 4 },
  { key: 'sat', short: 'SAT', label: 'Saturday', offset: 5 },
  { key: 'sun', short: 'SUN', label: 'Sunday', offset: 6 },
];

const STORAGE_PREFIX = 'archival_weekly_sheet_v1:';

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** Returns YYYY-MM-DD for the Monday of the week containing `date`. */
export function getMondayIso(date: Date = new Date()): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0=Sun, 1=Mon, ...
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return formatIsoDate(d);
}

export function shiftWeekIso(weekStartIso: string, deltaWeeks: number): string {
  const d = parseIsoDate(weekStartIso);
  d.setDate(d.getDate() + deltaWeeks * 7);
  return formatIsoDate(d);
}

export function getDateForDayOffset(weekStartIso: string, offset: number): Date {
  const d = parseIsoDate(weekStartIso);
  d.setDate(d.getDate() + offset);
  return d;
}

export function formatWeekRangeLabel(weekStartIso: string): string {
  const start = parseIsoDate(weekStartIso);
  const end = getDateForDayOffset(weekStartIso, 6);
  const startMonth = start.toLocaleString('en-US', { month: 'short' });
  const endMonth = end.toLocaleString('en-US', { month: 'short' });
  if (start.getMonth() === end.getMonth()) {
    return `${startMonth} ${start.getDate()} — ${end.getDate()}`;
  }
  return `${startMonth} ${start.getDate()} — ${endMonth} ${end.getDate()}`;
}

export function createEmptyDays(): Record<WeekDayKey, WeeklyDayData> {
  return {
    mon: { items: [], crossedOff: false },
    tue: { items: [], crossedOff: false },
    wed: { items: [], crossedOff: false },
    thu: { items: [], crossedOff: false },
    fri: { items: [], crossedOff: false },
    sat: { items: [], crossedOff: false },
    sun: { items: [], crossedOff: false },
  };
}

export function createEmptySheet(weekStart: string): WeeklySheet {
  return {
    weekStart,
    days: createEmptyDays(),
    notes: '',
    updatedAt: new Date(0).toISOString(),
  };
}

function normalizeDays(raw: unknown): Record<WeekDayKey, WeeklyDayData> {
  const base = createEmptyDays();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;
  for (const { key } of WEEK_DAYS) {
    const entry = obj[key];
    if (entry && typeof entry === 'object') {
      const e = entry as { items?: unknown; crossedOff?: unknown };
      const items: WeeklyItem[] = Array.isArray(e.items)
        ? e.items
            .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
            .map((it) => ({
              id: typeof it.id === 'string' && it.id ? it.id : makeItemId(),
              text: typeof it.text === 'string' ? it.text : '',
              done: Boolean(it.done),
            }))
        : [];
      base[key] = {
        items,
        crossedOff: Boolean(e.crossedOff),
      };
    }
  }
  return base;
}

export function makeItemId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `wi_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function readLocalWeeklySheet(weekStart: string): WeeklySheet {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${weekStart}`);
    if (!raw) return createEmptySheet(weekStart);
    const parsed = JSON.parse(raw) as Partial<WeeklySheet>;
    return {
      weekStart,
      days: normalizeDays(parsed.days),
      notes: typeof parsed.notes === 'string' ? parsed.notes : '',
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date(0).toISOString(),
    };
  } catch {
    return createEmptySheet(weekStart);
  }
}

export function writeLocalWeeklySheet(sheet: WeeklySheet): void {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${sheet.weekStart}`, JSON.stringify(sheet));
  } catch {
    // ignore storage quota errors
  }
}

export async function fetchWeeklySheetCloud(weekStart: string): Promise<WeeklySheet | null> {
  const client = await getAuthenticatedClient();
  if (!client) return null;

  const { data, error } = await client
    .from('weekly_sheets')
    .select('week_start, days, notes, updated_at')
    .eq('week_start', weekStart)
    .maybeSingle();

  if (error || !data) return null;

  return {
    weekStart: data.week_start,
    days: normalizeDays(data.days),
    notes: typeof data.notes === 'string' ? data.notes : '',
    updatedAt: typeof data.updated_at === 'string' ? data.updated_at : new Date().toISOString(),
  };
}

export async function upsertWeeklySheetCloud(sheet: WeeklySheet): Promise<boolean> {
  const client = await getAuthenticatedClient();
  if (!client) return false;

  const { error } = await client.from('weekly_sheets').upsert(
    {
      week_start: sheet.weekStart,
      days: sheet.days,
      notes: sheet.notes,
      updated_at: sheet.updatedAt,
    },
    { onConflict: 'week_start' }
  );

  return !error;
}

export function readLocalRhythmStamps(): RhythmStamp[] {
  try {
    const raw = localStorage.getItem(STAMPS_STORAGE_KEY);
    if (!raw) return DEFAULT_RHYTHM_STAMPS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_RHYTHM_STAMPS;
    return parsed as RhythmStamp[];
  } catch {
    return DEFAULT_RHYTHM_STAMPS;
  }
}

export function writeLocalRhythmStamps(stamps: RhythmStamp[]): void {
  try {
    localStorage.setItem(STAMPS_STORAGE_KEY, JSON.stringify(stamps));
  } catch {
    // ignore storage quota errors
  }
}

export async function fetchRhythmStampsCloud(): Promise<RhythmStamp[] | null> {
  const client = await getAuthenticatedClient();
  if (!client) return null;

  const { data, error } = await client
    .from('weekly_rhythm_stamps')
    .select('id, label, category, sort_order')
    .order('sort_order', { ascending: true });

  if (error || !data) return null;
  if (data.length === 0) return null;

  return data.map((row) => ({
    id: String(row.id),
    label: String(row.label),
    category:
      row.category === 'peace' || row.category === 'skills' || row.category === 'life'
        ? row.category
        : 'movement',
    sortOrder: Number(row.sort_order ?? 0),
  }));
}

export async function upsertRhythmStampCloud(stamp: RhythmStamp): Promise<boolean> {
  const client = await getAuthenticatedClient();
  if (!client) return false;
  const { error } = await client.from('weekly_rhythm_stamps').upsert({
    id: stamp.id,
    label: stamp.label.trim(),
    category: stamp.category,
    sort_order: stamp.sortOrder,
    updated_at: new Date().toISOString(),
  });
  return !error;
}

export async function deleteRhythmStampCloud(id: string): Promise<boolean> {
  const client = await getAuthenticatedClient();
  if (!client) return false;
  const { error } = await client.from('weekly_rhythm_stamps').delete().eq('id', id);
  return !error;
}
