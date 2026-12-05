import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import AttendeeCard from '../components/AttendeeCard';
import { F } from '../theme';
import type { MasterBounds } from './MasterScene';
import { useFriendProfile } from './FriendProfileContext';

interface FriendCardDetailProps {
  meeting: { place: string; time: string };
  top?: number;
  bottom?: number;
}

export function FriendCardDetail({ meeting, top = 144, bottom = 86 }: FriendCardDetailProps) {
  const profile = useFriendProfile();
  return <ScrollView
    testID="friend-card-detail"
    style={[styles.viewport, { top, bottom }]}
    contentContainerStyle={styles.content}
    directionalLockEnabled
    nestedScrollEnabled
    contentInsetAdjustmentBehavior="never"
  >
    <AttendeeCard p={profile} showAllTags showInterestHint={false} />
    <View style={styles.meeting}>
      <Text style={styles.meetingLabel}>WHERE YOU MET</Text>
      <Text style={styles.meetingPlace}>{meeting.place}</Text>
      <Text style={styles.meetingTime}>{meeting.time}</Text>
    </View>
  </ScrollView>;
}

export function FriendCardTile({ bounds }: { bounds: MasterBounds }) {
  const profile = useFriendProfile();
  return <View
    testID="friend-card-tile"
    pointerEvents="none"
    style={{ position: 'absolute', left: bounds.x, top: bounds.y, width: bounds.w, height: bounds.h }}
  >
    <AttendeeCard p={profile} compact />
  </View>;
}

const styles = StyleSheet.create({
  viewport: { position: 'absolute', left: 0, right: 0 },
  content: { flexGrow: 1, justifyContent: 'center', gap: 16, paddingHorizontal: 24, paddingVertical: 14 },
  meeting: { width: '100%', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 13, gap: 6,
    backgroundColor: '#E5EFFC', borderRadius: 18 },
  meetingLabel: { fontFamily: F.bold, fontSize: 12, color: '#293F77', textAlign: 'center' },
  meetingPlace: { fontFamily: F.bold, fontSize: 16, color: '#293F77', textAlign: 'center' },
  meetingTime: { fontFamily: F.medium, fontSize: 15, color: '#43536C', textAlign: 'center' },
});
