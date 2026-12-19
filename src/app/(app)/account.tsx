// The account, opened from "Hi, (name)" on the main screen, as a profile in Gemini's "Minimal Profile
// Ledger" (the owner's pick of 19 December): the initial, the name (the pencil makes it editable where
// it is, and turns into a tick that saves it), the email
// and since when they're a member, how many meetings are coming up and how many in the last 30 days,
// their interests (the ideas on the main screen come from them), the legal pages, logging out, and
// deleting the account for good. Deleting opens a sheet that asks the person to prove it's them again:
// the password, or Google for an account made with Google (the database deletes only within 5 minutes
// of either sign-in).
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import type { AccountError } from '@/features/account/api';
import { useAccount } from '@/features/account/AccountProvider';
import { AccountUnavailable } from '@/features/account/AccountUnavailable';
import { accountErrorText, displayNameText } from '@/features/account/messages';
import { initialOf, meetingCounts, memberSince } from '@/features/account/profile';
import {
  Avatar,
  Hairline,
  InterestsCard,
  MeetingNumbers,
  NameRow,
  Sheet,
} from '@/features/account/Profile';
import { checkDisplayName } from '@/features/account/rules';
import { openLegalPage } from '@/features/legal/open';
import { useMeetings } from '@/features/meetings/use-meetings';
import {
  Body,
  Button,
  Field,
  Heading,
  LinkList,
  Message,
  Screen,
  Small,
  TextLink,
  useTheme,
} from '@/ui';

export default function Account() {
  const { api, refresh, state } = useAccount();
  const { space, type } = useTheme();
  const ready = state.status === 'ready' ? state : null;
  const { meetings, problem: meetingsProblem } = useMeetings(ready !== null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(ready?.account.displayName ?? '');
  const [nameProblem, setNameProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [nameFailure, setNameFailure] = useState<AccountError | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logOutFailure, setLogOutFailure] = useState<AccountError | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');
  const [deleteFailure, setDeleteFailure] = useState<AccountError | 'no-password' | null>(null);
  const [busyDeleting, setBusyDeleting] = useState(false);

  if (state.status === 'unavailable') return <AccountUnavailable back />;
  if (state.status !== 'ready') return <Screen back>{null}</Screen>;

  const logOut = async () => {
    if (loggingOut) return;
    setLogOutFailure(null);
    setLoggingOut(true);
    const result = await api.signOut();
    // On success the screens go back to the start by themselves.
    if (!result.ok) {
      setLoggingOut(false);
      setLogOutFailure(result.error);
    }
  };

  const current = state.account.displayName;
  const changed = name.trim() !== current;

  const startEditing = () => {
    setName(current);
    setNameProblem(null);
    setNameFailure(null);
    setEditing(true);
  };

  const stopEditing = () => {
    setEditing(false);
    setName(current);
    setNameProblem(null);
    setNameFailure(null);
  };

  const rename = async () => {
    setNameFailure(null);
    const checked = checkDisplayName(name);
    setNameProblem(checked.ok ? null : displayNameText[checked.problem]);
    if (!checked.ok) return;
    setSaving(true);
    const result = await api.renameAccount(state.userId, checked.name);
    if (result.ok) await refresh();
    setSaving(false);
    if (result.ok) {
      setName(checked.name);
      setEditing(false);
    } else setNameFailure(result.error);
  };

  // How this account proves it's them: the way it was made. The database accepts the password for
  // an account made with an email (even one that also signs in with Google), and Google only for an
  // account made with Google. An account with no known way still gets the password field: the
  // database decides.
  const ways = state.signsInWith;
  const withPassword = ways.password || !ways.google;
  const withGoogle = !withPassword && api.hasGoogle;

  const remove = async (how: 'password' | 'google') => {
    setDeleteFailure(null);
    if (how === 'password' && password === '') {
      setDeleteFailure('no-password');
      return;
    }
    setBusyDeleting(true);
    const result =
      how === 'password' ? await api.deleteAccount(password) : await api.deleteAccountWithGoogle();
    // On success the screens go back to the start by themselves.
    if (!result.ok) {
      setBusyDeleting(false);
      // Closing Google's sheet is a choice: nothing to say.
      setDeleteFailure(result.error === 'google-cancelled' ? null : result.error);
    }
  };

  const keepAccount = () => {
    setDeleting(false);
    setPassword('');
    setDeleteFailure(null);
  };

  const since = memberSince(state.account.createdAt);
  const counts = meetings && !meetingsProblem ? meetingCounts(meetings) : null;

  return (
    <Screen back>
      <View style={{ gap: space.md }}>
        <Avatar initial={initialOf(current)} />
        <NameRow
          name={current}
          editing={editing}
          value={name}
          onChangeText={setName}
          onEdit={startEditing}
          // Unchanged, the tick only closes the box.
          onConfirm={changed ? rename : stopEditing}
          onCancel={stopEditing}
          busy={saving}
          problem={nameProblem}
        />
        {nameFailure ? <Message>{accountErrorText[nameFailure]}</Message> : null}
        <Body muted>{since ? `${state.email} · Member since ${since}` : state.email}</Body>
      </View>

      <View style={{ gap: space.md }}>
        <Hairline />
        <MeetingNumbers counts={counts} />
        <Hairline />
      </View>

      <InterestsCard interests={state.account.interests} onEdit={() => router.push('/interests')} />

      <View style={{ gap: space.md }}>
        <LinkList
          lined
          items={[
            { label: 'Terms of Use', onPress: () => openLegalPage('terms') },
            { label: 'Privacy Policy', onPress: () => openLegalPage('privacy') },
            { label: 'Community Guidelines', onPress: () => openLegalPage('guidelines') },
            {
              label: 'Log out',
              onPress: logOut,
              action: true,
              note: loggingOut ? 'Logging out…' : undefined,
            },
          ]}
        />
        {logOutFailure ? <Message>{accountErrorText[logOutFailure]}</Message> : null}
      </View>

      <Button
        label="Delete my account"
        variant="quietDanger"
        onPress={() => setDeleting(true)}
        accessibilityHint={
          withPassword
            ? 'Asks for your password before deleting anything'
            : 'Asks you to confirm with Google before deleting anything'
        }
      />

      <Sheet visible={deleting} onClose={keepAccount} busy={busyDeleting}>
        <Heading style={type.cardTitle}>Delete your account?</Heading>
        <Body muted>
          Your account and everything in it are deleted at once. This can’t be undone.
          {withPassword
            ? ' Enter your password to confirm it’s you.'
            : withGoogle
              ? ' Confirm with Google that it’s you.'
              : ''}
        </Body>
        {withPassword ? (
          <Field
            label="Password"
            password
            value={password}
            onChangeText={setPassword}
            autoFocus
            autoComplete="current-password"
            textContentType="password"
            autoCapitalize="none"
            returnKeyType="done"
            error={
              deleteFailure === 'no-password'
                ? 'Enter your password.'
                : deleteFailure === 'wrong-email-or-password'
                  ? 'That password isn’t right.'
                  : null
            }
          />
        ) : null}
        {!withPassword && !withGoogle ? (
          <Message tone="info">
            This account signs in with Google, which this version of Metz can’t open. Delete it from
            the Metz app on your phone, or ask us by email (below).
          </Message>
        ) : null}
        {deleteFailure &&
        deleteFailure !== 'no-password' &&
        deleteFailure !== 'wrong-email-or-password' ? (
          <Message>{accountErrorText[deleteFailure]}</Message>
        ) : null}
        <View style={{ gap: space.sm }}>
          {withPassword ? (
            <Button
              label="Delete my account"
              variant="danger"
              busy={busyDeleting}
              onPress={() => remove('password')}
            />
          ) : null}
          {withGoogle ? (
            <Button
              label="Confirm with Google and delete"
              variant="danger"
              busy={busyDeleting}
              onPress={() => remove('google')}
              accessibilityHint="Opens Google’s sign-in, then deletes your account"
            />
          ) : null}
          <Button
            label="Keep my account"
            variant="secondary"
            disabled={busyDeleting}
            onPress={keepAccount}
          />
        </View>
        <Small>
          You can also ask us to delete it by email: see{' '}
          <TextLink onPress={() => openLegalPage('delete-account')}>
            how to delete your account
          </TextLink>
          .
        </Small>
      </Sheet>
    </Screen>
  );
}
