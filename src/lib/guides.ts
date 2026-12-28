export type GameGuideId =
  | 'crossword'
  | 'sudoku'
  | 'word-search'
  | 'nonogram'
  | 'block-puzzle'
  | 'bubble-shooter'
  | '2048'
  | 'minesweeper'
  | 'memory-match'
  | 'solitaire'
  | 'copter'
  | 'wordie'
  | 'dots-boxes'
  | 'egg-catch'
  | 'word-nest'
  | 'color-sort'
  | 'ludo';

export interface GameGuide {
  title: string;
  goal: string;
  steps: string[];
  tip: string;
}

export const GAME_GUIDES: Record<GameGuideId, GameGuide> = {
  crossword: {
    title: '5×5 Mini Crossword',
    goal: 'Fill every white square so all Across and Down clues match.',
    steps: [
      'Tap a square to select its clue; tap the same square again to switch Across or Down.',
      'Use the built-in keyboard to type letters—your cursor advances automatically.',
      'Use the clue bar arrows or All Clues button to jump between clues.',
      'Stuck? Open Check or Reveal to verify or uncover a single letter.',
    ],
    tip: 'Short 3-letter words and crossings are the quickest way to open up the grid.',
  },
  sudoku: {
    title: '9×9 Sudoku',
    goal: 'Place digits 1–9 so every row, column, and 3×3 box has each digit once.',
    steps: [
      'Tap an empty cell and pick a digit from the bottom pad.',
      'Toggle Notes mode to jot down small pencil candidates, or use Auto-fill to populate them.',
      'Tap a filled number to softly highlight every matching digit across the board.',
      'Use Undo to step back or Hint to reveal one accurate cell.',
    ],
    tip: 'Start with rows, columns, or boxes that already contain 6 or more digits.',
  },
  'word-search': {
    title: 'Word Search',
    goal: 'Find every hidden themed word inside the letter grid.',
    steps: [
      'Press and drag across letters in a straight line (horizontal, vertical, or diagonal).',
      'Words can run forward or backward in any direction.',
      'Found words are highlighted in soft pastel capsules and crossed off below.',
      'Tap Hint to gently highlight the starting letter of an unfound word.',
    ],
    tip: 'Scan for uncommon starting letters like Q, X, Z, K, or V first.',
  },
  nonogram: {
    title: 'Nonogram',
    goal: 'Reveal the hidden pixel picture using the row and column number clues.',
    steps: [
      'Numbers show the lengths of consecutive filled blocks in that row or column.',
      'Switch between Fill mode and Mark X mode to drag-paint cells smoothly.',
      'Satisfied clues dim automatically so you can focus on remaining lines.',
      'Use Undo to reverse mistakes or Hint to fill a helpful cell.',
    ],
    tip: 'Look for large numbers first—on a 5×5 grid, a 4 or 3 always forces center cells.',
  },
  'block-puzzle': {
    title: 'Block Puzzle',
    goal: 'Fit pieces onto the 8×8 grid and clear full rows or columns for points.',
    steps: [
      'Drag any piece from the tray upward onto the board, or tap a piece then tap a destination.',
      'Watch the soft preview highlight rows or columns that will clear before you drop.',
      'Clearing multiple lines at once or on back-to-back moves builds combo bonuses.',
      'Use Undo to take back your last placement if you spot a better fit.',
    ],
    tip: 'Keep a 3×3 open corner ready for the larger square and L-shaped pieces.',
  },
  'bubble-shooter': {
    title: 'Bubble Shooter',
    goal: 'Match 3 or more bubbles of the same color to clear the board.',
    steps: [
      'Aim with your finger and release to launch the current bubble.',
      'Bank shots off the left and right walls to reach high pockets.',
      'Tap Swap Next to trade the loaded bubble with the upcoming color.',
      'Any bubbles left floating after a pop drop away for bonus points.',
    ],
    tip: 'Enable Shape Symbols in Stats & Settings for crisp colorblind-friendly emblems.',
  },
  '2048': {
    title: '2048 Merge',
    goal: 'Slide and merge matching numbered tiles to reach 2048.',
    steps: [
      'Swipe in any direction, use the on-screen D-pad, or press arrow keys.',
      'Every move slides all tiles until they hit the wall or merge with an equal neighbor.',
      'Choose 4×4 Classic for brisk strategy or 5×5 Zen for longer, calmer runs.',
      'After reaching 2048, choose Keep Playing to chase higher tiles.',
    ],
    tip: 'Try keeping your highest tile tucked into one corner and feed values toward it.',
  },
  minesweeper: {
    title: 'No-Guess Minesweeper',
    goal: 'Reveal all safe tiles without triggering a mine—100% logically solvable.',
    steps: [
      'Your first tap always opens a safe clearing with a number border.',
      'Numbers tell you how many mines touch that tile (including diagonals).',
      'Toggle Dig and Flag modes to place markers on confirmed mines.',
      'Tap a revealed number once enough adjacent flags are placed to chord-open neighbors.',
    ],
    tip: 'Because every board is solver-verified, you never need to make a blind guess.',
  },
  'memory-match': {
    title: 'Memory Match',
    goal: 'Flip cards two at a time to find every matching calm icon pair.',
    steps: [
      'Tap any face-down card to reveal its symbol.',
      'Tap a second card—matching pairs stay softly revealed on the board.',
      'Non-matching cards pause briefly so you can remember their spots, then flip back.',
      'Switch between 4×4 (8 pairs) and 4×5 (10 pairs) anytime.',
    ],
    tip: 'Anchor card positions mentally in rows of four rather than memorizing randomly.',
  },
  solitaire: {
    title: 'Solitaire (Draw-1)',
    goal: 'Build all four suit foundations from Ace up to King.',
    steps: [
      'Tap the stock pile to draw one card to the waste pile; tap again when empty to recycle.',
      'In the tableau, stack cards in descending order with alternating red and black colors.',
      'Tap a card once to auto-move it to the best legal spot, or tap to select and tap a target column.',
      'Once every tableau card is face-up and stock is empty, tap Auto-Finish to glide home.',
    ],
    tip: 'Uncovering face-down tableau cards first gives you the widest options.',
  },
  copter: {
    title: 'Copter',
    goal: 'Fly as far as possible through the cave without touching the walls or pillars.',
    steps: [
      'Press and hold anywhere on the canvas (or hold Space / Up Arrow) to climb.',
      'Release to let gravity gently pull the helicopter downward.',
      'Thread through the undulating cave ceiling, floor, and pillar obstacles.',
      'Distance climbs continuously—chase your personal best one calm flight at a time.',
    ],
    tip: 'Short, rhythmic taps keep you hovering level far more smoothly than long holds.',
  },
  wordie: {
    title: 'Wordie',
    goal: 'Guess the hidden 5-letter word within 6 tries.',
    steps: [
      'Type any valid 5-letter word using the on-screen keyboard and tap Enter.',
      'Sage green means the letter is in the exact right spot.',
      'Warm amber means the letter is in the word, just in a different spot.',
      'Switch between Daily (one shared word per day) and Practice (endless words).',
    ],
    tip: 'Open with vowel-rich words like SLATE, CRANE, or AUDIO to narrow letters fast.',
  },
  'dots-boxes': {
    title: 'Dots & Boxes',
    goal: 'Connect adjacent dots to close more boxes than your opponent.',
    steps: [
      'Tap any horizontal or vertical gap between two dots to draw a match line.',
      'Completing the 4th side of a box claims it for you and grants an extra turn!',
      'Play solo against the tactical Calm AI or pass-and-play with a friend (2P).',
      'Choose 4×4 for a brisk match or 5×5 for deeper chain strategy.',
    ],
    tip: 'Avoid drawing the 3rd side of a box unless you are ready to sacrifice a chain.',
  },
  'egg-catch': {
    title: 'Easter Egg',
    goal: 'Catch falling Easter eggs in your basket before they hit the meadow.',
    steps: [
      'Slide your finger (or use Left/Right keys) to move the woven basket.',
      'Catch painted eggs for +10 points and rare Golden Eggs for +30 points.',
      'Every 8 eggs caught advances you to the next level, increasing drop speed!',
      'You have 3 hearts—missing an egg drops a heart.',
    ],
    tip: 'Keep the basket near the center between waves so you can reach either side fast.',
  },
  'word-nest': {
    title: 'Word Nest',
    goal: 'Build as many 4+ letter words as you can using the 7 hive letters.',
    steps: [
      'Every word must include the center hive letter and be at least 4 letters long.',
      'Letters can be reused as many times as needed in a single word.',
      '4-letter words score 1 point; longer words score 1 point per letter.',
      'Find a pangram using all 7 letters for a +7 point bonus!',
    ],
    tip: 'Tap Shuffle anytime to rearrange the outer letters and spot fresh word stems.',
  },
  'color-sort': {
    title: 'Color Sort',
    goal: 'Sort every tube so each holds only one calm color (or is empty).',
    steps: [
      'Tap a tube to pick up its top color group, then tap another tube to pour.',
      'You can pour onto an empty tube or onto a matching top color with room.',
      'Use Undo to step back freely, or tap +Tube once per level for an extra empty slot.',
      'Enable Shape Symbols in Stats & Settings for subtle colorblind-friendly markers.',
    ],
    tip: 'Prioritize uncovering buried colors and keeping at least one tube completely empty.',
  },
  ludo: {
    title: 'Ludo',
    goal: 'Race all 4 of your tokens around the board and into the center home triangle first.',
    steps: [
      'Roll a 6 to move a token out of your yard onto your starting square.',
      'Rolling a 6, landing a capture, or bringing a token home grants an extra roll.',
      'Star squares are safe zones—tokens resting there cannot be captured.',
      'Play solo vs Calm AI or share the device for 2-player or 4-player Pass-and-Play.',
    ],
    tip: 'Avoid stacking all your progress on one token; bring two out early for flexibility.',
  },
};
