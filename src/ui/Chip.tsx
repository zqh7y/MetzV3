// A small chip that fills something in when tapped: the main screen's meeting ideas (grey), and a
// meeting's quick days and kinds (white like the boxes to type in, with a soft edge, as one of a set to
// choose from). 32 high and 44 to a finger. With a picture (a kind's 3D object), the chip is 44 high
// and the object, larger, sits over its left edge, half out of it and a little raised (the owner's
// drawing of 18 December); the object is part of what can be tapped.
// A chosen chip (selected) is pale pink with a pink edge, or with `dark` near-black with white words
// (the interests, from Gemini's "Structured Flow", the owner's pick of 19 December). Most sets are one
// choice (a radio button); with `multiple` (the interests), each chip is a checkbox, chosen or not on
// its own.
import { Image, type ImageSourcePropType, Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, useTheme } from './theme';

type Props = {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
  /** Whether it is the one chosen (a meeting's kind, its day). */
  selected?: boolean;
  /** A 3D object over the chip's left edge (a kind's): only decoration, the label says it all. */
  icon?: ImageSourcePropType;
  /** One of a set where several can be chosen: a checkbox, not a radio button. */
  multiple?: boolean;
  /** Chosen, it is near-black with white words instead of pale pink (the interests). */
  dark?: boolean;
};

export function Chip({
  label,
  onPress,
  accessibilityLabel,
  selected,
  icon,
  multiple,
  dark = false,
}: Props) {
  const { color, shadow, space, type } = useTheme();
  const choosable = selected !== undefined;
  const role = choosable ? (multiple ? 'checkbox' : 'radio') : 'button';
  const darkChosen = dark && selected;
  const fill = (pressed: boolean) =>
    selected
      ? darkChosen
        ? color.text
        : color.accentSoft
      : pressed
        ? color.surfacePressed
        : choosable
          ? color.field
          : color.surface;
  // A chip that can be chosen keeps its edge either way, so choosing it never moves the row.
  const edge = choosable && [
    styles.choosable,
    { borderColor: selected ? (darkChosen ? color.text : color.focus) : color.fieldEdge },
    !selected && shadow.field,
  ];
  if (icon) {
    return (
      <Pressable
        role={role}
        aria-checked={selected}
        accessibilityLabel={accessibilityLabel ?? label}
        hitSlop={{ top: 2, bottom: 2 }}
        onPress={onPress}
        style={styles.popOut}
      >
        {({ pressed }) => (
          <>
            <View
              style={[
                styles.chip,
                styles.popOutChip,
                {
                  paddingLeft: OBJECT - OVERHANG + space.xs,
                  paddingRight: space.md,
                  backgroundColor: fill(pressed),
                },
                edge,
              ]}
            >
              <Text style={[type.small, { color: color.text }]}>{label}</Text>
            </View>
            <Image source={icon} style={styles.object} aria-hidden />
          </>
        )}
      </Pressable>
    );
  }
  return (
    <Pressable
      // One of a set to choose from is a radio button, so a screen reader says which is chosen (a
      // button can't say "selected" on the web); the set around it is a radiogroup (a group, for
      // checkboxes).
      role={role}
      aria-checked={selected}
      accessibilityLabel={accessibilityLabel ?? label}
      hitSlop={{ top: 6, bottom: 6 }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { paddingHorizontal: space.md, minHeight: CHIP_HEIGHT, backgroundColor: fill(pressed) },
        edge,
      ]}
    >
      <Text style={[type.small, { color: darkChosen ? color.background : color.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const CHIP_HEIGHT = 32;
// With a 3D object: the chip is 32 high like the others; the object is 40 (60 was far too big, the
// owner said), hangs 12 past the chip's left edge (about a third of it, as drawn), and rises 6 above
// the chip's top (2 below its bottom). The pictures are 120 pixels, three times 40, so they stay sharp
// on dense screens. The object and chip are 40 high, 44 to a finger.
const ICON_CHIP_HEIGHT = CHIP_HEIGHT;
const OBJECT = 40;
const OVERHANG = 12;
const RISE = 6;

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    justifyContent: 'center',
  },
  choosable: { borderWidth: 1.5 },
  // What can be tapped: the chip and its object, 40 high.
  popOut: { height: OBJECT, alignItems: 'flex-start' },
  popOutChip: { height: ICON_CHIP_HEIGHT, marginTop: RISE, marginLeft: OVERHANG },
  object: { position: 'absolute', left: 0, top: 0, width: OBJECT, height: OBJECT },
});
