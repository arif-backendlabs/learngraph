import { redirect } from "next/navigation";
import { verifiedIdentity } from "@/server/auth/supabase";

export const metadata = { title: "Access pending" };

export default async function AccessPending() {
  const identity = await verifiedIdentity();
  if (identity.kind === "invalid") redirect("/?sign-in=retry");
  if (identity.kind === "allowed") redirect("/learn");
  return (
    <section className="narrow">
      <h1>Access pending</h1>
      <p className="intro">The LearnGraph operator needs to approve your account before you can open a learner profile.</p>
    </section>
  );
}
