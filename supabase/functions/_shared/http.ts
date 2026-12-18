// What both server functions share: answers in JSON, the browser's cross-origin rules (the web
// preview calls them from another address), and the database's refusals turned into HTTP statuses.
// Requests carry the person's access token, never a cookie, so allowing any origin lets no other site
// act as them.

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

// The hints the database's functions give with a refusal (supabase/migrations/*_meetings.sql).
const HINT_STATUS: Record<string, number> = {
  signed_out: 401,
  no_account: 403,
  terms: 403,
  daily_limit: 429,
  not_found: 404,
};

/** A database refusal as an answer to the app: its reason (the hint) and a matching status. */
export function refusal(error: { hint?: string | null; code?: string | null }): Response {
  const hint = error.hint ?? '';
  if (hint in HINT_STATUS) return json(HINT_STATUS[hint], { error: hint });
  if (error.code === '42501' || error.code === 'PGRST301')
    return json(401, { error: 'signed_out' });
  return json(500, { error: 'server' });
}
