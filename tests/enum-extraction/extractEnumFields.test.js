/**
 * Feature: espocrm-dashboard-charts
 * Property 1: Enum field extraction returns exactly enum-typed fields
 *
 * Validates: Requirements 3.2
 */
const fc = require('fast-check');
const { extractEnumFields } = require('./extractEnumFields');

// ---------------------------------------------------------------------------
// Generators
// ---------------------------------------------------------------------------

/** Field type: 'enum' or one of several non-enum types found in EspoCRM. */
const fieldTypeArb = fc.oneof(
  fc.constant('enum'),
  fc.constant('varchar'),
  fc.constant('int'),
  fc.constant('text'),
  fc.constant('date'),
  fc.constant('bool'),
  fc.constant('link'),
  fc.constant('float'),
  fc.constant('phone'),
  fc.constant('email'),
);

/** Boolean-ish flag: true, false, or undefined (EspoCRM omits flags when false). */
const flagArb = fc.oneof(
  fc.constant(true),
  fc.constant(false),
  fc.constant(undefined),
);

/** A single field definition with random type, disabled, and utility flags. */
const fieldDefArb = fc.record({
  type: fieldTypeArb,
  disabled: flagArb,
  utility: flagArb,
});

/** Non-empty alphanumeric identifier (mimics EspoCRM field names). */
const identifierArb = fc.stringMatching(/^[A-Za-z][A-Za-z0-9]{0,19}$/);

/**
 * Generate a fieldDefs map: 0-15 fields with random types and flags.
 * Uses uniqueArray of tuples to avoid duplicate field names.
 */
const fieldDefsArb = fc
  .uniqueArray(
    fc.tuple(identifierArb, fieldDefArb),
    { minLength: 0, maxLength: 15, selector: ([name]) => name },
  )
  .map(pairs => Object.fromEntries(pairs));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Reference implementation: compute the expected set of enum field names
 * from first principles, independent of the function under test.
 */
function expectedEnumFields(fieldDefs) {
  const result = [];
  for (const [name, def] of Object.entries(fieldDefs)) {
    if (def.type === 'enum' && !def.disabled && !def.utility) {
      result.push(name);
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe('Feature: espocrm-dashboard-charts, Property 1: Enum field extraction returns exactly enum-typed fields', () => {

  /**
   * Property 1a: Every returned field name has type=enum in the input.
   *
   * No non-enum field should ever sneak into the output.
   *
   * **Validates: Requirements 3.2**
   */
  it('every returned field name has type=enum in the input', () => {
    fc.assert(
      fc.property(fieldDefsArb, (fieldDefs) => {
        const result = extractEnumFields(fieldDefs);

        for (const fieldName of result) {
          expect(fieldDefs[fieldName]).toBeDefined();
          expect(fieldDefs[fieldName].type).toBe('enum');
        }
      }),
      { numRuns: 200 },
    );
  });

  /**
   * Property 1b: No returned field name has disabled=true or utility=true.
   *
   * Disabled and utility fields must be excluded even if they are enums.
   *
   * **Validates: Requirements 3.2**
   */
  it('no returned field name has disabled=true or utility=true', () => {
    fc.assert(
      fc.property(fieldDefsArb, (fieldDefs) => {
        const result = extractEnumFields(fieldDefs);

        for (const fieldName of result) {
          const def = fieldDefs[fieldName];
          expect(def.disabled).toBeFalsy();
          expect(def.utility).toBeFalsy();
        }
      }),
      { numRuns: 200 },
    );
  });

  /**
   * Property 1c: Every field in the input that is enum AND not disabled
   * AND not utility appears in the output.
   *
   * No valid enum field should be dropped.
   *
   * **Validates: Requirements 3.2**
   */
  it('every qualifying enum field in the input appears in the output', () => {
    fc.assert(
      fc.property(fieldDefsArb, (fieldDefs) => {
        const result = extractEnumFields(fieldDefs);
        const resultSet = new Set(result);

        for (const [fieldName, def] of Object.entries(fieldDefs)) {
          if (def.type === 'enum' && !def.disabled && !def.utility) {
            expect(resultSet.has(fieldName)).toBe(true);
          }
        }
      }),
      { numRuns: 200 },
    );
  });

  /**
   * Property 1d: The output contains no duplicates.
   *
   * Each qualifying field name should appear exactly once.
   *
   * **Validates: Requirements 3.2**
   */
  it('the output contains no duplicate field names', () => {
    fc.assert(
      fc.property(fieldDefsArb, (fieldDefs) => {
        const result = extractEnumFields(fieldDefs);
        expect(new Set(result).size).toBe(result.length);
      }),
      { numRuns: 200 },
    );
  });

  /**
   * Combined property: extraction output matches the reference implementation
   * exactly (same elements, same order since both iterate Object.entries).
   *
   * This is the strongest check — it subsumes 1a-1d.
   *
   * **Validates: Requirements 3.2**
   */
  it('extraction output matches the reference implementation exactly', () => {
    fc.assert(
      fc.property(fieldDefsArb, (fieldDefs) => {
        const result = extractEnumFields(fieldDefs);
        const expected = expectedEnumFields(fieldDefs);

        // Same elements (order may vary if Object.entries order differs,
        // so compare as sorted arrays)
        expect(result.slice().sort()).toEqual(expected.slice().sort());
      }),
      { numRuns: 200 },
    );
  });

  /**
   * Edge case property: when all fields are enum but disabled or utility,
   * the output should be empty.
   *
   * **Validates: Requirements 3.2**
   */
  it('returns empty array when all enum fields are disabled or utility', () => {
    const allDisabledOrUtilityArb = fc
      .uniqueArray(
        fc.tuple(
          identifierArb,
          fc.record({
            type: fc.constant('enum'),
            disabled: fc.oneof(fc.constant(true), fc.constant(false)),
            utility: fc.oneof(fc.constant(true), fc.constant(false)),
          }).filter(def => def.disabled || def.utility),
        ),
        { minLength: 1, maxLength: 10, selector: ([name]) => name },
      )
      .map(pairs => Object.fromEntries(pairs));

    fc.assert(
      fc.property(allDisabledOrUtilityArb, (fieldDefs) => {
        const result = extractEnumFields(fieldDefs);
        expect(result).toHaveLength(0);
      }),
      { numRuns: 100 },
    );
  });

  /**
   * Edge case property: empty fieldDefs returns empty array.
   *
   * **Validates: Requirements 3.2**
   */
  it('returns empty array for empty fieldDefs', () => {
    const result = extractEnumFields({});
    expect(result).toEqual([]);
  });
});
