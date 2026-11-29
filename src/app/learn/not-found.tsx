import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function SessionNotFound() {
  return (
    <section className="narrow">
      <h1>Session unavailable</h1>
      <p className="intro">This session couldn’t be opened. Choose a learning objective to start a new session.</p>
      <Link className={buttonVariants()} href="/learn">Choose an objective</Link>
    </section>
  );
}
