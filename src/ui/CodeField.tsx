// The emailed code: one white box per digit, over a single real text field, so pasting, the phone's
// "fill in the code" suggestion and screen readers all work as with any field.
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, type TextInputInstance, View } from 'react-native';

import { digitsOnly } from './digits';
import { controlHeight, useTheme } from './theme';

type Props = {
  length: number;
  value: string;
  onChange: (digits: string) => void;
  label: string;
  error?: string | null;
  autoFocus?: boolean;
};

export function CodeField({ length, value, onChange, label, error, autoFocus }: Props) {
  const { color, radius, shadow, space, type } = useTheme();
  const input = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);
  const active = Math.min(value.length, length - 1);

  return (
    <View style={{ gap: space.sm }}>
      <Pressable
        onPress={() => input.current?.focus()}
        style={[styles.row, { gap: space.sm }]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden
      >
        {Array.from({ length }, (_, i) => {
          const isActive = focused && i === active;
          return (
            <View
              key={i}
              style={[
                styles.cell,
                {
                  borderRadius: radius.md,
                  backgroundColor: color.field,
                  borderColor: error ? color.danger : isActive ? color.focus : color.fieldEdge,
                },
                shadow.field,
              ]}
            >
              {value[i] ? (
                <Text style={[type.code, { color: color.text }]}>{value[i]}</Text>
              ) : isActive ? (
                <View style={[styles.caret, { backgroundColor: color.focus }]} />
              ) : null}
            </View>
          );
        })}
      </Pressable>
      <TextInput
        ref={input}
        value={value}
        onChangeText={(text) => onChange(digitsOnly(text, length))}
        accessibilityLabel={label}
        accessibilityHint={`${length} digits`}
        aria-invalid={Boolean(error)}
        keyboardType="number-pad"
        inputMode="numeric"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={length}
        autoFocus={autoFocus}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        caretHidden
        style={styles.hidden}
      />
      {error ? (
        <Text role="alert" aria-live="polite" style={[type.small, { color: color.danger }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  cell: {
    flex: 1,
    maxWidth: controlHeight,
    height: controlHeight,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  caret: { width: 2, height: 20, borderRadius: 1 },
  // Still focusable and readable by screen readers, but drawn by the boxes above.
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0.01 },
});
