/**
 * Pure grouping function that mirrors the database-level GROUP BY + COUNT
 * performed by the PHP GetGroupedCount API action.
 *
 * Given an array of records and a field name, groups records by that field's
 * value and returns an array of { value, count } objects — the same shape
 * as the API JSON response.
 *
 * Null, undefined, and empty-string field values are all normalised to ''
 * (empty string), matching the PHP behaviour:
 *   $value = $row[$groupByField] ?? '';
 *
 * The output is sorted by value (ASC), matching the PHP query's ORDER BY.
 *
 * @param {Array<Object>} records - Array of record objects.
 * @param {string} fieldName - The field to group by.
 * @returns {Array<{value: string, count: number}>} Grouped counts.
 */
function groupRecords(records, fieldName) {
  const counts = new Map();

  for (const record of records) {
    const raw = record[fieldName];
    // Normalise null/undefined/empty to empty string (mirrors PHP ?? '')
    const value = (raw === null || raw === undefined || raw === '') ? '' : String(raw);

    counts.set(value, (counts.get(value) || 0) + 1);
  }

  // Convert to array and sort by value ASC (mirrors ORDER BY field ASC)
  const result = [];
  for (const [value, count] of counts.entries()) {
    result.push({ value, count });
  }

  result.sort((a, b) => {
    if (a.value < b.value) return -1;
    if (a.value > b.value) return 1;
    return 0;
  });

  return result;
}

module.exports = { groupRecords };
