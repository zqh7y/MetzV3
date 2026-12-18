// The app's calls for meetings. Reading goes to the table (row level security shows each organiser
// only their own); every change goes through the database's functions or the server functions, which
// check the person again (supabase/migrations/20261218174528_meetings.sql, supabase/functions/).
import { getCalendars } from 'expo-localization';

import { supabase } from '@/lib/supabase';

import {
  type MeetingForm,
  cleanForm,
  isTimeZone,
  localToInstant,
  tidy,
} from '../../../supabase/functions/_shared/meeting-form.ts';

export type Meeting = {
  id: string;
  title: string;
  starts_at: string;
  time_zone: string;
  place_name: string | null;
  address: string | null;
  description: string | null;
  notes: string | null;
  summary: string | null;
  lat: number | null;
  lng: number | null;
};

const COLUMNS = 'id,title,starts_at,time_zone,place_name,address,description,notes,summary,lat,lng';

/** Why something didn't work, as the screens word it. */
export type Problem =
  | 'signed_out'
  | 'no_account'
  | 'terms'
  | 'daily_limit'
  | 'not_found'
  | 'past'
  | 'details'
  | 'ai'
  | 'network';

export type Result<T> = { ok: true; value: T } | { ok: false; problem: Problem };

/** The phone's time zone: where the organiser is, so "19:30" means 19:30 there. */
export function phoneTimeZone(): string {
  const zone = getCalendars()[0]?.timeZone;
  return isTimeZone(zone) ? zone : 'UTC';
}

function problemOf(error: {
  hint?: string | null;
  code?: string | null;
  message?: string;
}): Problem {
  const hint = error.hint ?? '';
  if (['signed_out', 'no_account', 'terms', 'daily_limit', 'not_found', 'past'].includes(hint))
    return hint as Problem;
  if (error.code === '23514' || error.code === '23502') return 'details';
  if (error.code === '42501') return 'signed_out';
  return 'network';
}

export async function listMeetings(): Promise<Result<Meeting[]>> {
  const { data, error } = await supabase.from('meetings').select(COLUMNS).order('starts_at');
  return error ? { ok: false, problem: problemOf(error) } : { ok: true, value: data as Meeting[] };
}

export async function loadMeeting(id: string): Promise<Result<Meeting>> {
  const { data, error } = await supabase
    .from('meetings')
    .select(COLUMNS)
    .eq('id', id)
    .maybeSingle();
  if (error) return { ok: false, problem: problemOf(error) };
  return data ? { ok: true, value: data as Meeting } : { ok: false, problem: 'not_found' };
}

/** Saves a new meeting (id null) or changes one. The form must have a real date and time. */
export async function saveMeeting(
  id: string | null,
  form: MeetingForm,
  timeZone: string,
): Promise<Result<string>> {
  const startsAt = localToInstant(form.date, form.time, timeZone);
  if (!startsAt) return { ok: false, problem: 'details' };
  const text = (value: string) => tidy(value) || null;
  const { data, error } = await supabase.rpc('save_meeting', {
    meeting_id: id,
    title: tidy(form.title),
    starts_at: startsAt.toISOString(),
    time_zone: timeZone,
    place_name: text(form.place_name),
    address: text(form.address),
    description: text(form.description),
    notes: text(form.notes),
    summary: text(form.summary),
  });
  return error ? { ok: false, problem: problemOf(error) } : { ok: true, value: data as string };
}

export async function deleteMeeting(id: string): Promise<Result<null>> {
  const { error } = await supabase.rpc('delete_meeting', { meeting_id: id });
  return error ? { ok: false, problem: problemOf(error) } : { ok: true, value: null };
}

// A server function's refusal: its { error } body.
async function functionProblem(error: unknown): Promise<Problem> {
  const response = (error as { context?: Response }).context;
  if (!(response instanceof Response)) return 'network';
  const body = await response.json().catch(() => null);
  const reason = typeof body?.error === 'string' ? body.error : '';
  if (['signed_out', 'no_account', 'terms', 'daily_limit', 'not_found'].includes(reason))
    return reason as Problem;
  return reason === 'sentence' || reason === 'time_zone' || reason === 'input' ? 'details' : 'ai';
}

export type AiAnswer = {
  outcome: 'filled' | 'not_a_meeting' | 'refused';
  form: MeetingForm | null;
};

/** Asks the AI to fill in the form from a sentence, or to change the current form by one. */
export async function fillByAi(
  sentence: string,
  current: MeetingForm | null,
  timeZone: string,
): Promise<Result<AiAnswer>> {
  const { data, error } = await supabase.functions.invoke('meeting-ai', {
    body: { sentence, current, time_zone: timeZone },
  });
  if (error) return { ok: false, problem: await functionProblem(error) };
  const outcome = data?.outcome;
  if (outcome !== 'filled' && outcome !== 'not_a_meeting' && outcome !== 'refused')
    return { ok: false, problem: 'ai' };
  // Cleaned again here: the answer is shown and saved, so it's never taken as it came.
  return { ok: true, value: { outcome, form: outcome === 'filled' ? cleanForm(data.form) : null } };
}

/** Asks the server to find the meeting's map point from its address. Whether it found one. */
export async function locateMeeting(id: string): Promise<boolean> {
  const { data, error } = await supabase.functions.invoke('locate-meeting', {
    body: { meeting_id: id },
  });
  return !error && data?.located === true;
}

// Each meeting and address is looked up at most once while the app runs, from any screen: every
// look-up counts against the day's 20 and is a paid call to Google, and an address Google couldn't
// find won't be found by asking again.
const lookedUpAlready = new Set<string>();

export function lookedUp(id: string, address: string): boolean {
  return lookedUpAlready.has(`${id} ${address}`);
}

export async function locateOnce(id: string, address: string): Promise<boolean> {
  if (lookedUp(id, address)) return false;
  lookedUpAlready.add(`${id} ${address}`);
  return locateMeeting(id);
}
