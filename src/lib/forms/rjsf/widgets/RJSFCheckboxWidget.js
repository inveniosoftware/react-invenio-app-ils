/*
 * SPDX-FileCopyrightText: 2021 CERN.
 * SPDX-License-Identifier: MIT
 */

import { ArrayItemContext } from '@forms/rjsf/layout/arrays/ArrayItemContext';
import { Widgets } from '@rjsf/semantic-ui';
import PropTypes from 'prop-types';
import React, { Component } from 'react';
import { Divider } from 'semantic-ui-react';

/**
 * Overrides the default CheckboxWidget to set as default:
 * - a `Divider` on the top as fake empty label to vertically align checkboxes with other fields
 */
export class RJSFCheckboxWidget extends Component {
  // set only inside the item of an array
  static contextType = ArrayItemContext;

  render() {
    const { registry } = this.props;
    const formContext = (registry && registry.formContext) || {};
    if (formContext.sectioned && !this.context) {
      // the label | field row already holds the title of the field
      return <Widgets.CheckboxWidget {...this.props} label="Yes" />;
    }
    return (
      <>
        <Divider hidden />
        <Widgets.CheckboxWidget {...this.props} />
      </>
    );
  }
}

RJSFCheckboxWidget.propTypes = {
  registry: PropTypes.object,
};

RJSFCheckboxWidget.defaultProps = {
  registry: { formContext: {} },
};
