// A saved meeting in the form, and what hand edits and the AI's answers do to the summary and the point.
import type { Draft, Meeting } from '@/features/meetings/api';
import {
  draftOf,
  formOf,
  handEdit,
  keepsPoint,
  summaryEdit,
  takeAnswer,
} from '@/features/meetings/form-of';

const saved: Meeting = {
  id: '00000000-0000-4000-8000-000000000001',
  title: 'Pizza at Dana’s',
  starts_at: '2027-01-10T17:30:00Z',
  time_zone: 'Asia/Jerusalem',
  kind: 'food',
  place_name: 'Dana’s',
  address: 'Sokolov 80, Holon',
  summary: 'Pizza and games. Bring 50 shekels.',
  summary_by_ai: true,
  lat: 32.01,
  lng: 34.77,
};

describe('formOf and draftOf', () => {
  it('shows the time at the place, and keeps the kind, the summary, its mark and the point', () => {
    const draft = draftOf(saved);
    expect(draft.form.date).toBe('2027-01-10');
    expect(draft.form.time).toBe('19:30');
    expect(draft.form.kind).toBe('food');
    expect(draft.form.summary).toBe(saved.summary);
    expect(draft.summaryByAi).toBe(true);
    expect(draft.point).toEqual({ lat: 32.01, lng: 34.77 });
  });

  it('has no point without both numbers, and no mark without a summary', () => {
    expect(draftOf({ ...saved, lat: null, lng: null }).point).toBeNull();
    expect(draftOf({ ...saved, summary: null }).summaryByAi).toBe(false);
  });
});

describe('keepsPoint', () => {
  const original = draftOf(saved);

  it('keeps the meeting’s own point, unmoved, so it is never sent again', () => {
    expect(keepsPoint(original, { lat: 32.01, lng: 34.77 })).toBe(true);
  });

  it('sends a moved point, a new meeting’s point, and no point at all', () => {
    expect(keepsPoint(original, { lat: 32.02, lng: 34.77 })).toBe(false);
    expect(keepsPoint(original, { lat: 32.01, lng: 34.78 })).toBe(false);
    expect(keepsPoint(null, { lat: 32.01, lng: 34.77 })).toBe(false);
    expect(keepsPoint(original, null)).toBe(false);
  });

  it('never keeps a point the meeting had lost (found again, it is new)', () => {
    const cleared = draftOf({ ...saved, lat: null, lng: null });
    expect(keepsPoint(cleared, { lat: 32.01, lng: 34.77 })).toBe(false);
  });
});

describe('handEdit', () => {
  it.each(['time', 'date', 'address', 'place_name', 'title', 'kind'] as const)(
    'keeps the summary when %s is changed by hand, and asks to check it',
    (field) => {
      const result = handEdit(formOf(saved), field, 'changed');
      expect(result.form[field]).toBe('changed');
      expect(result.form.summary).toBe(saved.summary);
      expect(result.summaryToCheck).toBe(true);
    },
  );

  it('changes nothing when the value is the same', () => {
    const form = formOf(saved);
    expect(handEdit(form, 'time', '19:30')).toEqual({ form, summaryToCheck: false });
  });

  it('asks nothing when there is no summary', () => {
    const result = handEdit({ ...formOf(saved), summary: '' }, 'time', '20:00');
    expect(result.summaryToCheck).toBe(false);
  });
});

describe('summaryEdit', () => {
  it('takes away "Written by AI" once the organiser changes the summary', () => {
    const draft = summaryEdit(draftOf(saved), 'Pizza and games. Bring 60 shekels.');
    expect(draft.form.summary).toBe('Pizza and games. Bring 60 shekels.');
    expect(draft.summaryByAi).toBe(false);
  });

  it('keeps the mark when nothing changed', () => {
    const draft = draftOf(saved);
    expect(summaryEdit(draft, saved.summary!)).toBe(draft);
  });
});

describe('takeAnswer', () => {
  const answer = { ...formOf(saved), time: '20:00' };

  it('marks a new summary as the AI’s, and looks up a new meeting’s address', () => {
    const { draft, findAddress } = takeAnswer(null, answer);
    expect(draft.summaryByAi).toBe(true);
    expect(draft.point).toBeNull();
    expect(findAddress).toBe(true);
  });

  it('keeps the point while the address stays', () => {
    const { draft, findAddress } = takeAnswer(draftOf(saved), answer);
    expect(draft.point).toEqual({ lat: 32.01, lng: 34.77 });
    expect(findAddress).toBe(false);
  });

  it('drops the point when the address changes, and looks the new one up', () => {
    const { draft, findAddress } = takeAnswer(draftOf(saved), { ...answer, address: 'Herzl 1' });
    expect(draft.point).toBeNull();
    expect(findAddress).toBe(true);
  });

  it('looks nothing up without an address', () => {
    expect(takeAnswer(null, { ...answer, address: ' ' }).findAddress).toBe(false);
  });

  it('never marks the organiser’s own words, kept as they were, as the AI’s', () => {
    const own: Draft = { ...draftOf(saved), summaryByAi: false };
    expect(takeAnswer(own, answer).draft.summaryByAi).toBe(false);
    expect(takeAnswer(own, { ...answer, summary: 'Bring a ball.' }).draft.summaryByAi).toBe(true);
    expect(takeAnswer(draftOf(saved), answer).draft.summaryByAi).toBe(true);
  });

  it('never marks an empty summary', () => {
    expect(takeAnswer(null, { ...answer, summary: '' }).draft.summaryByAi).toBe(false);
  });
});
