/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

const LEAF_TYPES = ['string', 'number', 'integer', 'boolean'];

/** `['imprint', 'publisher']` -> `imprint.publisher` (shown by "Schema keys") */
export const schemaKey = (path = []) => path.join('.');

/** True for fields nested in an array item (path holds an index). */
export const isInArray = (path = []) =>
  path.some((segment) => typeof segment === 'number');

export const isLeafSchema = (schema = {}) => LEAF_TYPES.includes(schema.type);

/**
 * A field is rendered as a "label | field" row when the form is sectioned and
 * the field is a plain value (or a multi select). Inside an array it is one
 * only when it belongs to an item shown as a card (`itemContext`, see
 * ArrayItemContext); in the cells of a table or a list it is not.
 */
export const isRowField = ({
  formContext,
  schema,
  fieldPathId,
  uiSchema,
  itemContext,
}) => {
  if (!(formContext && formContext.sectioned)) return false;
  const isValue =
    isLeafSchema(schema) ||
    (uiSchema && uiSchema['ui:field'] === 'multiSelect');
  if (!isValue) return false;
  const path = (fieldPathId && fieldPathId.path) || [];
  if (!isInArray(path)) return true;
  return (
    !!itemContext &&
    itemContext.layout === 'cards' &&
    schemaKey(path).startsWith(`${itemContext.itemPathKey}.`)
  );
};

/** True when `path` is inside the item shown as a card of `itemContext`. */
export const isInCard = (itemContext, path = []) =>
  !!itemContext &&
  itemContext.layout === 'cards' &&
  schemaKey(path).startsWith(`${itemContext.itemPathKey}.`);

/** Same check by DOM id (`root_authors_0_name`) for widgets, which get no path. */
export const isIdInArray = (id = '') => /_\d+(_|$)/.test(id);

/**
 * The MARC 21 equivalent of a field, if the instance configures one.
 * `formContext.marc` maps the schema key of a field, without the array
 * indexes (`authors.full_name`), to its MARC tag (`100__a, 700__a`).
 */
export const marcOf = (formContext, path = []) => {
  const marc = (formContext && formContext.marc) || {};
  return marc[path.filter((segment) => typeof segment !== 'number').join('.')];
};
