import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { logout } from "./login/actions";
import { ThemeToggle } from "./theme-toggle";
import { LogoMark } from "./components/logo";
import { NavLinks } from "./nav-links";

export function NavBar() {
  return (
    <nav className="nav">
      <div className="nav-inner">
        <Link href="/" className="nav-brand" aria-label="Equilift home">
          <span className="nav-logo"><LogoMark size={18} /></span>
          Equilift
        </Link>
        <Suspense fallback={<NavActions loggedIn={false} />}>
          <UserNav />
        </Suspense>
      </div>
    </nav>
  );
}

function NavActions({ loggedIn }: { loggedIn: boolean }) {
  return (
    <div className="nav-actions">
      <ThemeToggle />
      {loggedIn && (
        <form action={logout}>
          <button type="submit" className="icon-button" aria-label="Log out" title="Log out">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l4-4-4-4M14 12H4" />
            </svg>
            <span className="label">Log out</span>
          </button>
        </form>
      )}
    </div>
  );
}

// Reads the login cookie, so it renders per request behind the Suspense boundary.
async function UserNav() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <>
      {user && <NavLinks />}
      <NavActions loggedIn={Boolean(user)} />
    </>
  );
}
