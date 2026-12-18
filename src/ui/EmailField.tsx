// An email field with the common endings under it (@gmail.com...), which fill in the rest of the
// address when tapped.
import { type Ref } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  type TextInputInstance,
  View,
} from 'react-native';

import { emailCompletions } from './email-domains';
import { Field } from './Field';
import { radius, useTheme } from './theme';

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  error?: string | null;
  autoFocus?: boolean;
  onSubmitEditing?: () => void;
  returnKeyType?: 'next' | 'done' | 'go' | 'send';
  ref?: Ref<TextInputInstance>;
};

export function EmailField({ value, onChangeText, ...field }: Props) {
  const { color, space, type } = useTheme();
  const completions = emailCompletions(value);

  return (
    <View style={{ gap: space.sm }}>
      <Field
        label="Email address"
        value={value}
        onChangeText={onChangeText}
        autoComplete="email"
        textContentType="emailAddress"
        keyboardType="email-address"
        inputMode="email"
        autoCapitalize="none"
        {...field}
      />
      {completions.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          contentContainerStyle={{ gap: space.sm }}
        >
          {completions.map((address) => {
            const ending = address.slice(address.indexOf('@'));
            return (
              <Pressable
                key={address}
                role="button"
                accessibilityLabel={`Use ${address}`}
                hitSlop={{ top: 6, bottom: 6 }}
                onPress={() => onChangeText(address)}
                style={({ pressed }) => [
                  styles.chip,
                  {
                    paddingHorizontal: space.md,
                    backgroundColor: pressed ? color.surfacePressed : color.surface,
                  },
                ]}
              >
                <Text style={[type.small, { color: color.text }]}>{ending}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // 32 high, and 44 to a finger with the hitSlop above.
  chip: { minHeight: 32, borderRadius: radius.md, justifyContent: 'center' },
});
