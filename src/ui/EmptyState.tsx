// What a list shows while it has nothing in it: a grey card with a small drawing, a few words in the
// middle and a short line under them ("No meetings yet").
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { useTheme } from './theme';

type Props = {
  /** A small drawing above the words, only decoration (CalendarMark). */
  mark: ReactNode;
  title: string;
  words: string;
};

export function EmptyState({ mark, title, words }: Props) {
  const { color, radius, space, type } = useTheme();
  return (
    <View
      style={{
        borderRadius: radius.md,
        backgroundColor: color.surface,
        paddingVertical: space.xxl,
        paddingHorizontal: space.lg,
        alignItems: 'center',
        gap: space.md,
      }}
    >
      <View aria-hidden>{mark}</View>
      <View style={{ alignItems: 'center', gap: space.xs }}>
        <Text style={[type.label, { color: color.text, textAlign: 'center' }]}>{title}</Text>
        <Text style={[type.small, { color: color.textMuted, textAlign: 'center' }]}>{words}</Text>
      </View>
    </View>
  );
}
