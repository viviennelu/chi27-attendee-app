import {
  type Accessory, type Attendance, type BodyColor, type CardColor, type Pronoun,
  PROMPTS, SESSIONS, TOPIC_FAMILY, type Session,
} from '../data';
import type { Family } from '../theme';

export type Screen = 'welcome' | 'step' | 'profile' | 'edit' | 'handoff' | 'home';
export type AffKind = '' | 'org' | 'independent' | 'private';

/** Everything that is persisted between launches. */
export type Profile = {
  screen: Screen;
  step: number;
  visited: number;
  name: string;
  pron: Pronoun | '';
  pronC: string;
  exp: string[];
  topics: string[];
  custom: string[];
  aff: string;
  affKind: AffKind;
  attend: Attendance | '';
  role: string;
  role2: string;
  roleOther: string;
  twoRoles: boolean;
  fun: string;
  skipped: Record<number, boolean>;
  av: { c: BodyColor; a: Accessory };
  card: CardColor | 'auto';
  no: string;
  created: boolean;
  pts: number;
};

/** The questionnaire answers and appearance printed on an attendee card. */
export type AttendeeCardProfile = Pick<Profile,
  'name' | 'pron' | 'pronC' | 'exp' | 'topics' | 'custom' | 'aff' | 'affKind' |
  'attend' | 'role' | 'role2' | 'roleOther' | 'twoRoles' | 'fun' | 'av' | 'card' | 'no'>;

export const blankProfile = (): Profile => ({
  screen: 'welcome',
  step: 1,
  visited: 1,
  name: '',
  pron: '',
  pronC: '',
  exp: [],
  topics: [],
  custom: [],
  aff: '',
  affKind: '',
  attend: '',
  role: '',
  role2: '',
  roleOther: '',
  twoRoles: false,
  fun: '',
  skipped: {},
  av: { c: 'navy', a: 'headphones' },
  card: 'auto',
  no: String(1000 + Math.floor(Math.random() * 8999)),
  created: false,
  pts: 0,
});

/* ---------- derived values (shared by the card, edit preview and home) ---------- */

export const initials = (n: string) => {
  const w = n.trim().split(/\s+/).filter(Boolean);
  return w.length ? (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase() : '';
};

export const pronText = (s: AttendeeCardProfile) =>
  s.pron === 'custom' ? s.pronC.trim() : s.pron && s.pron !== 'none' ? s.pron : '';

export const affText = (s: AttendeeCardProfile) =>
  s.affKind === 'org' ? s.aff : s.affKind === 'independent' ? 'Independent / unaffiliated' : '';

const roleName = (s: AttendeeCardProfile, r: string) => (r === 'Other' ? s.roleOther.trim() || 'Other' : r);

export const roleText = (s: AttendeeCardProfile) => {
  const r = [s.role, s.twoRoles ? s.role2 : ''].filter(Boolean).map((x) => roleName(s, x));
  return r.length ? r.join(' + ') : 'CHI attendee';
};

export const attendText = (s: AttendeeCardProfile) =>
  ({ first: 'First-time attendee', returning: 'Returning attendee', frequent: 'Frequent attendee' } as Record<string, string>)[
    s.attend
  ] ?? '';

/** Card colour: explicit choice, else the family of the first topic picked. */
export const cardColor = (s: AttendeeCardProfile): CardColor =>
  s.card !== 'auto'
    ? s.card
    : s.topics.length
      ? TOPIC_FAMILY[s.topics[0]] ?? 'blue'
      : s.custom.length
        ? 'lilac'
        : 'blue';

export const answered = (s: Profile, n: number) =>
  n === 1
    ? !!s.name.trim()
    : n === 2
      ? !!(s.exp.length || s.topics.length || s.custom.length)
      : n === 3
        ? !!s.affKind
        : n === 4
          ? !!(s.attend || s.role)
          : !!s.fun.trim();

export type Tag = { label: string; kind: Family | 'exp' };
export const tagList = (s: AttendeeCardProfile): Tag[] => [
  ...s.topics.map((x) => ({ label: x, kind: (TOPIC_FAMILY[x] ?? 'blue') as Family })),
  ...s.custom.map((x) => ({ label: x, kind: 'custom' as const })),
  ...s.exp.map((x) => ({ label: x, kind: 'exp' as const })),
];

export const promptStub = (p: string) => p + ' ';
export const isPromptStub = (fun: string) => PROMPTS.some((p) => fun === promptStub(p));

/** Pick a random prompt that differs from the one currently in the field. */
export const randomPrompt = (fun: string) => {
  const cur = PROMPTS.findIndex((p) => fun === promptStub(p));
  let k = cur;
  while (k === cur) k = Math.floor(Math.random() * PROMPTS.length);
  return promptStub(PROMPTS[k]);
};

export const topRecommendation = (s: Profile): { session: Session; why: string } => {
  const ts = new Set(s.topics);
  const ex = new Set(s.exp);
  const scored = SESSIONS.map((x) => ({ x, sc: (x.topic && ts.has(x.topic) ? 2 : 0) + (ex.has(x.fmt) ? 1 : 0) }))
    .filter((a) => a.sc > 0)
    .sort((a, b) => b.sc - a.sc);
  const session = scored[0]?.x ?? SESSIONS[SESSIONS.length - 1];
  const why =
    session.topic && ts.has(session.topic)
      ? 'Suggested because you picked ' + session.topic
      : ex.has(session.fmt)
        ? 'Suggested because you like ' + session.fmt.toLowerCase()
        : 'Suggested for newcomers';
  return { session, why };
};

/** Cheap deterministic hash for the placeholder QR pattern. */
export const hash = (str: string) => {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};
