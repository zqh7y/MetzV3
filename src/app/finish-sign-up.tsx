// Signing up, the last step: the database makes the account after checking the age, the terms and
// the name again. Straight after the email code, it uses what the sign-up steps were told (kept in
// memory only) and asks nothing. After a Google sign-in, or if the app closed in between, it asks for
// them here, laid out like the sign-up's About you (Gemini's "Structured Flow", the owner's pick of 19
// December). The
// form starts again for each person signed in (on the web, another tab can sign someone else in while
// it is open). Once the account is made, the screens move on by themselves: no welcome page (the
// owner's ask of 19 December: after the code comes only the interests step).
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { birthDateRefusedUntil } from '@/features/account/age-refusal';
import type { AccountError } from '@/features/account/api';
import { useAccount } from '@/features/account/AccountProvider';
import {
  accountErrorText,
  birthDateText,
  displayNameText,
  termsText,
} from '@/features/account/messages';
import {
  type CalendarDate,
  checkBirthDate,
  checkDisplayName,
  formatDate,
} from '@/features/account/rules';
import { draftFor } from '@/features/account/sign-up-draft';
import { NotYet } from '@/features/account/NotYet';
import { birthDateOf, type DateParts, useRefusal } from '@/features/account/use-refusal';
import { openLegalPage } from '@/features/legal/open';
import {
  Body,
  BoxName,
  Button,
  Checkbox,
  DateField,
  Field,
  Loading,
  Message,
  Screen,
  Small,
  TextLink,
  Title,
  useTheme,
} from '@/ui';

type Problems = Partial<Record<'name' | 'birth' | 'terms', string>>;

export default function FinishSignUp() {
  const { state } = useAccount();
  return <FinishSignUpForm key={state.status === 'needs-account' ? state.userId : ''} />;
}

function FinishSignUpForm() {
  const { api, draft, refresh, state } = useAccount();
  const { space } = useTheme();
  const refusal = useRefusal();
  const email = state.status === 'needs-account' ? state.email : '';
  // The draft counts only straight after this sign-up's code confirmed the email it was typed for,
  // and only while the session is still that email's (on the web, another tab can sign someone else
  // in while this screen stays open).
  const [confirmed] = useState(() => draft.confirmedFor(email));
  const typed = draftFor(confirmed, email);
  const [name, setName] = useState('');
  const [birth, setBirth] = useState<DateParts>({ day: '', month: '', year: '' });
  const [accepted, setAccepted] = useState(false);
  const [problems, setProblems] = useState<Problems>({});
  const [failure, setFailure] = useState<AccountError | null>(null);
  const [busy, setBusy] = useState(false);
  // Whether the account is made: "Setting up your account…" shows until it is loaded.
  const [made, setMade] = useState(false);
  // The account was made but didn't load afterwards (rare): "Try again" loads it again.
  const [notLoaded, setNotLoaded] = useState(false);
  const started = useRef(false);

  // Loads the new account; once it is there, the screens move on and this one goes away. Still here
  // afterwards means it didn't load yet.
  const load = async () => {
    setBusy(true);
    await refresh();
    setBusy(false);
    setNotLoaded(true);
  };

  const create = async (birthDate: CalendarDate, displayName: string) => {
    setFailure(null);
    setBusy(true);
    // Only for the email this screen shows (the database itself only knows who the session is).
    const result = await api.createAccount(formatDate(birthDate), displayName, email);
    if (result.ok) {
      draft.clear();
      // Loads the account, and the screens move on by themselves (to the interests step).
      setMade(true);
      void load();
      return;
    }
    if (result.error === 'too-young') {
      // The database deleted the sign-up and the app forgot the session: the screens go back to
      // the start, which shows the refusal this phone now remembers.
      draft.clear();
      await refusal.refuse(birthDate);
      return;
    }
    setBusy(false);
    setFailure(result.error);
  };

  // This phone remembers that someone under 16 was refused, and someone has an unfinished sign-up
  // here (after a Google sign-in, say): the database refuses it with the remembered date of birth,
  // deleting it and its records at once, and the screens go back to the start. Once.
  const refused = useRef(false);
  const unfinished = state.status === 'needs-account';
  useEffect(() => {
    if (!refusal.until || !unfinished || refused.current) return;
    refused.current = true;
    void api.refuseSignUp(formatDate(birthDateRefusedUntil(refusal.until)));
  }, [api, refusal.until, unfinished]);

  // Straight after the code: make the account with what was typed, once.
  useEffect(() => {
    if (!typed || started.current || !refusal.checked || refusal.until) return;
    started.current = true;
    void create(typed.birthDate, typed.displayName);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, when the refusal is known
  }, [typed, refusal.checked, refusal.until]);

  const logOut = async () => {
    setBusy(true);
    draft.clear();
    const result = await api.signOut();
    if (!result.ok) {
      setBusy(false);
      setFailure(result.error);
    }
  };

  if (made && notLoaded) {
    return (
      <Screen footer={<Button label="Try again" busy={busy} onPress={() => void load()} />}>
        <View style={{ gap: space.sm }}>
          <Title>Almost there</Title>
          <Body muted>Your account is made, but it didn’t load yet.</Body>
        </View>
        <Button label="Log out" variant="quiet" onPress={() => void logOut()} />
      </Screen>
    );
  }

  if (made) return <Loading words="Setting up your account…" />;

  if (!refusal.checked) return <Loading />;

  // This phone remembers that someone under 16 was refused: no account, whatever email is used.
  if (refusal.until) {
    return (
      <Screen centered>
        <NotYet until={refusal.until}>
          <View style={{ alignSelf: 'stretch' }}>
            <Button label="Log out" variant="secondary" busy={busy} onPress={() => void logOut()} />
          </View>
        </NotYet>
      </Screen>
    );
  }

  if (typed && (busy || !failure)) return <Loading words="Setting up your account…" />;

  const dateEmpty = birth.day === '' || birth.month === '' || birth.year === '';

  const submit = async () => {
    const checkedName = checkDisplayName(name);
    const checkedBirth = checkBirthDate(birth);
    // The age is for the database to decide here: the email is confirmed, so the login exists, and
    // the database deletes it and its records at once when it refuses (the phone's own clock could
    // also be wrong). The other problems are shown first.
    const tooYoung = !checkedBirth.ok && checkedBirth.problem === 'too-young';
    setProblems({
      name: checkedName.ok ? undefined : displayNameText[checkedName.problem],
      birth: checkedBirth.ok || tooYoung ? undefined : birthDateText[checkedBirth.problem],
      terms: accepted ? undefined : termsText,
    });
    if (!checkedName.ok || !(checkedBirth.ok || tooYoung) || !accepted) return;
    await create(birthDateOf(birth), checkedName.name);
  };

  // After the code, the account couldn't be made with what was typed: only "Try again".
  if (typed) {
    return (
      <Screen
        footer={
          <Button
            label="Try again"
            busy={busy}
            onPress={() => void create(typed.birthDate, typed.displayName)}
          />
        }
      >
        <View style={{ gap: space.sm }}>
          <Title>Almost there</Title>
          <Body muted>{email} is confirmed, but we couldn’t make your account yet.</Body>
        </View>
        {failure ? <Message>{accountErrorText[failure]}</Message> : null}
        <Button label="Log out" variant="quiet" onPress={() => void logOut()} />
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <Button
          label="Finish"
          busy={busy}
          disabled={name.trim() === '' || dateEmpty}
          onPress={() => void submit()}
        />
      }
    >
      <View style={{ gap: space.sm }}>
        <Title>Finish signing up</Title>
        <Body muted>{email}</Body>
      </View>
      <View style={{ gap: space.md }}>
        <View style={{ gap: space.sm }}>
          <BoxName>Name</BoxName>
          <Field
            label="Your name"
            example="e.g. Dana Levi"
            value={name}
            onChangeText={(text) => {
              setName(text);
              if (problems.name) setProblems((now) => ({ ...now, name: undefined }));
            }}
            error={problems.name}
            hint="Shown to anyone with your meeting’s link."
            autoComplete="name"
            textContentType="name"
            autoCapitalize="words"
            returnKeyType="done"
            onSubmitEditing={() => void submit()}
          />
        </View>
        <View style={{ gap: space.sm }}>
          <BoxName>Birthday</BoxName>
          <DateField
            value={birth}
            onChange={(value) => {
              setBirth(value);
              if (problems.birth) setProblems((now) => ({ ...now, birth: undefined }));
            }}
            error={problems.birth}
          />
          <Small>Used only to check your age. Never stored or shown.</Small>
        </View>
      </View>
      <View style={{ gap: space.md }}>
        <Checkbox
          checked={accepted}
          onChange={(value) => {
            setAccepted(value);
            if (value) setProblems((now) => ({ ...now, terms: undefined }));
          }}
          accessibilityLabel="I agree to the Terms of Use and the Community Guidelines"
          error={problems.terms}
        >
          <Body>
            I agree to the <TextLink onPress={() => openLegalPage('terms')}>Terms of Use</TextLink>{' '}
            and the{' '}
            <TextLink onPress={() => openLegalPage('guidelines')}>Community Guidelines</TextLink>.
          </Body>
        </Checkbox>
        <Small>
          Read our <TextLink onPress={() => openLegalPage('privacy')}>Privacy Policy</TextLink>.
        </Small>
      </View>
      {failure ? <Message>{accountErrorText[failure]}</Message> : null}
      <Button label="Log out" variant="quiet" onPress={() => void logOut()} />
    </Screen>
  );
}
