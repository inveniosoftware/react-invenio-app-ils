/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

// Pure helpers of the multi select field (see RJSFMultiSelectField).

/**
 * Splits what was typed on commas. Every part but the last one is "complete"
 * (the user pressed `,` after it); the last one is still being typed.
 */
export const splitTokens = (query = '') => {
  const parts = query.split(',');
  const pending = parts.pop();
  return {
    complete: parts.map((part) => part.trim()).filter(Boolean),
    pending: pending.replace(/^\s+/, ''),
  };
};

// "Polish (pol)" -> "polish"
const bareText = (text = '') =>
  text
    .replace(/\s*\([^)]*\)\s*$/, '')
    .trim()
    .toLowerCase();

/**
 * Finds the option a typed token stands for: an exact match on the key, on
 * the text or on the text without its parenthesised code. Falls back to the
 * only candidate when there is exactly one. Never guesses between several.
 */
export const matchOption = (options, token) => {
  const needle = token.trim().toLowerCase();
  if (!needle) return null;
  const exact = options.find(
    (option) =>
      String(option.value).toLowerCase() === needle ||
      String(option.text).toLowerCase() === needle ||
      bareText(option.text) === needle
  );
  if (exact) return exact;
  return options.length === 1 ? options[0] : null;
};

/** Adds `value` to `values` unless it is already there. */
export const appendUnique = (values, value) =>
  values.includes(value) ? values : [...values, value];

/**
 * The values to show: rjsf fills an array up to its `minItems` with empty
 * placeholders (`undefined` or `''`), which are not values.
 */
export const cleanValues = (values) =>
  (Array.isArray(values) ? values : []).filter(
    (value) => value !== undefined && value !== null && value !== ''
  );
