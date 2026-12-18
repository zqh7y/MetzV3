// The words in the grey band at the bottom of a start screen: a question and the way to the other
// screen, in the main colour.
import { Pressable, StyleSheet, Text } from 'react-native';

import { controlHeight, useTheme } from './theme';

type Props = { question: string; action: string; onPress: () => void };

export function BandLink({ question, action, onPress }: Props) {
  const { color, type } = useTheme();
  return (
    <Pressable
      role="link"
      accessibilityLabel={`${question} ${action}`}
      onPress={onPress}
      hitSlop={8}
      style={styles.target}
    >
      <Text style={[type.body, { color: color.text }]}>
        {question} <Text style={[type.label, { color: color.link }]}>{action}</Text>
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: { minHeight: controlHeight, justifyContent: 'center' },
});
