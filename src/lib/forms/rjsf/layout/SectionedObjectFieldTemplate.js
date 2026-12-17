/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import _isEmpty from 'lodash/isEmpty';
import PropTypes from 'prop-types';
import React, { useState } from 'react';
import { RecordBar } from './RecordBar';
import { SectionBlock } from './SectionBlock';
import { SectionTabs } from './SectionTabs';
import { missingRequired, resolveSections, sectionCount } from './sections';

/**
 * Root ObjectFieldTemplate of a form rendered in sections.
 *
 * Configured through the root uiSchema:
 * - `custom:sections`: `[{ id, title, hint, fields, grid? }]`
 * - `custom:marc`: `{ 'schema.key': 'MARC tag' }`, shown on demand
 * - `custom:hiddenFields`: names of schema properties that must not be rendered
 * - `custom:bar`: `{ breadcrumb: [{text, to?}], pills: [...] }`
 * - `custom:root['custom:formTitle']`: the record title shown in the bar
 *
 * Pills: `{ key, field, trueLabel, falseLabel, trueTone, falseTone }` shows a
 * boolean field of the record as a switch: clicking it toggles the field
 * (unless the field is not rendered, disabled or read-only). The "required"
 * pill (`{ key: 'required' }`) counts the required fields still empty.
 *
 * The form buttons come through `formContext`: `{ onCancel, isLoading }`.
 */

/**
 * A function that sets the value of the top-level field `name`, using the
 * `onChange` rjsf gives to the field itself; `null` when it cannot be edited.
 * The `fieldPathId` of `content` is the one of the parent object: rjsf adds
 * the name of the property to it.
 */
const fieldSetter = (
  properties,
  name,
  { disabled, readonly, idSeparator = '_' } = {}
) => {
  const property = properties.find((p) => p.name === name);
  if (!property || property.hidden || disabled || readonly) return null;
  const {
    onChange,
    fieldPathId,
    uiSchema = {},
  } = (property.content && property.content.props) || {};
  if (!onChange || uiSchema['ui:disabled'] || uiSchema['ui:readonly']) {
    return null;
  }
  const parent = fieldPathId || { path: [], $id: 'root' };
  const path = [...(parent.path || []), name];
  const id = `${parent.$id}${idSeparator}${name}`;
  return (value) => onChange(value, path, undefined, id);
};

const buildPills = (pillsConfig, formData, missing, properties, state) =>
  pillsConfig.map((pill) => {
    if (pill.key === 'required') {
      return missing.length > 0
        ? {
            key: pill.key,
            tone: 'warn',
            label: `Required: ${missing.length} missing`,
          }
        : { key: pill.key, tone: 'ok', label: 'Required: complete' };
    }
    const value = !!(formData || {})[pill.field];
    const setValue = fieldSetter(properties, pill.field, state);
    return {
      key: pill.key,
      tone: (value ? pill.trueTone : pill.falseTone) || 'neutral',
      label: value ? pill.trueLabel : pill.falseLabel,
      value,
      // what the pill turns into when clicked, for its tooltip
      nextLabel: value ? pill.falseLabel : pill.trueLabel,
      onToggle: setValue ? () => setValue(!value) : null,
    };
  });

export function SectionedObjectFieldTemplate(props) {
  const {
    uiSchema,
    schema,
    formData,
    registry,
    disabled,
    readonly,
    properties,
  } = props;
  const [showKeys, setShowKeys] = useState(false);
  const [showMarc, setShowMarc] = useState(false);
  const hasMarc = !_isEmpty(uiSchema['custom:marc']);
  const { onCancel, isLoading } = registry.formContext || {};

  const required = schema.required || [];
  const sections = resolveSections(
    uiSchema['custom:sections'],
    properties,
    required,
    uiSchema['custom:hiddenFields'] || []
  );
  const missing = missingRequired(required, formData);
  const counts = Object.fromEntries(
    sections.map((section) => [section.id, sectionCount(section, formData)])
  );
  const bar = uiSchema['custom:bar'] || {};
  const formTitle = (uiSchema['custom:root'] || {})['custom:formTitle'] || '';
  const title = (formData || {})[bar.titleField] || formTitle;

  return (
    <div
      className={`rjsf-sections ${showKeys ? 'show-keys' : ''} ${
        showMarc ? 'show-marc' : ''
      }`}
    >
      <RecordBar
        breadcrumb={bar.breadcrumb || []}
        title={title}
        pills={buildPills(bar.pills || [], formData, missing, properties, {
          disabled: disabled || !!isLoading,
          readonly,
          idSeparator: (registry.globalFormOptions || {}).idSeparator,
        })}
        showKeys={showKeys}
        onToggleKeys={setShowKeys}
        hasMarc={hasMarc}
        showMarc={showMarc}
        onToggleMarc={setShowMarc}
        onCancel={onCancel}
        isLoading={!!isLoading}
      >
        <SectionTabs sections={sections} missing={missing} counts={counts} />
      </RecordBar>
      <div className="rjsf-sections-body">
        {sections.map((section) => (
          <SectionBlock
            key={section.id}
            section={section}
            formProps={props}
            count={counts[section.id]}
          />
        ))}
      </div>
    </div>
  );
}

SectionedObjectFieldTemplate.propTypes = {
  uiSchema: PropTypes.object.isRequired,
  schema: PropTypes.object.isRequired,
  properties: PropTypes.array.isRequired,
  registry: PropTypes.object.isRequired,
  formData: PropTypes.object,
  disabled: PropTypes.bool,
  readonly: PropTypes.bool,
};

SectionedObjectFieldTemplate.defaultProps = {
  formData: {},
  disabled: false,
  readonly: false,
};
