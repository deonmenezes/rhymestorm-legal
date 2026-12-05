/* Rhyme lists below are a small extract of the CMU Pronouncing Dictionary
   (Copyright (C) 1993-2015 Carnegie Mellon University. All rights reserved.), filtered with SCOWL.
   Licence texts: licenses.txt beside this file. Rebuilt from the app's rhymes.txt with the same rules the app judges by. */
const RHYMES = {"light":{"common":["airtight","alight","apartheid","appetite","bite","blight","bright","bullfight","byte","cite","contrite","copyright","delight","despite","downright","dynamite","erudite","excite","expedite","extradite","eyesight","fight","finite","flight","foresight","forthright","fortnight","fright","frostbite","goodnight","graphite","height","hermaphrodite","hindsight","ignite","impolite","incite","indict","insight","invite","kite","knight","megabyte","meteorite","midnight","might","mite","neophyte","outright","overnight","oversight","overwrite","parasite","playwright","plight","polite","quite","recite","reunite","rewrite","right","rite","satellite","sight","site","slight","spite","tight","tonight","trite","twilight","underwrite","unite","upright","uptight","watertight","white","wright","write"],"rare":["acolyte","alright","anthracite","apatite","backbite","bentonite","bight","birthright","calcite","campsite","dogfight","dolomite","electrolyte","exabyte","firefight","fluorite","gigabyte","gunfight","indite","jadeite","kilobyte","leukocyte","lignite","lite","lymphocyte","magnetite","metabolite","nonwhite","onsite","overexcite","overflight","phagocyte","plebiscite","recondite","reignite","shipwright","sleight","snakebite","socialite","soundbite","sprite","stalagmite","suburbanite","terabyte","tripartite","wainwright","website","wheelwright","wight"],"close":["candlelight","daylight","flashlight","floodlight","headlight","highlight","limelight","moonlight","searchlight","skylight","spotlight","starlight","stoplight","sunlight"]},"cake":{"common":["ache","awake","bake","brake","break","daybreak","earthquake","fake","flake","forsake","handshake","headache","heartache","heartbreak","intake","keepsake","lake","make","mistake","namesake","opaque","outbreak","overtake","partake","quake","rake","rattlesnake","shake","snake","snowflake","stake","steak","take","undertake","uptake","wake"],"rare":["backache","beefsteak","bellyache","betake","drake","hake","mandrake","milkshake","muckrake","outtake","remake","retake"],"close":["cheesecake","cupcake","fruitcake","hotcake","pancake","shortcake"]}};

const ROUND_SECONDS = 30, MAX_SECONDS = 45, BONUS_SECONDS = 2, SKIP_PENALTY = 5;
const SEEDS = Object.keys(RHYMES).map((word) => ({
  word,
  common: new Set(RHYMES[word].common),
  rhymes: new Set([...RHYMES[word].common, ...RHYMES[word].rare]),
  close: new Set(RHYMES[word].close),
}));

const normalise = (raw) => raw.trim().toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');

function judge(answer, seed, used) {
  if (!answer) return 'empty';
  if (answer === seed.word) return 'same';
  if (used.has(answer)) return 'used';
  if (seed.close.has(answer)) return 'close';
  return seed.rhymes.has(answer) ? 'rhyme' : 'miss';
}

const MESSAGES = { same: "That's the word itself", used: 'Already used', close: 'Too close to the word', miss: "Doesn't rhyme" };

function points(word, combo, common) {
  return 10 + (word.length >= 6 ? 5 : 0) + (common ? 0 : 5) + Math.min(10, Math.max(0, combo - 1) * 2);
}

function chip(text) {
  const li = document.createElement('li');
  li.textContent = text;
  return li;
}

function setupGame(root) {
  const $ = (sel) => root.querySelector(sel);
  const input = $('#rhyme'), go = $('[data-form] button'), skip = $('[data-skip]');
  const els = { time: $('[data-time]'), score: $('[data-score]'), found: $('[data-found]'), fill: $('[data-fill]'), word: $('[data-word]'), status: $('[data-status]'), chips: $('[data-chips]'), playing: $('[data-playing]'), over: $('[data-over]'), total: $('[data-total]'), recap: $('[data-recap]'), overHead: $('[data-over-head]') };
  let s;

  function reset() {
    s = { phase: 'ready', seedIndex: 0, timeLeft: ROUND_SECONDS, last: 0, score: 0, combo: 0, found: SEEDS.map(() => []), used: SEEDS.map(() => new Set()), visited: new Set([0]) };
    els.chips.replaceChildren();
    els.over.hidden = true;
    els.playing.hidden = false;
    say('The clock starts when you type.', '');
    render();
  }

  function render() {
    const seed = SEEDS[s.seedIndex];
    els.word.textContent = seed.word;
    els.time.textContent = Math.ceil(s.timeLeft);
    els.score.textContent = s.score;
    els.found.textContent = s.found.reduce((n, list) => n + list.length, 0);
    els.fill.style.transform = `scaleX(${Math.min(1, s.timeLeft / ROUND_SECONDS).toFixed(4)})`;
    els.fill.classList.toggle('is-low', s.timeLeft <= 8);
  }

  function say(text, tone) {
    els.status.textContent = text;
    els.status.className = 'game__status' + (tone ? ` is-${tone}` : '');
  }

  function start() {
    s.phase = 'playing';
    s.last = performance.now();
    skip.disabled = false;
    say('Go!', '');
    requestAnimationFrame(tick);
  }

  function tick(now) {
    if (s.phase !== 'playing') return;
    s.timeLeft = Math.max(0, s.timeLeft - (now - s.last) / 1000);
    s.last = now;
    render();
    if (s.timeLeft <= 0) finish();
    else requestAnimationFrame(tick);
  }

  function submit(raw) {
    if (s.phase === 'ready') start();
    if (s.phase !== 'playing') return;
    const seed = SEEDS[s.seedIndex];
    const answer = normalise(raw);
    const verdict = judge(answer, seed, s.used[s.seedIndex]);
    if (verdict === 'empty') return;
    if (verdict !== 'rhyme') {
      s.combo = 0;
      say(MESSAGES[verdict], 'bad');
      return;
    }
    s.combo += 1;
    const gained = points(answer, s.combo, seed.common.has(answer));
    s.score += gained;
    s.timeLeft = Math.min(MAX_SECONDS, s.timeLeft + BONUS_SECONDS);
    s.used[s.seedIndex].add(answer);
    s.found[s.seedIndex].push(answer);
    els.chips.append(chip(answer));
    say(`+${gained} Nice!` + (s.combo > 1 ? ` Combo ×${s.combo}` : ''), 'good');
    render();
  }

  function nextWord() {
    if (s.phase !== 'playing') return;
    s.timeLeft = Math.max(0, s.timeLeft - SKIP_PENALTY);
    s.combo = 0;
    s.seedIndex = (s.seedIndex + 1) % SEEDS.length;
    s.visited.add(s.seedIndex);
    els.chips.replaceChildren(...s.found[s.seedIndex].map(chip));
    say('New word, five seconds gone.', '');
    render();
    if (s.timeLeft <= 0) finish();
    input.focus();
  }

  function finish() {
    s.phase = 'over';
    s.timeLeft = 0;
    render();
    skip.disabled = true;
    els.total.textContent = s.score;
    els.recap.replaceChildren(...[...s.visited].sort().map((i) => recap(SEEDS[i], s.found[i])));
    els.playing.hidden = true;
    els.over.hidden = false;
    els.overHead.focus({ preventScroll: true });
  }

  function recap(seed, found) {
    const box = document.createElement('div');
    box.className = 'recap';
    const head = document.createElement('p');
    head.className = 'recap__word';
    head.textContent = `${seed.word} (${found.length} found)`;
    box.append(head);
    if (found.length) {
      const list = document.createElement('ul');
      list.className = 'chips';
      list.append(...found.map(chip));
      box.append(list);
    }
    const missed = [...seed.common].filter((w) => !found.includes(w)).sort((a, b) => a.length - b.length || a.localeCompare(b)).slice(0, 12);
    const label = document.createElement('p');
    label.className = 'recap__label';
    label.textContent = 'You could also have said';
    const list = document.createElement('ul');
    list.className = 'chips chips--missed';
    list.append(...missed.map(chip));
    box.append(label, list);
    return box;
  }

  root.querySelector('[data-form]').addEventListener('submit', (e) => {
    e.preventDefault();
    submit(input.value);
    input.value = '';
    input.focus();
  });
  input.addEventListener('input', () => { if (s.phase === 'ready' && input.value.trim()) start(); });
  skip.addEventListener('click', nextWord);
  root.querySelector('[data-again]').addEventListener('click', () => { reset(); input.focus(); });

  input.disabled = false;
  go.disabled = false;
  reset();
}

function setupSwitch(root) {
  const tabs = [...root.querySelectorAll('[role="tab"]')];
  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab, false));
    tab.addEventListener('keydown', (e) => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (step) { e.preventDefault(); select(tabs[(i + step + tabs.length) % tabs.length], true); }
      if (e.key === 'Home') { e.preventDefault(); select(tabs[0], true); }
      if (e.key === 'End') { e.preventDefault(); select(tabs[tabs.length - 1], true); }
    });
  });
  select(tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0], false);
}

document.querySelectorAll('[data-game]').forEach(setupGame);
document.querySelectorAll('[data-switch]').forEach(setupSwitch);
