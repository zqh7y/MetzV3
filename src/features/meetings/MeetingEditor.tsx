// Making a meeting, or changing one: New meeting and Edit meeting. A new one starts with one sentence
// (the AI fills in the form), or the details typed by hand; then the form, where every field can be
// fixed by hand or changed with another sentence, and "Post meeting". The sentence is only ever sent
// to the AI when the person taps; it's kept nowhere. The database checks everything again.
// The owner's asks of 18 December, on top of Gemini's look (step 2):
// - "Fill it in" goes straight to the form, whose boxes glow as grey shapes while the AI works, with a
//   line on what it is doing and a tip that differs each time, then fill in one by one (Filling.tsx).
// - The date is Day, Month and Time, with no year (the next time that day comes; an existing
//   meeting's own day keeps its year), and Today, Tomorrow and the weekend to pick with one tap.
// - What it is: one of 8 kinds with an emoji, picked by the AI and changed with one tap.
// - The place: the map first, then the place's name and the address under it (the owner's pick of 18
//   December). On Android a tap on the map sets the pin and writes the address, and an address typed in
//   moves the pin (find-place, 20 look-ups a day). On the web preview and iPhone a drawing stands where
//   the map goes (Google's terms keep its look-ups off other maps), and the address's point is still found.
// - One summary for guests, in place of the description and the notes: written by the AI, and the
//   organiser's to change. "Written by AI" shows only while it is the AI's own words, untouched (the
//   privacy policy promises the mark). A hand change to the details keeps it, and asks to check it.
import { router } from 'expo-router';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import {
  Body,
  Button,
  Chip,
  type DayTime,
  DayTimeField,
  Field,
  Heading,
  Message,
  Screen,
  Small,
  Success,
  Title,
  useTheme,
} from '@/ui';
import { useLessMotion } from '@/ui/motion';

import {
  EMPTY_FORM,
  FIELD_LIMITS,
  fieldProblem,
  instantToLocal,
  isDate,
  isTime,
  KINDS,
  localToInstant,
  type MeetingForm,
  type Point,
  SENTENCE_MAX,
  type TextField,
  tidy,
} from '../../../supabase/functions/_shared/meeting-form.ts';
import { HAS_MAP, PlacePicker } from '../map/PlacePicker';
import { type Draft, fillByAi, findPlace, type Meeting, phoneTimeZone, saveMeeting } from './api';
import { FillingLine, MAP_HEIGHT, Shape, SHAPES, useTip } from './Filling';
import { draftOf, handEdit, keepsPoint, summaryEdit, takeAnswer } from './form-of';
import { KIND_LOOK, KIND_PICTURE } from './kinds';
import { problemMessage } from './messages';
import { dayOf, nextDate, quickDays } from './when';

const sparkle = require('../../../assets/images/sparkle.png');

type Props = {
  /** The meeting to change; null for a new one. */
  existing: Meeting | null;
  /** A sentence handed over from the main screen: filled in at once. */
  handedOver?: string | null;
};

type Errors = Partial<Record<TextField | 'date' | 'time', string>>;

const LABELS: Record<TextField, string> = {
  title: 'Title',
  place_name: 'Place',
  address: 'Address',
  summary: 'Summary for guests',
};

/**
 * Shown in grey in an empty box, under its name. Always "Add …": in a box with its name inside, a
 * real-looking example ("Sokolov 80, Holon") was easy to take for a filled-in value, and a meeting
 * could go out with no address unnoticed.
 */
const EXAMPLES: Record<TextField, string> = {
  title: 'Add a title',
  place_name: 'Add a place',
  address: 'Add the address',
  summary: 'Add what guests need to know, like what to bring',
};

const EMPTY_DRAFT: Draft = { form: EMPTY_FORM, summaryByAi: false, point: null };

// The boxes appear one by one, this far apart, once the AI has answered.
const REVEAL_STEP_MS = 70;

function partsOf(form: MeetingForm): DayTime {
  return isDate(form.date)
    ? { day: form.date.slice(8), month: form.date.slice(5, 7), time: form.time }
    : { day: '', month: '', time: form.time };
}

function checkForm(form: MeetingForm, timeZone: string, timeChanged: boolean): Errors {
  const errors: Errors = {};
  for (const field of Object.keys(LABELS) as TextField[]) {
    const problem = fieldProblem(field, tidy(form[field]));
    if (problem === 'required') errors[field] = 'Give it a title.';
    if (problem === 'too_long') errors[field] = `Up to ${FIELD_LIMITS[field]} characters.`;
    if (problem === 'characters') errors[field] = 'Remove the special characters.';
  }
  if (!isDate(form.date)) errors.date = 'Enter a real day and month.';
  if (!isTime(form.time)) errors.time = 'Enter a time like 19:30.';
  const startsAt = localToInstant(form.date, form.time, timeZone);
  if (startsAt && timeChanged && startsAt.getTime() < Date.now() - 60 * 60 * 1000)
    errors.time = 'Choose a time from now on.';
  return errors;
}

export function MeetingEditor({ existing, handedOver = null }: Props) {
  const { color, radius, space, type } = useTheme();
  const timeZone = existing?.time_zone ?? phoneTimeZone();
  // Today at the meeting's place: where a day and month without a year start counting from.
  const today = instantToLocal(new Date(), timeZone).date;
  const [original] = useState<Draft | null>(() => (existing ? draftOf(existing) : null));
  const [stage, setStage] = useState<'sentence' | 'form'>(existing ? 'form' : 'sentence');
  const [sentence, setSentence] = useState(handedOver ?? '');
  const [draft, setDraft] = useState<Draft>(original ?? EMPTY_DRAFT);
  const [parts, setParts] = useState<DayTime>(partsOf(draft.form));
  const [summaryToCheck, setSummaryToCheck] = useState(false);
  const [change, setChange] = useState('');
  const [busy, setBusy] = useState<'fill' | 'change' | 'save' | null>(null);
  // How many of the form's boxes show: fewer while they fill in one by one.
  const [shown, setShown] = useState(SHAPES.length);
  const [message, setMessage] = useState<string | null>(null);
  const [finding, setFinding] = useState(false);
  const [placeNote, setPlaceNote] = useState<string | null>(null);
  // A new meeting just posted: its id, while the success check shows (then its screen opens).
  const [posted, setPosted] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const lessMotion = useLessMotion() !== false;
  const tip = useTip();
  // The latest AI request and place look-up: an older answer that comes late is dropped.
  const asking = useRef(0);
  const lookUp = useRef(0);
  // The address whose point the draft holds, so the same one is never looked up twice.
  const lookedUp = useRef(original?.point ? tidy(original.form.address) : '');
  const revealing = useRef<ReturnType<typeof setInterval> | null>(null);
  const form = draft.form;

  useEffect(
    () => () => {
      if (revealing.current) clearInterval(revealing.current);
    },
    [],
  );

  const reveal = () => {
    if (revealing.current) clearInterval(revealing.current);
    if (lessMotion) return setShown(SHAPES.length);
    let n = 1;
    setShown(n);
    revealing.current = setInterval(() => {
      n += 1;
      setShown(n);
      if (n >= SHAPES.length && revealing.current) clearInterval(revealing.current);
    }, REVEAL_STEP_MS);
  };

  // A detail changed by hand: the summary stays, and the organiser is asked to check it (handEdit).
  const setField = (field: Exclude<keyof MeetingForm, 'summary'>, value: string) => {
    if (handEdit(form, field, value).summaryToCheck) setSummaryToCheck(true);
    setDraft((d) => ({ ...d, form: { ...d.form, [field]: value } }));
  };

  /** The point of an address, from Google, set on the draft. Null when there is none to set. */
  const locate = async (address: string): Promise<Point | null> => {
    const id = ++lookUp.current;
    lookedUp.current = address;
    setFinding(true);
    setPlaceNote(null);
    const result = await findPlace({ address });
    if (id !== lookUp.current) return null;
    setFinding(false);
    const point = result.ok
      ? result.value && { lat: result.value.lat, lng: result.value.lng }
      : null;
    setDraft((d) => ({ ...d, point }));
    if (!result.ok) setPlaceNote(problemMessage(result.problem, 'map'));
    else if (!point) setPlaceNote('The map couldn’t find this address. Check it, or set the pin.');
    return point;
  };

  /** A tap on the map: the pin goes there at once, and its address is written in. */
  const pick = async (point: Point) => {
    const id = ++lookUp.current;
    setDraft((d) => ({ ...d, point }));
    setFinding(true);
    setPlaceNote(null);
    const result = await findPlace({ point });
    if (id !== lookUp.current) return;
    setFinding(false);
    if (!result.ok) return setPlaceNote(problemMessage(result.problem, 'map'));
    const address = result.value?.address;
    if (!address) return setPlaceNote('No address here. Type one, or tap nearer a street.');
    lookedUp.current = address;
    setField('address', address);
  };

  // Edit meeting, for a meeting whose point was cleared (30 days after it was set): found again.
  // A timer, not a call in the effect itself: locate sets state at once.
  useEffect(() => {
    const address = original ? tidy(original.form.address) : '';
    if (!address || original?.point) return;
    const later = setTimeout(() => void locate(address), 0);
    return () => clearTimeout(later);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ask = async (text: string, current: Draft | null) => {
    const id = ++asking.current;
    setMessage(null);
    setBusy(current ? 'change' : 'fill');
    // A new meeting goes straight to the form, which fills in while the AI works.
    if (!current) {
      setShown(0);
      setStage('form');
    }
    const result = await fillByAi(tidy(text), current?.form ?? null, timeZone);
    if (id !== asking.current) return;
    setBusy(null);
    const fail = (why: string) => {
      setMessage(why);
      if (!current) {
        setShown(SHAPES.length);
        setStage('sentence');
      }
    };
    if (!result.ok) return fail(problemMessage(result.problem, 'ai'));
    if (result.value.outcome === 'refused') return fail('Metz can’t help with this meeting.');
    if (result.value.outcome === 'not_a_meeting' || !result.value.form)
      return fail('That doesn’t sound like a meetup. Say what, where and when.');
    const { draft: next, findAddress } = takeAnswer(current, result.value.form);
    setDraft(next);
    setParts(partsOf(next.form));
    setSummaryToCheck(false);
    setErrors({});
    setChange('');
    if (findAddress) void locate(tidy(next.form.address));
    if (!current) reveal();
  };

  // A sentence from the main screen is filled in at once, a single time.
  const started = useRef(false);
  useEffect(() => {
    if (handedOver && !started.current) {
      started.current = true;
      void ask(handedOver, null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A day and month without a year: the next time that day comes, or the meeting's own day as saved.
  const dateOf = (p: DayTime) => {
    const saved = original?.form.date ?? '';
    const same =
      isDate(saved) &&
      Number(p.day) === Number(saved.slice(8)) &&
      Number(p.month) === Number(saved.slice(5, 7));
    return same ? saved : nextDate(p.day, p.month, today);
  };

  const post = async () => {
    setMessage(null);
    const timeChanged =
      !original || original.form.date !== form.date || original.form.time !== form.time;
    const found = checkForm(form, timeZone, timeChanged);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setBusy('save');
    // An address typed since its last look-up gets its point first, so the pin never shows an old place.
    const address = tidy(form.address);
    let point = address ? draft.point : null;
    if (address && address !== lookedUp.current) point = await locate(address);
    const result = await saveMeeting(
      existing?.id ?? null,
      { ...draft, point },
      timeZone,
      keepsPoint(original, point),
    );
    setBusy(null);
    if (!result.ok) return setMessage(problemMessage(result.problem, 'save'));
    if (existing) router.back();
    else setPosted(result.value);
  };

  // A new meeting is posted: the success check, then the meeting's screen in place of this one.
  if (posted) {
    return (
      <Success
        title="Meeting posted!"
        words={tidy(form.title)}
        onDone={() => router.replace({ pathname: '/meeting/[id]', params: { id: posted } })}
      />
    );
  }

  if (stage === 'sentence') {
    return (
      <Screen
        back
        footer={
          <View style={{ gap: space.sm }}>
            <Button
              label="Fill it in"
              busy={busy === 'fill'}
              disabled={tidy(sentence) === '' || busy !== null}
              onPress={() => ask(sentence, null)}
            />
            <Button
              label="Type the details myself"
              variant="quiet"
              disabled={busy !== null}
              onPress={() => {
                setMessage(null);
                setDraft(EMPTY_DRAFT);
                setParts(partsOf(EMPTY_FORM));
                setSummaryToCheck(false);
                setErrors({});
                setStage('form');
              }}
            />
          </View>
        }
      >
        <Title>New meeting</Title>
        <Field
          label="Describe your meeting in one sentence"
          example="Dinner with friends at Sokolov 80, Holon, at 19:30. Bring 50 shekels."
          hint="Where, when, what to bring. Metz AI fills in the rest, and you check it before posting."
          large
          value={sentence}
          onChangeText={(text) => {
            setSentence(text);
            setMessage(null);
          }}
          maxLength={SENTENCE_MAX}
          multiline
          autoFocus={!handedOver}
          autoCapitalize="sentences"
          autoCorrect
        />
        {message ? <Message>{message}</Message> : null}
      </Screen>
    );
  }

  const filling = busy === 'fill';
  // A box, or its grey shape while the AI fills the form in.
  const box = (i: number, node: ReactNode) =>
    filling || i >= shown ? <Shape key={`shape-${i}`} height={SHAPES[i]} /> : node;
  const field = (name: TextField, multiline = false) => (
    <Field
      named
      label={LABELS[name]}
      example={EXAMPLES[name]}
      value={form[name]}
      onChangeText={(text) =>
        name === 'summary'
          ? (setDraft((d) => summaryEdit(d, text)), setSummaryToCheck(false))
          : setField(name, text)
      }
      error={errors[name]}
      maxLength={FIELD_LIMITS[name] + 20}
      multiline={multiline}
      autoCapitalize="sentences"
      {...(name === 'address' && {
        onBlur: () => {
          const address = tidy(form.address);
          if (address && address !== lookedUp.current) void locate(address);
        },
      })}
    />
  );
  const year = form.date.slice(0, 4);
  const day = dayOf(form.date);

  return (
    <Screen
      back={
        existing
          ? true
          : () => {
              // Back while the AI works: its answer, when it comes, is dropped.
              asking.current += 1;
              setBusy(null);
              setShown(SHAPES.length);
              setStage('sentence');
            }
      }
      divided
      footer={
        <Button
          label={existing ? 'Save changes' : 'Post meeting'}
          busy={busy === 'save'}
          disabled={busy !== null || finding}
          onPress={post}
        />
      }
    >
      <View style={{ gap: space.sm }}>
        <Title>{existing ? 'Edit meeting' : 'Check your meeting'}</Title>
        {filling ? (
          <FillingLine />
        ) : (
          <Body muted>Fix anything by hand, or change it with a sentence at the end.</Body>
        )}
      </View>
      {box(0, field('title'))}
      {box(
        1,
        <DayTimeField
          value={parts}
          onChange={(p) => {
            setParts(p);
            setField('date', dateOf(p));
            setField('time', p.time);
          }}
          quick={quickDays(today).map((q) => ({
            label: q.label,
            day: q.date.slice(8),
            month: q.date.slice(5, 7),
          }))}
          error={errors.date}
          timeError={errors.time}
          hint={day && year !== today.slice(0, 4) ? `${day} ${year}` : day}
        />,
      )}
      {box(
        2,
        <View style={{ gap: space.sm }}>
          <Heading style={[type.fieldName, { color: color.textMuted }]}>What it is</Heading>
          <View
            role="radiogroup"
            aria-label="What it is"
            style={[styles.row, styles.wrap, { gap: space.sm }]}
          >
            {KINDS.map((kind) => (
              <Chip
                key={kind}
                label={KIND_LOOK[kind].name}
                icon={KIND_PICTURE[kind]}
                selected={form.kind === kind}
                onPress={() => setField('kind', kind)}
              />
            ))}
          </View>
        </View>,
      )}
      {box(
        3,
        <View style={{ gap: space.sm }}>
          <View style={[styles.map, { borderRadius: radius.md }]}>
            <PlacePicker height={MAP_HEIGHT} point={draft.point} onPick={pick} />
          </View>
          {finding ? (
            <Small>Finding it on the map…</Small>
          ) : placeNote ? (
            <Small>{placeNote}</Small>
          ) : HAS_MAP ? (
            <Small>
              {draft.point
                ? 'The pin shows where guests go. Tap the map to move it.'
                : 'Tap the map to set the exact spot.'}
            </Small>
          ) : null}
        </View>,
      )}
      {box(4, field('place_name'))}
      {box(5, field('address'))}
      {box(
        6,
        <View style={{ gap: space.sm }}>
          {field('summary', true)}
          {draft.summaryByAi || summaryToCheck ? (
            <View style={[styles.row, styles.wrap, { gap: space.sm }]}>
              {draft.summaryByAi ? <WrittenByAi /> : null}
              {summaryToCheck && form.summary ? (
                <Small>You changed the details: check the summary still fits.</Small>
              ) : null}
            </View>
          ) : null}
        </View>,
      )}
      {filling ? (
        <Small>{tip}</Small>
      ) : (
        <View style={{ gap: space.sm }}>
          <Field
            named
            label="Change it with a sentence"
            example="Like: move it to 20:00 and add: bring a ball."
            value={change}
            onChangeText={setChange}
            maxLength={SENTENCE_MAX}
            multiline
            autoCapitalize="sentences"
          />
          <Button
            label="Change"
            variant="secondary"
            busy={busy === 'change'}
            disabled={tidy(change) === '' || busy !== null}
            onPress={() => ask(change, draft)}
          />
          {busy === 'change' ? <FillingLine /> : null}
        </View>
      )}
      {message ? <Message>{message}</Message> : null}
    </Screen>
  );
}

/**
 * "Written by AI" with a sparkle, in grey on a small soft-grey chip under the summary, as Gemini drew
 * it: shown only while the summary is the AI's own words, untouched (the privacy policy promises the
 * mark). Grey, not pink, so it doesn't look like something to tap.
 */
function WrittenByAi() {
  const { color, radius, space, type } = useTheme();
  return (
    <View
      style={[
        styles.row,
        {
          gap: space.xs,
          paddingHorizontal: space.sm,
          paddingVertical: space.xs,
          borderRadius: radius.md,
          backgroundColor: color.canvas,
        },
      ]}
    >
      <Image
        aria-hidden
        source={sparkle}
        style={[styles.sparkle, { tintColor: color.textMuted }]}
      />
      <Small style={type.badge}>Written by AI</Small>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
  // The map's corners match the boxes'.
  map: { overflow: 'hidden' },
  // As big as the same sparkle by "Metz AI" in its box.
  sparkle: { width: 16, height: 16 },
});
