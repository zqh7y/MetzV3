// "or" between two ways of doing the same thing, with a line on each side.
import { StyleSheet, View } from 'react-native';

import { Small } from './Text';
import { useTheme } from './theme';

export function OrDivider() {
  const { color, space } = useTheme();
  const line = [styles.line, { backgroundColor: color.surfacePressed }];
  return (
    <View style={[styles.row, { gap: space.md }]} aria-hidden>
      <View style={line} />
      <Small>or</Small>
      <View style={line} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  line: { flex: 1, height: StyleSheet.hairlineWidth * 2 },
});
