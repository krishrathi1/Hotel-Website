import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth, type AuthRequest } from "../lib/auth.js";

const router = Router();

router.get("/", requireAuth, async (req: AuthRequest, res) => {
  const notifications = await prisma.notification.findMany({
    where: { userId: req.user!.userId },
    orderBy: { sentAt: "desc" },
    take: 30,
  });
  return res.json({ notifications });
});

router.patch("/:id/read", requireAuth, async (req: AuthRequest, res) => {
  await prisma.notification.updateMany({
    where: { id: String(req.params.id), userId: req.user!.userId },
    data: { isRead: true },
  });
  return res.json({ ok: true });
});

export default router;
