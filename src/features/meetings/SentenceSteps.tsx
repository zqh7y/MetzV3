// The steps under New meeting's box for Metz AI (the owner's ask of 19 December: "suggestions and tips
// what to write ... what is missing ... step to step"), in Gemini's look that he chose the same day
// after the first version "looks ai generated": a list of four rows between thin grey lines, What,
// When, Where and Bring, each with a line icon (his ask: "use the icons for understanding"), its name,
// and on the right what the sentence already says. The open row's name is bigger, and under it are
// tiles that add their words to the sentence (or take them out again), "Custom" for words of the
// organiser's own (his ask: "custom option for each pick"), and a tip on what is missing. The app's
// colours (his ask): light grey tiles, a chosen one pale pink with a pink edge like the app's chips.
// The phone reads the sentence by itself (sentence-steps.ts): nothing is sent anywhere until the
// organiser taps "Fill it in". Back and Next, and "Fill it in" on the last step, are New meeting's
// footer (MeetingEditor).
import { Image } from 'expo-image';
import { type ReactElement, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Field, Small, useTheme } from '@/ui';
import { controlHeight } from '@/ui/theme';

import {
  type Choice,
  choicesFor,
  customChoice,
  hasChoice,
  isDone,
  partsOf,
  saidFor,
  type StepId,
  STEP_ICONS,
  STEPS,
  tipFor,
  toggleChoice,
} from './sentence-steps';

type Props = {
  sentence: string;
  onChange: (sentence: string) => void;
  step: StepId;
  onStep: (step: StepId) => void;
  /** Today where the meeting is (YYYY-MM-DD): When's days count from it. */
  today: string;
};

/** Each step's line icon, and Custom's (Lucide's, assets/images/icons/LICENSE-lucide.txt). */
const ICONS: Record<(typeof STEP_ICONS)[keyof typeof STEP_ICONS], number> = {
  'party-popper': require('../../../assets/images/icons/party-popper.svg'),
  'calendar-clock': require('../../../assets/images/icons/calendar-clock.svg'),
  'map-pin': require('../../../assets/images/icons/map-pin.svg'),
  backpack: require('../../../assets/images/icons/backpack.svg'),
  pencil: require('../../../assets/images/icons/pencil.svg'),
};

/** What each step's tiles are, for screen readers. */
const GROUP: Record<StepId, string> = {
  what: 'Plans',
  when: 'Times',
  where: 'Places',
  bring: 'Things to bring or know',
};

/** Custom's box: its name for screen readers, and its grey example. */
const CUSTOM: Record<StepId, { label: string; example: string }> = {
  what: { label: 'Your own plan', example: 'Your plan, like Bowling' },
  when: { label: 'Your own day or time', example: 'A day and a time, like Sunday 18:30' },
  where: { label: 'Your own place', example: 'A place or an address, like Sokolov 80, Holon' },
  bring: { label: 'Something of your own', example: 'Anything else, like a ball' },
};

/** Custom's words are short: what the sentence needs, not a second sentence. */
const CUSTOM_MAX = 60;

/** Tiles side by side: two for words and days, three for times, one for Bring's longer ones. */
const COLUMNS = { words: 2, days: 2, times: 3, bring: 1 } as const;

export function SentenceSteps({ sentence, onChange, step, onStep, today }: Props) {
  const { color, space, type } = useTheme();
  // Each step's own words (Custom), so its tile shows them and they can be swapped or taken out.
  const [customs, setCustoms] = useState<Partial<Record<StepId, Choice>>>({});
  // The step whose Custom box is open, and what is typed in it.
  const [writing, setWriting] = useState<StepId | null>(null);
  const [typed, setTyped] = useState('');
  const parts = partsOf(sentence);

  /** What a step's row shows on the right: what the sentence says, else its tiles' names. */
  const valueOf = (id: StepId) => {
    const { days, choices } = choicesFor(id, today);
    const own = customs[id];
    const picked = [...(days ?? []), ...choices, ...(own ? [own] : [])]
      .filter((choice) => hasChoice(sentence, choice))
      .map((choice) => choice.label)
      .join(', ');
    // Bring can have several things: their names read better than the sentence's words.
    return id === 'bring' ? picked || saidFor(id, sentence) : saidFor(id, sentence) || picked;
  };

  return (
    <View style={[styles.list, { borderColor: color.surface }]}>
      {STEPS.map((s, i) => {
        const open = s.id === step;
        const value = valueOf(s.id);
        const said = value !== '';
        const missing = s.optional ? 'optional, nothing yet' : 'not in your sentence yet';
        return (
          <View key={s.id} style={[i > 0 && styles.line, { borderColor: color.surface }]}>
            <Pressable
              role="button"
              aria-expanded={open}
              accessibilityLabel={`${s.name}: ${said ? value : missing}`}
              onPress={() => onStep(s.id)}
              style={({ pressed }) => [
                styles.head,
                {
                  minHeight: controlHeight + space.sm,
                  gap: space.md,
                  paddingHorizontal: space.sm,
                  backgroundColor: pressed && !open ? color.canvas : color.background,
                },
              ]}
            >
              <View aria-hidden style={styles.icon}>
                <Image
                  source={ICONS[STEP_ICONS[s.id]]}
                  style={styles.iconImage}
                  accessibilityElementsHidden
                  aria-hidden
                />
              </View>
              <Text
                style={[
                  open ? type.labelLarge : type.body,
                  { color: open || said ? color.text : color.textMuted },
                ]}
              >
                {s.name}
              </Text>
              <Text
                numberOfLines={1}
                style={[type.body, styles.value, { color: said ? color.text : color.textMuted }]}
              >
                {said ? value : s.optional && !open ? 'Optional' : ''}
              </Text>
              <View
                style={[
                  styles.chevron,
                  open ? styles.up : styles.down,
                  { borderColor: color.textMuted },
                ]}
              />
            </Pressable>
            {open ? (
              <Panel
                id={s.id}
                question={s.question}
                sentence={sentence}
                today={today}
                own={customs[s.id]}
                writing={writing === s.id}
                typed={typed}
                tip={
                  isDone(parts, s.id)
                    ? 'Your sentence says this. Change it, or go on.'
                    : tipFor(s.id, parts)
                }
                onChange={onChange}
                onWrite={(on) => {
                  setTyped('');
                  setWriting(on ? s.id : null);
                }}
                onType={setTyped}
                onOwn={(own) => {
                  setCustoms({ ...customs, [s.id]: own });
                  setWriting(null);
                  setTyped('');
                }}
              />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

type PanelProps = {
  id: StepId;
  question: string;
  sentence: string;
  today: string;
  /** The step's own words, from Custom. */
  own: Choice | undefined;
  /** Custom's box is open. */
  writing: boolean;
  typed: string;
  tip: string;
  onChange: (sentence: string) => void;
  onWrite: (on: boolean) => void;
  onType: (typed: string) => void;
  onOwn: (own: Choice) => void;
};

/** The open step: its tiles, Custom, and the tip. */
function Panel({
  id,
  question,
  sentence,
  today,
  own,
  writing,
  typed,
  tip,
  onChange,
  onWrite,
  onType,
  onOwn,
}: PanelProps) {
  const { space } = useTheme();
  const { days, choices } = choicesFor(id, today);
  const ownIn = own !== undefined && hasChoice(sentence, own);
  // Choosing one of a set (a plan, a day, a time, a place) takes the others' words out, the
  // organiser's own words included (When's only if they say a day, or a time); Bring's add up.
  const ownHas = own ? partsOf(own.text) : null;
  const dayOneOf = [...(days ?? []), ...(own && ownHas?.day ? [own] : [])];
  const oneOf =
    id === 'bring'
      ? []
      : id === 'when'
        ? [...choices, ...(own && ownHas?.time ? [own] : [])]
        : [...choices, ...(own ? [own] : [])];

  const tiles = (list: Choice[], set: Choice[], columns: number, name: string) => (
    <Grid columns={columns} name={name}>
      {list.map((choice) => (
        <Tile
          key={choice.text}
          label={choice.label}
          selected={hasChoice(sentence, choice)}
          onPress={() => onChange(toggleChoice(sentence, id, choice, set))}
        />
      ))}
    </Grid>
  );

  const add = () => {
    const mine = customChoice(id, typed);
    if (mine === null) return;
    // The organiser's words take the place of a chosen tile's, and of their earlier words; on When,
    // a day takes the chosen day's place and a time the chosen time's.
    const has = partsOf(mine.text);
    const set =
      id === 'bring'
        ? []
        : id === 'when'
          ? [...(has.day ? (days ?? []) : []), ...(has.time ? choices : [])]
          : [...choices];
    onOwn(mine);
    if (!hasChoice(sentence, mine)) {
      onChange(toggleChoice(sentence, id, mine, own ? [...set, own] : set));
    }
  };

  return (
    <View role="group" aria-label={question} style={{ gap: space.sm, paddingBottom: space.lg }}>
      {days ? tiles(days, dayOneOf, COLUMNS.days, 'Days') : null}
      {tiles(
        choices,
        oneOf,
        id === 'when' ? COLUMNS.times : id === 'bring' ? COLUMNS.bring : COLUMNS.words,
        GROUP[id],
      )}
      {ownIn ? (
        <Tile
          label={own.label}
          icon
          selected
          onPress={() => onChange(toggleChoice(sentence, id, own))}
        />
      ) : (
        <Tile
          label="Custom"
          accessibilityLabel="Custom: write your own"
          icon
          expanded={writing}
          onPress={() => onWrite(!writing)}
        />
      )}
      {writing ? (
        <View style={[styles.row, { gap: space.sm }]}>
          <View style={styles.grow}>
            <Field
              label={CUSTOM[id].label}
              example={CUSTOM[id].example}
              value={typed}
              onChangeText={onType}
              maxLength={CUSTOM_MAX}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={add}
            />
          </View>
          <View style={styles.add}>
            <Button
              label="Add"
              accessibilityHint="Adds your words to the sentence"
              disabled={customChoice(id, typed) === null}
              onPress={add}
            />
          </View>
        </View>
      ) : null}
      {/* Read out when it changes. */}
      <View aria-live="polite" style={{ paddingTop: space.xs }}>
        <Small center>{tip}</Small>
      </View>
    </View>
  );
}

/** Tiles in rows of the same number, as wide as each other; a short last row keeps their width. */
function Grid({
  columns,
  name,
  children,
}: {
  columns: number;
  name: string;
  children: ReactElement[];
}) {
  const { space } = useTheme();
  const rows: ReactElement[][] = [];
  for (let i = 0; i < children.length; i += columns) rows.push(children.slice(i, i + columns));
  return (
    <View role="group" aria-label={name} style={{ gap: space.sm }}>
      {rows.map((row, r) => (
        <View key={r} style={[styles.row, { gap: space.sm }]}>
          {row.map((tile, t) => (
            <View key={t} style={styles.grow}>
              {tile}
            </View>
          ))}
          {Array.from({ length: columns - row.length }, (_, t) => (
            <View key={`empty${t}`} style={styles.grow} />
          ))}
        </View>
      ))}
    </View>
  );
}

type TileProps = {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
  /** Chosen: in the sentence. Without it, the tile is a button (Custom, which opens its box). */
  selected?: boolean;
  /** Custom's box is open. */
  expanded?: boolean;
  /** Custom's pencil in front of the words. */
  icon?: boolean;
};

/**
 * A tile to choose, 44 high and as wide as its column: light grey, or pale pink with a pink edge once
 * chosen, like the app's chips. A checkbox to screen readers (chosen or not), or a button for Custom.
 */
function Tile({ label, onPress, accessibilityLabel, selected, expanded, icon }: TileProps) {
  const { color, radius, space, type } = useTheme();
  const choosable = selected !== undefined;
  return (
    <Pressable
      role={choosable ? 'checkbox' : 'button'}
      aria-checked={selected}
      aria-expanded={choosable ? undefined : expanded}
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        {
          minHeight: controlHeight,
          gap: space.sm,
          paddingHorizontal: space.md,
          borderRadius: radius.md,
          backgroundColor: selected ? color.accentSoft : pressed ? color.surface : color.canvas,
          borderColor: selected ? color.focus : 'transparent',
        },
      ]}
    >
      {icon ? (
        <Image
          source={ICONS[STEP_ICONS.custom]}
          style={styles.tileIcon}
          accessibilityElementsHidden
          aria-hidden
        />
      ) : null}
      <Text numberOfLines={2} style={[type.body, styles.words, { color: color.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

/** The icons' column in front of the names, and the icon's size in it, on the base of 4. */
const ICON_WIDTH = 24;
const ICON_SIZE = 20;
const TILE_ICON = 16;

const styles = StyleSheet.create({
  // The lines are the list's: one above, one between rows (each row's top), one below.
  list: { borderTopWidth: 1, borderBottomWidth: 1 },
  line: { borderTopWidth: 1 },
  head: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: ICON_WIDTH, alignItems: 'center', justifyContent: 'center' },
  iconImage: { width: ICON_SIZE, height: ICON_SIZE },
  // What the sentence says takes the room left, its end cut with "…" on a narrow phone.
  value: { flex: 1, minWidth: 0, textAlign: 'right' },
  // A small arrow drawn from two edges: down while closed, up while open.
  chevron: { width: 7, height: 7, borderRightWidth: 1.5, borderBottomWidth: 1.5, marginRight: 2 },
  down: { transform: [{ rotate: '45deg' }], marginBottom: 3 },
  up: { transform: [{ rotate: '225deg' }], marginTop: 3 },
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1, minWidth: 0 },
  add: { width: 88 },
  // The edge is always there (clear until chosen), so choosing a tile never moves its words.
  tile: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5 },
  tileIcon: { width: TILE_ICON, height: TILE_ICON },
  words: { flexShrink: 1 },
});
