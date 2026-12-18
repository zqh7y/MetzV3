// Making a meeting, or changing one: New meeting and Edit meeting. A new one starts with one sentence
// (the AI fills in the form), or the details typed by hand; then the form, where every field can be
// fixed by hand or changed with another sentence, and "Post meeting". The sentence is only ever sent
// to the AI when the person taps; it's kept nowhere. The AI's summary is cleared when another field
// is changed by hand, so it never tells guests an old time or place; another sentence writes a new
// one. The summary is only ever the AI's, marked as written by AI (the privacy policy promises it):
// it can be removed, not typed. The database checks everything again.
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import type { DateParts } from '@/features/account/use-refusal';
import { Body, Button, DateField, Field, Message, Screen, Small, Title, useTheme } from '@/ui';

import {
  EMPTY_FORM,
  FIELD_LIMITS,
  fieldProblem,
  isDate,
  isTime,
  localToInstant,
  type MeetingForm,
  SENTENCE_MAX,
  type TextField,
  tidy,
} from '../../../supabase/functions/_shared/meeting-form.ts';
import { fillByAi, locateOnce, type Meeting, phoneTimeZone, saveMeeting } from './api';
import { formOf, handEdit } from './form-of';
import { problemMessage } from './messages';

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
  description: 'What it is',
  notes: 'Notes: what to bring, the rules',
  summary: 'Summary for guests',
};

function partsOf(date: string): DateParts {
  const [year = '', month = '', day = ''] = isDate(date) ? date.split('-') : [];
  return { day, month, year };
}

function dateOf(parts: DateParts): string {
  const pad = (s: string) => s.padStart(2, '0');
  return parts.year.length === 4 && parts.month && parts.day
    ? `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`
    : '';
}

function checkForm(form: MeetingForm, timeZone: string, timeChanged: boolean): Errors {
  const errors: Errors = {};
  for (const field of Object.keys(LABELS) as TextField[]) {
    const problem = fieldProblem(field, tidy(form[field]));
    if (problem === 'required') errors[field] = 'Give it a title.';
    if (problem === 'too_long') errors[field] = `Up to ${FIELD_LIMITS[field]} characters.`;
    if (problem === 'characters') errors[field] = 'Remove the special characters.';
  }
  if (!isDate(form.date)) errors.date = 'Enter a real date.';
  if (!isTime(form.time)) errors.time = 'Enter a time like 19:30.';
  const startsAt = localToInstant(form.date, form.time, timeZone);
  if (startsAt && timeChanged && startsAt.getTime() < Date.now() - 60 * 60 * 1000)
    errors.time = 'Choose a time from now on.';
  return errors;
}

export function MeetingEditor({ existing, handedOver = null }: Props) {
  const { space } = useTheme();
  const timeZone = existing?.time_zone ?? phoneTimeZone();
  const [original] = useState<MeetingForm | null>(() => (existing ? formOf(existing) : null));
  const [stage, setStage] = useState<'sentence' | 'form'>(existing ? 'form' : 'sentence');
  const [sentence, setSentence] = useState(handedOver ?? '');
  const [form, setForm] = useState<MeetingForm>(original ?? EMPTY_FORM);
  const [dateParts, setDateParts] = useState<DateParts>(partsOf(form.date));
  const [summaryCleared, setSummaryCleared] = useState(false);
  const [change, setChange] = useState('');
  const [busy, setBusy] = useState<'fill' | 'change' | 'save' | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});

  const take = (next: MeetingForm) => {
    setForm(next);
    setDateParts(partsOf(next.date));
    setSummaryCleared(false);
    setErrors({});
  };

  const ask = async (text: string, current: MeetingForm | null) => {
    setMessage(null);
    setBusy(current ? 'change' : 'fill');
    const result = await fillByAi(tidy(text), current, timeZone);
    setBusy(null);
    if (!result.ok) return setMessage(problemMessage(result.problem, 'ai'));
    if (result.value.outcome === 'refused') return setMessage('Metz can’t help with this meeting.');
    if (result.value.outcome === 'not_a_meeting' || !result.value.form)
      return setMessage('That doesn’t sound like a meetup. Say what, where and when.');
    take(result.value.form);
    setChange('');
    setStage('form');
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

  // The AI's summary would tell guests the old details: dropped on any hand edit (handEdit).
  const setField = (field: Exclude<keyof MeetingForm, 'summary'>, value: string) => {
    const edit = handEdit(form, field, value);
    setForm(edit.form);
    if (edit.summaryDropped) setSummaryCleared(true);
  };

  const post = async () => {
    setMessage(null);
    const timeChanged = !original || original.date !== form.date || original.time !== form.time;
    const found = checkForm(form, timeZone, timeChanged);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setBusy('save');
    const result = await saveMeeting(existing?.id ?? null, form, timeZone);
    setBusy(null);
    if (!result.ok) return setMessage(problemMessage(result.problem, 'save'));
    // The map point, found by the server from the address; the meeting is saved either way.
    const address = tidy(form.address);
    if (address && address !== (existing?.address ?? '')) void locateOnce(result.value, address);
    if (existing) router.back();
    else router.replace({ pathname: '/meeting/[id]', params: { id: result.value } });
  };

  if (stage === 'sentence') {
    return (
      <Screen
        back
        soft
        footer={
          <View style={{ gap: space.sm }}>
            <Button
              label="Fill it in"
              size="large"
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
                take(EMPTY_FORM);
                setStage('form');
              }}
            />
          </View>
        }
      >
        <Title display>New meeting</Title>
        <Body muted lead>
          Say it in one sentence. We fill in the rest, and you check it before posting.
        </Body>
        <Field
          label="Describe your meeting in one sentence"
          example="Dinner with friends at Sokolov 80, Holon, at 19:30. Bring 50 shekels."
          hint="Where, when, what to bring, any rules."
          card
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

  const field = (name: Exclude<TextField, 'summary'>, multiline = false) => (
    <View style={{ gap: space.xs }} key={name}>
      <Small aria-hidden>{LABELS[name]}</Small>
      <Field
        label={LABELS[name]}
        value={form[name]}
        onChangeText={(text) => setField(name, text)}
        error={errors[name]}
        maxLength={FIELD_LIMITS[name] + 20}
        multiline={multiline}
        autoCapitalize="sentences"
      />
    </View>
  );

  return (
    <Screen
      back={existing ? true : () => setStage('sentence')}
      footer={
        <Button
          label={existing ? 'Save changes' : 'Post meeting'}
          size="large"
          busy={busy === 'save'}
          disabled={busy !== null}
          onPress={post}
        />
      }
    >
      <Title>{existing ? 'Edit meeting' : 'Check your meeting'}</Title>
      <Body muted>Fix anything by hand, or change it with a sentence.</Body>
      {field('title')}
      <View style={{ gap: space.xs }}>
        <DateField
          value={dateParts}
          onChange={(parts) => {
            setDateParts(parts);
            setField('date', dateOf(parts));
          }}
          error={errors.date}
        />
      </View>
      <View style={{ gap: space.xs }}>
        <Small aria-hidden>Time</Small>
        <Field
          label="Time"
          example="19:30"
          value={form.time}
          onChangeText={(text) => setField('time', text)}
          error={errors.time}
          maxLength={5}
          keyboardType="numbers-and-punctuation"
        />
      </View>
      {field('place_name')}
      {field('address')}
      {field('description', true)}
      {field('notes', true)}
      <View style={{ gap: space.xs }}>
        <Small>Summary for guests, written by AI</Small>
        {form.summary ? (
          <>
            <Body>{form.summary}</Body>
            <Button
              label="Remove the summary"
              variant="quiet"
              disabled={busy !== null}
              onPress={() => {
                setForm((f) => ({ ...f, summary: '' }));
                setSummaryCleared(false);
              }}
            />
          </>
        ) : (
          <Small>
            {summaryCleared
              ? 'Removed because you changed the details. Change the meeting with a sentence to get a new one.'
              : 'None. Change the meeting with a sentence and the AI writes one.'}
          </Small>
        )}
      </View>
      <View style={{ gap: space.sm }}>
        <Small aria-hidden>Change it with a sentence</Small>
        <Field
          label="Change it with a sentence"
          example="Move it to 20:00 and add: bring a ball."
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
          onPress={() => ask(change, form)}
        />
      </View>
      {message ? <Message>{message}</Message> : null}
    </Screen>
  );
}
