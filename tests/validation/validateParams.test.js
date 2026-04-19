/**
 * Feature: espocrm-dashboard-charts
 * Property 4: Parameter validation accepts only valid entity-type and enum-field combinations
 *
 * Validates: Requirements 4.6, 7.2
 */
const fc = require('fast-check');
const { validateParams } = require('./validateParams');

// ---------------------------------------------------------------------------
// Generators
// ---------------------------------------------------------------------------

/** Non-empty alphanumeric identifier (mimics EspoCRM entity/field names). */
const identifierArb = fc.stringMatching(/^[A-Za-z][A-Za-z0-9]{0,29}$/);

/** Field type: either 'enum' or one of several non-enum types. */
const fieldTypeArb = fc.oneof(
  fc.constant('enum'),
  fc.constant('varchar'),
  fc.constant('int'),
  fc.constant('text'),
  fc.constant('date'),
  fc.constant('bool'),
  fc.constant('link'),
);

/** A single field definition object. */
const fieldDefArb = fieldTypeArb.map(type => ({ type }));

/**
 * Generate a fields map: 1-8 fields with random types.
 * Returns { [fieldName]: { type: string } }.
 */
const fieldsMapArb = fc
  .array(fc.tuple(identifierArb, fieldDefArb), { minLength: 1, maxLength: 8 })
  .map(pairs => Object.fromEntries(pairs));

/**
 * Generate a full entityDefs metadata object with 1-5 entity types,
 * each having a random fields map.
 */
const entityDefsArb = fc
  .array(fc.tuple(identifierArb, fieldsMapArb), { minLength: 1, maxLength: 5 })
  .map(pairs => {
    const defs = {};
    for (const [name, fields] of pairs) {
      defs[name] = { fields };
    }
    return defs;
  });

// ---------------------------------------------------------------------------
// Property tests
// ---------------------------------------------------------------------------

describe('Feature: espocrm-dashboard-charts, Property 4: Parameter validation accepts only valid entity-type and enum-or-link-field combinations', () => {

  /**
   * Core property: validation accepts a (entityType, groupByField) pair
   * if and only if entityType exists in entityDefs AND groupByField is
   * an enum or link field on that entity.
   *
   * **Validates: Requirements 4.6, 7.2**
   */
  it('should accept pair iff entityType exists in metadata AND groupByField is enum or link on that entity', () => {
    fc.assert(
      fc.property(
        entityDefsArb,
        identifierArb,
        identifierArb,
        (entityDefs, entityType, groupByField) => {
          const result = validateParams(entityDefs, entityType, groupByField);

          // Compute the expected outcome from first principles
          const entityDef = entityDefs[entityType];
          const entityExists = !!entityDef;
          const fieldDef = entityExists ? (entityDef.fields || {})[groupByField] : undefined;
          const fieldIsEnumOrLink = !!fieldDef && (fieldDef.type === 'enum' || fieldDef.type === 'link');

          const shouldAccept = entityExists && fieldIsEnumOrLink;

          expect(result.valid).toBe(shouldAccept);
        },
      ),
      { numRuns: 200 },
    );
  });

  /**
   * Rejection reason specificity: when rejected, the reason should
   * correctly identify *why* the pair was rejected.
   *
   * **Validates: Requirements 4.6, 7.2**
   */
  it('should provide correct rejection reason for invalid pairs', () => {
    fc.assert(
      fc.property(
        entityDefsArb,
        identifierArb,
        identifierArb,
        (entityDefs, entityType, groupByField) => {
          const result = validateParams(entityDefs, entityType, groupByField);

          if (result.valid) return; // nothing to check for accepted pairs

          const entityDef = entityDefs[entityType];
          const entityExists = !!entityDef;

          if (!entityExists) {
            expect(result.reason).toBe('entity_type_not_found');
          } else {
            const fields = entityDef.fields || {};
            const fieldDef = fields[groupByField];
            if (!fieldDef) {
              expect(result.reason).toBe('field_not_found');
            } else {
              expect(result.reason).toBe('field_not_enum_or_link');
            }
          }
        },
      ),
      { numRuns: 200 },
    );
  });

  /**
   * Missing/empty parameters are always rejected.
   *
   * **Validates: Requirements 4.6, 7.2**
   */
  it('should reject when entityType or groupByField is missing or empty', () => {
    const emptyishArb = fc.oneof(
      fc.constant(''),
      fc.constant(null),
      fc.constant(undefined),
    );

    fc.assert(
      fc.property(
        entityDefsArb,
        emptyishArb,
        identifierArb,
        (entityDefs, entityType, groupByField) => {
          const result = validateParams(entityDefs, entityType, groupByField);
          expect(result.valid).toBe(false);
          expect(result.reason).toBe('missing_entity_type');
        },
      ),
      { numRuns: 100 },
    );

    fc.assert(
      fc.property(
        entityDefsArb,
        identifierArb,
        emptyishArb,
        (entityDefs, entityType, groupByField) => {
          const result = validateParams(entityDefs, entityType, groupByField);
          expect(result.valid).toBe(false);
          expect(result.reason).toBe('missing_group_by_field');
        },
      ),
      { numRuns: 100 },
    );
  });

  /**
   * Known-good pair: pick an entity and an enum field that definitely exist
   * in the generated metadata — validation must accept.
   *
   * **Validates: Requirements 4.6, 7.2**
   */
  it('should always accept a known-valid entity + enum field pair', () => {
    // Generator that produces metadata guaranteed to have at least one enum field,
    // plus the entityType and fieldName that point to it.
    const validPairArb = identifierArb.chain(entityName =>
      identifierArb.chain(fieldName =>
        fieldsMapArb.map(extraFields => {
          // Force one enum field into the entity
          const fields = { ...extraFields, [fieldName]: { type: 'enum' } };
          const entityDefs = { [entityName]: { fields } };
          return { entityDefs, entityType: entityName, groupByField: fieldName };
        }),
      ),
    );

    fc.assert(
      fc.property(validPairArb, ({ entityDefs, entityType, groupByField }) => {
        const result = validateParams(entityDefs, entityType, groupByField);
        expect(result.valid).toBe(true);
      }),
      { numRuns: 200 },
    );
  });

  /**
   * Known-good pair: pick an entity and a link field that definitely exist
   * in the generated metadata — validation must accept.
   *
   * **Validates: Requirements 4.6, 7.2**
   */
  it('should always accept a known-valid entity + link field pair', () => {
    const validLinkPairArb = identifierArb.chain(entityName =>
      identifierArb.chain(fieldName =>
        fieldsMapArb.map(extraFields => {
          // Force one link field into the entity
          const fields = { ...extraFields, [fieldName]: { type: 'link' } };
          const entityDefs = { [entityName]: { fields } };
          return { entityDefs, entityType: entityName, groupByField: fieldName };
        }),
      ),
    );

    fc.assert(
      fc.property(validLinkPairArb, ({ entityDefs, entityType, groupByField }) => {
        const result = validateParams(entityDefs, entityType, groupByField);
        expect(result.valid).toBe(true);
      }),
      { numRuns: 200 },
    );
  });
});
