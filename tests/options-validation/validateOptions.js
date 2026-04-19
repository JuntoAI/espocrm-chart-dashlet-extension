/**
 * Pure validation function for dashlet options.
 *
 * Mirrors the save-gate logic in the Options View
 * (views/dashlets/options/chart.js): the user cannot save the dashlet
 * configuration unless entityType, groupByField, and chartType are all
 * selected (i.e. non-empty strings).
 *
 * Acceptance rule (biconditional):
 *   valid === true  ⟺  all three fields are non-empty strings
 *
 * @param {{ entityType: *, groupByField: *, chartType: * }} options
 * @returns {{ valid: boolean }}
 */
function validateOptions(options) {
  const { entityType, groupByField, chartType } = options || {};

  const allPresent =
    typeof entityType === 'string' && entityType.length > 0 &&
    typeof groupByField === 'string' && groupByField.length > 0 &&
    typeof chartType === 'string' && chartType.length > 0;

  return { valid: allPresent };
}

module.exports = { validateOptions };
