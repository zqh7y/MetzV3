// What the meeting screens say when something doesn't work.
import type { Problem } from './api';

export function problemMessage(
  problem: Problem,
  doing: 'ai' | 'map' | 'save' | 'delete' | 'load',
): string {
  switch (problem) {
    case 'signed_out':
      return 'You were logged out. Log in again.';
    case 'no_account':
      return 'Finish signing up first.';
    case 'terms':
      return 'Our terms changed since you signed up. Accepting the new terms comes in an update soon.';
    case 'daily_limit':
      return doing === 'ai'
        ? 'You used the AI 10 times today. Type the details yourself, or try again tomorrow.'
        : doing === 'map'
          ? 'You used the map 20 times today. The address still works without the pin.'
          : 'You can make 5 meetings a day. Try again tomorrow.';
    case 'not_found':
      return 'This meeting doesn’t exist anymore.';
    case 'past':
      return 'This meeting is over, so it can’t be changed.';
    case 'details':
      return 'Check the details: something isn’t right.';
    case 'ai':
      return 'The AI couldn’t do it right now. Try again, or type the details yourself.';
    case 'map':
      return 'The map couldn’t find it right now. The address still works without the pin.';
    case 'network':
      return doing === 'load'
        ? 'Couldn’t load your meetings. Check your connection.'
        : 'Couldn’t reach Metz. Check your connection and try again.';
  }
}
