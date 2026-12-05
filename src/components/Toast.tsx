import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../art/Icon';
import { useStore } from '../state/store';
import { C, F } from '../theme';

/** Short confirmation pill that slides in from the top. */
export default function Toast() {
  const { ui } = useStore();
  const insets = useSafeAreaInsets();
  const y = useRef(new Animated.Value(-120)).current;
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!ui.toast) return;
    setMsg(ui.toast.msg);
    Animated.spring(y, { toValue: 0, useNativeDriver: true, friction: 8 }).start();
    const t = setTimeout(() => Animated.timing(y, { toValue: -120, duration: 300, useNativeDriver: true }).start(), 2200);
    return () => clearTimeout(t);
  }, [ui.toast, y]);

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[s.toast, { top: insets.top + 12, transform: [{ translateY: y }] }]}
    >
      <Icon name="check" size={18} color={C.yellow} />
      <Text style={s.text}>{msg}</Text>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  toast: { position: 'absolute', alignSelf: 'center', zIndex: 50, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.navy, borderRadius: 999, paddingVertical: 10, paddingLeft: 12, paddingRight: 16 },
  text: { fontFamily: F.semibold, fontSize: 14, color: '#fff' },
});
