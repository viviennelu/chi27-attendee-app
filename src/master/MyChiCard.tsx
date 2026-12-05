import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import AttendeeCard from '../components/AttendeeCard';
import { LinkButton } from '../components/ui';
import { useStore } from '../state/store';

export const MY_CHI_CARD_SCENE = '315:56181';

// These are the example profile, QR and biography inside Figma's personal-card
// panel. The panel, header, tabs and their original touch targets belong to Connect.
const exampleProfile = new Set([
  '315:56212', '315:56213', '315:56214', '315:56215', '315:56216', '315:56217',
  '315:56426', '315:56427', '315:56428', '315:56429', '315:56430', '315:56431',
]);

export function myChiCardLayers<T extends { id: string }>(sceneId: string, layers: readonly T[]): readonly T[] {
  return sceneId === MY_CHI_CARD_SCENE ? layers.filter(layer => !exampleProfile.has(layer.id)) : layers;
}

/** The shared attendee card subscribes to the same persistent profile as onboarding. */
export default function MyChiCard() {
  const { p, startEdit } = useStore();
  return <>
    <LinkButton title="Edit" icon="pen" onPress={startEdit} style={styles.edit} />
    <ScrollView
      testID="connect-attendee-card"
      style={styles.viewport}
      contentContainerStyle={styles.content}
      directionalLockEnabled
      contentInsetAdjustmentBehavior="never"
    >
      <AttendeeCard p={p} showAllTags />
    </ScrollView>
  </>;
}

const styles = StyleSheet.create({
  // Coordinates use the intrinsic Master canvas. Its existing stage scales
  // these and the tab hit areas together on short and narrow phones.
  edit: { position: 'absolute', top: 41, right: 20, minWidth: 62, minHeight: 54, justifyContent: 'center' },
  viewport: { position: 'absolute', top: 174, bottom: 30, left: 20, right: 20 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 24 },
});
