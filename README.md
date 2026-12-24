# PauseGrid

A calm, offline-first, no-backend mobile web game hub built with **React + Vite + TypeScript + PWA** and packaged for Android via **Capacitor** (`com.pausegrid.app`).

## Wave 1 Games

### 1. 5×5 Mini Crossword
- Bundled offline pack of **30 mathematically verified 5×5 puzzles** (`src/data/crosswords.json`, 254 unique words across 7 symmetric layouts)
- Deterministic `YYYYMMDD` daily puzzle rotation + filterable **Archive** selector (Easy / Medium / Hard)
- Fixed custom on-screen **A–Z keyboard** (zero native OS keyboard pop-ups)
- Tap intersection to toggle **Across / Down**, smart auto-advance cursor, pinned clue bar with prev/next arrows
- **Check** (Letter / Word) and **Reveal** (Letter / Word / Clear Grid)
- Automatic progress saving, timer, and `localStorage` daily streaks

### 2. 9×9 Sudoku
- Deterministic `YYYYMMDD` daily generator & unique-solution backtracking solver (`src/lib/sudoku.ts`)
- **Easy** (39–40 clues), **Medium** (31–32 clues), and **Hard** (26 clues) modes
- **Pencil notes** toggle (with auto-clearing of matching peer candidates), full **Undo** history, **Erase**, and **Hint**
- Matching digit + row/col/box peer highlighting and gentle conflict cues
- Per-difficulty best times and `localStorage` daily streaks

## Home Hub
- Daily Challenge progress bar (`0–2 done`), combined streak, and quick Resume/Play state
- Calm Light/Dark theme toggle, subtle Web Audio synthesizer toggle, and Vibration/Capacitor Haptics toggle
- Wave 2 **Coming Soon** slots for **Block Puzzle** and **Bubble Shooter**

## Development

```bash
npm install
npm run dev      # Start local dev server
npm run lint     # Run oxlint
npm run build    # TypeScript check + Vite production PWA build
npx cap sync android
```

## Android Build (GitHub Actions)

Every push to `main` triggers `.github/workflows/android-build.yml`, which builds the web bundle, syncs Capacitor Android (`com.pausegrid.app`), runs `./gradlew assembleDebug`, and uploads `pausegrid-debug-apk` (`app-debug.apk`) as a downloadable artifact.
