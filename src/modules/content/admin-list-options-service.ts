import "server-only";

import { prepareDatabase } from "@/lib/prisma";
import { requireAdminPermission } from "@/lib/admin-session";

export type AdminListOption = {
  value: string;
  label: string;
};

/**
 * Content author options are workspace-wide and therefore OWNER-only.
 * Non-owner directories never receive a cross-author option list.
 */
export async function listAdminContentAuthorOptions(): Promise<AdminListOption[]> {
  const actor = await requireAdminPermission("articles", "readPrivate");
  if (actor.role !== "OWNER") return [];

  const prisma = await prepareDatabase();
  const authors = await prisma.adminUser.findMany({
    where: {
      OR: [
        { articleAuthor: { some: {} } },
        { projectAuthor: { some: {} } },
        { callAuthor: { some: {} } },
        { updateTranslationAuthor: { some: {} } },
      ],
    },
    orderBy: [{ displayName: "asc" }, { id: "asc" }],
    take: 200,
    select: { id: true, displayName: true },
  });

  return authors.map((author) => ({
    value: author.id,
    label: author.displayName,
  }));
}
