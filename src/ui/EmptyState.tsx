// What a list shows while it has nothing in it ("No meetings yet"), in the main screen's editorial
// style (the owner's pick "C Editorial", 18 December): a title in the serif and a short line under it,
// with a thin line below, where the list's first row would end.
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from './theme';

type Props = {
  title: string;
  words: string;
};

export function EmptyState({ title, words }: Props) {
  const { color, space, type } = useTheme();
  return (
    <View
      style={[styles.row, { borderColor: color.rule, paddingVertical: space.lg, gap: space.xs }]}
    >
      <Text style={[type.cardTitle, { color: color.text }]}>{title}</Text>
      <Text style={[type.body, { color: color.textMuted }]}>{words}</Text>
    </View>
  );
}

// The line below: as thin as the "or" divider's (OrDivider).
const styles = StyleSheet.create({
  row: { borderBottomWidth: StyleSheet.hairlineWidth * 2 },
});
