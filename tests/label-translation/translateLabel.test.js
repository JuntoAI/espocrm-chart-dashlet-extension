/**
 * Feature: espocrm-dashboard-charts
 * Property 6: Enum label translation maps raw values to translated labels
 *
 * Validates: Requirements 8.3
 */
const fc = require('fast-check');
const { translateLabel } = require('./translateLabel');

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const DEFAULT_EMPTY_LABEL = '– Empty –';

// ---------------------------------------------------------------------------
// Generators
// ---------------------------------------------------------------------------

/** Non-empty string for enum values (raw stored values are always non-empty strings). */
const enumValueArb = fc.string({ minLength: 1, maxLength: 50 });

/** A translated display label — any non-empty string. */
const translatedLabelArb = fc.string({ minLength: 1, maxLength: 100 });

/** A configurable "empty" label string. */
const emptyLabelArb = fc.string({ minLength: 1, maxLength: 50 });

/**
 * Generate a translation dictionary: a record of raw enum values → display labels.
 * Uses uniqueArray for keys to avoid duplicate key collisions.
 */
const translationDictArb = fc.uniqueArray(
  fc.tuple(enumValueArb, translatedLabelArb),
  { minLength: 0, maxLength: 20, selector: ([k]) => k },
).map(pairs => Object.fromEntries(pairs));

/**
 * Generate a value that IS present in a given dictionary.
 * Returns [dict, key] where key is guaranteed to be in dict.
 */
const valueInDictArb = fc.uniqueArray(
  fc.tuple(enumValueArb, translatedLabelArb),
  { minLength: 1, maxLength: 20, selector: ([k]) => k },
).chain(pairs => {
  const dict = Object.fromEntries(pairs);
  const keys = pairs.map(([k]) => k);
  return fc.tuple(
    fc.constant(dict),
    fc.constantFrom(...keys),
  );
});

/**
 * Generate a value that is NOT present in a given dictionary.
 * Filters to ensure the generated value isn't a key in the dict.
 */
const valueNotInDictArb = translationDictArb.chain(dict => {
  const keys = new Set(Object.keys(dict));
  return fc.tuple(
    fc.constant(dict),
    enumValueArb.filter(v => !keys.has(v)),
  );
});

/** Values that represent "empty" in the dashlet logic: null, undefined, empty string. */
const emptyValueArb = fc.constantFrom(null, undefined, '');

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe('Feature: espocrm-dashboard-charts, Property 6: Enum label translation maps raw values to translated labels', () => {

  /**
   * Property 6a: When a translation exists for the value, the translated label is returned.
   *
   * For any raw value that exists as a key in the translation dictionary,
   * translateLabel must return the corresponding translated label — not the raw value.
   *
   * **Validates: Requirements 8.3**
   */
  it('returns the translated label when a translation exists for the value', () => {
    fc.assert(
      fc.property(valueInDictArb, emptyLabelArb, ([dict, key], emptyLabel) => {
        const result = translateLabel(key, dict, emptyLabel);

        expect(result).toBe(dict[key]);
      }),
      { numRuns: 200 },
    );
  });

  /**
   * Property 6b: When no translation exists, the raw value is returned as fallback.
   *
   * For any raw value that is NOT a key in the translation dictionary,
   * translateLabel must return the raw value itself (coerced to string).
   *
   * **Validates: Requirements 8.3**
   */
  it('returns the raw value as fallback when no translation exists', () => {
    fc.assert(
      fc.property(valueNotInDictArb, emptyLabelArb, ([dict, value], emptyLabel) => {
        const result = translateLabel(value, dict, emptyLabel);

        expect(result).toBe(String(value));
      }),
      { numRuns: 200 },
    );
  });

  /**
   * Property 6c: Empty/null/undefined values return the "empty" label.
   *
   * The dashlet view treats null, undefined, and empty string as "empty"
   * values and maps them to a configurable empty label (e.g. "– Empty –").
   *
   * **Validates: Requirements 8.3**
   */
  it('returns the empty label for null, undefined, and empty string values', () => {
    fc.assert(
      fc.property(emptyValueArb, translationDictArb, emptyLabelArb, (value, dict, emptyLabel) => {
        const result = translateLabel(value, dict, emptyLabel);

        expect(result).toBe(emptyLabel);
      }),
      { numRuns: 200 },
    );
  });

  /**
   * Property 6d: The function never returns undefined or null.
   *
   * For any input combination — empty values, values in dict, values not in dict,
   * numeric values — the result must always be a defined, non-null string.
   *
   * **Validates: Requirements 8.3**
   */
  it('never returns undefined or null for any input', () => {
    const anyValueArb = fc.oneof(
      emptyValueArb,
      enumValueArb,
      fc.integer({ min: -1000, max: 1000 }),
      fc.constant(0),
    );

    fc.assert(
      fc.property(anyValueArb, translationDictArb, emptyLabelArb, (value, dict, emptyLabel) => {
        const result = translateLabel(value, dict, emptyLabel);

        expect(result).not.toBeUndefined();
        expect(result).not.toBeNull();
        expect(typeof result).toBe('string');
      }),
      { numRuns: 200 },
    );
  });
});
