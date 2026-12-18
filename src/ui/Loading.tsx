// A screen that waits: a spinner in the main colour, and what is happening, in words.
import { ActivityIndicator, View } from 'react-native';

import { Screen } from './Screen';
import { Body } from './Text';
import { useTheme } from './theme';

export function Loading({ words }: { words?: string }) {
  const { color, space } = useTheme();
  return (
    <Screen centered>
      <View style={{ gap: space.lg, alignItems: 'center' }} role="status" aria-live="polite">
        <ActivityIndicator color={color.accent} size="large" />
        {words ? <Body muted>{words}</Body> : null}
      </View>
    </Screen>
  );
}
