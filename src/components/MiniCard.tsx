import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Robot from '../art/Robot';
import { affText, cardColor, type Profile, pronText, roleText, tagList } from '../state/profile';
import { C, F } from '../theme';
import { cardFill } from './AttendeeCard';
import { Tag } from './ui';

/** Compact live preview of the card, pinned above the edit form. Flashes on every change. */
export default function MiniCard({ p }: { p: Profile }) {
  const flash = useRef(new Animated.Value(0)).current;
  const first = useRef(true);
  const sig = JSON.stringify([p.name, p.pron, p.pronC, p.av, p.card, p.topics, p.custom, p.exp, p.role, p.role2, p.aff, p.affKind]);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    flash.setValue(1);
    Animated.timing(flash, { toValue: 0, duration: 500, useNativeDriver: false }).start();
  }, [sig, flash]);

  const fill = cardFill(cardColor(p));
  const tags = tagList(p);
  const pro = pronText(p);
  const sub = roleText(p) + (affText(p) ? ' · ' + affText(p) : '');
  return (
    <Animated.View
      style={[
        s.card,
        { borderColor: flash.interpolate({ inputRange: [0, 1], outputRange: [C.navy, C.yellow] }) },
      ]}
      accessibilityLabel="Card preview"
    >
      <View style={[s.av, { backgroundColor: fill.tint }]}>
        <View style={{ marginTop: 8 }}>
          <Robot color={p.av.c} accessory={p.av.a} name={p.name} width={44} />
        </View>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.name} numberOfLines={1}>
          {p.name.trim() || 'Your name'}
          {!!pro && <Text style={s.pro}>{'  ' + pro}</Text>}
        </Text>
        <Text style={s.sub} numberOfLines={2}>{sub}</Text>
        <View style={s.tags}>
          {tags.slice(0, 3).map((t) => (
            <Tag key={t.kind + t.label} label={t.label} kind={t.kind} small />
          ))}
          {tags.length > 3 && <Tag label={`+${tags.length - 3} more`} kind="more" small />}
        </View>
      </View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', gap: 12, alignItems: 'center', borderRadius: 18, paddingVertical: 10, paddingHorizontal: 12, backgroundColor: C.surface, borderWidth: 1.5 },
  av: { width: 58, height: 58, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: F.extrabold, fontSize: 16, color: C.ink },
  pro: { fontFamily: F.medium, fontSize: 12, color: C.ink2 },
  sub: { fontFamily: F.regular, fontSize: 12, lineHeight: 16, color: C.ink2, marginTop: 2, marginBottom: 5 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
});
