/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import { createContext } from 'react';

/**
 * `{ [schema key of an object field]: [names of the properties to render] }`.
 * Set by a section that shows only some properties of an object field, read
 * by the template of that object.
 */
export const PropertyFilterContext = createContext({});
