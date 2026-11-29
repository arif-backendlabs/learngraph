import { Header } from "@/components/header";
import { HashRing } from "@/components/hash-ring";
import { Button } from "@/components/ui/button";

export default async function Landing({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const status = (await searchParams)["sign-in"];
  return (
    <>
      <Header />
      <main id="main" className="shell landing">
        <div className="hero-copy">
          <h1>Make sense of <em>consistent hashing.</em></h1>
          <p className="intro">Follow a key around a hash ring and see how it finds its node. Start with a short, reviewed walkthrough in your private learning space.</p>
          {status === "retry" && <p className="message" role="status">Sign-in didn’t finish. Try again with GitHub.</p>}
          {status === "unavailable" && <p className="message" role="status">Sign-in is temporarily unavailable. Try again in a moment.</p>}
          <form action="/auth/live" method="post">
            <Button type="submit">Continue with GitHub</Button>
          </form>
          <p className="helper">For approved adult learners. Returning learners can use the same GitHub account.</p>
        </div>
        <HashRing />
      </main>
    </>
  );
}
