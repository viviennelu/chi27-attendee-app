import React, { useEffect, useRef } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, type ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import Robot from '../art/Robot';
import { cardFill } from '../components/AttendeeCard';
import MiniCard from '../components/MiniCard';
import Screen from '../components/Screen';
import { Button, Label, Panel } from '../components/ui';
import { ACCESSORIES, BODY, type BodyColor, CARD_COLORS, type CardColor } from '../data';
import { AffiliationFields, ConnectionFields, FunFactField, IdentityFields, InterestFields } from '../fields';
import { useStore } from '../state/store';
import { C, F, FAM_STRONG } from '../theme';

function Swatch({ color, selected, label, onPress, auto }: { color?: string; selected: boolean; label: string; onPress: () => void; auto?: boolean }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={[s.swRing, selected && { borderColor: C.navy }]}
    >
      {auto ? (
        // "Auto" swatch: the four interest families.
        <Svg width={36} height={36} viewBox="0 0 42 42">
          <Path d="M21 21V0A21 21 0 0 1 42 21Z" fill={FAM_STRONG.pink} />
          <Path d="M21 21H42A21 21 0 0 1 21 42Z" fill={FAM_STRONG.yellow} />
          <Path d="M21 21V42A21 21 0 0 1 0 21Z" fill={FAM_STRONG.mint} />
          <Path d="M21 21H0A21 21 0 0 1 21 0Z" fill={FAM_STRONG.blue} />
        </Svg>
      ) : (
        <View style={[s.sw, { backgroundColor: color }]} />
      )}
    </Pressable>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ paddingTop: 16 }}>
      <Text accessibilityRole="header" style={s.secTitle}>{title}</Text>
      {children}
    </View>
  );
}

export default function EditScreen() {
  const { p, ui, update, cancelEdit, saveEdit } = useStore();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => { cancelEdit(); return true; });
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.repeat && !event.isComposing && event.keyCode !== 229) {
        event.preventDefault();
        event.stopPropagation();
        cancelEdit();
      }
    };
    // React Native Web text inputs stop key events during the bubbling phase.
    if (Platform.OS === 'web') window.addEventListener('keydown', escape, true);
    return () => {
      back.remove();
      if (Platform.OS === 'web') window.removeEventListener('keydown', escape, true);
    };
  }, [cancelEdit]);

  const save = () => {
    if (!saveEdit()) scroll.current?.scrollTo({ y: 0, animated: true });
  };

  return (
    <Screen dir={ui.dir}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[s.top, { paddingTop: insets.top + 18 }]}>
          <Text accessibilityRole="header" style={s.h}>Edit profile</Text>
          <Text style={s.hint}>Changes preview live</Text>
        </View>
        <View style={s.prev}>
          <MiniCard p={p} />
        </View>
        <ScrollView ref={scroll} contentContainerStyle={s.body} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          <Section title="Name & pronouns">
            <IdentityFields />
          </Section>
          <Section title="Avatar & card">
            <Panel>
              <Label>Robot colour</Label>
              <View style={[s.swatches, { marginBottom: 18 }]} accessibilityRole="radiogroup" accessibilityLabel="Robot colour">
                {(Object.keys(BODY) as BodyColor[]).map((k) => (
                  <Swatch key={k} label={k} color={BODY[k]} selected={p.av.c === k} onPress={() => update({ av: { ...p.av, c: k } })} />
                ))}
              </View>
              <Label>Accessory</Label>
              <View style={[s.pats, { marginBottom: 18 }]} accessibilityRole="radiogroup" accessibilityLabel="Accessory">
                {ACCESSORIES.map(([a, l]) => {
                  const on = p.av.a === a;
                  return (
                    <Pressable
                      key={a}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: on }}
                      accessibilityLabel={l}
                      onPress={() => update({ av: { ...p.av, a } })}
                      style={[s.pat, on && { borderColor: C.navy, backgroundColor: '#E6ECFC' }]}
                    >
                      <Robot color={p.av.c} accessory={a} width={42} />
                      <Text style={s.patText} numberOfLines={1}>{l}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Label hint="Auto follows your first topic">Card colour</Label>
              <View style={s.swatches} accessibilityRole="radiogroup" accessibilityLabel="Card colour">
                <Swatch auto label="Automatic" selected={p.card === 'auto'} onPress={() => update({ card: 'auto' })} />
                {CARD_COLORS.map((c: CardColor) => (
                  <Swatch key={c} label={c} color={cardFill(c).strong} selected={p.card === c} onPress={() => update({ card: c })} />
                ))}
              </View>
            </Panel>
          </Section>
          <Section title="Interests">
            <InterestFields />
          </Section>
          <Section title="Affiliation">
            <AffiliationFields />
          </Section>
          <Section title="Connection to CHI">
            <ConnectionFields />
          </Section>
          <Section title="Fun fact">
            <FunFactField />
          </Section>
        </ScrollView>
        <View style={[s.foot, { paddingBottom: 18 + insets.bottom }]}>
          <Button kind="secondary" title="Cancel" onPress={cancelEdit} />
          <Button title="Save changes" icon="check" onPress={save} />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const s = StyleSheet.create({
  top: { paddingHorizontal: 22, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  h: { fontFamily: F.extrabold, fontSize: 22, color: C.ink },
  hint: { fontFamily: F.regular, fontSize: 13, color: C.muted },
  prev: { paddingHorizontal: 22, paddingBottom: 12 },
  body: { paddingHorizontal: 22, paddingBottom: 24 },
  secTitle: { fontFamily: F.extrabold, fontSize: 18, color: C.ink, marginBottom: 12 },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  swRing: { padding: 2, borderRadius: 22, borderWidth: 2.5, borderColor: 'transparent' },
  sw: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: 'rgba(37,54,107,0.25)' },
  pats: { flexDirection: 'row', gap: 8 },
  pat: { flex: 1, borderWidth: 1.5, borderColor: C.line, borderRadius: 14, backgroundColor: C.surface, paddingTop: 6, paddingBottom: 4, alignItems: 'center', gap: 2 },
  patText: { fontFamily: F.semibold, fontSize: 10.5, color: C.ink },
  foot: { flexDirection: 'row', gap: 10, paddingHorizontal: 22, paddingTop: 12, backgroundColor: C.bg },
});
