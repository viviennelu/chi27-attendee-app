import React, { forwardRef } from 'react';
import { StyleSheet, Text, View, type ViewInstance } from 'react-native';
import Icon from '../art/Icon';
import Robot from '../art/Robot';
import { QrPlaceholder } from '../art/Scenery';
import type { CardColor } from '../data';
import { affText, attendText, cardColor, type AttendeeCardProfile, pronText, roleText, tagList } from '../state/profile';
import { C, F, FAM_STRONG, FAM_TINT } from '../theme';
import { Tag } from './ui';

const CARD_FILL: Record<CardColor, { strong: string; tint: string }> = {
  pink: { strong: FAM_STRONG.pink, tint: FAM_TINT.pink },
  blue: { strong: FAM_STRONG.blue, tint: FAM_TINT.blue },
  mint: { strong: FAM_STRONG.mint, tint: FAM_TINT.mint },
  yellow: { strong: FAM_STRONG.yellow, tint: FAM_TINT.yellow },
  lilac: { strong: FAM_STRONG.custom, tint: FAM_TINT.custom },
  navy: { strong: '#9FAAD3', tint: '#E3E6F4' },
};
export const cardFill = (c: CardColor) => CARD_FILL[c];

type Props = {
  p: AttendeeCardProfile;
  /** Hide the robot (used while it flies out during the handoff). */
  hideRobot?: boolean;
  /** The scrollable sharing view has room for every selected tag. */
  showAllTags?: boolean;
  compact?: boolean;
  showInterestHint?: boolean;
};

/** The collectible attendee card generated from the onboarding answers. */
const AttendeeCard = forwardRef<ViewInstance, Props>(function AttendeeCard({
  p, hideRobot, showAllTags, compact = false, showInterestHint = true,
}, robotRef) {
  const fill = cardFill(cardColor(p));
  const pro = pronText(p);
  const aff = affText(p);
  const att = attendText(p);
  const tags = tagList(p);
  const shown = showAllTags ? tags : tags.slice(0, 6);
  const rest = tags.length - shown.length;
  const label = `Attendee card for ${p.name || 'you'}`;
  const header = (
    <View style={[s.top, compact && s.compactHeader, { backgroundColor: fill.strong }]}>
      <View style={{ flex: 1 }}>
        <Text style={s.name} numberOfLines={compact ? 1 : undefined}>{p.name.trim() || 'Your name'}</Text>
        {!compact && !!pro && <Text style={s.pro}>{pro}</Text>}
      </View>
      <View style={s.rarity} accessibilityLabel="Rarity: 1st Edition">
        <View style={s.diamond} />
        <Text style={s.rarityText}>1st Edition</Text>
      </View>
    </View>
  );
  if (compact) {
    return <View style={[s.card, s.compact]} accessibilityLabel={label}>
      {header}
      <View style={s.compactBody}>
        <View style={[s.compactArt, { backgroundColor: fill.tint }]}>
          <Robot name={p.name} color={p.av.c} accessory={p.av.a} width={60} />
        </View>
        <View style={s.compactDetails}>
          <Text style={s.compactRole} numberOfLines={1}>{roleText(p)}</Text>
          {!!aff && <Text style={s.compactAff} numberOfLines={1}>{aff}</Text>}
          {!!p.fun.trim() && <Text style={s.compactTagline} numberOfLines={2}>{p.fun.trim()}</Text>}
        </View>
      </View>
    </View>;
  }
  return (
    <View style={s.card} accessibilityLabel={label}>
      {header}
      <View style={[s.art, { backgroundColor: fill.tint }]}>
        <Text style={s.no}>No. {p.no}</Text>
        <View ref={robotRef} collapsable={false} style={{ marginTop: 10, opacity: hideRobot ? 0 : 1 }}>
          <Robot color={p.av.c} accessory={p.av.a} name={p.name} width={104} />
        </View>
        <Text style={s.ed}>CHI 2027</Text>
      </View>
      <View style={s.type}>
        <Text style={s.typeText}>
          <Text style={{ fontFamily: F.bold }}>{roleText(p)}</Text>
          {!!att && <Text style={{ color: C.muted }}>{' · ' + att}</Text>}
        </Text>
        {!!aff && (
          <View style={s.aff}>
            <Icon name="building" size={13} color={C.ink2} />
            <Text style={s.affText}>{aff}</Text>
          </View>
        )}
      </View>
      {(shown.length > 0 || showInterestHint || !!p.fun.trim()) && <View style={s.box}>
        <View style={s.tags}>
          {shown.length ? (
            shown.map((t) => <Tag key={t.kind + t.label} label={t.label} kind={t.kind} />)
          ) : showInterestHint ? (
            <Text style={{ fontFamily: F.regular, fontSize: 12, color: C.muted }}>Interests you pick will show here</Text>
          ) : null}
          {rest > 0 && <Tag label={`+${rest} more`} kind="more" />}
        </View>
        {!!p.fun.trim() && <Text style={s.fun}>{p.fun.trim()}</Text>}
      </View>}
      <View style={s.foot}>
        <View style={s.qr}>
          <QrPlaceholder seed={p.name + p.no} size={36} />
        </View>
        <Text style={s.footText}>
          <Text style={{ fontFamily: F.bold, color: C.ink }}>Scan to collect</Text>
          {'\n'}QR sharing arrives at CHI
        </Text>
        <Text style={s.series}>Series 1{'\n'}Common</Text>
      </View>
    </View>
  );
});
export default AttendeeCard;

const s = StyleSheet.create({
  compact: { maxWidth: '100%', height: '100%', borderRadius: 18, shadowRadius: 6, shadowOpacity: .13, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  compactHeader: { paddingTop: 7, paddingBottom: 7 },
  compactBody: { flex: 1, flexDirection: 'row', borderTopWidth: 1.5, borderColor: C.navy },
  compactArt: { width: 78, alignItems: 'center', justifyContent: 'center', borderRightWidth: 1, borderColor: C.line },
  compactDetails: { flex: 1, minWidth: 0, justifyContent: 'center', paddingHorizontal: 12 },
  compactRole: { fontFamily: F.bold, fontSize: 13, lineHeight: 17, color: C.ink },
  compactAff: { fontFamily: F.regular, fontSize: 12, lineHeight: 16, color: C.ink2 },
  compactTagline: { marginTop: 5, fontFamily: F.medium, fontSize: 13, lineHeight: 17, color: C.ink2 },
  card: { width: '100%', maxWidth: 300, alignSelf: 'center', backgroundColor: C.surface, borderWidth: 2, borderColor: C.navy, borderRadius: 22, overflow: 'hidden', shadowColor: C.navy, shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 10 }, elevation: 6 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 10 },
  name: { fontFamily: F.display, fontSize: 19, lineHeight: 21, color: C.ink },
  pro: { fontFamily: F.medium, fontSize: 12, color: C.ink2 },
  rarity: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.surface, borderRadius: 999, paddingVertical: 4, paddingLeft: 7, paddingRight: 9 },
  diamond: { width: 8, height: 8, borderRadius: 2, backgroundColor: C.yellow, transform: [{ rotate: '45deg' }] },
  rarityText: { fontFamily: F.bold, fontSize: 10.5, color: C.navy },
  art: { height: 150, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderTopWidth: 1.5, borderBottomWidth: 1.5, borderColor: C.navy },
  no: { position: 'absolute', left: 10, top: 9, fontFamily: F.bold, fontSize: 10.5, backgroundColor: C.surface, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, color: C.navy, overflow: 'hidden' },
  ed: { position: 'absolute', right: 10, bottom: 9, fontFamily: F.extrabold, fontSize: 10.5, color: '#fff', backgroundColor: C.navy, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, overflow: 'hidden' },
  type: { paddingHorizontal: 14, paddingTop: 9 },
  typeText: { fontFamily: F.regular, fontSize: 12.5, lineHeight: 17, color: C.ink },
  aff: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  affText: { fontFamily: F.regular, fontSize: 12.5, color: C.ink2, flexShrink: 1 },
  box: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 12 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  fun: { marginTop: 10, fontFamily: F.regular, fontSize: 12.5, lineHeight: 18, color: C.ink2, backgroundColor: C.surface2, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, overflow: 'hidden' },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 9, borderTopWidth: 1, borderTopColor: C.bg },
  qr: { width: 42, height: 42, borderRadius: 6, padding: 3, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line },
  footText: { flex: 1, fontFamily: F.regular, fontSize: 11, lineHeight: 15, color: C.ink2 },
  series: { fontFamily: F.bold, fontSize: 11, lineHeight: 15, color: C.navy, textAlign: 'right' },
});
