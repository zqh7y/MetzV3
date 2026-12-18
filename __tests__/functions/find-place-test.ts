// What the find-place server function accepts and how it reads Google's answer
// (supabase/functions/_shared/find-place.ts).
import {
  googleQuery,
  readGoogleAnswer,
  readPlaceRequest,
} from '../../supabase/functions/_shared/find-place';

test('an address is tidied and checked like one the organiser types', () => {
  expect(readPlaceRequest({ address: '  Sokolov 80, Holon \n' })).toEqual({
    address: 'Sokolov 80, Holon',
  });
  expect(readPlaceRequest({ address: '   ' })).toBeNull();
  expect(readPlaceRequest({ address: 'x'.repeat(201) })).toBeNull();
  expect(readPlaceRequest({ address: 'Sokolov\u202e 80' })).toBeNull();
  expect(readPlaceRequest({ address: 42 })).toBeNull();
});

test('a point must be on the globe, and is sent no finer than about 10 cm', () => {
  expect(readPlaceRequest({ lat: 32.0123456789, lng: 34.7712345678 })).toEqual({
    point: { lat: 32.012346, lng: 34.771235 },
  });
  expect(readPlaceRequest({ lat: 91, lng: 0 })).toBeNull();
  expect(readPlaceRequest({ lat: 0, lng: -181 })).toBeNull();
  expect(readPlaceRequest({ lat: '32', lng: 34 })).toBeNull();
  expect(readPlaceRequest({ lat: Number.NaN, lng: 34 })).toBeNull();
  expect(readPlaceRequest({ lat: 32 })).toBeNull();
});

test('a look-up is one thing: never an address and a point together, never anything else', () => {
  expect(readPlaceRequest({ address: 'Herzl 1', lat: 32, lng: 34 })).toBeNull();
  expect(readPlaceRequest(null)).toBeNull();
  expect(readPlaceRequest([])).toBeNull();
  expect(readPlaceRequest('Herzl 1')).toBeNull();
});

test('Google is asked for an address or a point', () => {
  expect(googleQuery({ address: 'Herzl 1, Tel Aviv' })).toEqual(['address', 'Herzl 1, Tel Aviv']);
  expect(googleQuery({ point: { lat: 32.06, lng: 34.77 } })).toEqual(['latlng', '32.06,34.77']);
});

const point = { point: { lat: 32.06, lng: 34.77 } };

test("Google's point for an address", () => {
  const body = { status: 'OK', results: [{ geometry: { location: { lat: 32.01, lng: 34.77 } } }] };
  expect(readGoogleAnswer({ address: 'Sokolov 80, Holon' }, body)).toEqual({
    found: true,
    lat: 32.01,
    lng: 34.77,
  });
  const off = { status: 'OK', results: [{ geometry: { location: { lat: 200, lng: 34 } } }] };
  expect(readGoogleAnswer({ address: 'x' }, off)).toBeNull();
});

test("Google's address for a point is cleaned like a typed one", () => {
  const body = {
    status: 'OK',
    results: [{ formatted_address: ' Herzl St 1,\n Tel Aviv-Yafo,\u202e Israel ' }],
  };
  expect(readGoogleAnswer(point, body)).toEqual({
    found: true,
    lat: 32.06,
    lng: 34.77,
    address: 'Herzl St 1, Tel Aviv-Yafo, Israel',
  });
  const long = { status: 'OK', results: [{ formatted_address: 'y'.repeat(250) }] };
  expect((readGoogleAnswer(point, long) as { address: string }).address).toHaveLength(200);
  expect(readGoogleAnswer(point, { status: 'OK', results: [{}] })).toEqual({ found: false });
});

// The database can't store a NUL at all, so it never reaches it: a save would fail with a
// confusing error instead of "Check the details".
test('a NUL is never sent to Google, and never kept from its answer', () => {
  expect(readPlaceRequest({ address: 'Herzl 1\u0000, Tel Aviv' })).toBeNull();
  const body = { status: 'OK', results: [{ formatted_address: 'Herzl St 1,\u0000 Tel Aviv' }] };
  expect(readGoogleAnswer(point, body)).toMatchObject({ address: 'Herzl St 1, Tel Aviv' });
});

test('nothing found, and Google failing, are told apart', () => {
  expect(readGoogleAnswer(point, { status: 'ZERO_RESULTS', results: [] })).toEqual({
    found: false,
  });
  expect(readGoogleAnswer(point, { status: 'OVER_QUERY_LIMIT' })).toBeNull();
  expect(readGoogleAnswer(point, null)).toBeNull();
});
