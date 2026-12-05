# Deduction

An iOS app (React Native + Expo, TypeScript) that generates a fresh logic-grid
deduction puzzle every time you press start. You choose the **grid size**; the
app draws everything else — the theme, the sets in play and the cast of items —
at random.

Every generated puzzle is guaranteed to:

- have exactly one solution, and
- be solvable by pure deduction, so a player never has to guess.

Games in progress survive closing the app, finished games are kept, and the
statistics screen shows whether you are getting quicker.

## Running it

```bash
npm install        # run this again after any pull that changes package.json
npm run ios        # opens the iOS simulator (needs macOS + Xcode)
npm start          # dev server; scan the QR code with Expo Go on a device
npm run web        # browser preview, handy on a machine without Xcode
npm run build:ios  # a signed .ipa from EAS — see "Onto an iPhone" below
```

Checks:

```bash
npm test           # jest — puzzle engine, board, storage, statistics, and every screen mounted
npm run typecheck  # tsc --noEmit
npm run format     # prettier --write .
npm run format:check  # prettier --check . (what CI asks)
npm run screenshots  # rebuild the screens in docs/screenshots (see below); CI runs it as a check
npm run sizes      # check every screen fits every iPhone size (see below); CI runs it too
npm run sounds     # regenerate the three effects in assets/sounds (see below)
npm run icons      # redraw assets/icons and rebuild the path data (see below)
npm run locale     # rebuild the strings from locales/en-GB/ (see below)
```

Formatting is Prettier's, configured in `.prettierrc.json` — 100 columns and
single quotes, which is what the code was already written to. `npm install`
points `core.hooksPath` at `.githooks`, whose `pre-commit` formats the staged
files and stages the result, so what lands in a commit is always formatted.
`git commit --no-verify` skips it. CI (`.github/workflows/ci.yml`) runs the
four checks above on every push: format, types and the jest suite in one job,
and the screenshot walkthrough in another, which builds the app for web,
drives it through all eighteen screens in Chromium and fails if any cannot be
reached or the app logs an error on the way — the images it took are kept as
an artifact of the run, so a red job can be read rather than reproduced. Two
things are left alone by the formatter: Markdown, because
Prettier pads table cells out to the widest row and the screenshot table here
would become unreadable in source. A file
staged in part is formatted whole, since Prettier can only see what is on disk.

If Metro says it cannot resolve a package that is plainly in `package.json`, the
tree on disk is behind the manifest: `npm install`, then `npx expo start -c` to
throw away the bundler's cache.

## Onto an iPhone

Three ways, cheapest first. The first needs nothing but the phone.

**1. Expo Go — no build, no Apple account.** Every native module the app uses
(`expo-audio`, `expo-haptics`, `expo-font`, `async-storage`, `react-native-svg`,
`react-native-safe-area-context`) ships inside Expo Go, so the app runs there as
it is:

```bash
npm start                     # then scan the QR code with the iPhone's camera
npm start -- --tunnel         # if the phone is not on the same network
```

Install **Expo Go** from the App Store first. This is the fastest way to look at
a change on real hardware, and the JS reloads as you edit. What it cannot show
you is the app's own icon, its splash screen, or how it behaves when it is not a
guest inside another app.

**2. A signed build you keep — EAS, `preview` profile.** This produces an `.ipa`
that installs on registered devices and survives being closed:

```bash
npm run eas:login             # an Expo account, free
npm run build:ios             # a signed build on Expo's Macs
```

The CLI is not installed — the scripts reach it with `npx eas-cli`, which
fetches it on demand. Its own messages say to run `eas login` and `eas build`;
those work only if you have installed it globally (`npm i -g eas-cli`), so use
the scripts or put `npx` in front.

The first run asks for an Apple ID and offers to create the signing certificate,
the provisioning profile and the App ID for you; say yes to all three. It also
asks which devices to provision — `npx eas-cli device:create` registers an
iPhone by UDID, which the phone gives up by opening the link EAS shows you. The
build runs on Expo's Macs and hands back a URL; open it on the registered phone
and it installs.

An **Apple Developer Program membership** is needed for this — ad-hoc
distribution is not something a free Apple ID can do. The alternative is
TestFlight (`npx eas-cli build --platform ios --profile production` then
`npx eas-cli submit --platform ios`), which needs the same membership but no
UDIDs and gives up to 10,000 testers.

**3. Your own Mac.** With Xcode installed, `npx expo run:ios --device` generates
the native project, builds it and installs it over the cable. A free Apple ID
can sign this one, though the app expires after seven days.

### "Developer Mode is needed"

A phone thing, not a build thing. Since iOS 16 a device will install a
development-signed app and then refuse to launch it until Developer Mode is
turned on. On the phone: **Settings → Privacy & Security → Developer Mode**,
switch it on, let it restart, then tap **Turn On** at the prompt and enter the
passcode. The menu only appears once such an app has been installed, and the
setting sticks — it is asked for once per device, not once per build.

Ad-hoc builds do not ask for it, so being asked says the build was signed with a
development profile: a development-client build (`npm run build:ios:dev`), one
installed from Xcode, or a `preview` build whose credentials EAS took from a
free Apple ID rather than a paid team. `npx eas-cli credentials` says which
profile a build was signed with.

Whichever route: **the bundle identifier is `com.mattonfoot.deduction`**, set in
`app.json`. It has to be unique across the App Store and match the team the
build is signed by, so change it before the first build if that is not yours —
after the first build it is what identifies the app, and changing it makes a
different app.

`/ios` and `/android` are not in the repo. Expo generates them from `app.json`
whenever a build needs them, so the config is the source of truth and there is
no native project to keep in step by hand. `npx expo prebuild --platform ios`
writes one out if you want to look at it.

## Into the stores

`docs/store.md` holds every word the two stores ask for — names, descriptions,
keywords, the content-rating answers and the data-safety answers — written once
so both say the same thing. `docs/privacy.html` is the policy page both require
a link to; it needs hosting somewhere public, and GitHub Pages serving `/docs`
off this repository is the shortest route to a URL.

Both stores want a paid account before they want anything else: **Apple
Developer Program** at $99 a year, **Google Play Console** at $25 once. Neither
can be hurried, and the Play one has a wall behind it — see below.

A release is two commands per platform:

```sh
npm run build:release      # both platforms, production profile
npm run submit:ios         # to App Store Connect, then TestFlight
npm run submit:android     # to the internal track, as a draft
```

`eas.json` carries what is not a credential: the Play submission goes to the
**internal track** as a **draft**, so promoting a build to production stays a
decision somebody makes in the console rather than something a command has
already done.

What it deliberately does not carry: `appleId`, `ascAppId` and `appleTeamId`
belong to whoever is submitting, and EAS asks for them on the first run and
remembers them. The Android side needs a **Google Cloud service-account key**
with Play permissions, saved as `play-service-account.json` in the project root
— `.gitignore` keeps it out of the repository, and it must stay out.

Version numbers are in `app.json`: `ios.buildNumber` and `android.versionCode`,
both starting at 1. `eas.json` sets `appVersionSource: local` with
`autoIncrement` on the production profile, so EAS bumps them in `app.json` and
the bump has to be committed — a build whose number went up in a file nobody
committed is a build nobody can reproduce.

### The two-week wall

A **personal** Play account opened after November 2023 cannot publish to
production until it has run a closed test with **12 testers opted in for 14
continuous days**. There is no shortening it. An organisation account skips the
requirement and is verified differently.

So open the Play account first, get a build into closed testing, start that
clock, and do the App Store submission while it runs.

### Before either of them

`npm run sizes` walks both platforms now — five iPhones and six Android
viewports, the narrowest of which is a 320 dp phone, what a 360 dp handset
reports when the reader turns display size up. It checks geometry on the web
export in Chromium, which catches a row that will not fit and nothing that
depends on actually being Android. A device or emulator still owes the app a
look before it ships: haptics, audio, fonts and the back gesture are all things
only the real thing can answer for.

## Dependencies

**The Expo SDK decides the versions, not npm.** Everything with a native side —
React, React Native, and the `expo-*`, `react-native-*` and AsyncStorage
packages — is pinned to what the SDK in use was built and tested against, which
is often behind what npm calls latest. The list lives in
`node_modules/expo/bundledNativeModules.json`, and `npx expo install --check`
compares the manifest with it. Upgrading one of those on its own is how a
managed app ends up with a JS package its native build does not match; they move
together, when the SDK does.

Two more that are held back on purpose:

- **jest 29.** `jest-expo` 57 is built on jest 29 — its dependencies name
  `babel-jest`, `jest-environment-jsdom` and `jest-snapshot` at `^29`, and
  running the 30 runner over them mixes two versions of jest in one process.
  It goes up when `jest-expo` does, and `@types/jest` follows it.
- **`react`, `react-dom` and `react-test-renderer` at an exact 19.2.3.** The
  first two are the pair the SDK ships; the third is versioned in lockstep with
  React and names it as a peer, so a caret there resolves to a build asking for
  a React the SDK will not let us install. A patch on one side only is the
  version skew React warns about, so none of the three carries a range.
- **`@testing-library/react-native` 13.** Version 14 swaps
  `react-test-renderer` for the separate `test-renderer` package and depends on
  the jest 30 matcher utilities, so it belongs with the jest upgrade above
  rather than ahead of it.

Everything without a native side — TypeScript, Prettier, Playwright — tracks
latest.

`npm outdated` therefore reports a long list on a repository that is fully up
to date, because its "latest" column knows nothing about the SDK. What it is
useful for is the *wanted* column: anything where wanted and current differ is
a stale lockfile and safe to take.

### Security

`npm audit` is clean, and one thing keeps it that way:

| | |
|---|---|
| **uuid** (moderate, `<11.1.1`) | Fixed with an `overrides` entry in `package.json`. It arrives under `xcode`, which asks for `^7` and is four levels below anything this repo depends on directly, so an override is the only way to move it. `xcode` uses `uuid.v4()` to number the entries of a generated Xcode project, which the named exports of 14.x still cover. |

An **image-size** advisory (high, DoS in the ICNS, JXL and HEIF parsers) used to
sit here with no patched version to move to. Metro 0.84.5 stopped depending on
it, so it is out of the tree rather than fixed in place, and there is nothing
left to say about it.

## Screens

**[Every screen, as the build draws it](docs/screenshots.md)** — twenty-three
captures from the real app, regenerated by `npm run screenshots` and walked
again in CI. **[On an iPad](docs/ipad.md)** is the same walk at tablet
size, which is a different and less flattering story — and the reason
`app.json` sets `ios.supportsTablet: false`, so the App Store offers Deduction
as an iPhone app and an iPad owner gets the phone build letterboxed rather than
the phone layout stranded on a tablet.

Every screen is also mounted under jest, in
`src/screens/__tests__/screens.test.tsx`: stood up inside the same safe-area
and theme providers the app wraps it in, then read the way a screen reader
would — by role and label, the same handles the walkthrough drives the browser
by. Those tests ask three things of each screen: that it comes up, that the
right words are on it, and that the buttons which should be dead are — the
difficulties while a puzzle is being built, **Undo** on an untouched board,
**Highlight** before a clue has been read, **Night colours** while the device
is deciding. What a screen *looks* like is not asked there; that is what the
captures are for.

## How you play

1. **Start** — the screen is halved. The top half is a panel of the link
   colour carrying two lines in white, sitting in the middle of it with nothing
   to press: "One solution, never guessed, pure…" and then, in the largest type
   the app has, **…Deduction** — the name picking the sentence back up where the
   line above dropped it. Nothing is written under it; the bottom half is the
   page's own colour and holds the two ways in, **Daily** above **Play** with a
   rule between them. Everything hangs off the same left margin so the eye drops
   down one edge. **Settings** and **Statistics** are text at the foot of the
   screen — Statistics pushed to the right so the two sit in opposite corners
   rather than reading as a pair. Under **Play**, set the same size as it and
   with no rule between them, is **How to play**, which opens a menu of lessons
   rather than a board: the rule says *these are two
   different offers*, and this is not a third one — it is the same offer
   explained, for the reader who has never met a logic grid.
   The panel takes half the screen, or whatever leaves the list under it room
   to stand, whichever is less: on an iPhone 11 Pro half was 406 points, the
   numbered puzzles and everything around them want 398, and the 34 points the
   home indicator takes under the back link tipped the list into scrolling.
   Decoration gives way to the thing the player came for. It is worked out from
   the window and the inset alone, so every screen wearing the panel on a given
   phone gets the same one — which is the whole point of it — and a phone with
   the room still gets exactly half.
2. **Play** asks which of two games you want, and then how big. The first thing
   under Play is two words: **Pure Deduction**, where the board keeps the
   bookkeeping, and **Classic logic**, where every mark on it is yours. All
   three board settings — automatic crosses, worked-out ticks, marks checked
   against the clues read — are off for the whole of a Classic game and cannot
   be turned back on, so ruling out the rest of a row is part of the work and
   forgetting to is part of the risk. It is not a setting, because a setting is
   something you forget you changed: it is chosen on the way in, it holds for
   the game, and it goes into the seed — so game 7 at Advanced is two puzzles,
   one on each side, and each list ticks off only its own. The player's own
   settings are never written to; they are what comes back the next time a Pure
   Deduction game opens. The board does the turning-off itself, reading the mode
   out of the puzzle's own seed, rather than being handed three settings a
   caller remembered to clamp: the three switches on the puzzle's settings page
   are shown as they stand — off — and held there with the reason under them,
   and there is no other door into them while a game is in play. What a Classic
   time is worth is kept separate too, in the share line and in the statistics.

   Either one opens the difficulties, which is the same page with its bottom half
   swapped — the panel above is the same block, given the same half, as it is on
   every screen before a board: Play → a way of playing → a difficulty → a
   number changes the bottom half four times and never the top. It is
   where a game you left in progress waits: **Continue**, one word above
   everything else, which picks it up with the clock where it stopped. Under it
   a **Play** heading — with a rule drawn out of the word to the right of it —
   and **Beginner** (3 × 3), **Advanced** (3 × 4), **Expert** (4 × 4),
   **Pro** (4 × 5) and **Legend** (5 × 5), set as a list of words as large as
   the half they stand in allows: the whole list is on the screen at once, since
   a word that has to be scrolled to might as well not be there. The shapes are
   not printed beside the names — they are on the board a minute later, and were
   never the thing being chosen — but a screen reader still hears them. The
   shape is what makes the difficulty: the first number is how many items each
   set holds, the second how many sets take part, so a Legend puzzle is five
   items across five sets and ten grids to fill. The ladder climbs one at a
   time and alternates which way it grows — another set to keep track of, then
   another entity to place — because a step that added both at once would double
   the board rather than stretch it, and read as a different game rather than
   the next one.
3. **A difficulty opens its games, numbered from one**, under the name of the
   game they are — **Play Pure expert**, which is the way of playing and the
   difficulty chosen on the two screens behind it. A puzzle is decided entirely
   by its seed and its shape, and the generator is deterministic, so the number
   *is* the puzzle: game 7 at Expert holds the same cast, the same answer and
   the same clues on anybody's phone, this year or next. Pick one and
   it starts — that number becomes the seed. The list is paged rather than
   scrolled, five to a page — which is what the half of the screen under the
   panel holds at the size every choice in the app is set in, on every iPhone
   from the SE up — with **Previous** and **Next**
   under it, and between them a
   magnifying glass that zooms the list out: one press and the five rows are
   five *groups* of five puzzles — **Puzzles 1–5**, **6–10** and so on — another
   and each row is twenty-five, with the same two words paging the groups the
   same way. Press a group and it opens; press the glass and you are back out
   on the page that holds the one you left. That is how the hundredth puzzle,
   or one a friend named, is three taps away rather than twenty. A group's
   box ticks when every puzzle in it is finished, and its row says how far
   through it you are once there is anything to say. Every row is
   **Puzzle 7** with a box on its left, empty until you finish it and then
   ticked, drawn the way the settings screen draws a checkbox because that is
   what it is: a column of them says how far through a difficulty you are
   without reading a word. A finished one carries its time on the right as well,
   which is the thing to beat. Starting any
   game replaces the one saved in progress, which is the only way to throw one
   away, since choosing what to play instead is the same decision.
4. **Daily** is the other way in, under the same panel: today's four
   challenges, one per difficulty, seeded by the date so everybody gets the same
   four on the same day. Each is
   played once — finish one and its row shows the time instead, and pressing it
   opens the result rather than a board. Tomorrow the date moves the seed on and
   all four are open again. Under the heading, once there is one to speak of, a
   line says how many days running you have finished one — *3 days running* —
   and nothing at all until then: the app counts nothing at you, and a run of
   days is the one number here that is yours to keep. Yesterday's keeps it
   alive while today is still open. The theme, as everywhere, is drawn by the
   seed: one of five settings, its sets and its cast sampled from pools of
   fourteen items each, so two puzzles rarely share a line-up.
5. **A puzzle introduces itself.** Before the board is anything to look at, a
   window says what went wrong and why it matters — a manifest out of the
   airlock, an order pad under a mop bucket, entry cards blown out of a show
   marquee — because a logic grid is a table of facts about people who do not
   exist until somebody says what is at stake. Three are written per theme and
   the seed picks one, so a puzzle keeps its story and two people comparing
   puzzle 7 are talking about the same disaster. It says what happened and never
   what the answer is, so it costs nothing and is not counted; **Info** in the
   bottom row opens it again, for a game picked up a day later.
6. **Game** — the board names the game in the same ruled title every other
   screen uses — **Pure advanced**, **Classic legend**, **Daily beginner**:
   which of the three ways it is being played, then how hard. The difficulty
   alone stopped being the whole name the day the same number became a
   different puzzle on each side of the mode menu, and the daily is a third
   thing again. The burger sits beside it, and underneath, which one of them
   this is: the number off the list for a numbered game, and for a daily the
   day it was set, since nobody picked a daily and the date is the only thing
   that tells one from another. There is nothing else: no clock, because one counting up is a thing to watch rather
   than a thing to use. The time is still kept, saved with the game and read
   out at the finish. The whole puzzle is drawn as one staircase of grids, the way a
   printed logic puzzle is laid out: every pair of sets meets in its own grid,
   so a four-set puzzle is a 3 × 3 arrangement holding six grids, and each grid
   is items × items. Each item is headed by its own silhouette rather than its
   name, on both axes: a name long enough to read has to be turned on its side
   above a column, and a picture is the same shape whichever edge of the board
   it sits on. The ordered set is the exception — a year, a depth or a price is
   headed by the value itself, since fourteen drawings of a stack of discs
   differ only by how many discs are in the stack, and nobody counts discs at
   the size a heading gets. It is written the way it is written everywhere else
   — "£17", "215cm" — with the unit set smaller than the figures, since the
   figures are what you compare and the square is theirs. A whole scale is set
   in the size its widest value needs, so no heading in it is drawn larger than
   its neighbour, and in four fifths of that square rather than all of it — a
   number set to the edges meets the next one with no air between them, and a
   row of years reads as one long number. Tap one to open the card that says,
   in words, which is which.
   Nothing on the screen scrolls: the board opens at the size
   that fits the space it is given, with the clue in play beneath it. The board
   takes no marks until you have read a clue — with nothing said about the
   puzzle, a mark could only be a guess. After that, tap a square to cycle it
   blank → ✕ → ✓, or **hold it down** to tick it outright from
   wherever it was. The cycle is in the right order — a board is mostly crosses
   — but it puts the mark a puzzle is actually won with two taps out of the way,
   so the tick gets a gesture of its own. Holding sets rather than toggles: a
   square already ticked stays ticked and nothing goes on the undo stack, and
   one tap clears any tick. A screen reader cannot make a gesture, so every
   square carries the same thing as an action, **Tick it**, in the rotor.
   A tick crosses out the rest of its row and
   column for you, and cycling that tick back to blank takes those crosses away
   with it — anything you crossed by hand stays put. **Automatic crosses** and
   **Auto add facts** — which fills in a tick that follows from two others, so a
   pairing carried across a shared entity lands on the board without you copying
   it over — can both be turned off, from the menu or from Settings. So can
   **Check against clues**, which shades a mark that argues with a clue you have
   already read: not a hint, since the clue is on the screen and the shading says
   only what re-reading it would have said, but *having* to re-read it is the
   game, so it is a switch rather than a rule. It gives nothing away that the
   board does not — nothing in it comes from the answer — and it says so on the
   square's own label as well as in the shading, since shading is the one thing a
   screen reader cannot see. A mark you
   made is drawn heavily and one the board worked out lightly, in the same shape
   and the same colour, so which is which survives being read in greyscale.
   The set names and item pictures stay pinned while the grids scroll sideways,
   and − / + resize the squares past the fit.
7. **Clues arrive one at a time.** They do not always use names: about a third
   of the time a clue describes something instead — "the diver with a beard",
   "no payload made of glass" — and a description that covers two things says
   something about both at once. The cards behind the labels are where those
   descriptions are written down, which is what makes tapping them worth doing;
   **Previous** and **Next** on the card walk the rest of the set, since a
   description is a question about all of them rather than about the one whose
   picture was tapped.
   **Clue** opens a window with one clue in it, under a line saying who is
   supposed to have said it — "One diver remembered that…", "Word went round
   that…" — drawn from the seed and the clue's own number, so it is the same
   line every time that clue is read. The ones that name somebody use the
   theme's own word for one of its cast. It says who, never what, so it cannot
   help or mislead: a clue is a bare fact, and a bare fact is nobody's.
   **Previous** and **Next** sit under it, with which clue you are on between
   them.
   Previous walks back through the clues you have already read, which is free.
   Next walks forward through them and, at the end of them, asks for a new one:
   the same press, and the same cost, so reading a clue stays the one decision
   the game counts and cannot be got round by walking forwards. The window is
   there because a clue needs the room — the longest ones name two things by
   description apiece and ran off the end of the panel this used to be. **Undo**
   sits beside Clue at the bottom left. On the right are the two that show you
   something rather than change anything: **Info**, which opens the briefing
   again, and **Highlight**, which lights up every row and column the clue in
   play talks about — it fills with the colour while it is on, so the board does
   not have to be read to find out.
   A clue reads the same whether or not the board has caught up
   with it: the game tracks which clues are spent, since that is how the button
   knows which to hand over next, but it does not say — whether a clue still has
   something to give is the thing worth working out, and a panel that struck
   itself through would be marking your work. A clue
   you pass over is not gone — the button wraps round to it on a later lap, by
   which time the board may have enough on it for the clue to bite. **The clues
   never run out**, and nothing announces it: a puzzle carries only the handful
   needed to crack it, so when they are all spent the game writes you a new one,
   and another after that, each arriving like any other clue. How
   many you read is the score the statistics keep — there is no total to read it
   against, so working a clue harder before asking for the next is the whole
   game.
8. **Undo** takes back one mark at a time, autos and all. **Clue**
   looks at the board before it hands anything over — not at whether it is
   *right*, but at whether it agrees with itself. Ticks chain, so two of them
   can end up pairing one person with two things, or with something a third
   mark crosses out; no answer fits a board like that, and a clue read against
   one is a clue wasted. When that has happened it stops the game with a window
   saying how many marks disagree, offering **Rewind**, which takes moves back
   until the board holds together — or **Leave it to me**, which closes the
   window on a board with the disagreeing marks lit up, to sort out by hand.
   **It never says which of them is the wrong one, because it does not know.**
   That is deliberate: the board used to be checked against the answer, which
   made filling a grid in at random and reading the red squares quicker than
   solving it. A contradiction is something the player could have spotted
   unaided; a wrong guess is the solution. The
   clock starts when you ask for the first clue — with nothing to go on there
   is nothing to solve, so the time spent reading the sets is not part of it —
   and stops when the last square is right. It also stops whenever the board is
   not in front of anybody: the phone locked, the screen gone, a call taken, the
   app put away. A puzzle somebody slept on is not a puzzle that took nine
   hours, and the clock is what the finish is measured by. The board takes no marks before
   that first clue either, since a mark made with nothing to go on is a guess,
   and a square tapped early buzzes and says why: *Nothing to go on yet — tap
   Clue for the first one.* Every time rather than once, because it answers a
   thing the player just did. Finishing replaces the board with
   the result: the clock, how many clues it took, how the game compares with
   your earlier ones, and **the answer as a table** — one row per person, one
   column per set, so the whole solution reads across in a line. The first set
   stays pinned while the others scroll sideways, which keeps every heading on
   one line. The grid does not come back: a solved board takes no more marks,
   and the answer above it says everything the squares would. The burger goes
   with it: the menu behind it holds the two board settings and the way to
   start this puzzle over, and a finished board has no use for the first two.
   The third moves to the result, where it is wanted: **Play again**, beside
   **Share** and the same width as it, puts the puzzle back the way it was
   found — blank board, clock at zero, no clue read. It asks nothing first,
   since the game is already in the history and there is nothing here to throw
   away. A finished **daily** gets Share on its own: there is one a day at each
   difficulty, nobody picked it, and everybody is racing the same board under
   the same terms, so a second go at a time already set is not a second go at
   the same thing. `◀ Back` still leads to the setup screen, where a
   *different* puzzle is chosen.
9. **Settings**, behind the burger at the top left, holds everything that acts
   on the game rather than on a square: the two board settings and the colour,
   boxed and named exactly as the settings screen has them (they are the
   player's, not the puzzle's, which is why they are worth reaching mid-game),
   then **Restart** (same puzzle, fresh board and clock), which throws
   away a filled-in board and so asks first. A restarted puzzle is one nobody
   has begun — no clue read, nothing marked, the clock at zero — and a puzzle
   left in that state leaves nothing behind: there is no **Continue** for a
   game that has not started, whether it was restarted or simply opened and
   put straight back down. There is no way to be shown the
   answer: a puzzle that can be given up on is a puzzle nobody has to finish,
   and finishing it is the whole of the game. It is left the same way as
   every other screen — `◀ Back`, bottom left — which returns to the board.
   The board's own `◀ Back` goes back one step further, to the setup screen
   the puzzle was chosen on, so the next one is a tap away; the board is saved
   on the way out either way, and it is the first thing on that screen if you
   want it back.
10. **Settings** — a list of names with a box, a slider or a value against
   each: the board pair above; **match the device**, which follows the phone's
   own light and dark setting and turns with it, and **night colours** for a
   warm near-black page when it does not; **colour**, which cycles through the
   five the app draws in and is reachable from the game's menu too; **volume**,
   in four steps from off; and **vibration**. Nothing explains what any of them
   does, because all of them show their effect the moment they are touched.
   They are written to disk, so they are the same the next time the app opens.
11. **Come back later** — the board saves itself as you play, so closing the app
   mid-puzzle costs nothing. It is waiting behind **Continue** on the difficulty
   screen when you come back, with the clock where you left it, the same
   puzzle in front of you, and your last twenty moves still there to undo.
   "As you play" starts with the first clue: a puzzle opened and put down
   before reading one is not kept, since there is nothing in it to come back
   to.
12. **Statistics** — solved count, time played, day streak, clues read (in total
   and per puzzle), a table of best and average times by difficulty, a chart of
   recent solve times, and the list of recent games. Finishing a puzzle shows
   how that time compares with your earlier games at the same size.

## Getting around

One rule, everywhere: **the way back is `◀ Back`, at the bottom left.** Every
screen but the start page has it, in the same words and the same place, and it
goes back exactly one step.

The top left is left to one thing: the **burger** on the board, which opens the
game's menu. That is the only control in that corner anywhere in the app, so a
tap there always means the same thing — and it is there only while there is a
board to work on. The finish takes it away with the grid, and the theme's name
slides over to the left margin every other screen's title stands on. A corner that goes back on one screen and
opens something on another is a corner nobody trusts, which is why no screen
carries a header button at all — a screen's name is `RuledTitle`, which is text
— and the menu is dismissed with `◀ Back` rather than a cross where the burger
was.

`src/ui/BackLink.tsx` is the link itself — one component, so the wording, the
tap feedback and the position cannot drift apart between screens. Its triangle
is one of the app's own silhouettes rather than a typed glyph, so it is solid
and the same shape everywhere. It also carries the bottom safe area, which makes
it the last thing on a screen: the scrolling part above it never has to leave
room for the home indicator.

The start page is the one screen with nothing behind it, so it has no back link.
Its bottom row is **Settings** and **Statistics** instead — plain text, left and
right, in the place the eye has already learned to look.

## Project layout

```
App.tsx                     screen switching + puzzle generation entry point
scripts/screenshots.mjs     drives the app in a browser to refresh docs/screenshots
scripts/sounds.mjs          synthesises the three effects in assets/sounds
scripts/icons.mjs           draws the silhouettes and collects them into path data
scripts/icons/              the drawing kit, and one module per theme
src/data/themes.ts          which themes, in what order, and the numbers the
                            ordered sets compare by — the rest is in the locale
src/data/sizes.ts           the five sizes, and the difficulty each is called
src/data/openers.ts         who is supposed to have said a clue
locales/en-GB/               every word the app says: the interface, the lessons,
                            the achievements, and a file per theme
src/i18n/                   t(), plural(), and the module built from those files
src/data/briefings.ts       why anybody wants the puzzle solved
src/puzzle/types.ts         puzzle, clue and theme model
src/puzzle/rng.ts           seeded PRNG (a seed always rebuilds the same puzzle)
src/puzzle/generator.ts     builds a solution, then a minimal clue set for it
src/puzzle/solver.ts        constraint solver: propagation + search
src/puzzle/describe.ts      clue objects → sentences, using each theme's wording
src/game/board.ts           the player's ticks and crosses, contradictions, win check
src/game/library.ts         the numbered catalogue and the daily seed
src/game/modes.ts           the two ways a numbered game can be played
src/game/lessons.ts         the seven boards behind How to play, their walks,
                            and what the Clue button makes of a marked one
src/game/clues.ts           what a clue asks of the board, which are spent, and
                            how a new one is written when they run out
src/game/layout.ts          the staircase arrangement + the answer table
src/game/persistence.ts     what gets written to disk, and the guards to read it
src/game/usePersistence.ts  saved game + finished games as React state
src/game/time.ts            duration formatting
src/game/useTimer.ts        elapsed-time hook
src/stats/summary.ts        history → stats per difficulty, streaks, improvement notes
src/game/achievements.ts    history → what the player has actually done, one card each
src/storage/store.ts        the only module that touches AsyncStorage
src/components/             GridBoard, Mark, SolutionTable, ItemCard, …
src/components/Popup.tsx    the window shell the briefing, the clue and a lesson
                            all wear
src/screens/                SplashScreen, StartScreen, SetupScreen, NumbersScreen,
                            DailyScreen, ResultScreen, SettingsScreen,
                            GameScreen, GameMenuScreen, StatsScreen,
                            MenuScreen (the ways of playing and the two menus
                            behind How to play), TutorialScreen, and
                            CrashScreen, which none of the others lead to
src/ui/Boundary.tsx         the one error boundary, around the whole shell
src/game/settings.ts        the player's settings, and reading them back
src/game/useSettings.ts     those settings as React state, written as they change
src/ui/                     Text, ThemeProvider (day/night), palettes,
                            spacing, borders, sound and haptics
src/ui/accents.ts           the five colours the app can be drawn in
src/ui/BackLink.tsx         the bottom-left `◀ Back` link, the one way back
src/ui/Choice.tsx           one row of a menu: a difficulty, a lesson, a game
src/ui/ToolButton.tsx       Undo, Clue, Info and Highlight, on a board or a lesson
src/ui/ZoomPair.tsx         − and +, over the right-hand end of either
src/ui/RuledTitle.tsx       a screen's name with a rule drawn out of the word
src/ui/SettingRow.tsx       the boxes, sliders and word-actions the two settings
                            screens are made of
src/ui/TitlePanel.tsx       the app's name on a block of the link colour, the
                            top half of every screen before a board
src/ui/Pager.tsx            Previous and Next, shared by the three lists
src/ui/Icon.tsx             one silhouette, drawn in whatever colour it sits in
src/ui/icons.generated.ts   the silhouettes as path data (generated, committed)
scripts/app-icon.mjs        the app icon, drawn at every size the stores ask for
scripts/splash.mjs          the words on the launch screen
assets/icons/               one SVG per item, theme, interface icon and board mark
docs/app-icon-source.png    the artwork the app icon is held to
docs/cast.md                a paragraph on each of the seventy people, for whoever draws them
assets/sounds/              the three effects, committed as 16-bit mono WAVs
```

## How the board is laid out

`src/game/layout.ts` turns a set count into the classic arrangement. Sets 1…N-1
run across the top as columns; sets 0, N-1, N-2 … 2 run down the side as rows.
A block is drawn where a row set meets a column set for the first time, which
leaves the familiar staircase:

```
              Destination   Ship     Launch
   Astronaut     ■■■■       ■■■■      ■■■■
   Launch        ■■■■       ■■■■
   Ship          ■■■■
```

Four sets therefore give a 3 × 3 arrangement of six grids, three sets a 2 × 2
arrangement of three, and five sets a 4 × 4 arrangement of ten — every pair of
sets exactly once, which is what makes cross-referencing possible: a tick in
Astronaut × Ship can be carried into Ship × Launch without leaving the board.

**The headings stay put.** The board opens at the size that fits, so nothing
scrolls until the player zooms in — and once it does, the pictures across the
top and the pictures down the left have to keep saying what every tick is
about. So the board owns its own scrolling rather than sitting inside the
screen's: the column headings live outside the up-and-down scroller and the row
headings outside the sideways one, which is the only arrangement that pins both.
Nesting cannot do it — whichever scroller is outermost drags one set of headings
with it — so the grids drive the column headings from their own `onScroll`,
unanimated, and that strip has no finger on it of its own. Two scrollers the
player could move independently would come apart.

It slides a whole grid at a time, in both directions: `snapToInterval` is a
block plus its rule, so a flick lands on a grid edge rather than stopping half
way through one, and a column of squares is never split between two sets.
That is a native ScrollView prop — react-native-web drops it, so the browser
cannot show it and the walkthrough cannot check it; `src/components/__tests__/board.test.tsx`
holds the instruction to still being given, and `npm run sizes` zooms a board
past the edges of the screen and checks the headings do not scroll away.

## Colours

There are two palettes, `dayPalette` and `nightPalette` in `src/ui/theme.ts`,
and a screen never names a colour — only a role. `ThemeProvider` resolves the
player's preference (day, night, or match the device) against what the device is
actually doing and hands the result down; `useTheme()` reads it. "Match the
device" needs `userInterfaceStyle: "automatic"` in `app.json` to mean anything:
pinned to `light`, iOS tells every app the device is in day colours whatever the
player has set.

`StyleSheet.create` bakes its colours in at the moment it runs, so a stylesheet
written at module scope can never change scheme. Every component writes its
stylesheet as a function of the palette instead — `const makeStyles = (palette)
=> StyleSheet.create({...})` — and calls it through `useStyles`, which builds it
once per palette rather than once per app. Switching schemes is then a context
change, and everything below redraws.

The night palette is not the day one inverted: the ground is a warm near-black
rather than a pure one, the ink is a soft off-white so it does not glare, and
the board's two squares sit a little *lighter* than the page — the same
"printed on the paper" relationship read the other way up, because on a dark
ground it is the ink that has to lift off the page.

The **accent** is the one colour in the palette the player picks. A puzzle used
to carry its own, which meant the app changed colour every time the generator
rolled a different theme — a decision nobody made, taken away from the only
person with an opinion about it. `src/ui/accents.ts` holds the five it can be
instead, and the **Colour** row on the settings screen and on the game's own
menu cycles through them; a theme now decides only what a puzzle is *about*.

Each accent has two cuts. The `day` one is dark enough to carry white text; the
`night` one is lightened so it can be read on a near-black page, which leaves it
too pale for white. `resolvePalette` puts the right one in `accent` and always
puts the day one in `accentGround`, which is what the title panel is painted in
— so the panel is the same colour after dark and the white on it still reads.

### The colours

The two schemes, as they stand:

| Role | Day | Night | Where it lands |
|------|-----|-------|----------------|
| `accent` | set by the player | set by the player | links, ticks, headings, a chosen difficulty |
| `accentSoft` | set by the player | set by the player | nothing at present — see below |
| `accentGround` | the colour's day primary | the colour's day primary | the title panel, in both schemes |
| `bg` | `#F6F3EC`, or the colour's own | `#14161C` | the page |
| `surface` | `#FFFFFF`, or the colour's own page | `#1B1E26` | cards |
| `surfaceAlt` | `#FBF9F3`, or a shade into that page | `#20242D` | a card with nothing on it yet |
| `boardLight` | `#F1EEE4` | `#232733` | the board's lighter square |
| `boardShade` | `#E7E1D4` | `#2C313F` | the board's darker square |
| `ink` | `#1D2333` | `#ECEDF2` | everything you read |
| `inkSoft` | `#5C6379` | `#A9B0C2` | a second line |
| `inkFaint` | `#98A0B3` | `#6C748A` | labels, and what a row says underneath |
| `line` | `#E7E1D4` | `#2C313F` | borders |
| `lineStrong` | `#D2CAB6` | `#3C4354` | the board's outer edge |
| `danger` | `#D6455D` | `#FF7A8E` | discarding, clearing, a wrong mark |
| `success` | `#2E9E6B` | `#5FCF9B` | a personal best, a faster run |
| `chart.series` | `#2A78D6`, or the colour itself | `#6E9BE8` | the bars on the trend |
| `chart.grid` | `#EBE6DA`, or a shade of that page | `#2C313F` | its gridlines |
| `chart.reference` | `#B7AF9C`, or a deeper one | `#4A5265` | its average line |

And the five the player can pick between. Each is a small set rather than a
single hue — a **primary** for links, ticks and headings, a **secondary** held
for the quieter half of the same job, and optionally the **page** they are meant
to sit on — with a set per scheme:

| Colour | Day primary | Day secondary | Day page | Night primary | Night secondary |
|--------|-------------|---------------|----------|---------------|-----------------|
| Blue | `#064789` | `#427AA1` | `#EBF2FA` | `#7AA8D0` | `#4E88B5` |
| Violet | `#7A64FF` | `#8B8BE8` | `#F8F7FF` | `#8B8BE8` | `#7A64FF` |
| Teal | `#0F7C7B` | `#77B2AE` | — | `#4FC7C4` | `#357E7C` |
| Green | `#2F8F4E` | `#89BC95` | — | `#6ACF72` | `#45834B` |
| Rust | `#B25F2E` | `#D1A284` | — | `#E39A63` | `#8E6342` |

A colour with a page of its own brings the shades that sit on it too —
`surface`, `surfaceAlt`, `boardLight`, `boardShade`, `line` and `lineStrong` are
worked out from that page by `pageShades`, because leaving the warm cream board
squares on a cool blue page reads as a mistake rather than as a choice. A colour
with no page leaves the scheme's own alone, and its hand-picked shades stay
exactly as they are.

On such a page a card **is** the page rather than a white sheet laid on it: a
white card on a tinted page is the brightest thing on the screen, which is a lot
of emphasis for something that only means "these belong together" — its border
and its shadow already say that. The quieter surface goes the other way, a shade
*into* the page rather than out of it.

The chart goes with them: its gridline and its average line are page shades
doing a chart's job, and its bars take the colour the app is drawn in. A chart
in a different blue from everything around it, on a blue page, reads as an
accident rather than as a second meaning.

Violet's two colours serve both schemes, swapping which of them leads: on a pale
page the deeper one leads and the lighter is the quiet half, and on a near-black
one it is the other way round.

The secondary used to be where the board drew a tick it had worked out for
itself. It no longer is: a mark the board made and a mark the player made are now
the same colour and are told apart by how heavily each is drawn, because a
distinction carried on colour alone is one that anybody colour-blind, or reading
in sunlight, does not get. Nothing else took the colour over, so `accentSoft` is
currently a role with no landing place — kept because a colour being a *set*
rather than a single hue is part of the contract, and worth a decision rather
than a quiet deletion.

Anything painted in the accent asks which ink to put on it rather than assuming
white: `inkOn` picks whichever of white and the page's own ink reads better on
that ground, so the title panel and a solid button work with a deep navy and
with a pale lilac alike, and the status bar follows the panel it sits on. A test
holds every primary to at least 3:1 against whichever ink it gets.

Green's night primary is a leaf green rather than the mint `success` uses at
night: two greens a shade apart, one meaning "a personal best" and one meaning
nothing at all, is a distinction nobody can be asked to make. A test keeps every
primary off both `success` and `danger` in both schemes.

## Typography

The typeface is **Outfit**, a geometric sans loaded from
`@expo-google-fonts/outfit`. A custom family has one file per weight and
`fontWeight` cannot pick between them — asking for 700 of a family with no bold
face gets a synthetic one, which smears the letterforms — so `src/ui/Text.tsx`
is a drop-in `Text` that reads the weight out of the style, swaps in the face
that carries it, and drops the weight so nothing is emboldened twice. Every
screen imports `Text` from there rather than from React Native, and `App.tsx`
waits on `useFonts` before drawing so the app never reflows from a system font
to this one. Swapping typeface means changing the package, the five names in
`App.tsx`, and the map in `Text.tsx`.

Sizes come from one place. `type` in `src/ui/theme.ts` holds three steps and the
screens hold none of their own:

| | | |
| --- | --- | --- |
| `type.door` | 42 / 50, weight 800 | The front door's ways in: **Daily**, **Play**, **How to play**. |
| `type.menu` | 33 / 40, weight 800 | A choice in a list: a difficulty, a numbered puzzle, a daily. |
| `type.menuLong` | 25 / 32, weight 800 | The same, where the choices are named in phrases: the two lesson menus. |
| `type.title` | 22 / 28, weight 800 | What a screen is called, over its rule. |
| `type.note` | 14 / 20, weight 600 | The quiet line beside or under one of those: a time, a hint, a count. |

Three steps for one thing, and the three are one voice: same weight, same
tracking, and only the size between them, so **Daily**, **Advanced** and
**Comparison clues** read as three answers to the same question rather
than three screens that happen to follow one another. What separates them is
how much room the words need. The front door has three of them and the longest
is eleven letters, so it can afford to be the largest decision on the page —
though it stops short of the panel's own 62, so the doors are plainly the
second-largest thing rather than a rival to the name. The lesson menus go the
other way: `menuLong` serves both menus behind **How to play**, so the tightest
row in either decides it, and a phone gets a say in what tight means. iOS
multiplies every label by the reader's own text setting and React Native lets
it, so the size in the scale is a floor rather than the number that gets drawn.

That row used to be "Compare the gap clues", which the narrowest phone drew on
one line only up to 31 points and which held the step down to 23. It was renamed
to *Comparison clues* — and the constraint moved to the other menu rather than
going away. "Understanding clues" runs out at 34.5 points, which is 25 at
xxxLarge, the largest of the ordinary settings. The rename bought two points
rather than the six that row was costing its own menu, because its own menu was
never what the number was set by. Above xxxLarge are the accessibility sizes,
which go to three times and more — everything in every app reflows at three
times, and a menu that refused to would be refusing to honour the setting.

`npm run sizes` is what holds all of that honest. It opens every menu on five
phones and counts the line boxes each label was drawn in — a range over the
words reports one rectangle per line — and it asks twice: once at the size the
scale sets, and once at 1.35 times it. The second question is the one that
matters: at 28 points the longest row went to two lines at 1.11,
which is one notch above the common setting, and this script cheerfully reported
that every screen fit, because a browser has one text size and a phone has
twelve. Nothing else would have caught it either — a wrapped label still fits
the screen and still clears everything under it.
`src/ui/__tests__/type.test.ts` holds the relationships instead of the numbers,
since the numbers are the part that gets changed.

The titles are set by `RuledTitle`, which carries its own `TITLE_GAP` under the
rule, so the air between a heading and what it heads is identical on all ten
screens that wear one and no screen adds its own.

Nothing in the app is rounded: the `radius` scale in `src/ui/theme.ts` is zero
throughout. Where bordered neighbours do sit flush they carry `joinLeft` /
`joinTop`, a one-pixel negative margin that makes the two share a single edge
rather than each drawing its own. Grid blocks, menu rows and
the toolbar buttons sit flush, so a group of them reads as one ruled table the
way a printed puzzle page does. That is for parts of one thing, though, not for
things that are separately readable: the statistics screen keeps its spacing —
between its cards and between its stat tiles — and so do the two rows that mark
a chosen item, the difficulties on the setup screen and the filter on the
statistics screen, where a shared edge would paint over the selection's own
border.

There are no lines on the board at all. Inside a block the squares alternate
white and a shade, like a checkerboard, and that shading is what keeps a row
readable across the grid; around each block is a two-pixel band painted in the
page colour, so what separates one grid from the next is a gutter of background
rather than a rule. Both squares sit a little deeper than the page —
`boardLight` at L\* 94.1 and `boardShade` at 89.7 against the page's 95.9 — so
the grid reads as printing on the paper rather than paper laid on it. Near-white
squares on a deeper page were tried and shimmered; tinting the squares instead
is calm at every size. A block's box carries that band on each side and is measured
to suit — `blockBox = cellSize * items +
2 * BLOCK_BORDER` — so the squares inside come out at exactly `cellSize` and
line up with the labels beside them, and `fitCellSize` allows for the rules when
it sizes the board.

The game screen is one fixed-height layout: the zoom pair and whatever the app
has to say on a line above, the staircase, and the toolbar pinned below.
Nothing about it scrolls. `fitCellSize` measures the space actually left for the
board — width *and* height, from an `onLayout` on the board area rather than
from the window — and picks the largest cell whose whole staircase fits it. The
zoom buttons go up from there, and only a board zoomed past its fit scrolls, in
whichever direction it outgrew. The clue lives in a window rather than on the
screen, so nothing a clue says can resize the board under the player's finger —
and the board keeps the room a clue panel used to take.

`findConflicts` is the one thing the game is allowed to notice about the
player's marks, and **it never reads `puzzle.solution`** — only how many items
a set holds and how many sets there are. Three things can go wrong, and all
three are marks disagreeing with marks: a chain of ticks that pairs one thing
with two of something, a cross laid across a chain that has just said those two
are the same, and a row or column crossed right through so its item pairs with
nothing. What comes back is every mark caught in the contradiction — the ticks
along the path, and the cross if there is one — never a verdict on which is
wrong. A test builds the same boards against a puzzle whose *answer has been
shuffled* and requires the identical result, which is what makes "does not read
the solution" checkable rather than a comment.

`findMistakes`, which does compare against the answer, stays for the lessons:
teaching somebody that the square they marked is not the one the clue was about
is the whole job there, and a lesson has no secret to keep.

`isSolvable` is `findConflicts` read the other way round. That is what **Clue**
tests before handing one over and what Rewind pops the undo stack towards;
`clearMistakes` is the fallback for a board whose history has run out, and it
takes off every hand mark caught in a contradiction rather than choosing one,
going round again until the board is quiet. The stack holds the last 200 boards, and the last twenty of them are
written with the saved game, so a board picked back up can still be stepped
back from and Rewind has somewhere to walk to; a mistake older than that is
what the fallback is for.

Winning replaces the board with `SolvedPanel`. Everything the finish made
pointless goes with the grid — the row of tools under it, the burger over it —
and the grid itself goes rather than being left there read-only, since a stray
tap on a finished board would undo the win, restart the clock and have the game
counted a second time. The answer is on the panel as a table anyway, which says
everything the squares would.

The result offers two things, on one row: **Play again**, which is `restart` —
the same call the burger's menu makes, minus the confirmation, because a
recorded game has nothing left to lose — and **Share**, which leaves the app. A
daily is given no `onPlayAgain` and shows Share alone, which is also what a
result read back out of the history does; with the burger gone and the daily
list sending a finished challenge to its result rather than to a board, that
leaves no way back onto a daily once it is done.
Anything else a player might want next — another puzzle, a different
difficulty, the statistics — is where it always is, behind `◀ Back`, so the
panel stays something to read rather than a junction to get past.

## The words

**Every word the app says is in `locales/en-GB/`.** Nothing user-facing is
written in a component: screens, buttons, what a screen reader says, hints,
confirmations, the clue openers and default clue sentences, the briefings, the
difficulty names, the colour names and the statistics wording all come from
there, and `t('numbers.puzzle', { number })` is how a screen asks for one.

The folder is split by what is in it — `ui.yaml` for the screens,
`lessons.yaml`, `achievements.yaml`, and `themes/<theme>.yaml` holding a theme's
cast, clue voice and briefings together — and `locales/README.md` says how. Each
file is part of one tree, written out from the top, and the build stops if two
of them write the same line.

Metro cannot import YAML, and a parser in the bundle would be a parser on every
phone reading files that never change at runtime. So the YAML is the source
and `npm run locale` builds it into `src/i18n/strings.generated.ts`, which is
what ships and what is committed — the same arrangement the icons use, for the
same reason. A test holds every string the app would say to still appearing in
the YAML, so a wording change without the rebuild fails rather than quietly
shipping the old words.

The keys are a generated union type, so `t('does.not.exist')` is a compile error
rather than a blank space on a screen. Placeholders are `{braced}` and are
filled in by the caller, which is what lets another language put the words round
one in a different order. A key ending `.one` / `.other` is a count, chosen by
`plural(key, n)`; English wants two forms and puts the boundary at one, and a
language that wants more changes that function and the shape of those keys
together.

Adding a language means another folder beside this one and a choice of which
to build. Nothing that calls `t` has to change, which is the point of doing this
before there is a second language rather than after.

That includes the whole cast. All five themes' set names, item names, one-line
blurbs, trait values, describing patterns and clue templates are in the language
files under `themes.<theme>.categories.<set>`, and `src/data/themes.ts` is now
the skeleton they hang on: which sets a theme plays with, which items are in
them, in what order, and the numbers the ordered ones compare by. It went from
1,007 lines to 221. Later the sets and items went too, since the language file
already listed every one of them by id, in order: the file is now the list of
themes and the arithmetic, at under 200 lines.

That was possible because an item now has an **id** — `nova`, `seed-vault` — and
`iconName` builds the file name of its drawing from the id rather than from its
label. Before, renaming an item silently broke its picture, which made the cast
untranslatable; now a label is only a label. The ids are exactly the slugs the
labels used to produce, so not one drawing was renamed.

## Clues, one at a time

There is no clue list. **Clue** opens a window holding one clue, and **Next**
past the end of the ones already read asks for another, which makes reading a
clue a decision — and the number of them the statistics keep. Going back through
what you have been told is free; going on is not.

`src/data/briefings.ts` holds what the puzzle is about: thirty-three scenes per
theme, drawn by the seed, saying what went wrong and why it has to be worked
out. Every theme carries the same number, which is a fairness question rather
than a round one — a theme with three repeats itself eleven times as often as
one with thirty-three, and the repetition is the thing a player notices. They
are all the same story told differently, because that is the story a logic grid
actually is: a record existed, something ordinary happened to it, and what is
left is what people remember. The variety is in the mishap.

They name no set except the anchor — which sets a puzzle plays with is sampled
from the theme, so a briefing promising a cargo manifest would sometimes be
describing a puzzle with no cargo in it, and a test holds every line of them to
that. It matches on substrings, which is stricter than it sounds: a garden scene
cannot say *spotless* or *potting*, and a reef one cannot say *kitchen*. They
say what happened and never what the answer is, so opening one is free and
uncounted, unlike a clue. A second test walks two hundred and fifty games per
theme and fails unless every scene turns up, because a scene nobody is ever
dealt is a scene nobody proofreads.

Above each clue, `src/data/openers.ts` says who is supposed to have said it. The
list is fourteen lines, four of which use `{noun}` — the theme's own word for
one member of its anchor set, which every theme already carries for its clue
wording, so a reef puzzle says "One diver remembered that…" and a café one says
"One customer remembered that…". Which line a clue gets is drawn from the
puzzle's seed and the clue's own index rather than rolled when the window opens:
paging back to a clue brings back the clue you read, and a game picked up
tomorrow is the game you left. Nothing is stored — the seed is enough to say it
again. An opener says who and never what, so it cannot help or mislead.

`src/game/clues.ts` decides when a clue is spent. `clueMarks` returns the
squares one clue forces *given the board as it stands*, which is the same thing
a player does when they re-read a clue after learning something: a plain link
wants its tick or its cross; an either-or wants a cross on every option it
leaves out, and names the survivor once the other is ruled out; a comparison
separates the two entities it names and rules out the values at either end of
the scale that nothing left on the other side could sit beyond. Because the
board is read on the way in, the answer is a fixpoint — once every mark it lists
is down, running it again lists the same ones and no more — so `clueDone` is
simply "are they all there", and `cluesDone` is the set of clues the board has
caught up with.

Only what the clue itself says is counted. The crosses that follow from a tick,
and the tick that follows from the last blank in a row, are the grid's rules
rather than the clue's, and the board fills those in on its own. Who marked a
square makes no difference either: a cross the board added counts as much as one
the player made, which is what lets a single tick finish several clues at once.

`nextClue` walks on from the clue on the table and wraps round, skipping the
ones that are done, so a clue passed over early comes back on a later lap once
the board has enough on it for it to bite. Which clues are spent is the
button's business and nobody else's: the card draws a clue the same either way,
so working out whether one still has something to give is left to the player.

**The clues never run out.** A puzzle ships with the smallest set that cracks
it, so a player who has spent them all and is still short of the answer would
otherwise have nowhere to go. When there is nothing left to hand over — every
clue used up, or the only one still worth reading is the one already on the
table — `inventClue` writes another. The generator's pool of true statements
about the solution is rebuilt from the puzzle and searched for one the board
cannot already say and that has not been asked before, least revealing first: a
cross to rule something out, then the clues that need a second thought, and a
plain "X is Y" only when nothing else is left, because that one hands over an
answer rather than pointing at it. Written clues are appended to the puzzle's
own list, which is what gets saved, so a resumed game keeps the ones it was
given. `null` comes back only when everything true about the puzzle is already
on the board, which on a board with no mistakes means it is finished; the button
answers that with a buzz and nothing else, since a board with everything on it
is a board the player can see.

None of this is announced. A clue written on the spot arrives exactly as the
puzzle's own do — no line saying the clues ran out, no line saying a fresh one
was written — because where a clue came from is bookkeeping, and being told the
game is improvising is being told the puzzle is over.

That is why nothing is counted out of a total: the number of clues a game takes
is not fixed by the puzzle, so what the app shows and the statistics keep is
simply how many were read.

Property tests pin the ends down: on an empty board no clue counts as done, and
on a solved board every one of them does; a written clue is always true (the
finished board agrees with it) and always says something the board does not; and
a board that only ever marks what it is told, asking for another clue whenever
it runs out, reaches the answer.

In `src/game/board.ts` every square records who marked it. A tap by the player
is a `hand` mark; a cross the board adds because a tick rules out the rest of
its row and column is an `auto` mark that remembers the tick it came `from`.
`reconcile` rebuilds the automatic crosses around the hand marks after every
change, and only ever fills a square the player has left alone.

That distinction is the whole point: cycling a tick back to blank drops the
crosses it added, but a cross the player placed by hand stays put — even one the
tick would also have implied, since the tick never claimed that square in the
first place. It is also what lets either board setting be switched off and on
again without touching anything the player did.

`reconcile` works in the order the reasoning goes. **Auto add facts** comes
first: a tick says two attributes belong to one entity, so the ticks read as
edges and every connected group is one entity, whose members are all paired with
each other — that is how `A1 × B3` and `B3 × C2` put a tick on `A1 × C2`, and it
carries chains of any length, in any direction, not just the three-step case.
Then **Automatic crosses** rules out the rest of the row and column of every
tick, worked out ones included. Two attributes from the same set can only land
in one group on a board that has already gone wrong, and those pairs are left
alone rather than marked with a pairing that cannot exist.

`solutionRows` in the same module produces the end-of-game summary: one row per
entity and one column per set, ordered by the ordered set (earliest year,
cheapest bill…) so it reads like the answer key of a printed puzzle. The table
pins its first column and scrolls the rest, so set names never have to wrap.

## Sound and feel

Three effects and three haptics, behind one module. `src/ui/feedback.ts`
exposes `feedback.tap`, `.mark`, `.success` and `.warn`; a call site says what
happened — a navigation item was pressed, a square was marked, a puzzle was
finished, a board went wrong — and never which file to play or which motor to
run. `tap` is a selection buzz and a soft click, `mark` a light impact and a
shorter, brighter one, `success` a success notification and a rising arpeggio,
and `warn` is haptic only, because the app has nothing pleasant to say and
saying it twice would be worse.

Both are niceties, so every path swallows its own failure: a device with no
haptic motor, a simulator with no speaker, or a player that will not load costs
the effect and nothing else. The players are built on the first sound asked for,
not at import, and the audio mode marks these as effects rather than media —
they mix with whatever the player is listening to instead of interrupting it,
and they respect the silent switch, because a puzzle game chirping through a
muted phone is a bug.

The settings live in a module-level value rather than a context. These fire from
event handlers on nearly every screen, and threading a provider through all of
them would buy nothing; `App` keeps that value in step with the stored settings
from an effect. **Volume** is a four-step slider (off, quiet, medium, loud) and
**Vibration** is a box — off means silent, and off on both means a game that
makes no noise at all. Turning the volume down plays the tap at the volume being
left behind, since that is the one the player just heard.

The sounds are synthesised rather than sampled: `npm run sounds` writes
`assets/sounds/{tap,mark,success}.wav` from `scripts/sounds.mjs` — three short
tones from one scale (E5, A5, and the A major triad), shaped by the same
envelope, so they sit together as one voice and the repository carries no audio
it did not make. The WAVs are committed, so a normal build never runs it.
Swapping one for a real recording means dropping a 16-bit mono WAV of the same
name into that folder; nothing reads those numbers at runtime.

## The app icon

The icon is the app's own board: a three-by-three grid in the day palette, two
ticks in the rust accent, six crosses in the light weight the board uses for
what it worked out itself, and one square left empty. That is not decoration —
a grid of crosses is a puzzle nobody has started and a grid of ticks is one
nobody had to think about, so this is one mid-solve with the square that follows
from the other two still open. It is drawn from the same two SVG paths the
board draws its marks with, so the icon and the game are literally the same
artwork.

**It is drawn rather than resampled.** `npm run app-icon` renders it at every
size the platforms ask for — 1024 for iOS and the store listing, 512 for
Android's two adaptive layers, 432 for a themed one, 48 for a browser tab —
from vectors, so it is crisp at all of them rather than an upscale of whatever
the artwork happened to be exported at. The PNGs are written by the script
itself rather than by a library, which is how the iOS icon comes out with no
alpha channel: the App Store rejects one that has it, and that is too quiet a
failure to leave to something downstream noticing.

`npm run app-icon -- --check` renders it at the original artwork's proportions
and compares the two, and CI runs it. Comparing pixel for pixel would only
measure which renderer drew the diagonals, so both are averaged onto a 96-square
grid first and held to a mean channel gap and a worst block. Both bounds are
measured rather than chosen: the drawing sits at a mean of 0.21, and every way
of actually breaking the picture was tried against it — filling the empty
square, turning a tick into a cross, using the heavy cross, inverting the
checkerboard, shifting the grid four pixels, moving the page colour by twelve.
The closest any of them came was a mean of 1.19, and the thresholds sit between.

## The splash

Two screens, one design. The name front and centre in white, `a game by Matt
Smith` under it in the same white held back, on the colour the app is drawn in.

`src/screens/SplashScreen.tsx` is the one the player sees, and it is painted in
`accentGround` — **their** accent, the same block the title panel wears on every
screen before a board. It stands where a blank page used to, while the fonts and
the settings are read. The words are held back until the fonts are there: the
name is set in the app's own face, and drawing it early puts it on the screen in
whatever the system happens to have and swaps it a moment later. The colour is
right from the first frame either way.

The frame before that one is the launch screen, which iOS and Android show from
the moment the icon is pressed until React Native has anything to say. It is a
static picture baked in at build time and cannot know whose phone it is on, so
it is the same design in the *default* accent: `npm run splash` draws the words
white on nothing, and `expo-splash-screen` puts them on `#064789`. The two hand
over with no seam for anybody who has not changed the colour, and with one
colour change for anybody who has — which is the price of a screen that exists
before the settings have been read.

The two sets of numbers are written twice, in the component and in the script,
because a build script cannot import a TypeScript component. The script measures
what it drew and fails if the block no longer comes out the width `app.json`
tells the launch screen to draw it at, which is what keeps them together.

`src/screens/__tests__/screens.test.tsx` covers the first of them — it is the
one screen a player cannot reach on purpose, so the browser walk cannot
photograph it and nothing else would look at it at all.

## The icons

Everything the app draws — every item, every theme, the lamp on the clue button,
the chart on an empty statistics screen, and the tick and cross the board takes
— is a **silhouette**: a shape in one colour, in a 100 × 100 box. There is no
artwork with a palette of its own, so an icon takes the colour of whatever it
sits in and looks right in day mode, night mode and against the accent without
being drawn three times. 371 of them, one per entry, and a test fails if two
draw the same.

Most are a single closed outline and nothing more. A drawing is allowed to be
**several shapes painted in order**, a shape is allowed to be **drawn as a
line** of a given width rather than filled — a tuning fork, a bow, a diver's
knot — and a shape is allowed to **cut a hole** back out of what is under it,
which in the file is an ordinary SVG mask. Which it is belongs to the artwork
and is read off the file; `Icon` does nothing with it but hand every shape the
one colour they share. A filled shape closes its outline and a line does not,
which is the one place the two part company in the tests.

A mask in one of these files is always the same thing — a white box that shows
everything, then black shapes that knock holes in it — so the build linearises
it: a masked group reads as the shapes it paints followed by the shapes that cut
them, and anything after the group is painted on top of the result. Anything
else in a mask stops the build rather than shipping a drawing nobody checked.
`layersOf` in `src/ui/Icon.tsx` splits that list back into the runs it is
painted in, and the mask names are made per rendered icon, since two icons on
one screen would otherwise collide over a shared name.

**An item may be drawn twice.** A set's drawings have to tell fourteen things
apart at the size a board heading gets, which is a different job from showing
one of them to somebody who has stopped to read about it. So an item may carry a
second drawing under the same name with `@detail` on the end — the same subject
with the interior detail cut back in — and the item card asks for that one.
Everywhere else takes the plain drawing, and an item drawn only once gives the
same drawing either way. Only the Reef cast and its sets have both so far. A
fuller drawing with no plain one behind it fails a test: it would mean an item
renamed and half its artwork left behind, where the card falls back quietly and
the board shows nothing at all.

They come from three places, in a line:

```
scripts/icons/*.mjs   →   assets/icons/**.svg   →   src/ui/icons.generated.ts
   drawn in code            the artwork itself         what the app ships
```

`npm run icons` walks that line. `scripts/icons/draw.mjs` is a small drawing kit
— `circle`, `poly`, `wedge`, `star`, `band`, `blob`, `hole` — and one module per
theme says what each item looks like in terms of it. Anything that is a scale
(a launch year, a bill, a depth, a plant's height) is drawn by
`scripts/icons/scales.mjs` as a motif that **grows with the number**, so the
fourteen rungs of one ladder read as a ladder.

**The seventy people are drawn by hand**, and they are the one part of the set
that is not generated. Their files in `assets/icons` are a designer's, and
`people.mjs` sits behind them as the fallback that draws a person nobody has
drawn yet — delete a cast file and the next run fills the gap with a generated
head rather than shipping a blank.

They were generated once, and the way they failed is worth knowing before
anybody generates them again. One body per theme, then two independent things
about the head — twelve ways of wearing hair and eight distinguishing features,
each changing the *outline*, because a silhouette has no face to tell anyone
apart by. Ninety-six combinations sounds like plenty and was not: at the size a
grid heading actually gets, a bun and a bob are the same blob, and telling three
suspects apart meant opening three cards — which is the work the pictures were
there to save. Two further arrangements were tried, both cutting the people in
**profile**; each was sharper on paper and worse on the board, and both are in
the history rather than here.

What the hand-drawn set does instead is give up on drawing a *face* at all. Each
person is an emblem — a rank's cap, a tuning fork, a diver's compass, a pair of
secateurs — chosen from what the card already says about them and distinct in
outline from the other thirteen in their set. The cost is honest and worth
naming: a clue that describes somebody by their hair can no longer be matched to
a heading by eye, where a drawn bun once could be. It buys fourteen headings a
player can actually tell apart, which the buns never were.

**The SVG files are the artwork, not a cache.** The script writes a file only if
it is not already there, and then re-reads every file on disk to build the path
data — so hand-editing an SVG, or replacing one wholesale with a drawing from
somewhere else, is the supported way to change an icon, and the next run keeps
it. Redrawing one from code means deleting its file first. `node scripts/icons.mjs
--sheet` also writes `docs/icons.html`, a contact sheet of the lot, which is the
quickest way to see whether a change made something worse.

`src/ui/icons.generated.ts` is generated and committed: the app imports path
data, never SVG files, so nothing is read from disk or parsed at runtime and an
icon costs one `<Path>` per shape — which is one `<Path>` for nearly all of
them, and a `<Mask>` as well for the few that cut holes. Prettier leaves that file alone — it would reflow the
path data and the next run would put it back.

### The board's two marks

`ui/mark-tick-hand`, `ui/mark-tick-auto`, `ui/mark-cross-hand` and
`ui/mark-cross-auto` are drawings like any other, and they are drawings for a
reason. They were typed characters once, which cost the app twice over: the
face it is set in carries `✓` but not `✕`, so half of every board was being set
in whatever fallback the device happened to have, and a family is chosen per
weight in `src/ui/Text.tsx` and `fontWeight` then cleared, so a glyph could not
be asked to come out heavier. That left colour as the only way to say who had
made a mark — which is no way at all for anyone colour-blind or reading in
sunlight.

Drawn, they take direction, and the weight is artwork rather than a multiplier:
each mark is one thickness from end to end, and the heavy pair and the light
pair are the same shape at two of them, so a mark the player made and one the
board worked out are the same drawing in the same colour and differ only in how
heavily it was laid down. `src/ui/__tests__/marks.test.ts` holds the
relationship rather than the numbers: redraw them however you like, as long as
the hand mark still lands visibly harder.

Names are derived, not written down: `iconName(theme, category, itemId)` in
`src/data/themes.ts` builds `cosmic/astronaut-zarg`, so an item and its drawing
cannot drift apart without a test noticing. It is built from the item's **id**
rather than its label, which is what lets a label be rewritten or translated
without the picture going missing — and `registry.mjs` is keyed by that same id
for the same reason. It was keyed by the label once, which worked only for as
long as every label happened to slug down to its own id: rename a person and the
next run would draw them a second time under a new name and leave the first
behind as an orphan, with the app still asking for the orphan. Two tests hold
the line now — every icon the app asks for exists, and nothing exists that the
app does not ask for. An unknown name renders nothing rather than a broken box,
which is what keeps a game saved before an item was renamed from crashing on
open.

## Items, traits and descriptions

Every item in every category carries four things: its label, an icon, a line
about it for the player who taps it, and a value for each of its category's
**traits** — what a thing is made of, how big it is, what it is for; and for a
person, five things about them. There are at most five per category, and a test
holds every item to all of them, so nothing turns up on a card with a blank in
it.

The five for people are chosen with the picture in mind. Two of them — **hair**
and one **distinguishing feature** — are things a shape can show, and they are
what the drawings are drawn *from*: a card that says *a crop* and *a beard* sits
above a cap and a beard. They are no longer wired to the artwork the way they
were when the people were generated from those very words, so the two can now
drift — a rewritten trait does not redraw anybody, and nothing fails if it
disagrees with the picture. Every set of people used to be described the same
three ways instead: hair *colour*, eye colour and star sign, not one of which a
shape filled with a single colour can show — so what a clue told you about
somebody and what their heading on the board looked like had nothing to do with
one another. The other three are the theme's own and are read rather than seen:
where an astronaut was born and how tall they are, what a hero is sworn as and
how old, what a diver is known for, what a gardener has won at the village
show.

Traits exist so a clue can point at something without naming it. Each is written
as a phrase with the noun in it — `{noun} with {}`, `{} {noun}`, `{noun} made of
{}` — which reads as "astronaut with a topknot" or "payload made of glass" with
no article on the front, because what goes in front depends on what the clue is
doing with it.

A clue is about the *entity*, though, not the item: "the Bone Sling wielder" is a
hero. So every category carries a second frame beside its `pattern` —
`describes` — for an item that is being described rather than named: "the {}
wielder" has "the wielder of the {}" beside it. The articles are written into
the frame, and the wordings that need something other than "the" rewrite them:
the first becomes **no** and the rest **a** for a group being ruled out ("no
wielder of a weapon made of silver"), and all of them become **a** for one of
several ("an owner of a small pet").

Which brings the two ways a description gets used:

- **In place of a name**, when it fits exactly one item in the cast. `describe.ts`
  works out those descriptions per item, and a hash of the seed and the slot
  decides — the same way every time a clue is read — whether to use one and which.
  Roughly one slot in three, so the cards are worth reading and the clues are
  still mostly plain.
- **For a group**, in the `groupNot` clue: "no payload made of glass shares a
  mission with the Kestrel" is one sentence that puts a cross against every
  glass payload. The clue carries the item indices it resolved to alongside the
  trait and value, so the solver and the board never look them up again, and it
  is worth as much to a puzzle as several plain crosses — which is why a few are
  offered up front, where they survive minimising. It counts as a link clue for
  the three-in-four floor, because that is what it is: a cross, said once about
  several rows.

The either-or clue gets the same treatment for free: when its two options are
exactly the cast's holders of one trait value, it is written as "paired with a
payload made of glass" rather than naming both. Same statement, less to read.

Only the traits the sampled cast actually varies by survive into a puzzle: one
every item answers the same way describes nothing, so `sampleCategory` drops it
before the generator ever sees it.

## How the puzzle engine works

A puzzle has `size` **entities** and a handful of **categories**. Each entity
owns exactly one item from every category and no item is shared, so a solution
is just one permutation per category. Category 0 (the people) is pinned to the
identity permutation, which stops the same arrangement being counted twice under
a relabelling of entities.

**Generating** (`generator.ts`):

1. Draw a theme from the pool, then its categories — always including one ordered
   category (a year, a price, a depth…) so comparison clues are possible — then
   sample the items each category contributes and roll a random solution. Every
   one of those draws comes from the seeded generator, so a seed rebuilds the
   whole puzzle, cast included.
2. Build a pool of clues that are all *true* of that solution:
   - `A is paired with B` / `A is not paired with B`
   - `No {description} is paired with B` — one statement about a described group
   - `A is paired with either B or C`
   - `The depth for A is deeper than for B`, optionally with an exact gap
3. Add clues one at a time until propagation alone cracks the grid.
4. Try removing every clue in turn, keeping the removal whenever the puzzle is
   still deducible. What is left is a minimal clue set.

Link clues — the plain *is* and *is not* statements the grid is drawn for, group
clues included — make up **at least three quarters** of every finished puzzle. That is not something
the offer order can promise on its own, because which clues survive is decided
by the deduction rather than by the pool: a single comparison can do the work of
five crosses and stay in. So the generator spaces the flavour clues out among
the links, drops a redundant comparison before a redundant link when it
minimises, and if the mix still comes out short it builds the puzzle again with
the flavour thinner — down to links alone, which always clears the bar. A few
direct matches lead the pool, since a puzzle carried by links alone otherwise
needs half as many clues again to reach the same certainty.

**Solving** (`solver.ts`) keeps a candidate bitmask per (category, entity) in a
flat `Int32Array` and alternates:

- *propagation* — an item belongs to one entity and an entity to one item, plus
  one rule per clue kind, run to a fixpoint;
- *search* — branch on the most constrained cell, used by `solve()` when
  counting solutions.

Step 3 of generation deliberately uses the propagation-only entry point
(`solveByDeduction`). If pure propagation reaches a full grid, the answer is
provably unique *and* a player can reach it the same way — no guessing, no
backtracking. It is also much cheaper than proving uniqueness by exhaustive
search, which keeps generation at a few hundred milliseconds even for the 5 × 5
expert grids. `solve()` still exists for the tests, which independently confirm
that each generated puzzle has exactly one solution.

### Clue wording

The sentences clues are written in belong to the themes, not to the code. Each
theme can supply templates for the six kinds of clue, filled from named slots:

| Slot | Meaning |
|---|---|
| `{a}` `{b}` `{c}` | the things a link, group or either-or clue names or describes |
| `{greater}` `{lesser}` | the two sides of a comparison |
| `{noun}` | what the ordered set is called, e.g. "launch year" |
| `{comparative}` | which way it runs, e.g. "later" |
| `{gap}` `{unit}` | the exact difference, e.g. "3" and "years" |

So Cosmic Voyage says

```ts
clues: {
  link: '{a} shares a mission with {b}.',
  groupNot: 'No {a} shares a mission with {b}.',
  compare: '{greater} launches {comparative} than {lesser}.',
  compareGap: '{greater} launches exactly {gap} {unit} {comparative} than {lesser}.',
  …
}
```

and reads "The Kestrel launches later than Milo", while Reef Dive says "The
Pipefish spotter went exactly 18 metres deeper than Nico" and Mythic Quest
"Wren is not the Minotaur slayer".

Anything a theme leaves out falls back to `DEFAULT_CLUE_TEMPLATES` in
`describe.ts` ("{a} is paired with {b}."), so a new theme can ship without
writing any of them. `resolveClueTemplates` merges the two at generation and
stores the result on the puzzle, which means a saved game keeps the wording it
was played with even if the theme is rewritten later. A test holds every
template to the slots its clue needs — dropping `{b}` from a link would quietly
halve the clue — and to a capital letter and a full stop.

The item `pattern` on each category (`the {} mission`) is what those slots are
filled with, so the two are written together: change the voice and the patterns
usually want a look as well.

### Seeds

Every new puzzle is given a freshly rolled 32-bit seed, and that seed decides
everything the player did not choose: which theme is drawn, which of its sets
play, which items are sampled from their pools, the solution, and the clues.
`generatePuzzle({ theme, size, seed })` with the same seed and size rebuilds an
identical puzzle — a test asserts exactly that, which is what makes the seed a
fair name for a puzzle rather than a debugging curiosity.

The seed is therefore never re-rolled for a puzzle already in play:

| Action | Seed |
|---|---|
| A numbered game | the number, the difficulty and the way it is being played, each in its own column: game 7 at Advanced in Pure Deduction is seed 710 |
| A daily challenge | the date read off the calendar with a column for the difficulty: `202608291` |
| **Restart** | unchanged — same theme, sets, items, answer and clues; only the board and the clock start over |
| **Continue** | unchanged — the saved puzzle is stored whole and comes back as it was, clock included |

Nothing is rolled any more. Every puzzle in the app can be named and asked for
again, which is what makes a numbered list a catalogue rather than a wall of
strangers, and what lets two people compare a time on game 7. The seed is
printed under the title on the game screen.

A numbered game's seed packs three things into their own columns —
`(number × 10 + difficulty) × 10 + mode` — because the seed is the only thing
the generator is handed, so two games that should differ have to differ in it.
The number alone used to be the whole seed, which made the five game sevens one
cast in one place at five sizes; and without the mode column, playing game 7
the hard way would be the same puzzle over again rather than a game of its own.
Columns rather than multipliers, for the same reason the date uses them: a
column can be read back, so `numberOn` recovers the number for the list,
`modeOf` recovers the way it was being played, and nothing collides. A daily
has no mode column and never had one — there is one per difficulty per day, and
a second column would make a daily something you can have another go at.

The daily seed packs the three parts of the date into their own columns —
`year × 10000 + month × 100 + day` — so every date gets its own puzzle and the
numbers run in calendar order. Multiplying them together, which is the obvious
thing to reach for, does not: the 12th of February, the 8th of March and the 6th
of April all come to the year times 24, and would have handed out the same
puzzle three times a year. A test walks four years a day at a time and holds
every seed to being unseen.

`dailyDone` still checks the calendar day as well as the seed. The two kinds of
game share one seed space, so a numbered game 20,260,829 would otherwise answer
for the 29th of August.

A finished game can be sent to somebody. **Share** on the result hands three
lines to the system share sheet: what the game was called and which one of them
it was — *Daily advanced · 2 September 2026* or *Classic expert #7*, the same
name the board carried, so a time and the screen it was set on agree about what
the game was; the clock, the clues read and any hints asked for; and the clues
as a row of squares, filled for the ones read, empty for the ones not needed,
yellow for each the board had to write past the end.
Hints appear only on a game that used one — a nought on every share says
nothing, and their absence is the good news. Nothing about the answer,
the theme or the cast is in it: how many clues a puzzle has is not a spoiler,
and how many it took is the whole of what there is to compare. `dailyDate`
reads the date back out of a seed for the heading, and `looksDaily` decides
whether a game picked back up was a daily, since a saved game does not say
which list it came from and its seed does.

## Persistence and statistics

Two things are stored, both under AsyncStorage, both versioned:

| Key | Holds |
|-----|-------|
| `logic-grid:saved-game:v1` | the puzzle in progress: the whole puzzle — including any clues written for this game — every tick and cross, the last twenty boards Undo can step back to, which clues have been read and which is on the table, elapsed seconds, and how the board has been arrived at (marks taken back, rewinds, whether it has ever contradicted itself, when it was opened, whether it has been put down) |
| `logic-grid:history:v1` | the last 300 finished games: time, clues read, hints asked, theme, size, seed — which is where the number and the way it was played live — how the board was arrived at, and whether it was revealed |
| `logic-grid:lessons:v1` | which lessons have been walked to the end, ever |

The keys keep the app's old name. Renaming them would leave every game already
saved on a device unreadable, and a prefix nobody sees is not worth a player's
half-finished puzzle.

The saved game stores the generated puzzle itself rather than its seed, so a
game in progress keeps playing exactly as it was even if the themes or the
generator change in a later version.

`src/storage/store.ts` is the only module that talks to AsyncStorage. Reads run
through the guards in `persistence.ts`, so data from an older version, a
half-written file, or a corrupt value reads as "nothing saved" instead of
crashing; writes are wrapped too, so a device that refuses to write costs the
player their save and nothing more. The board is written 600ms after each
change, when the app goes to the background, and when the player leaves the
screen; finishing a puzzle clears it.

Best effort is not the same as silent. A write says whether it landed, and a
read tells an empty slot from one holding something it cannot use — a file that
will not parse, a shape the guards refuse, a backend that will not answer. Each
is said once, quietly, in the place a player would look. The first autosave
that fails puts *Progress is not being saved* in the board's own status line
for a moment, and the game plays on exactly as before; a later save that lands
resets it, so a second failure is news again. A finish the history cannot
record says so under the result. A saved game that cannot be read is named
where **Continue** would have been, since that is where anyone looking for it
looks, and choosing a difficulty writes over it; a history that cannot be read
is named under the statistics heading. Settings that cannot be read are the
defaults, and say nothing, because every one of them shows itself on its own
screen. Tests fail the backend on purpose and hold each line to appearing.

The guards cover what is read; `src/ui/Boundary.tsx` covers what is drawn. It
is the one error boundary in the app, around the whole shell and inside the
theme and safe-area providers, so a throw from anywhere the player can reach
lands on `CrashScreen` — drawn in their colours, clear of the notch — rather
than on a white page with nothing on it. That page is two ways on rather than
an apology. **Back to the start** mounts the shell again from nothing, with the
saved game still on disk and still behind **Continue**, for the throw that will
not happen twice. **Discard the saved game** does the same with the game in
progress removed first, for the one that will: a save the board cannot open is
the failure most likely to repeat, and the only one a player can do anything
about. Finished games are never touched from there. The boundary goes to the
store directly for the removal rather than through the hook that usually owns
the save, since that hook lives inside the tree that just failed. The error's
message is printed small under the buttons, for whoever reports it. Tests throw
on purpose from inside it and press both buttons.

Five things about a finished board are written down for the cards at the foot
of the statistics to read:
how many marks were taken back, how many times it was rewound, whether two
marks ever disagreed with each other, when it was opened, and whether it was
put down and picked back up. They are measured because only the board can see
them and a game finished today cannot be measured tomorrow — the same reason
the clues read are counted. All five ride with the save, so putting a puzzle
down does not wipe the tally, and all five are cleared by Restart, which is a
fresh attempt at the same puzzle. A game finished before any of it existed
records `null` rather than a nought, told apart on purpose: a game that could
not have counted its undos is not a game solved without taking a mark back.

The lessons are written down the same way and for the same reason — *Read the
manual* is the one card that is not about a game — with one rule around them: **the tutorial never reads the record back.** A lesson opens
on an empty board every time it is taken, which is what keeps it a lesson
rather than a thing with a tick against it — so the note goes past the screen
to `usePersistence`, and nothing hands it back. Clearing the statistics clears
it too, since what the app has taught you is part of what it knows about you.

`src/stats/summary.ts` derives everything shown from the list of finished games
— nothing aggregated is stored, so the numbers can never drift out of sync with
the games behind them. Nothing reveals a board any more, but a game recorded as
revealed before that is still read as one and kept out of the times: dropping
the handling would quietly fold those into a player's averages.
Games finished before clues were counted store `null` rather than a zero, and
are left out of the clue averages instead of flattering them: hints and clues
were different measures, so the old number is not read as the new one.
Improvement is measured two ways: `improvementFor` compares a game just
finished with earlier games at the same size (personal best, share faster than
average, rank), and `statsForSize` compares the last five solves with the five
before them for the longer-run trend the chart draws.

Both compare like with like: the same difficulty **and** the same kind of game.
There are three — Pure Deduction, Classic logic and the daily challenge. A
Classic board is a slower job than the Pure one beside it, since the crosses are
the player's to rule out, so measuring one against the other would hand out a
personal best for changing the rules and a *slower lately* for putting them
back. A daily is a third thing again rather than a Pure game: nobody picked it,
nobody was working through it, and it is played once — so its time belongs
beside the other dailies rather than in the middle of somebody's run at
Advanced.

Nothing is stored for any of it. `filedAs` reads the answer out of a game's
seed, which says which day or which number it was and, for a numbered game,
which way it was played — so every finish ever recorded can answer, including
the ones from before any of this existed. `summarise` returns all three whether
or not they have been played; the statistics screen shows the one with the most
solves and puts a tab over the table for the others, but only once more than one
has games, since a player who has only ever played Pure Deduction should not be
asked which of three tables they want. The totals above it — solved, time
played, clues, hints, themes, streak — count everything, because how many
puzzles somebody has finished is a count of everything they have done.

`src/game/achievements.ts` turns the same history into the cards at the foot of
the statistics: a drawing, a name and a line saying what it took. Nothing is
stored for any of it, which is what makes them arrive backdated — a player with
forty games behind them gets everything those games earned the first time the
screen opens. The history is walked once, oldest first, and each card is dated
by the game that earned it, so a hat trick is dated the day the third game was
finished rather than today.

Most of them count: first, third, tenth, hundredth, over everything, over each
kind of game, and over each kind at each difficulty. A difficulty never counts
on its own — an Expert board the hard way is not the same game as an Expert
board with the bookkeeping done — which is the same rule the statistics follow
above. The rest are about the shape of what somebody has done rather than how
much: days running, the whole ladder in one kind, every theme met, puzzles 1 to
10 off one list in order, a board finished without a hint, a fast one (two
thresholds, since the same grid takes half again as long the hard way), the
small hours, and the five the board measures about how it was solved.

Each card carries the day the game that earned it was finished. The list is
newest first and said nothing about being in any order at all; the date is what
makes that legible, and it turns the column into a record of what happened
rather than a shelf of trophies. The drawing says what *kind* of thing the card
is rather than which one. The four counting tiers are a medal struck with a 1,
a rabbit coming out of a top hat for the third — held mouth up, the way it is
held for the trick rather than the way it is worn — a pyramid of ten pips standing on
its point, and — for the hundred — the same struck edge as the medal with a
centurion's helmet in profile on it, since a century is a hundred of something
and a hundred pips at 26 points is a smudge.

**Only what has been earned is ever built.** A hundred and twenty greyed-out
rows is a chore list, and the app counts nothing at anybody: no total, no
progress bar, nothing on the front door. The cards are found rather than
pushed, which is the same stance the daily streak line is held to.

## Notes

- A theme is written almost entirely in its own file,
  `locales/en-GB/themes/<theme>.yaml`: its sets and their items, in order and
  keyed by id, and what all of it is called — set names, the `pattern` and `describes` frames, the `noun`, the traits, and every
  item's label, blurb and trait values, plus a `clues` block for the theme's own
  voice. `src/data/themes.ts` adds the theme to the list and, for an ordered set
  whose ids are not plain numbers, says what the numbers are. The order of the
  sets and items in the language file is the order puzzles are drawn from, so
  reordering them changes what a seed — and a daily — deals; a second language
  has to list them in the same order. Adding a theme means a file for it,
  briefings and all, and a line in the list. Icons are
  not listed: each item's is named after its id, and drawing the new ones is
  `npm run icons`. The pools hold fourteen items apiece — well over the six a
  5 × 5 puzzle uses — which is what makes the draw feel fresh; tests keep every
  pool deep enough and every item drawn and described.
- **How to play** is a menu of real boards rather than a page of
  instructions. `src/game/lessons.ts` holds seven of them, hand-built from the
  café's own cast — three of each, so one grid of nine or three of them — and
  each is a walk of marks over one. The first menu holds **Using deduction**
  (two link clues, and the third pair left where the player can see it) and
  **Further deduction** (three sets, and the pair that appears on a grid no
  clue mentions), then a door to **Understanding clues**, which holds one board
  per kind of clue the generator writes: negative, comparison, grouped, exact
  gap, and either-or. Each of those boards carries nothing but the kind it
  teaches — a board with one of everything on it teaches that the game has
  clues, which the player already knew.
  Every one of them is a real puzzle and is held to it: tests run the app's own
  solver over each, and a lesson has to have exactly one answer *and* fall out
  under pure propagation, which is the same bar the generator holds a shipped
  puzzle to. The clues are the sentences the generator would have written,
  through the same `describeClue`.
- **A lesson is played on the game screen**, not on a screen that resembles it:
  the same header, the same board over the same zoom pair, the same four words
  along the bottom, the same windows opening over the top of them. `ToolButton`
  and `ZoomPair` are shared components rather than a copy apiece, and the
  briefing, the clue and a lesson's own window are one `Popup` shell wearing
  three sets of words. The thing being taught is how to play, and a player
  taught on a layout the app does not otherwise have has been taught a screen
  they are about to stop having.
  **The Clue button drives it, and nothing else does.** A lesson opens on its
  briefing — what this one is about, in the window a puzzle tells its story in
  — ending with the only thing to do: hit Clue. Clue hands over the step's clue
  and what to do with it, and says to hit Clue again when it is done. That
  second press is the player saying "I am finished", and it is where the board
  is read: right, and it moves straight on to the next thing; wrong, and the
  window comes back with what is wrong at the top of it and the taps that put it
  right. The square just asked about is answered first — "tap it once more" and
  "tap it twice" are different instructions and only one of them is ever right —
  and a mark that cannot be right anywhere on the board stops the walk even when
  the asked-for square is perfect.
  Checking on the press rather than on every mark is the point of the shape. A
  board that corrected the player as they went would be marking the board for
  them, and would be answering a question nobody asked — the same reason a real
  puzzle says nothing about a wrong mark until a clue cannot help. Here the
  player asks, so here it answers.
  The square being waited on is ringed in the accent until the mark it wants is
  on it, and its row and column are lit behind **Highlight**, the same button
  that lights a clue on a real board — two ways of pointing that say different
  things, since the crosshair names the two items the square is about and the
  ring says *that* square.
  Every walk stops one pair short. Finishing is read off the board — `isSolved`
  — rather than off the end of the step list, so a lesson can run out of things
  to say while there is still a square to fill, which is the point of all seven:
  the last thing that happens is the player finishing a grid with nothing said
  to them.
  The traits are stripped from every set but one, which stops a clue describing
  somebody instead of naming them — a second idea on a screen teaching the
  first. The exception is the grouped lesson, where describing a group *is* the
  lesson: its customers keep their traits, its clues say "no customer with
  spectacles", and it is the only lesson where tapping a picture opens the card
  those descriptions are written on.
  Nothing there is timed, saved or recorded, and nothing
  anywhere notes that any of them has been done: each opens on an empty board
  every time, which is what lets them be taken twice. Leaving part-way through
  asks first, in the app's own window, because the walk starts over rather than
  picking up where it stopped; a finished one goes without a word. Tests hold
  each step's square to being empty when its turn comes — which is what makes
  "tap it twice" true — drive every lesson end to end through the Clue button,
  check each stops exactly one pair short, and reopen one to check it forgets.
- No backend and no analytics: everything is kept on the device, and clearing
  the statistics from the stats screen deletes it.
- `npm run sounds` rewrites the three WAVs in `assets/sounds` from
  `scripts/sounds.mjs`. They are committed, so this is only needed after
  changing how one of them is built.
- `npm run icons` redraws any missing SVG in `assets/icons` and rebuilds
  `src/ui/icons.generated.ts` from every file there. It never overwrites one
  that exists, so edit the SVG to change an icon and delete it to redraw it from
  code; `--sheet` also refreshes the contact sheet at `docs/icons.html`.
- `npm run sizes` walks the front door, the ways of playing, the difficulties
  and the numbered list at five iPhone sizes — SE through 15 Pro Max — and
  fails when anything runs
  off the bottom or scrolls that should not. The walkthrough drives one phone,
  which is what a picture wants and not what a layout wants: a screen that fits
  a 15 Pro can push its last row under the pager on an 11 Pro and nothing would
  say so. The browser reports no safe-area insets, so the numbered list is asked
  to clear its pager by at least the home indicator the device would take there.
  It exports the app for itself, the same way the screenshots do — the walk
  clears its build away when it finishes, so the two do not share one.
  `--skip-build` reuses whatever is in `.screenshot-build`, which is worth it
  while iterating on a layout.
- `npm run screenshots` exports the app for web, serves that build, drives it in
  Chromium and rewrites `docs/screenshots`, eighteen of them. Playwright's Chromium arrives with
  the dev dependencies (`npx playwright install chromium` if the download was
  skipped); `PLAYWRIGHT_CHROMIUM_PATH` points it at another binary, and
  `--skip-build` reuses the last export. It exits non-zero if a step cannot
  find what it reaches for or the page logs an error, which is what lets CI
  run it as a check. **Treat the images as part of the
  build**: regenerate them alongside any change that alters a screen, so the
  README never shows a version of the app that no longer exists.
- The screen tests find things by accessibility role and name, and a role
  query's name matches anything *inside* an element as well as its own label —
  so the backdrop behind a window, a button called **Close** that holds the
  whole window, answers to every button in it. The suite's `button()` helper
  keeps only the innermost match, the one that actually carries the name. Two
  native modules are stood in for under jest: the sound player, which reaches
  for a native module at import, and AsyncStorage; both in `jest.setup.js`.
- `react-dom` / `react-native-web` are installed only so `npm run web` can give
  a quick preview away from a Mac; nothing in the app is web-specific.
