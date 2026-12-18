// meeting-ai: fills in a meeting's form from the organiser's sentence, or changes the form by one
// (Claude Haiku 5.5, structured outputs, no thinking, a small answer: quick). The database first checks the person (an account on the
// current terms, a session that still exists) and counts the use (10 a day): public.use_ai(), called
// as them. The sentence is sent to Anthropic and nowhere else: it is never stored or logged here.
// Secrets: ANTHROPIC_API_KEY (Edge Function secrets, never in the app).

import Anthropic from 'npm:@anthropic-ai/sdk@1.22.0';
import { createClient } from 'npm:@supabase/supabase-js@2.120.1';

import { corsHeaders, json, refusal } from '../_shared/http.ts';
import {
  AI_MODEL,
  buildUserMessage,
  MAX_ANSWER_TOKENS,
  OUTPUT_SCHEMA,
  readAiAnswer,
  SYSTEM_PROMPT,
} from '../_shared/meeting-ai.ts';
import { cleanForm, isTimeZone, SENTENCE_MAX, tidy } from '../_shared/meeting-form.ts';

const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
// Only for local tests against a stand-in; unset in the hosted project.
const baseURL = Deno.env.get('ANTHROPIC_BASE_URL') || undefined;
const anthropic = apiKey
  ? new Anthropic({ apiKey, baseURL, timeout: 30_000, maxRetries: 1 })
  : null;

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return json(405, { error: 'method' });

  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return json(401, { error: 'signed_out' });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: 'input' });
  }
  if (body === null || typeof body !== 'object' || Array.isArray(body))
    return json(400, { error: 'input' });
  const sentence = typeof body.sentence === 'string' ? tidy(body.sentence) : '';
  if (sentence === '' || Array.from(sentence).length > SENTENCE_MAX)
    return json(400, { error: 'sentence' });
  if (!isTimeZone(body.time_zone)) return json(400, { error: 'time_zone' });
  const current = body.current == null ? null : cleanForm(body.current);

  if (!anthropic) {
    console.error('meeting-ai: ANTHROPIC_API_KEY is not set');
    return json(503, { error: 'unavailable' });
  }

  // As the person: the database checks them and counts the use before anything is sent to the AI.
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: left, error } = await supabase.rpc('use_ai');
  if (error) return refusal(error);

  try {
    const response = await anthropic.messages.create({
      model: AI_MODEL,
      max_tokens: MAX_ANSWER_TOKENS,
      // No thinking: filling in a short form needs none (the days come from the calendar in the
      // message), and the answer comes sooner. Claude Haiku 5.5 allows it at effort high or below.
      thinking: { type: 'disabled' },
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: buildUserMessage({
            sentence,
            current,
            timeZone: body.time_zone,
            now: new Date(),
          }),
        },
      ],
      output_config: { effort: 'low', format: { type: 'json_schema', schema: OUTPUT_SCHEMA } },
    });
    if (response.stop_reason === 'refusal') return json(200, { outcome: 'refused', left });
    if (response.stop_reason !== 'end_turn') {
      console.error('meeting-ai: the answer stopped early:', response.stop_reason);
      return json(502, { error: 'ai' });
    }
    const text = response.content.find((block) => block.type === 'text');
    const answer = text?.type === 'text' ? readAiAnswer(text.text) : null;
    if (!answer) {
      console.error('meeting-ai: the answer was not in the form');
      return json(502, { error: 'ai' });
    }
    return json(200, { outcome: answer.outcome, form: answer.form, left });
  } catch (e) {
    // The error's type and status only: its message could quote the request.
    console.error(
      'meeting-ai: the AI call failed:',
      e instanceof Anthropic.APIError ? e.status : 'network',
    );
    return json(502, { error: 'ai' });
  }
});
