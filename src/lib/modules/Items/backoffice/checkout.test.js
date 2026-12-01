/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import { itemApi } from '@api/items';
import { loanApi } from '@api/loans';
import {
  checkOutItem,
  getCheckOutIssue,
  getCirculationSeverity,
  getStatusSeverity,
} from './checkout';

jest.mock('@api/items');
jest.mock('@api/loans');
jest.mock('@api/utils', () => ({
  ...jest.requireActual('@api/utils'),
  searchReady: jest.fn(),
}));

const makeItem = (status, circulation = {}) => ({
  metadata: { pid: 'item-1', status, circulation },
});
const onLoan = {
  state: 'ITEM_ON_LOAN',
  loan_pid: 'loan-1',
  patron_pid: '7',
  start_date: '2026-11-01',
};

const documentPid = 'doc-1';
const itemPid = { type: 'pitmid', value: 'item-1' };
const patronPid = '2';

describe('getCheckOutIssue', () => {
  it('should return null for an available item', () => {
    expect(getCheckOutIssue(makeItem('CAN_CIRCULATE'))).toBeNull();
  });

  it('should allow the checkout of an item on loan', () => {
    const issue = getCheckOutIssue(makeItem('CAN_CIRCULATE', onLoan));
    expect(issue.canCheckOut).toBe(true);
    expect(issue.text).toContain('checked in');
  });

  it('should allow the checkout of a missing item', () => {
    const issue = getCheckOutIssue(makeItem('MISSING'));
    expect(issue.canCheckOut).toBe(true);
    expect(issue.text).toContain('can circulate');
  });

  it('should allow the checkout of a missing item on loan', () => {
    const issue = getCheckOutIssue(makeItem('MISSING', onLoan));
    expect(issue.canCheckOut).toBe(true);
    expect(issue.text).toContain('checked in');
    expect(issue.text).toContain('can circulate');
  });

  it.each(['IN_BINDING', 'SCANNING'])(
    'should allow the checkout of an item with status %s',
    (status) => {
      const issue = getCheckOutIssue(makeItem(status));
      expect(issue.canCheckOut).toBe(true);
      expect(issue.text).toContain('can circulate');
    }
  );

  it('should block the checkout of an item that cannot circulate', () => {
    const issue = getCheckOutIssue(makeItem('FOR_REFERENCE_ONLY'));
    expect(issue.canCheckOut).toBe(false);
  });

  it('should block the checkout of an item with another active loan', () => {
    const issue = getCheckOutIssue(
      makeItem('CAN_CIRCULATE', { state: 'ITEM_AT_DESK' })
    );
    expect(issue.canCheckOut).toBe(false);
  });
});

describe('getStatusSeverity', () => {
  it.each([
    ['CAN_CIRCULATE', null],
    ['MISSING', 'warning'],
    ['IN_BINDING', 'warning'],
    ['SCANNING', 'warning'],
    ['FOR_REFERENCE_ONLY', 'error'],
  ])('should return the severity of status %s', (status, expected) => {
    expect(getStatusSeverity(makeItem(status))).toBe(expected);
  });
});

describe('getCirculationSeverity', () => {
  it('should return null without an active loan', () => {
    expect(getCirculationSeverity(makeItem('CAN_CIRCULATE'))).toBeNull();
  });

  it('should warn when the item is on loan', () => {
    expect(getCirculationSeverity(makeItem('CAN_CIRCULATE', onLoan))).toBe(
      'warning'
    );
  });

  it('should error when the item has another active loan', () => {
    expect(
      getCirculationSeverity(
        makeItem('CAN_CIRCULATE', { state: 'ITEM_AT_DESK' })
      )
    ).toBe('error');
  });
});

describe('checkOutItem', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    loanApi.doCheckout.mockResolvedValue({ data: {} });
  });

  it('should only check out an available item', async () => {
    itemApi.get.mockResolvedValue({ data: makeItem('CAN_CIRCULATE') });

    const { changes } = await checkOutItem(documentPid, itemPid, patronPid);

    expect(loanApi.doAction).not.toHaveBeenCalled();
    expect(loanApi.doCheckout).toHaveBeenCalledWith(
      documentPid,
      itemPid,
      patronPid,
      { force: false }
    );
    expect(changes).toEqual([]);
  });

  it('should check in the current loan before checking out', async () => {
    itemApi.get.mockResolvedValue({ data: makeItem('CAN_CIRCULATE', onLoan) });
    loanApi.get.mockResolvedValue({
      data: {
        availableActions: { checkin: 'checkin-url' },
        metadata: {
          document_pid: documentPid,
          patron_pid: '7',
          item_pid: itemPid,
        },
      },
    });

    const { changes } = await checkOutItem(documentPid, itemPid, patronPid);

    expect(loanApi.get).toHaveBeenCalledWith('loan-1');
    expect(loanApi.doAction).toHaveBeenCalledWith(
      'checkin-url',
      documentPid,
      '7',
      { itemPid }
    );
    expect(loanApi.doCheckout).toHaveBeenCalledWith(
      documentPid,
      itemPid,
      patronPid,
      { force: false }
    );
    expect(changes).toHaveLength(1);
  });

  it('should force the checkout of a missing item', async () => {
    itemApi.get.mockResolvedValue({ data: makeItem('MISSING') });

    const { changes } = await checkOutItem(documentPid, itemPid, patronPid);

    expect(loanApi.doAction).not.toHaveBeenCalled();
    expect(loanApi.doCheckout).toHaveBeenCalledWith(
      documentPid,
      itemPid,
      patronPid,
      { force: true }
    );
    expect(changes).toHaveLength(1);
  });

  it.each(['IN_BINDING', 'SCANNING'])(
    'should force the checkout of an item with status %s',
    async (status) => {
      itemApi.get.mockResolvedValue({ data: makeItem(status) });

      const { changes } = await checkOutItem(documentPid, itemPid, patronPid);

      expect(loanApi.doCheckout).toHaveBeenCalledWith(
        documentPid,
        itemPid,
        patronPid,
        { force: true }
      );
      expect(changes).toHaveLength(1);
    }
  );

  it('should not change an item that cannot circulate', async () => {
    itemApi.get.mockResolvedValue({ data: makeItem('FOR_REFERENCE_ONLY') });

    const { changes } = await checkOutItem(documentPid, itemPid, patronPid);

    expect(loanApi.doCheckout).toHaveBeenCalledWith(
      documentPid,
      itemPid,
      patronPid,
      { force: false }
    );
    expect(changes).toEqual([]);
  });
});
