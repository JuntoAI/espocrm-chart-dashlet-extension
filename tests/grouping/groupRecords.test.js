/**
 * Feature: espocrm-dashboard-charts
 * Property 3: Grouped counts are consistent with source data
 *
 * Validates: Requirements 4.2, 4.3
 */
const fc = require('fast-check');
const { groupRecords } = require('./groupRecords');

// ---------------------------------------------------------------------------
// Generators
// ---------------------------------------------------------------------------

/** Enum value: either a non-empty string option or a "nullish" value. */
const enumValueArb = fc.oneof(
  { weight: 5, arbitrary: fc.stringMatching(/^[A-Za-z][A-Za-z0-9 ]{0,19}$/) },
  { weight: 1, arbitrary: fc.constant(null) },
  { weight: 1, arbitrary: fc.constant(undefined) },
  { weight: 1, arbitrary: fc.constant('') },
);

const FIELD_NAME = 'status';

/**
 * Generate an array of records, each with a `status` field set to a random
 * enum value. This mirrors a database table with an enum column.
 */
const recordsArb = fc.array(
  enumValueArb.map(val => ({ [FIELD_NAME]: val })),
  { minLength: 0, maxLength: 100 },
);

/**
 * Generate records using a known set of distinct enum options, so we can
 * make stronger assertions about per-value counts.
 */
const recordsFromOptionsArb = fc
  .array(fc.stringMatching(/^[A-Za-z][A-Za-z0-9]{0,9}$/), { minLength: 1, maxLength: 8 })
  .chain(options => {
    const optionArb = fc.oneof(
      ...options.map(o => fc.constant(o)),
      fc.constant(null),
    );
    return fc.tuple(
      fc.constant(options),
      fc.array(optionArb.map(val => ({ [FIELD_NAME]: val })), { minLength: 1, maxLength: 80 }),
    );
  });

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Count occurrences of each normalised value in the source records. */
function countByHand(records, fieldName) {
  const counts = {};
  for (const record of records) {
    const raw = record[fieldName];
    const value = (raw === null || raw === undefined || raw === '') ? '' : String(raw);
    counts[value] = (counts[value] || 0) + 1;
  }
  return counts;
}

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe('Feature: espocrm-dashboard-charts, Property 3: Grouped counts are consistent with source data', () => {

  /**
   * Property 3a: Sum of all grouped counts equals total number of input records.
   *
   * No record should be lost or double-counted during grouping.
   *
   * **Validates: Requirements 4.2**
   */
  it('sum of all counts equals total number of input records', () => {
    fc.assert(
      fc.property(recordsArb, (records) => {
        const result = groupRecords(records, FIELD_NAME);
        const totalCount = result.reduce((sum, item) => sum + item.count, 0);
        expect(totalCount).toBe(records.length);
      }),
      { numRuns: 200 },
    );
  });

  /**
   * Property 3b: For each distinct enum value, the grouped count matches
   * the actual number of records with that value.
   *
   * **Validates: Requirements 4.2, 4.3**
   */
  it('per-value counts match the actual number of records with that value', () => {
    fc.assert(
      fc.property(recordsArb, (records) => {
        const result = groupRecords(records, FIELD_NAME);
        const expected = countByHand(records, FIELD_NAME);

        for (const item of result) {
          expect(item.count).toBe(expected[item.value]);
        }
      }),
      { numRuns: 200 },
    );
  });

  /**
   * Property 3c: Each distinct value in the input appears exactly once
   * in the output — no duplicates, no missing groups.
   *
   * **Validates: Requirements 4.2**
   */
  it('each distinct value in input appears exactly once in output', () => {
    fc.assert(
      fc.property(recordsArb, (records) => {
        const result = groupRecords(records, FIELD_NAME);
        const expected = countByHand(records, FIELD_NAME);

        // Output values should be unique
        const outputValues = result.map(item => item.value);
        expect(new Set(outputValues).size).toBe(outputValues.length);

        // Output should cover exactly the distinct values from input
        const expectedKeys = Object.keys(expected).sort();
        const actualKeys = outputValues.slice().sort();
        expect(actualKeys).toEqual(expectedKeys);
      }),
      { numRuns: 200 },
    );
  });

  /**
   * Property 3d: Null, undefined, and empty-string field values are all
   * grouped under the empty string ''.
   *
   * This mirrors the PHP behaviour: $value = $row[$groupByField] ?? ''
   *
   * **Validates: Requirements 4.3**
   */
  it('null/undefined/empty values are grouped under empty string', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.oneof(
            fc.constant(null),
            fc.constant(undefined),
            fc.constant(''),
          ).map(val => ({ [FIELD_NAME]: val })),
          { minLength: 1, maxLength: 50 },
        ),
        (records) => {
          const result = groupRecords(records, FIELD_NAME);

          // All nullish records should collapse into a single '' group
          expect(result).toHaveLength(1);
          expect(result[0].value).toBe('');
          expect(result[0].count).toBe(records.length);
        },
      ),
      { numRuns: 100 },
    );
  });

  /**
   * Property 3e (stronger variant): Using a known set of enum options,
   * verify per-value counts are exact.
   *
   * **Validates: Requirements 4.2, 4.3**
   */
  it('per-value counts are exact when using a known set of enum options', () => {
    fc.assert(
      fc.property(recordsFromOptionsArb, ([options, records]) => {
        const result = groupRecords(records, FIELD_NAME);
        const expected = countByHand(records, FIELD_NAME);

        // Sum check
        const totalCount = result.reduce((sum, item) => sum + item.count, 0);
        expect(totalCount).toBe(records.length);

        // Per-value check
        for (const item of result) {
          expect(item.count).toBe(expected[item.value]);
        }
      }),
      { numRuns: 200 },
    );
  });
});
