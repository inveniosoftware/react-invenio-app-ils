/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

export const DEFAULT_COLUMN_WIDTH = 'minmax(0, 1fr)';
// width of the move up / move down / remove buttons at the end of a row
export const TOOLS_WIDTH = '92px';

/**
 * Columns of a table array. `ui:options.columns` is a list of field names or
 * `{ name, width }`; it defaults to all the properties of the item schema.
 */
export const resolveColumns = (itemSchema = {}, options = {}) => {
  const properties = itemSchema.properties || {};
  const required = itemSchema.required || [];
  const configured =
    options.columns && options.columns.length
      ? options.columns
      : Object.keys(properties);

  return configured.map((column) => {
    const { name, width } =
      typeof column === 'string' ? { name: column } : column;
    const property = properties[name] || {};
    return {
      name,
      title: property.title || name,
      required: required.includes(name),
      width: width || DEFAULT_COLUMN_WIDTH,
    };
  });
};

export const gridTemplate = (columns) =>
  columns.map((column) => column.width).join(' ');
