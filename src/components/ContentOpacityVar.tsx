"use client";

import { useLayoutEffect } from "react";

/**
 * Sets --content-opacity directly on <html>, where --surface/--surface-alt (:root/.dark)
 * are defined. A nested-div inline style doesn't work here: a custom property's var()
 * references are resolved once, at the element where the property is assigned (:root/.dark,
 * i.e. <html>) — an override lower in the tree can't retroactively change that resolution.
 */
export function ContentOpacityVar({ value }: { value: number }) {
  useLayoutEffect(() => {
    document.documentElement.style.setProperty("--content-opacity", String(value));
  }, [value]);

  return null;
}
