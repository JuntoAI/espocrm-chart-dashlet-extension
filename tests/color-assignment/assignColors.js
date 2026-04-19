/**
 * Pure function that assigns colors from a palette to N items using
 * modulo-based cycling.
 *
 * This mirrors the color assignment logic in the Dashlet View
 * (views/dashlets/chart.js → renderChart):
 *
 *   const colors = data.map((_, i) => this.COLOR_PALETTE[i % this.COLOR_PALETTE.length]);
 *
 * @param {number} count - Number of colors to assign (N ≥ 0).
 * @param {string[]} palette - Array of color strings to cycle through.
 * @returns {string[]} Array of N color strings drawn from the palette via modulo indexing.
 */
function assignColors(count, palette) {
  const colors = [];

  for (let i = 0; i < count; i++) {
    colors.push(palette[i % palette.length]);
  }

  return colors;
}

module.exports = { assignColors };
