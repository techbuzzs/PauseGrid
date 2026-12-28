# PauseGrid v5.0

A calm, offline-first, no-backend mobile web game hub built with **React + Vite + TypeScript + PWA** and packaged for Android via **Capacitor** (`com.pausegrid.app`).

- **Live Web App (GitHub Pages):** [https://techbuzzs.github.io/PauseGrid/](https://techbuzzs.github.io/PauseGrid/)
- **Privacy Policy (Offline-first):** [https://techbuzzs.github.io/PauseGrid/privacy.html](https://techbuzzs.github.io/PauseGrid/privacy.html)
- **Android Debug APK:** Compiled automatically on every push to `main` (`pausegrid-debug-apk` artifact)
- **Android Signed Release (AAB/APK):** Trigger via `v*` tag push or `workflow_dispatch` using `.github/workflows/android-release.yml`

## All 17 Offline Games

### Daily Games (6)
1. **5×5 Mini Crossword** — **90 verified puzzles**, deterministic `YYYYMMDD` daily (90-day non-repeating rotation) + filterable Archive, custom on-screen A–Z keyboard, full **All Clues** overview drawer, Check/Reveal, and streaks.
2. **9×9 Sudoku** — Deterministic `YYYYMMDD` + **past date switcher**, Easy/Medium/Hard, pencil notes, **Auto-fill candidate notes**, undo, matching highlights, and best times/streaks.
3. **Word Search** — **30 calm themed packs** (180 words) with **Themes Archive**, forgiving pointer drag-to-select (H/V/diagonal, forward/reverse), SVG highlight capsules, Hint, and streaks.
4. **Nonogram (Picross)** — Deterministic daily **5×5 (20 patterns) & 10×10 (12 patterns)** cozy pixel-art logic grids with auto-dimming clues, Fill/Mark X drag-painting, Undo, Hint, and streaks.
5. **Wordie** — 5-letter daily word puzzle with Practice mode, keyboard feedback, and streaks.
7. **Word Nest** — 7-letter hex hive daily word puzzle with pangram bonus, ranks, and Practice mode.

### Relaxed Endless Play (11)
7. **Block Puzzle** — Calm **8×8** tile placement with drag-and-drop + tap-to-place, line-clear previews, combo scoring, fair tray generation, and **1-step Undo**.
8. **Bubble Shooter** — 60fps Canvas hex shooter with wall-bounce aim preview, Swap Next, match-3+ pops, floating cluster drops, and toggleable **colorblind-friendly geometric emblems**.
9. **2048 Merge** — **Classic 4×4 & 5×5 Zen** modes with smooth directional slide & spring merge motion, swipe + D-pad + keyboard controls, multi-step Undo, Keep Playing past `2048`, and per-size best scores.
10. **No-Guess Minesweeper** — **8×8 (10 mines) & 8×10 (16 mines)** with guaranteed safe opening flood fill, constraint-propagation logical solver, Dig/Flag toggle, and chord tapping.
11. **Memory Match** — **4×4 (8 pairs) & 4×5 (10 pairs)** calm 3D icon flip game with moves, timer, auto-save, and per-size best scores.
12. **Solitaire (Draw-1)** — Calm Klondike Draw-1 deal with tap-to-auto-move, tap-to-select placement, Undo stack, Auto-Finish when all tableau cards are face-up, and score/time/win tracking.
13. **Copter** — Classic hold-to-ascend, release-to-descend helicopter cave flier with undulating walls, pillar obstacles, and distance bests.
14. **Dots & Boxes** — Classic 4×4 and 5×5 grid game with vs AI and local 2-player pass-and-play modes.
15. **Easter Egg** — Calm falling-egg catch game with per-level speed scaling and 3 lives.
16. **Color Sort** — Calm botanical tube-pouring puzzle with Undo, +Tube helper, and colorblind labels.
17. **Ludo** — Warm paper-styled 15×15 board game with vs AI, 2P, and 4P Pass-and-Play.

## Platform Features
- **How to Play Guide Sheet** — Concise `?` help sheet inside every single game (all 17 games).
- **Calm Audio Themes** — Switch between **Soft**, **Wood**, and **Marimba** Web Audio palettes in Stats & Settings.
- **Native Daily Reminders** — Repeating daily notification scheduling on Android via `@capacitor/local-notifications` with a customizable time picker (graceful Web Notification fallback on browser).
- **Stats & Settings Sheet** — 28-day daily completion **heatmap**, weekly **Streak Freeze**, spoiler-free **Share Today** card, **Export/Import JSON** backup, bubble shape accessibility toggle, stats for all 17 games, and two-tap local reset.
- **PWA Update Toast** — Gentle *"New version ready — Refresh"* prompt when a new offline build is cached.
- **Android Polish** — Custom **light & dark splash screens**, adaptive sage launcher icons, portrait orientation, and hardware back-button navigation to Home Hub.

## Development

```bash
npm install
npm test         # Run Vitest suite across all 17 engines & guides
npm run lint     # Run oxlint
npm run build    # TypeScript check + Vite production PWA build (/)
VITE_BASE_PATH=/PauseGrid/ npm run build  # GitHub Pages build
npx cap sync android
```
