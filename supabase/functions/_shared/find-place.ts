// What the find-place server function accepts and how it reads Google's answer. Pure TypeScript with
// no imports beyond the form's rules, so Jest tests it (__tests__/functions/find-place-test.ts).

import {
  FIELD_LIMITS,
  isPoint,
  length,
  NOT_IN_LINE,
  NUL,
  type Point,
  tidy,
} from './meeting-form.ts';

/** A look-up: the point of an address, or the address of a point the organiser tapped on the map. */
export type PlaceRequest = { address: string } | { point: Point };

/** The request's body as a look-up, or null when it isn't one. Never both, never anything else. */
export function readPlaceRequest(body: unknown): PlaceRequest | null {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return null;
  const { address, lat, lng } = body as Record<string, unknown>;
  if (address !== undefined) {
    if (lat !== undefined || lng !== undefined || typeof address !== 'string') return null;
    const text = tidy(address);
    if (text === '' || length(text) > FIELD_LIMITS.address) return null;
    if (NOT_IN_LINE.test(text) || text.includes(NUL)) return null;
    return { address: text };
  }
  // About 10 cm: a finer point tells Google nothing more about the place.
  const point = { lat, lng };
  if (!isPoint(point)) return null;
  const round = (n: number) => Math.round(n * 1e6) / 1e6;
  return { point: { lat: round(point.lat), lng: round(point.lng) } };
}

/** The query Google's Geocoding API takes for a look-up. */
export function googleQuery(request: PlaceRequest): [string, string] {
  return 'address' in request
    ? ['address', request.address]
    : ['latlng', `${request.point.lat},${request.point.lng}`];
}

export type PlaceAnswer =
  { found: true; lat: number; lng: number; address?: string } | { found: false } | null;

/**
 * Google's answer as the app gets it: the point (with the address it was found for), or the address
 * of a point, cleaned like an address the organiser types; { found: false } when Google found nothing;
 * null when Google failed. Only the first result counts: the most precise.
 */
export function readGoogleAnswer(request: PlaceRequest, body: unknown): PlaceAnswer {
  const status = (body as { status?: unknown } | null)?.status;
  if (status === 'ZERO_RESULTS') return { found: false };
  if (status !== 'OK') return null;
  const first = (body as { results?: unknown[] }).results?.[0] as
    | { formatted_address?: unknown; geometry?: { location?: { lat?: unknown; lng?: unknown } } }
    | undefined;
  if ('address' in request) {
    const point = { lat: first?.geometry?.location?.lat, lng: first?.geometry?.location?.lng };
    return isPoint(point) ? { found: true, ...point } : null;
  }
  const raw = typeof first?.formatted_address === 'string' ? first.formatted_address : '';
  const address = tidy(
    Array.from(tidy(raw).replace(/\s+/g, ' '))
      .filter((c) => c !== NUL && !NOT_IN_LINE.test(c))
      .slice(0, FIELD_LIMITS.address)
      .join(''),
  );
  return address ? { found: true, ...request.point, address } : { found: false };
}
