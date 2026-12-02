/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import { vocabularyApi } from '@api/vocabularies';
import { getUiOptions } from '@rjsf/utils';
import _debounce from 'lodash/debounce';
import PropTypes from 'prop-types';
import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Dropdown } from 'semantic-ui-react';
import { ArrayItemContext } from '../layout/arrays/ArrayItemContext';
import { isRowField } from '../layout/rows';
import {
  appendUnique,
  cleanValues,
  matchOption,
  splitTokens,
} from './multiSelect';

const SEARCH_DELAY = 250;

const serialize = (hit) => ({
  key: hit.metadata.key,
  value: hit.metadata.key,
  text: hit.metadata.text,
});

const searchVocabulary = async (type, text) => {
  const query = vocabularyApi
    .query()
    .withSearchText(`*${text}*`)
    .withType(type)
    .qs();
  const response = await vocabularyApi.list(query);
  return response.data.hits.map(serialize);
};

const listVocabulary = async (type, size) => {
  let query = vocabularyApi.query().withType(type);
  if (size !== undefined) query = query.withSize(size);
  const response = await vocabularyApi.list(query.qs());
  return response.data.hits.map(serialize);
};

const getLabel = async (type, key) => {
  const query = vocabularyApi.query().withType(type).withKey(key).qs();
  const response = await vocabularyApi.list(query);
  return response.data.hits.length === 1
    ? serialize(response.data.hits[0])
    : null;
};

/**
 * An array of values edited in a single control: the values are chips inside
 * a search dropdown. Type and pick (or press Enter), or type several values
 * separated by commas: `pol, fre,` adds Polish and French.
 *
 * `ui:options`:
 * - `source`: `search` (default; searches a large vocabulary as you type),
 *   `all` (a small vocabulary, loaded at once) or `free` (plain text values).
 * - `vocabularyType`: the vocabulary, for `search` and `all`.
 * - `size`: how many entries to load for `all`.
 * - `placeholder`.
 *
 * The value stays a list of keys (or of the typed texts for `free`).
 */
export function RJSFMultiSelectField(props) {
  const {
    formData,
    onChange,
    uiSchema,
    schema,
    required,
    disabled,
    readonly,
    fieldPathId,
    registry,
  } = props;
  const options = getUiOptions(uiSchema);
  const { source = 'search', vocabularyType, size } = options;
  const values = useMemo(() => cleanValues(formData), [formData]);

  const [known, setKnown] = useState({}); // key -> text of what we have seen
  const [results, setResults] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const mounted = useRef(true);
  const valuesRef = useRef(values);
  valuesRef.current = values;
  // what the user is typing (the state is read after an `await`)
  const queryRef = useRef('');
  // the keys whose label was asked for (or is known): never asked twice
  const requested = useRef(new Set());

  const updateQuery = (text) => {
    queryRef.current = text;
    setQuery(text);
  };

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const remember = useCallback((entries) => {
    entries.forEach((e) => requested.current.add(e.value));
    setKnown((current) => ({
      ...current,
      ...Object.fromEntries(entries.map((e) => [e.value, e.text])),
    }));
  }, []);

  // `all`: load the vocabulary once
  useEffect(() => {
    if (source !== 'all') return;
    setLoading(true);
    setLoadError(false);
    listVocabulary(vocabularyType, size)
      .then((entries) => {
        if (!mounted.current) return;
        setResults(entries);
        remember(entries);
      })
      .catch(() => mounted.current && setLoadError(true))
      .finally(() => mounted.current && setLoading(false));
  }, [source, vocabularyType, size, remember]);

  // the texts of the values we do not know yet (for `all`, the ones that
  // were not in the list that was loaded)
  useEffect(() => {
    if (source === 'free' || (source === 'all' && loading)) return;
    values
      .filter((value) => !requested.current.has(value))
      .forEach((value) => {
        requested.current.add(value);
        getLabel(vocabularyType, value)
          .then((entry) => {
            if (mounted.current && entry) remember([entry]);
          })
          .catch(() => {});
      });
  }, [values, source, vocabularyType, loading, remember]);

  // rjsf 6: a field reports its change together with its path
  const commit = (next) =>
    onChange(
      next.length ? next : undefined,
      fieldPathId.path,
      undefined,
      fieldPathId.$id
    );

  const runSearch = useMemo(
    () =>
      _debounce(async (text) => {
        if (!text) {
          setResults([]);
          return;
        }
        setLoading(true);
        try {
          const entries = await searchVocabulary(vocabularyType, text);
          if (mounted.current) {
            setResults(entries);
            remember(entries);
          }
        } catch (error) {
          if (mounted.current) setResults([]);
        } finally {
          if (mounted.current) setLoading(false);
        }
      }, SEARCH_DELAY),
    [vocabularyType, remember]
  );

  useEffect(() => () => runSearch.cancel(), [runSearch]);

  /** Turns the completed tokens (`pol, fre,`) into values. */
  const resolveTokens = async (tokens) => {
    const found = [];
    const unresolved = [];
    for (const token of tokens) {
      if (source === 'free') {
        found.push(token);
        continue;
      }
      let candidates;
      if (source === 'all') {
        candidates = results;
      } else {
        try {
          candidates = await searchVocabulary(vocabularyType, token);
        } catch (error) {
          candidates = [];
        }
      }
      const match = matchOption(candidates, token);
      if (match) {
        remember([match]);
        found.push(match.value);
      } else {
        unresolved.push(token);
      }
    }
    if (mounted.current) {
      // the values are read now: the user may have changed them while the
      // searches were running
      commit(found.reduce(appendUnique, valuesRef.current));
    }
    return unresolved;
  };

  const handleSearchChange = async (e, { searchQuery }) => {
    const { complete, pending } = splitTokens(searchQuery);
    if (complete.length === 0) {
      updateQuery(searchQuery);
      if (source === 'search') runSearch(searchQuery.trim());
      return;
    }
    // keep what could not be resolved in the box, so the user can fix it
    updateQuery(pending);
    const unresolved = await resolveTokens(complete);
    if (mounted.current) {
      // what is in the box now, not what was there before the searches
      updateQuery([...unresolved, queryRef.current].filter(Boolean).join(', '));
    }
  };

  const handleChange = (e, { value }) => {
    commit(value);
    updateQuery('');
  };

  // the dropdown needs an option for every selected value to show its chip
  const dropdownOptions = useMemo(() => {
    const byValue = new Map();
    values.forEach((value) =>
      byValue.set(value, { key: value, value, text: known[value] || value })
    );
    results.forEach((entry) =>
      byValue.set(entry.value, {
        key: entry.value,
        value: entry.value,
        text: entry.text,
      })
    );
    return [...byValue.values()];
  }, [values, results, known]);

  const itemContext = useContext(ArrayItemContext);
  const inRow = isRowField({
    formContext: registry && registry.formContext,
    schema: { type: 'string' },
    fieldPathId,
    itemContext,
  });
  const placeholder =
    options.placeholder ||
    (source === 'free'
      ? 'Type a value and press Enter or comma…'
      : 'Type to search, separate several values with commas…');

  return (
    <div className="rjsf-multiselect">
      {!inRow && schema.title && (
        <label
          htmlFor={fieldPathId.$id}
          className={`rjsf-multiselect-label ${required ? 'required' : ''}`}
        >
          {schema.title}
        </label>
      )}
      <Dropdown
        fluid
        multiple
        selection
        search={source === 'search' ? (items) => items : true}
        allowAdditions={source === 'free'}
        additionLabel="Add "
        searchInput={{ id: fieldPathId.$id }}
        options={dropdownOptions}
        value={values}
        searchQuery={query}
        loading={loading}
        disabled={disabled || readonly}
        placeholder={placeholder}
        icon={source === 'free' ? '' : 'search'}
        noResultsMessage={
          source === 'free'
            ? null
            : loadError
              ? 'Error loading results.'
              : query
                ? 'No results found'
                : 'Type to search'
        }
        onSearchChange={handleSearchChange}
        onChange={handleChange}
        onAddItem={() => {}}
        onClose={() => updateQuery('')}
      />
    </div>
  );
}

RJSFMultiSelectField.propTypes = {
  formData: PropTypes.array,
  onChange: PropTypes.func.isRequired,
  uiSchema: PropTypes.object,
  schema: PropTypes.object,
  required: PropTypes.bool,
  disabled: PropTypes.bool,
  readonly: PropTypes.bool,
  fieldPathId: PropTypes.object.isRequired,
  registry: PropTypes.object,
};

RJSFMultiSelectField.defaultProps = {
  formData: [],
  uiSchema: {},
  schema: {},
  required: false,
  disabled: false,
  readonly: false,
  registry: { formContext: {} },
};
