import { prisma } from "@/lib/db";
import { jsonOk, requireSession } from "@/lib/api";

export async function GET() {
  const { error, session } = await requireSession();
  if (error) return error;

  const notifications = await prisma.notification.findMany({
    where: { userId: session!.user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return jsonOk({ notifications });
}

export async function PATCH() {
  const { error, session } = await requireSession();
  if (error) return error;
  await prisma.notification.updateMany({
    where: { userId: session!.user.id, read: false },
    data: { read: true },
  });
  return jsonOk({ ok: true });
}
