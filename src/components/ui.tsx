import React, { forwardRef, useEffect, useRef, useState } from 'react';
import {
  Animated, Pressable, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputInstance, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native';
import Icon, { type IconName } from '../art/Icon';
import { C, F, FAM_STRONG, FAM_TINT, type Family, R } from '../theme';

/* ---------- text ---------- */

export function Question({ children }: { children: string }) {
  return (
    <Text accessibilityRole="header" style={s.question}>
      {children}
    </Text>
  );
}

export function Label({ children, optional, required, hint, nativeID }: {
  children: string; optional?: boolean; required?: boolean; hint?: string; nativeID?: string;
}) {
  const tail = hint ?? (required ? 'Required' : optional ? 'Optional' : '');
  return (
    <View style={s.labelRow}>
      <Text style={s.label} nativeID={nativeID}>{children}</Text>
      {!!tail && <Text style={s.labelTail}>{tail}</Text>}
    </View>
  );
}

export function Panel({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.panel, style]}>{children}</View>;
}

export function SectionHeader({ title, count }: { title: string; count?: number }) {
  return (
    <View style={s.secHead}>
      <Text accessibilityRole="header" style={s.secTitle}>{title}</Text>
      {count !== undefined && (
        <Text style={[s.count, count > 0 && s.countOn]} accessibilityLiveRegion="polite">
          {count} selected
        </Text>
      )}
    </View>
  );
}

/* ---------- buttons ---------- */

type BtnKind = 'primary' | 'secondary' | 'yellow';
export function Button({ title, onPress, kind = 'primary', icon, iconLeft, style, accessibilityLabel }: {
  title: string; onPress: () => void; kind?: BtnKind; icon?: IconName; iconLeft?: IconName;
  style?: StyleProp<ViewStyle>; accessibilityLabel?: string;
}) {
  const fg = kind === 'primary' ? '#fff' : kind === 'yellow' ? C.ink : C.navy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [s.btn, s[`btn_${kind}`], pressed && { transform: [{ scale: 0.98 }] }, style]}
    >
      {iconLeft && <Icon name={iconLeft} color={fg} />}
      <Text style={[s.btnText, { color: fg }]}>{title}</Text>
      {icon && <Icon name={icon} color={fg} />}
    </Pressable>
  );
}

export function LinkButton({ title, onPress, color = C.navy, icon, style, small }: {
  title: string; onPress: () => void; color?: string; icon?: IconName; style?: StyleProp<ViewStyle>; small?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={[s.link, style]}>
      {icon && <Icon name={icon} size={16} color={color} />}
      <Text style={[s.linkText, { color }, small && { fontSize: 12 }]}>{title}</Text>
    </Pressable>
  );
}

/* ---------- chips ---------- */

export function Chip({ label, selected, onPress, family, radio, dashed, icon }: {
  label: string; selected: boolean; onPress: () => void; family?: Family; radio?: boolean; dashed?: boolean; icon?: IconName;
}) {
  const bg = family ? (selected ? FAM_STRONG[family] : FAM_TINT[family]) : selected ? C.navy : C.surface;
  const border = family ? (selected ? C.navy : FAM_TINT[family]) : selected ? C.navy : C.line;
  const fg = !family && selected ? '#fff' : C.ink;
  return (
    <Pressable
      accessibilityRole={radio ? 'radio' : 'checkbox'}
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        s.chip,
        { backgroundColor: dashed ? 'transparent' : bg, borderColor: dashed ? C.navy2 : border, borderStyle: dashed ? 'dashed' : 'solid' },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}
    >
      {selected && !dashed && <Icon name="check" size={16} color={fg} />}
      {icon && <Icon name={icon} size={16} color={fg} />}
      <Text style={[s.chipText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ children, accessibilityLabel }: { children: React.ReactNode; accessibilityLabel?: string }) {
  return (
    <View style={s.chips} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {children}
    </View>
  );
}

/** Single-select list: title + one-line description per row. */
export function OptionList<T extends string>({ options, value, onChange, accessibilityLabel }: {
  options: [T, string, string][]; value: T | ''; onChange: (v: T | '') => void; accessibilityLabel?: string;
}) {
  return (
    <View style={{ gap: 8 }} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {options.map(([v, title, desc]) => {
        const on = value === v;
        return (
          <Pressable
            key={v}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={`${title}. ${desc}`}
            onPress={() => onChange(on ? '' : v)}
            style={[s.opt, on && s.optOn]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[s.optTitle, on && { color: '#fff' }]}>{title}</Text>
              <Text style={[s.optDesc, on && { color: C.onNavyMuted }]}>{desc}</Text>
            </View>
            <View style={[s.optCheck, on && { backgroundColor: C.yellow }]}>
              {on && <Icon name="check" size={14} color={C.ink} />}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------- inputs ---------- */

type FieldProps = TextInputProps & { error?: boolean; icon?: IconName; inputStyle?: StyleProp<TextStyle> };

export const TextField = forwardRef<TextInputInstance, FieldProps>(function TextField(
  { error, icon, style, inputStyle, onFocus, onBlur, ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const shake = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!error) return;
    shake.setValue(0);
    Animated.sequence(
      [-6, 6, -6, 6, 0].map((v) => Animated.timing(shake, { toValue: v, duration: 60, useNativeDriver: true })),
    ).start();
  }, [error, shake]);
  return (
    <Animated.View style={[{ transform: [{ translateX: shake }] }, style]}>
      <TextInput
        ref={ref}
        placeholderTextColor={C.placeholder}
        onFocus={(e) => { setFocused(true); onFocus?.(e); }}
        onBlur={(e) => { setFocused(false); onBlur?.(e); }}
        style={[
          s.input,
          icon && { paddingLeft: 46 },
          focused && s.inputFocus,
          error && s.inputErr,
          inputStyle,
        ]}
        {...rest}
      />
      {icon && (
        <View pointerEvents="none" style={s.inputIcon}>
          <Icon name={icon} color={C.muted} />
        </View>
      )}
    </Animated.View>
  );
});

export function Help({ children, error }: { children: string; error?: boolean }) {
  if (error)
    return (
      <View style={s.errRow} accessibilityLiveRegion="assertive">
        <Icon name="warn" size={16} color={C.error} />
        <Text style={s.errText}>{children}</Text>
      </View>
    );
  return <Text style={s.help}>{children}</Text>;
}

/* ---------- card tags ---------- */

export function Tag({ label, kind, small }: { label: string; kind: Family | 'exp' | 'more'; small?: boolean }) {
  const bg = kind === 'exp' || kind === 'more' ? (kind === 'more' ? C.surface2 : 'transparent') : FAM_STRONG[kind];
  return (
    <Text
      style={[
        s.tag,
        { backgroundColor: bg },
        kind === 'exp' && { borderWidth: 1, borderColor: C.lilac },
        small && { fontSize: 10, paddingHorizontal: 7, paddingVertical: 2 },
      ]}
    >
      {label}
    </Text>
  );
}

const s = StyleSheet.create({
  question: { fontFamily: F.display, fontSize: 28, lineHeight: 31, color: C.ink, marginTop: 12, marginBottom: 18, letterSpacing: -0.3 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 },
  label: { fontFamily: F.bold, fontSize: 14, color: C.ink },
  labelTail: { fontFamily: F.medium, fontSize: 13, color: C.muted },
  panel: { backgroundColor: C.surface, borderRadius: 20, padding: 16, marginBottom: 16 },
  secHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, gap: 10 },
  secTitle: { fontFamily: F.bold, fontSize: 17, color: C.ink },
  count: { fontFamily: F.bold, fontSize: 12.5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: C.bg2, color: C.ink2, overflow: 'hidden' },
  countOn: { backgroundColor: C.navy, color: '#fff' },
  btn: { minHeight: 54, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 22 },
  btn_primary: { backgroundColor: C.navy, flex: 1 },
  btn_secondary: { backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.line },
  btn_yellow: { backgroundColor: C.yellow },
  btnText: { fontFamily: F.bold, fontSize: 16 },
  link: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
  linkText: { fontFamily: F.semibold, fontSize: 14, textDecorationLine: 'underline' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 42, paddingHorizontal: 15, paddingVertical: 9, borderRadius: 999, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', gap: 7 },
  chipText: { fontFamily: F.semibold, fontSize: 14, lineHeight: 17, flexShrink: 1 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 10, paddingLeft: 16, paddingRight: 14, borderRadius: R, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.surface },
  optOn: { backgroundColor: C.navy, borderColor: C.navy },
  optTitle: { fontFamily: F.bold, fontSize: 15, lineHeight: 19, color: C.ink },
  optDesc: { fontFamily: F.regular, fontSize: 12.5, lineHeight: 16, color: C.muted, marginTop: 2 },
  optCheck: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  // outlineWidth: 0 removes the browser focus ring on web; focus is shown by the navy border instead.
  input: { outlineWidth: 0, minHeight: 54, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.surface, borderRadius: R, paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, fontFamily: F.regular, color: C.ink },
  inputFocus: { borderColor: C.navy },
  inputErr: { borderColor: C.error },
  inputIcon: { position: 'absolute', left: 15, top: 17 },
  help: { fontFamily: F.regular, fontSize: 13, color: C.muted, marginTop: 7 },
  errRow: { flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: 8 },
  errText: { fontFamily: F.semibold, fontSize: 13.5, color: C.error, flexShrink: 1 },
  tag: { fontFamily: F.semibold, fontSize: 11, lineHeight: 14, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, color: C.ink, overflow: 'hidden' },
});
