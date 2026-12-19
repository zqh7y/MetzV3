// A meeting as a ticket on the canvas grey, read at a glance (the owner's ask of 19 December, from
// Gemini's "Warm Ticket"): its time big on the left; the day and how soon it starts on the right
// ("in 5 hours", "Happening now" with a pulsing dot for its first three hours, "Started", or "Over"
// in grey); a torn edge (two round cuts and a dashed line); then its title and place. On the main
// screen's "Next up" and in "All meetings" a tap opens the meeting; on the meeting's own screen, under
// its title, it shows the place's name and address instead of the title, and can't be tapped.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Body, Dashes, useTheme } from '@/ui';
import { TITLE_MAX_SCALE } from '@/ui/Text';

import type { Meeting } from './api';
import { LiveDot, usePulse } from './Live';
import { countdown, isUpcoming, whenParts } from './when';

/** The ticket's two round cuts where it tears, 24 across, half of each outside its edge. */
const NOTCH = 24;

type Props = {
  meeting: Meeting;
  /** In its first three hours (isLive): "Happening now" with the pulsing dot. */
  live?: boolean;
  /** Opens the meeting; without it the ticket is only shown, with the place in place of the title. */
  onPress?: () => void;
};

export function Ticket({ meeting, live = false, onPress }: Props) {
  const { color, radius, space, type } = useTheme();
  const pulse = usePulse(live);
  const { time, day } = whenParts(meeting.starts_at, meeting.time_zone);
  const left = countdown(meeting.starts_at, meeting.time_zone);
  const over = !live && !isUpcoming(meeting.starts_at);
  const soon = live ? 'Happening now' : over ? 'Over' : left === 'started' ? 'Started' : left;
  const where = meeting.place_name || meeting.address;
  const cut = [styles.notch, { backgroundColor: color.background }];

  const face = (
    <>
      <View style={[styles.line, { padding: space.lg, paddingBottom: space.md, gap: space.md }]}>
        <Text
          maxFontSizeMultiplier={TITLE_MAX_SCALE}
          style={[type.ticketTime, { color: over ? color.textMuted : color.text }]}
        >
          {time}
        </Text>
        <View style={[styles.grow, styles.end, { gap: space.xs }]}>
          <Text style={[type.label, styles.right, { color: color.text }]}>{day}</Text>
          <View style={[styles.line, { gap: space.xs }]}>
            {live ? <LiveDot pulse={pulse} /> : null}
            <Text
              style={[type.badge, styles.right, { color: over ? color.textMuted : color.link }]}
            >
              {soon}
            </Text>
          </View>
        </View>
      </View>
      <View aria-hidden style={styles.tear}>
        <View style={[cut, styles.notchLeft]} />
        <View style={[styles.dashes, { marginHorizontal: space.lg }]}>
          <Dashes />
        </View>
        <View style={[cut, styles.notchRight]} />
      </View>
      <View style={{ padding: space.lg, paddingTop: space.md, gap: space.xs }}>
        {onPress ? (
          <>
            <Text style={[type.labelLarge, { color: color.text }]} numberOfLines={2}>
              {meeting.title}
            </Text>
            {where ? (
              <Body muted numberOfLines={1}>
                {where}
              </Body>
            ) : null}
          </>
        ) : meeting.place_name || meeting.address ? (
          <>
            {meeting.place_name ? (
              <Text style={[type.labelLarge, { color: color.text }]}>{meeting.place_name}</Text>
            ) : null}
            {meeting.address ? <Body muted>{meeting.address}</Body> : null}
          </>
        ) : (
          <Body muted>No place yet</Body>
        )}
      </View>
    </>
  );

  const look = (pressed: boolean) => [
    styles.ticket,
    { backgroundColor: pressed ? color.surface : color.canvas, borderRadius: radius.lg },
  ];

  if (!onPress) return <View style={look(false)}>{face}</View>;
  return (
    <Pressable
      role="button"
      accessibilityLabel={`${soon}: ${meeting.title}, ${day} at ${time}${where ? `, ${where}` : ''}`}
      accessibilityHint="Opens the meeting"
      onPress={onPress}
      style={({ pressed }) => look(pressed)}
    >
      {face}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // The cuts reach past the ticket's sides and are cut off there: half circles in the page's white.
  ticket: { overflow: 'hidden' },
  line: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1, minWidth: 0 },
  end: { alignItems: 'flex-end' },
  right: { textAlign: 'right' },
  tear: { height: NOTCH, flexDirection: 'row', alignItems: 'center' },
  notch: { width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2 },
  notchLeft: { marginLeft: -NOTCH / 2 },
  notchRight: { marginRight: -NOTCH / 2 },
  dashes: { flex: 1, height: 1 },
});
