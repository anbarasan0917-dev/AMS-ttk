"use client";

import { useCallback, useEffect, useState } from "react";

export const SIDEBAR_MIN_WIDTH = 220;
export const SIDEBAR_MAX_WIDTH = 380;
export const SIDEBAR_DEFAULT_WIDTH = 260;
export const SIDEBAR_COLLAPSED_WIDTH = 72;

const WIDTH_KEY = "ams_admin_sidebar_width";
const COLLAPSED_KEY = "ams_admin_sidebar_collapsed";

const clampWidth = (width: number) => Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, width));

/**
 * The admin sidebar's resizable width and collapsed state, saved to
 * localStorage so both survive a refresh. Width is validated against
 * SIDEBAR_MIN_WIDTH/SIDEBAR_MAX_WIDTH on every read and write; an
 * out-of-range or missing stored value falls back to SIDEBAR_DEFAULT_WIDTH.
 * The width is kept even while collapsed, so expanding again restores it.
 */
export function useSidebarWidth() {
  const [width, setWidthState] = useState(SIDEBAR_DEFAULT_WIDTH);
  const [collapsed, setCollapsedState] = useState(false);

  useEffect(() => {
    // Reads localStorage (an external system) to restore the saved sidebar
    // preference; must run post-mount to avoid a server/client hydration
    // mismatch, same as ThemeProvider's theme init.
    try {
      const stored = Number(localStorage.getItem(WIDTH_KEY));
      if (Number.isFinite(stored) && stored > 0) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setWidthState(clampWidth(stored));
      }
      setCollapsedState(localStorage.getItem(COLLAPSED_KEY) === "true");
    } catch {
      // localStorage unavailable (private mode) — keep the defaults.
    }
  }, []);

  const setWidth = useCallback((next: number) => {
    const clamped = clampWidth(next);
    setWidthState(clamped);
    try {
      localStorage.setItem(WIDTH_KEY, String(clamped));
    } catch {
      // Ignore write failures; the width still applies for this session.
    }
  }, []);

  const setCollapsed = useCallback((next: boolean) => {
    setCollapsedState(next);
    try {
      localStorage.setItem(COLLAPSED_KEY, String(next));
    } catch {
      // Ignore write failures; the state still applies for this session.
    }
  }, []);

  return { width, setWidth, collapsed, setCollapsed };
}
