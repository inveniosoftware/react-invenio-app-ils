/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import { getUiOptions } from '@rjsf/utils';
import { Templates } from '@rjsf/semantic-ui';
import _get from 'lodash/get';
import PropTypes from 'prop-types';
import React from 'react';
import Overridable from 'react-overridable';
import { Icon } from 'semantic-ui-react';
import { schemaKey } from '../rows';
import { ArrayItemContext } from './ArrayItemContext';
import { gridTemplate, resolveColumns, TOOLS_WIDTH } from './columns';
import { resolveArrayLayout } from './SectionedArrayTemplate';

const StockArrayFieldItemTemplate = Templates.ArrayFieldItemTemplate;

const ToolButton = ({ icon, label, onClick, disabled, danger }) => (
  <button
    type="button"
    className={`rjsf-icon ${danger ? 'del' : ''}`}
    aria-label={label}
    title={label}
    disabled={disabled}
    onClick={onClick}
  >
    <Icon name={icon} fitted />
  </button>
);

ToolButton.propTypes = {
  icon: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  onClick: PropTypes.func,
  disabled: PropTypes.bool,
  danger: PropTypes.bool,
};

ToolButton.defaultProps = {
  onClick: undefined,
  disabled: false,
  danger: false,
};

/** Move up / move down / remove, only the ones the array allows. */
export const ItemTools = ({ buttonsProps, disabled, readonly }) => {
  if (disabled || readonly) return null;
  const {
    hasMoveUp,
    hasMoveDown,
    hasRemove,
    onMoveUpItem,
    onMoveDownItem,
    onRemoveItem,
    index,
    totalItems,
  } = buttonsProps;
  const orderable = hasMoveUp || hasMoveDown;
  return (
    <div className="rjsf-item-tools">
      {orderable && (
        <>
          <ToolButton
            icon="arrow up"
            label="Move up"
            disabled={!hasMoveUp || index === 0}
            onClick={onMoveUpItem}
          />
          <ToolButton
            icon="arrow down"
            label="Move down"
            disabled={!hasMoveDown || index === totalItems - 1}
            onClick={onMoveDownItem}
          />
        </>
      )}
      {hasRemove && (
        <ToolButton
          icon="trash alternate outline"
          label="Remove"
          danger
          onClick={onRemoveItem}
        />
      )}
    </div>
  );
};

ItemTools.propTypes = {
  buttonsProps: PropTypes.object.isRequired,
  disabled: PropTypes.bool,
  readonly: PropTypes.bool,
};

ItemTools.defaultProps = { disabled: false, readonly: false };

const pad = (n) => String(n).padStart(2, '0');

/** Text shown in the header of a card: a field of the item, e.g. `full_name`. */
const cardTitle = (children, field, index) => {
  const formData = children && children.props && children.props.formData;
  const value = field && _get(formData, field);
  return value || `Item ${index + 1}`;
};

/**
 * Item of a sectioned array. Only the arrays with a `ui:options.layout` are
 * affected, the others use the stock semantic-ui template.
 */
export function RJSFArrayFieldItemTemplate(props) {
  const {
    children,
    buttonsProps,
    parentUiSchema,
    schema,
    index,
    disabled,
    readonly,
    registry,
  } = props;

  const layout = resolveArrayLayout({
    formContext: registry.formContext,
    uiSchema: parentUiSchema,
    itemSchema: schema,
  });
  if (!layout) {
    return <StockArrayFieldItemTemplate {...props} />;
  }

  const options = getUiOptions(parentUiSchema);
  const columns =
    layout === 'table' ? resolveColumns(schema, options) : undefined;
  const context = {
    layout,
    columns,
    itemPathKey: schemaKey(buttonsProps.fieldPathId.path),
  };
  const tools = (
    <ItemTools
      buttonsProps={buttonsProps}
      disabled={disabled}
      readonly={readonly}
    />
  );

  let item;
  if (layout === 'chips') {
    item = (
      <div className="rjsf-chip">
        <div className="rjsf-chip-body">{children}</div>
        {tools}
      </div>
    );
  } else if (layout === 'cards') {
    item = (
      <div className="rjsf-card">
        <div className="rjsf-card-head">
          <span className="rjsf-card-n">{pad(index + 1)}</span>
          <span className="rjsf-card-title">
            {cardTitle(children, options.cardTitle, index)}
          </span>
          {tools}
        </div>
        <div className="rjsf-card-body">{children}</div>
      </div>
    );
  } else {
    // table | list: the fields, then the buttons
    item = (
      <div
        className="rjsf-array-row"
        style={{ gridTemplateColumns: `minmax(0, 1fr) ${TOOLS_WIDTH}` }}
      >
        <div className="rjsf-array-row-fields">{children}</div>
        {tools}
      </div>
    );
  }

  return (
    <Overridable id="RJSFSections.ArrayItem" {...props}>
      <ArrayItemContext.Provider value={context}>
        {item}
      </ArrayItemContext.Provider>
    </Overridable>
  );
}

RJSFArrayFieldItemTemplate.propTypes = {
  children: PropTypes.node.isRequired,
  buttonsProps: PropTypes.object.isRequired,
  parentUiSchema: PropTypes.object,
  schema: PropTypes.object,
  index: PropTypes.number.isRequired,
  disabled: PropTypes.bool,
  readonly: PropTypes.bool,
  registry: PropTypes.object.isRequired,
};

RJSFArrayFieldItemTemplate.defaultProps = {
  parentUiSchema: {},
  schema: {},
  disabled: false,
  readonly: false,
};

/** Cells of a table row: the properties of the item, in column order. */
export function TableCells({ properties, columns }) {
  const byName = Object.fromEntries(properties.map((p) => [p.name, p]));
  return (
    <div
      className="rjsf-cells"
      style={{ gridTemplateColumns: gridTemplate(columns) }}
    >
      {columns.map((column) => (
        <div className="rjsf-cell" key={column.name}>
          {byName[column.name] ? byName[column.name].content : null}
        </div>
      ))}
    </div>
  );
}

TableCells.propTypes = {
  properties: PropTypes.array.isRequired,
  columns: PropTypes.array.isRequired,
};
