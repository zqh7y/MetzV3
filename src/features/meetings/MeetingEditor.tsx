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
// The sentence (the owner's ask of 19 December, "step to step"): the box for Metz AI, as on the main
// screen, with the steps under it (SentenceSteps): What, When, Where and Bring, each with chips and a
// tip, and ticked when the sentence already says it. Back and Next go through them; "Fill it in" is
// the last step's button and the box's arrow at any time. A sentence handed over (an idea from the
// main screen) only starts the sentence: the AI runs on a tap, never by itself.
import { router } from 'expo-router';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  Button,
  type DayTime,
  DayTimeField,
  Field,
  Message,
  PromptBox,
  Screen,
  Small,
  Success,
  Title,
  useTheme,
} from '@/ui';
import { useLessMotion } from '@/ui/motion';
import { accentFill, controlHeight } from '@/ui/theme';

import {
  EMPTY_FORM,
  FIELD_LIMITS,
  fieldProblem,
  instantToLocal,
  isDate,
  isTime,
  type Kind,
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
import { BoxName, FormCard, FormHeading } from './FormCard';
import { draftOf, handEdit, keepsPoint, summaryEdit, takeAnswer } from './form-of';
import { KIND_LOOK, KIND_PICTURE } from './kinds';
import { problemMessage } from './messages';
import { startStep, type StepId, STEPS } from './sentence-steps';
import { SentenceSteps } from './SentenceSteps';
import { dayOf, nextDate, quickDays } from './when';

const sparkle = require('../../../assets/images/sparkle.png');

type Props = {
  /** The meeting to change; null for a new one. */
  existing: Meeting | null;
  /** A sentence handed over from the main screen (an idea): it starts the sentence. */
  handedOver?: string | null;
};

type Errors = Partial<Record<TextField | 'date' | 'time', string>>;

const LABELS: Record<TextField, string> = {
  title: 'Title',
  place_name: 'Place name',
  address: 'Address',
  summary: 'Summary for guests',
};

/**
 * Shown in grey in an empty box. Each starts "e.g." and the empty box is a hint of grey (Gemini's
 * direction 1, the owner's pick of 19 December), so an example never looks typed in. Before, with each
 * box's name inside it, they were "Add a title" and the like.
 */
const EXAMPLES: Record<TextField, string> = {
  title: 'e.g. Pizza night',
  place_name: 'e.g. Dana’s place',
  address: 'e.g. Sokolov 80, Holon',
  summary: 'e.g. What to bring, or the door code',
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
  const { color, radius, space } = useTheme();
  const timeZone = existing?.time_zone ?? phoneTimeZone();
  // Today at the meeting's place: where a day and month without a year start counting from.
  const today = instantToLocal(new Date(), timeZone).date;
  const [original] = useState<Draft | null>(() => (existing ? draftOf(existing) : null));
  const [stage, setStage] = useState<'sentence' | 'form'>(existing ? 'form' : 'sentence');
  // Whether New meeting's form has shown, so the sentence slides back in from the left after it.
  const [formSeen, setFormSeen] = useState(false);
  const [sentence, setSentence] = useState(handedOver ?? '');
  // The step shown under the sentence: the first one it doesn't say yet (Where, for an idea).
  const [step, setStep] = useState<StepId>(() => startStep(handedOver ?? ''));
  const [draft, setDraft] = useState<Draft>(original ?? EMPTY_DRAFT);
  const [parts, setParts] = useState<DayTime>(partsOf(draft.form));
  const [summaryToCheck, setSummaryToCheck] = useState(false);
  const [change, setChange] = useState('');
  // Whether the box for a sentence that changes the meeting is open (from the row for Metz AI).
  const [changing, setChanging] = useState(false);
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
      setFormSeen(true);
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
    setChanging(false);
    if (findAddress) void locate(tidy(next.form.address));
    if (!current) reveal();
  };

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
    const at = STEPS.findIndex((s) => s.id === step);
    const last = at === STEPS.length - 1;
    const write = (text: string) => {
      // Typing stops at the limit by itself; a tile or Custom could add past it.
      if (text.length > SENTENCE_MAX) {
        setMessage(
          `That makes the sentence longer than ${SENTENCE_MAX} characters. Shorten it first.`,
        );
        return;
      }
      setSentence(text);
      setMessage(null);
    };
    return (
      <Screen
        // Its own key, so the slide starts afresh each time the sentence takes the form's place.
        key="sentence"
        back
        // Back from the form: the sentence slides in from the left, like going back.
        enter={formSeen ? 'back' : undefined}
        footer={
          <View style={[styles.row, { gap: space.sm }]}>
            {at > 0 ? (
              <View style={styles.half}>
                <Button
                  label="Back"
                  icon="back"
                  variant="secondary"
                  accessibilityHint="Goes to the step before"
                  disabled={busy !== null}
                  onPress={() => setStep(STEPS[at - 1].id)}
                />
              </View>
            ) : null}
            <View style={styles.half}>
              {last ? (
                <Button
                  label="Fill it in"
                  icon="ai"
                  accessibilityHint="Metz AI fills in the meeting from your sentence"
                  busy={busy === 'fill'}
                  disabled={tidy(sentence) === '' || busy !== null}
                  onPress={() => ask(sentence, null)}
                />
              ) : (
                <Button
                  label="Next"
                  icon="next"
                  accessibilityHint="Goes to the next step"
                  disabled={busy !== null}
                  onPress={() => setStep(STEPS[at + 1].id)}
                />
              )}
            </View>
          </View>
        }
      >
        <Title>New meeting</Title>
        <PromptBox
          label="Your meeting in one sentence, for Metz AI"
          example="Dinner with friends at Sokolov 80, Holon, at 19:30. Bring 50 shekels."
          value={sentence}
          onChangeText={write}
          onSend={() => ask(sentence, null)}
          sendLabel="Fill it in with Metz AI"
          maxLength={SENTENCE_MAX}
          autoFocus={!handedOver}
        />
        {message ? <Message>{message}</Message> : null}
        <SentenceSteps
          sentence={sentence}
          onChange={write}
          step={step}
          onStep={setStep}
          today={today}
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
            setFormSeen(true);
            setStage('form');
          }}
        />
      </Screen>
    );
  }

  const filling = busy === 'fill';
  // A box, or its grey shape while the AI fills the form in.
  const box = (i: number, node: ReactNode) =>
    filling || i >= shown ? <Shape key={`shape-${i}`} height={SHAPES[i]} /> : node;
  const field = (name: TextField, multiline = false) => (
    <Field
      label={LABELS[name]}
      example={EXAMPLES[name]}
      tintEmpty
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
  const summaryLength = [...form.summary].length;

  return (
    <Screen
      key="form"
      back={
        existing
          ? true
          : () => {
              // Back while the AI works: its answer, when it comes, is dropped.
              asking.current += 1;
              setBusy(null);
              setShown(SHAPES.length);
              setChanging(false);
              setStage('sentence');
            }
      }
      divided
      // New meeting's form takes the sentence's place: it slides in like a new screen (the owner's
      // ask of 19 December). Edit meeting opens as a screen of its own.
      enter={existing ? undefined : 'forward'}
      footer={
        <Button
          label={existing ? 'Save changes' : 'Post meeting'}
          busy={busy === 'save'}
          disabled={busy !== null || finding}
          onPress={post}
        />
      }
    >
      <Title>{existing ? 'Edit meeting' : 'Check your meeting'}</Title>
      {/* Metz AI at the top (Gemini's direction 1): a thin ring of the AI's colours that opens the box
          for a sentence that changes the meeting. */}
      {filling ? (
        <FillingLine />
      ) : changing ? (
        <View style={{ gap: space.sm }}>
          <PromptBox
            label="Change it with a sentence, for Metz AI"
            example="Move it to 20:00 and add: bring a ball."
            note="One sentence: Metz AI changes the details, and you check them."
            value={change}
            onChangeText={setChange}
            onSend={() => ask(change, draft)}
            sendLabel="Change it with Metz AI"
            maxLength={SENTENCE_MAX}
            autoFocus
          />
          {busy === 'change' ? <FillingLine /> : null}
          {message ? <Message>{message}</Message> : null}
        </View>
      ) : (
        <AiRow onPress={() => setChanging(true)} />
      )}
      <PartsLine />
      <FormCard>
        <View style={{ gap: space.sm }}>
          <FormHeading icon="title" name="Title" required />
          {box(0, field('title'))}
        </View>
        <View style={{ gap: space.sm }}>
          <FormHeading icon="kind" name="What it is" aside="(optional)" />
          {box(1, <KindTiles chosen={form.kind} onChoose={(kind) => setField('kind', kind)} />)}
        </View>
      </FormCard>
      <FormCard>
        <FormHeading
          icon="when"
          name="When"
          aside={day ? (year !== today.slice(0, 4) ? `${day} ${year}` : day) : 'Pick a date & time'}
        />
        {box(
          2,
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
          />,
        )}
      </FormCard>
      <FormCard>
        <FormHeading icon="where" name="Where" aside="(optional)" />
        {box(
          3,
          <View style={{ gap: space.xs }}>
            <BoxName>Place name (optional)</BoxName>
            {field('place_name')}
          </View>,
        )}
        {box(
          4,
          <View style={{ gap: space.xs }}>
            <BoxName>Address (optional)</BoxName>
            {field('address')}
          </View>,
        )}
        {box(
          5,
          <View style={{ gap: space.sm }}>
            <View style={[styles.map, { borderRadius: radius.md, borderColor: color.fieldEdge }]}>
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
                  : 'Tap the map to set the pin and fill in the address.'}
              </Small>
            ) : null}
          </View>,
        )}
      </FormCard>
      <FormCard>
        <FormHeading
          icon="summary"
          name="Summary for guests"
          aside={draft.summaryByAi ? <WrittenByAi /> : '(optional)'}
        />
        {box(
          6,
          <View style={{ gap: space.xs }}>
            {field('summary', true)}
            <View style={[styles.row, { gap: space.sm }]}>
              <Small style={styles.grow}>Short text guests read on the invite</Small>
              <Small
                style={summaryLength > FIELD_LIMITS.summary ? { color: color.danger } : undefined}
              >
                {`${summaryLength} / ${FIELD_LIMITS.summary}`}
              </Small>
            </View>
            {summaryToCheck && form.summary ? (
              <Small>You changed the details: check the summary still fits.</Small>
            ) : null}
          </View>,
        )}
      </FormCard>
      {filling ? <Small>{tip}</Small> : null}
      {message && !changing ? <Message>{message}</Message> : null}
    </Screen>
  );
}

/**
 * The row for Metz AI at the top of the form: a thin ring of the AI's pink running into orange (the
 * one place besides the box for Metz AI where the gradient shows, as it marks the AI), the sparkle,
 * "Metz AI", "Change it with a sentence" and an arrow. A tap opens the box to write that sentence in.
 */
function AiRow({ onPress }: { onPress: () => void }) {
  const { color, radius, space, type } = useTheme();
  return (
    <Pressable
      role="button"
      accessibilityLabel="Metz AI: change it with a sentence"
      accessibilityHint="Opens a box to change the meeting with one sentence"
      onPress={onPress}
      style={({ pressed }) => [
        { borderRadius: radius.md, padding: RING },
        accentFill(color, pressed, RING_ANGLE),
      ]}
    >
      <View
        style={[
          styles.row,
          {
            minHeight: controlHeight - 2 * RING,
            gap: space.sm,
            paddingHorizontal: space.md,
            borderRadius: radius.md - RING,
            backgroundColor: color.background,
          },
        ]}
      >
        <Image aria-hidden source={sparkle} style={[styles.sparkle, { tintColor: color.accent }]} />
        <Text style={[type.badge, { color: color.link }]}>Metz AI</Text>
        <Text numberOfLines={1} style={[type.body, styles.grow, { color: color.textMuted }]}>
          Change it with a sentence
        </Text>
        <View aria-hidden style={[styles.arrow, { borderColor: color.textMuted }]} />
      </View>
    </Pressable>
  );
}

/**
 * The form's three parts in order, "1. What · 2. When · 3. Where", quiet, under the row for Metz AI
 * (Gemini's direction 1): it tells at a glance what the long form holds. For the eye only: the cards'
 * headings say the same to screen readers.
 */
function PartsLine() {
  const { color, space, type } = useTheme();
  const parts = ['1. What', '2. When', '3. Where'];
  return (
    <View aria-hidden style={[styles.row, { gap: space.sm, paddingHorizontal: space.xs }]}>
      {parts.map((part, i) => (
        <View key={part} style={[styles.row, { gap: space.sm }]}>
          {i > 0 ? <Text style={[type.small, { color: color.fieldEdge }]}>·</Text> : null}
          <Text
            style={[
              i === 0 ? type.badge : type.small,
              { color: i === 0 ? color.text : color.textMuted },
            ]}
          >
            {part}
          </Text>
        </View>
      ))}
    </View>
  );
}

/**
 * The eight kinds as tiles two to a row (Gemini's direction 1, in place of the chips with their big 3D
 * pictures half out of them): white, the boxes' soft edge, the kind's 3D picture small at the left and
 * its name; the chosen one has a pink edge and bold words. Radio buttons to screen readers.
 */
function KindTiles({ chosen, onChoose }: { chosen: Kind; onChoose: (kind: Kind) => void }) {
  const { color, radius, shadow, space, type } = useTheme();
  const rows: Kind[][] = [];
  for (let i = 0; i < KINDS.length; i += 2) rows.push(KINDS.slice(i, i + 2));
  return (
    <View role="radiogroup" aria-label="What it is" style={{ gap: space.sm }}>
      {rows.map((row) => (
        <View key={row.join()} style={[styles.row, { gap: space.sm }]}>
          {row.map((kind) => {
            const selected = chosen === kind;
            return (
              <Pressable
                key={kind}
                role="radio"
                aria-checked={selected}
                accessibilityLabel={KIND_LOOK[kind].name}
                onPress={() => onChoose(kind)}
                style={({ pressed }) => [
                  styles.row,
                  styles.grow,
                  styles.tile,
                  {
                    minHeight: controlHeight,
                    gap: space.sm,
                    paddingHorizontal: space.sm,
                    borderRadius: radius.md,
                    backgroundColor: pressed ? color.canvas : color.field,
                    borderColor: selected ? color.accent : color.fieldEdge,
                  },
                  selected && shadow.field,
                ]}
              >
                <Image aria-hidden source={KIND_PICTURE[kind]} style={styles.kindPicture} />
                <Text
                  numberOfLines={2}
                  style={[selected ? type.label : type.body, styles.grow, { color: color.text }]}
                >
                  {KIND_LOOK[kind].name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/**
 * "Written by AI" with a sparkle on a small white mark with a thin ring of the AI's colours, at the top
 * right of the summary's card (Gemini's direction 1): shown only while the summary is the AI's own
 * words, untouched (the privacy policy promises the mark).
 */
function WrittenByAi() {
  const { color, radius, space, type } = useTheme();
  return (
    <View style={[{ borderRadius: radius.md, padding: 1 }, accentFill(color, false, RING_ANGLE)]}>
      <View
        style={[
          styles.row,
          {
            gap: space.xs,
            paddingHorizontal: space.sm,
            paddingVertical: space.xs / 2,
            borderRadius: radius.md - 1,
            backgroundColor: color.background,
          },
        ]}
      >
        <Image
          aria-hidden
          source={sparkle}
          style={[styles.badgeSparkle, { tintColor: color.accent }]}
        />
        <Small style={[type.badge, { color: color.link }]}>Written by AI</Small>
      </View>
    </View>
  );
}

/** How thick the AI's ring is around its row, and the angle its colours run at (Gemini's 95°). */
const RING = 1.5;
const RING_ANGLE = 95;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  // Back and Next side by side, as wide as each other.
  half: { flex: 1 },
  grow: { flex: 1, minWidth: 0 },
  // The map's corners match the boxes', with their soft edge.
  map: { overflow: 'hidden', borderWidth: 1 },
  // As big as the same sparkle by "Metz AI" in its box.
  sparkle: { width: 16, height: 16 },
  badgeSparkle: { width: 12, height: 12 },
  // The arrow at the end of the row for Metz AI, like the name button's.
  arrow: {
    width: 7,
    height: 7,
    borderRightWidth: 1.75,
    borderBottomWidth: 1.75,
    transform: [{ rotate: '-45deg' }],
  },
  tile: { borderWidth: 1 },
  // A kind's 3D picture, small beside its name.
  kindPicture: { width: 24, height: 24 },
});
