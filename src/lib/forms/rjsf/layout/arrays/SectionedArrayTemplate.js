/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import { getUiOptions } from '@rjsf/utils';
import PropTypes from 'prop-types';
import React, { useContext } from 'react';
import Overridable from 'react-overridable';
import { MarcTag } from '../MarcTag';
import { isInCard, isLeafSchema, marcOf, schemaKey } from '../rows';
import { ArrayItemContext } from './ArrayItemContext';
import { gridTemplate, resolveColumns, TOOLS_WIDTH } from './columns';

export const LAYOUTS = ['table', 'list', 'chips', 'cards'];

/**
 * The layout of an array in a sectioned form: the one set in
 * `ui:options.layout`, otherwise the one that fits its items: a table for flat
 * objects, cards for the other objects and a list for plain values. Returns
 * `null` outside a sectioned form, which keeps the stock rendering.
 */
export const resolveArrayLayout = ({ formContext, uiSchema, itemSchema }) => {
  if (!(formContext && formContext.sectioned)) return null;
  const { layout } = getUiOptions(uiSchema);
  if (LAYOUTS.includes(layout)) return layout;
  if (!itemSchema || itemSchema.type !== 'object') return 'list';
  const properties = Object.values(itemSchema.properties || {});
  return properties.every((property) => isLeafSchema(property))
    ? 'table'
    : 'cards';
};

/**
 * True when an array has to be rendered with one of the sectioned layouts.
 * `schema` is the schema of the array (of its items for an item template).
 */
export const hasArrayLayout = ({ registry, uiSchema, schema, isItem }) =>
  resolveArrayLayout({
    formContext: registry.formContext,
    uiSchema,
    itemSchema: isItem ? schema : schema && schema.items,
  }) !== null;

const AddButton = ({ onClick, label }) => (
  <button type="button" className="rjsf-add" onClick={onClick}>
    + Add{label ? ` ${label}` : ''}
  </button>
);

AddButton.propTypes = {
  onClick: PropTypes.func.isRequired,
  label: PropTypes.string,
};

AddButton.defaultProps = { label: '' };

/**
 * Array of a sectioned form: a bar with the title, the number of items and
 * the "Add" button, followed by the items. How the items look is set by
 * `ui:options.layout`: table | list | chips | cards.
 */
export function SectionedArrayTemplate(props) {
  const {
    title,
    items,
    canAdd,
    onAddClick,
    uiSchema,
    schema,
    required,
    fieldPathId,
    disabled,
    readonly,
    rawErrors,
    registry,
  } = props;
  const options = getUiOptions(uiSchema);
  const layout = resolveArrayLayout({
    formContext: registry.formContext,
    uiSchema,
    itemSchema: schema.items,
  });
  const editable = canAdd && !disabled && !readonly;
  const columns =
    layout === 'table' ? resolveColumns(schema.items, options) : [];
  const empty = items.length === 0;
  // an array of a section is a coloured box; one inside a card is plain
  const itemContext = useContext(ArrayItemContext);
  const plain = isInCard(itemContext, fieldPathId.path);

  return (
    <Overridable id="RJSFSections.Array" {...props}>
      <div
        className={`rjsf-array rjsf-array-${layout} ${plain ? 'rjsf-array-plain' : ''} ${
          options.bare ? 'rjsf-array-bare' : ''
        }`}
      >
        <div className="rjsf-array-bar">
          <span className={`rjsf-array-title ${required ? 'required' : ''}`}>
            {title}
          </span>
          <span className="rjsf-array-count">{items.length}</span>
          <code className="rjsf-key">{`${schemaKey(fieldPathId.path)}[]`}</code>
          <MarcTag marc={marcOf(registry.formContext, fieldPathId.path)} />
          {layout !== 'chips' && editable && (
            <AddButton onClick={onAddClick} label={options.itemLabel} />
          )}
        </div>

        {layout === 'table' && !empty && (
          <div
            className="rjsf-array-head"
            style={{ gridTemplateColumns: `minmax(0, 1fr) ${TOOLS_WIDTH}` }}
          >
            <div
              className="rjsf-cells"
              style={{ gridTemplateColumns: gridTemplate(columns) }}
            >
              {columns.map((column) => (
                <span
                  key={column.name}
                  className={column.required ? 'required' : ''}
                >
                  {column.title}
                  <MarcTag
                    marc={marcOf(registry.formContext, [
                      ...fieldPathId.path,
                      column.name,
                    ])}
                  />
                </span>
              ))}
            </div>
            <span />
          </div>
        )}

        <div className="rjsf-array-items">
          {items}
          {layout === 'chips' && editable && (
            <AddButton onClick={onAddClick} label={options.itemLabel} />
          )}
        </div>

        {empty && (
          <div className="rjsf-array-empty">
            {options.emptyText || 'Nothing added yet.'}
          </div>
        )}
        {rawErrors && rawErrors.length > 0 && (
          <div className="rjsf-array-errors" role="alert">
            {rawErrors.join(' ')}
          </div>
        )}
      </div>
    </Overridable>
  );
}

SectionedArrayTemplate.propTypes = {
  title: PropTypes.string,
  items: PropTypes.array.isRequired,
  canAdd: PropTypes.bool,
  onAddClick: PropTypes.func.isRequired,
  uiSchema: PropTypes.object.isRequired,
  schema: PropTypes.object.isRequired,
  required: PropTypes.bool,
  fieldPathId: PropTypes.object.isRequired,
  registry: PropTypes.object.isRequired,
  disabled: PropTypes.bool,
  readonly: PropTypes.bool,
  rawErrors: PropTypes.array,
};

SectionedArrayTemplate.defaultProps = {
  title: '',
  canAdd: false,
  required: false,
  disabled: false,
  readonly: false,
  rawErrors: [],
};
