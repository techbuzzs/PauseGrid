# PauseGrid

A calm, offline-first, no-backend mobile web game hub built with **React + Vite + TypeScript + PWA** and packaged for Android via **Capacitor** (`com.pausegrid.app`).

- **Live Web App (GitHub Pages):** [https://techbuzzs.github.io/PauseGrid/](https://techbuzzs.github.io/PauseGrid/)
- **Android Debug APK:** Compiled automatically on every push to `main` via GitHub Actions (`pausegrid-debug-apk` artifact)

## Wave 1 — Daily Games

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

## Wave 2 — Relaxed Endless Play

### 3. Block Puzzle
- Calm **8×8** tile-placement puzzle with zero timers or rush
- Smooth pointer **drag-and-drop** (with upward touch offset) **and** tap-to-select/tap-to-place support
- Live snapped preview shadow and row/column **line-clear highlight** before dropping
- Weighted fair 3-piece tray (guarantees at least one playable piece), simultaneous row+column clearing, combo multipliers, and `localStorage` auto-save + best score

### 4. Bubble Shooter
- 60fps DPR-scaled HTML5 **Canvas** hex-grid bubble shooter in PauseGrid's pastel studio palette (adapts to Light & Dark mode)
- Drag-to-aim & release (or tap to shoot) with real-time **wall-bounce dotted aim trajectory** and snap target ring
- **Swap Next** bubble control, match-3+ BFS pop bursts, **floating cluster drops**, progressive levels, shot drop counter, and `localStorage` auto-save + best score

## Development

```bash
npm install
npm run dev      # Start local dev server
npm run lint     # Run oxlint
npm run build    # TypeScript check + Vite production PWA build (/)
VITE_BASE_PATH=/PauseGrid/ npm run build  # GitHub Pages build
npx cap sync android
```
