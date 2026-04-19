/**
 * Pure function that extracts enum field names from an EspoCRM field
 * definitions map.
 *
 * This mirrors the filtering logic in the Options View
 * (views/dashlets/options/chart.js → populateGroupByField):
 *
 *   for (const [fieldName, def] of Object.entries(fieldDefs)) {
 *       if (def.type === 'enum' && !def.disabled && !def.utility) {
 *           enumFields.push(fieldName);
 *       }
 *   }
 *
 * A field is included when ALL of the following hold:
 *   1. def.type === 'enum'
 *   2. def.disabled is falsy (undefined, false, null, 0, '')
 *   3. def.utility is falsy
 *
 * @param {Object<string, {type: string, disabled?: boolean, utility?: boolean}>} fieldDefs
 * @returns {string[]} Field names that are enum, not disabled, not utility.
 */
function extractEnumFields(fieldDefs) {
  const enumFields = [];

  for (const [fieldName, def] of Object.entries(fieldDefs)) {
    if (def.type === 'enum' && !def.disabled && !def.utility) {
      enumFields.push(fieldName);
    }
  }

  return enumFields;
}

module.exports = { extractEnumFields };
