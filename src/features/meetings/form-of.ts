// A saved meeting as the form shows it, and the rules for changing the form: by hand, or with the AI's
// answer. Pure, so the unit tests check them (__tests__/features/meetings/form-of-test.ts).
import {
  instantToLocal,
  type MeetingForm,
  type Point,
  tidy,
} from '../../../supabase/functions/_shared/meeting-form.ts';
import type { Draft, Meeting } from './api';

/** A saved meeting in the form: its date and time at the place. */
export function formOf(meeting: Meeting): MeetingForm {
  const { date, time } = instantToLocal(new Date(meeting.starts_at), meeting.time_zone);
  return {
    title: meeting.title,
    date,
    time,
    kind: meeting.kind,
    place_name: meeting.place_name ?? '',
    address: meeting.address ?? '',
    summary: meeting.summary ?? '',
  };
}

/** A saved meeting as a draft to change: the form, its summary's mark and its point. */
export function draftOf(meeting: Meeting): Draft {
  return {
    form: formOf(meeting),
    summaryByAi: meeting.summary_by_ai && Boolean(meeting.summary),
    point:
      meeting.lat !== null && meeting.lng !== null ? { lat: meeting.lat, lng: meeting.lng } : null,
  };
}

/**
 * Whether the point to save is the one the meeting already had, unmoved. Then only "keep it" is sent,
 * never the point again: the database keeps the stored point with the time it was set, so a point the
 * 30-day clean-up cleared while the form was open never comes back, and its 30 days never start over.
 */
export function keepsPoint(original: Draft | null, point: Point | null): boolean {
  const before = original?.point;
  return Boolean(before && point && before.lat === point.lat && before.lng === point.lng);
}

/**
 * A detail changed by hand. The summary stays (since 18 December it holds what to bring and the rules,
 * and the AI no longer repeats the date, time or place in it), and the organiser is asked to check it
 * still fits (summaryToCheck).
 */
export function handEdit(
  form: MeetingForm,
  field: Exclude<keyof MeetingForm, 'summary'>,
  value: string,
): { form: MeetingForm; summaryToCheck: boolean } {
  if (form[field] === value) return { form, summaryToCheck: false };
  return { form: { ...form, [field]: value }, summaryToCheck: form.summary !== '' };
}

/** The summary changed by hand: from then on it is the organiser's words, never marked as the AI's. */
export function summaryEdit(draft: Draft, text: string): Draft {
  if (draft.form.summary === text) return draft;
  return { ...draft, form: { ...draft.form, summary: text }, summaryByAi: false };
}

/**
 * The AI's answer taken into the draft (a new meeting has none before it). Its summary is marked as the
 * AI's, unless it kept the organiser's own words as they were. The point stays while the address does;
 * a new address needs a new point (findAddress).
 */
export function takeAnswer(
  before: Draft | null,
  answer: MeetingForm,
): { draft: Draft; findAddress: boolean } {
  const sameAddress = before !== null && tidy(answer.address) === tidy(before.form.address);
  const point = sameAddress ? before.point : null;
  const keptOwnWords =
    before !== null && answer.summary === before.form.summary && !before.summaryByAi;
  return {
    draft: { form: answer, summaryByAi: answer.summary !== '' && !keptOwnWords, point },
    findAddress: point === null && tidy(answer.address) !== '',
  };
}
