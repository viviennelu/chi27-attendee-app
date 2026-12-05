import React, { useEffect, useRef } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Text, View, type ViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../art/Icon';
import AttendeeCard from '../components/AttendeeCard';
import Screen from '../components/Screen';
import { Button, LinkButton } from '../components/ui';
import { type Rect, useStore } from '../state/store';
import { C, F, R } from '../theme';

const measure = (v: ViewInstance | null) =>
  new Promise<Rect | null>((res) => {
    if (!v) return res(null);
    v.measureInWindow((x, y, w, h) => res({ x, y, w, h }));
  });

export default function ProfileScreen() {
  const { p, ui, update, setUi, navigate, startEdit } = useStore();
  const insets = useSafeAreaInsets();
  const reveal = ui.from === 'reveal';
  const robotRef = useRef<ViewInstance>(null);
  const cardRef = useRef<ViewInstance>(null);
  const pop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(pop, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [pop]);

  // "Enter CHI": remember where the card and its robot are, so the handoff can fly the robot out of the card.
  const enter = async () => {
    const [flip, cardRect] = await Promise.all([measure(robotRef.current), measure(cardRef.current)]);
    setUi({ flip, cardRect });
    if (!p.pts) update({ pts: 50 });
    navigate('handoff', 'none');
  };

  return (
    <Screen dir={ui.dir}>
      <View style={[s.top, { paddingTop: insets.top + 18 }]}>
        <View style={s.topRow}>
          {reveal ? (
            <Text style={s.mark}>CHI 2027</Text>
          ) : (
            <LinkButton title="Home" icon="left" onPress={() => navigate('home', 'bwd')} />
          )}
          <LinkButton title="Edit" icon="pen" onPress={startEdit} />
        </View>
        {reveal ? (
          <View style={s.ok} accessibilityLiveRegion="polite">
            <View style={s.okDot}>
              <Icon name="check" size={16} color="#fff" />
            </View>
            <Text style={s.okText}>Profile created. Here’s your card.</Text>
          </View>
        ) : (
          <Text accessibilityRole="header" style={s.title}>Your card</Text>
        )}
      </View>
      <ScrollView contentContainerStyle={s.body}>
        <Animated.View
          ref={cardRef}
          collapsable={false}
          style={{
            paddingTop: 10,
            paddingBottom: 6,
            opacity: pop,
            transform: [
              { translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) },
              { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
            ],
          }}
        >
          <AttendeeCard p={p} ref={robotRef} />
        </Animated.View>
        <View style={s.ladder}>
          <Text style={s.ladderTitle}>Every card starts at First Edition.</Text>
          <View style={s.pips}>
            {[0, 1, 2, 3, 4].map((i) => (
              <View key={i} style={[s.pip, i === 0 && { backgroundColor: C.navy }]} />
            ))}
          </View>
          <View style={s.pips}>
            {['Common', 'Uncommon', 'Rare', 'Holo', 'Legend'].map((t) => (
              <Text key={t} style={s.pipName}>{t}</Text>
            ))}
          </View>
          <Text style={s.ladderText}>
            Rarity grows with what you do at CHI (sessions, demos, cards you collect), never with how much you share.
          </Text>
        </View>
      </ScrollView>
      <View style={[s.foot, { paddingBottom: 18 + insets.bottom }]}>
        <Button kind="secondary" title="Edit profile" iconLeft="pen" onPress={startEdit} />
        <Button title={reveal ? 'Enter CHI' : 'Done'} icon="right" onPress={reveal ? enter : () => navigate('home', 'bwd')} />
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  top: { paddingHorizontal: 22, paddingBottom: 10 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  mark: { fontFamily: F.extrabold, fontSize: 12, color: C.navy, backgroundColor: C.surface, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, overflow: 'hidden' },
  ok: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.surface, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12, marginTop: 6, marginBottom: 4 },
  okDot: { width: 26, height: 26, borderRadius: 13, backgroundColor: C.ok, alignItems: 'center', justifyContent: 'center' },
  okText: { fontFamily: F.semibold, fontSize: 14, color: C.ink },
  title: { fontFamily: F.display, fontSize: 24, color: C.ink, marginTop: 6 },
  body: { paddingHorizontal: 22, paddingBottom: 24 },
  ladder: { marginTop: 20, backgroundColor: C.surface, borderRadius: R, padding: 14 },
  ladderTitle: { fontFamily: F.bold, fontSize: 14, color: C.ink },
  pips: { flexDirection: 'row', gap: 5, marginTop: 8 },
  pip: { flex: 1, height: 6, borderRadius: 9, backgroundColor: C.bg2 },
  pipName: { flex: 1, fontFamily: F.semibold, fontSize: 10.5, color: C.muted },
  ladderText: { marginTop: 8, fontFamily: F.regular, fontSize: 13.5, lineHeight: 19, color: C.ink2 },
  foot: { flexDirection: 'row', gap: 10, paddingHorizontal: 22, paddingTop: 12, backgroundColor: C.bg },
});
