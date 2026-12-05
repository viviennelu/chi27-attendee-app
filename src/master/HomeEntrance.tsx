import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import Robot from '../art/Robot';
import { useReducedMotion } from '../components/Screen';
import { useStore, type Rect } from '../state/store';
import { F } from '../theme';
import { entrancePoses, entranceTiming, entranceTransforms, retargetEntrance, type EntranceTrack } from './entranceGeometry';

const message = 'I’m ready to explore\nCHI 2027!';
const { cover, depart, done } = entranceTiming;
const coverTimes = [0, cover / done, depart / done, .96, 1], coverOpacity = [0, 1, 1, 0, 0];
const textTimes = [0, .08, .16, .63, depart / done, 1], textOpacity = [0, 0, 1, 1, 0, 0];
const web = Platform.OS === 'web' && typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function';

/** Reserve the final line breaks while typing so the words do not recenter on every letter. */
function Greeting() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const began = Date.now();
    const timer = setInterval(() => {
      const length = Math.min(message.length, Math.max(0, Math.floor((Date.now() - began - 240) / 34)));
      setCount(length);
      if (length === message.length) clearInterval(timer);
    }, 34);
    return () => clearInterval(timer);
  }, []);
  return <Text accessibilityLabel={message.replace('\n', ' ')} allowFontScaling={false} style={styles.greeting}>
    {message.slice(0, count)}<Text style={styles.untyped}>{message.slice(count)}</Text>
  </Text>;
}

type AnimatedRef = React.RefObject<React.ComponentRef<typeof View> | null>;
function playOnWeb(ref: AnimatedRef, keyframes: Keyframe[], elapsed: number) {
  const element = ref.current as unknown as HTMLElement;
  const animation = element.animate(keyframes, { duration: done, fill: 'both' });
  animation.currentTime = elapsed;
  return animation;
}
const opacityKeys = (times: number[], values: number[]): Keyframe[] =>
  times.map((offset, i) => ({ offset, opacity: values[i] }));
const curtainKeys = opacityKeys(coverTimes, coverOpacity), titleKeys = opacityKeys(textTimes, textOpacity);

interface Props {
  source: Rect | null;
  home: Rect;
  viewport: Rect;
  onCovered: () => void;
  onDone: () => void;
}

/** One customized robot is visible during the whole handoff; the Home stage is already laid out behind it. */
export default function HomeEntrance({ source, home, viewport, onCovered, onDone }: Props) {
  const { p } = useStore();
  const reduced = useReducedMotion();
  const actor = useRef<React.ComponentRef<typeof View>>(null);
  const curtain = useRef<React.ComponentRef<typeof View>>(null);
  const title = useRef<React.ComponentRef<typeof View>>(null);
  const progress = useRef(new Animated.Value(0)).current;
  const startTime = useRef<number | null>(null);
  const callbacks = useRef({ onCovered, onDone });
  callbacks.current = { onCovered, onDone };
  const poses = useMemo(() => entrancePoses(source, home, viewport), [source, home, viewport]);
  const previousTrack = useRef<EntranceTrack | null>(null);
  const track = useMemo(() => {
    const base = { ...poses.greeting, x: viewport.x + poses.greeting.x, y: viewport.y + poses.greeting.y };
    const next = { keys: entranceTransforms(poses), base };
    if (previousTrack.current && startTime.current !== null) {
      next.keys = retargetEntrance(previousTrack.current, next, performance.now() - startTime.current);
    }
    return next;
  }, [poses, viewport]);
  useLayoutEffect(() => { previousTrack.current = track; }, [track]);
  const steps = track.keys;
  const motion = useMemo(() => {
    const inputRange = steps.map(pose => pose.offset);
    const axis = (key: 'x' | 'y' | 'sx' | 'sy') => web ? steps[0][key] :
      progress.interpolate({ inputRange, outputRange: steps.map(pose => pose[key]) });
    return [{ translateX: axis('x') }, { translateY: axis('y') }, { scaleX: axis('sx') }, { scaleY: axis('sy') }];
  }, [progress, steps]);

  useLayoutEffect(() => {
    if (reduced) { callbacks.current.onCovered(); callbacks.current.onDone(); return; }
    startTime.current = performance.now();
    const covered = setTimeout(() => callbacks.current.onCovered(), cover);
    if (web) return () => clearTimeout(covered);
    const animation = Animated.timing(progress, {
      toValue: 1, duration: done, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web', isInteraction: false,
    });
    animation.start(({ finished }) => { if (finished) callbacks.current.onDone(); });
    return () => { clearTimeout(covered); animation.stop(); };
  }, [reduced, progress]);

  useLayoutEffect(() => {
    if (!web || reduced) return;
    // A browser-bar resize updates the target without replaying the entrance.
    const elapsed = Math.min(done, performance.now() - (startTime.current ?? performance.now()));
    const transformKeys = steps.map(({ offset, x, y, sx, sy }) => ({
      offset, transform: `translate(${x}px, ${y}px) scale(${sx}, ${sy})`,
      opacity: poses.start === poses.greeting ? Math.min(1, offset * done / cover) : 1,
    }));
    const flight = playOnWeb(actor, transformKeys, elapsed);
    const backdrop = playOnWeb(curtain, curtainKeys, elapsed);
    const greeting = playOnWeb(title, titleKeys, elapsed);
    flight.onfinish = () => callbacks.current.onDone();
    return () => {
      flight.onfinish = null;
      flight.cancel(); backdrop.cancel(); greeting.cancel();
    };
  }, [reduced, steps, poses]);

  const { x, y, w, h } = poses.greeting;
  return <View style={StyleSheet.absoluteFill} testID="home-entrance" accessibilityViewIsModal>
    <Animated.View ref={curtain} style={[StyleSheet.absoluteFill, styles.curtain, {
      opacity: web ? 0 : progress.interpolate({ inputRange: coverTimes, outputRange: coverOpacity }),
    }]} />
    <Animated.View ref={title} style={[styles.title, { top: Math.max(4, (y - 78) * .52),
      opacity: web ? 0 : progress.interpolate({ inputRange: textTimes, outputRange: textOpacity }),
    }]}><Greeting /></Animated.View>
    <Animated.View ref={actor} testID="entrance-robot" style={{
      position: 'absolute', left: x, top: y, width: w, height: h, transform: motion,
      opacity: poses.start !== poses.greeting ? 1 : web ? 0 :
        progress.interpolate({ inputRange: [0, cover / done, 1], outputRange: [0, 1, 1] }),
    }}>
      <Robot name={p.name} color={p.av.c} accessory={p.av.a} width={w} height={h} cropped />
    </Animated.View>
  </View>;
}

const styles = StyleSheet.create({
  curtain: { backgroundColor: '#fff' },
  title: { position: 'absolute', left: 12, right: 12 },
  greeting: { textAlign: 'center', color: '#293f68', fontFamily: F.display, fontSize: 30, lineHeight: 36 },
  untyped: { color: 'transparent' },
});
