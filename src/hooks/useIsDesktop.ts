"use client";

import { useEffect, useState } from "react";

/** Tailwind's `lg` breakpoint: where the admin shell switches from a mobile drawer to a static sidebar. */
const DESKTOP_BREAKPOINT = 1024;

/** True at `lg` and above, where the admin sidebar becomes resizable and collapsible. */
export function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia(`(min-width: ${DESKTOP_BREAKPOINT}px)`);
    const onChange = () => setIsDesktop(mql.matches);
    mql.addEventListener("change", onChange);
    onChange();
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return isDesktop;
}
