/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import { createContext } from 'react';

/**
 * Tells the object rendered as the item of a sectioned array how to lay
 * itself out (e.g. as the cells of a table row). `itemPathKey` is the path
 * of the item, so that objects nested deeper do not pick it up.
 */
export const ArrayItemContext = createContext(null);
