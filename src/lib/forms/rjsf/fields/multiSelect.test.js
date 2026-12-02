/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import {
  appendUnique,
  cleanValues,
  matchOption,
  splitTokens,
} from './multiSelect';

const languages = [
  { value: 'pol', text: 'Polish (pol)' },
  { value: 'fre', text: 'French (fre)' },
  { value: 'fin', text: 'Finnish (fin)' },
];

describe('splitTokens', () => {
  it('returns the tokens ended by a comma and the one being typed', () => {
    expect(splitTokens('pol, fre, en')).toEqual({
      complete: ['pol', 'fre'],
      pending: 'en',
    });
  });

  it('has no complete token without a comma', () => {
    expect(splitTokens('pol')).toEqual({ complete: [], pending: 'pol' });
  });

  it('ignores empty tokens', () => {
    expect(splitTokens('pol,, ,fre,')).toEqual({
      complete: ['pol', 'fre'],
      pending: '',
    });
  });
});

describe('matchOption', () => {
  it('matches the key, ignoring case', () => {
    expect(matchOption(languages, 'POL').value).toBe('pol');
  });

  it('matches the text with or without its parenthesised code', () => {
    expect(matchOption(languages, 'French (fre)').value).toBe('fre');
    expect(matchOption(languages, 'french').value).toBe('fre');
  });

  it('takes the only candidate of a search result', () => {
    expect(matchOption([languages[0]], 'pols').value).toBe('pol');
  });

  it('does not guess between several candidates', () => {
    expect(matchOption(languages, 'fi')).toBeNull();
  });

  it('does not match an empty token', () => {
    expect(matchOption(languages, '  ')).toBeNull();
  });
});

describe('appendUnique', () => {
  it('does not add a value twice', () => {
    expect(appendUnique(['pol'], 'pol')).toEqual(['pol']);
    expect(appendUnique(['pol'], 'fre')).toEqual(['pol', 'fre']);
  });
});

describe('cleanValues', () => {
  it('drops the empty placeholders rjsf adds for minItems', () => {
    expect(cleanValues([undefined])).toEqual([]);
    expect(cleanValues([''])).toEqual([]);
    expect(cleanValues(['eng', '', null])).toEqual(['eng']);
  });

  it('copes with a missing value', () => {
    expect(cleanValues(undefined)).toEqual([]);
  });
});
