/*
 * SPDX-FileCopyrightText: 2026 CERN.
 * SPDX-License-Identifier: MIT
 */

import PropTypes from 'prop-types';
import React, { useEffect, useState } from 'react';
import Overridable from 'react-overridable';
import { sectionColor, sectionDomId } from './sections';

// A section counts as "current" once its top passed this offset from the top
// of the viewport (record bar + tabs height).
const SPY_OFFSET = 140;

// The tab last clicked stays active until the user scrolls by themselves:
// the last sections are too short to ever reach the top of the page, so the
// scroll position alone cannot tell that they were chosen.
let pinnedId = null;
const AT_BOTTOM_TOLERANCE = 4;

const useActiveSection = (ids) => {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const onScroll = () => {
      if (pinnedId && ids.includes(pinnedId)) {
        setActive(pinnedId);
        return;
      }
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - AT_BOTTOM_TOLERANCE;
      let current = ids[0];
      ids.forEach((id) => {
        const el = document.getElementById(sectionDomId(id));
        if (el && el.getBoundingClientRect().top <= SPY_OFFSET) current = id;
      });
      // at the end of the page the last section is the current one
      setActive(atBottom ? ids[ids.length - 1] : current);
    };
    const release = () => {
      if (pinnedId) {
        pinnedId = null;
        onScroll();
      }
    };
    // typing in a field must not release it, only the keys that scroll
    const releaseOnScrollKey = (e) => {
      const tag = e.target && e.target.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
      if (
        ['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown'].includes(
          e.key
        )
      )
        release();
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    // manual scrolling releases the clicked tab
    window.addEventListener('wheel', release, { passive: true });
    window.addEventListener('touchmove', release, { passive: true });
    window.addEventListener('keydown', releaseOnScrollKey);
    return () => {
      pinnedId = null;
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', release);
      window.removeEventListener('touchmove', release);
      window.removeEventListener('keydown', releaseOnScrollKey);
    };
  }, [ids.join('|')]);
  return active;
};

export const jumpToSection = (id) => {
  const el = document.getElementById(sectionDomId(id));
  pinnedId = id;
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  // `scroll` events may not fire when the page cannot move any further
  window.dispatchEvent(new Event('scroll'));
};

/**
 * Numbered tabs that scroll to a section (they never hide anything). A dot
 * marks sections with required fields: red while some are empty, green once
 * they are all filled.
 */
export const SectionTabs = ({ sections, missing, counts }) => {
  const active = useActiveSection(sections.map((s) => s.id));
  return (
    <Overridable id="RJSFSections.SectionTabs" sections={sections}>
      <nav className="rjsf-tabs" aria-label="Record sections">
        {sections.map((section) => {
          const hasRequired = section.requiredFields.length > 0;
          const done =
            hasRequired &&
            section.requiredFields.every((name) => !missing.includes(name));
          return (
            <a
              key={section.id}
              href={`#${sectionDomId(section.id)}`}
              className={`rjsf-color-${sectionColor(section.number)} ${
                active === section.id ? 'active' : ''
              }`}
              onClick={(e) => {
                e.preventDefault();
                jumpToSection(section.id);
              }}
            >
              <span className="rjsf-tab-n">{section.number}</span>
              {section.title}
              {counts[section.id] !== null &&
                counts[section.id] !== undefined && (
                  <span className="rjsf-tab-count">{counts[section.id]}</span>
                )}
              {hasRequired && (
                <span className={`rjsf-tab-dot ${done ? 'done' : ''}`} />
              )}
            </a>
          );
        })}
      </nav>
    </Overridable>
  );
};

SectionTabs.propTypes = {
  sections: PropTypes.array.isRequired,
  missing: PropTypes.array,
  counts: PropTypes.object,
};

SectionTabs.defaultProps = { missing: [], counts: {} };
