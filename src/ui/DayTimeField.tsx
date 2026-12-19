// A meeting's day and time, in Gemini's "Clear Sections" (the owner's pick of 19 December): three white
// boxes in a row, Day, Month and Time, each with its name in small grey words above it and its number in
// the middle; under them, quick days to pick with one tap (Today, Tomorrow, the weekend), the chosen one
// filled with the main colour. The day written out ("Sunday 20 December") sits in the card's top
// corner (Check your meeting), not here. No year (the owner's ask of 18 December): the screen takes the
// next time that day comes. The time is typed as digits on the number pad and the colon comes by itself
// ("1930" reads "19:30"). The quick days go two to a row where four don't fit with their names whole.
// Works the same everywhere and needs no extra package.
// It was one box for the day and month split by a line, then the time, with the names inside the
// boxes (the owner's drawing of 18 December), until his pick of Gemini's direction 1.
import { useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputInstance,
  useWindowDimensions,
  View,
} from 'react-native';

import { digitsOnly, typedTime } from './digits';
import { controlHeight, useTheme } from './theme';

export type DayTime = { day: string; month: string; time: string };

type Props = {
  value: DayTime;
  onChange: (value: DayTime) => void;
  /** Days to pick with one tap: a name, and the day and month it stands for. */
  quick: { label: string; day: string; month: string }[];
  /** The problem with the day (shown under the boxes). */
  error?: string | null;
  /** The problem with the time. */
  timeError?: string | null;
};

type Part = keyof DayTime;

/** "5" and "05" are the same day; an empty box is no day at all. */
const sameNumber = (typed: string, quick: string) =>
  typed !== '' && Number(typed) === Number(quick);

/**
 * How wide a quick day must be for its name to fit at the phone's usual text size: "Tomorrow", the
 * longest, is 59 wide in the badge style, plus 4 on each side, the edge and a little room. Narrower (a
 * 320 or 360-wide phone, or a bigger text size), they go two to a row.
 */
const QUICK_MIN = 72;

const NAMES: Record<Part, string> = { day: 'Day', month: 'Month', time: 'Time' };
const EXAMPLES: Record<Part, string> = { day: 'DD', month: 'MM', time: 'HH:MM' };

export function DayTimeField({ value, onChange, quick, error, timeError }: Props) {
  const { color, radius, shadow, space, type } = useTheme();
  const refs = {
    day: useRef<TextInputInstance>(null),
    month: useRef<TextInputInstance>(null),
    time: useRef<TextInputInstance>(null),
  };
  const [focused, setFocused] = useState<Part | null>(null);
  const problem = error ?? timeError ?? null;
  // How many quick days go in a row: all of them where each gets room for its name, else two.
  const { fontScale } = useWindowDimensions();
  const [quickWidth, setQuickWidth] = useState(0);
  const perRow =
    quickWidth === 0 ||
    (quickWidth - space.sm * (quick.length - 1)) / quick.length >= QUICK_MIN * fontScale
      ? quick.length
      : 2;
  const quickRows: (typeof quick)[] = [];
  for (let i = 0; i < quick.length; i += perRow) quickRows.push(quick.slice(i, i + perRow));

  // One part: its name over a white box with the number typed in.
  const box = (part: Part, next?: Part) => {
    const wrong = part === 'time' ? Boolean(timeError) : Boolean(error);
    const empty = value[part] === '' && focused !== part;
    return (
      <View style={[styles.grow, { gap: space.xs }]}>
        <Text aria-hidden style={[type.small, { color: color.textMuted }]}>
          {NAMES[part]}
        </Text>
        <TextInput
          ref={refs[part]}
          value={value[part]}
          onChangeText={(text) => {
            const typed = part === 'time' ? typedTime(text) : digitsOnly(text, 2);
            onChange({ ...value, [part]: typed });
            if (next && typed.length === 2) refs[next].current?.focus();
          }}
          accessibilityLabel={part === 'time' ? 'Time' : `Date: ${NAMES[part].toLowerCase()}`}
          aria-invalid={wrong}
          placeholder={EXAMPLES[part]}
          placeholderTextColor={color.placeholder}
          selectionColor={color.accent}
          cursorColor={color.focus}
          keyboardType="number-pad"
          inputMode="numeric"
          maxLength={part === 'time' ? 5 : 2}
          autoComplete="off"
          onFocus={() => setFocused(part)}
          onBlur={() => setFocused((now) => (now === part ? null : now))}
          style={[
            type.label,
            styles.input,
            {
              minHeight: controlHeight,
              borderRadius: radius.md,
              color: color.text,
              backgroundColor: empty ? color.fieldEmpty : color.field,
              borderColor: wrong ? color.danger : focused === part ? color.focus : color.fieldEdge,
            },
            shadow.field,
          ]}
        />
      </View>
    );
  };

  return (
    <View style={{ gap: space.sm }}>
      <View role="group" aria-label="Date and time" style={[styles.row, { gap: space.sm }]}>
        {box('day', 'month')}
        {box('month', 'time')}
        {box('time')}
      </View>
      <View
        role="radiogroup"
        aria-label="Quick days"
        onLayout={(e) => setQuickWidth(e.nativeEvent.layout.width)}
        style={{ gap: space.sm }}
      >
        {quickRows.map((row) => (
          <View key={row.map((q) => q.label).join()} style={[styles.row, { gap: space.sm }]}>
            {row.map((q) => {
              const chosen = sameNumber(value.day, q.day) && sameNumber(value.month, q.month);
              return (
                <Pressable
                  key={q.label}
                  role="radio"
                  aria-checked={chosen}
                  accessibilityLabel={`Date: ${q.label}`}
                  onPress={() => {
                    onChange({ ...value, day: q.day, month: q.month });
                    if (!value.time) refs.time.current?.focus();
                  }}
                  style={({ pressed }) => [
                    styles.grow,
                    styles.quick,
                    {
                      minHeight: controlHeight,
                      borderRadius: radius.md,
                      paddingHorizontal: space.xs,
                      backgroundColor: chosen
                        ? color.accent
                        : pressed
                          ? color.surfacePressed
                          : color.field,
                      borderColor: chosen ? color.accent : color.fieldEdge,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[type.badge, { color: chosen ? color.onAccent : color.text }]}
                  >
                    {q.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      {problem ? (
        <Text role="alert" aria-live="polite" style={[type.small, { color: color.danger }]}>
          {problem}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  // Each box and each quick day as wide as the others.
  grow: { flex: 1, minWidth: 0 },
  input: { textAlign: 'center', borderWidth: 1, outlineStyle: 'solid', outlineWidth: 0 },
  quick: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
});
