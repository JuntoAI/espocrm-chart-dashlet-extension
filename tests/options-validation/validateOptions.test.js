/**
 * Feature: espocrm-dashboard-charts
 * Property 2: Options validation accepts if and only if all required fields are present
 *
 * Validates: Requirements 3.5
 */
const fc = require('fast-check');
const { validateOptions } = require('./validateOptions');

// ---------------------------------------------------------------------------
// Generators
// ---------------------------------------------------------------------------

/** Non-empty string mimicking realistic option values. */
const nonEmptyStringArb = fc.stringMatching(/^[A-Za-z][A-Za-z0-9]{0,29}$/);

/**
 * A value that should cause rejection: empty string, null, or undefined.
 * These are the three "missing" states a field can have in the Options View.
 */
const invalidValueArb = fc.oneof(
  fc.constant(''),
  fc.constant(null),
  fc.constant(undefined),
);

/**
 * Any value — valid or invalid — for thorough biconditional testing.
 * Weighted toward invalid values to stress the rejection path.
 */
const anyValueArb = fc.oneof(
  { weight: 3, arbitrary: nonEmptyStringArb },
  { weight: 2, arbitrary: invalidValueArb },
  { weight: 1, arbitrary: fc.constant(0) },
  { weight: 1, arbitrary: fc.constant(false) },
  { weight: 1, arbitrary: fc.constant(123) },
  { weight: 1, arbitrary: fc.constant([]) },
  { weight: 1, arbitrary: fc.constant({}) },
);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Reference predicate: true iff value is a non-empty string. */
function isNonEmptyString(val) {
  return typeof val === 'string' && val.length > 0;
}

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe('Feature: espocrm-dashboard-charts, Property 2: Options validation accepts if and only if all required fields are present', () => {

  /**
   * Biconditional property: valid ↔ all three fields are non-empty strings.
   *
   * This is the core property — it tests both directions of the iff in a
   * single assertion across random combinations of values.
   *
   * **Validates: Requirements 3.5**
   */
  it('valid iff entityType, groupByField, and chartType are all non-empty strings', () => {
    fc.assert(
      fc.property(
        anyValueArb,
        anyValueArb,
        anyValueArb,
        (entityType, groupByField, chartType) => {
          const result = validateOptions({ entityType, groupByField, chartType });

          const shouldBeValid =
            isNonEmptyString(entityType) &&
            isNonEmptyString(groupByField) &&
            isNonEmptyString(chartType);

          expect(result.valid).toBe(shouldBeValid);
        },
      ),
      { numRuns: 200 },
    );
  });

  /**
   * Accepts when all three fields are non-empty strings.
   *
   * Generates only valid triples to confirm the acceptance path is solid.
   *
   * **Validates: Requirements 3.5**
   */
  it('accepts when all three fields are non-empty strings', () => {
    fc.assert(
      fc.property(
        nonEmptyStringArb,
        nonEmptyStringArb,
        nonEmptyStringArb,
        (entityType, groupByField, chartType) => {
          const result = validateOptions({ entityType, groupByField, chartType });
          expect(result.valid).toBe(true);
        },
      ),
      { numRuns: 200 },
    );
  });

  /**
   * Rejects when entityType is empty/null/undefined (other fields valid).
   *
   * **Validates: Requirements 3.5**
   */
  it('rejects when entityType is empty, null, or undefined', () => {
    fc.assert(
      fc.property(
        invalidValueArb,
        nonEmptyStringArb,
        nonEmptyStringArb,
        (entityType, groupByField, chartType) => {
          const result = validateOptions({ entityType, groupByField, chartType });
          expect(result.valid).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });

  /**
   * Rejects when groupByField is empty/null/undefined (other fields valid).
   *
   * **Validates: Requirements 3.5**
   */
  it('rejects when groupByField is empty, null, or undefined', () => {
    fc.assert(
      fc.property(
        nonEmptyStringArb,
        invalidValueArb,
        nonEmptyStringArb,
        (entityType, groupByField, chartType) => {
          const result = validateOptions({ entityType, groupByField, chartType });
          expect(result.valid).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });

  /**
   * Rejects when chartType is empty/null/undefined (other fields valid).
   *
   * **Validates: Requirements 3.5**
   */
  it('rejects when chartType is empty, null, or undefined', () => {
    fc.assert(
      fc.property(
        nonEmptyStringArb,
        nonEmptyStringArb,
        invalidValueArb,
        (entityType, groupByField, chartType) => {
          const result = validateOptions({ entityType, groupByField, chartType });
          expect(result.valid).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });

  /**
   * Rejects non-string types even if truthy (numbers, booleans, objects, arrays).
   *
   * This catches a common bug where `if (value)` is used instead of
   * `typeof value === 'string' && value.length > 0`.
   *
   * **Validates: Requirements 3.5**
   */
  it('rejects non-string truthy values (numbers, booleans, objects)', () => {
    const truthyNonStringArb = fc.oneof(
      fc.constant(1),
      fc.constant(true),
      fc.constant(42),
      fc.constant(['pie']),
      fc.constant({ value: 'Account' }),
    );

    fc.assert(
      fc.property(
        truthyNonStringArb,
        nonEmptyStringArb,
        nonEmptyStringArb,
        (entityType, groupByField, chartType) => {
          const result = validateOptions({ entityType, groupByField, chartType });
          expect(result.valid).toBe(false);
        },
      ),
      { numRuns: 100 },
    );
  });
});
