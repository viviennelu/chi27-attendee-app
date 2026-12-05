import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Robot from '../art/Robot';
import { robotCrop } from '../art/robotGeometry';
import { cardFill } from '../components/AttendeeCard';
import { cardColor } from '../state/profile';
import { useStore } from '../state/store';
import { useFriendProfile } from './FriendProfileContext';
import type { MasterLayer } from './MasterScene';

export function isConnectionAvatar(layer: MasterLayer) {
  return layer.asset === 'connection-avatar/self' || layer.asset === 'connection-avatar/friend';
}

export const ConnectionAvatar = memo(function ConnectionAvatar({ layer, width }: {
  layer: MasterLayer; width: number;
}) {
  const { p } = useStore();
  const friend = useFriendProfile();
  const person = layer.asset === 'connection-avatar/self' ? p : friend;
  const diameter = Math.min(width, layer.h);
  const height = diameter * .84;
  return <View style={[styles.badge, { width, height: layer.h, borderRadius: diameter / 2,
    backgroundColor: cardFill(cardColor(person)).tint }]}>
    <Robot cropped name={person.name} color={person.av.c} accessory={person.av.a}
      width={height * robotCrop.w / robotCrop.h} height={height} />
  </View>;
});

const styles = StyleSheet.create({
  badge: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
