// A small calendar, drawn: a white page with a violet top and six days, one of them violet. Only
// decoration, for an empty list of meetings (EmptyState).
import { StyleSheet, View } from 'react-native';

import { useTheme } from './theme';

const SIZE = 40;
const TOP = 12;
const DAY = 6;
const DAYS = 6;
const TODAY = 4;
const DAY_CORNER = 1;

export function CalendarMark() {
  const { color, radius, space } = useTheme();
  return (
    <View style={[styles.page, { borderRadius: radius.md, backgroundColor: color.background }]}>
      <View style={[styles.top, { backgroundColor: color.accent }]} />
      <View style={[styles.days, { padding: space.xs, gap: space.xs }]}>
        {Array.from({ length: DAYS }, (_, day) => (
          <View
            key={day}
            style={[
              styles.day,
              { backgroundColor: day === TODAY ? color.accent : color.surfacePressed },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { width: SIZE, height: SIZE, overflow: 'hidden' },
  top: { height: TOP },
  days: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignContent: 'center',
  },
  day: { width: DAY, height: DAY, borderRadius: DAY_CORNER },
});
