import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { HashRing } from "@/components/hash-ring";
import { verifiedIdentity } from "@/server/auth/supabase";
import { sessionId } from "@/server/http/api";
import { sessionDetails } from "@/server/learning/entry";
import { Problem } from "@/server/problem";

export const metadata = { title: "Learning session" };

export default async function Classroom({ params }: { params: Promise<{ id: string }> }) {
  const identity = await verifiedIdentity();
  if (identity.kind === "invalid") redirect("/?sign-in=retry");
  if (identity.kind === "restricted") redirect("/learn/access-pending");
  const id = sessionId.safeParse((await params).id);
  if (!id.success) notFound();
  let content;
  try {
    content = await sessionDetails(identity.principal, id.data);
  } catch (error) {
    if (error instanceof Problem && error.status === 404) notFound();
    throw error;
  }
  const { session, lesson, preference } = content;

  return (
    <>
      <Link className="back-link" href="/learn">All objectives</Link>
      <div className="classroom">
        <article>
          <p className="eyebrow">{session.objective.title} <span aria-hidden="true">·</span> Reviewed lesson</p>
          <h1>{lesson.title}</h1>
          <p className="intro">{lesson.summary}</p>
          <details className="disclosure" open={preference === "guided"}>
            <summary>Worked example</summary>
            <p>{lesson.example.introduction}</p>
            <ol>{lesson.example.steps.map((step) => <li key={step}>{step}</li>)}</ol>
          </details>
          <details className="disclosure">
            <summary>Reviewed hint</summary>
            <p>{lesson.hint}</p>
          </details>
        </article>
        <HashRing />
      </div>
    </>
  );
}
