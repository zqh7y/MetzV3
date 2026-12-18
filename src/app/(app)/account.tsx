// The account: the name (editable), the email, the legal pages, logging out, and deleting the
// account for good, which asks the person to prove it's them again: the password, or Google for an
// account made with Google (the database deletes only within 5 minutes of either sign-in).
import { useState } from 'react';
import { View } from 'react-native';

import type { AccountError } from '@/features/account/api';
import { useAccount } from '@/features/account/AccountProvider';
import { accountErrorText, displayNameText } from '@/features/account/messages';
import { checkDisplayName } from '@/features/account/rules';
import { openLegalPage } from '@/features/legal/open';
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
  Title,
  useTheme,
} from '@/ui';

export default function Account() {
  const { api, refresh, state } = useAccount();
  const { space } = useTheme();
  const ready = state.status === 'ready' ? state : null;
  const [name, setName] = useState(ready?.account.displayName ?? '');
  const [nameProblem, setNameProblem] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<AccountError | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');
  const [deleteFailure, setDeleteFailure] = useState<AccountError | 'no-password' | null>(null);
  const [busyDeleting, setBusyDeleting] = useState(false);
  const [retrying, setRetrying] = useState(false);

  if (state.status !== 'ready' && state.status !== 'unavailable') return <Screen>{null}</Screen>;

  const logOut = async () => {
    setFailure(null);
    setLoggingOut(true);
    const result = await api.signOut();
    // On success the screens go back to the start by themselves.
    if (!result.ok) {
      setLoggingOut(false);
      setFailure(result.error);
    }
  };

  if (state.status === 'unavailable') {
    return (
      <Screen centered>
        <Title center>Your account</Title>
        <Message>{accountErrorText.offline}</Message>
        <Button
          label="Try again"
          busy={retrying}
          onPress={async () => {
            setRetrying(true);
            await refresh();
            setRetrying(false);
          }}
        />
        <Button label="Log out" variant="secondary" busy={loggingOut} onPress={logOut} />
        {failure ? <Message>{accountErrorText[failure]}</Message> : null}
      </Screen>
    );
  }

  const current = state.account.displayName;
  const changed = name.trim() !== current;

  const rename = async () => {
    setSaved(false);
    setFailure(null);
    const checked = checkDisplayName(name);
    setNameProblem(checked.ok ? null : displayNameText[checked.problem]);
    if (!checked.ok) return;
    setSaving(true);
    const result = await api.renameAccount(state.userId, checked.name);
    if (result.ok) await refresh();
    setSaving(false);
    if (result.ok) {
      setName(checked.name);
      setSaved(true);
    } else setFailure(result.error);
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

  return (
    <Screen>
      <View style={{ gap: space.sm }}>
        <Title>Your account</Title>
        <Body muted>{state.email}</Body>
      </View>
      <View style={{ gap: space.md }}>
        <Field
          label="Your name"
          hint="Shown to anyone with your meeting’s link."
          value={name}
          onChangeText={(text) => {
            setName(text);
            setSaved(false);
          }}
          error={nameProblem}
          autoComplete="name"
          autoCapitalize="words"
          returnKeyType="done"
          onSubmitEditing={changed ? rename : undefined}
        />
        {saved ? <Message tone="info">Saved.</Message> : null}
        {failure ? <Message>{accountErrorText[failure]}</Message> : null}
        <Button
          label="Save name"
          variant="secondary"
          busy={saving}
          disabled={!changed}
          onPress={rename}
        />
      </View>

      <LinkList
        items={[
          { label: 'Terms of Use', onPress: () => openLegalPage('terms') },
          { label: 'Privacy Policy', onPress: () => openLegalPage('privacy') },
          { label: 'Community Guidelines', onPress: () => openLegalPage('guidelines') },
        ]}
      />

      <Button label="Log out" variant="secondary" busy={loggingOut} onPress={logOut} />

      {deleting ? (
        <View style={{ gap: space.lg }}>
          <Heading>Delete your account?</Heading>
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
              autoComplete="current-password"
              textContentType="password"
              autoCapitalize="none"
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
              This account signs in with Google, which this version of Metz can’t open. Delete it
              from the Metz app on your phone, or ask us by email (below).
            </Message>
          ) : null}
          {deleteFailure &&
          deleteFailure !== 'no-password' &&
          deleteFailure !== 'wrong-email-or-password' ? (
            <Message>{accountErrorText[deleteFailure]}</Message>
          ) : null}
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
            variant="quiet"
            onPress={() => {
              setDeleting(false);
              setPassword('');
              setDeleteFailure(null);
            }}
          />
        </View>
      ) : (
        <Button
          label="Delete my account"
          variant="quiet"
          onPress={() => setDeleting(true)}
          accessibilityHint={
            withPassword
              ? 'Asks for your password before deleting anything'
              : 'Asks you to confirm with Google before deleting anything'
          }
        />
      )}
      <Small>
        You can also ask us to delete it by email: see{' '}
        <TextLink onPress={() => openLegalPage('delete-account')}>
          how to delete your account
        </TextLink>
        .
      </Small>
    </Screen>
  );
}
