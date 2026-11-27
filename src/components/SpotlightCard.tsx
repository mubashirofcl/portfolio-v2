"use client";

import React, { useRef } from "react";

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  /** Highlight the card permanently (e.g. the current role). */
  active?: boolean;
}

/**
 * Shared card surface for portfolio sections: dark gradient body, a hairline
 * highlight along the top edge, and a soft indigo spotlight that follows the
 * cursor. The spotlight position is written to CSS variables directly, so
 * moving the mouse never re-renders React.
 */
export default function SpotlightCard({ children, className = "", active = false }: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--spot-x", `${e.clientX - r.left}px`);
    el.style.setProperty("--spot-y", `${e.clientY - r.top}px`);
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      className={`group relative overflow-hidden rounded-2xl border bg-gradient-to-b from-[#141414] to-[#0d0d0d] transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.9),0_0_0_1px_rgba(83,79,255,0.25)] ${
        active ? "border-accent-highlight/30" : "border-white/[0.06] hover:border-accent-highlight/40"
      } ${className}`}
    >
      {/* Cursor spotlight */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(420px circle at var(--spot-x, 50%) var(--spot-y, 0%), rgba(83,79,255,0.13), transparent 65%)",
        }}
      />
      {/* Top edge highlight */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent to-transparent transition-opacity duration-500 ${
          active ? "via-accent-highlight/70 opacity-100" : "via-white/15 group-hover:via-accent-highlight/70"
        }`}
      />
      <div className="relative">{children}</div>
    </div>
  );
}
