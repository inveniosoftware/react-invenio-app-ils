/*
 * SPDX-FileCopyrightText: 2021-2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import _find from 'lodash/find';
import PropTypes from 'prop-types';
import React from 'react';
import { Divider, Grid } from 'semantic-ui-react';

/**
 * Grid divider component
 */
function GridDivider({ colWidth }) {
  return (
    <Grid.Column width={colWidth}>
      <Divider fitted />
    </Grid.Column>
  );
}

GridDivider.propTypes = {
  colWidth: PropTypes.number.isRequired,
};

/**
 * Form field wrapped in a Grid.Col
 */
function GridCol({ field, colWidth }) {
  return <Grid.Column width={colWidth}>{field.content}</Grid.Column>;
}

GridCol.propTypes = {
  colWidth: PropTypes.number.isRequired,
  field: PropTypes.object.isRequired,
};

/**
 * Form fields wrapped in a Grid.Row. `row` maps a field name to its width
 * (out of 16), e.g. `{ title: 8, document_type: 4 }`.
 */
export function GridRow({ formProps, row }) {
  return (
    <Grid.Row>
      {Object.keys(row).map((fieldName, i) => {
        const colWidth = row[fieldName];
        if (fieldName === 'custom:divider') {
          return <GridDivider colWidth={colWidth} key={i} />;
        }
        const field = _find(
          formProps.properties,
          (obj) => obj.name === fieldName
        );
        return field ? (
          <GridCol field={field} colWidth={colWidth} key={field.content.key} />
        ) : null;
      })}
    </Grid.Row>
  );
}

GridRow.propTypes = {
  formProps: PropTypes.object.isRequired,
  row: PropTypes.object.isRequired,
};
