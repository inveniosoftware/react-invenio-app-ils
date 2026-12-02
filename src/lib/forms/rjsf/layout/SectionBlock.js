/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import PropTypes from 'prop-types';
import React from 'react';
import Overridable from 'react-overridable';
import { Grid } from 'semantic-ui-react';
import { GridRow } from './GridRow';
import { PropertyFilterContext } from './PropertyFilterContext';
import { sectionColor, sectionDomId } from './sections';

/**
 * A numbered block of the form with a header (title + hint) and its fields.
 * Fields are laid out with the section's `grid` rows when given, one per line
 * otherwise.
 */
export const SectionBlock = ({ section, formProps, count }) => {
  const { properties } = formProps;
  const byName = Object.fromEntries(properties.map((p) => [p.name, p]));

  return (
    <Overridable
      id="RJSFSections.SectionBlock"
      section={section}
      formProps={formProps}
    >
      <section
        className={`rjsf-block rjsf-color-${sectionColor(section.number)}`}
        id={sectionDomId(section.id)}
      >
        <div className="rjsf-block-head">
          <span className="rjsf-block-n">{section.number}</span>
          <h2>{section.title}</h2>
          {count !== null && count !== undefined && (
            <span className="rjsf-block-count">{count}</span>
          )}
          {section.hint && (
            <span className="rjsf-block-hint">{section.hint}</span>
          )}
        </div>
        <div className={`rjsf-block-body ${section.grid ? 'with-grid' : ''}`}>
          {section.grid ? (
            <Grid>
              {section.grid.map((row, i) => (
                <GridRow
                  key={`${Object.keys(row)[0]}${i}`}
                  formProps={formProps}
                  row={row}
                />
              ))}
            </Grid>
          ) : (
            section.items.map(({ name, only }) =>
              byName[name] ? (
                <div className="rjsf-block-field" key={`${name}${only || ''}`}>
                  {only ? (
                    <PropertyFilterContext.Provider value={{ [name]: only }}>
                      {byName[name].content}
                    </PropertyFilterContext.Provider>
                  ) : (
                    byName[name].content
                  )}
                </div>
              ) : null
            )
          )}
        </div>
      </section>
    </Overridable>
  );
};

SectionBlock.propTypes = {
  section: PropTypes.object.isRequired,
  formProps: PropTypes.object.isRequired,
  count: PropTypes.number,
};

SectionBlock.defaultProps = { count: null };
