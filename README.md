# CHI 2027 attendee app

<a href="https://chi27-attendee-app.vercel.app/">
  <img src="assets/chi-connect-icon.png" alt="CHI Connect app logo" width="180">
</a>

[Open CHI Connect](https://chi27-attendee-app.vercel.app/)

A React Native app built with Expo and TypeScript. Create an attendee card, explore the conference venue and schedule, complete side quests, and redeem points for collectible packs.

The onboarding and the [final master prototype](https://www.figma.com/design/JCwGikY0V9xVAA56P3sEkO?node-id=297-12622) run together on iOS, Android, and the web. Design assets, fonts, and prototype interactions are bundled with the app.

## The flow

1. **Welcome.** The CHI '27 banner pans slowly from the logo to the Pittsburgh skyline. The robot mascot floats on its platform above the CHI wave.
2. **Five questions**, one per screen, with minimal arrow navigation (you can also swipe left or right):
   1. **Identity:** display name (required) and pronouns (single-select).
   2. **Interests:** formats, plus searchable research topics that are colour-coded by family. You can add your own topic.
   3. **Affiliation:** institution search with a "use what I typed" fallback. You can also choose independent or prefer not to share.
   4. **CHI connection:** attendance as a single-select list with short descriptions, and a role dropdown with an optional second role.
   5. **Fun fact:** prompts stay hidden until you tap **Need a spark?**, which inserts a random starter.
3. **Your card.** The generated trading card shows your robot, role, affiliation, interests and fun fact.
4. **Enter CHI.** Your robot moves from the attendee card, greets you, and settles onto the Home platform. With reduced motion enabled, the button opens Home directly.
5. **At the venue.** Choose Monday through Friday on Home to see that day’s suggested session. Tap the suggestion to open its details or save it to your schedule. Home also opens the venue map and check-in scanner. **My CHI Card** shows your own onboarding card. In CHI Connect, **Simulate profile scan** collects the demo attendee’s questionnaire card. Open it again in **Friends** to see their customized robot, interests, tagline, and where you met.
6. **Packs and pickup.** The demo starts with 750 points. Tap the points bar on Home to enter the Gallery. Choose one pack for 500 points, two for 700, or three for 900. Opening the foil confirms the purchase. Each pack draws five cards independently from 20 designs using the probabilities shown under **Draw odds**. A design can repeat within a pack. Swipe through the draw and tap cards to inspect them. From the Gallery, tap **Pickup** to reserve your earned copies and show staff your ticket QR. Reopening Pickup shows the same pending ticket.

Returning attendees start on Home. Scan and pickup interactions follow the local conference demo.

## Nicknames and privacy

You can use any nickname you like when you create your attendee card. The name you choose appears on your card.

All saved attendee data stays on your device between visits, including your profile, schedule, points, collected cards, and pickup tickets. We do not collect or share this data. On the web, your progress is saved in the browser you use. Clearing this site's browser data erases that progress.

## Technical and legal

### 17. Third-party libraries, APIs, models, and AI tools used

| Area | What we used and why |
| --- | --- |
| App and interface | React and React Native with Expo SDK 58 for iOS and Android. React DOM and React Native Web render the web version. `react-native-safe-area-context`, `react-native-svg`, `expo-linear-gradient`, and `expo-status-bar` handle screen layout, vector artwork, gradients, and the status bar. |
| Storage, QR codes, and assets | `@react-native-async-storage/async-storage` saves progress on the device. `toqr` generates the pickup QR code locally. `expo-asset` and `expo-font` load bundled assets, including Barlow Condensed, DM Sans, IBM Plex Mono, Inter, Rubik, and Space Mono from Expo Google Fonts. |
| Design and artwork | We used Figma and its plugin API to design and export screens, prototype interactions, and artwork. The welcome screen uses the official CHI ’27 banner. We used Python, Pillow, and NumPy for the halftone and metallic finishes on collectible cards. |
| Development and delivery | We use TypeScript and `@types/react`, Node.js, npm, Expo CLI, Metro, and `@expo/metro-runtime`. Expo Go supports mobile previews. GitHub hosts the source and Vercel serves the static web demo. |
| Testing | We used the Node.js test runner and Playwright with Chromium and WebKit to check interactions, Sharp to inspect rendered images, and jsQR to verify the pickup QR. |

**AI used during development**

- **Google Gemini** helped the team brainstorm the initial concept.
- **OpenAI ChatGPT and Codex** helped develop the Figma prototype, write and debug the app, test interactions, and draft documentation.
- **Anthropic Claude Opus 5.5** helped implement onboarding and the attendee card, configure Vercel, and fix font loading. [Onboarding commit](https://github.com/viviennelu/chi27-attendee-app/commit/8f412be2001ce2c53d81f4f987c088204cfe5ad6)
- **Figma AI image generation** produced collectible card illustrations and foil textures for packs. We used OpenAI’s GPT Image model (`gpt-image-2.5-flare`) through Figma for card illustrations.

The running app uses bundled venue maps, schedules, and demo profiles. It calls no external map, conference, or AI API and sends no attendee information to an AI model. The repository lists the direct dependencies and the exact versions of their dependencies. [Package manifest](package.json) · [Dependency lockfile](package-lock.json)

### 18. What personal data does your app collect or process?

CHI Connect processes the following data locally for the person using the app. The project team does not collect or share these records.

| Source | Data processed | Purpose |
| --- | --- | --- |
| What the attendee enters | A display name, which can be any nickname. Optional entries include pronouns, affiliation, CHI attendance history and roles, preferred session formats, research interests and custom topics, and a fun fact. | Create and display the attendee’s own profile card. |
| What the attendee chooses or writes | Avatar and card appearance, saved sessions, and any free-text event notes or questions for presenters. | Personalize the card, build a schedule, and let the attendee revisit their notes. Questions stay on the device. |
| What the demo records from use | A randomly assigned card number, onboarding and quest progress, simulated session check-ins with session title, room and time, points, pack redemptions, collected cards, and pickup ticket reference and status. | Resume progress and display the collection and pickup ticket. The pickup QR contains only the ticket reference. |

**Other people and sensors.** The friend scan adds a fictional attendee card supplied with the demo. The app does not read address books, capture camera images or selfies, or track GPS location. Rooms shown on the map and in check-ins come from the bundled venue data.

**Storage and retention.** The native app keeps saved records in local app storage. The web version keeps them in this site's browser local storage. There is no account server, cloud sync, or automatic expiry. To erase all saved records, clear the app's data on the device or clear this site's data in the browser. **Restart experience** starts a new profile and can leave earlier activity in local storage.

**Web hosting.** When someone opens the public demo, Vercel processes the visitor's IP address, approximate location derived from that address, and technical information about their device or browser to deliver and protect the site. Vercel keeps this information as needed for the purposes in its policy and gives no fixed retention period for these visits. [Vercel Privacy Notice](https://vercel.com/legal/privacy-notice)

### 21. Accessibility features

The questionnaire has labeled fields and explicit Back and Next buttons, so attendees can complete it without swiping. Screen readers receive the current step, the names of controls, and whether an option is selected. Selected topics also show a checkmark. On the web, Escape cancels profile edits and returns to the attendee’s card.

The app respects the device or browser’s reduced-motion setting. It skips the animated entrance to Home and suppresses card transitions and decorative foil motion. The profile heading’s navy text has approximately 11.5:1 contrast against its lavender background. The current interface is in English.

Before a live pilot, our priorities would be to test the full journey with keyboard-only users, VoiceOver, and TalkBack, particularly venue navigation and pack opening. A full contrast audit and support for additional languages are still outstanding.

### 22. LLM or AI components

CHI Connect does not use an LLM or other AI model at runtime. Attendees see bundled maps, schedules, and predesigned card artwork. Opening a pack randomly selects from that existing collection on the device. No attendee data is sent to a model, and there is no live model response that can fail or produce unexpected output.

We used AI during development for ideation, prototyping, coding, and artwork. [See the tools and their roles under criterion 17.](#17-third-party-libraries-apis-models-and-ai-tools-used)

### 23. Anything else the judges should know

CHI Connect is designed for first-time attendees. The map and schedule help someone find a booth or talk they want to visit. The collectible cards give them something to take home from that experience and a reason to strike up a conversation or trade with another attendee.

For a live event, we propose a **staffed physical card booth** with published pickup hours. After opening a digital pack, an attendee can open **Pickup** to see the booth location, hours, and their ticket QR. Staff would scan the ticket, pull the earned designs and quantities from printed stock sorted by card, and mark the ticket as fulfilled to prevent a second pickup. Attendees could then trade their physical cards freely.

The prototype demonstrates the attendee side through the pickup QR. A live rollout would require printed stock, a booth team, and a shared staff redemption system.

## Running it

Use Node 22.13 or newer in the 22.x line, or Node 24.3 or newer in the 24.x line.

```bash
npm ci
npm start          # then press i (iOS simulator), a (Android emulator) or w (web)
```

To try it on a phone, install **Expo Go** and scan the QR code that `npm start` shows.

Other scripts:

```bash
npm run typecheck  # tsc --noEmit
npm test                         # interaction and component-state checks
npx expo export --platform web   # static web build in dist/
```

## Deploying the web version (Vercel)

`vercel.json` tells Vercel to run `npm run build:web` (`expo export --platform web`) and serve the generated `dist/` folder. Import the repo in Vercel and keep the defaults; there is nothing to configure in the dashboard.

Fonts are loaded from `assets/fonts/` (see `src/fonts.ts`), not straight from `node_modules`. The web export copies assets into `dist/` along their source path, and Vercel does not deploy folders named `node_modules`, so fonts imported from `@expo-google-fonts/*` would 404 and the app would stay blank. Add new fonts to `assets/fonts/` and `src/fonts.ts` the same way.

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
  screens/              Welcome, Step, Profile, Edit
  master/               master entrance, responsive stage, touch targets, card motion and state
    generated/          exported scene layouts, authored interactions and initial values
assets/master/           local venue artwork, card faces, pack illustrations and icons
assets/chi2027-banner.png   official CHI '27 banner artwork
```

The master player uses the original frame geometry for both graphics and touch targets. Text, balances and controls render natively. Screen transitions and card turns respect the device’s Reduce Motion setting.

## License

Original work in this repository, including CHI Connect's source code and documentation, is available under the [MIT License](LICENSE).

The bundled fonts use the SIL Open Font License 1.1. Each font family's copyright notice and license text are included in [the font licenses](assets/fonts/licenses/).

Separately licensed artwork and third-party conference branding, including the official CHI ’27 banner, remain subject to their respective rights holders’ terms.
