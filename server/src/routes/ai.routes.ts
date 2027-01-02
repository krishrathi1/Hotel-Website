import { Router } from "express";
import { z } from "zod";
import { optionalAuth, type AuthRequest } from "../lib/auth.js";
import { prisma } from "../lib/prisma.js";
import { processAgentChat } from "../ai/agent.controller.js";

const router = Router();

// Lightweight per-session rate limiter (30 requests / minute)
const rateMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateMap.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 30) return false;
  entry.count += 1;
  return true;
}

router.post("/chat", optionalAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      message: z.string().min(1).max(1500),
      conversationId: z.string().optional(),
      sessionId: z.string().min(1).max(120).optional(),
      isMuseSession: z.boolean().optional(),
      clientContext: z
        .object({
          path: z.string().max(300).optional(),
          museReason: z.string().max(100).optional(),
        })
        .optional(),
    });
    const parsed = schema.parse(req.body);
    const sessionId =
      parsed.sessionId ||
      (req.headers["x-session-id"] as string) ||
      req.user?.userId ||
      "anon-session";

    const ua = String(req.headers["user-agent"] || "");
    const headerMuse = String(req.headers["x-muse-session"] || "").toLowerCase() === "true";
    const uaMuse = /muse|playwright|puppeteer|headlesschrome|automator/i.test(ua);
    const isMuseSession = Boolean(parsed.isMuseSession || headerMuse || uaMuse);

    if (!checkRateLimit(sessionId)) {
      return res.status(429).json({ error: "Too many AI requests. Please wait a moment." });
    }

    const result = await processAgentChat({
      message: parsed.message,
      conversationId: parsed.conversationId,
      sessionId,
      userId: req.user?.userId,
      userEmail: req.user?.email,
      isMuseSession,
      clientPath: parsed.clientContext?.path,
    });

    // Keep backward compatibility for `recommendedHotels` while also returning `hotels`, `rooms`, `booking`
    return res.json({
      ...result,
      recommendedHotels: result.hotels,
    });
  } catch (err: any) {
    const status = err?.message?.includes("Unauthorized") ? 403 : 400;
    return res.status(status).json({ error: err.message || "AI assistant error" });
  }
});

router.get("/conversations", optionalAuth, async (req: AuthRequest, res) => {
  const sessionId = (req.query.sessionId as string) || (req.headers["x-session-id"] as string);
  if (!req.user?.userId && !sessionId) {
    return res.json({ conversations: [] });
  }

  const conversations = await prisma.aiConversation.findMany({
    where: req.user?.userId
      ? { userId: req.user.userId }
      : { sessionId, userId: null },
    orderBy: { updatedAt: "desc" },
    take: 20,
    select: {
      id: true,
      title: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: { messages: true } },
    },
  });

  return res.json({ conversations });
});

router.get("/conversations/:id", optionalAuth, async (req: AuthRequest, res) => {
  const conv = await prisma.aiConversation.findUnique({
    where: { id: String(req.params.id) },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
  if (!conv) return res.status(404).json({ error: "Conversation not found" });

  const sessionId = (req.query.sessionId as string) || (req.headers["x-session-id"] as string);
  if (conv.userId && conv.userId !== req.user?.userId) {
    return res.status(403).json({ error: "Forbidden" });
  }
  if (!conv.userId && conv.sessionId !== sessionId && !req.user?.userId) {
    return res.status(403).json({ error: "Forbidden" });
  }

  const messages = conv.messages.map((m) => ({
    id: m.id,
    role: m.role,
    content: m.content,
    hotels: m.hotelsJson ? JSON.parse(m.hotelsJson) : [],
    rooms: m.roomsJson ? JSON.parse(m.roomsJson) : [],
    booking: m.bookingJson ? JSON.parse(m.bookingJson) : null,
    createdAt: m.createdAt,
  }));

  return res.json({
    conversation: {
      id: conv.id,
      title: conv.title,
      state: JSON.parse(conv.stateJson || "{}"),
      messages,
    },
  });
});

router.delete("/conversations/:id", optionalAuth, async (req: AuthRequest, res) => {
  const conv = await prisma.aiConversation.findUnique({
    where: { id: String(req.params.id) },
  });
  if (!conv) return res.status(404).json({ error: "Conversation not found" });

  const sessionId = (req.query.sessionId as string) || (req.headers["x-session-id"] as string);
  if (conv.userId && conv.userId !== req.user?.userId) {
    return res.status(403).json({ error: "Forbidden" });
  }
  if (!conv.userId && conv.sessionId !== sessionId && !req.user?.userId) {
    return res.status(403).json({ error: "Forbidden" });
  }

  await prisma.aiConversation.delete({ where: { id: conv.id } });
  return res.json({ ok: true });
});

export default router;
