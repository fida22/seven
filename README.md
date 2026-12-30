# Seven

A workout planner and log built on seven movement patterns: squat, hinge, lunge, push, pull, rotation and carry.
Plain HTML, CSS and JavaScript. No framework, no build step, no account, no server.

## Put it online with GitHub Pages

1. Create a new **public** repository on GitHub, for example `seven`.
2. Upload everything inside this folder, so `index.html` sits at the top level of the repository.
3. Open **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`. Save.
4. After a minute or two the app is at `https://YOUR-USERNAME.github.io/seven/`.

Do not upload your starting plan, your backup files or the original guide PDF, because a public repository is visible to everyone. In the app, you can add your own copy of the original guide under **Settings > Guides**. It stays on that device.

## Put it on your phone

1. Open the link on your phone.
2. Android (Chrome): menu > **Add to Home screen** or **Install app**. iPhone (Safari): Share > **Add to Home Screen**.
3. Open it from the Home Screen icon **before** loading your file. On iPhone, the installed app keeps its data separate from Safari.
4. On the first screen, tap **Choose file** and pick your starting plan.

The app looks for a new version each time you open it, and **Settings > Check for updates** does it on demand. For phones to notice an update, change `VERSION` in `sw.js` before you push.

After the first visit it opens without a signal. Only the video button needs internet.

## Run it on a computer

    python3 -m http.server 8000

Then open `http://localhost:8000`. Opening `index.html` directly also works, just without offline support.

## How the suggestions work

| Situation | What it suggests |
|---|---|
| First time | Your starting weight, lowest reps |
| All sets at top reps | More weight. Accessories need this twice in a row |
| Some reps missed | Same weight, one more rep |
| Under the lowest reps twice in a row | About 10% less |
| More than 14 days since you did it | About 10% less |
| Every 8th week | One set less and about 15% less weight |

## Levels

Every exercise has a level from 1 to 5 within its movement. Do one exercise from your level, reach its target weight for every rep two sessions in a row, then pick one from the next level. Targets are in `TARGETS` in `js/data.js`. Anything not listed there needs about 50% more than its starting weight, and bodyweight moves need 3 extra reps per set. You can change any target in the app. **Settings > Level sheet** shows the whole list.

Rotation and anti-rotation use a compound the first time in the week and an accessory the second time.

## Files

| File | What is in it |
|---|---|
| `js/data.js` | Every exercise, level, target, equipment and weekly layout. Start here to change things |
| `css/styles.css` | Fonts and colours are at the top |
| `js/engine.js` | The training rules: suggestions, unlocking, calendar |
| `sheet.html`, `js/sheet.js` | The level sheet in one table. The app shows it too |
| `js/figures.js` | The animated figures |
| `js/app.js` | Screens and taps |
| `js/store.js` | Saving, loading and checking backup files |
| `guide.pdf` | The Seven guide, made from the app's own data |
| `tools/guide.html` | Rebuilds `guide.pdf`: open it through a local server in Chrome, then Print > Save as PDF. If your site has another address, change `APP` in it first |
| `vendor/` | PDF.js, which shows PDFs inside the app |
| `sw.js` | Offline support |
| `tests/engine.test.js` | Tests for the rules. Run `node tests/engine.test.js` |

## Credits

Exercise lists and weekly layouts follow "The Seven Movement Patterns" by Champion Coaching.
Levels, targets, starting weights and drawings were made for this app. General guidance, not medical advice.
Fonts: Gabarito and Figtree, SIL Open Font License (`fonts/OFL-*.txt`).
PDF viewer: PDF.js by Mozilla, Apache License 2.0 (`vendor/LICENSE-pdfjs.txt`).
