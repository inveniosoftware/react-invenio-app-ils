/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import { Templates } from '@rjsf/semantic-ui';
import PropTypes from 'prop-types';
import React, { useContext } from 'react';
import Overridable from 'react-overridable';
import { ArrayItemContext } from './arrays/ArrayItemContext';
import { MarcTag } from './MarcTag';
import { isRowField, marcOf, schemaKey } from './rows';

const DefaultFieldTemplate = Templates.FieldTemplate;

/**
 * Label | field row of the sectioned layout. The label cell holds the
 * accessible `<label>` (the widgets' own labels are hidden by CSS), the
 * required marker and, when "Schema keys" is on, the key in the schema.
 */
export const FieldRow = ({
  id,
  label,
  required,
  fieldPathId,
  marc,
  children,
}) => (
  <Overridable
    id="RJSFSections.FieldRow"
    id_={id}
    label={label}
    required={required}
    fieldPathId={fieldPathId}
  >
    <div className="rjsf-row">
      <label
        className={`rjsf-row-label ${required ? 'required' : ''}`}
        htmlFor={id}
      >
        <span className="rjsf-row-label-text">{label}</span>
        <code className="rjsf-key">{schemaKey(fieldPathId.path)}</code>
        <MarcTag marc={marc} />
      </label>
      <div className="rjsf-row-value">{children}</div>
    </div>
  </Overridable>
);

FieldRow.propTypes = {
  id: PropTypes.string.isRequired,
  label: PropTypes.string,
  required: PropTypes.bool,
  fieldPathId: PropTypes.object.isRequired,
  marc: PropTypes.string,
  children: PropTypes.node.isRequired,
};

FieldRow.defaultProps = { label: '', required: false, marc: undefined };

/**
 * FieldTemplate that falls back to the stock semantic-ui one, except for
 * the plain value fields of a sectioned form.
 */
export function RJSFFieldTemplate(props) {
  const {
    registry,
    schema,
    uiSchema,
    fieldPathId,
    hidden,
    label,
    id,
    required,
  } = props;
  const itemContext = useContext(ArrayItemContext);
  const row = isRowField({
    formContext: registry.formContext,
    schema,
    uiSchema,
    fieldPathId,
    itemContext,
  });
  if (hidden || !row || !label) {
    return <DefaultFieldTemplate {...props} />;
  }
  return (
    <FieldRow
      id={id}
      label={label}
      required={required}
      fieldPathId={fieldPathId}
      marc={marcOf(registry.formContext, fieldPathId.path)}
    >
      <DefaultFieldTemplate {...props} />
    </FieldRow>
  );
}

RJSFFieldTemplate.propTypes = {
  id: PropTypes.string.isRequired,
  registry: PropTypes.object.isRequired,
  schema: PropTypes.object.isRequired,
  uiSchema: PropTypes.object,
  fieldPathId: PropTypes.object.isRequired,
  hidden: PropTypes.bool,
  label: PropTypes.string,
  required: PropTypes.bool,
};

RJSFFieldTemplate.defaultProps = {
  uiSchema: {},
  hidden: false,
  label: '',
  required: false,
};
