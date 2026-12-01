/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import { patronApi } from '@api/patrons';
import { LoanIcon } from '@components/backoffice/icons';
import { ResultsTable } from '@components/ResultsTable/ResultsTable';
import { ESSelectorModal } from '@modules/ESSelector';
import { serializePatron } from '@modules/ESSelector/serializer';
import {
  CheckOutIssuesMessage,
  getCirculationSeverity,
  getStatusSeverity,
} from '@modules/Items/backoffice';
import { BackOfficeRoutes } from '@routes/urls';
import _get from 'lodash/get';
import PropTypes from 'prop-types';
import React, { Component } from 'react';
import { Link } from 'react-router-dom';
import { Button, Label, Segment } from 'semantic-ui-react';

const pluralizeCopies = (count) =>
  `${count} physical ${count === 1 ? 'copy' : 'copies'}`;

const SEVERITY_COLORS = { warning: 'orange', error: 'red' };

/**
 * Show the value as is, or as a coloured label when it is a problem for the
 * checkout: orange when it will be fixed, red when it blocks the checkout.
 */
const renderWithSeverity = (value, severity) =>
  severity ? (
    <Label color={SEVERITY_COLORS[severity]} size="small">
      {value}
    </Label>
  ) : (
    value || null
  );

const patronSearch = (query) =>
  patronApi.list(
    patronApi
      .query()
      .withPid(query)
      .withEmail(query)
      .withCustomField(query)
      .qs(),
    false
  );

export default class CheckOutList extends Component {
  onSave = (results) => {
    const { items, checkOutItems } = this.props;
    const { id, name } = results[0].metadata;
    checkOutItems(items, id.toString(), name);
  };

  renderModalContent = () => {
    const { items } = this.props;
    return (
      <>
        <CheckOutIssuesMessage items={items} />
        <p>Insert patron id/email to create the loans:</p>
      </>
    );
  };

  viewDetails = ({ row }) => (
    <Link
      to={BackOfficeRoutes.itemDetailsFor(row.metadata.pid)}
      target="_blank"
      data-test={row.metadata.pid}
    >
      {row.metadata.barcode}
    </Link>
  );

  statusCell = ({ row }) =>
    renderWithSeverity(row.metadata.status, getStatusSeverity(row));

  circulationCell = ({ row }) =>
    renderWithSeverity(
      _get(row, 'metadata.circulation.state'),
      getCirculationSeverity(row)
    );

  removeButton = ({ row }) => {
    const { removeFromCheckOutList } = this.props;
    return (
      <Button
        content="Remove"
        onClick={() => removeFromCheckOutList(row.metadata.pid)}
      />
    );
  };

  renderCheckOutButton = () => {
    const { items, isLoading } = this.props;
    return (
      <ESSelectorModal
        trigger={
          <Button
            positive
            icon
            labelPosition="left"
            floated="left"
            disabled={isLoading}
          >
            <LoanIcon />
            Checkout {pluralizeCopies(items.length)}
          </Button>
        }
        query={patronSearch}
        serializer={serializePatron}
        title={`You are about to checkout ${pluralizeCopies(items.length)}.`}
        content={this.renderModalContent()}
        selectionInfoText="The loans will be created for the following patron:"
        emptySelectionInfoText="No patron selected yet"
        onSave={this.onSave}
        saveButtonContent="Checkout physical copies"
        focus
      />
    );
  };

  render() {
    const { items, isLoading } = this.props;
    if (items.length === 0) return null;

    const columns = [
      {
        title: 'Barcode',
        field: 'metadata.barcode',
        formatter: this.viewDetails,
      },
      { title: 'Title', field: 'metadata.document.title' },
      { title: 'Status', field: 'metadata.status', formatter: this.statusCell },
      { title: 'Medium', field: 'metadata.medium' },
      {
        title: 'Circulation status',
        field: 'metadata.circulation.state',
        formatter: this.circulationCell,
      },
      { title: 'Actions', field: '', formatter: this.removeButton },
    ];

    return (
      <Segment loading={isLoading} className="bo-metadata-segment no-padding">
        <ResultsTable
          data={items}
          columns={columns}
          totalHitsCount={items.length}
          name="physical copies"
          showAllResults
          showFooterSummary={false}
          seeAllComponent={this.renderCheckOutButton()}
        />
      </Segment>
    );
  }
}

CheckOutList.propTypes = {
  items: PropTypes.arrayOf(PropTypes.object),
  isLoading: PropTypes.bool,
  removeFromCheckOutList: PropTypes.func.isRequired,
  checkOutItems: PropTypes.func.isRequired,
};

CheckOutList.defaultProps = {
  items: [],
  isLoading: false,
};
