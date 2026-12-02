/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import { resolveArrayLayout } from './SectionedArrayTemplate';

const sectioned = { sectioned: true };

describe('resolveArrayLayout', () => {
  it('keeps the stock rendering outside a sectioned form', () => {
    expect(
      resolveArrayLayout({
        formContext: {},
        uiSchema: { 'ui:options': { layout: 'table' } },
        itemSchema: { type: 'string' },
      })
    ).toBeNull();
  });

  it('uses the layout of the uiSchema', () => {
    expect(
      resolveArrayLayout({
        formContext: sectioned,
        uiSchema: { 'ui:options': { layout: 'chips' } },
        itemSchema: { type: 'object', properties: { a: { type: 'string' } } },
      })
    ).toBe('chips');
  });

  it('defaults to a list for plain values', () => {
    expect(
      resolveArrayLayout({
        formContext: sectioned,
        uiSchema: {},
        itemSchema: { type: 'string' },
      })
    ).toBe('list');
  });

  it('defaults to a table for flat objects', () => {
    expect(
      resolveArrayLayout({
        formContext: sectioned,
        uiSchema: {},
        itemSchema: {
          type: 'object',
          properties: { a: { type: 'string' }, b: { type: 'number' } },
        },
      })
    ).toBe('table');
  });

  it('defaults to cards for objects holding objects or arrays', () => {
    expect(
      resolveArrayLayout({
        formContext: sectioned,
        uiSchema: {},
        itemSchema: {
          type: 'object',
          properties: { a: { type: 'string' }, b: { type: 'array' } },
        },
      })
    ).toBe('cards');
  });
});
