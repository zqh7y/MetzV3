// A grey box to type in. Its name is the placeholder for the eye and the label for screen readers;
// on a step screen the title above says what to type. A border in the main colour shows focus, a red
// one a problem, which is written under the box and read out. Password fields get "Show". A field of
// several lines (multiline) starts one line high and grows as the text does: on a phone by itself; on
// the web, where it is a box of a fixed number of rows, one row that the browser sizes to its text.
import { type Ref, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputInstance,
  type TextInputProps,
  type TextStyle,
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
          style={[
            type.body,
            styles.input,
            { color: color.text, paddingHorizontal: space.md },
            // Several lines: sm above and below, centred while it is one line, so the box stays 44
            // high and the first line sits where a one-line field's text does; then it grows.
            input.multiline && {
              paddingVertical: space.sm,
              alignSelf: 'center',
              textAlignVertical: 'top',
            },
            input.multiline && Platform.OS === 'web' && growsOnWeb,
          ]}
          rows={input.multiline && Platform.OS === 'web' ? 1 : undefined}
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

// CSS field-sizing: the browser sizes the box to its text (Chrome, Edge and Safari; elsewhere it stays
// one row and scrolls). Not in React Native's style types, so written as a cast.
const growsOnWeb = { fieldSizing: 'content' } as TextStyle;

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5 },
  // minWidth 0: on the web an input won't shrink below its own default width, which pushed "Show"
  // out of the box. A solid outline 0 wide: the box's own border shows focus, not the browser's ring.
  input: { flex: 1, minWidth: 0, alignSelf: 'stretch', outlineStyle: 'solid', outlineWidth: 0 },
  show: { alignSelf: 'stretch', justifyContent: 'center' },
});
