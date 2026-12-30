# Seven

A workout planner and log built on seven movement patterns: squat, hinge, lunge, push, pull, rotation and carry.
Plain HTML, CSS and JavaScript. No framework, no build step, no account, no server.

## Put it online with GitHub Pages

1. Create a new **public** repository on GitHub, for example `seven`.
2. Upload everything inside this folder, so `index.html` sits at the top level of the repository.
3. Open **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`. Save.
4. After a minute or two the app is at `https://YOUR-USERNAME.github.io/seven/`.

Do not upload your starting plan or backup files. They hold your personal weights, and a public repository is visible to everyone.

## Put it on your phone

1. Open the link on your phone.
2. Android (Chrome): menu > **Add to Home screen** or **Install app**. iPhone (Safari): Share > **Add to Home Screen**.
3. Open it from the Home Screen icon **before** loading your file. On iPhone, the installed app keeps its data separate from Safari.
4. On the first screen, tap **Choose file** and pick your starting plan.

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

An exercise unlocks the next one when you reach its target weight for every rep, two sessions in a row. The starting weight never unlocks anything: outside the chart, the target is about 50% more than you started with. Bodyweight moves need 3 extra reps per set. You choose whether to move up, and you can change any target weight in the app.

## Files

| File | What is in it |
|---|---|
| `js/data.js` | Every exercise, level, target, equipment and weekly layout. Start here to change things |
| `css/styles.css` | Fonts and colours are at the top |
| `js/engine.js` | The training rules: suggestions, unlocking, calendar |
| `js/figures.js` | The animated figures |
| `js/app.js` | Screens and taps |
| `js/store.js` | Saving, loading and checking backup files |
| `sw.js` | Offline support |
| `tests/engine.test.js` | Tests for the rules. Run `node tests/engine.test.js` |

## Credits

Exercise lists and weekly layouts follow "The Seven Movement Patterns" by Champion Coaching.
Levels, targets, starting weights and drawings were made for this app. General guidance, not medical advice.
Fonts: Gabarito and Figtree, SIL Open Font License (`fonts/OFL-*.txt`).


