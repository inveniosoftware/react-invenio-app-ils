/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import { getUiOptions, titleId } from '@rjsf/utils';
import PropTypes from 'prop-types';
import React, { useContext } from 'react';
import { PropertyFilterContext } from './PropertyFilterContext';
import { MarcTag } from './MarcTag';
import { marcOf, schemaKey } from './rows';

/**
 * Object nested in a sectioned form (e.g. `imprint`): a sub heading followed
 * by its fields, one per line.
 */
export function NestedObjectRows({
  fieldPathId,
  uiSchema,
  title,
  properties,
  hideTitle,
  registry,
}) {
  // `ui:options.hideTitle`: the title is already shown by the section
  const filters = useContext(PropertyFilterContext);
  const only = filters[schemaKey(fieldPathId.path)];
  const visible = only
    ? properties.filter((prop) => only.includes(prop.name))
    : properties;
  const fieldTitle =
    hideTitle || getUiOptions(uiSchema).hideTitle
      ? ''
      : uiSchema['ui:title'] || title;
  return (
    <div className="rjsf-subgroup">
      {fieldTitle && (
        <div className="rjsf-subhead" id={titleId(fieldPathId)}>
          {fieldTitle}
          <code className="rjsf-key">{schemaKey(fieldPathId.path)}</code>
          <MarcTag marc={marcOf(registry.formContext, fieldPathId.path)} />
        </div>
      )}
      {visible.map((prop) => (
        <div className="rjsf-subgroup-item" key={prop.name}>
          {prop.content}
        </div>
      ))}
    </div>
  );
}

NestedObjectRows.propTypes = {
  fieldPathId: PropTypes.object.isRequired,
  uiSchema: PropTypes.object.isRequired,
  title: PropTypes.string,
  properties: PropTypes.array.isRequired,
  hideTitle: PropTypes.bool,
  registry: PropTypes.object.isRequired,
};

NestedObjectRows.defaultProps = { title: '', hideTitle: false };
