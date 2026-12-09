import "server-only";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { notFound, redirect } from "next/navigation";
import { databaseIdSchema } from "@/lib/validation/feature-flags";

export async function requireUser(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return session.user.id;
}

export async function requireProjectAdmin(projectId: string): Promise<string> {
  const userId = await requireUser();
  if (!databaseIdSchema.safeParse(projectId).success) notFound();
  const result = await db.query(
    `SELECT 1 FROM project_memberships
     WHERE project_id = $1 AND user_id = $2 AND role = 'admin'`,
    [projectId, userId],
  );
  if (!result.rowCount) notFound();
  return userId;
}
