/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import {
  hasSections,
  sectionCount,
  sectionColor,
  isEmptyValue,
  missingRequired,
  resolveSections,
} from './sections';

const props = (...names) => names.map((name) => ({ name, content: null }));

describe('resolveSections', () => {
  const config = [
    { id: 'a', title: 'A', fields: ['title', 'missing_field'] },
    { id: 'b', title: 'B', fields: ['authors'] },
    { id: 'empty', title: 'Empty', fields: ['not_in_schema'] },
  ];

  it('drops unknown fields and sections left without fields', () => {
    const sections = resolveSections(config, props('title', 'authors'));
    expect(sections.map((s) => s.id)).toEqual(['a', 'b']);
    expect(sections[0].fields).toEqual(['title']);
  });

  it('numbers sections after dropping the empty ones', () => {
    const sections = resolveSections(config, props('title', 'authors'));
    expect(sections.map((s) => s.number)).toEqual([1, 2]);
  });

  it('never hides a field that no section lists', () => {
    const sections = resolveSections(
      config,
      props('title', 'authors', 'extra')
    );
    const last = sections[sections.length - 1];
    expect(last.id).toEqual('other');
    expect(last.fields).toEqual(['extra']);
  });

  it('never renders hidden fields, not even in the "Other" section', () => {
    const sections = resolveSections(
      config,
      props('title', 'authors', 'tooMany'),
      [],
      ['tooMany', 'authors']
    );
    expect(sections.map((s) => s.id)).toEqual(['a']);
  });

  it('flags the required fields of each section', () => {
    const sections = resolveSections(config, props('title', 'authors'), [
      'authors',
    ]);
    expect(sections[0].requiredFields).toEqual([]);
    expect(sections[1].requiredFields).toEqual(['authors']);
  });
});

describe('resolveSections with object fields shown in parts', () => {
  const config = [
    { id: 'a', title: 'A', fields: [{ name: 'extensions', only: ['x'] }] },
    { id: 'b', title: 'B', fields: [{ name: 'extensions', only: ['y'] }] },
  ];

  it('lets several sections show different parts of the same field', () => {
    const sections = resolveSections(config, props('extensions'));
    expect(sections.map((s) => s.id)).toEqual(['a', 'b']);
    expect(sections[0].items).toEqual([{ name: 'extensions', only: ['x'] }]);
    expect(sections[1].items).toEqual([{ name: 'extensions', only: ['y'] }]);
  });

  it('does not report such a field as "Other"', () => {
    const sections = resolveSections(config, props('extensions'));
    expect(sections.map((s) => s.id)).not.toContain('other');
  });
});

describe('missingRequired', () => {
  it('counts empty strings, nulls and empty arrays, but not false or 0', () => {
    const required = ['title', 'authors', 'year', 'flag', 'count'];
    const formData = {
      title: '',
      authors: [],
      year: null,
      flag: false,
      count: 0,
    };
    expect(missingRequired(required, formData)).toEqual([
      'title',
      'authors',
      'year',
    ]);
  });

  it('handles missing form data', () => {
    expect(missingRequired(['title'], undefined)).toEqual(['title']);
  });
});

describe('helpers', () => {
  it('isEmptyValue', () => {
    expect(isEmptyValue(undefined)).toBe(true);
    expect(isEmptyValue(['a'])).toBe(false);
  });

  it('hasSections only for a sections config', () => {
    expect(hasSections({ 'custom:sections': [] })).toBe(true);
    expect(hasSections({ 'custom:grid': [] })).toBe(false);
    expect(hasSections(undefined)).toBe(false);
  });
});

describe('sectionColor', () => {
  it('gives the sections the colours 1 to 7, then starts over', () => {
    expect([1, 2, 7, 8, 9].map(sectionColor)).toEqual([1, 2, 7, 1, 2]);
  });
});

describe('sectionCount', () => {
  const formData = { authors: [{}, {}, {}], tags: ['a'], title: 'x' };

  it('counts the items of the arrays of the section', () => {
    expect(sectionCount({ count: ['authors'] }, formData)).toBe(3);
    expect(sectionCount({ count: ['authors', 'tags'] }, formData)).toBe(4);
  });

  it('is 0 for an empty or missing array, and null when the section does not count', () => {
    expect(sectionCount({ count: ['authors'] }, {})).toBe(0);
    expect(sectionCount({ count: ['authors'] }, undefined)).toBe(0);
    expect(sectionCount({ fields: ['title'] }, formData)).toBeNull();
    expect(sectionCount({ count: [] }, formData)).toBeNull();
  });

  it('ignores a field that is not an array', () => {
    expect(sectionCount({ count: ['title'] }, formData)).toBe(0);
  });
});
