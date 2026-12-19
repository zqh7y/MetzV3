// A white box to type in, with a soft edge and shadow. Its name is the placeholder for the eye and the
// label for screen readers;
// on a step screen the title above says what to type. A border in the main colour shows focus, a red
// one a problem, which is written under the box and read out. Password fields get "Show". A field of
// several lines (multiline) starts one line high and grows as the text does: on a phone by itself; on
// the web, where it is a box of a fixed number of rows, one row that the browser sizes to its text.
// From Gemini's drawings (the look's step 2, 18 December): a large field (New meeting's sentence box)
// has bigger words and room for a few lines from the start; a named field (Check your meeting) shows
// its name inside the box, small and in capitals, above what's typed, so the form reads at a glance.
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
  useWindowDimensions,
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
  /** Shown in grey inside the empty field instead of its name (which screen readers still say). */
  example?: string;
  /** A big box to write a sentence in: New meeting's. */
  large?: boolean;
  /**
   * Shows the name inside the box, above what's typed, in place of the placeholder (which is then
   * only the example, if any): Check your meeting.
   */
  named?: boolean;
  /** A hint of grey while empty, so the example never looks typed in (Check your meeting). */
  tintEmpty?: boolean;
  password?: boolean;
  ref?: Ref<TextInputInstance>;
};

export function Field({
  label,
  error,
  hint,
  example,
  large = false,
  named = false,
  tintEmpty = false,
  password = false,
  onFocus,
  onBlur,
  ref,
  ...input
}: Props) {
  const { color, radius, shadow, space, type } = useTheme();
  // The name grows with the phone's text size, and so does the room left for it.
  const { fontScale } = useWindowDimensions();
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState(false);

  return (
    <View style={{ gap: space.sm }}>
      <View
        style={[
          styles.box,
          {
            minHeight: large ? LARGE_HEIGHT : controlHeight,
            borderRadius: radius.md,
            backgroundColor: tintEmpty && !focused && !input.value ? color.fieldEmpty : color.field,
            borderColor: error ? color.danger : focused ? color.focus : color.fieldEdge,
          },
          shadow.field,
          (large || named) && styles.stretch,
        ]}
      >
        {named ? (
          // Over the top of the box: a tap on it reaches the box under it.
          <Text
            aria-hidden
            numberOfLines={1}
            style={[
              type.fieldName,
              styles.name,
              { color: color.textMuted, top: space.md, left: space.md, right: space.md },
            ]}
          >
            {label}
          </Text>
        ) : null}
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          aria-invalid={Boolean(error)}
          placeholder={example ?? (named ? undefined : label)}
          placeholderTextColor={color.placeholder}
          selectionColor={color.accent}
          cursorColor={color.focus}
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
            large ? type.entry : named ? type.labelLarge : type.body,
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
            // A large field starts its text at the top left, like a page, lg in from every edge.
            large && [styles.stretch, { paddingHorizontal: space.lg, paddingVertical: space.lg }],
            // A named field leaves room above what's typed for its name, xs under it.
            named && [
              styles.stretch,
              {
                paddingTop: space.md + type.fieldName.lineHeight * fontScale + space.xs,
                paddingBottom: space.md,
              },
            ],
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

// A large field is at least 160 high (on the base of 4): four or five lines of a sentence.
const LARGE_HEIGHT = 160;

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5 },
  stretch: { alignItems: 'stretch', alignSelf: 'stretch' },
  name: { position: 'absolute', pointerEvents: 'none' },
  // minWidth 0: on the web an input won't shrink below its own default width, which pushed "Show"
  // out of the box. A solid outline 0 wide: the box's own border shows focus, not the browser's ring.
  input: { flex: 1, minWidth: 0, alignSelf: 'stretch', outlineStyle: 'solid', outlineWidth: 0 },
  show: { alignSelf: 'stretch', justifyContent: 'center' },
});
