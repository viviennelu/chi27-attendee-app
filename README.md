# CHI 2027 attendee app: onboarding

A React Native app built with Expo and TypeScript. It takes an attendee through onboarding and makes their collectible attendee card.

It runs on iOS, Android and the web from one codebase, and follows the CHI '27 onboarding designs in Figma.

## The flow

1. **Welcome.** The CHI '27 banner pans slowly from the logo to the Pittsburgh skyline. The robot mascot floats on its platform above the CHI wave.
2. **Five questions**, one per screen, with minimal arrow navigation (you can also swipe left or right):
   1. **Identity:** display name (required) and pronouns (single-select).
   2. **Interests:** formats, plus searchable research topics that are colour-coded by family. You can add your own topic.
   3. **Affiliation:** institution search with a "use what I typed" fallback. You can also choose independent or prefer not to share.
   4. **CHI connection:** attendance as a single-select list with short descriptions, and a role dropdown with an optional second role.
   5. **Fun fact:** prompts stay hidden until you tap **Need a spark?**, which inserts a random starter.
3. **Your card.** The generated trading card shows your robot, role, affiliation, interests and fun fact.
4. **Handoff.** **Enter CHI** flies your robot out of the card. It types "I'm ready to explore CHI 2027!" and walks off to the right, into the team's Monday home screen.
5. **Home.** Shows today's schedule with a suggestion based on your interests, a points meter, and your robot in the skyline scene. Tap the robot to see your card.
6. **Edit profile.** Edit every answer, plus robot colour, accessory and card colour, with a live mini-card preview. **Cancel** throws away your changes.

Answers are saved on the device with AsyncStorage, so the app picks up where you left off.

## Running it

You need Node 20 or later.

```bash
npm install
npm start          # then press i (iOS simulator), a (Android emulator) or w (web)
```

To try it on a phone, install **Expo Go** and scan the QR code that `npm start` shows.

Other scripts:

```bash
npm run typecheck  # tsc --noEmit
npx expo export --platform web   # static web build in dist/
```

## Project layout

```
App.tsx                 font loading, providers, and switching between screens
src/
  theme.ts              colours, interest-family palettes, font names (match the Figma variables)
  data.ts               questions, topics, roles, institutions, prompts, sample sessions
  state/
    profile.ts          Profile type plus derived values (card colour, role text, recommendations, …)
    store.tsx           React context: persisted profile, transient UI state, navigation actions
  art/                  SVG artwork: robot mascot, skyline, CHI wave, platform, QR placeholder, icons
  components/           buttons, chips, option list, text field, dropdown sheet, attendee card, toast
  fields/               the five question groups, shared by onboarding and the edit screen
  screens/              Welcome, Step, Profile, Edit, Handoff, Home
assets/chi2027-banner.png   official CHI '27 banner artwork
```

## Notes and next steps

- **Navigation** is a small state machine in `store.tsx`, not a router library, because the flow is linear. If the app grows beyond onboarding, move it to `expo-router`.
- **Sample content:** session titles, rooms and times on the home screen are placeholders. So is the QR pattern on the card, which isn't a scannable code. QR sharing is planned for the conference.
- **Home buttons:** Friends, menu, scan and schedule are shown but marked "coming soon".
- **Accessibility:**
  - Every control has a role, a label and a selected/checked state.
  - Animations respect the OS reduce-motion setting.
  - Tap targets are at least 44 pt.
