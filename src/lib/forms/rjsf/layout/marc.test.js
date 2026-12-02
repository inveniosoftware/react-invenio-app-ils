/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import { marcOf } from './rows';

const formContext = {
  marc: {
    title: '245__a',
    'authors.full_name': '100__a, 700__a',
    'imprint.publisher': '260__b',
  },
};

describe('marcOf', () => {
  it('finds the MARC tag of a field by its schema key', () => {
    expect(marcOf(formContext, ['title'])).toBe('245__a');
    expect(marcOf(formContext, ['imprint', 'publisher'])).toBe('260__b');
  });

  it('ignores the array indexes of the path', () => {
    expect(marcOf(formContext, ['authors', 3, 'full_name'])).toBe(
      '100__a, 700__a'
    );
  });

  it('is undefined for a field without equivalent, or without any mapping', () => {
    expect(marcOf(formContext, ['curated'])).toBeUndefined();
    expect(marcOf({}, ['title'])).toBeUndefined();
    expect(marcOf(undefined, ['title'])).toBeUndefined();
  });
});
