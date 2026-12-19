// A dashed line, edge to edge of what holds it, drawn as short bars 10 long with gaps of 10, in the
// lines' grey at half strength: React Native's own dashed border sets its dashes' length by itself,
// differently on each platform. Along the top of the main screen's dock (Screen), and across the
// Next up ticket where it tears. Only decoration. Its holder sets where it lies: it fills the holder's
// top edge, 1 high.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from './theme';

/** A dash's length, and the gap after it. */
const DASH = 10;

export function Dashes() {
  const { color } = useTheme();
  const [width, setWidth] = useState(0);
  return (
    <View
      aria-hidden
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={styles.dashes}
    >
      {Array.from({ length: Math.ceil(width / (DASH * 2)) }, (_, i) => (
        <View key={i} style={[styles.dash, { backgroundColor: color.line }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  dashes: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    flexDirection: 'row',
    gap: DASH,
    overflow: 'hidden',
    opacity: 0.5,
    pointerEvents: 'none',
  },
  dash: { width: DASH, height: 1 },
});
