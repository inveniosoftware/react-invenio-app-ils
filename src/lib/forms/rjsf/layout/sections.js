/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import _isEmpty from 'lodash/isEmpty';

const SECTION_COLORS = 7;

/** The colour (1..7) of the n-th section; they start over after the 7th. */
export const sectionColor = (number) => ((number - 1) % SECTION_COLORS) + 1;

export const sectionDomId = (id) => `rjsf-section-${id}`;

/** True when a form value counts as "not filled in". */
export const isEmptyValue = (value) => {
  if (value === undefined || value === null || value === '') return true;
  if (Array.isArray(value)) return value.length === 0;
  return false;
};

/**
 * Resolves the `custom:sections` uiSchema config against the properties the
 * form actually has.
 *
 * Each section: `{ id, title, hint, fields, grid?: [rows], count?: [names] }`. A field is a name,
 * or `{ name, only: [names] }` to show only some properties of an object field
 * (so that e.g. `extensions` can be split over several sections).
 * - fields missing from the schema are dropped (and sections left without
 *   fields disappear),
 * - fields in `hiddenNames` (`custom:hiddenFields` in the uiSchema) are never
 *   rendered, e.g. fields that exist only for some states of the form,
 * - properties not listed in any section are collected in a trailing "Other"
 *   section, so a field added by a customisation is never silently hidden.
 */
export const resolveSections = (
  config,
  properties,
  requiredNames = [],
  hiddenNames = []
) => {
  const available = new Set(
    properties.map((p) => p.name).filter((name) => !hiddenNames.includes(name))
  );
  const listed = new Set();

  const sections = config
    .map((section) => {
      const items = section.fields
        .map((field) => (typeof field === 'string' ? { name: field } : field))
        .filter((item) => available.has(item.name));
      items.forEach((item) => listed.add(item.name));
      return { ...section, items, fields: items.map((item) => item.name) };
    })
    .filter((section) => section.fields.length > 0);

  const leftovers = [...available].filter((name) => !listed.has(name));
  if (leftovers.length > 0) {
    sections.push({
      id: 'other',
      title: 'Other',
      hint: '',
      fields: leftovers,
      items: leftovers.map((name) => ({ name })),
    });
  }

  return sections.map((section, i) => ({
    ...section,
    number: i + 1,
    requiredFields: section.fields.filter((name) =>
      requiredNames.includes(name)
    ),
  }));
};

/**
 * The number of items of a section: the total of the arrays listed in its
 * `count` (e.g. `count: ['authors']`), or `null` when it does not count any.
 */
export const sectionCount = (section, formData) => {
  if (!section.count || section.count.length === 0) return null;
  return section.count.reduce((total, name) => {
    const value = (formData || {})[name];
    return total + (Array.isArray(value) ? value.length : 0);
  }, 0);
};

/** Names of the required top-level fields that have no value yet. */
export const missingRequired = (requiredNames, formData) =>
  requiredNames.filter((name) => isEmptyValue((formData || {})[name]));

export const hasSections = (uiSchema) =>
  !_isEmpty(uiSchema) && Array.isArray(uiSchema['custom:sections']);
