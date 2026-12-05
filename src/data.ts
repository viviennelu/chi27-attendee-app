import type { Family } from './theme';

export const STEPS = ['Identity', 'Interests', 'Affiliation', 'Experience', 'About you'] as const;

export const QUESTIONS = [
  'What should we call you?',
  'What sparks your curiosity?',
  'Where are you based?',
  'Your CHI connection',
  'A fun fact about you?',
] as const;

export type Pronoun = 'she/her' | 'he/him' | 'they/them' | 'custom' | 'none';
export const PRONOUNS: [Pronoun, string][] = [
  ['she/her', 'She/her'],
  ['he/him', 'He/him'],
  ['they/them', 'They/them'],
  ['custom', 'Custom'],
  ['none', 'Prefer not to say'],
];

export const FORMATS = [
  'Papers and research',
  'Talks and keynotes',
  'Workshops',
  'Demos and prototypes',
  'Panels and discussions',
  'Networking',
  'Competitions and challenges',
  'Exhibitions and installations',
];

export const FAMILY_NAMES: Record<Exclude<Family, 'custom'>, string> = {
  pink: 'People & society',
  blue: 'Interaction & technology',
  mint: 'Wellbeing & world',
  yellow: 'Making & play',
};

export const TOPICS: [string, Exclude<Family, 'custom'>][] = [
  ['Human-AI Interaction', 'blue'],
  ['Interaction Techniques and Devices', 'blue'],
  ['Accessibility and Inclusive Design', 'mint'],
  ['Health and Well-being', 'mint'],
  ['Learning and Education', 'mint'],
  ['Games and Playful Interaction', 'yellow'],
  ['Social Computing and Collaboration', 'pink'],
  ['Computer-Supported Cooperative Work', 'pink'],
  ['Design Methods and Practices', 'yellow'],
  ['Creativity and Cognition', 'yellow'],
  ['Privacy, Security, and Ethics', 'pink'],
  ['Sustainability and Environmental Interaction', 'mint'],
  ['Virtual, Augmented, and Mixed Reality', 'blue'],
  ['Human-Robot Interaction', 'blue'],
  ['Visualization and Data Interaction', 'blue'],
  ['Communities and Culture', 'pink'],
];
export const TOPIC_FAMILY: Record<string, Exclude<Family, 'custom'>> = Object.fromEntries(TOPICS);

export type Attendance = 'first' | 'returning' | 'frequent' | 'none';
export const ATTENDANCE: [Attendance, string, string][] = [
  ['first', 'First CHI', 'This is my first one'],
  ['returning', 'Returning', 'I’ve been to 1–2 CHIs before'],
  ['frequent', 'Regular', 'I’ve been to 3 or more CHIs'],
  ['none', 'Prefer not to say', 'Keep it private'],
];

export const ROLES = [
  'Undergraduate student',
  'Graduate student',
  'PhD candidate',
  'Academic researcher / faculty',
  'Industry professional',
  'UX / Product / Interaction designer',
  'Software engineer / developer',
  'Independent researcher / practitioner',
  'Other',
];

export const ORGS = [
  'Aalto University', 'Adobe', 'Apple', 'Autodesk', 'Carnegie Mellon University', 'Cornell University',
  'Delft University of Technology', 'ETH Zürich', 'Georgia Institute of Technology', 'Google',
  'Harvard University', 'IBM Research', 'IIT Bombay', 'Imperial College London', 'KAIST',
  'KTH Royal Institute of Technology', 'LMU Munich', 'Massachusetts Institute of Technology (MIT)', 'Meta',
  'Microsoft Research', 'Monash University', 'National University of Singapore', 'Nokia Bell Labs',
  'Northwestern University', 'Saarland University', 'Samsung Research', 'Seoul National University', 'Sony',
  'Spotify', 'Stanford University', 'Tsinghua University', 'University College London (UCL)',
  'University of Cambridge', 'University of Cape Town', 'University of Copenhagen', 'University of Michigan',
  'University of Melbourne', 'University of Nairobi', 'University of São Paulo', 'University of Tokyo',
  'University of Toronto', 'University of Washington', 'UC Berkeley', 'UC San Diego',
  'Toyota Research Institute', 'Universidad de Chile',
];

/** Fun-fact starters. Hidden until the attendee taps “Need a spark?”. */
export const PROMPTS = [
  'A hobby I’m passionate about',
  'Something I’m currently learning',
  'A topic I could talk about forever',
  'Something unexpected about me',
];

export type BodyColor = 'navy' | 'blue' | 'pink' | 'yellow' | 'mint' | 'lilac';
export const BODY: Record<BodyColor, string> = {
  navy: '#304E7D',
  blue: '#4A63D9',
  pink: '#EC81AA',
  yellow: '#F6B12D',
  mint: '#5FBF9C',
  lilac: '#9C97D6',
};

export type Accessory = 'headphones' | 'glasses' | 'beanie' | 'none';
export const ACCESSORIES: [Accessory, string][] = [
  ['headphones', 'Headphones'],
  ['glasses', 'Glasses'],
  ['beanie', 'Beanie'],
  ['none', 'None'],
];

export type CardColor = 'pink' | 'blue' | 'mint' | 'yellow' | 'lilac' | 'navy';
export const CARD_COLORS: CardColor[] = ['pink', 'blue', 'mint', 'yellow', 'lilac', 'navy'];

export type Session = { t: string; topic: string | null; fmt: string; when: string; room: string };
/** Sample programme content for the home screen. */
export const SESSIONS: Session[] = [
  { t: 'Co-writing with language models', topic: 'Human-AI Interaction', fmt: 'Papers and research', when: '11:15 AM', room: 'P1 · Room 119' },
  { t: 'Haptic sleeves for eyes-free navigation', topic: 'Interaction Techniques and Devices', fmt: 'Demos and prototypes', when: '1:00 PM', room: 'Demo floor' },
  { t: 'Designing with, not for', topic: 'Accessibility and Inclusive Design', fmt: 'Workshops', when: '9:00 AM', room: 'Room 204' },
  { t: 'Sleep trackers and the anxious self', topic: 'Health and Well-being', fmt: 'Papers and research', when: '11:00 AM', room: 'Room 112' },
  { t: 'Classrooms after chatbots', topic: 'Learning and Education', fmt: 'Panels and discussions', when: '2:30 PM', room: 'Hall C' },
  { t: 'Play jam: games in 48 hours', topic: 'Games and Playful Interaction', fmt: 'Competitions and challenges', when: 'All day', room: 'Studio' },
  { t: 'Moderation at the edges', topic: 'Social Computing and Collaboration', fmt: 'Papers and research', when: '10:30 AM', room: 'Room 301' },
  { t: 'Remote teams, real friction', topic: 'Computer-Supported Cooperative Work', fmt: 'Talks and keynotes', when: '9:00 AM', room: 'Main hall' },
  { t: 'Speculative design methods clinic', topic: 'Design Methods and Practices', fmt: 'Workshops', when: '2:00 PM', room: 'Room 210' },
  { t: 'Sketching as thinking', topic: 'Creativity and Cognition', fmt: 'Exhibitions and installations', when: 'All day', room: 'Gallery' },
  { t: 'Consent people actually read', topic: 'Privacy, Security, and Ethics', fmt: 'Papers and research', when: '4:00 PM', room: 'Room 118' },
  { t: 'Feedback loops for home energy', topic: 'Sustainability and Environmental Interaction', fmt: 'Papers and research', when: '9:30 AM', room: 'Room 220' },
  { t: 'Shared presence in mixed reality', topic: 'Virtual, Augmented, and Mixed Reality', fmt: 'Demos and prototypes', when: '3:00 PM', room: 'Demo floor' },
  { t: 'Robots that know when to step back', topic: 'Human-Robot Interaction', fmt: 'Talks and keynotes', when: '4:30 PM', room: 'Hall A' },
  { t: 'Charts for the rest of us', topic: 'Visualization and Data Interaction', fmt: 'Papers and research', when: '1:30 PM', room: 'Room 115' },
  { t: 'Local knowledge, global tools', topic: 'Communities and Culture', fmt: 'Panels and discussions', when: '3:00 PM', room: 'Hall C' },
  { t: 'Newcomers’ coffee', topic: null, fmt: 'Networking', when: '8:00 AM', room: 'Foyer' },
];
