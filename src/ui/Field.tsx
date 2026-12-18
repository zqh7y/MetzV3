// A grey box to type in. Its name is the placeholder for the eye and the label for screen readers;
// on a step screen the title above says what to type. A border in the main colour shows focus, a red
// one a problem, which is written under the box and read out. Password fields get "Show".
import { type Ref, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputInstance,
  type TextInputProps,
  View,
} from 'react-native';

import { controlHeight, useTheme } from './theme';

type Props = Omit<TextInputProps, 'style' | 'placeholderTextColor' | 'placeholder'> & {
  /** The field's name: its placeholder and its label for screen readers. */
  label: string;
  /** The problem with what's typed, in words; nothing when it's fine. */
  error?: string | null;
  /** A short line under the field that helps before anything goes wrong. */
  hint?: string;
  password?: boolean;
  ref?: Ref<TextInputInstance>;
};

export function Field({
  label,
  error,
  hint,
  password = false,
  onFocus,
  onBlur,
  ref,
  ...input
}: Props) {
  const { color, radius, space, type } = useTheme();
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState(false);

  return (
    <View style={{ gap: space.sm }}>
      <View
        style={[
          styles.box,
          {
            minHeight: controlHeight,
            borderRadius: radius.md,
            backgroundColor: color.surface,
            borderColor: error ? color.danger : focused ? color.accent : color.surface,
          },
        ]}
      >
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          aria-invalid={Boolean(error)}
          placeholder={label}
          placeholderTextColor={color.placeholder}
          selectionColor={color.accent}
          cursorColor={color.accent}
          secureTextEntry={password && !shown}
          autoCorrect={false}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[type.body, styles.input, { color: color.text, paddingHorizontal: space.md }]}
          {...input}
        />
        {password ? (
          <Pressable
            role="button"
            accessibilityLabel={shown ? 'Hide password' : 'Show password'}
            onPress={() => setShown((now) => !now)}
            hitSlop={8}
            style={[styles.show, { paddingHorizontal: space.md }]}
          >
            <Text style={[type.label, { color: color.link }]}>{shown ? 'Hide' : 'Show'}</Text>
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text role="alert" aria-live="polite" style={[type.small, { color: color.danger }]}>
          {error}
        </Text>
      ) : hint ? (
        <Text style={[type.small, { color: color.textMuted }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5 },
  // minWidth 0: on the web an input won't shrink below its own default width, which pushed "Show"
  // out of the box. A solid outline 0 wide: the box's own border shows focus, not the browser's ring.
  input: { flex: 1, minWidth: 0, alignSelf: 'stretch', outlineStyle: 'solid', outlineWidth: 0 },
  show: { alignSelf: 'stretch', justifyContent: 'center' },
});
