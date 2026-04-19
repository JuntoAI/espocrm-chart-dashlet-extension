/**
 * Pure function that translates a raw enum value using a translation dictionary.
 *
 * This mirrors the label mapping logic in the Dashlet View
 * (views/dashlets/chart.js → renderChart):
 *
 *   const labels = data.map(item => {
 *       if (!item.value && item.value !== 0) {
 *           return this.translate('Empty', 'labels', 'ChartDashlet');
 *       }
 *       return this.getLanguage().translateOption(item.value, groupByField, entityType);
 *   });
 *
 * EspoCRM's `translateOption(value, field, scope)` looks up the translation
 * dictionary for the given scope/field and returns the translated label if
 * found, or the raw value as fallback.
 *
 * @param {*} rawValue - The raw enum value (string, number, null, undefined, or empty string).
 * @param {Object<string, string>} translationDict - Dictionary mapping raw values to display labels.
 * @param {string} emptyLabel - Label to return for empty/null/undefined values.
 * @returns {string} The translated label, the raw value as fallback, or the empty label.
 */
function translateLabel(rawValue, translationDict, emptyLabel) {
  // Handle empty/null/undefined values — mirrors: if (!item.value && item.value !== 0)
  if (!rawValue && rawValue !== 0) {
    return emptyLabel;
  }

  // Coerce to string for dictionary lookup (enum values are strings in EspoCRM)
  const key = String(rawValue);

  // Return translated label if found, raw value as fallback — mirrors translateOption behavior
  if (translationDict && Object.prototype.hasOwnProperty.call(translationDict, key)) {
    return translationDict[key];
  }

  return key;
}

module.exports = { translateLabel };
