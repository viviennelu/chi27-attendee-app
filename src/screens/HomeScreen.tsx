/*
 * Home, following the team's "Home — Monday (Updated)" frame: today's schedule card with a
 * suggestion drawn from the attendee's interests, the points meter, and the skyline scene where
 * the attendee's own robot walks in from the left.
 */
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import Icon, { type IconName } from '../art/Icon';
import Robot from '../art/Robot';
import { FooterWave, Platform, Skyline } from '../art/Scenery';
import Screen, { useReducedMotion } from '../components/Screen';
import { LinkButton } from '../components/ui';
import { topRecommendation } from '../state/profile';
import { useStore } from '../state/store';
import { C, F } from '../theme';

const SCENE_W = 390;
const SCENE_H = 454;

function GlassButton({ icon, x, y, size, label, onPress }: { icon: IconName; x: number; y: number; size: number; label: string; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={onPress ? label : `${label}, coming soon`}
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={[s.glass, { left: x, top: y, width: size, height: size, borderRadius: size / 2 }]}
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={`g${x}${y}`} cx="34%" cy="28%" r="80%">
            <Stop offset="0" stopColor="#FFFFFF" />
            <Stop offset="0.18" stopColor="#FFFFFF" />
            <Stop offset="0.45" stopColor="#EEEAFF" />
            <Stop offset="1" stopColor="#B9B6EA" />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2 - 0.75} fill={`url(#g${x}${y})`} stroke="#F0F1FF" strokeWidth={1.5} />
      </Svg>
      <View style={{ zIndex: 1 }}>
        <Icon name={icon} size={size > 70 ? 34 : 26} color="#2A3F6E" />
      </View>
    </Pressable>
  );
}

export default function HomeScreen() {
  const { p, ui, setUi, navigate, startEdit, restart, toast } = useStore();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [w, setW] = useState(SCENE_W);
  const enter = useRef(new Animated.Value(ui.enterAnim && !reduced ? -282 : 0)).current;
  const bubble = useRef(new Animated.Value(0)).current;
  const bar = useRef(new Animated.Value(0)).current;
  const { session, why } = topRecommendation(p);
  const first = p.name.trim().split(/\s+/)[0] || 'friend';

  useEffect(() => {
    Animated.timing(enter, { toValue: 0, duration: 650, useNativeDriver: true }).start(() => {
      if (ui.enterAnim) setUi({ enterAnim: false });
    });
    Animated.sequence([Animated.delay(700), Animated.timing(bubble, { toValue: 1, duration: 400, useNativeDriver: true })]).start();
    Animated.timing(bar, { toValue: Math.max(2, p.pts / 5), duration: 800, useNativeDriver: false }).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const k = w / SCENE_W;
  const openCard = () => {
    setUi({ from: 'view' });
    navigate('profile', 'fwd');
  };

  return (
    <Screen dir={ui.dir === 'none' ? 'none' : ui.dir} style={{ backgroundColor: '#fff' }}>
      <ScrollView
        bounces={false}
        contentContainerStyle={{ flexGrow: 1 }}
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
      >
        <View style={[s.links, { top: insets.top + 4 }]}>
          <LinkButton small title="Edit profile" color="#526B96" onPress={startEdit} />
          <LinkButton small title="Restart onboarding (demo)" color={C.muted} onPress={restart} />
        </View>
        <View style={[s.top, { paddingTop: insets.top + 47 }]}>
          <LinearGradient colors={['#F1F3FE', '#E6EAFB']} style={s.sched}>
            <Text accessibilityRole="header" style={s.date}>Monday, November 23</Text>
            <View style={s.days} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d, i) => (
                <Text key={d} style={[s.day, i === 0 && s.dayOn]}>{d}</Text>
              ))}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${session.t}, ${session.when}, ${session.room}`}
              onPress={() => toast('Session details arrive with the full programme')}
              style={s.ev}
            >
              <View style={s.evN}><Text style={s.evNText}>01</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={s.evT}>{session.t}</Text>
                <Text style={s.evK}>{session.fmt.split(' ')[0]}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={s.evTm}>{session.when}</Text>
                <Text style={s.evRm}>{session.room}</Text>
                <Text style={s.evMore}>Explore more ›</Text>
              </View>
            </Pressable>
            <Text style={s.why}>{why}</Text>
            <View style={s.meter}>
              <View style={s.pb}>
                <Text style={s.pbText}>{p.pts} points</Text>
                <View style={s.pbTail} />
              </View>
              <LinearGradient colors={['#FFD463', '#ED9C26']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.trk}>
                <View style={s.trkIn}>
                  <Animated.View style={{ height: '100%', width: bar.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) }}>
                    <LinearGradient colors={['#FFD463', '#ED9C26']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, borderRadius: 4 }} />
                  </Animated.View>
                </View>
              </LinearGradient>
              <View style={s.rw} accessibilityLabel="Reward at 500 points">
                <Icon name="cards" size={18} color="#fff" />
                <Text style={s.rwText}>500</Text>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Scene is laid out in the team frame's 390-pt coordinates, then scaled to the screen width. */}
        <View style={{ marginTop: 'auto', height: SCENE_H * k, width: w }}>
          <View
            style={{
              position: 'absolute',
              width: SCENE_W,
              height: SCENE_H,
              left: (w - SCENE_W) / 2,
              top: (SCENE_H * k - SCENE_H) / 2,
              transform: [{ scale: k }],
            }}
          >
            <View style={{ position: 'absolute', left: 0, top: 0 }}><Skyline width={SCENE_W} /></View>
            <View style={{ position: 'absolute', left: 0, bottom: 0 }}><FooterWave width={SCENE_W} height={254 + insets.bottom / k} /></View>
            <View style={{ position: 'absolute', left: 96, top: 228 }}><Platform width={204} /></View>
            <Animated.View style={{ position: 'absolute', left: 110, top: 26, zIndex: 2, transform: [{ translateX: enter }] }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Open your card" onPress={openCard}>
                <Robot color={p.av.c} accessory={p.av.a} name={p.name} width={172} />
              </Pressable>
            </Animated.View>
            <Animated.Text
              style={[s.bubble, { opacity: bubble, transform: [{ translateY: bubble.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }]}
            >
              I’m {first}!
            </Animated.Text>
            <Svg width={44} height={30} viewBox="0 0 44 30" style={{ position: 'absolute', left: 173, top: 296, zIndex: 3 }}>
              <Path d="M12 6l10 8 10-8M12 16l10 8 10-8" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
            <GlassButton icon="people" x={305} y={238} size={46} label="Friends" />
            <GlassButton icon="cards" x={305} y={291} size={46} label="Card gallery: your card" onPress={openCard} />
            <GlassButton icon="menu" x={44} y={356} size={54} label="Menu" />
            <GlassButton icon="qr" x={168} y={356} size={54} label="Scan" />
            <GlassButton icon="calendar" x={285} y={345} size={85} label="My schedule" />
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  links: { position: 'absolute', left: 22, right: 22, zIndex: 3, flexDirection: 'row', justifyContent: 'space-between' },
  top: { paddingHorizontal: 19, zIndex: 2 },
  sched: { borderWidth: 1.5, borderColor: '#fff', borderRadius: 24, paddingTop: 18, paddingHorizontal: 15, paddingBottom: 16, shadowColor: '#283164', shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 5 },
  date: { fontFamily: F.display, fontSize: 19, color: '#2B2B2B', textAlign: 'center' },
  days: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 18, marginTop: 8, marginBottom: 14 },
  day: { fontFamily: 'Rubik_400Regular', fontSize: 11, color: '#2B2B2B' },
  dayOn: { fontFamily: F.display, backgroundColor: '#2E4EA2', color: '#fff', borderRadius: 14, paddingHorizontal: 9, paddingVertical: 8, overflow: 'hidden' },
  ev: { flexDirection: 'row', gap: 8, backgroundColor: '#fff', borderWidth: 1.3, borderColor: '#8CB0F0', borderRadius: 10, paddingVertical: 10, paddingLeft: 10, paddingRight: 12 },
  evN: { width: 25, height: 25, borderRadius: 13, backgroundColor: '#9CBDFF', alignItems: 'center', justifyContent: 'center' },
  evNText: { fontFamily: F.display, fontSize: 11, color: '#1F2B4A' },
  evT: { fontFamily: F.display, fontSize: 15, lineHeight: 18, color: '#1F2B4A' },
  evK: { fontFamily: F.display, fontSize: 12, color: '#7FA6F5', marginTop: 3 },
  evTm: { fontFamily: 'Rubik_400Regular', fontSize: 15, color: '#76A1F0' },
  evRm: { fontFamily: 'Rubik_400Regular', fontSize: 13.5, color: '#3D4D6B' },
  evMore: { fontFamily: F.display, fontSize: 12, color: '#526B96', marginTop: 4 },
  why: { fontFamily: F.regular, fontSize: 11.5, color: '#526B96', marginTop: 7, marginHorizontal: 4 },
  meter: { marginTop: 34, marginRight: 52, marginBottom: 4, justifyContent: 'center' },
  pb: { position: 'absolute', left: 0, top: -29, backgroundColor: '#E9AA35', borderRadius: 11, paddingHorizontal: 9, paddingVertical: 4 },
  pbText: { fontFamily: F.display, fontSize: 12, color: '#fff' },
  pbTail: { position: 'absolute', left: 16, bottom: -4, width: 10, height: 10, backgroundColor: '#E9AA35', transform: [{ rotate: '45deg' }], zIndex: -1 },
  trk: { height: 12, borderRadius: 6, padding: 2 },
  trkIn: { flex: 1, borderRadius: 4.5, backgroundColor: '#E8E8E8', overflow: 'hidden' },
  rw: { position: 'absolute', right: -52, width: 52, height: 52, borderRadius: 26, backgroundColor: '#E9AA35', alignItems: 'center', justifyContent: 'center', gap: 3 },
  rwText: { fontFamily: F.display, fontSize: 12, color: '#fff' },
  bubble: { position: 'absolute', left: 254, top: 40, zIndex: 3, backgroundColor: '#fff', borderWidth: 1.5, borderColor: C.line, borderRadius: 14, paddingHorizontal: 11, paddingVertical: 7, fontFamily: F.display, fontSize: 13, color: C.teamInk, overflow: 'hidden' },
  glass: { position: 'absolute', zIndex: 3, alignItems: 'center', justifyContent: 'center', shadowColor: '#283164', shadowOpacity: 0.32, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
});
