// locate-meeting: finds the map point of one of the organiser's meetings from its address (Google's
// Geocoding API) and saves it. The database checks the person and that the meeting is theirs, and
// counts the look-up (20 a day): public.begin_locate(), called as them. Only the address is sent to
// Google, from this server, never the person's own location or anything about them. The point is
// saved with the service role (public.set_meeting_point()), only while the meeting has that address.
// Secrets: GOOGLE_GEOCODING_API_KEY (Edge Function secrets; a key for the Geocoding API alone, not
// the app's Maps key).

import { createClient } from 'npm:@supabase/supabase-js@2.120.1';

import { corsHeaders, json, refusal } from '../_shared/http.ts';

const googleKey = Deno.env.get('GOOGLE_GEOCODING_API_KEY');
// Only for local tests against a stand-in; unset in the hosted project.
const geocodingUrl =
  Deno.env.get('GOOGLE_GEOCODING_URL') || 'https://maps.googleapis.com/maps/api/geocode/json';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return json(405, { error: 'method' });

  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return json(401, { error: 'signed_out' });

  let meetingId: unknown;
  try {
    meetingId = (await request.json())?.meeting_id;
  } catch {
    return json(400, { error: 'input' });
  }
  if (typeof meetingId !== 'string' || !UUID.test(meetingId)) return json(400, { error: 'input' });

  if (!googleKey) {
    console.error('locate-meeting: GOOGLE_GEOCODING_API_KEY is not set');
    return json(503, { error: 'unavailable' });
  }

  const asPerson = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: address, error } = await asPerson.rpc('begin_locate', { meeting_id: meetingId });
  if (error) return refusal(error);
  if (typeof address !== 'string') return json(200, { located: false });

  let point: { lat: number; lng: number } | null = null;
  try {
    const url = new URL(geocodingUrl);
    url.searchParams.set('address', address);
    url.searchParams.set('key', googleKey);
    const answer = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    const body = answer.ok ? await answer.json() : null;
    const location = body?.status === 'OK' ? body.results?.[0]?.geometry?.location : null;
    if (
      typeof location?.lat === 'number' &&
      typeof location?.lng === 'number' &&
      Math.abs(location.lat) <= 90 &&
      Math.abs(location.lng) <= 180
    ) {
      point = { lat: location.lat, lng: location.lng };
    } else if (body?.status !== 'ZERO_RESULTS') {
      // Google's status only: never the address.
      console.error('locate-meeting: Google answered', answer.status, body?.status);
      return json(502, { error: 'geocoding' });
    }
  } catch {
    console.error('locate-meeting: Google could not be reached');
    return json(502, { error: 'geocoding' });
  }
  if (!point) return json(200, { located: false, not_found: true });

  const asServer = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const saved = await asServer.rpc('set_meeting_point', {
    meeting_id: meetingId,
    for_address: address,
    lat: point.lat,
    lng: point.lng,
  });
  if (saved.error) {
    console.error('locate-meeting: saving the point failed', saved.error.code);
    return json(500, { error: 'server' });
  }
  return json(200, { located: saved.data === true, ...(saved.data === true ? point : {}) });
});
