// "Ideas for you" on the main screen: one idea at a time on a white card like the boxes (the owner's
// picks of 19 December), with how many people it suits, about what it costs, how long it takes, the
// best time of day, what to bring and the kind of place (written by us: no search, no location, the
// owner's choice of 19 December). "Use this idea" starts the sentence; "Next idea" shows another.
import { router } from 'expo-router';
import { getLocales } from 'expo-localization';
import { useEffect, useMemo, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { INTERESTS, type InterestId } from '@/features/account/interests';
import { Body, Button, Small, useTheme } from '@/ui';
import { useLessMotion } from '@/ui/motion';
import { controlHeight } from '@/ui/theme';

import { bestText, costText, durationText, peopleText } from './details';
import { IDEAS, ideasFor } from './ideas';

export function IdeasForYou({
  interests,
  onPick,
}: {
  interests: readonly InterestId[];
  /** The sentence to start in the box for Metz AI. */
  onPick: (sentence: string) => void;
}) {
  const { color, radius, shadow, space, type } = useTheme();
  const less = useLessMotion();
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const ideas = useMemo(() => ideasFor(interests, seed, IDEAS.length), [interests, seed]);
  const [at, setAt] = useState(0);
  const idea = ideas[at % ideas.length];
  const [region] = useState(() => getLocales()[0]?.regionCode ?? null);
  // The new idea rises in a little and fades in; all at once when the phone asks for less motion.
  const [shown] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (at === 0 || less !== false) return;
    shown.setValue(0);
    const rise = Animated.timing(shown, { toValue: 1, duration: 240, useNativeDriver: true });
    rise.start();
    return () => rise.stop();
  }, [at, less, shown]);
  if (!idea) return null;

  const move = {
    opacity: shown,
    transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
  };

  return (
    <View style={{ gap: space.sm }}>
      <View
        style={[
          styles.card,
          shadow.field,
          {
            backgroundColor: color.field,
            borderColor: color.fieldEdge,
            borderRadius: radius.lg,
            padding: space.lg,
            gap: space.lg,
          },
        ]}
      >
        <Animated.View style={[{ gap: space.lg }, move]} aria-live="polite">
          <View style={[styles.line, { gap: space.md }]}>
            <View style={[styles.grow, { gap: space.xs }]}>
              <Text style={[type.fieldName, { color: color.link }]}>Idea for you</Text>
              <Text role="heading" aria-level={2} style={[type.cardTitle, { color: color.text }]}>
                {idea.title}
              </Text>
              <Body muted>{interestLabel(idea.interest)}</Body>
            </View>
            <View
              aria-hidden
              style={[
                styles.emojiTile,
                { backgroundColor: color.accentSoft, borderRadius: radius.md },
              ]}
            >
              <Text style={type.cardEmoji}>{idea.emoji}</Text>
            </View>
          </View>
          <View style={[styles.facts, { rowGap: space.sm }]}>
            <Fact icon="👥" text={peopleText(idea.people)} />
            <Fact icon="💰" text={costText(idea.cost, region)} />
            <Fact icon="⏱️" text={durationText(idea.minutes)} />
            <Fact icon="🕑" text={bestText(idea.best)} />
            <Fact icon="🎒" label="Bring" text={idea.bring} wide />
            <Fact icon="📍" label="Where" text={idea.place} wide />
          </View>
        </Animated.View>

        <View style={[styles.line, { gap: space.sm }]}>
          <CardButton
            label="Use this idea"
            accessibilityLabel={`Use this idea: ${idea.title}`}
            accessibilityHint="Puts it in the box for Metz AI"
            solid
            onPress={() => onPick(idea.start)}
          />
          <CardButton
            label="Next idea"
            accessibilityHint="Shows another idea"
            onPress={() => setAt((value) => value + 1)}
          />
        </View>
      </View>
      <Button
        label={interests.length > 0 ? 'Change your interests' : 'Choose your interests'}
        variant="quiet"
        onPress={() => router.push('/interests')}
      />
    </View>
  );
}

const interestLabel = (id: InterestId) => INTERESTS.find((interest) => interest.id === id)?.label;

/** One detail: a small emoji and its words; half the card's width, or the whole of it. */
function Fact({
  icon,
  label,
  text,
  wide = false,
}: {
  icon: string;
  label?: string;
  text: string;
  wide?: boolean;
}) {
  const { color, space, type } = useTheme();
  return (
    <View
      style={[
        styles.fact,
        wide ? styles.wide : [styles.half, { paddingRight: space.sm }],
        { gap: space.sm },
      ]}
    >
      <Text aria-hidden style={type.body}>
        {icon}
      </Text>
      <Text style={[type.body, styles.grow, { color: color.text }]}>
        {label ? <Text style={[type.label, { color: color.text }]}>{`${label}: `}</Text> : null}
        {text}
      </Text>
    </View>
  );
}

/**
 * A button on the idea card: solid is the soft lavender grey with dark words (like the secondary
 * buttons), the other white with the boxes' soft edge and the links' pink words.
 */
function CardButton({
  label,
  accessibilityLabel,
  accessibilityHint,
  solid = false,
  onPress,
}: {
  label: string;
  accessibilityLabel?: string;
  accessibilityHint: string;
  solid?: boolean;
  onPress: () => void;
}) {
  const { color, radius, space, type } = useTheme();
  return (
    <Pressable
      role="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [
        styles.cardButton,
        {
          minHeight: controlHeight,
          borderRadius: radius.md,
          paddingHorizontal: space.md,
          borderColor: solid ? 'transparent' : color.fieldEdge,
          backgroundColor: pressed ? color.surfacePressed : solid ? color.surface : color.field,
        },
      ]}
    >
      <Text style={[type.button, { color: solid ? color.text : color.link }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1 },
  line: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1, minWidth: 0 },
  // The idea's emoji on a soft pink square, like the mark on Next up (only decoration).
  emojiTile: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  facts: { flexDirection: 'row', flexWrap: 'wrap' },
  fact: { flexDirection: 'row', alignItems: 'flex-start' },
  half: { width: '50%' },
  wide: { width: '100%' },
  cardButton: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
});
