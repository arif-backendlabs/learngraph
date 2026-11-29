import Link from "next/link";
import { redirect } from "next/navigation";
import { ObjectiveForm, ProfileForm } from "@/components/entry-forms";
import { verifiedIdentity } from "@/server/auth/supabase";
import { learningHome } from "@/server/learning/entry";

export const metadata = { title: "Learn" };

export default async function Learn() {
  const identity = await verifiedIdentity();
  if (identity.kind === "invalid") redirect("/?sign-in=retry");
  if (identity.kind === "restricted") redirect("/learn/access-pending");
  const { profile, objectives, pendingVerification } = await learningHome(identity.principal);

  return profile ? (
    <section className="narrow">
      <p className="eyebrow">Private learner profile</p>
      <h1>Choose what to learn</h1>
      <p className="intro">Select an objective to begin a new learning session.</p>
      {pendingVerification && <Link className="button button-quiet" prefetch={false} href={`/learn/sessions/${pendingVerification}`}>
        Resume wraparound verification
      </Link>}
      <ObjectiveForm objectives={objectives} historyVersion={profile.historyVersion} />
    </section>
  ) : (
    <section className="narrow">
      <h1>Set up your private profile</h1>
      <p className="intro">LearnGraph saves your learning preference and sessions under your signed-in account.</p>
      <ProfileForm />
    </section>
  );
}
