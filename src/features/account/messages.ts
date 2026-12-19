// The words the account screens show for each problem. Kept in one place so the Hebrew version
// (phase 7) is one file to translate. Nothing here repeats what the server said: its messages can
// contain the email, and some would tell a stranger whether an email has an account.
import type { AccountError } from './api';
import {
  type BirthDateProblem,
  CODE_LENGTH,
  DISPLAY_NAME_MAX,
  type DisplayNameProblem,
  MINIMUM_AGE,
  PASSWORD_MIN,
  type PasswordProblem,
} from './rules';

export const accountErrorText: Record<AccountError, string> = {
  'wrong-email-or-password': 'That email and password don’t match an account.',
  'email-not-confirmed': 'Confirm your email first: we sent you a code.',
  'weak-password': `Choose a stronger password: at least ${PASSWORD_MIN} characters, with letters and digits, and not a common one.`,
  'same-password': 'That’s already your password. Choose a new one.',
  'wrong-or-expired-code':
    'That code is wrong or has expired. Check the newest email, or send a new code.',
  'too-many-tries': 'Too many tries. Wait a few minutes, then try again.',
  'too-young': `You need to be ${MINIMUM_AGE} or older to make a Metz account.`,
  'impossible-birth-date': 'Check your date of birth.',
  'terms-out-of-date':
    'The terms have changed. Close the app, open it again, and accept the new terms.',
  'invalid-name': 'Choose another name.',
  'invalid-interests': 'Choose from the list, then try again.',
  'account-exists': 'You already have an account.',
  'confirm-password-first': 'For your safety, sign in again first.',
  'signed-out': 'You’ve been signed out. Sign in again.',
  offline: 'No connection. Check your internet and try again.',
  'google-cancelled': '',
  'google-unavailable':
    'Signing in with Google isn’t available on this phone. Use your email instead.',
  'google-failed': 'Signing in with Google didn’t work. Try again, or use your email.',
  'google-account':
    'This email’s account was made with Google, so it has no password. Use “Continue with Google” instead.',
  'different-google-account':
    'That’s a different Google account. Choose the one you use to sign in to Metz.',
  'google-email-has-account':
    'This email already has a Metz account. Log in with your email and password instead.',
  unknown: 'Something went wrong. Try again in a moment.',
};

export const birthDateText: Record<BirthDateProblem, string> = {
  missing: 'Enter your date of birth.',
  'not-a-date': 'That isn’t a real date.',
  impossible: 'Check the year.',
  'too-young': `You need to be ${MINIMUM_AGE} or older to make a Metz account.`,
};

export const displayNameText: Record<DisplayNameProblem, string> = {
  missing: 'Enter a name.',
  'too-long': `Keep it to ${DISPLAY_NAME_MAX} characters.`,
  'hidden-characters': 'Use only characters people can see.',
  'misplaced-marks': 'Too many accents in a row.',
};

export const passwordText: Record<PasswordProblem, string> = {
  'too-short': `At least ${PASSWORD_MIN} characters.`,
  'too-long': 'That’s too long. Choose a shorter password.',
  'needs-letter-and-digit': 'Use letters and digits.',
};

export const emailText = 'Enter your email, like name@example.com.';

export const codeText = `Enter the ${CODE_LENGTH}-digit code from the email.`;

export const termsText = 'Accept the terms to make an account.';
