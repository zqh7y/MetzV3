// A date typed as day, month and year: three white number boxes, each named above it, so day and
// month can't be mixed up whatever order a country writes them in. Works the same everywhere and
// needs no extra package. The date isn't checked here: the screen does that with the account rules.
import { type RefObject, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, type TextInputInstance, View } from 'react-native';

import type { DateParts } from '@/features/account/use-refusal';

import { digitsOnly } from './digits';
import { controlHeight, useTheme } from './theme';

type Props = {
  value: DateParts;
  onChange: (value: DateParts) => void;
  error?: string | null;
  autoFocus?: boolean;
};

export function DateField({ value, onChange, error, autoFocus }: Props) {
  const { color, radius, shadow, space, type } = useTheme();
  const month = useRef<TextInputInstance>(null);
  const year = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState<keyof DateParts | null>(null);

  const part = (
    name: keyof DateParts,
    label: string,
    placeholder: string,
    size: number,
    next?: RefObject<TextInputInstance | null>,
    ref?: RefObject<TextInputInstance | null>,
  ) => (
    <View style={{ flex: size, gap: space.xs }}>
      <Text style={[type.small, { color: color.textMuted }]} aria-hidden>
        {label}
      </Text>
      <TextInput
        ref={ref}
        value={value[name]}
        onChangeText={(text) => {
          const digits = digitsOnly(text, placeholder.length);
          onChange({ ...value, [name]: digits });
          if (digits.length === placeholder.length) next?.current?.focus();
        }}
        accessibilityLabel={`Date of birth: ${label.toLowerCase()}`}
        aria-invalid={Boolean(error)}
        placeholder={placeholder}
        placeholderTextColor={color.placeholder}
        selectionColor={color.accent}
        cursorColor={color.focus}
        keyboardType="number-pad"
        inputMode="numeric"
        maxLength={placeholder.length}
        autoFocus={autoFocus && name === 'day'}
        onFocus={() => setFocused(name)}
        onBlur={() => setFocused((now) => (now === name ? null : now))}
        autoComplete={
          name === 'day' ? 'birthdate-day' : name === 'month' ? 'birthdate-month' : 'birthdate-year'
        }
        style={[
          type.body,
          styles.input,
          {
            minHeight: controlHeight,
            borderRadius: radius.md,
            backgroundColor: color.field,
            borderColor: error ? color.danger : focused === name ? color.focus : color.fieldEdge,
            color: color.text,
          },
          shadow.field,
        ]}
      />
    </View>
  );

  return (
    <View style={{ gap: space.sm }}>
      <View style={[styles.row, { gap: space.sm }]}>
        {part('day', 'Day', 'DD', 1, month)}
        {part('month', 'Month', 'MM', 1, year, month)}
        {part('year', 'Year', 'YYYY', 1.6, undefined, year)}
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
  row: { flexDirection: 'row' },
  input: { borderWidth: 1.5, textAlign: 'center', outlineStyle: 'solid', outlineWidth: 0 },
});
