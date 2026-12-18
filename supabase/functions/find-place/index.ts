// find-place: asks Google's Geocoding API for the map point of an address the organiser typed, or for
// the address of a point they tapped on the map. It saves nothing: the app shows the answer, and the
// organiser saves it with the meeting (public.save_meeting()). The database first checks the person
// (an account on the current terms, a session that still exists) and counts the look-up (20 a day):
// public.use_geocoding(), called as them. Only the address or the tapped point is sent to Google, from
// this server: never the person's own location or anything about them. Neither is stored or logged.
// Secrets: GOOGLE_GEOCODING_API_KEY (Edge Function secrets; a key for the Geocoding API alone, not
// the app's Maps key).

import { createClient } from 'npm:@supabase/supabase-js@2.120.1';

import { googleQuery, readGoogleAnswer, readPlaceRequest } from '../_shared/find-place.ts';
import { corsHeaders, json, refusal } from '../_shared/http.ts';

const googleKey = Deno.env.get('GOOGLE_GEOCODING_API_KEY');
// Only for local tests against a stand-in; unset in the hosted project.
const geocodingUrl =
  Deno.env.get('GOOGLE_GEOCODING_URL') || 'https://maps.googleapis.com/maps/api/geocode/json';

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return json(405, { error: 'method' });

  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return json(401, { error: 'signed_out' });

  let lookUp;
  try {
    lookUp = readPlaceRequest(await request.json());
  } catch {
    return json(400, { error: 'input' });
  }
  if (!lookUp) return json(400, { error: 'input' });

  if (!googleKey) {
    console.error('find-place: GOOGLE_GEOCODING_API_KEY is not set');
    return json(503, { error: 'unavailable' });
  }

  // As the person: the database checks them and counts the look-up before anything goes to Google.
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: left, error } = await supabase.rpc('use_geocoding');
  if (error) return refusal(error);

  try {
    const url = new URL(geocodingUrl);
    const [name, value] = googleQuery(lookUp);
    url.searchParams.set(name, value);
    url.searchParams.set('key', googleKey);
    const answer = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    const body = answer.ok ? await answer.json() : null;
    const place = readGoogleAnswer(lookUp, body);
    if (!place) {
      // Google's status only: never the address or the point.
      console.error('find-place: Google answered', answer.status, body?.status);
      return json(502, { error: 'geocoding' });
    }
    return json(200, { ...place, left });
  } catch {
    console.error('find-place: Google could not be reached');
    return json(502, { error: 'geocoding' });
  }
});
