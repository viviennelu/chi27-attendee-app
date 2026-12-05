import { ACCESSORIES, ATTENDANCE, BODY, CARD_COLORS, PRONOUNS } from '../data.ts';
import type { AttendeeCardProfile } from '../state/profile';

export const savedFriendCardKey = 'connect/savedProfile';

// The local scanner's example attendee, expressed as answers to the same questionnaire.
export const demoFriend: AttendeeCardProfile = {
  name: 'Alex Morgan', no: '2047', pron: '', pronC: '',
  affKind: 'org', aff: 'UC Berkeley', attend: '',
  role: 'Other', roleOther: 'HCI researcher', role2: '', twoRoles: false,
  topics: ['Games and Playful Interaction', 'Accessibility and Inclusive Design'], custom: [], exp: [],
  fun: 'Ask me about creative AI', av: { c: 'mint', a: 'glasses' }, card: 'auto',
};

/** Keep only what this attendee chose to print on their card. */
export function snapshotFriendCard(p: AttendeeCardProfile): string {
  return JSON.stringify({
    name: p.name, no: p.no, pron: p.pron, pronC: p.pron === 'custom' ? p.pronC : '',
    affKind: p.affKind, aff: p.affKind === 'org' ? p.aff : '', attend: p.attend,
    role: p.role, role2: p.twoRoles ? p.role2 : '', twoRoles: p.twoRoles,
    roleOther: p.role === 'Other' || (p.twoRoles && p.role2 === 'Other') ? p.roleOther : '',
    topics: p.topics, custom: p.custom, exp: p.exp, fun: p.fun,
    av: { c: p.av.c, a: p.av.a }, card: p.card,
  } satisfies AttendeeCardProfile);
}

function isCard(value: unknown): value is AttendeeCardProfile {
  if (!value || typeof value !== 'object') return false;
  const p = value as Record<string, unknown>;
  const text = ['name', 'no', 'pronC', 'aff', 'role', 'role2', 'roleOther', 'fun'];
  const av = p.av as Record<string, unknown> | null;
  return text.every(key => typeof p[key] === 'string') && !!(p.name as string).trim()
    && ['topics', 'custom', 'exp'].every(key => Array.isArray(p[key]) && p[key].every(t => typeof t === 'string'))
    && typeof p.twoRoles === 'boolean'
    && (p.pron === '' || PRONOUNS.some(([id]) => id === p.pron))
    && (p.attend === '' || ATTENDANCE.some(([id]) => id === p.attend))
    && ['', 'org', 'independent', 'private'].some(id => id === p.affKind)
    && (p.card === 'auto' || CARD_COLORS.some(id => id === p.card))
    && !!av && typeof av.c === 'string' && Object.prototype.hasOwnProperty.call(BODY, av.c)
    && ACCESSORIES.some(([id]) => id === av.a);
}

export function savedFriendCard(encoded: unknown): AttendeeCardProfile {
  if (typeof encoded === 'string') {
    try {
      const stored: unknown = JSON.parse(encoded);
      if (isCard(stored)) return stored;
    } catch { /* Older demos have no saved questionnaire for the sample friend. */ }
  }
  return demoFriend;
}
