# PauseGrid

A calm, offline-first, no-backend mobile web game hub built with **React + Vite + TypeScript + PWA** and packaged for Android via **Capacitor** (`com.pausegrid.app`).

- **Live Web App (GitHub Pages):** [https://techbuzzs.github.io/PauseGrid/](https://techbuzzs.github.io/PauseGrid/)
- **Android Debug APK:** Compiled automatically on every push to `main` via GitHub Actions (`pausegrid-debug-apk` artifact)

## Daily Games (Wave 1 & Wave 3)

### 1. 5×5 Mini Crossword
- Bundled offline pack of **30 mathematically verified 5×5 puzzles** (`src/data/crosswords.json`, 254 unique words across 7 symmetric layouts)
- Deterministic `YYYYMMDD` daily puzzle rotation + filterable **Archive** selector (Easy / Medium / Hard)
- Fixed custom on-screen **A–Z keyboard** (zero native OS keyboard pop-ups)
- Tap intersection to toggle **Across / Down**, smart auto-advance cursor, pinned clue bar with prev/next arrows, Check/Reveal Letter & Word, and `localStorage` streaks

### 2. 9×9 Sudoku
- Deterministic `YYYYMMDD` daily generator & unique-solution backtracking solver (`src/lib/sudoku.ts`)
- **Easy** (39–40 clues), **Medium** (31–32 clues), and **Hard** (26 clues) modes
- **Pencil notes** toggle (with auto-clearing of matching peer candidates), full **Undo** history, **Erase**, and **Hint**
- Matching digit + row/col/box peer highlighting and per-difficulty best times/streaks

### 3. Daily Word Search *(Wave 3)*
- Deterministic `YYYYMMDD` **8×8** grid with **14 calm themed packs** (6 words each, browseable anytime)
- Forgiving pointer **drag-to-select** across horizontal, vertical, and diagonal lines (forward or reverse)
- Pastel SVG highlight capsules, live selection preview pill, **Hint** spotlight, timer, and `localStorage` streaks

## Relaxed Endless Play (Wave 2 & Wave 3)

### 4. Block Puzzle
- Calm **8×8** tile-placement puzzle with zero timers or rush
- Pointer **drag-and-drop** (with upward touch offset) **and** tap-to-select/tap-to-place support
- Live snapped preview shadow, row/column line-clear highlight, fair 3-piece tray, combo multipliers, and auto-save + best score

### 5. Bubble Shooter
- 60fps DPR-scaled HTML5 **Canvas** hex-grid bubble shooter adapting to Light & Dark modes
- Drag-to-aim & release (or tap to shoot) with real-time **wall-bounce dotted aim trajectory** and snap target ring
- **Swap Next** bubble control, match-3+ BFS pop bursts, falling floating clusters, progressive levels, and auto-save + best score

### 6. 2048 Merge *(Wave 3)*
- Calm **4×4** sliding number merge with touch **swipe**, tactile **D-pad arrows**, and keyboard support (Arrows / WASD)
- Multi-step **Undo** stack, harmonious Light/Dark tile palette, "Keep Playing" after reaching `2048`, and auto-save + best score

## Development

```bash
npm install
npm run dev      # Start local dev server
npm run lint     # Run oxlint
npm run build    # TypeScript check + Vite production PWA build (/)
VITE_BASE_PATH=/PauseGrid/ npm run build  # GitHub Pages build
npx cap sync android
```
