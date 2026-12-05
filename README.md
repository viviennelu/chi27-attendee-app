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
