# 🇮🇹 Italiano per Viaggiare — Learn Travel Italian

A friendly little web app to help you **speak Italian on your trip to Italy**.
It focuses on the practical phrases you'll actually use — ordering food, asking
directions, checking into hotels, shopping, and handling emergencies — and lets
you **hear every phrase spoken aloud** so you can copy the sounds.

No installation, no accounts, no internet required after you've got the files.
It's just HTML, CSS, and JavaScript.

![Made with vanilla JS](https://img.shields.io/badge/built%20with-vanilla%20JS-f7df1e) ![No dependencies](https://img.shields.io/badge/dependencies-none-1a8a4a)

---

## ▶️ How to open it

### Option 1 — Just open the file (easiest)
Double-click **`index.html`**, or drag it into your browser (Chrome, Edge,
Safari, or Firefox). That's it. Audio works immediately.

### Option 2 — Run a tiny local server (recommended)
This guarantees your progress is saved between visits. From this folder:

```bash
# Python (already on most Macs/Linux)
python3 -m http.server 8000
```

Then open **http://localhost:8000** in your browser.

> 💡 Either way the app works fully. The only difference: opening straight from a
> `file://` path can, in some browsers, forget your "learned" marks between
> sessions. The local server avoids that.

### 📱 Use it on your phone in Italy
1. Run the local server (Option 2) on your computer.
2. On your phone's browser, go to **`http://<your-computer-ip>:8000`** while on
   the same Wi-Fi — or simply copy the whole folder onto your phone and open
   `index.html`.
3. In the browser menu choose **"Add to Home Screen"** so it behaves like an app.
   It works offline, so it's perfect for the plane or spots with no signal.

---

## ✨ What's inside

| Mode | What it does |
| --- | --- |
| 🏠 **Home** | Your progress, a day streak, and a fresh **phrase of the day**. |
| 📖 **Phrasebook** | **144 phrases** in 9 real-world categories. Search anything, hear it spoken, and mark phrases as learned. |
| 🃏 **Flashcards** | Flip cards (Italian → meaning), rate yourself, and shuffle decks by topic. |
| 🎯 **Quiz** | 10 mixed questions (Italian↔English) with instant feedback and a score. |
| 🗣️ **Pronunciation** | The 12 rules that let you read *any* Italian word aloud correctly. |

### The 9 phrasebook categories
🆘 Essentials & Survival · 👋 Greetings & Politeness · 🍝 Restaurant & Café ·
🧭 Directions & Transport · 🏨 Hotel & Accommodation · 🛍️ Shopping & Money ·
🚑 Emergencies & Health · 🔢 Numbers & Time · 💬 Small Talk & Kindness

### Nice touches
- 🔊 **Real audio** — uses your browser's Italian text-to-speech voice, slowed
  slightly so it's easy to imitate.
- 📈 **Progress saved** locally (nothing leaves your device).
- 📱 **Mobile-first** design with a bottom tab bar — built to use one-handed.
- ♿ Keyboard-navigable, screen-reader labels, and respects reduced-motion.

---

## 🗂️ Project structure

```
.
├── index.html        # App shell
├── css/
│   └── styles.css    # All styling (Italian-flag-inspired theme)
└── js/
    ├── data.js       # All phrases & pronunciation rules (edit me to add content!)
    └── app.js        # App logic: speech, navigation, the 4 learning modes
```

### Want to add your own phrases?
Open `js/data.js` and add an entry to any category:

```js
{ it: 'Dov’è la spiaggia?', en: 'Where is the beach?', phon: 'doh-VEH lah SPYAH-jah' }
```

`it` = Italian, `en` = English, `phon` = a pronunciation hint
(CAPITALS mark the stressed syllable). Save and reload — that's all.

---

## 🎓 A learning plan for your trip

1. **Today:** Learn the 🆘 Essentials and 👋 Greetings categories. Just
   *Buongiorno*, *Grazie*, *Per favore*, and *Scusi* go a long way.
2. **This week:** One category a day in the Phrasebook, then a Quiz to lock it in.
3. **On the plane:** Flashcards on shuffle.
4. **In Italy:** Keep it on your home screen as a pocket phrasebook. 🍝

*Buon viaggio!* 🇮🇹
