// The pieces of the account screen in Gemini's "Minimal Profile Ledger" (the owner's pick of 19
// December): the person's initial on a soft circle, their name big with a pencil to change it in
// place (the pencil turns into a tick that saves it: the owner's ask of the same day), the
// email and since when they're a member, their meetings in two numbers between thin lines, their
// interests on a soft grey card, and the sheet that asks before the account is deleted. What they do
// lives in the screen (src/app/(app)/account.tsx); these only draw.
import { Image } from 'expo-image';
import { type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card, CardHeading, Title } from '@/ui';
import { useLessMotion } from '@/ui/motion';
import { contentMaxWidth, controlHeight, useTheme } from '@/ui/theme';
import { TITLE_MAX_SCALE } from '@/ui/Text';

import { INTERESTS, type InterestId } from './interests';
import { PROFILE_ICONS } from './profile';

/** The line icons (named in PROFILE_ICONS, which the icons test reads) and their files. */
const ICON_FILES: Record<(typeof PROFILE_ICONS)[keyof typeof PROFILE_ICONS], number> = {
  pencil: require('../../../assets/images/icons/pencil.svg'),
  check: require('../../../assets/images/icons/check.svg'),
  tag: require('../../../assets/images/icons/tag.svg'),
};

/** The initial's circle (Gemini's drawing: 56). */
const AVATAR = 56;
/** The pencil (or the tick) beside the name, in a 44-high button. */
const ICON = 20;

/** The person's initial on a soft circle: only for the eye (their name follows). */
export function Avatar({ initial }: { initial: string }) {
  const { color, type } = useTheme();
  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.avatar, { backgroundColor: color.surface }]}
    >
      <Text maxFontSizeMultiplier={TITLE_MAX_SCALE} style={[type.cardTitle, { color: color.text }]}>
        {initial}
      </Text>
    </View>
  );
}

/**
 * The name as the screen's title, and a pencil on the right. While `editing`, the name itself is the
 * box to type in, in the same big letters with a thin line under it, and the pencil is a tick that
 * saves it (Enter too; Escape on a keyboard leaves it as it was). Its problem, or what it's for,
 * shows under it.
 */
export function NameRow({
  name,
  editing,
  value,
  onChangeText,
  onEdit,
  onConfirm,
  onCancel,
  busy = false,
  problem,
}: {
  name: string;
  editing: boolean;
  value: string;
  onChangeText: (text: string) => void;
  onEdit: () => void;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
  problem: string | null;
}) {
  const { color, radius, space, type } = useTheme();
  return (
    <View style={{ gap: space.xs }}>
      <View style={[styles.row, { gap: space.sm }]}>
        {editing ? (
          <TextInput
            accessibilityLabel="Your name"
            aria-invalid={Boolean(problem)}
            value={value}
            onChangeText={onChangeText}
            onSubmitEditing={onConfirm}
            onKeyPress={(event) => {
              if (event.nativeEvent.key === 'Escape') onCancel();
            }}
            autoFocus
            autoComplete="name"
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
            editable={!busy}
            maxFontSizeMultiplier={TITLE_MAX_SCALE}
            selectionColor={color.accent}
            cursorColor={color.focus}
            style={[
              type.screenTitle,
              styles.grow,
              styles.nameLine,
              styles.nameInput,
              {
                color: color.text,
                paddingBottom: space.xs,
                borderColor: problem ? color.danger : color.focus,
              },
            ]}
          />
        ) : (
          // The same line as the box's, unseen, so nothing moves when it opens.
          <Title
            style={[
              styles.grow,
              styles.nameLine,
              { paddingBottom: space.xs, borderColor: 'transparent' },
            ]}
          >
            {name}
          </Title>
        )}
        <Pressable
          role="button"
          accessibilityLabel={editing ? 'Save your name' : 'Change your name'}
          accessibilityState={{ busy, disabled: busy }}
          disabled={busy}
          onPress={editing ? onConfirm : onEdit}
          style={({ pressed }) => [
            styles.square,
            {
              borderRadius: radius.md,
              // Only the icon, the pencil or the tick (the owner's ask): grey only while pressed.
              backgroundColor: pressed ? color.surfacePressed : 'transparent',
            },
          ]}
        >
          {busy ? (
            <ActivityIndicator color={color.textMuted} />
          ) : (
            <Image
              source={ICON_FILES[editing ? PROFILE_ICONS.confirm : PROFILE_ICONS.edit]}
              style={styles.icon}
              accessibilityElementsHidden
              aria-hidden
            />
          )}
        </Pressable>
      </View>
      {editing ? (
        problem ? (
          <Text role="alert" aria-live="polite" style={[type.small, { color: color.danger }]}>
            {problem}
          </Text>
        ) : (
          <Text style={[type.small, { color: color.textMuted }]}>
            Shown to anyone with your meeting’s link.
          </Text>
        )
      ) : null}
    </View>
  );
}

/** A thin grey line across the page, above and below the numbers. */
export function Hairline() {
  const { color } = useTheme();
  return <View style={[styles.hairline, { backgroundColor: color.surface }]} />;
}

/**
 * The person's meetings in two numbers: those still coming up (or under way) and the rest, which
 * the database keeps for 30 days after they start. A dash while they load or can't be loaded.
 */
export function MeetingNumbers({
  counts,
}: {
  counts: { comingUp: number; recent: number } | null;
}) {
  const { color, space, type } = useTheme();
  const one = (count: number | undefined, words: string) => (
    <Text style={[type.body, { color: color.textMuted }]}>
      <Text maxFontSizeMultiplier={TITLE_MAX_SCALE} style={[type.cardTitle, { color: color.text }]}>
        {count ?? '–'}
      </Text>{' '}
      {words}
    </Text>
  );
  return (
    <View style={[styles.numbers, { columnGap: space.xl, rowGap: space.xs }]}>
      {one(counts?.comingUp, 'Coming up')}
      {one(counts?.recent, 'In the last 30 days')}
    </View>
  );
}

/** "Your interests" on a soft grey card: each as a small grey tag, and "Edit" (or "Choose"). */
export function InterestsCard({
  interests,
  onEdit,
}: {
  interests: InterestId[] | null;
  onEdit: () => void;
}) {
  const { color, radius, space, type } = useTheme();
  const chosen = INTERESTS.filter((interest) => interests?.includes(interest.id));
  const edit = (
    <Pressable
      role="link"
      accessibilityLabel={chosen.length ? 'Edit your interests' : 'Choose your interests'}
      onPress={onEdit}
      // 44 high to a finger without making the heading's row taller.
      style={({ pressed }) => [
        styles.edit,
        {
          marginVertical: -(controlHeight - type.label.lineHeight) / 2,
          paddingHorizontal: space.sm,
          marginRight: -space.sm,
          borderRadius: radius.md,
          backgroundColor: pressed ? color.surface : 'transparent',
        },
      ]}
    >
      <Text style={[type.label, { color: color.link }]}>{chosen.length ? 'Edit' : 'Choose'}</Text>
    </Pressable>
  );
  return (
    <Card>
      <CardHeading icon={ICON_FILES[PROFILE_ICONS.interests]} name="Your interests" aside={edit} />
      {chosen.length ? (
        <View style={[styles.tags, { gap: space.sm }]}>
          {chosen.map((interest) => (
            <View
              key={interest.id}
              style={{
                backgroundColor: color.surface,
                borderRadius: radius.md,
                paddingHorizontal: space.md,
                paddingVertical: space.xs,
              }}
            >
              <Text style={[type.body, { color: color.text }]}>{interest.label}</Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={[type.body, { color: color.textMuted }]}>None chosen yet.</Text>
      )}
    </Card>
  );
}

/**
 * A white card rising from the bottom over the dimmed page (Gemini's drawing for "Delete your
 * account?"). A tap on the dimmed page or Android's Back closes it, unless `busy`.
 */
export function Sheet({
  visible,
  onClose,
  busy = false,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  busy?: boolean;
  children: ReactNode;
}) {
  const { color, radius, space } = useTheme();
  const insets = useSafeAreaInsets();
  const less = useLessMotion();
  const close = () => {
    if (!busy) onClose();
  };
  return (
    <Modal
      visible={visible}
      transparent
      animationType={less === false ? 'fade' : 'none'}
      onRequestClose={close}
    >
      <KeyboardAvoidingView
        behavior="padding"
        style={[styles.fill, { backgroundColor: color.scrim }]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessible={false}
          focusable={false}
          importantForAccessibility="no"
        />
        <View
          style={[
            styles.bottom,
            {
              paddingTop: insets.top + space.xl,
              paddingBottom: insets.bottom + space.md,
              paddingLeft: insets.left + space.md,
              paddingRight: insets.right + space.md,
            },
          ]}
          pointerEvents="box-none"
        >
          <View
            style={[styles.sheet, { backgroundColor: color.background, borderRadius: radius.md }]}
          >
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ padding: space.lg, gap: space.lg }}
            >
              {children}
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1, minWidth: 0 },
  square: {
    width: controlHeight,
    height: controlHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { width: ICON, height: ICON },
  // A solid outline 0 wide, as in Field: the line under the name shows focus, not the browser's ring.
  nameLine: { borderBottomWidth: 1.5 },
  nameInput: {
    padding: 0,
    includeFontPadding: false,
    outlineStyle: 'solid',
    outlineWidth: 0,
  },
  hairline: { height: 1, alignSelf: 'stretch' },
  numbers: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline' },
  edit: { minHeight: controlHeight, justifyContent: 'center' },
  tags: { flexDirection: 'row', flexWrap: 'wrap' },
  fill: { flex: 1 },
  bottom: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: contentMaxWidth, maxHeight: '100%', overflow: 'hidden' },
});
