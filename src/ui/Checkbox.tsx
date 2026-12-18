// A checkbox with its words beside it. The box is the target; the words can hold links.
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from './theme';

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** What the person agrees to. Can hold links. */
  children: ReactNode;
  /** The words a screen reader says, when the label holds links. */
  accessibilityLabel: string;
  error?: string | null;
};

export function Checkbox({ checked, onChange, children, accessibilityLabel, error }: Props) {
  const { color, radius, space, type } = useTheme();

  return (
    <View style={{ gap: space.sm }}>
      <View style={[styles.row, { gap: space.md }]}>
        <Pressable
          role="checkbox"
          aria-checked={checked}
          accessibilityLabel={accessibilityLabel}
          onPress={() => onChange(!checked)}
          hitSlop={12}
          style={[
            styles.box,
            {
              borderRadius: radius.sm,
              borderColor: error ? color.danger : checked ? color.accent : color.line,
              backgroundColor: checked ? color.accent : color.background,
            },
          ]}
        >
          {checked ? <View style={[styles.tick, { borderColor: color.onAccent }]} /> : null}
        </Pressable>
        <View style={styles.label}>{children}</View>
      </View>
      {error ? (
        <Text role="alert" aria-live="polite" style={[type.small, { color: color.danger }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  box: { width: 20, height: 20, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  // A tick drawn as the bottom and right edges of a narrow box, turned 45 degrees.
  tick: {
    width: 6,
    height: 10,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    transform: [{ rotate: '45deg' }],
    marginTop: -2,
  },
  label: { flex: 1 },
});
