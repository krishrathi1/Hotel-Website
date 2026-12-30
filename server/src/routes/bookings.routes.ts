import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth, type AuthRequest } from "../lib/auth.js";
import {
  cancelBookingAndRefund,
  createBookingWithPayment,
  getQuoteForStay,
} from "../services/booking.service.js";
import { calculateCancellationRefund } from "../services/pricing.service.js";

const router = Router();

router.post("/quote", async (req, res) => {
  try {
    const schema = z.object({
      roomId: z.string().min(1),
      checkIn: z.string().min(10),
      checkOut: z.string().min(10),
      roomsCount: z.number().int().min(1).max(10).default(1),
      couponCode: z.string().optional(),
    });
    const parsed = schema.parse(req.body);
    const quote = await getQuoteForStay(parsed);
    return res.json(quote);
  } catch (err: any) {
    return res.status(400).json({ error: err.message || "Unable to compute quote" });
  }
});

router.post("/", requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      hotelId: z.string().min(1),
      roomId: z.string().min(1),
      checkIn: z.string().min(10),
      checkOut: z.string().min(10),
      roomsCount: z.number().int().min(1).max(10).default(1),
      adults: z.number().int().min(1).max(20).default(2),
      children: z.number().int().min(0).max(20).default(0),
      guestName: z.string().min(2),
      guestEmail: z.string().email(),
      guestPhone: z.string().min(5),
      specialRequests: z.string().max(500).optional(),
      couponCode: z.string().optional(),
      paymentMethod: z.enum(["UPI", "CREDIT_CARD", "DEBIT_CARD", "NET_BANKING", "WALLET"]),
      maskedDetails: z.string().optional(),
      simulatePaymentFailure: z.boolean().optional(),
    });
    const parsed = schema.parse(req.body);
    const booking = await createBookingWithPayment({
      ...parsed,
      userId: req.user!.userId,
      userEmail: req.user!.email,
    });
    return res.status(201).json({ booking });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || "Booking failed" });
  }
});

router.get("/my", requireAuth, async (req: AuthRequest, res) => {
  const bookings = await prisma.booking.findMany({
    where: { userId: req.user!.userId },
    include: {
      hotel: { include: { images: { where: { isPrimary: true }, take: 1 } } },
      room: true,
      guests: true,
      payment: true,
      cancellation: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const enriched = bookings.map((b) => ({
    ...b,
    refundPreview:
      b.status === "CONFIRMED"
        ? calculateCancellationRefund({
            totalAmount: b.totalAmount,
            checkIn: b.checkIn,
            cancellationPolicy: b.hotel.cancellationPolicy,
            freeCancellationHours: b.hotel.freeCancellationHours,
          })
        : null,
  }));

  const reviews = await prisma.review.findMany({
    where: { userId: req.user!.userId },
    include: { hotel: { select: { id: true, name: true, slug: true, city: true } } },
    orderBy: { createdAt: "desc" },
  });

  return res.json({ bookings: enriched, reviews });
});

router.get("/:id", requireAuth, async (req: AuthRequest, res) => {
  const booking = await prisma.booking.findUnique({
    where: { id: String(req.params.id) },
    include: {
      hotel: { include: { images: { where: { isPrimary: true }, take: 1 } } },
      room: true,
      guests: true,
      payment: true,
      cancellation: true,
    },
  });
  if (!booking) return res.status(404).json({ error: "Booking not found" });
  if (booking.userId !== req.user!.userId && req.user!.role !== "ADMIN") {
    return res.status(403).json({ error: "Forbidden" });
  }
  return res.json({ booking });
});

router.post("/:id/cancel", requireAuth, async (req: AuthRequest, res) => {
  try {
    const reason = (req.body?.reason as string) || "Change of plans";
    const result = await cancelBookingAndRefund({
      bookingId: String(req.params.id),
      userId: req.user!.userId,
      isAdmin: req.user!.role === "ADMIN",
      reason,
    });
    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({ error: err.message || "Cancellation failed" });
  }
});

router.post("/:id/pay", requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      paymentMethod: z.enum(["UPI", "CREDIT_CARD", "DEBIT_CARD", "NET_BANKING", "WALLET"]).default("UPI"),
      maskedDetails: z.string().optional(),
    });
    const parsed = schema.parse(req.body || {});
    const booking = await prisma.booking.findUnique({
      where: { id: String(req.params.id) },
      include: { hotel: true, room: true, payment: true },
    });
    if (!booking) return res.status(404).json({ error: "Booking not found" });
    if (booking.userId !== req.user!.userId && req.user!.role !== "ADMIN") {
      return res.status(403).json({ error: "Forbidden" });
    }
    if (booking.status === "CANCELLED") {
      return res.status(400).json({ error: "Cancelled bookings cannot be paid" });
    }
    if (booking.status === "CONFIRMED" && booking.payment?.status === "SUCCEEDED") {
      return res.json({ booking });
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (booking.payment) {
        await tx.payment.update({
          where: { id: booking.payment.id },
          data: {
            method: parsed.paymentMethod,
            maskedDetails: parsed.maskedDetails || `${parsed.paymentMethod} Verified`,
            status: "SUCCEEDED",
            paidAt: new Date(),
          },
        });
      }
      return tx.booking.update({
        where: { id: booking.id },
        data: { status: "CONFIRMED" },
        include: { hotel: true, room: true, payment: true, guests: true },
      });
    });

    return res.json({ booking: updated });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || "Payment failed" });
  }
});

export default router;
