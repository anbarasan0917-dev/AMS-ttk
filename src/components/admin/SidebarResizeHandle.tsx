"use client";

import { useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";

const KEYBOARD_STEP = 10;

/**
 * The sidebar's draggable right boundary. A thin invisible hit area with a
 * slim visible bar that highlights on hover and while dragging. Arrow keys
 * resize in KEYBOARD_STEP increments; Home/End jump to the limits.
 */
export function SidebarResizeHandle({
  isResizing,
  min,
  max,
  value,
  onPointerDown,
  onResize,
}: {
  isResizing: boolean;
  min: number;
  max: number;
  value: number;
  onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => void;
  onResize: (next: number) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const highlighted = isResizing || hovered;

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowLeft") {
      onResize(value - KEYBOARD_STEP);
      e.preventDefault();
    } else if (e.key === "ArrowRight") {
      onResize(value + KEYBOARD_STEP);
      e.preventDefault();
    } else if (e.key === "Home") {
      onResize(min);
      e.preventDefault();
    } else if (e.key === "End") {
      onResize(max);
      e.preventDefault();
    }
  }

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-label="Resize sidebar"
      tabIndex={0}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="absolute inset-y-0 -right-1 z-20 hidden w-2 cursor-col-resize touch-none items-center justify-center lg:flex"
    >
      <span
        className={`h-full rounded-full transition-[width,background-color] ${
          isResizing ? "transition-none" : ""
        } ${highlighted ? "w-[3px] bg-brand/80" : "w-px bg-border"}`}
      />
    </div>
  );
}
