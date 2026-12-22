import { getSupabaseClient, getAuthSession } from '@archival/supabase';
import type {
  DayKey,
  JoyEnergy,
  MovementEnergy,
  PracticeDomain,
  PracticeMilestone,
  ProtocolStep,
  RitualJoy,
  RitualMovement,
  RitualPractice,
  RitualProtocol,
  WeekDayPlan,
} from './types';
import {
  DAYS_OF_WEEK,
  decodeMovementNotes,
  encodeMovementNotes,
  parseJoySlots,
} from './types';

const LS_KEYS = {
  protocols: 'archival_rituals_protocols_v1',
  movements: 'archival_rituals_movements_v1',
  joys: 'archival_rituals_joys_v1',
  week: 'archival_rituals_week_v1',
  checked: 'archival_rituals_checked_v1',
  practices: 'archival_rituals_practices_v1',
};

export function readLocal<T>(key: keyof typeof LS_KEYS, fallback: T): T {
  try {
    const raw = localStorage.getItem(LS_KEYS[key]);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeLocal<T>(key: keyof typeof LS_KEYS, value: T): void {
  try {
    localStorage.setItem(LS_KEYS[key], JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function parseSteps(raw: unknown): ProtocolStep[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, idx) => {
      if (typeof item === 'string') return { id: `step-${idx}`, text: item };
      if (item && typeof item === 'object' && 'text' in item) {
        const o = item as { id?: unknown; text?: unknown; why?: unknown };
        const why = typeof o.why === 'string' && o.why.trim() ? o.why.trim() : undefined;
        return { id: String(o.id || `step-${idx}`), text: String(o.text || ''), ...(why ? { why } : {}) };
      }
      return null;
    })
    .filter((s): s is ProtocolStep => Boolean(s && s.text.trim()));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapProtocolRow(r: Record<string, any>): RitualProtocol {
  return {
    id: String(r.id),
    title: String(r.title || 'Untitled Protocol'),
    mantra: String(r.mantra || ''),
    category: String(r.category || 'Body & Relief'),
    steps: parseSteps(r.steps),
    essentials: Array.isArray(r.essentials) ? r.essentials.map(String) : [],
    linkToJoy: Boolean(r.link_to_joy),
    sortOrder: Number(r.sort_order ?? 0),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapMovementRow(r: Record<string, any>): RitualMovement {
  const energy = r.energy === 'moderate' || r.energy === 'energizing' ? r.energy : 'gentle';
  const { bestFor, notes } = decodeMovementNotes(String(r.notes || ''));
  return {
    id: String(r.id),
    title: String(r.title || 'Untitled Routine'),
    instructor: String(r.instructor || ''),
    category: String(r.category || 'Morning'),
    energy: energy as MovementEnergy,
    durationMins: r.duration_mins != null ? Number(r.duration_mins) : null,
    videoUrl: String(r.video_url || ''),
    steps: parseSteps(r.steps),
    bestFor,
    notes,
    favorite: Boolean(r.favorite),
    sortOrder: Number(r.sort_order ?? 0),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapJoyRow(r: Record<string, any>): RitualJoy {
  const slot = parseJoySlots(String(r.slot || '')).join(',');
  const energy: JoyEnergy =
    r.energy === 'zero' || r.energy === 'gentle' || r.energy === 'energizing'
      ? r.energy
      : 'gentle';
  return {
    id: String(r.id),
    title: String(r.title || 'Untitled Idea'),
    slot,
    energy,
    duration: String(r.duration || ''),
    notes: String(r.notes || ''),
    favorite: Boolean(r.favorite),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function fetchAllRitualsCloud(): Promise<{
  protocols: RitualProtocol[];
  movements: RitualMovement[];
  joys: RitualJoy[];
  week: WeekDayPlan[];
  hasWeekRows: boolean;
} | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const session = await getAuthSession();
  if (!session?.user) return null;

  try {
    const [pRes, mRes, jRes, wRes] = await Promise.all([
      supabase.from('ritual_protocols').select('*').order('sort_order', { ascending: true }),
      supabase.from('ritual_movements').select('*').order('sort_order', { ascending: true }),
      supabase.from('ritual_joys').select('*').order('created_at', { ascending: true }),
      supabase.from('ritual_week_plan').select('*'),
    ]);

    if (pRes.error || mRes.error || jRes.error || wRes.error) {
      return null;
    }

    const weekMap = new Map<string, WeekDayPlan>();
    for (const row of wRes.data || []) {
      weekMap.set(String(row.day_key), {
        dayKey: String(row.day_key) as DayKey,
        beforeWork: String(row.before_work || ''),
        afterWork: String(row.after_work || ''),
        updatedAt: row.updated_at,
      });
    }

    const week: WeekDayPlan[] = DAYS_OF_WEEK.map(
      (d) => weekMap.get(d.key) || { dayKey: d.key, beforeWork: '', afterWork: '' }
    );

    return {
      protocols: (pRes.data || []).map(mapProtocolRow),
      movements: (mRes.data || []).map(mapMovementRow),
      joys: (jRes.data || []).map(mapJoyRow),
      week,
      hasWeekRows: (wRes.data || []).length > 0,
    };
  } catch {
    return null;
  }
}

export async function upsertProtocolCloud(p: RitualProtocol): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const session = await getAuthSession();
  if (!session?.user) return false;
  const now = new Date().toISOString();
  const { error } = await supabase.from('ritual_protocols').upsert({
    id: p.id,
    user_id: session.user.id,
    title: p.title.trim(),
    mantra: p.mantra.trim(),
    category: p.category.trim() || 'Body & Relief',
    steps: p.steps,
    essentials: p.essentials,
    link_to_joy: p.linkToJoy,
    sort_order: p.sortOrder,
    updated_at: now,
  });
  return !error;
}

export async function deleteProtocolCloud(id: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const session = await getAuthSession();
  if (!session?.user) return false;
  const { error } = await supabase.from('ritual_protocols').delete().eq('id', id);
  return !error;
}

export async function upsertMovementCloud(m: RitualMovement): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const session = await getAuthSession();
  if (!session?.user) return false;
  const now = new Date().toISOString();
  const { error } = await supabase.from('ritual_movements').upsert({
    id: m.id,
    user_id: session.user.id,
    title: m.title.trim(),
    instructor: m.instructor.trim(),
    category: m.category.trim() || 'Morning',
    energy: m.energy,
    duration_mins: m.durationMins,
    video_url: m.videoUrl.trim(),
    steps: m.steps,
    notes: encodeMovementNotes(m.bestFor, m.notes),
    favorite: m.favorite,
    sort_order: m.sortOrder,
    updated_at: now,
  });
  return !error;
}

export async function deleteMovementCloud(id: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const session = await getAuthSession();
  if (!session?.user) return false;
  const { error } = await supabase.from('ritual_movements').delete().eq('id', id);
  return !error;
}

export async function upsertJoyCloud(j: RitualJoy): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const session = await getAuthSession();
  if (!session?.user) return false;
  const now = new Date().toISOString();
  const { error } = await supabase.from('ritual_joys').upsert({
    id: j.id,
    user_id: session.user.id,
    title: j.title.trim(),
    slot: j.slot,
    energy: j.energy,
    duration: j.duration.trim(),
    notes: j.notes.trim(),
    favorite: j.favorite,
    updated_at: now,
  });
  return !error;
}

export async function deleteJoyCloud(id: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const session = await getAuthSession();
  if (!session?.user) return false;
  const { error } = await supabase.from('ritual_joys').delete().eq('id', id);
  return !error;
}

export async function upsertWeekDayCloud(day: WeekDayPlan): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const session = await getAuthSession();
  if (!session?.user) return false;
  const now = new Date().toISOString();
  const { error } = await supabase.from('ritual_week_plan').upsert({
    day_key: day.dayKey,
    user_id: session.user.id,
    before_work: day.beforeWork,
    after_work: day.afterWork,
    updated_at: now,
  });
  return !error;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapPracticeRow(r: Record<string, any>): RitualPractice {
  const domain: PracticeDomain = r.domain === 'skill' ? 'skill' : 'movement';
  const rawMilestones = Array.isArray(r.milestones) ? r.milestones : [];
  const milestones: PracticeMilestone[] = rawMilestones
    .filter((m: unknown) => Boolean(m && typeof m === 'object'))
    .map((m: Record<string, unknown>, idx: number) => ({
      id: String(m.id || `ms-${idx}`),
      date: String(m.date || ''),
      text: String(m.text || ''),
    }))
    .filter((m: PracticeMilestone) => Boolean(m.text.trim()));

  return {
    id: String(r.id),
    title: String(r.title || 'Untitled Practice'),
    domain,
    currentStage: String(r.current_stage || ''),
    nextStep: String(r.next_step || ''),
    notes: String(r.notes || ''),
    milestones,
    sortOrder: Number(r.sort_order ?? 0),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function fetchPracticesCloud(): Promise<RitualPractice[] | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const session = await getAuthSession();
  if (!session?.user) return null;

  const { data, error } = await supabase
    .from('ritual_practices')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error || !data) return null;
  if (data.length === 0) return null;
  return data.map(mapPracticeRow);
}

export async function upsertPracticeCloud(p: RitualPractice): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const session = await getAuthSession();
  if (!session?.user) return false;
  const { error } = await supabase.from('ritual_practices').upsert({
    id: p.id,
    user_id: session.user.id,
    title: p.title.trim(),
    domain: p.domain,
    current_stage: p.currentStage.trim(),
    next_step: p.nextStep.trim(),
    notes: p.notes.trim(),
    milestones: p.milestones,
    sort_order: p.sortOrder,
    updated_at: new Date().toISOString(),
  });
  return !error;
}

export async function deletePracticeCloud(id: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const session = await getAuthSession();
  if (!session?.user) return false;
  const { error } = await supabase.from('ritual_practices').delete().eq('id', id);
  return !error;
}
