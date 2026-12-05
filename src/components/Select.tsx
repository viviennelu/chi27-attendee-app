import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../art/Icon';
import { C, F, R } from '../theme';

type Props = {
  value: string;
  options: string[];
  placeholder: string;
  title: string;
  onChange: (v: string) => void;
};

/** Single-select dropdown: a field that opens a bottom sheet of options. */
export default function Select({ value, options, placeholder, title, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}: ${value || 'not chosen'}`}
        accessibilityHint="Opens a list of options"
        onPress={() => setOpen(true)}
        style={s.field}
      >
        <Text numberOfLines={1} style={[s.value, !value && s.placeholder]}>
          {value || placeholder}
        </Text>
        <Icon name="down" color={C.navy} />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={s.scrim} onPress={() => setOpen(false)} accessibilityLabel="Close" />
        <View style={[s.sheet, { paddingBottom: 12 + insets.bottom }]}>
          <View style={s.grab} />
          <Text accessibilityRole="header" style={s.title}>{title}</Text>
          <ScrollView style={{ maxHeight: 420 }} accessibilityRole="radiogroup">
            {options.map((o) => {
              const on = o === value;
              return (
                <Pressable
                  key={o}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  onPress={() => {
                    onChange(o);
                    setOpen(false);
                  }}
                  style={({ pressed }) => [s.row, on && s.rowOn, pressed && { backgroundColor: C.surface2 }]}
                >
                  <Text style={[s.rowText, on && { fontFamily: F.bold }]}>{o}</Text>
                  {on && <Icon name="check" size={18} color={C.navy} />}
                </Pressable>
              );
            })}
          </ScrollView>
          {!!value && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                onChange('');
                setOpen(false);
              }}
              style={s.clear}
            >
              <Text style={s.clearText}>Clear selection</Text>
            </Pressable>
          )}
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  field: { minHeight: 50, borderRadius: 14, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.surface, paddingLeft: 16, paddingRight: 14, flexDirection: 'row', alignItems: 'center', gap: 8 },
  value: { flex: 1, fontFamily: F.semibold, fontSize: 15, color: C.ink },
  placeholder: { fontFamily: F.medium, color: C.muted },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(16,19,42,0.35)' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 16, paddingTop: 8 },
  grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: C.line, marginBottom: 12 },
  title: { fontFamily: F.bold, fontSize: 17, color: C.ink, marginBottom: 8, paddingHorizontal: 6 },
  row: { minHeight: 48, borderRadius: 12, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowOn: { backgroundColor: '#E6ECFC' },
  rowText: { fontFamily: F.medium, fontSize: 15, color: C.ink, flexShrink: 1 },
  clear: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 4, borderRadius: R },
  clearText: { fontFamily: F.semibold, fontSize: 14, color: C.muted, textDecorationLine: 'underline' },
});
