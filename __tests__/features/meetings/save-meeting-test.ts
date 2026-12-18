// What the app sends to save_meeting: an unmoved point goes as "keep it" alone, never sent again, so a
// point the 30-day clean-up cleared can't come back (the database's side: 40_meetings.test.sql).
import type { Draft } from '@/features/meetings/api';

const mockRpc = jest.fn(async (_name: string, _args: Record<string, unknown>) => ({
  data: 'id',
  error: null,
}));
jest.mock('@/lib/supabase', () => ({
  supabase: { rpc: (name: string, args: Record<string, unknown>) => mockRpc(name, args) },
}));
jest.mock('expo-localization', () => ({ getCalendars: () => [{ timeZone: 'Asia/Jerusalem' }] }));

// After the mocks, so api.ts gets them.
const { saveMeeting } =
  require('@/features/meetings/api') as typeof import('@/features/meetings/api');

const draft: Draft = {
  form: {
    title: 'Pizza',
    date: '2027-01-10',
    time: '19:30',
    kind: 'food',
    place_name: 'Dana’s',
    address: 'Sokolov 80, Holon',
    summary: 'Bring 50 shekels.',
  },
  summaryByAi: true,
  point: { lat: 32.01, lng: 34.77 },
};

const sent = () => mockRpc.mock.calls[mockRpc.mock.calls.length - 1][1];

beforeEach(() => mockRpc.mockClear());

it('keeps the stored point without sending it again', async () => {
  await saveMeeting('m1', draft, 'Asia/Jerusalem', true);
  expect(mockRpc).toHaveBeenCalledWith('save_meeting', expect.anything());
  expect(sent()).toMatchObject({ keep_point: true, lat: null, lng: null });
});

it('sends a new point, and no keep', async () => {
  await saveMeeting('m1', draft, 'Asia/Jerusalem', false);
  expect(sent()).toMatchObject({ keep_point: false, lat: 32.01, lng: 34.77 });
  await saveMeeting(null, draft, 'Asia/Jerusalem');
  expect(sent()).toMatchObject({ meeting_id: null, keep_point: false, lat: 32.01, lng: 34.77 });
});

it('sends no point when there is none', async () => {
  await saveMeeting('m1', { ...draft, point: null }, 'Asia/Jerusalem');
  expect(sent()).toMatchObject({ keep_point: false, lat: null, lng: null });
});
