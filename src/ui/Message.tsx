// A message about the whole form: what went wrong (read out at once by screen readers), or what
// happened.
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from './theme';

type Props = { tone?: 'problem' | 'info'; children: string };

export function Message({ tone = 'problem', children }: Props) {
  const { color, radius, space, type } = useTheme();
  const problem = tone === 'problem';

  return (
    <View
      role={problem ? 'alert' : 'status'}
      aria-live={problem ? 'assertive' : 'polite'}
      style={[
        styles.box,
        {
          borderRadius: radius.md,
          paddingHorizontal: space.md,
          paddingVertical: space.sm,
          backgroundColor: problem ? color.dangerSurface : color.surface,
        },
      ]}
    >
      <Text style={[type.small, { color: problem ? color.danger : color.text }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row' },
});
