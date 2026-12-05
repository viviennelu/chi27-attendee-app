import React, { useMemo, useRef } from 'react';
import { KeyboardAvoidingView, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../art/Icon';
import Screen from '../components/Screen';
import { Question } from '../components/ui';
import { QUESTIONS, STEPS } from '../data';
import { AffiliationFields, ConnectionFields, FunFactField, IdentityFields, InterestFields } from '../fields';
import { answered } from '../state/profile';
import { useStore } from '../state/store';
import { C, F } from '../theme';

function Progress() {
  const { p, goStep } = useStore();
  return (
    <View style={s.prog} accessibilityLabel="Progress">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const cur = n === p.step;
        const skipped = !!p.skipped[n] && !answered(p, n);
        const done = n <= p.visited && answered(p, n);
        const status = cur ? 'current step' : skipped ? 'skipped' : done ? 'completed' : n <= p.visited ? 'visited' : 'not started';
        const disabled = n > p.visited || cur;
        return (
          <Pressable
            key={label}
            disabled={disabled}
            onPress={() => goStep(n)}
            accessibilityRole="button"
            accessibilityLabel={`Step ${n}, ${label}: ${status}`}
            accessibilityState={{ disabled, selected: cur }}
            style={s.seg}
          >
            <View
              style={[
                s.segBar,
                done && { backgroundColor: C.navy },
                skipped && s.segSkipped,
                cur && { backgroundColor: C.yellow, borderWidth: 0 },
              ]}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

export default function StepScreen() {
  const store = useStore();
  const { p, ui, goStep, finishOnboarding, navigate } = store;
  const insets = useSafeAreaInsets();
  const n = p.step;

  const next = () => (n < 5 ? goStep(n + 1) : finishOnboarding());
  const back = () => (n === 1 ? navigate('welcome', 'bwd') : goStep(n - 1));

  // Swipe left/right anywhere on the question to move between steps.
  const nav = useRef({ next, back });
  nav.current = { next, back };
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 1.6,
        onPanResponderRelease: (_, g) => {
          if (Math.abs(g.dx) > 70) (g.dx < 0 ? nav.current.next : nav.current.back)();
        },
      }),
    [],
  );

  const fields =
    n === 1 ? <IdentityFields onSubmit={next} /> : n === 2 ? <InterestFields /> : n === 3 ? <AffiliationFields /> : n === 4 ? <ConnectionFields /> : <FunFactField />;

  return (
    <Screen dir={ui.dir} key={n}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[s.top, { paddingTop: insets.top + 18 }]}>
          <View style={s.topRow}>
            <Text style={s.mark} accessibilityLabel={`CHI 2027. Step ${n} of 5, ${STEPS[n - 1]}`}>CHI 2027</Text>
            {n > 1 && !answered(p, n) && (
              <Pressable accessibilityRole="button" onPress={next} hitSlop={8} style={s.skip}>
                <Text style={s.skipText}>Skip</Text>
              </Pressable>
            )}
          </View>
          <Progress />
        </View>
        <View style={{ flex: 1 }} {...pan.panHandlers}>
          <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
            <Question>{QUESTIONS[n - 1]}</Question>
            {fields}
          </ScrollView>
        </View>
        <View style={[s.foot, { paddingBottom: 14 + insets.bottom }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={n === 1 ? 'Back to welcome' : `Back to step ${n - 1}`}
            onPress={back}
            style={({ pressed }) => [s.navBack, pressed && { backgroundColor: C.surface }]}
          >
            <Icon name="left" size={22} color={C.navy} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={n === 5 ? 'Create my card' : `Next: step ${n + 1}`}
            onPress={next}
            style={({ pressed }) => [s.navNext, n === 5 && { backgroundColor: C.yellow }, pressed && { transform: [{ scale: 0.94 }] }]}
          >
            <Icon name={n === 5 ? 'check' : 'right'} size={22} color={n === 5 ? C.ink : '#fff'} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const s = StyleSheet.create({
  top: { paddingHorizontal: 22, paddingBottom: 10 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  mark: { fontFamily: F.extrabold, fontSize: 12, color: C.navy, backgroundColor: C.surface, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, overflow: 'hidden' },
  skip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  skipText: { fontFamily: F.semibold, fontSize: 14, color: C.navy, textDecorationLine: 'underline' },
  prog: { flexDirection: 'row', gap: 6, marginTop: 8 },
  seg: { flex: 1, height: 24, justifyContent: 'center' },
  segBar: { height: 6, borderRadius: 99, backgroundColor: C.bg2 },
  segSkipped: { backgroundColor: 'transparent', borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.navy2, height: 7 },
  body: { paddingHorizontal: 22, paddingTop: 4, paddingBottom: 24 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22, paddingTop: 8, backgroundColor: C.bg },
  navBack: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  navNext: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: C.navy, shadowColor: C.navy, shadowOpacity: 0.4, shadowRadius: 8, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
});
