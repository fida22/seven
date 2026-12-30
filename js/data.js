/* Exercise library.
   LISTS says which section of the guide each exercise comes from (compound / accessory, dumbbell / gym).
   LEVELS_OF says how hard it is: "|" splits Level 1 | 2 | 3 | 4 | 5. The first one in each level is the suggestion.
   To add an exercise: add a line to EX, then put its id in both LISTS and LEVELS_OF. */
(function (root) {
  const PATTERNS = {
    squat: { name: 'Squat', group: 'squat' },
    hinge: { name: 'Hinge', group: 'hinge' },
    lunge: { name: 'Lunge', group: 'lunge' },
    vpush: { name: 'Vertical push', group: 'push' },
    hpush: { name: 'Horizontal push', group: 'push' },
    vpull: { name: 'Vertical pull', group: 'pull' },
    hpull: { name: 'Horizontal pull', group: 'pull' },
    rot: { name: 'Rotation', group: 'rotation' },
    anti: { name: 'Anti-rotation', group: 'rotation' },
    carry: { name: 'Carry', group: 'carry' }
  };
  const GROUPS = [['squat', 'Squat'], ['hinge', 'Hinge'], ['lunge', 'Lunge'], ['push', 'Push'], ['pull', 'Pull'], ['rotation', 'Rotation'], ['carry', 'Carry']];
  const LEVELS = ['Level 1', 'Level 2', 'Level 3', 'Level 4', 'Level 5'];
  /* The three choices at setup, and the level each one starts on (0 = Level 1) */
  const STARTS = [['Beginner', 0], ['Intermediate', 2], ['Advanced', 3]];

  const EQUIP = {
    db: 'Dumbbells', kb: 'Kettlebells', bar: 'Barbell', rack: 'Squat rack', bench: 'Bench', box: 'Box or step',
    cable: 'Cable machine', latpd: 'Lat pulldown', seatrow: 'Seated cable row', legpress: 'Leg press', smith: 'Smith machine',
    hack: 'Hack squat', belt: 'Belt squat', rowm: 'Chest-supported row machine', tbar: 'T-bar row', ext: '45° back extension',
    assist: 'Assisted pull-up machine', pullbar: 'Pull-up bar', dip: 'Dip bars', land: 'Landmine', trx: 'TRX straps',
    trap: 'Trap bar', ssb: 'Safety squat bar', band: 'Resistance bands', ball: 'Stability ball', slider: 'Sliders',
    med: 'Slam or medicine ball', bag: 'Sandbag', sled: 'Sled', yoke: 'Yoke', plate: 'Weight plates'
  };

  /* load types: how the weight is written down, and the default jump between weights */
  const LOADS = {
    bar: { step: 2.5, unit: 'kg', note: 'Total weight, bar included' },
    mach: { step: 5, unit: 'kg', note: 'Number on the machine' },
    cable: { step: 5, unit: 'kg', note: 'Number on the stack' },
    cable1: { step: 2.5, unit: 'kg', note: 'Number on the stack' },
    db: { step: 1, unit: 'kg', note: 'One dumbbell' },
    db2: { step: 1, unit: 'kg per hand', note: 'Weight in each hand' },
    kb: { step: 4, unit: 'kg', note: 'One kettlebell' },
    kb2: { step: 4, unit: 'kg per hand', note: 'Weight in each hand' },
    land: { step: 2.5, unit: 'kg added', zero: 'Empty bar', note: 'Plates added to the landmine bar' },
    add: { step: 2.5, unit: 'kg added', zero: 'Bodyweight', note: 'Weight added to your bodyweight' },
    assist: { step: 5, unit: 'kg help', zero: 'No help', down: true, note: 'Help from the machine. Less help is harder' },
    bw: { step: 0, unit: '', zero: 'Bodyweight', none: true, note: 'No weight needed' },
    band: { step: 0, unit: '', zero: 'Band', none: true, note: 'Use a thicker band when it gets easy' }
  };

  const EX = {};
  /* id, name, animation, animation options, equipment, load, starting kg, what makes this version different, extras */
  const e = (id, name, anim, o, eq, load, start, tip, x) => { EX[id] = Object.assign({ id, name, anim, o: o || {}, eq: eq ? eq.split(' ') : [], load, start, tip }, x || {}); };
  const S = { side: 'side' }, L = { side: 'leg' }, T = { time: true }, ST = { side: 'side', time: true };

  // ---------- squat
  e('goblet-squat', 'Goblet squat', 'squat', { load: 'goblet' }, 'db', 'db', 8, 'Hold one dumbbell upright against your chest.');
  e('db-box-squat', 'DB box squat', 'squat', { load: 'goblet', box: 1 }, 'db box', 'db', 6, 'Sit back until you touch the box, then stand. Do not drop onto it.');
  e('db-sumo-squat', 'DB sumo squat', 'sumo', { load: 'db' }, 'db', 'db', 10, 'Feet wide, toes turned out, dumbbell hanging in the middle.');
  e('heels-goblet', 'DB heels-elevated goblet squat', 'squat', { load: 'goblet', heel: 1 }, 'db plate', 'db', 8, 'Heels on small plates. This lets your knees travel further forward.');
  e('db-front-rack-squat', 'DB front-rack squat', 'squat', { load: 'rack' }, 'db', 'db2', 5, 'One dumbbell on each shoulder, elbows pointing forward.');
  e('leg-press', 'Leg press', 'legpress', {}, 'legpress', 'mach', 30, 'Keep your lower back flat on the pad at the bottom.');
  e('belt-squat', 'Belt squat', 'squat', { load: 'belt' }, 'belt', 'mach', 15, 'The weight hangs from your hips, so your back can relax.');
  e('hack-squat', 'Hack squat', 'hack', {}, 'hack', 'mach', 10, 'Back stays against the pad the whole way.');
  e('box-squat', 'Box squat', 'squat', { load: 'back', box: 1 }, 'bar rack box', 'bar', 20, 'Sit back to the box, stay tight, then drive up.');
  e('ssb-squat', 'Safety bar squat', 'squat', { load: 'safety' }, 'ssb rack', 'bar', 25, 'Hold the front handles and push your elbows down.');
  e('back-squat', 'Back squat', 'squat', { load: 'back' }, 'bar rack', 'bar', 20, 'Bar sits on your upper back, not your neck. Set the safety pins first.');
  e('front-squat', 'Front squat', 'squat', { load: 'front' }, 'bar rack', 'bar', 20, 'Bar rests on the front of your shoulders. Keep your elbows high.');
  e('zercher-squat', 'Zercher squat', 'squat', { load: 'zercher' }, 'bar rack', 'bar', 20, 'Bar sits in the crook of your elbows. Use a pad or towel.');
  e('tempo-goblet', 'Tempo goblet squat (3-1-1)', 'squat', { load: 'goblet', tl: 'tempo' }, 'db', 'db', 8, '3 seconds down, 1 second pause, 1 second up.');
  e('paused-heels-goblet', 'Paused heels-elevated goblet squat', 'squat', { load: 'goblet', heel: 1, tl: 'pause' }, 'db plate', 'db', 8, 'Heels on plates. Hold the bottom for 2 seconds.');
  e('goblet-15', '1.5-rep goblet squat', 'squat', { load: 'goblet', tl: 'half' }, 'db', 'db', 8, 'Down, halfway up, back down, all the way up. That is one rep.');
  e('b-stance-goblet', 'B-stance goblet squat', 'squat', { load: 'goblet', stagger: 1 }, 'db', 'db', 8, 'One foot slightly behind on its toes. The front leg does most of the work.', L);
  e('goblet-cossack', 'Goblet Cossack squat', 'lateral', { load: 'goblet', deep: 1 }, 'db', 'db', 4, 'Shift onto one leg while the other stays straight, toes up.', L);
  e('smith-b-stance', 'Smith B-stance squat', 'squat', { load: 'back', stagger: 1, smith: 1 }, 'smith', 'mach', 5, 'One foot slightly behind on its toes. Front leg does most of the work.', L);
  e('tempo-back-squat', 'Tempo back squat (3-1-1)', 'squat', { load: 'back', tl: 'tempo' }, 'bar rack', 'bar', 20, '3 seconds down, 1 second pause, 1 second up.');
  e('pause-back-squat', 'Pause back squat', 'squat', { load: 'back', tl: 'pause' }, 'bar rack', 'bar', 20, 'Hold the bottom for 2 seconds without relaxing.');
  e('squat-15', '1.5-rep squat', 'squat', { load: 'back', tl: 'half' }, 'bar rack', 'bar', 20, 'Down, halfway up, back down, all the way up. That is one rep.');
  e('pin-squat', 'Pin squat', 'squat', { load: 'back', pins: 1, tl: 'pause' }, 'bar rack', 'bar', 20, 'Lower the bar to the rack pins, let it settle, then stand up from still.');
  e('ffe-front-squat', 'Front-foot elevated front squat', 'squat', { load: 'front', ffe: 1, stagger: 1 }, 'bar rack plate', 'bar', 20, 'Front foot on a low plate. Keep your chest tall.', L);

  // ---------- hinge
  e('glute-bridge', 'Glute bridge', 'thrust', { floor: 1 }, '', 'add', 0, 'Lie on the floor and squeeze your glutes to lift your hips.');
  e('db-hip-thrust', 'DB hip thrust', 'thrust', { load: 'db' }, 'db bench', 'db', 10, 'Upper back on the bench, dumbbell across your hips.');
  e('db-sumo-deadlift', 'DB sumo deadlift', 'sumo', { load: 'db', hinge: 1 }, 'db', 'db', 12, 'Wide stance, dumbbell between your feet, chest up.');
  e('db-deadlift', 'DB deadlift', 'hinge', { load: 'db', floor: 1 }, 'db', 'db2', 8, 'Push the floor away and stand tall. Weights stay close to your legs.');
  e('db-rdl', 'DB Romanian deadlift', 'hinge', { load: 'db' }, 'db', 'db2', 8, 'Start standing. Slide the weights down your thighs and stop when your hamstrings feel tight.');
  e('kb-swing', 'KB swing', 'swing', {}, 'kb', 'kb', 12, 'The power comes from snapping your hips. Your arms only guide the bell.');
  e('pull-through', 'Cable pull-through', 'pullthrough', {}, 'cable', 'cable', 15, 'Face away from the low cable and reach back between your legs.');
  e('hip-thrust', 'Barbell hip thrust', 'thrust', { load: 'bar' }, 'bar bench', 'bar', 20, 'Upper back on the bench, padded bar across your hips. Tuck your chin.');
  e('trap-deadlift', 'Trap bar deadlift', 'hinge', { load: 'trap', floor: 1 }, 'trap', 'bar', 30, 'Stand inside the bar and push the floor away.');
  e('rdl', 'Romanian deadlift (RDL)', 'hinge', { load: 'bar' }, 'bar', 'bar', 20, 'Soft knees. Push your hips back and keep the bar touching your legs.');
  e('sumo-deadlift', 'Sumo deadlift', 'sumo', { load: 'bar', hinge: 1 }, 'bar', 'bar', 30, 'Wide stance, hands inside your knees, chest up.');
  e('deadlift', 'Conventional deadlift', 'hinge', { load: 'bar', floor: 1 }, 'bar', 'bar', 30, 'Bar over the middle of your foot. Take the slack out before you lift.');
  e('stiff-deadlift', 'Stiff-leg deadlift', 'hinge', { load: 'bar', floor: 1, stiff: 1 }, 'bar', 'bar', 20, 'Legs almost straight. Go lighter than your normal deadlift.');
  e('good-morning', 'Good morning', 'hinge', { load: 'back' }, 'bar rack', 'bar', 20, 'Bar on your upper back. Bow forward from the hips and go light.');
  e('kb-deadlift', 'KB deadlift', 'hinge', { load: 'kb', floor: 1 }, 'kb', 'kb', 12, 'Bell between your feet. Push your hips back, grip it, then stand tall.');
  e('b-stance-rdl', 'B-stance DB RDL', 'hinge', { load: 'db', stagger: 1 }, 'db', 'db2', 5, 'Back foot is only a kickstand. Feel it in the front leg.', L);
  e('sl-db-thrust', 'Single-leg DB hip thrust', 'thrust', { load: 'db', single: 1 }, 'db bench', 'db', 0, 'One foot down, the other leg lifted. Keep your hips level.', Object.assign({ zero: 'Bodyweight' }, L));
  e('sl-rdl', 'Single-leg DB RDL', 'hinge', { load: 'db', single: 1 }, 'db', 'db2', 4, 'Your back leg and chest move together like a seesaw. Hips face the floor.', L);
  e('hip-airplane', 'Hip airplane (light DBs)', 'airplane', {}, 'db', 'db2', 0, 'Balance on one leg, then slowly open and close your hips.', Object.assign({ zero: 'Bodyweight' }, L));
  e('back-ext', '45° back extension (hinge bias)', 'backext', {}, 'ext', 'add', 0, 'Pad below your hip bones. Stop when your body is in a straight line.');
  e('ball-curl', 'Stability ball hamstring curl', 'ballcurl', {}, 'ball', 'bw', 0, 'Keep your hips up while you pull the ball toward you.');
  e('b-stance-bar-rdl', 'B-stance barbell RDL', 'hinge', { load: 'bar', stagger: 1 }, 'bar', 'bar', 20, 'Back foot is only a kickstand. Feel it in the front leg.', L);
  e('sl-thrust-bench', 'Single-leg hip thrust (bench)', 'thrust', { single: 1 }, 'bench', 'add', 0, 'One foot down, the other leg lifted. Keep your hips level.', L);
  e('sl-cable-rdl', 'Single-leg cable RDL', 'hinge', { load: 'cable', single: 1 }, 'cable', 'cable1', 5, 'Face the low cable. Hips square, back leg long.', L);
  e('nordic', 'Nordic hamstring curl', 'nordic', {}, '', 'bw', 0, 'Lower yourself as slowly as you can, then push back up with your hands.');

  // ---------- lunge
  e('db-step-up', 'DB step-up', 'step', { kind: 'up', load: 'db' }, 'box', 'db2', 0, 'Drive through the whole front foot. Try not to push off the back one.', Object.assign({ zero: 'Bodyweight' }, L));
  e('split-squat', 'Split squat', 'lunge', { kind: 'split', load: 'db' }, '', 'db2', 0, 'Feet stay planted. Drop straight down like a lift, then up.', Object.assign({ zero: 'Bodyweight' }, L));
  e('ffe-split', 'DB front-foot elevated split squat', 'lunge', { kind: 'split', load: 'db', ffe: 1 }, 'db plate', 'db2', 4, 'Front foot on a low plate so you can go deeper.', L);
  e('db-reverse-lunge', 'DB reverse lunge', 'lunge', { kind: 'reverse', load: 'db' }, 'db', 'db2', 4, 'Step back, lower the back knee, then push through the front heel.', L);
  e('db-lateral-lunge', 'DB lateral lunge', 'lateral', { load: 'db' }, 'db', 'db2', 4, 'Step wide, sit into that hip, and keep the other leg straight.', L);
  e('db-walking-lunge', 'DB walking lunge', 'lunge', { kind: 'walk', load: 'db' }, 'db', 'db2', 4, 'Step forward, lower, then bring the back foot through.', L);
  e('db-bulgarian', 'DB Bulgarian split squat', 'lunge', { kind: 'bulgarian', load: 'db' }, 'db bench', 'db2', 4, 'Back foot on the bench, most of your weight on the front leg.', L);
  e('smith-reverse-lunge', 'Smith reverse lunge', 'lunge', { kind: 'reverse', load: 'back', smith: 1 }, 'smith', 'mach', 5, 'The rails keep the bar steady, so focus on the front leg.', L);
  e('bar-step-up', 'Loaded step-up (barbell)', 'step', { kind: 'up', load: 'back' }, 'bar rack box', 'bar', 20, 'Use a lower box than you would with dumbbells.', L);
  e('sl-hack', 'Single-leg hack squat', 'hack', { single: 1 }, 'hack', 'mach', 0, 'One foot in the middle of the platform. Start with no added weight.', Object.assign({ zero: 'No plates' }, L));
  e('bar-walking-lunge', 'Barbell walking lunge', 'lunge', { kind: 'walk', load: 'back' }, 'bar rack', 'bar', 20, 'Shorter steps than with dumbbells, chest tall.', L);
  e('bar-bulgarian', 'Barbell Bulgarian split squat', 'lunge', { kind: 'bulgarian', load: 'back' }, 'bar rack bench', 'bar', 20, 'Get steady with dumbbells first. Set the safety pins.', L);
  e('box-step-over', 'Box step-over', 'step', { kind: 'over', load: 'db' }, 'box', 'db2', 0, 'Step up, across and down with control. Then go back the other way.', Object.assign({ zero: 'Bodyweight' }, L));
  e('slider-lunge', 'Slider reverse lunge', 'lunge', { kind: 'slider' }, 'slider', 'db2', 0, 'Slide the back foot instead of stepping. A small towel also works on smooth floors.', Object.assign({ zero: 'Bodyweight' }, L));
  e('curtsy', 'Curtsy lunge', 'curtsy', { load: 'db' }, '', 'db2', 0, 'Step behind and across. Keep your hips facing forward.', Object.assign({ zero: 'Bodyweight' }, L));
  e('deficit-lunge', 'Deficit DB reverse lunge', 'lunge', { kind: 'reverse', load: 'db', ffe: 1 }, 'db plate', 'db2', 4, 'Stand on a low plate, then step back off it.', L);
  e('tempo-bulgarian', 'Tempo Bulgarian split squat', 'lunge', { kind: 'bulgarian', load: 'db', tl: 'tempo' }, 'db bench', 'db2', 4, '3 seconds down, 1 second pause, 1 second up.', L);
  e('skater-squat', 'Skater squat (with DBs)', 'skater', {}, '', 'db2', 0, 'Lower the back knee toward the floor without putting the foot down. Light weights help you balance.', Object.assign({ zero: 'Bodyweight' }, L));
  e('step-down', 'Single-leg step-down (box)', 'step', { kind: 'down' }, 'box', 'db2', 0, 'Lower slowly until the heel just touches the floor, then stand back up.', Object.assign({ zero: 'Bodyweight' }, L));
  e('cable-curtsy', 'Cable curtsy lunge', 'curtsy', { load: 'cable' }, 'cable', 'cable1', 5, 'Hold a low cable. Step behind and across against the pull.', L);
  e('atg-split', 'ATG split squat', 'lunge', { kind: 'atg' }, '', 'db2', 0, 'Front knee travels far over the toes. Raise the front foot to make it easier.', Object.assign({ zero: 'Bodyweight' }, L));
  e('pistol', 'Pistol squat (assisted)', 'pistol', {}, 'trx', 'bw', 0, 'Hold straps or a post. Use your hands only as much as you need.', L);

  // ---------- vertical push
  e('seated-db-press', 'Seated DB shoulder press', 'press', { base: 'seat', load: 'db' }, 'db bench', 'db2', 4, 'Back supported. Press up until your arms are straight.');
  e('hk-db-press', 'Half-kneeling DB press', 'press', { base: 'half', load: 'db' }, 'db', 'db2', 4, 'One knee down. Squeeze that side’s glute so your back does not arch.');
  e('standing-db-press', 'Standing DB shoulder press', 'press', { base: 'stand', load: 'db' }, 'db', 'db2', 4, 'Squeeze your glutes and ribs down so you do not lean back.');
  e('sa-db-press', 'Single-arm DB shoulder press', 'press', { base: 'stand', load: 'db', single: 1 }, 'db', 'db', 4, 'One weight only. Do not lean to the side.', S);
  e('db-z-press', 'DB Z-press', 'press', { base: 'floor', load: 'db' }, 'db', 'db2', 3, 'Sit on the floor, legs straight, no back support. Stay tall.');
  e('landmine-press', 'Landmine press', 'landpress', { base: 'stand', two: 1 }, 'land bar', 'land', 0, 'Hold the end of the bar at chest height and press up and forward.');
  e('sa-landmine-press', 'Single-arm landmine press', 'landpress', { base: 'stand' }, 'land bar', 'land', 0, 'One hand. Keep your ribs down as you press.', S);
  e('seated-bar-press', 'Seated barbell press', 'press', { base: 'seat', load: 'bar' }, 'bar rack bench', 'bar', 20, 'Move your head back slightly so the bar can travel straight up.');
  e('strict-press', 'Standing barbell strict press', 'press', { base: 'stand', load: 'bar' }, 'bar rack', 'bar', 20, 'Legs stay still. Bar travels close to your face.');
  e('push-press', 'Push press', 'press', { base: 'stand', load: 'bar', push: 1 }, 'bar rack', 'bar', 20, 'Small knee dip, then drive the bar up with your legs.');
  e('hk-sa-db-press', 'Half-kneeling single-arm DB press', 'press', { base: 'half', load: 'db', single: 1 }, 'db', 'db', 4, 'Press on the same side as the knee that is down.', S);
  e('tk-db-press', 'Tall-kneeling DB press', 'press', { base: 'tall', load: 'db' }, 'db', 'db2', 4, 'Both knees down, glutes tight. No help from your legs.');
  e('arnold-press', 'DB Arnold press', 'press', { base: 'seat', load: 'db', arnold: 1 }, 'db bench', 'db2', 4, 'Start with palms facing you and turn them out as you press.');
  e('sa-z-press', 'Single-arm Z-press', 'press', { base: 'floor', load: 'db', single: 1 }, 'db', 'db', 3, 'Sit on the floor, legs straight. Do not lean away from the weight.', S);
  e('bottoms-up-press', 'Bottoms-up KB press', 'press', { base: 'stand', load: 'kbup', single: 1 }, 'kb', 'kb', 4, 'Hold the bell upside down. Grip hard and go light.', S);
  e('hk-landmine-press', 'Landmine half-kneeling press', 'landpress', { base: 'half' }, 'land bar', 'land', 0, 'Press on the same side as the knee that is down.', S);
  e('hk-cable-press', 'Half-kneeling single-arm cable press', 'press', { base: 'half', load: 'cable', single: 1 }, 'cable', 'cable1', 5, 'Cable set low behind you. Press up without twisting.', S);
  e('tk-landmine-press', 'Tall-kneeling landmine press', 'landpress', { base: 'tall', two: 1 }, 'land bar', 'land', 0, 'Both knees down. Keep your hips straight, not folded.');
  e('pike-push-up', 'Pike push-up', 'pike', {}, '', 'bw', 0, 'Hips high, head moves toward the floor just in front of your hands.');
  e('hspu', 'Wall handstand push-up', 'hspu', {}, '', 'bw', 0, 'Only once pike push-ups are easy. Put a mat under your head.');

  // ---------- horizontal push
  e('incline-push-up', 'Incline push-up', 'pushup', { hands: 34 }, '', 'bw', 0, 'Hands on a bar or bench. The lower the bar, the harder it is.');
  e('db-floor-press', 'DB floor press', 'bench', { floor: 1, load: 'db' }, 'db', 'db2', 5, 'Lie on the floor. Upper arms touch down softly, then press.');
  e('flat-db-press', 'Flat DB bench press', 'bench', { load: 'db' }, 'db bench', 'db2', 5, 'Shoulder blades pulled together. Lower to the sides of your chest.');
  e('incline-db-press', 'Incline DB bench press', 'bench', { load: 'db', incline: 1 }, 'db bench', 'db2', 6, 'Bench at about 30–45°. Works the upper chest more.');
  e('sa-db-bench', 'Single-arm DB bench press', 'bench', { load: 'db', single: 1 }, 'db bench', 'db', 8, 'One weight only. Keep both shoulders and hips on the bench.', S);
  e('weighted-push-up', 'Weighted push-up (DB on back)', 'pushup', { plate: 1 }, 'db', 'add', 2.5, 'Ask someone to place the weight between your shoulder blades.');
  e('push-up', 'Full push-up', 'pushup', {}, '', 'bw', 0, 'Straight line from head to heels, chest close to the floor.');
  e('smith-bench', 'Smith machine bench press', 'bench', { load: 'bar', smith: 1 }, 'smith bench', 'mach', 5, 'Line the bar up with the middle of your chest.');
  e('low-landmine', 'Landmine press (low angle)', 'landpress', { base: 'stand', two: 1, low: 1 }, 'land bar', 'land', 0, 'Lean in slightly and press forward more than up.');
  e('bench-press', 'Barbell bench press', 'bench', { load: 'bar' }, 'bar rack bench', 'bar', 20, 'Lower to mid-chest, press back over your shoulders. Use pins or a spotter.');
  e('incline-bench', 'Incline bench press', 'bench', { load: 'bar', incline: 1 }, 'bar rack bench', 'bar', 20, 'Bench at about 30–45°. Bar touches your upper chest.');
  e('close-grip-bench', 'Close-grip bench press', 'bench', { load: 'bar' }, 'bar rack bench', 'bar', 20, 'Hands about shoulder width. Elbows stay close to your body.');
  e('dips', 'Dips (forward lean)', 'dips', {}, 'dip', 'bw', 0, 'Lean forward a little. Stop when your upper arms are level with the floor.');
  e('svend', 'DB Svend press', 'svend', {}, 'db', 'db', 3, 'Squeeze the weight between your palms and push it straight out.');
  e('sa-floor-press', 'Single-arm DB floor press', 'bench', { floor: 1, load: 'db', single: 1 }, 'db', 'db', 5, 'One weight only. Do not let your body roll.', S);
  e('alt-db-bench', 'Alternating DB bench press', 'bench', { load: 'db', alt: 1 }, 'db bench', 'db2', 6, 'One arm stays up while the other lowers and presses.');
  e('deficit-push-up', 'Deficit push-up', 'pushup', { deficit: 1 }, 'plate', 'bw', 0, 'Hands on plates or blocks so your chest can go lower.');
  e('archer-push-up', 'Archer push-up', 'pushup', { archer: 1 }, '', 'bw', 0, 'Lower toward one hand while the other arm stays straight.', S);
  e('trx-press', 'TRX chest press', 'pushup', { trx: 1, hands: 44 }, 'trx', 'bw', 0, 'Walk your feet back to make it harder. Body stays straight.');
  e('sa-cable-press', 'Single-arm cable chest press', 'chestcable', {}, 'cable', 'cable1', 5, 'Cable at chest height behind you. Do not let it twist you.', S);
  e('decline-push-up', 'Decline push-up', 'pushup', { feet: 30 }, 'bench', 'bw', 0, 'Feet on a bench. Keep your hips from sagging.');
  e('push-up-row', 'Push-up to renegade row', 'pushup', { row: 1 }, 'db', 'db2', 4, 'One push-up, then row each side without twisting your hips.');
  e('archer-feet-up', 'Archer push-up (feet on bench)', 'pushup', { archer: 1, feet: 30 }, 'bench', 'bw', 0, 'Same as the archer push-up with your feet raised.', S);

  // ---------- vertical pull
  e('band-pulldown', 'Banded lat pulldown (band over door)', 'pulldown', { base: 'tall', band: 1 }, 'band', 'band', 0, 'Anchor the band high. Pull your elbows down to your ribs.');
  e('neutral-pull-up', 'Neutral-grip pull-up', 'pullup', {}, 'pullbar', 'bw', 0, 'Palms face each other. Usually the kindest grip on your shoulders.');
  e('chin-up', 'Chin-up', 'pullup', {}, 'pullbar', 'bw', 0, 'Palms face you. Your biceps help more here.');
  e('pull-up', 'Pull-up', 'pullup', {}, 'pullbar', 'bw', 0, 'Palms face away. Pull your elbows down, not your chin up.');
  e('assisted-pull-up', 'Assisted pull-up', 'pullup', { assist: 1 }, 'assist', 'assist', 45, 'Less help on the machine means a harder rep.');
  e('lat-pulldown', 'Lat pulldown', 'pulldown', { base: 'seat' }, 'latpd', 'mach', 20, 'Wide, neutral or close grip all work. Pull to your upper chest.');
  e('weighted-pull-up', 'Weighted pull-up', 'pullup', { weight: 1 }, 'pullbar', 'add', 2.5, 'Hang a small weight from a belt or hold it between your feet.');
  e('sa-band-pulldown', 'Single-arm banded pulldown', 'pulldown', { base: 'half', band: 1, single: 1 }, 'band', 'band', 0, 'One arm at a time. Reach fully at the top.', S);
  e('scap-pull-up', 'Scapular pull-up', 'pullup', { scap: 1 }, 'pullbar', 'bw', 0, 'Arms stay straight. Only your shoulders pull down.');
  e('band-pull-up', 'Banded pull-up (assistance)', 'pullup', { band: 1 }, 'pullbar band', 'band', 0, 'Loop the band under your feet or knees.');
  e('ecc-chin-up', 'Eccentric chin-up (3–5s lower)', 'pullup', { tl: 'ecc' }, 'pullbar', 'bw', 0, 'Step or jump to the top, then lower for 3–5 seconds.');
  e('hk-cable-pulldown', 'Half-kneeling single-arm cable pulldown', 'pulldown', { base: 'half', single: 1 }, 'cable', 'cable1', 7.5, 'Pull your elbow to your back pocket without leaning.', S);
  e('sa-lat-pulldown', 'Single-arm lat pulldown', 'pulldown', { base: 'seat', single: 1 }, 'latpd', 'mach', 10, 'One arm at a time. Stay tall.', S);
  e('tempo-pull-up', 'Tempo pull-up (3-1-1)', 'pullup', { tl: 'tempo' }, 'pullbar', 'bw', 0, '3 seconds down, 1 second pause, 1 second up.');
  e('archer-pull-up', 'Archer pull-up', 'pullup', { }, 'pullbar', 'bw', 0, 'Pull toward one hand while the other arm stays straighter.', Object.assign({ approx: 1 }, S));

  // ---------- horizontal pull
  e('chest-db-row', 'Chest-supported DB row (incline bench)', 'machinerow', { load: 'db' }, 'db bench', 'db2', 5, 'Chest stays on the bench, so no swinging.');
  e('sa-db-row', 'Single-arm DB row', 'row', { load: 'db', single: 1, support: 'hand' }, 'db bench', 'db', 6, 'Pull your elbow toward your hip, not your shoulder.', S);
  e('bent-db-row', 'Bent-over DB row', 'row', { load: 'db' }, 'db', 'db2', 5, 'Hold the bent-over position the whole set.');
  e('inverted-row', 'Inverted row', 'invrow', {}, 'bar rack', 'bw', 0, 'Hang under a bar or TRX. A higher bar makes it easier.');
  e('chest-row-machine', 'Chest-supported row (machine)', 'machinerow', { load: 'mach' }, 'rowm', 'mach', 15, 'Chest on the pad. Squeeze your shoulder blades together.');
  e('seated-row', 'Seated cable row', 'seatedrow', {}, 'seatrow', 'mach', 20, 'Pull to your belly. Do not rock back and forth.');
  e('landmine-row', 'Landmine row', 'row', { load: 'land' }, 'land bar', 'land', 5, 'Straddle the bar and pull it to your belly.');
  e('t-bar-row', 'T-bar row', 'row', { load: 'land' }, 'tbar', 'mach', 5, 'Chest up, pull the handle to your lower chest.');
  e('barbell-row', 'Barbell bent-over row', 'row', { load: 'bar' }, 'bar', 'bar', 20, 'Back flat, bar pulls to your belly button.');
  e('pendlay-row', 'Pendlay row (dead-stop)', 'row', { load: 'bar', dead: 1 }, 'bar', 'bar', 25, 'Bar rests on the floor between every rep.');
  e('kneel-db-row', 'Single-arm DB row (kneeling on bench)', 'row', { load: 'db', single: 1, support: 'knee' }, 'db bench', 'db', 6, 'Same-side hand and knee on the bench, back flat.', S);
  e('bench-row-3pt', 'Single-arm bench row (3-point)', 'row', { load: 'db', single: 1, support: 'hand' }, 'db bench', 'db', 5, 'Both feet on the floor, one hand on the bench.', S);
  e('bird-dog-row', 'Bird dog row', 'birddog', { row: 1 }, 'db bench', 'db', 3, 'Kneel on the bench with the opposite leg out behind you. Do not twist.', S);
  e('plank-row', 'Plank row', 'plankrow', {}, 'db', 'db', 3, 'High plank, feet wide. Row without rocking your hips.', S);
  e('renegade-row', 'Renegade row', 'plankrow', {}, 'db', 'db2', 4, 'High plank with hands on dumbbells. Feet wide helps.', S);
  e('hk-cable-row', 'Half-kneeling single-arm cable row', 'kneelrow', { base: 'half' }, 'cable', 'cable1', 7.5, 'Row on the same side as the knee that is down.', S);
  e('sa-cable-row', 'Single-arm cable row (anti-rotational)', 'kneelrow', { base: 'stand' }, 'cable', 'cable1', 7.5, 'Stand square and do not let the cable turn you.', S);
  e('meadows-row', 'Meadows row', 'row', { load: 'land', single: 1 }, 'land bar', 'land', 0, 'Stand side-on to the bar end and row with an overhand grip.', S);
  e('bird-dog-cable-row', 'Bird dog cable row', 'birddog', { row: 1, cable: 1 }, 'cable bench', 'cable1', 5, 'On hands and knees with one leg out. Row without twisting.', S);
  e('feet-up-row', 'Inverted row (feet elevated)', 'invrow', { feet: 1 }, 'bar rack bench', 'bw', 0, 'Feet on a bench makes your back lift more of you.');

  // ---------- rotation
  e('russian-twist', 'Weighted Russian twist', 'russian', {}, 'db', 'db', 3, 'Turn your chest, not only your arms. Heels down makes it easier.', S);
  e('hip-dips', 'Plank hip dips', 'hipdips', {}, '', 'bw', 0, 'Forearm plank. Dip one hip toward the floor, then the other.', S);
  e('db-rotation', 'Standing DB rotation', 'twist', { load: 'db' }, 'db', 'db', 4, 'Arms stay long. Let your back heel turn with you.', S);
  e('db-woodchop', 'DB woodchopper', 'chop', { load: 'db', dir: 'down' }, 'db', 'db', 4, 'High on one side to low on the other. Turn your hips too.', S);
  e('db-haybaler', 'DB hay-baler', 'chop', { load: 'db', dir: 'up' }, 'db', 'db', 4, 'Start low outside one knee and finish high on the other side.', S);
  e('db-punch', 'DB rotational press (punch press)', 'punch', {}, 'db', 'db2', 3, 'Turn your hips first, then punch the weight forward and up.', S);
  e('cable-rotation', 'Standing cable rotation', 'twist', { load: 'cable' }, 'cable', 'cable1', 5, 'Cable at chest height. Turn through your upper back and hips.', S);
  e('cable-woodchop', 'Cable woodchop (high to low)', 'chop', { load: 'cable', dir: 'down' }, 'cable', 'cable', 10, 'Pull from high to low across your body with long arms.', S);
  e('cable-lift', 'Cable lift (low to high)', 'chop', { load: 'cable', dir: 'up' }, 'cable', 'cable1', 7.5, 'Pull from low to high across your body.', S);
  e('landmine-180', 'Landmine rainbow / 180', 'rainbow', {}, 'land bar', 'land', 0, 'Move the bar end from hip to hip in a big arc.', S);
  e('rot-slam', 'Rotational ball slam', 'slam', {}, 'med', 'db', 4, 'Lift the ball overhead, turn, and throw it down beside you.', S);
  e('wall-throw', 'Wall rotational ball throw', 'throw', {}, 'med', 'db', 3, 'Side-on to the wall. Load the back hip, then throw.', S);
  e('hk-db-rotation', 'Half-kneeling DB rotation', 'twist', { load: 'db', base: 'half' }, 'db', 'db', 4, 'One knee down. Hips stay still while your upper body turns.', S);
  e('tk-db-rotation', 'Tall-kneeling DB rotation', 'twist', { load: 'db', base: 'tall' }, 'db', 'db', 4, 'Both knees down, glutes tight.', S);
  e('db-chop', 'DB chop (high-to-low)', 'chop', { load: 'db', dir: 'down' }, 'db', 'db', 4, 'Smooth and controlled, high to low.', S);
  e('side-plank-reach', 'Side plank with reach-under', 'sideplank', { reach: 1 }, '', 'bw', 0, 'Reach under your body, then open your chest back up.', S);
  e('band-rotation', 'Banded standing rotation', 'twist', { load: 'band' }, 'band', 'band', 0, 'Band at chest height. Turn away from the anchor.', S);
  e('hk-cable-chop', 'Half-kneeling cable chop / lift', 'chop', { load: 'cable', dir: 'down', base: 'half' }, 'cable', 'cable1', 5, 'One knee down. Hips stay square.', S);
  e('tk-cable-chop', 'Tall-kneeling cable chop / lift', 'chop', { load: 'cable', dir: 'down', base: 'tall' }, 'cable', 'cable1', 5, 'Both knees down, hips straight.', S);
  e('lying-landmine', 'Landmine rotation (lying)', 'rainbow', {}, 'land bar', 'land', 0, 'Lie on your back and lower the bar end side to side with straight arms.', Object.assign({ approx: 1 }, S));

  // ---------- anti-rotation
  e('overhead-march', 'Overhead march', 'march', {}, 'db', 'db2', 3, 'Weights overhead, lift one knee at a time without leaning.', S);
  e('side-plank', 'Side plank', 'sideplank', {}, '', 'add', 0, 'Elbow under your shoulder, hips high.', ST);
  e('pallof-press', 'Pallof press (cable)', 'pallof', { base: 'stand' }, 'cable', 'cable', 10, 'Press straight out and do not let the cable turn you.', S);
  e('band-pallof', 'Banded Pallof press', 'pallof', { base: 'stand' }, 'band', 'band', 0, 'Step further from the anchor to make it harder.', S);
  e('sa-farmer', 'Single-arm DB farmer’s carry', 'carry', { kind: 'suitcase' }, 'db', 'db', 8, 'Weight on one side only. Walk tall, no leaning.', ST);
  e('suitcase', 'Suitcase carry', 'carry', { kind: 'suitcase' }, 'db', 'db', 8, 'Like carrying a heavy suitcase. Stay level.', ST);
  e('plank-tap', 'Plank with shoulder tap', 'shtap', {}, '', 'bw', 0, 'High plank. Touch the opposite shoulder without rocking.', S);
  e('sa-overhead-carry', 'Single-arm overhead carry', 'carry', { kind: 'waiter' }, 'db', 'db', 4, 'Arm straight, bicep by your ear, ribs down.', ST);
  e('sa-landmine-anti', 'Single-arm landmine press (standing)', 'landpress', { base: 'stand' }, 'land bar', 'land', 0, 'Square stance. Do not let the bar turn you.', S);
  e('pallof-hold', 'Pallof iso hold (band)', 'pallof', { base: 'stand', hold: 1 }, 'band', 'band', 0, 'Arms straight out and hold still.', ST);
  e('hk-band-pallof', 'Half-kneeling Pallof press (band)', 'pallof', { base: 'half' }, 'band', 'band', 0, 'The knee nearest the anchor is up.', S);
  e('bird-dog', 'Bird dog', 'birddog', {}, '', 'bw', 0, 'Opposite arm and leg reach long. Keep your back still.', S);
  e('dead-bug', 'Dead bug (with DB)', 'deadbug', {}, '', 'db', 0, 'Keep your lower back pressed into the floor.', Object.assign({ zero: 'Bodyweight' }, S));
  e('body-saw', 'Body saw', 'bodysaw', {}, 'slider', 'bw', 0, 'Forearm plank with feet on sliders. Rock slowly back and forward.');
  e('hk-pallof', 'Half-kneeling Pallof press (cable)', 'pallof', { base: 'half' }, 'cable', 'cable', 5, 'The knee nearest the machine is up. Press straight out.', S);
  e('tk-pallof', 'Tall-kneeling Pallof press (cable)', 'pallof', { base: 'tall' }, 'cable', 'cable', 10, 'Both knees down, glutes tight.', S);
  e('cable-dead-bug', 'Cable dead bug', 'deadbug', { cable: 1 }, 'cable', 'cable1', 5, 'Hold the cable still above your chest while your legs move.', S);
  e('stir-the-pot', 'Stir-the-pot (stability ball)', 'stir', {}, 'ball', 'bw', 0, 'Forearms on the ball. Draw slow, small circles.', S);
  e('loaded-side-plank', 'Side plank (loaded)', 'sideplank', { load: 1 }, 'db', 'db', 3, 'Rest a dumbbell on your top hip.', ST);

  // ---------- carry (all timed)
  e('farmer', 'DB farmer’s carry', 'carry', { kind: 'farmer' }, 'db', 'db2', 8, 'Shoulders down, walk slowly with small steps.', T);
  e('bear-hug', 'DB bear-hug carry', 'carry', { kind: 'hug' }, 'db', 'db', 12, 'Hug the weight to your chest and keep breathing.', T);
  e('db-suitcase', 'DB suitcase carry (single-side)', 'carry', { kind: 'suitcase' }, 'db', 'db', 8, 'Weight on one side only. Do not lean.', ST);
  e('db-rack-carry', 'DB front-rack carry', 'carry', { kind: 'rack' }, 'db', 'db2', 6, 'Weights at your shoulders, ribs down.', T);
  e('kb-rack-walk', 'KB rack walk', 'carry', { kind: 'rack' }, 'kb', 'kb2', 8, 'Bells rest on your forearms, fists under your chin.', T);
  e('waiter', 'DB overhead carry / waiter walk', 'carry', { kind: 'waiter' }, 'db', 'db', 4, 'Arm straight overhead. Lower it if your back arches.', ST);
  e('mixed-carry', 'Mixed carry (one overhead, one farmer)', 'carry', { kind: 'mixed' }, 'db', 'db2', 4, 'One weight overhead, one by your side. Swap halfway.', ST);
  e('kb-bottoms-walk', 'KB bottoms-up walk', 'carry', { kind: 'bottoms' }, 'kb', 'kb', 4, 'Bell upside down. Grip hard and go light.', ST);
  e('sled-push', 'Sled push', 'sled', { push: 1 }, 'sled', 'mach', 20, 'Lean in, arms strong, short powerful steps.', T);
  e('sled-drag', 'Sled drag (forward / backward / lateral)', 'sled', {}, 'sled', 'mach', 20, 'Walking backward is kind to your knees and hits your quads.', T);
  e('trap-carry', 'Trap bar carry', 'carry', { kind: 'trap' }, 'trap', 'bar', 30, 'The easiest way to carry something heavy. Small steps.', T);
  e('plate-pinch', 'Plate pinch carry', 'carry', { kind: 'pinch' }, 'plate', 'db2', 5, 'Pinch smooth plates between fingers and thumb.', T);
  e('sandbag-carry', 'Sandbag bear-hug carry', 'carry', { kind: 'hug' }, 'bag', 'mach', 15, 'Hug it high on your chest.', T);
  e('kb-rack-heavy', 'KB rack walk (heavy)', 'carry', { kind: 'rack' }, 'kb', 'kb2', 12, 'Same as the KB rack walk with heavier bells.', T);
  e('zercher-carry', 'Zercher carry (barbell)', 'carry', { kind: 'zercher' }, 'bar', 'bar', 20, 'Bar in the crook of your elbows, chest tall.', T);
  e('yoke', 'Yoke carry', 'carry', { kind: 'yoke' }, 'yoke', 'mach', 40, 'Brace hard before you lift it. Short, quick steps.', T);

  const LISTS = {
    squat: {
      compound: {
        db: 'db-box-squat goblet-squat db-sumo-squat heels-goblet db-front-rack-squat',
        gym: 'leg-press belt-squat hack-squat box-squat ssb-squat back-squat front-squat',
        extra: 'zercher-squat'
      },
      accessory: {
        db: 'tempo-goblet paused-heels-goblet goblet-15 b-stance-goblet goblet-cossack',
        gym: 'smith-b-stance tempo-back-squat pause-back-squat squat-15 pin-squat ffe-front-squat'
      }
    },
    hinge: {
      compound: {
        db: 'db-hip-thrust db-sumo-deadlift db-deadlift db-rdl kb-swing',
        gym: 'pull-through hip-thrust trap-deadlift rdl sumo-deadlift deadlift stiff-deadlift good-morning',
        extra: 'glute-bridge'
      },
      accessory: {
        db: 'kb-deadlift b-stance-rdl sl-db-thrust sl-rdl hip-airplane',
        gym: 'back-ext ball-curl b-stance-bar-rdl sl-thrust-bench sl-cable-rdl nordic'
      }
    },
    lunge: {
      compound: {
        db: 'db-step-up ffe-split db-reverse-lunge db-lateral-lunge db-walking-lunge db-bulgarian',
        gym: 'smith-reverse-lunge bar-step-up sl-hack bar-walking-lunge bar-bulgarian',
        extra: 'split-squat'
      },
      accessory: {
        db: 'box-step-over slider-lunge curtsy deficit-lunge tempo-bulgarian skater-squat',
        gym: 'step-down slider-lunge cable-curtsy atg-split pistol'
      }
    },
    vpush: {
      compound: {
        db: 'seated-db-press hk-db-press standing-db-press sa-db-press db-z-press',
        gym: 'landmine-press sa-landmine-press seated-bar-press strict-press push-press'
      },
      accessory: {
        db: 'hk-sa-db-press tk-db-press arnold-press sa-z-press bottoms-up-press',
        gym: 'hk-landmine-press hk-cable-press tk-landmine-press pike-push-up hspu'
      }
    },
    hpush: {
      compound: {
        db: 'db-floor-press flat-db-press incline-db-press sa-db-bench weighted-push-up',
        gym: 'smith-bench low-landmine bench-press incline-bench close-grip-bench dips',
        extra: 'incline-push-up push-up'
      },
      accessory: {
        db: 'svend sa-floor-press alt-db-bench deficit-push-up archer-push-up',
        gym: 'trx-press sa-cable-press decline-push-up push-up-row archer-feet-up',
        extra: 'incline-push-up'
      }
    },
    vpull: {
      compound: {
        db: 'band-pulldown neutral-pull-up chin-up pull-up',
        gym: 'lat-pulldown neutral-pull-up chin-up pull-up weighted-pull-up',
        extra: 'assisted-pull-up'
      },
      accessory: {
        db: 'sa-band-pulldown scap-pull-up band-pull-up ecc-chin-up',
        gym: 'hk-cable-pulldown sa-lat-pulldown scap-pull-up tempo-pull-up archer-pull-up'
      }
    },
    hpull: {
      compound: {
        db: 'chest-db-row sa-db-row bent-db-row inverted-row',
        gym: 'chest-row-machine seated-row landmine-row t-bar-row inverted-row barbell-row pendlay-row'
      },
      accessory: {
        db: 'kneel-db-row bench-row-3pt bird-dog-row plank-row renegade-row',
        gym: 'hk-cable-row sa-cable-row meadows-row bird-dog-cable-row feet-up-row'
      }
    },
    rot: {
      compound: {
        db: 'russian-twist db-rotation db-woodchop db-haybaler db-punch',
        gym: 'cable-rotation cable-woodchop cable-lift landmine-180 rot-slam wall-throw',
        extra: 'hip-dips'
      },
      accessory: {
        db: 'hk-db-rotation tk-db-rotation db-chop side-plank-reach',
        gym: 'band-rotation hk-cable-chop tk-cable-chop lying-landmine'
      }
    },
    anti: {
      compound: {
        db: 'band-pallof sa-farmer suitcase plank-tap sa-overhead-carry renegade-row',
        gym: 'pallof-press sa-cable-row sa-landmine-anti bird-dog-cable-row renegade-row',
        extra: 'overhead-march side-plank'
      },
      accessory: {
        db: 'bird-dog hk-band-pallof pallof-hold dead-bug body-saw',
        gym: 'hk-pallof tk-pallof cable-dead-bug loaded-side-plank stir-the-pot'
      }
    },
    carry: {
      compound: {
        db: 'farmer bear-hug db-suitcase db-rack-carry kb-rack-walk waiter mixed-carry kb-bottoms-walk',
        gym: 'sled-push sled-drag trap-carry plate-pinch sandbag-carry kb-rack-heavy zercher-carry yoke'
      }
    }
  };

  const LEVELS_OF = {
    squat: {
      compound: 'leg-press goblet-squat db-box-squat | heels-goblet db-sumo-squat belt-squat hack-squat | box-squat db-front-rack-squat ssb-squat | back-squat front-squat | zercher-squat',
      accessory: 'tempo-goblet | goblet-15 paused-heels-goblet | b-stance-goblet smith-b-stance | pause-back-squat tempo-back-squat goblet-cossack | squat-15 pin-squat ffe-front-squat' },
    hinge: {
      compound: 'db-hip-thrust pull-through db-sumo-deadlift glute-bridge | hip-thrust db-rdl db-deadlift | rdl trap-deadlift | deadlift sumo-deadlift kb-swing | stiff-deadlift good-morning',
      accessory: 'kb-deadlift back-ext | b-stance-rdl sl-db-thrust sl-thrust-bench | ball-curl b-stance-bar-rdl | sl-rdl sl-cable-rdl | nordic hip-airplane' },
    lunge: {
      compound: 'db-step-up | db-reverse-lunge split-squat ffe-split smith-reverse-lunge | db-walking-lunge db-lateral-lunge bar-step-up | db-bulgarian sl-hack bar-walking-lunge | bar-bulgarian',
      accessory: 'box-step-over | curtsy slider-lunge step-down | deficit-lunge cable-curtsy | atg-split tempo-bulgarian | skater-squat pistol' },
    vpush: {
      compound: 'seated-db-press landmine-press | hk-db-press sa-landmine-press | standing-db-press sa-db-press seated-bar-press | strict-press push-press | db-z-press',
      accessory: 'hk-sa-db-press hk-landmine-press | tk-db-press hk-cable-press | arnold-press tk-landmine-press | sa-z-press bottoms-up-press pike-push-up | hspu' },
    hpush: {
      compound: 'flat-db-press db-floor-press smith-bench incline-push-up | incline-db-press low-landmine | bench-press sa-db-bench | incline-bench close-grip-bench push-up | dips weighted-push-up',
      accessory: 'trx-press svend incline-push-up | sa-cable-press sa-floor-press | alt-db-bench | decline-push-up deficit-push-up push-up-row | archer-push-up archer-feet-up' },
    vpull: {
      compound: 'lat-pulldown band-pulldown | | assisted-pull-up | chin-up neutral-pull-up | pull-up weighted-pull-up',
      accessory: 'hk-cable-pulldown sa-band-pulldown | sa-lat-pulldown scap-pull-up | band-pull-up ecc-chin-up | tempo-pull-up | archer-pull-up' },
    hpull: {
      compound: 'sa-db-row seated-row chest-row-machine chest-db-row | bent-db-row | t-bar-row landmine-row inverted-row | barbell-row | pendlay-row',
      accessory: 'bench-row-3pt kneel-db-row hk-cable-row | sa-cable-row | bird-dog-row bird-dog-cable-row meadows-row | feet-up-row plank-row | renegade-row' },
    rot: {
      compound: 'cable-rotation db-rotation russian-twist | cable-woodchop cable-lift db-woodchop hip-dips | landmine-180 db-haybaler rot-slam wall-throw | db-punch |',
      accessory: 'hk-db-rotation band-rotation | hk-cable-chop tk-db-rotation db-chop | tk-cable-chop side-plank-reach | lying-landmine |' },
    anti: {
      compound: 'pallof-press band-pallof overhead-march | suitcase sa-farmer side-plank | plank-tap sa-cable-row sa-overhead-carry | sa-landmine-anti bird-dog-cable-row | renegade-row',
      accessory: 'bird-dog hk-pallof hk-band-pallof | dead-bug tk-pallof pallof-hold | cable-dead-bug loaded-side-plank | body-saw | stir-the-pot' },
    carry: {
      compound: 'farmer trap-carry sled-push sled-drag | db-suitcase bear-hug plate-pinch | db-rack-carry kb-rack-walk sandbag-carry | waiter kb-rack-heavy zercher-carry | mixed-carry kb-bottoms-walk yoke' }
  };

  /* Weight that earns the next level. Anything not listed needs about 50% more than its starting weight. */
  const TARGETS = {
    'leg-press': 60, 'goblet-squat': 12, 'back-squat': 35, 'tempo-goblet': 12, 'hip-thrust': 40, 'rdl': 40, 'kb-deadlift': 20,
    'db-step-up': 5, 'db-reverse-lunge': 8, 'split-squat': 6, 'box-step-over': 5, 'landmine-press': 5, 'standing-db-press': 8,
    'seated-bar-press': 25, 'strict-press': 25, 'hk-sa-db-press': 6, 'bottoms-up-press': 8, 'flat-db-press': 10, 'incline-db-press': 10,
    'sa-db-bench': 12, 'alt-db-bench': 10, 'lat-pulldown': 30, 'assisted-pull-up': 10, 'hk-cable-pulldown': 15, 'sa-db-row': 10, 'bent-db-row': 10,
    'bench-row-3pt': 8, 'hk-cable-row': 15, 'cable-woodchop': 20, 'pallof-press': 20, 'hk-pallof': 20, 'tk-pallof': 20,
    'farmer': 12, 'kb-rack-walk': 12, 'kb-rack-heavy': 16
  };
  /* Bodyweight moves where 3 extra reps per set would be too much to ask */
  const REPS = { 'neutral-pull-up': 8, 'chin-up': 8, 'ecc-chin-up': 8, 'tempo-pull-up': 8, 'pistol': 8 };

  /* Weekly layouts from the guide. * marks the two compounds. */
  const TEMPLATES = {
    2: ['squat* hpull* hinge vpush anti carry', 'hinge* hpush* lunge hpull rot carry'],
    3: ['squat* vpull* hinge hpush rot carry', 'hinge* vpush* lunge hpull anti rot', 'lunge* hpull* hinge vpull rot carry'],
    4: ['squat* vpull* hinge vpush anti carry', 'hpush* hinge* lunge hpull rot anti', 'lunge* hpull* squat hpush rot carry', 'vpush* hinge* vpull hpull carry']
  };

  const ROLES = {
    compound: { name: 'Compound', sets: 3, lo: 8, hi: 10, rest: 120, need: 1 },
    accessory: { name: 'Accessory', sets: 2, lo: 10, hi: 12, rest: 60, need: 2 },
    core: { name: 'Core', sets: 2, lo: 10, hi: 12, rest: 60, need: 1 },
    carry: { name: 'Carry', sets: 2, lo: 30, hi: 45, rest: 60, need: 1 }
  };

  /* Form cues shared by a movement. The exercise's own tip is shown first. */
  const CUES = {
    squat: ['Whole foot on the floor, knees follow your toes.', 'Breathe in and brace before you go down.'],
    hinge: ['Push your hips back like closing a car door.', 'Keep your back flat from start to finish.'],
    lunge: ['Front foot flat, knee in line with your toes.', 'Stay tall and lower with control.'],
    vpush: ['Ribs down, glutes tight.', 'Finish with your arm beside your ear.'],
    hpush: ['Elbows about 45° from your body.', 'Lower with control, then press.'],
    vpull: ['Start by pulling your shoulders down.', 'Let your arms go straight between reps.'],
    hpull: ['Lead with your elbow, not your hand.', 'Pause for a moment when the weight is close.'],
    rot: ['Turn from your ribs and hips, not your lower back.', 'Control the way back.'],
    anti: ['Brace as if someone is about to poke your belly.', 'Slow and steady. Moving less is the goal.'],
    carry: ['Stand tall, eyes ahead.', 'Stop when your grip or posture starts to go.']
  };
  const MUSCLES = {
    squat: 'Quads, glutes, core', hinge: 'Glutes, hamstrings, lower back', lunge: 'Quads, glutes, adductors',
    vpush: 'Shoulders, triceps, core', hpush: 'Chest, shoulders, triceps', vpull: 'Lats, biceps, rear delts',
    hpull: 'Mid-back, lats, rear delts', rot: 'Obliques, deep core, hips', anti: 'Deep core, obliques, glutes', carry: 'Grip, core, posterior chain'
  };

  // Turn the strings above into lists
  for (const p in LISTS) for (const k in LISTS[p]) for (const s in LISTS[p][k])
    LISTS[p][k][s] = LISTS[p][k][s].replace(/\|/g, ' ').trim().split(/\s+/).filter(Boolean);
  for (const p in LEVELS_OF) for (const k in LEVELS_OF[p]) LEVELS_OF[p][k] = LEVELS_OF[p][k].split('|').map(x => x.trim().split(/\s+/).filter(Boolean));

  root.DATA = { PATTERNS, GROUPS, LEVELS, STARTS, EQUIP, LOADS, EX, LISTS, LEVELS_OF, TARGETS, REPS, TEMPLATES, ROLES, CUES, MUSCLES };
})(typeof window !== 'undefined' ? window : globalThis);
