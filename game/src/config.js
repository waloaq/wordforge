// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many words the player must forge to win, and how many mistakes end the game. */
export const ROUNDS = 5;
export const HEARTS = 3;

/** Seconds on the clock for each round. */
export const ROUND_SECONDS = 45;

/** How long the forge celebrates a correct word before the next round is dealt. */
export const CELEBRATE_SECONDS = 1.4;

/** Points for forging the clue's word, plus this many per second left on the clock. */
export const FORGE_POINTS = 100;
export const TIME_BONUS_PER_SECOND = 2;

/** What a hint costs, in points (the score never drops below zero). */
export const HINT_COST = 25;

/** Word cards in one hand: the two parts of the clue's word plus this many decoys. */
export const HAND_SIZE = 6;

/** The forge's palette: embers and gold on dark slate, cream text. */
export const PALETTE = {
  backdrop: '#171310',
  panel: '#241c15',
  panelEdge: '#4a3826',
  card: '#2e241a',
  cardEdge: '#6b543a',
  cardSelected: '#3d2c12',
  cardSelectedEdge: '#f2c94c',
  cardHintedEdge: '#7fd4ff',
  ember: '#ff8c42',
  gold: '#f2c94c',
  good: '#7ddc8a',
  bad: '#ff6b5e',
  text: '#f5ead6',
  muted: '#b3a48d',
  faint: '#7d6f5c',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'wordforge.best';
