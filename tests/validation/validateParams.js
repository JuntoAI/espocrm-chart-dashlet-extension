/**
 * Pure validation function mirroring the parameter validation logic
 * from GetGroupedCount.php (steps 1, 2, and 4).
 *
 * Given a metadata object (entityDefs) and a (entityType, groupByField) pair,
 * returns { valid: true } when the pair is acceptable, or
 * { valid: false, reason: string } when it must be rejected.
 *
 * Acceptance criteria (all must hold):
 *   1. entityType is a non-empty string
 *   2. groupByField is a non-empty string
 *   3. entityType exists as a key in entityDefs
 *   4. groupByField exists as a field on that entity AND its type is 'enum' or 'link'
 *
 * This deliberately excludes the ACL check (step 3 in the PHP action)
 * because ACL is a runtime concern, not a metadata-validation concern.
 */
function validateParams(entityDefs, entityType, groupByField) {
  // Step 1: required params
  if (!entityType || typeof entityType !== 'string') {
    return { valid: false, reason: 'missing_entity_type' };
  }
  if (!groupByField || typeof groupByField !== 'string') {
    return { valid: false, reason: 'missing_group_by_field' };
  }

  // Step 2: entityType must exist in metadata
  const entityDef = entityDefs[entityType];
  if (!entityDef) {
    return { valid: false, reason: 'entity_type_not_found' };
  }

  // Step 4: groupByField must be an enum or link field on the entity
  const fields = entityDef.fields || {};
  const fieldDef = fields[groupByField];
  if (!fieldDef) {
    return { valid: false, reason: 'field_not_found' };
  }
  if (fieldDef.type !== 'enum' && fieldDef.type !== 'link') {
    return { valid: false, reason: 'field_not_enum_or_link' };
  }

  return { valid: true };
}

module.exports = { validateParams };
