"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// Simple line icons, drawn in the current text color.
const ICONS: Record<string, ReactNode> = {
  today: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
  workouts: (
    <>
      <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />
    </>
  ),
  food: (
    <>
      <path d="M7 3v8a2 2 0 0 0 2 2h0a2 2 0 0 0 2-2V3M9 13v8" />
      <path d="M17 21V3c-2 1.5-3 4-3 7 0 2 1 3 3 3" />
    </>
  ),
  meditate: (
    <>
      <circle cx="12" cy="5" r="2" />
      <path d="M12 8v5M5 20c2-1 4-1.5 7-1.5s5 .5 7 1.5M7 15l5-2 5 2" />
    </>
  ),
  goals: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="0.8" fill="currentColor" />
    </>
  ),
};

const LINKS = [
  { href: "/", label: "Today", icon: "today" },
  { href: "/workouts", label: "Workouts", icon: "workouts" },
  { href: "/food", label: "Food", icon: "food" },
  { href: "/meditate", label: "Meditate", icon: "meditate" },
  { href: "/goals", label: "Goals", icon: "goals" },
];

/** Page links: inline in the header on wide screens, a bottom tab bar on phones. */
export function NavLinks() {
  const pathname = usePathname();
  return (
    <div className="nav-links">
      {LINKS.map((l) => {
        const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
        return (
          <Link key={l.href} href={l.href} className={active ? "active" : undefined} aria-current={active ? "page" : undefined}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {ICONS[l.icon]}
            </svg>
            <span>{l.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
