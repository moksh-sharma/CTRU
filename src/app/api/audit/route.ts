import { prisma } from "@/lib/db";
import { jsonOk, requireSession } from "@/lib/api";

export async function GET() {
  const { error } = await requireSession(["ADMIN"]);
  if (error) return error;

  const logs = await prisma.auditLog.findMany({
    include: { user: { select: { name: true, email: true, role: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return jsonOk({ logs });
}
