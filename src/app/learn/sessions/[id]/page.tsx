import { redirect, notFound } from "next/navigation";
import { ClassroomView } from "@/components/classroom";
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
  const { preference, historyVersion, archivedEntry, ...initial } = content;
  return <ClassroomView initial={initial} historyVersion={historyVersion} preference={preference} archivedEntry={archivedEntry} />;
}
