/*
 * app.js — Application logic for Italiano per Viaggiare.
 * Vanilla JS, no dependencies. Loaded after data.js.
 *
 * Sections:
 *   1. Data prep      — flatten phrases, assign stable ids
 *   2. Storage        — progress saved to localStorage
 *   3. Speech         — text-to-speech for Italian pronunciation
 *   4. Router         — hash-based view switching
 *   5. Views          — home, phrasebook, flashcards, quiz, pronunciation
 *   6. Boot
 */

'use strict';

/* ------------------------------------------------------------------ *
 * 1. DATA PREP
 * ------------------------------------------------------------------ */

// Flatten every phrase into one list with a stable id (category + index).
const ALL_PHRASES = [];
PHRASE_DATA.categories.forEach((cat) => {
  cat.phrases.forEach((p, i) => {
    ALL_PHRASES.push({
      id: `${cat.id}-${i}`,
      categoryId: cat.id,
      categoryName: cat.name,
      categoryIcon: cat.icon,
      ...p,
    });
  });
});

const phraseById = (id) => ALL_PHRASES.find((p) => p.id === id);

/* ------------------------------------------------------------------ *
 * 2. STORAGE — progress lives in localStorage so it survives reloads.
 * ------------------------------------------------------------------ */

const STORE_KEY = 'italiano_progress_v1';

const defaultProgress = () => ({
  learned: {},        // { phraseId: true }
  quizBest: 0,        // best quiz score (%)
  quizTaken: 0,       // number of quizzes completed
  streak: 0,          // consecutive days opened
  lastVisit: null,    // ISO date string (YYYY-MM-DD)
});

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaultProgress();
    return Object.assign(defaultProgress(), JSON.parse(raw));
  } catch (e) {
    return defaultProgress();
  }
}

function saveProgress() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(progress));
  } catch (e) {
    /* storage may be unavailable (private mode) — fail quietly */
  }
}

let progress = loadProgress();

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

// Update the day-streak counter based on the last visit.
function updateStreak() {
  const today = todayStr();
  if (progress.lastVisit === today) return; // already counted today

  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (progress.lastVisit === yesterday) {
    progress.streak += 1;
  } else {
    progress.streak = 1; // reset (first visit or a gap)
  }
  progress.lastVisit = today;
  saveProgress();
}

const learnedCount = () => Object.keys(progress.learned).filter((k) => progress.learned[k]).length;

function toggleLearned(id) {
  if (progress.learned[id]) {
    delete progress.learned[id];
  } else {
    progress.learned[id] = true;
  }
  saveProgress();
}

/* ------------------------------------------------------------------ *
 * 3. SPEECH — browser text-to-speech, tuned for Italian.
 * ------------------------------------------------------------------ */

const Speech = (() => {
  const supported = 'speechSynthesis' in window;
  let italianVoice = null;

  function refreshVoice() {
    if (!supported) return;
    const voices = window.speechSynthesis.getVoices();
    // Prefer a true it-IT voice; fall back to anything tagged Italian.
    italianVoice =
      voices.find((v) => v.lang === 'it-IT') ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('it')) ||
      null;
  }

  if (supported) {
    refreshVoice();
    window.speechSynthesis.onvoiceschanged = refreshVoice;
  }

  function speak(text) {
    if (!supported) {
      flashToast('Audio isn’t supported in this browser — try Chrome, Edge, or Safari.');
      return;
    }
    window.speechSynthesis.cancel(); // stop anything already playing
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'it-IT';
    u.rate = 0.9; // a touch slower, easier to imitate
    if (italianVoice) u.voice = italianVoice;
    window.speechSynthesis.speak(u);
  }

  return { speak, supported };
})();

/* ------------------------------------------------------------------ *
 * Small UI helpers
 * ------------------------------------------------------------------ */

const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, attrs = {}, ...kids) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k === 'html') node.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (v !== null && v !== undefined && v !== false) {
      node.setAttribute(k, v);
    }
  }
  kids.flat().forEach((kid) => {
    if (kid === null || kid === undefined || kid === false) return;
    node.appendChild(typeof kid === 'string' ? document.createTextNode(kid) : kid);
  });
  return node;
};

let toastTimer = null;
function flashToast(msg) {
  let t = $('#toast');
  if (!t) {
    t = el('div', { id: 'toast', class: 'toast' });
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

// A reusable "play audio" button for any Italian text.
function speakButton(text, label = 'Listen') {
  return el(
    'button',
    {
      class: 'speak-btn',
      'aria-label': `Listen to "${text}"`,
      title: 'Hear it in Italian',
      onClick: (e) => {
        e.stopPropagation();
        Speech.speak(text);
        const b = e.currentTarget;
        b.classList.add('playing');
        setTimeout(() => b.classList.remove('playing'), 600);
      },
    },
    el('span', { class: 'speak-icon', 'aria-hidden': 'true' }, '🔊'),
    label ? el('span', { class: 'speak-label' }, label) : null
  );
}

const shuffle = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/* ------------------------------------------------------------------ *
 * 4. ROUTER
 * ------------------------------------------------------------------ */

const ROUTES = {
  home: { label: 'Home', icon: '🏠', render: renderHome },
  phrasebook: { label: 'Phrasebook', icon: '📖', render: renderPhrasebook },
  flashcards: { label: 'Flashcards', icon: '🃏', render: renderFlashcards },
  quiz: { label: 'Quiz', icon: '🎯', render: renderQuiz },
  pronounce: { label: 'Pronounce', icon: '🗣️', render: renderPronunciation },
};

function currentRoute() {
  const hash = location.hash.replace('#', '');
  return ROUTES[hash] ? hash : 'home';
}

function navigate(route) {
  if (location.hash === `#${route}`) renderRoute();
  else location.hash = `#${route}`;
}

function renderRoute() {
  const route = currentRoute();
  const main = $('#view');
  main.innerHTML = '';
  main.scrollTop = 0;
  window.scrollTo(0, 0);
  ROUTES[route].render(main);
  // Update active state on both nav bars.
  document.querySelectorAll('[data-route]').forEach((b) => {
    b.classList.toggle('active', b.dataset.route === route);
  });
}

/* ------------------------------------------------------------------ *
 * 5a. VIEW — HOME / DASHBOARD
 * ------------------------------------------------------------------ */

function phraseOfTheDay() {
  // Deterministic pick based on the date, so it's stable all day.
  const seed = Number(todayStr().replace(/-/g, ''));
  return ALL_PHRASES[seed % ALL_PHRASES.length];
}

function statCard(value, label, icon) {
  return el('div', { class: 'stat' },
    el('div', { class: 'stat-icon', 'aria-hidden': 'true' }, icon),
    el('div', { class: 'stat-value' }, String(value)),
    el('div', { class: 'stat-label' }, label)
  );
}

function renderHome(root) {
  const total = ALL_PHRASES.length;
  const learned = learnedCount();
  const pct = Math.round((learned / total) * 100);
  const potd = phraseOfTheDay();

  root.appendChild(
    el('section', { class: 'hero' },
      el('div', { class: 'hero-flag', 'aria-hidden': 'true' }, '🇮🇹'),
      el('h1', { class: 'hero-title' }, 'Buongiorno!'),
      el('p', { class: 'hero-sub' },
        'Your pocket guide to speaking Italian on your trip. Tap ',
        el('span', { class: 'inline-speak', 'aria-hidden': 'true' }, '🔊'),
        ' anywhere to hear how a phrase really sounds.'
      )
    )
  );

  // Progress + stats
  root.appendChild(
    el('section', { class: 'card progress-card' },
      el('div', { class: 'progress-head' },
        el('h2', {}, 'Your progress'),
        el('span', { class: 'progress-pct' }, `${pct}%`)
      ),
      el('div', { class: 'bar' }, el('div', { class: 'bar-fill', style: `width:${pct}%` })),
      el('div', { class: 'stats' },
        statCard(`${learned}/${total}`, 'Phrases learned', '✅'),
        statCard(progress.streak || 0, progress.streak === 1 ? 'Day streak' : 'Day streak', '🔥'),
        statCard(progress.quizBest ? `${progress.quizBest}%` : '—', 'Best quiz', '🎯')
      )
    )
  );

  // Phrase of the day
  root.appendChild(
    el('section', { class: 'card potd' },
      el('div', { class: 'potd-tag' }, '✨ Phrase of the day'),
      el('div', { class: 'potd-it' }, potd.it),
      el('div', { class: 'potd-phon' }, potd.phon),
      el('div', { class: 'potd-en' }, potd.en),
      el('div', { class: 'potd-actions' },
        speakButton(potd.it, 'Listen'),
        el('span', { class: 'potd-cat' }, `${potd.categoryIcon} ${potd.categoryName}`)
      )
    )
  );

  // Quick links into each mode
  const tiles = [
    { route: 'phrasebook', icon: '📖', title: 'Phrasebook', text: `${total} travel phrases by situation` },
    { route: 'flashcards', icon: '🃏', title: 'Flashcards', text: 'Flip & test your memory' },
    { route: 'quiz', icon: '🎯', title: 'Quiz', text: 'Check what’s sticking' },
    { route: 'pronounce', icon: '🗣️', title: 'Pronunciation', text: 'Read any word aloud' },
  ];
  root.appendChild(
    el('section', { class: 'tiles' },
      ...tiles.map((t) =>
        el('button', { class: 'tile', onClick: () => navigate(t.route) },
          el('span', { class: 'tile-icon', 'aria-hidden': 'true' }, t.icon),
          el('span', { class: 'tile-title' }, t.title),
          el('span', { class: 'tile-text' }, t.text)
        )
      )
    )
  );

  root.appendChild(
    el('section', { class: 'tip' },
      el('strong', {}, '💡 Tip: '),
      'Start with the ',
      el('em', {}, 'Essentials'),
      ' and ',
      el('em', {}, 'Greetings'),
      ' categories. Just "Buongiorno", "Grazie", and "Per favore" will already make locals smile.'
    )
  );
}

/* ------------------------------------------------------------------ *
 * 5b. VIEW — PHRASEBOOK
 * ------------------------------------------------------------------ */

const phrasebookState = { search: '', category: 'all' };

function renderPhrasebook(root) {
  root.appendChild(el('h1', { class: 'view-title' }, '📖 Phrasebook'));
  root.appendChild(
    el('p', { class: 'view-intro' },
      'Browse by situation, search for anything, and tap ',
      el('span', { 'aria-hidden': 'true' }, '🔊'),
      ' to hear it. Mark phrases as learned to track your progress.'
    )
  );

  // Search box
  const searchInput = el('input', {
    type: 'search',
    class: 'search',
    placeholder: 'Search English or Italian…',
    value: phrasebookState.search,
    'aria-label': 'Search phrases',
  });
  searchInput.addEventListener('input', () => {
    phrasebookState.search = searchInput.value;
    drawList();
  });
  root.appendChild(el('div', { class: 'search-wrap' }, searchInput));

  // Category chips
  const chipRow = el('div', { class: 'chips' });
  const chip = (id, label) =>
    el('button', {
      class: 'chip' + (phrasebookState.category === id ? ' active' : ''),
      onClick: (e) => {
        phrasebookState.category = id;
        chipRow.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
        e.currentTarget.classList.add('active');
        drawList();
      },
    }, label);
  chipRow.appendChild(chip('all', '🌍 All'));
  PHRASE_DATA.categories.forEach((c) => chipRow.appendChild(chip(c.id, `${c.icon} ${c.name}`)));
  root.appendChild(chipRow);

  const listWrap = el('div', { class: 'phrase-list' });
  root.appendChild(listWrap);

  function drawList() {
    const q = phrasebookState.search.trim().toLowerCase();
    let items = ALL_PHRASES;
    if (phrasebookState.category !== 'all') {
      items = items.filter((p) => p.categoryId === phrasebookState.category);
    }
    if (q) {
      items = items.filter(
        (p) =>
          p.it.toLowerCase().includes(q) ||
          p.en.toLowerCase().includes(q) ||
          p.phon.toLowerCase().includes(q)
      );
    }

    listWrap.innerHTML = '';

    if (!items.length) {
      listWrap.appendChild(el('div', { class: 'empty' }, '🔍 No phrases match — try another word.'));
      return;
    }

    // Group by category for a clean, scannable layout.
    const groups = {};
    items.forEach((p) => (groups[p.categoryId] = groups[p.categoryId] || []).push(p));

    PHRASE_DATA.categories.forEach((cat) => {
      const group = groups[cat.id];
      if (!group) return;
      listWrap.appendChild(el('h2', { class: 'group-head' }, `${cat.icon} ${cat.name}`));
      group.forEach((p) => listWrap.appendChild(phraseRow(p)));
    });
  }

  function phraseRow(p) {
    const isLearned = !!progress.learned[p.id];
    const row = el('div', { class: 'phrase' + (isLearned ? ' learned' : '') },
      el('div', { class: 'phrase-main' },
        el('div', { class: 'phrase-it' }, p.it),
        el('div', { class: 'phrase-phon' }, p.phon),
        el('div', { class: 'phrase-en' }, p.en)
      ),
      el('div', { class: 'phrase-actions' },
        speakButton(p.it, ''),
        el('button', {
          class: 'learn-btn' + (isLearned ? ' on' : ''),
          title: isLearned ? 'Learned — tap to unmark' : 'Mark as learned',
          'aria-label': isLearned ? 'Mark as not learned' : 'Mark as learned',
          onClick: (e) => {
            toggleLearned(p.id);
            const on = !!progress.learned[p.id];
            row.classList.toggle('learned', on);
            e.currentTarget.classList.toggle('on', on);
            e.currentTarget.title = on ? 'Learned — tap to unmark' : 'Mark as learned';
          },
        }, isLearned ? '✓ Learned' : 'Learn')
      )
    );
    return row;
  }

  drawList();
}

/* ------------------------------------------------------------------ *
 * 5c. VIEW — FLASHCARDS
 * ------------------------------------------------------------------ */

const flashState = { category: 'all', deck: [], index: 0, flipped: false, known: 0 };

function buildDeck() {
  let pool = ALL_PHRASES;
  if (flashState.category !== 'all') {
    pool = pool.filter((p) => p.categoryId === flashState.category);
  }
  flashState.deck = shuffle(pool);
  flashState.index = 0;
  flashState.flipped = false;
  flashState.known = 0;
}

function renderFlashcards(root) {
  root.appendChild(el('h1', { class: 'view-title' }, '🃏 Flashcards'));

  // Category selector
  const select = el('select', { class: 'select', 'aria-label': 'Choose a category' },
    el('option', { value: 'all' }, '🌍 All categories'),
    ...PHRASE_DATA.categories.map((c) => el('option', { value: c.id }, `${c.icon} ${c.name}`))
  );
  select.value = flashState.category;
  select.addEventListener('change', () => {
    flashState.category = select.value;
    buildDeck();
    draw();
  });

  root.appendChild(el('div', { class: 'flash-controls' },
    el('label', { class: 'select-label' }, 'Deck:'), select
  ));

  const stage = el('div', { class: 'flash-stage' });
  root.appendChild(stage);

  if (!flashState.deck.length) buildDeck();

  function draw() {
    stage.innerHTML = '';

    if (flashState.index >= flashState.deck.length) {
      stage.appendChild(
        el('div', { class: 'flash-done card' },
          el('div', { class: 'flash-done-icon' }, '🎉'),
          el('h2', {}, 'Deck complete!'),
          el('p', {}, `You felt confident on ${flashState.known} of ${flashState.deck.length} cards.`),
          el('button', { class: 'btn primary', onClick: () => { buildDeck(); draw(); } }, '🔁 Shuffle & go again')
        )
      );
      return;
    }

    const card = flashState.deck[flashState.index];
    const progressText = `Card ${flashState.index + 1} of ${flashState.deck.length}`;

    stage.appendChild(el('div', { class: 'flash-progress' }, progressText));

    const cardEl = el('div', {
      class: 'flashcard' + (flashState.flipped ? ' flipped' : ''),
      role: 'button',
      tabindex: '0',
      'aria-label': 'Flashcard, click to flip',
      onClick: () => { flashState.flipped = !flashState.flipped; cardEl.classList.toggle('flipped'); },
      onKeydown: (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          flashState.flipped = !flashState.flipped;
          cardEl.classList.toggle('flipped');
        }
      },
    },
      el('div', { class: 'flash-inner' },
        // Front: Italian
        el('div', { class: 'flash-face flash-front' },
          el('div', { class: 'flash-cat' }, `${card.categoryIcon} ${card.categoryName}`),
          el('div', { class: 'flash-it' }, card.it),
          speakButton(card.it, 'Listen'),
          el('div', { class: 'flash-hint' }, 'Tap to reveal meaning')
        ),
        // Back: English + phonetics
        el('div', { class: 'flash-face flash-back' },
          el('div', { class: 'flash-en' }, card.en),
          el('div', { class: 'flash-phon' }, card.phon),
          speakButton(card.it, 'Listen again'),
          el('div', { class: 'flash-hint' }, 'How did you do?')
        )
      )
    );
    stage.appendChild(cardEl);

    function advance(wasKnown) {
      if (wasKnown) {
        flashState.known += 1;
        progress.learned[card.id] = true; // confident cards count as learned
        saveProgress();
      }
      flashState.index += 1;
      flashState.flipped = false;
      draw();
    }

    stage.appendChild(
      el('div', { class: 'flash-buttons' },
        el('button', { class: 'btn ghost', onClick: () => advance(false) }, '↻ Review again'),
        el('button', { class: 'btn primary', onClick: () => advance(true) }, '✓ Got it')
      )
    );
  }

  draw();
}

/* ------------------------------------------------------------------ *
 * 5d. VIEW — QUIZ
 * ------------------------------------------------------------------ */

const quizState = { questions: [], index: 0, score: 0, answered: false };

function buildQuiz(num = 10) {
  const pool = shuffle(ALL_PHRASES);
  const picks = pool.slice(0, Math.min(num, pool.length));
  quizState.questions = picks.map((p) => {
    // Randomly ask IT→EN or EN→IT.
    const dir = Math.random() < 0.5 ? 'it2en' : 'en2it';
    const promptText = dir === 'it2en' ? p.it : p.en;
    const correct = dir === 'it2en' ? p.en : p.it;
    const answerField = dir === 'it2en' ? 'en' : 'it';

    // Three distractors from other phrases.
    const distractors = shuffle(ALL_PHRASES.filter((x) => x.id !== p.id))
      .slice(0, 3)
      .map((x) => x[answerField]);

    return {
      phrase: p,
      dir,
      promptText,
      correct,
      options: shuffle([correct, ...distractors]),
      speakText: dir === 'it2en' ? p.it : null, // can hear the Italian prompt
    };
  });
  quizState.index = 0;
  quizState.score = 0;
  quizState.answered = false;
}

function renderQuiz(root) {
  root.appendChild(el('h1', { class: 'view-title' }, '🎯 Quiz'));

  if (!quizState.questions.length) {
    // Intro screen
    root.appendChild(
      el('div', { class: 'card quiz-intro' },
        el('p', {}, 'Ten quick questions, mixing Italian → English and English → Italian. Some let you listen first.'),
        progress.quizBest
          ? el('p', { class: 'quiz-best' }, `🏆 Your best score: ${progress.quizBest}%`)
          : null,
        el('button', { class: 'btn primary big', onClick: () => { buildQuiz(); renderRoute(); } }, '▶ Start quiz')
      )
    );
    return;
  }

  // Finished?
  if (quizState.index >= quizState.questions.length) {
    const total = quizState.questions.length;
    const pct = Math.round((quizState.score / total) * 100);

    // Record stats.
    progress.quizTaken += 1;
    if (pct > progress.quizBest) progress.quizBest = pct;
    saveProgress();

    let msg = 'Keep practicing — you’re getting there!';
    if (pct === 100) msg = 'Perfetto! Flawless. 🇮🇹';
    else if (pct >= 80) msg = 'Bravissimo! You’re nearly fluent for the trip.';
    else if (pct >= 50) msg = 'Bene! Solid progress.';

    root.appendChild(
      el('div', { class: 'card quiz-result' },
        el('div', { class: 'quiz-score-ring', style: `--pct:${pct}` },
          el('div', { class: 'quiz-score-num' }, `${pct}%`)
        ),
        el('h2', {}, `${quizState.score} / ${total} correct`),
        el('p', {}, msg),
        el('div', { class: 'quiz-result-actions' },
          el('button', { class: 'btn primary', onClick: () => { buildQuiz(); renderRoute(); } }, '🔁 New quiz'),
          el('button', { class: 'btn ghost', onClick: () => { quizState.questions = []; navigate('home'); } }, '🏠 Home')
        )
      )
    );
    return;
  }

  // Active question
  const q = quizState.questions[quizState.index];
  const total = quizState.questions.length;

  root.appendChild(
    el('div', { class: 'quiz-topbar' },
      el('span', {}, `Question ${quizState.index + 1} / ${total}`),
      el('span', {}, `Score: ${quizState.score}`)
    )
  );
  root.appendChild(
    el('div', { class: 'bar quiz-bar' },
      el('div', { class: 'bar-fill', style: `width:${(quizState.index / total) * 100}%` })
    )
  );

  const directionLabel = q.dir === 'it2en'
    ? 'What does this mean in English?'
    : 'How do you say this in Italian?';

  const card = el('div', { class: 'card quiz-card' },
    el('div', { class: 'quiz-direction' }, directionLabel),
    el('div', { class: 'quiz-prompt' },
      el('span', {}, q.promptText),
      q.speakText ? speakButton(q.speakText, '') : null
    )
  );

  const optionsWrap = el('div', { class: 'quiz-options' });
  q.options.forEach((opt) => {
    const btn = el('button', {
      class: 'quiz-option',
      onClick: () => {
        if (quizState.answered) return;
        quizState.answered = true;
        const correct = opt === q.correct;
        if (correct) quizState.score += 1;

        // Reveal correctness on all buttons.
        optionsWrap.querySelectorAll('.quiz-option').forEach((b) => {
          b.classList.add('locked');
          if (b.textContent === q.correct) b.classList.add('correct');
        });
        if (!correct) btn.classList.add('wrong');

        // If it was an Italian answer, play it so they learn the sound.
        if (q.dir === 'en2it') Speech.speak(q.correct);

        nextBtn.classList.add('show');
      },
    }, opt);
    optionsWrap.appendChild(btn);
  });
  card.appendChild(optionsWrap);

  const nextBtn = el('button', {
    class: 'btn primary quiz-next',
    onClick: () => { quizState.index += 1; quizState.answered = false; renderRoute(); },
  }, quizState.index + 1 === total ? 'See results →' : 'Next →');
  card.appendChild(nextBtn);

  root.appendChild(card);
}

/* ------------------------------------------------------------------ *
 * 5e. VIEW — PRONUNCIATION GUIDE
 * ------------------------------------------------------------------ */

function renderPronunciation(root) {
  root.appendChild(el('h1', { class: 'view-title' }, '🗣️ Pronunciation Guide'));
  root.appendChild(
    el('p', { class: 'view-intro' },
      'Italian is spelled the way it sounds. Master these dozen patterns and you can read ',
      el('em', {}, 'any'),
      ' Italian word aloud — menus, signs, names. Tap the example to hear it.'
    )
  );

  const grid = el('div', { class: 'rules' });
  PRONUNCIATION_RULES.forEach((r) => {
    grid.appendChild(
      el('div', { class: 'rule card' },
        el('h3', { class: 'rule-title' }, r.title),
        el('p', { class: 'rule-text' }, r.rule),
        el('div', { class: 'rule-example' },
          el('span', { class: 'rule-eg-text' }, r.example),
          speakButton(r.say, '')
        )
      )
    );
  });
  root.appendChild(grid);

  root.appendChild(
    el('section', { class: 'tip' },
      el('strong', {}, '🎤 Practice out loud: '),
      'Listening is half of it — copy each sound back. Italians speak with their whole face, so don’t be shy!'
    )
  );
}

/* ------------------------------------------------------------------ *
 * 6. BOOT
 * ------------------------------------------------------------------ */

function buildNav() {
  const make = (container, withText) => {
    Object.entries(ROUTES).forEach(([route, cfg]) => {
      container.appendChild(
        el('button', {
          class: 'nav-btn',
          'data-route': route,
          onClick: () => navigate(route),
        },
          el('span', { class: 'nav-icon', 'aria-hidden': 'true' }, cfg.icon),
          withText ? el('span', { class: 'nav-label' }, cfg.label) : null
        )
      );
    });
  };
  make($('#top-nav'), true);
  make($('#bottom-nav'), true);
}

function boot() {
  updateStreak();
  buildNav();
  window.addEventListener('hashchange', renderRoute);
  renderRoute();

  if (!Speech.supported) {
    setTimeout(() => flashToast('Heads up: this browser has no speech support, so audio is off.'), 800);
  }
}

document.addEventListener('DOMContentLoaded', boot);
