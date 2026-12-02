/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import PropTypes from 'prop-types';
import React from 'react';

/** The MARC 21 equivalent of a field; shown on demand ("MARC" toggle). */
export const MarcTag = ({ marc }) =>
  marc ? (
    <code className="rjsf-marc" title="MARC 21">
      {marc}
    </code>
  ) : null;

MarcTag.propTypes = { marc: PropTypes.string };

MarcTag.defaultProps = { marc: undefined };
