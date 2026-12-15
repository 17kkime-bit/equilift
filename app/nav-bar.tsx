import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { logout } from "./login/actions";
import { ThemeToggle } from "./theme-toggle";
import { LogoMark } from "./components/logo";

export function NavBar() {
  return (
    <nav className="nav">
      <div className="nav-inner">
        <Link href="/" className="nav-brand" aria-label="Equilift home">
          Equilift <LogoMark size={20} />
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
          <button type="submit">Log out</button>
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
      <NavActions loggedIn={Boolean(user)} />
      {user && (
        <div className="nav-links">
          <Link href="/">Today</Link>
          <Link href="/workouts">Workouts</Link>
          <Link href="/food">Food</Link>
          <Link href="/meditate">Meditate</Link>
          <Link href="/goals">Goals</Link>
        </div>
      )}
    </>
  );
}
