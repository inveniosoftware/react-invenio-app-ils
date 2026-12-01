/*
 * SPDX-FileCopyrightText: 2020-2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import { loanApi } from '@api/loans';
import { patronApi } from '@api/patrons';
import { recordToPidType } from '@api/utils';
import { EditButton } from '@components/backoffice/buttons/EditButton';
import {
  ScrollingMenu,
  ScrollingMenuItem,
} from '@components/backoffice/buttons/ScrollingMenu';
import { DeleteRecordModal } from '@components/backoffice/DeleteRecordModal';
import { DeleteButton } from '@components/backoffice/DeleteRecordModal/DeleteButton';
import { LoanIcon } from '@components/backoffice/icons';
import { invenioConfig } from '@config';
import { goTo } from '@history';
import { ESSelectorModal } from '@modules/ESSelector';
import { serializePatron } from '@modules/ESSelector/serializer';
import {
  CheckOutIssuesMessage,
  getCheckOutIssue,
} from '@modules/Items/backoffice';
import { BackOfficeRoutes } from '@routes/urls';
import PropTypes from 'prop-types';
import React, { Component } from 'react';
import { Button, Divider } from 'semantic-ui-react';
import _first from 'lodash/first';
import _get from 'lodash/get';

export default class ItemActionMenu extends Component {
  constructor(props) {
    super(props);
    this.state = { checkOutOnEnter: false };
  }

  checkOutDisabled() {
    const { item } = this.props;
    const issue = getCheckOutIssue(item);
    return issue !== null && !issue.canCheckOut;
  }

  hasCheckOutItem() {
    const {
      checkOutitemList,
      item: { metadata },
    } = this.props;
    const firstItem = _first(checkOutitemList);
    return (
      !this.checkOutDisabled() &&
      _get(firstItem, 'metadata.barcode') === metadata.barcode
    );
  }

  handleOnRefClick(loanPid) {
    goTo(BackOfficeRoutes.loanDetailsFor(loanPid));
  }

  createRefProps(itemPid) {
    return [
      {
        refType: 'Loan',
        onRefClick: this.handleOnRefClick,
        getRefData: () =>
          loanApi.list(
            loanApi
              .query()
              .withItemPid(itemPid)
              .withState(invenioConfig.CIRCULATION.loanActiveStates)
              .qs()
          ),
      },
    ];
  }

  checkoutItemButton = () => {
    return (
      <Button
        positive
        icon
        fluid
        labelPosition="left"
        size="small"
        disabled={this.checkOutDisabled()}
      >
        <LoanIcon />
        Checkout this copy
      </Button>
    );
  };

  deleteDocButton = (props) => {
    return (
      <DeleteButton
        fluid
        content="Delete physical copy"
        labelPosition="left"
        {...props}
      />
    );
  };

  checkoutItem = (results) => {
    const {
      checkoutItem,
      item: { metadata },
      item,
    } = this.props;
    const documentPid = metadata.document_pid;
    const itemPid = {
      type: recordToPidType(item),
      value: item.metadata.pid,
    };
    const patronPid = results[0].metadata.id.toString();
    checkoutItem(documentPid, itemPid, patronPid);
  };

  handleKeyPress = async (event) => {
    if (event.key === 'Enter') {
      this.setState({ checkOutOnEnter: true });
    }
  };

  onSearchChange = (value) => {
    // Update state to be false so that the item can't be checked out by pressing enter before the last character is entered
    this.setState({ checkOutOnEnter: false });
  };

  onResults = (results, autoCheckOut = false) => {
    if (!autoCheckOut) {
      // If autoCheckOut is not passed or is false, rely on the checkOutOnEnter state
      const { checkOutOnEnter } = this.state;
      autoCheckOut = checkOutOnEnter;
    }
    if (autoCheckOut && this.hasCheckOutItem() && results.length === 1) {
      this.checkoutItem(results);
    }
  };

  patronSearch = (query) => {
    return patronApi.list(
      patronApi
        .query()
        .withPid(query)
        .withEmail(query)
        .withCustomField(query)
        .qs(),
      false
    );
  };

  render() {
    const { item, deleteItem, offset } = this.props;
    const hasCheckOutItem = this.hasCheckOutItem();

    return (
      <div className="bo-action-menu">
        <EditButton
          fluid
          to={BackOfficeRoutes.itemEditFor(item.metadata.pid)}
          text="Edit physical copy"
        />
        <DeleteRecordModal
          trigger={this.deleteDocButton}
          deleteHeader={`Are you sure you want to delete the physical copy
            record with ID ${item.pid}?`}
          onDelete={() => deleteItem(item.pid)}
          refProps={this.createRefProps(item.pid)}
        />
        <Divider horizontal> Circulation </Divider>
        <ESSelectorModal
          modalOpened={hasCheckOutItem}
          autoSelect={hasCheckOutItem}
          minCharacters={hasCheckOutItem ? 1 : 3}
          onResults={this.onResults}
          handleKeyPress={this.handleKeyPress}
          onSearchChange={this.onSearchChange}
          trigger={this.checkoutItemButton()}
          query={this.patronSearch}
          serializer={serializePatron}
          title={`You are about to checkout the physical copy with barcode ${item.metadata.barcode}.`}
          content={
            <>
              <CheckOutIssuesMessage items={[item]} />
              <p>Insert patron id/email to create a loan:</p>
            </>
          }
          selectionInfoText="The loan will be created for the following patron:"
          emptySelectionInfoText="No patron selected yet"
          onSave={this.checkoutItem}
          saveButtonContent="Checkout physical copy"
          focus
        />
        <Divider horizontal> Navigation </Divider>
        <ScrollingMenu offset={offset}>
          <ScrollingMenuItem label="Circulation" elementId="circulation" />
          <ScrollingMenuItem label="Metadata" elementId="metadata" />
          <ScrollingMenuItem label="Loans request" elementId="loans-request" />
          <ScrollingMenuItem label="Loans history" elementId="loans-history" />
        </ScrollingMenu>
      </div>
    );
  }
}

ItemActionMenu.propTypes = {
  item: PropTypes.object.isRequired,
  offset: PropTypes.number,
  deleteItem: PropTypes.func.isRequired,
  checkoutItem: PropTypes.func.isRequired,
  checkOutitemList: PropTypes.arrayOf(PropTypes.object),
};

ItemActionMenu.defaultProps = {
  offset: 0,
  checkOutitemList: [],
};
