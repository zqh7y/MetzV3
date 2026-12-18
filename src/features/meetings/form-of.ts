// A saved meeting as the form shows it: its date and time at the place.
import {
  instantToLocal,
  type MeetingForm,
} from '../../../supabase/functions/_shared/meeting-form.ts';
import type { Meeting } from './api';

export function formOf(meeting: Meeting): MeetingForm {
  const { date, time } = instantToLocal(new Date(meeting.starts_at), meeting.time_zone);
  return {
    title: meeting.title,
    date,
    time,
    place_name: meeting.place_name ?? '',
    address: meeting.address ?? '',
    description: meeting.description ?? '',
    notes: meeting.notes ?? '',
    summary: meeting.summary ?? '',
  };
}

// A field changed by hand. The summary is the AI's alone, written for the details it saw: a hand
// change to any other field drops it (in Edit meeting too), so guests are never told an old place
// or time.
export function handEdit(
  form: MeetingForm,
  field: Exclude<keyof MeetingForm, 'summary'>,
  value: string,
): { form: MeetingForm; summaryDropped: boolean } {
  if (form[field] === value) return { form, summaryDropped: false };
  return { form: { ...form, [field]: value, summary: '' }, summaryDropped: form.summary !== '' };
}
