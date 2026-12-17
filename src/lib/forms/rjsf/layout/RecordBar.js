/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import PropTypes from 'prop-types';
import React from 'react';
import Overridable from 'react-overridable';
import { Link } from 'react-router-dom';
import { Button, Checkbox } from 'semantic-ui-react';

/**
 * Status pill. `tone` is one of ok | warn | neutral.
 */
export const Pill = ({ tone, children }) => (
  <span className={`rjsf-pill ${tone}`}>{children}</span>
);

Pill.propTypes = {
  tone: PropTypes.oneOf(['ok', 'warn', 'neutral']),
  children: PropTypes.node.isRequired,
};

Pill.defaultProps = { tone: 'neutral' };

/**
 * A status pill that is also a switch: it shows the state of a boolean field
 * with a small toggle and flips it on click (or Space / Enter).
 */
export const PillToggle = ({ tone, checked, label, nextLabel, onToggle }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    className={`rjsf-pill rjsf-pill-toggle ${tone} ${checked ? 'on' : 'off'}`}
    title={nextLabel ? `Click to mark as ${nextLabel.toLowerCase()}` : ''}
    onClick={onToggle}
  >
    <span className="rjsf-pill-switch" aria-hidden="true">
      <span className="rjsf-pill-knob" />
    </span>
    {label}
  </button>
);

PillToggle.propTypes = {
  tone: PropTypes.oneOf(['ok', 'warn', 'neutral']),
  checked: PropTypes.bool.isRequired,
  label: PropTypes.node.isRequired,
  nextLabel: PropTypes.string,
  onToggle: PropTypes.func.isRequired,
};

PillToggle.defaultProps = { tone: 'neutral', nextLabel: '' };

/**
 * Sticky record bar: breadcrumb, record title, status pills, schema keys
 * toggle and the Cancel / Save buttons. Save is a real submit button because
 * the bar is rendered inside the `<form>`.
 */
export const RecordBar = ({
  breadcrumb,
  title,
  pills,
  showKeys,
  onToggleKeys,
  hasMarc,
  showMarc,
  onToggleMarc,
  onCancel,
  isLoading,
  children,
}) => (
  <Overridable
    id="RJSFSections.RecordBar"
    breadcrumb={breadcrumb}
    title={title}
    pills={pills}
    showKeys={showKeys}
    onToggleKeys={onToggleKeys}
    hasMarc={hasMarc}
    showMarc={showMarc}
    onToggleMarc={onToggleMarc}
    onCancel={onCancel}
    isLoading={isLoading}
  >
    <header className="rjsf-record-bar">
      <div className="rjsf-record-bar-inner">
        <div className="rjsf-crumbs">
          {breadcrumb.map((crumb, i) => (
            <React.Fragment key={i}>
              {i > 0 && <span className="rjsf-crumbs-sep"> › </span>}
              {crumb.to ? (
                <Link to={crumb.to}>{crumb.text}</Link>
              ) : (
                <b>{crumb.text}</b>
              )}
            </React.Fragment>
          ))}
        </div>
        <div className="rjsf-record-title" title={title}>
          {title}
        </div>
        {pills.map((pill) =>
          pill.onToggle ? (
            <PillToggle
              key={pill.key}
              tone={pill.tone}
              checked={!!pill.value}
              label={pill.label}
              nextLabel={pill.nextLabel}
              onToggle={pill.onToggle}
            />
          ) : (
            <Pill key={pill.key} tone={pill.tone}>
              {pill.label}
            </Pill>
          )
        )}
        <div className="rjsf-record-actions">
          <Checkbox
            className="rjsf-keys-toggle"
            label="Schema keys"
            checked={showKeys}
            onChange={(_, { checked }) => onToggleKeys(checked)}
          />
          {hasMarc && (
            <Checkbox
              className="rjsf-keys-toggle"
              label="MARC"
              checked={showMarc}
              onChange={(_, { checked }) => onToggleMarc(checked)}
            />
          )}
          <Button
            type="button"
            size="small"
            content="Cancel"
            disabled={isLoading}
            onClick={onCancel}
          />
          <Button
            primary
            type="submit"
            name="submit"
            size="small"
            content="Save"
            loading={isLoading}
            disabled={isLoading}
          />
        </div>
      </div>
      {children}
    </header>
  </Overridable>
);

RecordBar.propTypes = {
  breadcrumb: PropTypes.arrayOf(
    PropTypes.shape({ text: PropTypes.string.isRequired, to: PropTypes.string })
  ),
  title: PropTypes.string,
  pills: PropTypes.array,
  showKeys: PropTypes.bool,
  onToggleKeys: PropTypes.func.isRequired,
  hasMarc: PropTypes.bool,
  showMarc: PropTypes.bool,
  onToggleMarc: PropTypes.func,
  onCancel: PropTypes.func,
  isLoading: PropTypes.bool,
  children: PropTypes.node,
};

RecordBar.defaultProps = {
  breadcrumb: [],
  title: '',
  pills: [],
  showKeys: false,
  hasMarc: false,
  showMarc: false,
  onToggleMarc: () => {},
  onCancel: () => {},
  isLoading: false,
  children: null,
};
