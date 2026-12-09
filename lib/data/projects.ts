import "server-only";
import { requireUser } from "@/lib/authorization";
import { db } from "@/lib/db";

type ProjectRow = {
  id: string;
  name: string;
};

export async function getProjects() {
  const userId = await requireUser();
  const result = await db.query<ProjectRow>(
    `
    SELECT p.id, p.name
    FROM projects AS p
    JOIN project_memberships AS m ON m.project_id = p.id
    WHERE m.user_id = $1 AND m.role = 'admin'
    ORDER BY p.name
    `,
    [userId],
  );

  return result.rows;
}
