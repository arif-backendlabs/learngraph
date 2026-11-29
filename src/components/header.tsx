import Link from "next/link";
import { Button } from "./ui/button";

export function Header({ privateArea = false }: { privateArea?: boolean }) {
  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Link className="wordmark" href="/" aria-label="LearnGraph home">
          <span className="brand-mark" aria-hidden="true" /> LearnGraph
        </Link>
        {privateArea ? (
          <nav aria-label="Learner navigation" className="header-nav">
            <Link href="/learn">Learn</Link>
            <form action="/auth/sign-out" method="post">
              <Button type="submit" variant="quiet">Sign out</Button>
            </form>
          </nav>
        ) : <span className="header-note">Private learner access</span>}
      </div>
    </header>
  );
}
