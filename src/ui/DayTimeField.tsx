// A meeting's day and time: two white boxes in a row, the date and the time, each part with its name
// inside like the form's other boxes. The day and the month share one box, split by a line down its
// middle (the owner's drawing of 18 December), and the whole box shows the focus or the problem; under
// them, quick days to pick with one tap (Today, Tomorrow, the
// weekend), and a line that says the day ("Friday 25 December"), so a wrong day is easy to see. No year
// (the owner's ask of 18 December): the screen takes the next time that day comes. The time is typed
// as digits on the number pad and the colon comes by itself ("1930" reads "19:30"). Works the same
// everywhere and needs no extra package.
import { useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  type TextInputInstance,
  useWindowDimensions,
  View,
} from 'react-native';

import { Chip } from './Chip';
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
  /** A short line under the boxes, when there is no problem: the meeting's day. */
  hint?: string | null;
};

type Part = keyof DayTime;

/** "5" and "05" are the same day; an empty box is no day at all. */
const sameNumber = (typed: string, quick: string) =>
  typed !== '' && Number(typed) === Number(quick);

const NAMES: Record<Part, string> = { day: 'Day', month: 'Month', time: 'Time' };
const EXAMPLES: Record<Part, string> = { day: 'DD', month: 'MM', time: '19:30' };

export function DayTimeField({ value, onChange, quick, error, timeError, hint }: Props) {
  // A name inside a box grows with the phone's text size, and so does the room left for it.
  const { fontScale } = useWindowDimensions();
  const { color, radius, shadow, space, type } = useTheme();
  const refs = {
    day: useRef<TextInputInstance>(null),
    month: useRef<TextInputInstance>(null),
    time: useRef<TextInputInstance>(null),
  };
  const [focused, setFocused] = useState<Part | null>(null);
  const problem = error ?? timeError ?? null;

  const dateWrong = Boolean(error);
  const dateFocused = focused === 'day' || focused === 'month';
  const edge = (wrong: boolean, isFocused: boolean) =>
    wrong ? color.danger : isFocused ? color.focus : color.fieldEdge;
  const frame = (wrong: boolean, isFocused: boolean) => [
    styles.frame,
    {
      borderRadius: radius.md,
      backgroundColor: color.field,
      borderColor: edge(wrong, isFocused),
    },
    shadow.field,
  ];

  // One part: its name over a number typed in. Framed, it draws its own white box (the time); else it
  // sits inside the date's shared box.
  const box = (part: Part, size: number, next?: Part, framed = false) => {
    const wrong = part === 'time' ? Boolean(timeError) : Boolean(error);
    return (
      <View style={[{ flex: size }, framed && frame(wrong, focused === part)]}>
        <Text
          style={[type.fieldName, styles.name, { top: space.md, color: color.textMuted }]}
          aria-hidden
        >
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
            type.labelLarge,
            styles.input,
            {
              minHeight: controlHeight,
              color: color.text,
              // The name inside the box, above the number: room for it, as in Field's named boxes.
              paddingTop: space.md + type.fieldName.lineHeight * fontScale + space.xs,
              paddingBottom: space.md,
            },
          ]}
        />
      </View>
    );
  };

  return (
    <View style={{ gap: space.sm }}>
      <View style={[styles.row, { gap: space.sm }]}>
        <View
          role="group"
          aria-label="Date"
          style={[styles.row, frame(dateWrong, dateFocused), { flex: 2 }]}
        >
          {box('day', 1, 'month')}
          <View
            style={[styles.split, { marginVertical: space.md, backgroundColor: color.fieldEdge }]}
          />
          {box('month', 1, 'time')}
        </View>
        {box('time', 1.4, undefined, true)}
      </View>
      <View
        role="radiogroup"
        aria-label="Quick days"
        style={[styles.row, styles.wrap, { gap: space.sm }]}
      >
        {quick.map((q) => (
          <Chip
            key={q.label}
            label={q.label}
            accessibilityLabel={`Date: ${q.label}`}
            selected={sameNumber(value.day, q.day) && sameNumber(value.month, q.month)}
            onPress={() => {
              onChange({ ...value, day: q.day, month: q.month });
              if (!value.time) refs.time.current?.focus();
            }}
          />
        ))}
      </View>
      {problem ? (
        <Text role="alert" aria-live="polite" style={[type.small, { color: color.danger }]}>
          {problem}
        </Text>
      ) : hint ? (
        <Text style={[type.small, { color: color.textMuted }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  wrap: { flexWrap: 'wrap' },
  input: { textAlign: 'center', outlineStyle: 'solid', outlineWidth: 0 },
  frame: { borderWidth: 1.5 },
  // The line between the day and the month, as thick as the box's edge.
  split: { width: 1.5, alignSelf: 'stretch' },
  // Over the top of its box, centred like the number: a tap on it reaches the box under it.
  name: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 1,
    textAlign: 'center',
    pointerEvents: 'none',
  },
});
