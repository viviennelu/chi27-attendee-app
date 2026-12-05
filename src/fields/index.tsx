/*
 * Question field groups. Each is used both in onboarding (one per step) and on the edit screen,
 * so answers behave identically in both places.
 */
import React, { useRef, useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, type TextInputInstance, View } from 'react-native';
import Icon from '../art/Icon';
import Select from '../components/Select';
import { Chip, ChipRow, Help, Label, OptionList, Panel, SectionHeader, TextField } from '../components/ui';
import { ATTENDANCE, FAMILY_NAMES, FORMATS, ORGS, PRONOUNS, ROLES, TOPICS } from '../data';
import { initials, isPromptStub, randomPrompt } from '../state/profile';
import { useStore } from '../state/store';
import { C, F, FAM_TINT, R } from '../theme';

const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

/* ---------- 1 · Identity ---------- */

export function IdentityFields({ onSubmit }: { onSubmit?: () => void }) {
  const { p, ui, update, setUi } = useStore();
  const customRef = useRef<TextInputInstance>(null);
  return (
    <>
      <View style={s.field}>
        <Label required nativeID="name-l">Display name</Label>
        <TextField
          accessibilityLabelledBy="name-l"
          accessibilityLabel="Display name, required"
          value={p.name}
          maxLength={40}
          autoComplete="name"
          textContentType="nickname"
          placeholder="e.g. Sam Rivera"
          returnKeyType="next"
          error={ui.nameErr}
          onSubmitEditing={onSubmit}
          onChangeText={(name) => {
            update({ name });
            if (ui.nameErr && name.trim()) setUi({ nameErr: false });
          }}
        />
        {ui.nameErr ? (
          <Help error>Add a name so other attendees know who you are.</Help>
        ) : (
          <Help>Shown on your card.</Help>
        )}
      </View>
      <View style={s.field}>
        <Label optional>Pronouns</Label>
        <ChipRow accessibilityLabel="Pronouns">
          {PRONOUNS.map(([v, l]) => (
            <Chip
              key={v}
              radio
              label={l}
              selected={p.pron === v}
              onPress={() => {
                const pron = p.pron === v ? '' : v;
                update({ pron });
                if (pron === 'custom') setTimeout(() => customRef.current?.focus(), 50);
              }}
            />
          ))}
        </ChipRow>
        {p.pron === 'custom' && (
          <TextField
            ref={customRef}
            style={{ marginTop: 12 }}
            value={p.pronC}
            maxLength={24}
            placeholder="Type your pronouns, e.g. xe/xem"
            accessibilityLabel="Custom pronouns"
            onChangeText={(pronC) => update({ pronC })}
          />
        )}
      </View>
    </>
  );
}

/* ---------- 2 · Interests ---------- */

export function InterestFields() {
  const { p, update, toast } = useStore();
  const [q, setQ] = useState('');
  const [showAll, setShowAll] = useState(false);
  const ql = q.trim().toLowerCase();

  let list = TOPICS.filter(([t]) => !ql || t.toLowerCase().includes(ql));
  if (!ql && !showAll) {
    const first = TOPICS.slice(0, 8).map((t) => t[0]);
    list = TOPICS.filter(([t]) => first.includes(t) || p.topics.includes(t));
  }
  const customs = p.custom.filter((t) => !ql || t.toLowerCase().includes(ql));
  const exact = !!ql && (TOPICS.some(([t]) => t.toLowerCase() === ql) || p.custom.some((t) => t.toLowerCase() === ql));

  const addCustom = () => {
    const t = q.trim().slice(0, 40);
    if (t && !p.custom.includes(t)) update({ custom: [...p.custom, t] });
    setQ('');
    toast('Topic added');
  };

  return (
    <>
      <Panel>
        <SectionHeader title="Formats" count={p.exp.length} />
        <View style={s.chips}>
          {FORMATS.map((e) => (
            <Chip key={e} label={e} selected={p.exp.includes(e)} onPress={() => update({ exp: toggle(p.exp, e) })} />
          ))}
        </View>
      </Panel>
      <Panel>
        <SectionHeader title="Topics" count={p.topics.length + p.custom.length} />
        <TextField
          icon="search"
          value={q}
          onChangeText={setQ}
          placeholder="Search topics"
          accessibilityLabel="Search research topics"
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={() => {
            if (!ql) return;
            const firstHit = list[0]?.[0];
            if (firstHit) update({ topics: toggle(p.topics, firstHit) });
            else if (!exact) addCustom();
          }}
          style={{ marginBottom: 10 }}
        />
        <View style={s.legend} accessibilityLabel="Colour key">
          {Object.entries(FAMILY_NAMES).map(([fam, name]) => (
            <Text key={fam} style={[s.legendItem, { backgroundColor: FAM_TINT[fam as keyof typeof FAMILY_NAMES] }]}>
              {name}
            </Text>
          ))}
        </View>
        {!!ql && !list.length && !customs.length && (
          <Text style={s.empty}>No topics match “{q.trim()}”.{'\n'}You can add it as your own.</Text>
        )}
        <View style={s.chips}>
          {list.map(([t, fam]) => (
            <Chip key={t} label={t} family={fam} selected={p.topics.includes(t)} onPress={() => update({ topics: toggle(p.topics, t) })} />
          ))}
          {customs.map((t) => (
            <Chip key={'c' + t} label={t} family="custom" selected onPress={() => update({ custom: p.custom.filter((x) => x !== t) })} />
          ))}
          {!!ql && !exact && <Chip label={`Add “${q.trim().slice(0, 40)}”`} icon="plus" dashed selected={false} onPress={addCustom} />}
        </View>
        {!ql && (
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: showAll }} onPress={() => setShowAll(!showAll)} style={s.more}>
            <Text style={s.moreText}>{showAll ? 'Show fewer topics' : `Show all ${TOPICS.length} topics`}</Text>
          </Pressable>
        )}
      </Panel>
    </>
  );
}

/* ---------- 3 · Affiliation ---------- */

export function AffiliationFields() {
  const { p, update } = useStore();
  const [q, setQ] = useState('');

  if (p.affKind) {
    const label = p.affKind === 'org' ? p.aff : p.affKind === 'independent' ? 'Independent / unaffiliated' : 'Prefer not to share';
    return (
      <View style={s.picked}>
        <View style={s.pickedIco}>
          <Icon name="building" color={C.navy} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.pickedTitle}>{label}</Text>
          <Text style={s.pickedSub}>{p.affKind === 'private' ? 'Nothing will be shown on your card' : 'Shown on your card'}</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={() => update({ affKind: '', aff: '' })} hitSlop={8} style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text style={s.change}>Change</Text>
        </Pressable>
      </View>
    );
  }

  const qt = q.trim();
  const ql = qt.toLowerCase();
  const matches = ql
    ? ORGS.filter((o) => o.toLowerCase().includes(ql) || initials(o.replace(/\(.*\)/, '')).toLowerCase() === ql).slice(0, 6)
    : [];
  const exact = ORGS.some((o) => o.toLowerCase() === ql);
  const pick = (org: string) => {
    update({ affKind: 'org', aff: org });
    setQ('');
  };

  return (
    <>
      <View style={[s.field, { marginBottom: 14 }]}>
        <Label optional>Institution</Label>
        <TextField
          icon="search"
          value={q}
          onChangeText={setQ}
          placeholder="Search universities, labs, companies"
          accessibilityLabel="Search institutions"
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={() => qt && pick(matches[0] ?? qt.slice(0, 60))}
        />
        {!!qt && (
          <View style={s.results} accessibilityRole="list">
            {matches.length ? (
              matches.map((o) => {
                const i = o.toLowerCase().indexOf(ql);
                return (
                  <Pressable key={o} accessibilityRole="button" onPress={() => pick(o)} style={({ pressed }) => [s.resRow, pressed && { backgroundColor: C.surface2 }]}>
                    <View style={s.mono}>
                      <Text style={s.monoText}>{initials(o.replace(/\(.*\)/, '')).slice(0, 2)}</Text>
                    </View>
                    <Text style={s.resText}>
                      {i < 0 ? o : (
                        <>
                          {o.slice(0, i)}
                          <Text style={s.mark}>{o.slice(i, i + qt.length)}</Text>
                          {o.slice(i + qt.length)}
                        </>
                      )}
                    </Text>
                  </Pressable>
                );
              })
            ) : (
              <Text style={s.none}>No matches for “{qt}”.</Text>
            )}
            {!exact && (
              <Pressable accessibilityRole="button" onPress={() => pick(qt.slice(0, 60))} style={[s.resRow, s.useRow]}>
                <View style={s.mono}>
                  <Icon name="plus" size={16} color={C.navy} />
                </View>
                <Text style={s.resText}>
                  Use “<Text style={{ fontFamily: F.bold }}>{qt.slice(0, 60)}</Text>”
                </Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
      <Label>Or choose</Label>
      <ChipRow accessibilityLabel="Other affiliation options">
        <Chip radio label="Independent / unaffiliated" selected={false} onPress={() => update({ affKind: 'independent', aff: '' })} />
        <Chip radio label="Prefer not to share" selected={false} onPress={() => update({ affKind: 'private', aff: '' })} />
      </ChipRow>
    </>
  );
}

/* ---------- 4 · CHI connection ---------- */

export function ConnectionFields() {
  const { p, update } = useStore();
  const needOther = p.role === 'Other' || (p.twoRoles && p.role2 === 'Other');
  return (
    <>
      <Panel>
        <SectionHeader title="CHI attendance" />
        <OptionList options={ATTENDANCE} value={p.attend} onChange={(attend) => update({ attend })} accessibilityLabel="CHI attendance" />
      </Panel>
      <Panel>
        <SectionHeader title="Current role" />
        <Select
          title="Current role"
          value={p.role}
          options={ROLES}
          placeholder="Choose your role"
          onChange={(role) =>
            update({
              role,
              role2: p.role2 === role || !role ? '' : p.role2,
              twoRoles: role ? p.twoRoles : false,
            })
          }
        />
        {!!p.role &&
          (p.twoRoles ? (
            <>
              <View style={s.role2Row}>
                <Text style={[s.secondLabel]}>Second role</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Remove second role" onPress={() => update({ twoRoles: false, role2: '' })} style={s.rm2}>
                  <Icon name="x" size={16} color={C.muted} />
                </Pressable>
              </View>
              <Select title="Second role" value={p.role2} options={ROLES.filter((r) => r !== p.role)} placeholder="Choose a second role" onChange={(role2) => update({ role2 })} />
            </>
          ) : (
            <Pressable accessibilityRole="button" onPress={() => update({ twoRoles: true })} style={s.addRole}>
              <Icon name="plus" size={18} color={C.navy} />
              <Text style={s.addRoleText}>Add another role</Text>
            </Pressable>
          ))}
        {needOther && (
          <TextField
            style={{ marginTop: 12 }}
            value={p.roleOther}
            maxLength={40}
            placeholder="Tell us your role"
            accessibilityLabel="Other role"
            onChangeText={(roleOther) => update({ roleOther })}
          />
        )}
      </Panel>
    </>
  );
}

/* ---------- 5 · Fun fact ---------- */

const confirmReplace = (onYes: () => void) => {
  if (Platform.OS === 'web') {
    // Alert with buttons is a no-op on react-native-web.
    if (typeof window !== 'undefined' && window.confirm('Replace what you wrote with a prompt?')) onYes();
    return;
  }
  Alert.alert('Replace your fun fact?', 'This swaps what you wrote for a prompt starter.', [
    { text: 'Keep mine', style: 'cancel' },
    { text: 'Replace', onPress: onYes },
  ]);
};

export function FunFactField() {
  const { p, update } = useStore();
  const ref = useRef<TextInputInstance>(null);
  const [sparked, setSparked] = useState(false);
  const n = p.fun.length;
  const own = !!p.fun.trim() && !isPromptStub(p.fun);

  const spark = () => {
    const apply = () => {
      update({ fun: randomPrompt(p.fun) });
      setSparked(true);
      setTimeout(() => ref.current?.focus(), 30);
    };
    if (own) confirmReplace(apply);
    else apply();
  };

  return (
    <>
      <View style={{ marginBottom: 8 }}>
        <TextField
          ref={ref}
          multiline
          value={p.fun}
          maxLength={140}
          placeholder="Something people could ask you about"
          accessibilityLabel="Fun fact, optional"
          onChangeText={(fun) => update({ fun })}
          inputStyle={{ minHeight: 116, textAlignVertical: 'top', lineHeight: 23, paddingBottom: 28 }}
        />
        <Text style={[s.counter, n > 120 && { color: C.error }]} accessibilityLiveRegion="polite">
          {n}/140
        </Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityHint="Fills the field with a random prompt starter" onPress={spark} style={s.spark} hitSlop={6}>
        <Icon name="spark" size={16} color={C.muted} />
        <Text style={s.sparkText}>{own ? 'Try a prompt' : sparked ? 'Another one?' : 'Need a spark?'}</Text>
      </Pressable>
    </>
  );
}

const s = StyleSheet.create({
  field: { marginBottom: 22 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2, marginBottom: 14 },
  legendItem: { fontFamily: F.semibold, fontSize: 12, color: C.ink2, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, overflow: 'hidden' },
  empty: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.lilac, borderRadius: R, padding: 16, textAlign: 'center', fontFamily: F.regular, fontSize: 14, color: C.ink2, marginBottom: 10, backgroundColor: C.surface2 },
  more: { marginTop: 10, minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  moreText: { fontFamily: F.semibold, fontSize: 14, color: C.navy, textDecorationLine: 'underline' },
  results: { marginTop: 8, padding: 6, borderRadius: R, backgroundColor: C.surface, shadowColor: C.navy, shadowOpacity: 0.2, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 4 },
  resRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10 },
  useRow: { borderTopWidth: 1, borderTopColor: C.bg, borderRadius: 0, marginTop: 4 },
  mono: { width: 28, height: 28, borderRadius: 8, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' },
  monoText: { fontFamily: F.bold, fontSize: 11, color: C.navy },
  resText: { flex: 1, fontFamily: F.regular, fontSize: 15, color: C.ink },
  mark: { fontFamily: F.bold, backgroundColor: '#FEF1D2' },
  none: { padding: 12, fontFamily: F.regular, fontSize: 14, color: C.muted },
  picked: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.navy, borderRadius: R, paddingVertical: 12, paddingLeft: 14, paddingRight: 12, marginBottom: 12 },
  pickedIco: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#E6ECFC', alignItems: 'center', justifyContent: 'center' },
  pickedTitle: { fontFamily: F.bold, fontSize: 15.5, lineHeight: 19, color: C.ink },
  pickedSub: { fontFamily: F.regular, fontSize: 12.5, color: C.muted },
  change: { fontFamily: F.semibold, fontSize: 14, color: C.navy, textDecorationLine: 'underline', paddingHorizontal: 6 },
  role2Row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, marginBottom: 6 },
  secondLabel: { fontFamily: F.bold, fontSize: 14, color: C.ink },
  rm2: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  addRole: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, minHeight: 44, alignSelf: 'flex-start' },
  addRoleText: { fontFamily: F.semibold, fontSize: 14, color: C.navy },
  counter: { position: 'absolute', right: 12, bottom: 10, fontFamily: F.bold, fontSize: 12, color: C.muted, backgroundColor: C.surface, paddingHorizontal: 4 },
  spark: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, alignSelf: 'flex-start', paddingHorizontal: 2 },
  sparkText: { fontFamily: F.semibold, fontSize: 13.5, color: C.muted },
});
