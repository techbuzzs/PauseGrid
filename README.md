# PauseGrid v4.0

A calm, offline-first, no-backend mobile web game hub built with **React + Vite + TypeScript + PWA** and packaged for Android via **Capacitor** (`com.pausegrid.app`).

- **Live Web App (GitHub Pages):** [https://techbuzzs.github.io/PauseGrid/](https://techbuzzs.github.io/PauseGrid/)
- **Android Debug APK:** Compiled automatically on every push to `main` (`pausegrid-debug-apk` artifact)
- **Android Signed Release (AAB/APK):** Trigger via `v*` tag push or `workflow_dispatch` using `.github/workflows/android-release.yml`

## All 8 Offline Games

### Daily Games (4)
1. **5×5 Mini Crossword** — 30 verified puzzles, deterministic `YYYYMMDD` daily + filterable Archive, custom on-screen A–Z keyboard, full **All Clues** overview drawer, Check/Reveal, and streaks.
2. **9×9 Sudoku** — Deterministic `YYYYMMDD` + **past date switcher**, Easy/Medium/Hard, pencil notes, **Auto-fill candidate notes**, undo, matching highlights, and best times/streaks.
3. **Word Search** — **30 calm themed packs** (180 words) with **Themes Archive**, forgiving pointer drag-to-select (H/V/diagonal, forward/reverse), SVG highlight capsules, Hint, and streaks.
4. **Nonogram (Picross)** — Deterministic daily **5×5 & 10×10** cozy pixel-art logic grids with auto-dimming clues, Fill/Mark X drag-painting, Undo, Hint, and streaks.

### Relaxed Endless Play (4)
5. **Block Puzzle** — Calm **8×8** tile placement with drag-and-drop + tap-to-place, line-clear previews, combo scoring, fair tray generation, and **1-step Undo**.
6. **Bubble Shooter** — 60fps Canvas hex shooter with wall-bounce aim preview, Swap Next, match-3+ pops, floating cluster drops, and toggleable **colorblind-friendly geometric emblems**.
7. **2048 Merge** — **Classic 4×4 & 5×5 Zen** modes with swipe + D-pad + keyboard controls, multi-step Undo, Keep Playing past `2048`, and per-size best scores.
8. **No-Guess Minesweeper** — **8×8 (10 mines) & 8×10 (16 mines)** with guaranteed safe opening flood fill, constraint-propagation logical solver, Dig/Flag toggle, and chord tapping.

## Platform Features
- **Stats & Settings Sheet** — 28-day daily completion **heatmap**, weekly **Streak Freeze**, spoiler-free **Share Today** card, **Export/Import JSON** backup, **Daily Reminder** toggle, bubble shape accessibility toggle, and two-tap local reset.
- **PWA Update Toast** — Gentle *"New version ready — Refresh"* prompt when a new offline build is cached.
- **Android Polish** — Custom **light & dark splash screens**, adaptive sage launcher icons, portrait orientation, and hardware back-button navigation to Home Hub.

## Development

```bash
npm install
npm test         # Run Vitest suite across all 8 engines
npm run lint     # Run oxlint
npm run build    # TypeScript check + Vite production PWA build (/)
VITE_BASE_PATH=/PauseGrid/ npm run build  # GitHub Pages build
npx cap sync android
```
