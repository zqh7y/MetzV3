// A legal page inside the app (the terms, the privacy policy, the guidelines...), signed in or out.
// The text is the draft in docs/legal, copied by scripts/bundle-legal.mjs.
import { useLocalSearchParams } from 'expo-router';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { type Block, parseMarkdown, type Span } from '@/features/legal/markdown';
import { openLegalPage } from '@/features/legal/open';
import { isLegalPageId, legalPages, linkTarget } from '@/features/legal/pages';
import { Body, Heading, Screen, Title, useTheme } from '@/ui';

function open(href: string) {
  const target = linkTarget(href);
  if (!target) return;
  if (target.kind === 'page') openLegalPage(target.id);
  else Linking.openURL(target.url).catch(() => undefined);
}

function Spans({ spans }: { spans: Span[] }) {
  const { color } = useTheme();
  return spans.map((span, index) => {
    const style = [
      span.bold && styles.bold,
      span.code && { fontFamily: 'monospace', color: color.textMuted },
    ];
    if (span.href && linkTarget(span.href)) {
      const href = span.href;
      return (
        <Text
          key={index}
          role="link"
          onPress={() => open(href)}
          style={[style, { color: color.link, textDecorationLine: 'underline' }]}
        >
          {span.text}
        </Text>
      );
    }
    return (
      <Text key={index} style={style}>
        {span.text}
      </Text>
    );
  });
}

function Part({ block }: { block: Block }) {
  const { color, radius, space, type } = useTheme();
  switch (block.kind) {
    case 'heading':
      // The page's own title is the screen's title.
      if (block.level === 1) return null;
      return block.level === 2 ? (
        <Heading style={{ marginTop: space.md }}>
          <Spans spans={block.spans} />
        </Heading>
      ) : (
        <Heading aria-level={3} style={{ marginTop: space.sm }}>
          <Spans spans={block.spans} />
        </Heading>
      );
    case 'paragraph':
      return (
        <Body>
          <Spans spans={block.spans} />
        </Body>
      );
    case 'quote':
      return (
        <View
          style={{ backgroundColor: color.surface, borderRadius: radius.md, padding: space.lg }}
        >
          <Text style={[type.small, { color: color.text }]}>
            <Spans spans={block.spans} />
          </Text>
        </View>
      );
    case 'bullet':
    case 'numbered':
      return (
        <View
          style={[
            styles.item,
            {
              gap: space.sm,
              paddingLeft: block.kind === 'bullet' ? block.depth * space.lg : 0,
            },
          ]}
        >
          <Text style={[type.body, { color: color.textMuted }]}>
            {block.kind === 'bullet' ? '•' : `${block.number}.`}
          </Text>
          <Body style={styles.itemText}>
            <Spans spans={block.spans} />
          </Body>
        </View>
      );
    case 'table':
      // A phone is too narrow for columns: each row becomes a card of "column: value" lines.
      return (
        <View style={{ gap: space.md }}>
          {block.rows.map((row, rowIndex) => (
            <View
              key={rowIndex}
              style={{
                borderRadius: radius.md,
                padding: space.lg,
                gap: space.xs,
                backgroundColor: color.surface,
              }}
            >
              {row.map((cell, cellIndex) => (
                <Text key={cellIndex} style={[type.small, { color: color.text }]}>
                  {cellIndex > 0 ? (
                    <Text style={[styles.bold, { color: color.textMuted }]}>
                      <Spans spans={block.header[cellIndex] ?? []} />
                      {': '}
                    </Text>
                  ) : null}
                  <Spans spans={cell} />
                </Text>
              ))}
            </View>
          ))}
        </View>
      );
  }
}

export default function LegalPage() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const { space } = useTheme();

  if (!isLegalPageId(doc)) {
    return (
      <Screen back>
        <Title>Page not found</Title>
        <Body muted>This page doesn’t exist.</Body>
      </Screen>
    );
  }

  const page = legalPages[doc];
  const blocks = parseMarkdown(page.markdown);

  return (
    <Screen back>
      <Title>{page.title}</Title>
      <View style={{ gap: space.md }}>
        {blocks.map((block, index) => (
          <Part key={index} block={block} />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bold: { fontWeight: '700' },
  item: { flexDirection: 'row' },
  itemText: { flex: 1 },
});
