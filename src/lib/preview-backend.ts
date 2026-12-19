// A pretend Supabase for test builds only (the online preview and the demo APK), so the owner can try
// the app on a phone with no server. It answers only the app's requests to PREVIEW_URL, a made-up
// address no real server can ever have (".invalid" never resolves, RFC 2606): a build made with the
// real Supabase address never calls it, and app.config.ts refuses the made-up address for a store
// (production) build. Nothing leaves the phone: sign-up works with any email (no email is sent, any 6
// digits pass as the code); log in with any email and password (an email that never signed up logs
// in as "Dana"). Accounts and meetings are kept per email in the app's storage (localStorage: the
// browser's, or expo-sqlite's on a phone). The AI is a stand-in of simple rules, not Claude. Google
// sign-in isn't pretended.
import { randomUUID } from 'expo-crypto';

/** The made-up Supabase address of test builds. */
export const PREVIEW_URL = 'https://metz-preview.invalid';

type Json = Record<string, any>;

const NAME_KEY = 'metz-preview-name';
const ACCOUNTS_KEY = 'metz-preview-accounts';
const PENDING_KEY = 'metz-preview-signing-up';
const MEETINGS_KEY = 'metz-preview-meetings';
const TERMS = '2026-12-18';
const INTERESTS = [
  'food',
  'coffee',
  'cooking',
  'party',
  'music',
  'movies',
  'gaming',
  'board-games',
  'sport',
  'outdoors',
  'beach',
  'trips',
  'study',
  'books',
  'art',
  'photography',
  'tech',
  'hangouts',
];

const store = () => (globalThis as { localStorage?: Storage }).localStorage;
function load(key: string): Json {
  try {
    return JSON.parse(store()?.getItem(key) || '{}');
  } catch {
    return {};
  }
}
function save(key: string, value: unknown) {
  try {
    store()?.setItem(key, JSON.stringify(value));
  } catch {
    // A full or missing storage only loses the pretend data.
  }
}

function idOf(email: string) {
  let h = 2166136261;
  for (let i = 0; i < email.length; i++) h = Math.imul(h ^ email.charCodeAt(i), 16777619) >>> 0;
  const x = ('00000000' + h.toString(16)).slice(-8);
  return `${x}-0000-4000-8000-${('000000000000' + ((h * 7919) % 281474976710655).toString(16)).slice(-12)}`;
}

// Base64url of JSON, and back, through UTF-8 bytes: atob and btoa alone take only Latin-1.
function b64url(obj: unknown) {
  const bytes = encodeURIComponent(JSON.stringify(obj)).replace(/%([0-9A-F]{2})/g, (_, h) =>
    String.fromCharCode(parseInt(h, 16)),
  );
  return btoa(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64url(part: string): Json {
  const bytes = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
  const escaped = Array.from(bytes, (c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'));
  return JSON.parse(decodeURIComponent(escaped.join('')));
}

function user(email: string) {
  const now = new Date().toISOString();
  const id = idOf(email);
  return {
    id,
    aud: 'authenticated',
    role: 'authenticated',
    email,
    phone: '',
    email_confirmed_at: now,
    confirmed_at: now,
    last_sign_in_at: now,
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: { email, email_verified: true, phone_verified: false, sub: id },
    identities: [
      {
        id,
        identity_id: id,
        user_id: id,
        provider: 'email',
        identity_data: { email, sub: id },
        created_at: now,
        updated_at: now,
      },
    ],
    created_at: now,
    updated_at: now,
    is_anonymous: false,
  };
}

function session(email: string, method = 'password') {
  const id = idOf(email);
  const now = Math.floor(Date.now() / 1000);
  const token = [
    b64url({ alg: 'none', typ: 'JWT' }),
    b64url({
      iss: `${PREVIEW_URL}/auth/v1`,
      sub: id,
      aud: 'authenticated',
      exp: now + 3600,
      iat: now,
      email,
      phone: '',
      role: 'authenticated',
      aal: 'aal1',
      amr: [{ method, timestamp: now }],
      session_id: 'preview',
      is_anonymous: false,
      app_metadata: { provider: 'email', providers: ['email'] },
      user_metadata: { email, email_verified: true, phone_verified: false, sub: id },
    }),
    'preview',
  ].join('.');
  return {
    access_token: token,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: now + 3600,
    refresh_token: `preview.${b64url({ email, method })}.${now}`,
    user: user(email),
  };
}

function headersOf(input: RequestInfo | URL, init?: RequestInit): Record<string, string> {
  const h: unknown =
    init?.headers ?? (typeof input === 'object' && 'headers' in input ? input.headers : {});
  const out: Record<string, string> = {};
  if (typeof Headers !== 'undefined' && h instanceof Headers) h.forEach((v, k) => (out[k] = v));
  else if (Array.isArray(h)) for (const [k, v] of h) out[k] = v;
  else Object.assign(out, h);
  return out;
}
function emailOf(headers: Record<string, string>) {
  try {
    const auth = headers.Authorization ?? headers.authorization ?? '';
    const payload = String(auth).split('.')[1];
    if (payload) return String(unb64url(payload).email);
  } catch {
    // Not one of ours: the default below.
  }
  return 'you@example.com';
}

function reply(status: number, body?: unknown) {
  return new Response(status === 204 || body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}
function pgError(status: number, code: string, message: string, hint?: string) {
  return reply(status, { code, message, hint: hint ?? null, details: null });
}
const later = (ms: number) => new Promise((done) => setTimeout(done, ms));

// --- Meetings, and a stand-in for the AI that fills the form from simple rules ---

function meetings(email: string): Json[] {
  // Meetings saved by an earlier preview had no kind and no AI mark: read as the database would.
  try {
    const list = JSON.parse(store()?.getItem(`${MEETINGS_KEY}:${email}`) || '[]') as Json[];
    return list.map((m) => ({ kind: 'other', summary_by_ai: false, lat: null, lng: null, ...m }));
  } catch {
    return [];
  }
}
function keep(email: string, list: Json[]) {
  save(`${MEETINGS_KEY}:${email}`, list);
}

const pad = (n: number) => (n < 10 ? '0' : '') + n;
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

function findTime(text: string) {
  let m = text.match(/\b(\d{1,2})[:.](\d{2})\b/);
  if (m && +m[1] < 24 && +m[2] < 60) return `${pad(+m[1])}:${m[2]}`;
  m = text.match(/\b(\d{1,2})\s*(am|pm)\b/i);
  if (m && +m[1] >= 1 && +m[1] <= 12)
    return `${pad((+m[1] % 12) + (m[2].toLowerCase() === 'pm' ? 12 : 0))}:00`;
  return null;
}
function findDate(text: string) {
  const now = new Date();
  const lower = text.toLowerCase();
  if (/\btoday\b|\btonight\b/.test(lower)) return ymd(now);
  if (/\btomorrow\b/.test(lower)) return ymd(new Date(now.getTime() + 864e5));
  for (let i = 0; i < 7; i++) {
    if (new RegExp(`\\b${DAYS[i]}\\b`).test(lower)) {
      const ahead = (i - now.getDay() + 7) % 7 || 7;
      return ymd(new Date(now.getTime() + ahead * 864e5));
    }
  }
  const m =
    lower.match(/\b(?:on )?the (\d{1,2})(?:st|nd|rd|th)?\b/) ||
    lower.match(/\b(\d{1,2})(?:st|nd|rd|th)\b/);
  if (m && +m[1] >= 1 && +m[1] <= 31) {
    let d = new Date(now.getFullYear(), now.getMonth(), +m[1]);
    if (d < new Date(now.getFullYear(), now.getMonth(), now.getDate()))
      d = new Date(now.getFullYear(), now.getMonth() + 1, +m[1]);
    return ymd(d);
  }
  return null;
}
function findAddress(text: string) {
  const m = text.match(
    /\b(?:at|in) ([^,.]*?\d+[^,.]*?(?:, ?[A-Za-z\u0590-\u05FF][A-Za-z\u0590-\u05FF -]*?)?)(?= on | at |,|\.|$)/,
  );
  return m && !findTime(m[1]) ? m[1].trim() : null;
}
function findPlace(text: string, address: string | null) {
  const m = text.match(/\bat ([A-Z\u0590-\u05FF][\w\u0590-\u05FF']*(?: [A-Z][\w']*)?)/);
  return m && (!address || address.indexOf(m[1]) !== 0) ? m[1] : null;
}
function findNotes(text: string) {
  const found = text.match(/\b(?:bring|don'?t bring|no )[^,.;]*/gi) || [];
  return found
    .map((n) => {
      const t = n.trim();
      return `${t.charAt(0).toUpperCase()}${t.slice(1)}.`;
    })
    .join(' ');
}
const KIND_WORDS: [string, RegExp][] = [
  ['food', /\b(pizza|dinner|lunch|breakfast|food|drinks?|coffee|beer|bbq|brunch|eat)\b/i],
  ['sport', /\b(football|soccer|basketball|run|running|gym|tennis|match|sport|bike)\b/i],
  ['study', /\b(study|exam|homework|class|lesson|learn)\b/i],
  ['party', /\b(party|birthday|celebrate|dance)\b/i],
  ['games', /\b(games?|board game|poker|fifa|playstation|xbox)\b/i],
  ['outdoors', /\b(park|beach|hike|picnic|camping|walk)\b/i],
  ['movies', /\b(movie|film|cinema|series|show|netflix)\b/i],
];
function kindOf(text: string) {
  for (const [kind, words] of KIND_WORDS) if (words.test(text)) return kind;
  return 'other';
}

function pretendAi(sentence: unknown, current: Json | undefined): Json {
  const text = String(sentence || '');
  if (/\b(drugs?|weapons?|gun)\b/i.test(text)) return { outcome: 'refused' };
  const time = findTime(text);
  const date = findDate(text);
  const address = findAddress(text);
  const place = findPlace(text, address);
  const notes = findNotes(text);
  if (current) {
    const f: Json = { ...current };
    if (time) f.time = time;
    if (date) f.date = date;
    if (address) f.address = address;
    if (place) f.place_name = place;
    const add = text.match(/\badd:? (.+)$/i);
    if (add) {
      const more = add[1].trim().replace(/^./, (c) => c.toUpperCase());
      f.summary = `${f.summary ? `${f.summary} ` : ''}${more}${/[.!?]$/.test(add[1]) ? '' : '.'}`;
      f.summary = f.summary.slice(0, 300);
    }
    const rename = text.match(/\b(?:call it|rename it to|title:?) (.+)$/i);
    if (rename) f.title = rename[1].trim().slice(0, 80);
    if (kindOf(text) !== 'other') f.kind = kindOf(text);
    return { outcome: 'filled', form: f };
  }
  if (
    !time &&
    !date &&
    !address &&
    !/\b(at|with|party|dinner|meet|game|study|football)\b/i.test(text)
  )
    return { outcome: 'not_a_meeting' };
  const title = text.split(/ at | on | in |,|\.| tomorrow| today| tonight/i)[0].trim() || 'Meeting';
  const form = {
    title: (title.charAt(0).toUpperCase() + title.slice(1)).slice(0, 80),
    date: date || ymd(new Date(Date.now() + 864e5)),
    time: time || '19:00',
    place_name: place || '',
    address: address || '',
    kind: kindOf(text),
    // Like the real AI's: short, and never the date, the time or the place (the form shows those).
    summary: '',
  };
  form.summary = (notes || `${form.title}: see you there!`).slice(0, 200);
  return { outcome: 'filled', form };
}

function meetingsReply(email: string, path: string, accept: string) {
  let list = meetings(email).sort((a, b) => (a.starts_at < b.starts_at ? -1 : 1));
  const id = (path.match(/[?&]id=eq\.([^&]+)/) || [])[1];
  if (id) list = list.filter((m) => m.id === decodeURIComponent(id));
  if (accept.includes('vnd.pgrst.object'))
    return list.length ? reply(200, list[0]) : pgError(406, 'PGRST116', 'No rows');
  return reply(200, list);
}

function saveReply(email: string, body: Json) {
  const list = meetings(email);
  const tidy = (v: unknown) => {
    const s = v == null ? '' : String(v).trim();
    return s === '' ? null : s;
  };
  if (!tidy(body.title)) return pgError(400, '23514', 'Check the details', 'details');
  const fields: Json = {
    title: tidy(body.title),
    starts_at: body.starts_at,
    time_zone: body.time_zone,
    place_name: tidy(body.place_name),
    address: tidy(body.address),
    kind: body.kind || 'other',
    summary: tidy(body.summary),
    summary_by_ai: Boolean(body.summary_by_ai) && Boolean(tidy(body.summary)),
    lat: typeof body.lat === 'number' ? body.lat : null,
    lng: typeof body.lng === 'number' ? body.lng : null,
  };
  if ((fields.lat === null) !== (fields.lng === null))
    return pgError(400, '23514', 'Check the details', 'details');
  // Like save_meeting's keep_point: the stored point stays as it is, and it is never sent with one.
  const keepPoint = body.keep_point === true;
  if (keepPoint && fields.lat !== null)
    return pgError(400, '23514', 'Check the details', 'details');
  if (keepPoint) {
    delete fields.lat;
    delete fields.lng;
  }
  if (!body.meeting_id) {
    const today = ymd(new Date());
    if (list.filter((m) => m.made_on === today).length >= 5)
      return pgError(400, '54000', 'Daily limit reached', 'daily_limit');
    const m = { id: randomUUID(), made_on: today, lat: null, lng: null, ...fields };
    list.push(m);
    keep(email, list);
    return reply(200, m.id);
  }
  const found = list.find((m) => m.id === body.meeting_id);
  if (!found) return pgError(400, 'P0002', 'Meeting not found', 'not_found');
  if (new Date(found.starts_at).getTime() < Date.now() - 864e5)
    return pgError(400, '42501', 'This meeting is over', 'past');
  Object.assign(found, fields);
  keep(email, list);
  return reply(200, found.id);
}

// Like find-place: an address's point (made up from the address, around Tel Aviv), or a point's address.
let placeUses = 0;
function placeReply(body: Json) {
  placeUses += 1;
  const left = Math.max(0, 20 - placeUses);
  if (placeUses > 20) return reply(429, { error: 'daily_limit' });
  if (typeof body.lat === 'number' && typeof body.lng === 'number') {
    const n = (Math.round(Math.abs(body.lat * 1000 + body.lng * 1000)) % 90) + 1;
    return reply(200, {
      found: true,
      lat: body.lat,
      lng: body.lng,
      address: `Dizengoff ${n}, Tel Aviv`,
      left,
    });
  }
  const address = String(body.address || '');
  if (!/\d/.test(address)) return reply(200, { found: false, left });
  let h = 0;
  for (let c = 0; c < address.length; c++) h = (h * 31 + address.charCodeAt(c)) % 100000;
  return reply(200, {
    found: true,
    lat: 32.0 + (h % 1000) / 10000,
    lng: 34.75 + ((h / 1000) % 100) / 1000,
    left,
  });
}

function answer(method: string, path: string, body: Json, email: string, accept: string) {
  if (method === 'POST' && path.startsWith('/auth/v1/token?grant_type=password')) {
    if (!body.email || !body.password)
      return reply(400, { code: 'validation_failed', msg: 'Missing email or password' });
    const signIn = String(body.email).trim().toLowerCase();
    const known = load(ACCOUNTS_KEY);
    if (!known[signIn] && !load(PENDING_KEY)[signIn]) {
      const legacy = store()?.getItem(NAME_KEY) || 'Dana';
      known[signIn] = { display_name: legacy, created_at: new Date().toISOString() };
      save(ACCOUNTS_KEY, known);
    }
    return reply(200, session(signIn, 'password'));
  }
  if (method === 'POST' && path.startsWith('/auth/v1/token?grant_type=refresh_token')) {
    let was: Json = { email, method: 'password' };
    try {
      was = unb64url(String(body.refresh_token).split('.')[1]);
    } catch {
      // Not one of ours: the session's own email.
    }
    return reply(200, session(String(was.email), String(was.method)));
  }
  if (method === 'POST' && path.startsWith('/auth/v1/otp')) {
    if (!body.email) return reply(400, { code: 'validation_failed', msg: 'Missing email' });
    const signing = load(PENDING_KEY);
    const asked = String(body.email).trim().toLowerCase();
    if (!load(ACCOUNTS_KEY)[asked]) {
      signing[asked] = true;
      save(PENDING_KEY, signing);
    }
    return reply(200, {});
  }
  if (method === 'POST' && path.startsWith('/auth/v1/recover')) return reply(200, {});
  if (method === 'POST' && path.startsWith('/auth/v1/verify')) {
    if (!/^[0-9]{6}$/.test(String(body.token || '')))
      return reply(403, {
        code: 'otp_expired',
        error_code: 'otp_expired',
        msg: 'Token has expired or is invalid',
      });
    return reply(200, session(String(body.email).trim().toLowerCase(), 'otp'));
  }
  if ((method === 'GET' || method === 'PUT') && path.startsWith('/auth/v1/user'))
    return reply(200, user(email));
  if (method === 'POST' && path.startsWith('/auth/v1/logout')) return reply(204);
  if (method === 'GET' && path.startsWith('/rest/v1/accounts?')) {
    const mine = load(ACCOUNTS_KEY)[email];
    return reply(
      200,
      mine
        ? [
            {
              display_name: mine.display_name,
              terms_version: TERMS,
              created_at: mine.created_at,
              interests: mine.interests === undefined ? null : mine.interests,
            },
          ]
        : [],
    );
  }
  if (method === 'PATCH' && path.startsWith('/rest/v1/accounts?')) {
    const all = load(ACCOUNTS_KEY);
    if (!all[email]) return reply(200, []);
    if (body.display_name) all[email].display_name = String(body.display_name);
    save(ACCOUNTS_KEY, all);
    return reply(200, [{ id: idOf(email) }]);
  }
  if (method === 'POST' && path.startsWith('/rest/v1/rpc/create_my_account')) {
    const pending = load(PENDING_KEY);
    delete pending[email];
    save(PENDING_KEY, pending);
    const born = new Date(`${String(body.birth_date)}T00:00:00`);
    const sixteen = new Date(born.getFullYear() + 16, born.getMonth(), born.getDate());
    if (isNaN(born.getTime()) || sixteen > new Date()) return reply(200, 'too_young');
    const accounts = load(ACCOUNTS_KEY);
    accounts[email] = {
      display_name: String(body.display_name || '').trim(),
      created_at: new Date().toISOString(),
    };
    save(ACCOUNTS_KEY, accounts);
    return reply(200, 'created');
  }
  if (method === 'POST' && path.startsWith('/rest/v1/rpc/set_my_interests')) {
    // Mirrors set_my_interests(): only the fixed list, each once, sorted; null refused.
    const list: unknown = body.interests;
    if (!Array.isArray(list))
      return reply(400, {
        code: '23514',
        hint: 'interests',
        message: 'Choose your interests, or none',
      });
    if (list.some((v) => !INTERESTS.includes(v)))
      return reply(400, {
        code: '23514',
        hint: 'interests',
        message: 'Not an interest Metz knows',
      });
    const everyone = load(ACCOUNTS_KEY);
    if (!everyone[email]) return reply(403, { code: '42501', message: 'No account yet' });
    everyone[email].interests = list.filter((v, i) => list.indexOf(v) === i).sort();
    save(ACCOUNTS_KEY, everyone);
    return reply(204);
  }
  if (method === 'POST' && path.startsWith('/rest/v1/rpc/delete_my_account')) {
    const left = load(ACCOUNTS_KEY);
    delete left[email];
    save(ACCOUNTS_KEY, left);
    store()?.removeItem(`${MEETINGS_KEY}:${email}`);
    return reply(200, null);
  }
  if (method === 'GET' && path.startsWith('/rest/v1/meetings?'))
    return meetingsReply(email, path, accept);
  if (method === 'POST' && path.startsWith('/rest/v1/rpc/save_meeting'))
    return saveReply(email, body);
  if (method === 'POST' && path.startsWith('/rest/v1/rpc/delete_meeting')) {
    keep(
      email,
      meetings(email).filter((m) => m.id !== body.meeting_id),
    );
    return reply(200, null);
  }
  if (method === 'POST' && path.startsWith('/functions/v1/meeting-ai'))
    return later(900).then(() =>
      reply(200, { ...pretendAi(body.sentence, body.current), left: 9 }),
    );
  if (method === 'POST' && path.startsWith('/functions/v1/find-place')) return placeReply(body);
  return reply(503, {
    code: 'preview',
    message: 'Not available in the preview',
    msg: 'Not available in the preview',
  });
}

/** The fetch Supabase's client uses in a test build: PREVIEW_URL answered here, the rest as usual. */
export const previewFetch: typeof fetch = async (input, init) => {
  const url =
    typeof input === 'string' ? input : input instanceof URL ? input.href : (input as Request).url;
  if (!url.startsWith(PREVIEW_URL)) return fetch(input, init);
  const method = (
    init?.method ?? (typeof input === 'object' && 'method' in input ? input.method : 'GET')
  ).toUpperCase();
  const path = url.slice(PREVIEW_URL.length);
  let body: Json = {};
  try {
    body = typeof init?.body === 'string' && init.body ? JSON.parse(init.body) : {};
  } catch {
    // Not JSON: an empty body.
  }
  const headers = headersOf(input, init);
  const email = emailOf(headers);
  await later(250);
  return answer(method, path, body, email, String(headers.Accept ?? headers.accept ?? ''));
};
