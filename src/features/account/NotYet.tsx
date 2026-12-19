// "Not yet": this phone remembers that someone under 16 was refused (age-refusal.ts). A clock on a
// soft grey circle, the words, and one way on below them. From Gemini's "Structured Flow" (the owner's
// pick of 19 December), with the date the account can be made in place of its general words. Shown by
// the sign-up's first screen and by "Finish signing up".
import { Image } from 'expo-image';
import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Body, Title, useTheme } from '@/ui';

import type { CalendarDate } from './rules';
import { dateInWords } from './use-refusal';

const clock = require('../../../assets/images/icons/clock.svg');

/** The circle and the clock in it. */
const CIRCLE = 64;
const ICON = 28;

export function NotYet({ until, children }: { until: CalendarDate; children?: ReactNode }) {
  const { color, space } = useTheme();
  return (
    <View style={[styles.column, { gap: space.lg }]}>
      <View style={[styles.circle, { backgroundColor: color.canvas, borderColor: color.surface }]}>
        <Image source={clock} style={styles.icon} accessibilityElementsHidden aria-hidden />
      </View>
      <View style={{ gap: space.sm }}>
        <Title center>Not yet</Title>
        <Body muted center>
          Metz is for people 16 and over. You can make an account from {dateInWords(until)}.
          Meetings shared with you open without one.
        </Body>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  column: { alignItems: 'center' },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { width: ICON, height: ICON },
});
