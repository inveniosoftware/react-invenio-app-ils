/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import { invenioConfig } from '@config';
import { schema } from '@pages/backoffice/Document/DocumentEditor/schema';
import { uiSchema } from '@pages/backoffice/Document/DocumentEditor/uiSchema';
import React, { act } from 'react';
import { mount } from 'enzyme';
import { MemoryRouter } from 'react-router-dom';
import { RJSForm } from '../RJSForm';

const record = {
  title: 'Adapting Alpine municipalities to climate change',
  document_type: 'BOOK',
  publication_year: '2024',
  languages: ['ENG', 'FRE'],
  tags: ['climate'],
  authors: [
    { full_name: 'Reyes, Marta', roles: ['AUTHOR'] },
    { full_name: 'Novak, Jan' },
  ],
  identifiers: [{ scheme: 'ISBN', value: '9780000000000' }],
  imprint: { publisher: 'Versant', place: 'Grenoble' },
  curated: true,
  table_of_content: ['Intro', 'Methods'],
};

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
      query: () => ({ ...query, withKey: () => query, withSize: () => query }),
      list: () => new Promise(() => {}),
      get: () => new Promise(() => {}),
    },
  };
});

// mounts the form and returns its HTML once the effects have run
const render = async (formData, options) => {
  let wrapper;
  await act(async () => {
    wrapper = mount(
      <MemoryRouter>
        <RJSForm
          schema={schema()}
          uiSchema={uiSchema('Document - Edit #1', {
            breadcrumb: [
              { text: 'Documents', to: '/documents' },
              { text: '#1' },
            ],
            ...options,
          })}
          formData={formData}
          submitAction={() => {}}
          sendSuccessNotification={() => {}}
          successMessage="ok"
        />
      </MemoryRouter>
    );
  });
  wrapper.update();
  const html = wrapper.html();
  wrapper.unmount();
  return html;
};

describe('Document form in sections', () => {
  let html;
  beforeAll(async () => {
    html = await render(record);
  });

  it('renders the record bar with the status pills and the tabs', () => {
    expect(html).toContain('rjsf-record-bar');
    expect(html).toContain('Curated');
    expect(html).toContain('Public');
    expect(html).toContain('Documents');
    expect((html.match(/class="rjsf-tab-n"/g) || []).length).toBe(7);
  });

  it('has the tags in the description, not in the content', () => {
    const description = html.slice(
      html.indexOf('id="rjsf-section-description"'),
      html.indexOf('id="rjsf-section-authors"')
    );
    expect(description).toContain('id="root_tags"');
    expect(html.slice(html.indexOf('id="rjsf-section-content"'))).not.toContain(
      'id="root_tags"'
    );
  });

  it('shows the number of authors in the tab and in the header of the section', () => {
    expect(html).toMatch(/Authors<span class="rjsf-tab-count">2<\/span>/);
    expect(html).toMatch(
      /<h2>Authors<\/h2><span class="rjsf-block-count">2<\/span>/
    );
    // the other sections do not count
    expect((html.match(/rjsf-tab-count/g) || []).length).toBe(1);
    expect((html.match(/rjsf-block-count/g) || []).length).toBe(1);
  });

  it('gives each section its colour, in the tabs and in the blocks', () => {
    expect(html).toMatch(/<section class="rjsf-block rjsf-color-1"/);
    expect(html).toMatch(/<section class="rjsf-block rjsf-color-2"/);
    expect(html).toMatch(
      /<a href="#rjsf-section-description" class="rjsf-color-1 /
    );
  });

  it('renders the title as the label of a label | field row', () => {
    expect(html).toMatch(
      /<label[^>]*class="rjsf-row-label required"[^>]*><span[^>]*>Title/
    );
  });

  it('renders the arrays with their layouts', () => {
    expect(html).toContain('rjsf-multiselect'); // languages, tags
    expect(html).toContain('rjsf-array-table'); // identifiers
    expect(html).toContain('rjsf-array-cards'); // authors
    expect(html).toContain('rjsf-array-list'); // table of contents
    expect(html).toContain('Reyes, Marta'); // author card title
  });

  it('renders every array with a layout, so no stock "+" button is left', () => {
    expect(html).not.toContain('title="Add Item"');
    expect(html).toContain('+ Add entry'); // table of contents
    expect(html).toContain('+ Add abstract');
  });

  it('shows one card per author with reorder and remove buttons', () => {
    expect((html.match(/class="rjsf-card"/g) || []).length).toBe(2);
    expect(html).toContain('aria-label="Move up"');
    expect(html).toContain('aria-label="Remove"');
  });

  it('lays the fields of an author out as rows, one per line, in a sensible order', () => {
    const start = html.indexOf('class="rjsf-card"');
    const card = html.slice(
      start,
      html.indexOf('class="rjsf-card"', start + 1)
    );
    expect(card).toMatch(/rjsf-row-label required[^>]*><span[^>]*>Full name/);
    expect(card).toContain('rjsf-row-label'); // Type, Roles
    expect(card).not.toContain('ui grid'); // no 16 columns grid any more
    const position = (label) => card.indexOf(label);
    expect(position('Full name')).toBeLessThan(position('Type'));
    expect(position('Type')).toBeLessThan(position('Roles'));
    expect(position('Roles')).toBeLessThan(position('Alternative names'));
    expect(position('Alternative names')).toBeLessThan(position('Identifiers'));
    expect(position('Identifiers')).toBeLessThan(position('Affiliations'));
  });

  it('shows the arrays of an author plain, without the colour of the section', () => {
    const start = html.indexOf('class="rjsf-card"');
    const card = html.slice(
      start,
      html.indexOf('class="rjsf-card"', start + 1)
    );
    expect(card).toContain('rjsf-array-plain');
  });

  it('does not render the Submit / Discard buttons at the bottom', () => {
    expect(html).not.toContain('>Discard<');
  });

  it('replaces the authors by the read-only message when there are too many', async () => {
    const tooMany = await render(
      { ...record, _tooManyAuthorsCustomField: 'A, B ...' },
      { tooManyAuthors: true }
    );
    expect(tooMany).not.toContain('Reyes, Marta'); // no author cards
    expect(tooMany).not.toContain('authors[]');
    expect(tooMany).toContain('A, B ...');
  });
});

describe('Document form: reordering and names of arrays', () => {
  let html;
  beforeAll(async () => {
    html = await render({
      ...record,
      keywords: [{ value: 'alps' }, { value: 'climate' }],
      subjects: [{ scheme: 'DEWEY', value: '551.6' }],
    });
  });

  it('lets the items of the arrays be moved up and down', () => {
    const content = html.slice(html.indexOf('id="rjsf-section-content"'));
    const keywords = content.slice(content.indexOf('keywords[]'));
    expect(keywords).toContain('aria-label="Move up"');
    expect(keywords).toContain('aria-label="Move down"');
  });

  it('calls the former subjects Classification and the keywords Subjects', () => {
    expect(html).toMatch(/rjsf-array-title[^>]*>Classification</);
    expect(html).toMatch(/rjsf-array-title[^>]*>Subjects</);
    expect(html).toContain('+ Add classification');
    expect(html).toContain('+ Add subject');
    expect(html).not.toContain('Keywords');
  });
});

describe('Document form with MARC equivalents', () => {
  const original = invenioConfig.DOCUMENTS.editorMarc;
  let html;

  beforeAll(async () => {
    invenioConfig.DOCUMENTS.editorMarc = {
      title: '245__a',
      'authors.full_name': '100__a, 700__a',
      identifiers: '020__, 021__, 0247_',
      'identifiers.value': '021__a',
      'imprint.publisher': '260__b',
    };
    html = await render(record);
  });

  afterAll(() => {
    invenioConfig.DOCUMENTS.editorMarc = original;
  });

  it('offers the MARC toggle, next to the schema keys one', () => {
    expect(html).toContain('<label>MARC</label>');
    expect(html).toContain('<label>Schema keys</label>');
  });

  it('shows the tag in rows, in cards, in groups, in array bars and in table headers', () => {
    expect(html).toContain(
      '<code class="rjsf-marc" title="MARC 21">245__a</code>'
    );
    expect(html).toContain('100__a, 700__a'); // a field of an author card
    expect(html).toContain('>260__b<'); // a field of the imprint
    expect(html).toContain('>020__, 021__, 0247_<'); // the bar of an array
    expect(html).toContain('>021__a<'); // the column of a table
  });

  it('does not show it until asked (the toggle sets a class on the form)', () => {
    expect(html).toMatch(/class="rjsf-sections\s+"/);
  });
});

describe('Document form without MARC equivalents configured', () => {
  it('has no MARC toggle', async () => {
    const html = await render(record);
    expect(html).not.toContain('<label>MARC</label>');
    expect(html).not.toContain('rjsf-marc');
  });
});

describe('Document form without any value', () => {
  let html;
  beforeAll(async () => {
    html = await render({});
  });

  it('starts with no language chip (minItems does not add an empty one)', () => {
    const start = html.indexOf('id="root_languages"');
    const field = html.slice(start, start + 600);
    expect(start).toBeGreaterThan(-1);
    expect(field).not.toContain('class="ui label');
  });

  it('starts without an empty author card, and says one is needed', () => {
    expect(html).not.toContain('class="rjsf-card"');
    expect(html).toContain('No author yet');
    expect(html).toContain('Required: 5 missing');
  });
});

describe('Document form with extensions in their own section', () => {
  const original = invenioConfig.DOCUMENTS.extensions;
  let html;

  beforeAll(async () => {
    invenioConfig.DOCUMENTS.extensions = {
      label: 'CERN',
      sections: [
        {
          id: 'standard',
          label: 'Standard review',
          fields: ['standard_review_expert', 'standard_review_checkdate'],
        },
      ],
      fields: {
        unit_accelerator: { label: 'Accelerators', type: 'string' },
        standard_review_expert: { label: 'Review expert', type: 'string' },
        standard_review_checkdate: { label: 'Check date', type: 'date' },
      },
    };
    html = await render({
      ...record,
      extensions: { unit_accelerator: 'LHC', standard_review_expert: 'Jo' },
    });
  });

  afterAll(() => {
    invenioConfig.DOCUMENTS.extensions = original;
  });

  it('adds one section for CERN and one for the standard review', () => {
    expect((html.match(/class="rjsf-tab-n"/g) || []).length).toBe(9);
    expect(html).toContain('id="rjsf-section-extensions"');
    expect(html).toContain('id="rjsf-section-extensions-standard"');
    expect(html).toMatch(/<h2>Standard review<\/h2>/);
  });

  it('shows each field in one section only', () => {
    const count = (id) =>
      (html.match(new RegExp(`id="${id}"`, 'g')) || []).length;
    expect(count('root_extensions_unit_accelerator')).toBe(1);
    expect(count('root_extensions_standard_review_expert')).toBe(1);
    expect(count('root_extensions_standard_review_checkdate')).toBe(1);
  });

  it('puts the fields in the section they belong to', () => {
    const split = html.split('id="rjsf-section-extensions-standard"');
    expect(split[0]).toContain('root_extensions_unit_accelerator');
    expect(split[0]).not.toContain('root_extensions_standard_review_expert');
    expect(split[1]).toContain('root_extensions_standard_review_expert');
    expect(split[1]).not.toContain('root_extensions_unit_accelerator');
  });
});

describe('Document form with extensions (e.g. CERN fields)', () => {
  const original = invenioConfig.DOCUMENTS.extensions;
  let html;

  beforeAll(async () => {
    invenioConfig.DOCUMENTS.extensions = {
      label: 'CERN',
      fields: {
        unit_accelerator: { label: 'Accelerators', type: 'string' },
        unit_experiment: {
          label: 'Experiments',
          type: 'array',
          items: { label: 'Experiment', type: 'string' },
        },
        unit_institution: {
          label: 'Institutions',
          type: 'array',
          items: {
            label: 'Institution',
            type: 'string',
            widget: 'vocabulary',
            vocabularyType: 'document_institutions',
          },
        },
        standard_review_checkdate: {
          label: 'Standard - Review check date',
          type: 'date',
        },
      },
    };
    html = await render({
      ...record,
      extensions: { unit_experiment: ['ATLAS'], unit_accelerator: 'LHC' },
    });
  });

  afterAll(() => {
    invenioConfig.DOCUMENTS.extensions = original;
  });

  it('adds a section with the label of the extensions', () => {
    expect((html.match(/class="rjsf-tab-n"/g) || []).length).toBe(8);
    expect(html).toContain('id="rjsf-section-extensions"');
    expect(html).toMatch(/<h2>CERN<\/h2>/);
  });

  it('does not repeat the title inside the section', () => {
    expect(html).not.toMatch(/class="rjsf-subhead"[^>]*>CERN/);
  });

  it('renders the fields as rows, the arrays as multi selects', () => {
    expect(html).toContain('for="root_extensions_unit_accelerator"');
    expect(html).toContain('id="root_extensions_unit_experiment"');
    expect(html).toContain('id="root_extensions_unit_institution"');
    expect(html).toContain('ATLAS');
  });
});

describe('Status pills of the record bar', () => {
  // rjsf clones the form data on every change; jsdom has no structuredClone
  const { structuredClone: original } = global;
  beforeAll(() => {
    if (!global.structuredClone) {
      global.structuredClone = (value) =>
        value === undefined ? value : JSON.parse(JSON.stringify(value));
    }
  });
  afterAll(() => {
    global.structuredClone = original;
  });

  let wrapper;
  beforeEach(async () => {
    await act(async () => {
      wrapper = mount(
        <MemoryRouter>
          <RJSForm
            schema={schema()}
            uiSchema={uiSchema('Document - Edit #1')}
            formData={{ ...record, curated: true, restricted: false }}
            submitAction={() => {}}
            sendSuccessNotification={() => {}}
            successMessage="ok"
          />
        </MemoryRouter>
      );
    });
    wrapper.update();
  });

  afterEach(() => wrapper.unmount());

  const pill = (label) =>
    wrapper
      .find('button.rjsf-pill-toggle')
      .filterWhere((button) => button.text() === label);

  const checkbox = (name) => wrapper.find(`input#root_${name}`);

  it('renders curated and restricted as switches, required as a plain pill', () => {
    expect(pill('Curated').prop('aria-checked')).toBe(true);
    expect(pill('Public').prop('aria-checked')).toBe(false);
    expect(wrapper.find('button.rjsf-pill-toggle')).toHaveLength(2);
    expect(wrapper.find('span.rjsf-pill').text()).toMatch(/^Required/);
  });

  it('toggles the field when the pill is clicked', async () => {
    await act(async () => {
      pill('Public').simulate('click');
    });
    wrapper.update();
    expect(pill('Restricted').prop('aria-checked')).toBe(true);
    expect(checkbox('restricted').prop('checked')).toBe(true);

    await act(async () => {
      pill('Curated').simulate('click');
    });
    wrapper.update();
    expect(pill('Not curated').prop('aria-checked')).toBe(false);
    expect(checkbox('curated').prop('checked')).toBe(false);
  });
});
