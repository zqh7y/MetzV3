// A saved meeting in the form, and what a hand edit does to the AI's summary.
import type { Meeting } from '@/features/meetings/api';
import { formOf, handEdit } from '@/features/meetings/form-of';

const saved: Meeting = {
  id: '00000000-0000-4000-8000-000000000001',
  title: 'Pizza at Dana’s',
  starts_at: '2027-01-10T17:30:00Z',
  time_zone: 'Asia/Jerusalem',
  place_name: 'Dana’s',
  address: 'Sokolov 80, Holon',
  description: null,
  notes: 'Bring 50 shekels',
  summary: 'Pizza at Dana’s, Sokolov 80, Holon, at 19:30. Bring 50 shekels.',
  lat: null,
  lng: null,
};

describe('formOf', () => {
  it('shows the time at the place, and keeps the saved summary', () => {
    const form = formOf(saved);
    expect(form.date).toBe('2027-01-10');
    expect(form.time).toBe('19:30');
    expect(form.summary).toBe(saved.summary);
  });
});

describe('handEdit', () => {
  it.each(['time', 'date', 'address', 'place_name', 'title', 'notes', 'description'] as const)(
    'drops a saved meeting’s summary when %s is changed by hand (Edit meeting)',
    (field) => {
      const result = handEdit(formOf(saved), field, 'changed');
      expect(result.form[field]).toBe('changed');
      expect(result.form.summary).toBe('');
      expect(result.summaryDropped).toBe(true);
    },
  );

  it('changes nothing when the value is the same', () => {
    const form = formOf(saved);
    expect(handEdit(form, 'time', '19:30')).toEqual({ form, summaryDropped: false });
  });

  it('says nothing was dropped when there was no summary', () => {
    const form = { ...formOf(saved), summary: '' };
    const result = handEdit(form, 'time', '20:00');
    expect(result.form.time).toBe('20:00');
    expect(result.summaryDropped).toBe(false);
  });
});
