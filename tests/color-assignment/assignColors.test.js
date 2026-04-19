/**
 * Feature: espocrm-dashboard-charts
 * Property 5: Color assignment produces distinct colors for up to palette size
 *
 * Validates: Requirements 5.4
 */
const fc = require('fast-check');
const { assignColors } = require('./assignColors');

// ---------------------------------------------------------------------------
// Constants (matches the dashlet view's COLOR_PALETTE)
// ---------------------------------------------------------------------------

const COLOR_PALETTE = [
  '#5B8FF9', '#5AD8A6', '#F6BD16', '#E86452',
  '#6DC8EC', '#945FB9', '#FF9845', '#1E9493',
  '#FF99C3', '#7B7B7B', '#6395F9', '#62DAAB',
];

const PALETTE_SIZE = COLOR_PALETTE.length; // 12

// ---------------------------------------------------------------------------
// Generators
// ---------------------------------------------------------------------------

/** N in [1, PALETTE_SIZE] — the range where all colors must be distinct. */
const countWithinPaletteArb = fc.integer({ min: 1, max: PALETTE_SIZE });

/** N in [1, 50] — covers both within-palette and wrapping scenarios. */
const countAnyArb = fc.integer({ min: 1, max: 50 });

/** Generate a random palette of 1-20 unique hex color strings. */
const paletteArb = fc.uniqueArray(
  fc.stringMatching(/^#[0-9A-Fa-f]{6}$/),
  { minLength: 1, maxLength: 20 },
);

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe('Feature: espocrm-dashboard-charts, Property 5: Color assignment produces distinct colors for up to palette size', () => {

  /**
   * Property 5a: For N ≤ palette size, all N assigned colors are distinct.
   *
   * This is the core property — when we have enough palette entries,
   * every data point gets a unique color for visual distinguishability.
   *
   * **Validates: Requirements 5.4**
   */
  it('for N ≤ palette size (12), all N assigned colors are distinct', () => {
    fc.assert(
      fc.property(countWithinPaletteArb, (n) => {
        const colors = assignColors(n, COLOR_PALETTE);
        const uniqueColors = new Set(colors);

        expect(uniqueColors.size).toBe(n);
      }),
      { numRuns: 200 },
    );
  });

  /**
   * Property 5b: For any N, exactly N colors are returned.
   *
   * The output length must always match the requested count.
   *
   * **Validates: Requirements 5.4**
   */
  it('for any N, exactly N colors are returned', () => {
    fc.assert(
      fc.property(countAnyArb, (n) => {
        const colors = assignColors(n, COLOR_PALETTE);

        expect(colors).toHaveLength(n);
      }),
      { numRuns: 200 },
    );
  });

  /**
   * Property 5c: Each returned color is from the palette.
   *
   * No color should ever appear that isn't in the original palette.
   *
   * **Validates: Requirements 5.4**
   */
  it('each returned color is a member of the palette', () => {
    fc.assert(
      fc.property(countAnyArb, (n) => {
        const colors = assignColors(n, COLOR_PALETTE);
        const paletteSet = new Set(COLOR_PALETTE);

        for (const color of colors) {
          expect(paletteSet.has(color)).toBe(true);
        }
      }),
      { numRuns: 200 },
    );
  });

  /**
   * Property 5d: Colors wrap around correctly when N > palette size.
   *
   * For index i, the assigned color must equal palette[i % paletteSize].
   * This verifies the modulo cycling behavior.
   *
   * **Validates: Requirements 5.4**
   */
  it('colors wrap around correctly when N > palette size', () => {
    fc.assert(
      fc.property(countAnyArb, (n) => {
        const colors = assignColors(n, COLOR_PALETTE);

        for (let i = 0; i < n; i++) {
          expect(colors[i]).toBe(COLOR_PALETTE[i % PALETTE_SIZE]);
        }
      }),
      { numRuns: 200 },
    );
  });

  /**
   * Generalized property: works with any arbitrary palette, not just ours.
   *
   * For N ≤ palette.length on a palette with unique entries,
   * all N colors must be distinct.
   *
   * **Validates: Requirements 5.4**
   */
  it('produces distinct colors for N ≤ palette size with any unique palette', () => {
    fc.assert(
      fc.property(
        paletteArb.chain(palette =>
          fc.tuple(
            fc.constant(palette),
            fc.integer({ min: 1, max: palette.length }),
          )
        ),
        ([palette, n]) => {
          const colors = assignColors(n, palette);
          const uniqueColors = new Set(colors);

          expect(uniqueColors.size).toBe(n);
        },
      ),
      { numRuns: 200 },
    );
  });
});
