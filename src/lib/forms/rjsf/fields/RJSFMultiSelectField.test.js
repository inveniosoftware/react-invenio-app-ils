/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import { mount } from 'enzyme';
import React, { act } from 'react';
import { Dropdown } from 'semantic-ui-react';
import { RJSFMultiSelectField } from './RJSFMultiSelectField';

jest.mock('@api/vocabularies', () => {
  const query = {
    withType: () => query,
    withKey: () => query,
    withSize: () => query,
    withSearchText: () => query,
    qs: () => '',
  };
  return {
    vocabularyApi: {
      query: () => query,
      list: () => new Promise(() => {}),
    },
  };
});

const fieldPathId = { $id: 'root_languages', path: ['languages'] };

const mountField = async (props = {}) => {
  const onChange = jest.fn();
  let wrapper;
  await act(async () => {
    wrapper = mount(
      <RJSFMultiSelectField
        schema={{ type: 'array', title: 'Languages' }}
        uiSchema={{
          'ui:options': { source: 'search', vocabularyType: 'language' },
        }}
        fieldPathId={fieldPathId}
        formData={['eng']}
        onChange={onChange}
        {...props}
      />
    );
  });
  wrapper.update();
  return { wrapper, onChange };
};

describe('RJSFMultiSelectField', () => {
  it('reports a change with its path and id, as rjsf 6 requires', async () => {
    const { wrapper, onChange } = await mountField();
    act(() => {
      wrapper
        .find(Dropdown)
        .props()
        .onChange(null, { value: ['eng', 'pol'] });
    });
    expect(onChange).toHaveBeenCalledWith(
      ['eng', 'pol'],
      ['languages'],
      undefined,
      'root_languages'
    );
  });

  it('reports undefined when the last value is removed', async () => {
    const { wrapper, onChange } = await mountField();
    act(() => {
      wrapper.find(Dropdown).props().onChange(null, { value: [] });
    });
    expect(onChange).toHaveBeenCalledWith(
      undefined,
      ['languages'],
      undefined,
      'root_languages'
    );
  });

  it('adds the values typed with commas in the free source', async () => {
    const { wrapper, onChange } = await mountField({
      formData: ['LHC'],
      uiSchema: { 'ui:options': { source: 'free' } },
    });
    await act(async () => {
      await wrapper
        .find(Dropdown)
        .props()
        .onSearchChange(null, { searchQuery: 'ATLAS, CMS, AL' });
    });
    expect(onChange).toHaveBeenCalledWith(
      ['LHC', 'ATLAS', 'CMS'],
      ['languages'],
      undefined,
      'root_languages'
    );
  });
});
