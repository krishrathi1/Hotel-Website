import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAdmin, requireAuth } from "../lib/auth.js";

const router = Router();
router.use(requireAuth, requireAdmin);

router.get("/overview", async (_req, res) => {
  const [
    totalHotels,
    totalRooms,
    totalBookings,
    totalUsers,
    bookings,
    rooms,
    hotels,
  ] = await Promise.all([
    prisma.hotel.count(),
    prisma.room.count(),
    prisma.booking.count(),
    prisma.user.count(),
    prisma.booking.findMany({
      include: {
        hotel: { select: { name: true } },
        room: { select: { type: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.room.findMany({ select: { totalInventory: true } }),
    prisma.hotel.findMany({ select: { id: true, name: true } }),
  ]);

  const confirmedOrCompleted = bookings.filter(
    (b) => b.status === "CONFIRMED" || b.status === "COMPLETED"
  );
  const totalRevenue =
    Math.round(confirmedOrCompleted.reduce((s, b) => s + b.totalAmount, 0) * 100) / 100;
  const pendingBookings = bookings.filter((b) => b.status === "PENDING").length;
  const cancelledBookings = bookings.filter((b) => b.status === "CANCELLED").length;
  const avgBookingValue =
    confirmedOrCompleted.length > 0
      ? Math.round((totalRevenue / confirmedOrCompleted.length) * 100) / 100
      : 0;

  const totalCapacity = rooms.reduce((s, r) => s + r.totalInventory, 0) || 1;
  const bookedNights = confirmedOrCompleted.reduce((s, b) => s + b.nights * b.roomsCount, 0);
  const occupancyRate = Math.min(
    100,
    Math.round((bookedNights / (totalCapacity * 30)) * 1000) / 10
  );

  // Monthly revenue & bookings
  const monthlyMap = new Map<string, { month: string; revenue: number; bookings: number }>();
  for (const b of bookings) {
    const month = b.checkIn.slice(0, 7);
    const cur = monthlyMap.get(month) ?? { month, revenue: 0, bookings: 0 };
    cur.bookings += 1;
    if (b.status !== "CANCELLED") {
      cur.revenue = Math.round((cur.revenue + b.totalAmount) * 100) / 100;
    }
    monthlyMap.set(month, cur);
  }

  // Booking status distribution
  const statusCounts = ["CONFIRMED", "COMPLETED", "PENDING", "CANCELLED"].map((status) => ({
    status,
    count: bookings.filter((b) => b.status === status).length,
  }));

  // Popular hotels
  const hotelRevMap = new Map<string, { name: string; bookings: number; revenue: number }>();
  for (const h of hotels) {
    hotelRevMap.set(h.name, { name: h.name, bookings: 0, revenue: 0 });
  }
  for (const b of bookings) {
    const cur = hotelRevMap.get(b.hotel.name) ?? { name: b.hotel.name, bookings: 0, revenue: 0 };
    cur.bookings += 1;
    if (b.status !== "CANCELLED") cur.revenue += b.totalAmount;
    hotelRevMap.set(b.hotel.name, cur);
  }
  const popularHotels = Array.from(hotelRevMap.values())
    .sort((a, b) => b.bookings - a.bookings || b.revenue - a.revenue)
    .slice(0, 5);

  // Most booked room types
  const roomTypeMap = new Map<string, number>();
  for (const b of bookings) {
    roomTypeMap.set(b.room.type, (roomTypeMap.get(b.room.type) ?? 0) + 1);
  }
  const roomTypeDistribution = Array.from(roomTypeMap.entries()).map(([type, count]) => ({
    type,
    count,
  }));

  return res.json({
    kpis: {
      totalHotels,
      totalRooms,
      totalBookings,
      totalUsers,
      totalRevenue,
      pendingBookings,
      cancelledBookings,
      occupancyRate,
      avgBookingValue,
    },
    analytics: {
      monthlySeries: Array.from(monthlyMap.values()).sort((a, b) =>
        a.month.localeCompare(b.month)
      ),
      statusDistribution: statusCounts,
      popularHotels,
      roomTypeDistribution,
    },
  });
});

// Hotel Management
router.get("/hotels", async (_req, res) => {
  const hotels = await prisma.hotel.findMany({
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      rooms: true,
      amenities: { include: { amenity: true } },
      _count: { select: { bookings: true, reviews: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return res.json({ hotels });
});

router.post("/hotels", async (req, res) => {
  try {
    const schema = z.object({
      name: z.string().min(2),
      description: z.string().min(10),
      city: z.string().min(2),
      country: z.string().min(2),
      address: z.string().min(3),
      latitude: z.coerce.number().default(20.5937),
      longitude: z.coerce.number().default(78.9629),
      starRating: z.coerce.number().int().min(1).max(5).default(4),
      propertyType: z.string().default("Hotel"),
      distanceFromCenterKm: z.coerce.number().default(1.5),
      cancellationPolicy: z.enum(["FLEXIBLE", "MODERATE", "STRICT"]).default("FLEXIBLE"),
      breakfastIncluded: z.boolean().default(false),
      contactEmail: z.string().email().default("concierge@stayease.com"),
      contactPhone: z.string().default("+1 800 555 0199"),
      imageUrl: z.string().url().optional(),
    });
    const parsed = schema.parse(req.body);
    const slug = `${parsed.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")}-${Date.now().toString().slice(-4)}`;

    const hotel = await prisma.hotel.create({
      data: {
        name: parsed.name,
        slug,
        description: parsed.description,
        city: parsed.city,
        country: parsed.country,
        address: parsed.address,
        latitude: parsed.latitude,
        longitude: parsed.longitude,
        starRating: parsed.starRating,
        propertyType: parsed.propertyType,
        distanceFromCenterKm: parsed.distanceFromCenterKm,
        cancellationPolicy: parsed.cancellationPolicy,
        breakfastIncluded: parsed.breakfastIncluded,
        contactEmail: parsed.contactEmail,
        contactPhone: parsed.contactPhone,
        images: {
          create: {
            url:
              parsed.imageUrl ||
              "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
            isPrimary: true,
            sortOrder: 0,
          },
        },
        rooms: {
          create: {
            name: "Standard Room",
            type: "STANDARD",
            description: "Comfortable standard accommodation",
            bedType: "1 Queen Bed",
            maxGuests: 2,
            sizeSqFt: 260,
            pricePerNight: 120,
            totalInventory: 5,
            amenitiesJson: JSON.stringify(["Free Wi-Fi", "Air Conditioning"]),
            imageUrl:
              "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=900&q=80",
            cancellationPolicy: parsed.cancellationPolicy,
          },
        },
      },
      include: { images: true, rooms: true },
    });

    return res.status(201).json({ hotel });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || "Failed to create hotel" });
  }
});

router.patch("/hotels/:id", async (req, res) => {
  try {
    const hotel = await prisma.hotel.update({
      where: { id: req.params.id },
      data: {
        name: req.body.name,
        city: req.body.city,
        description: req.body.description,
        starRating: req.body.starRating ? Number(req.body.starRating) : undefined,
        propertyType: req.body.propertyType,
        cancellationPolicy: req.body.cancellationPolicy,
        breakfastIncluded:
          typeof req.body.breakfastIncluded === "boolean"
            ? req.body.breakfastIncluded
            : undefined,
      },
    });
    return res.json({ hotel });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || "Failed to update hotel" });
  }
});

router.delete("/hotels/:id", async (req, res) => {
  await prisma.hotel.delete({ where: { id: req.params.id } });
  return res.json({ ok: true });
});

// Room Management
router.post("/rooms", async (req, res) => {
  try {
    const schema = z.object({
      hotelId: z.string().min(1),
      name: z.string().min(2),
      type: z.enum(["STANDARD", "DELUXE", "PREMIUM", "SUITE"]),
      description: z.string().default("Spacious well-appointed room"),
      bedType: z.string().default("1 King Bed"),
      maxGuests: z.coerce.number().int().min(1).max(10).default(2),
      sizeSqFt: z.coerce.number().int().min(100).default(320),
      pricePerNight: z.coerce.number().min(10),
      totalInventory: z.coerce.number().int().min(1).max(100).default(5),
      imageUrl: z
        .string()
        .default(
          "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=900&q=80"
        ),
    });
    const parsed = schema.parse(req.body);
    const room = await prisma.room.create({
      data: {
        ...parsed,
        amenitiesJson: JSON.stringify(["Free Wi-Fi", "Air Conditioning", "Smart TV"]),
      },
    });
    return res.status(201).json({ room });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || "Failed to create room" });
  }
});

router.patch("/rooms/:id", async (req, res) => {
  try {
    const room = await prisma.room.update({
      where: { id: req.params.id },
      data: {
        pricePerNight: req.body.pricePerNight ? Number(req.body.pricePerNight) : undefined,
        maxGuests: req.body.maxGuests ? Number(req.body.maxGuests) : undefined,
        totalInventory: req.body.totalInventory ? Number(req.body.totalInventory) : undefined,
      },
    });
    return res.json({ room });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || "Failed to update room" });
  }
});

// Booking Management
router.get("/bookings", async (req, res) => {
  const search = (req.query.search as string) || "";
  const status = (req.query.status as string) || "";

  const bookings = await prisma.booking.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { bookingCode: { contains: search } },
              { user: { email: { contains: search } } },
              { user: { name: { contains: search } } },
            ],
          }
        : {}),
    },
    include: {
      user: { select: { id: true, name: true, email: true } },
      hotel: { select: { id: true, name: true, city: true } },
      room: { select: { id: true, name: true, type: true } },
      payment: true,
      cancellation: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return res.json({ bookings });
});

router.patch("/bookings/:id/status", async (req, res) => {
  const { status } = z
    .object({ status: z.enum(["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"]) })
    .parse(req.body);
  const booking = await prisma.booking.update({
    where: { id: req.params.id },
    data: { status },
  });
  return res.json({ booking });
});

// User Management
router.get("/users", async (_req, res) => {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      emailVerified: true,
      createdAt: true,
      _count: { select: { bookings: true, reviews: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return res.json({ users });
});

router.patch("/users/:id/toggle-active", async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!user) return res.status(404).json({ error: "User not found" });
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { isActive: !user.isActive },
    select: { id: true, isActive: true },
  });
  return res.json({ user: updated });
});

router.get("/ai/analytics", async (_req, res) => {
  const [totalConversations, logs] = await Promise.all([
    prisma.aiConversation.count(),
    prisma.aiToolLog.findMany({ orderBy: { createdAt: "desc" }, take: 500 }),
  ]);

  const totalHotelSearches = logs.filter((l) => l.toolName === "search_hotels").length;
  const totalAvailabilityChecks = logs.filter(
    (l) => l.toolName === "check_room_availability"
  ).length;
  const bookingAttempts = logs.filter((l) => l.toolName === "create_booking");
  const totalAgentBookings = bookingAttempts.filter((l) => l.status === "SUCCESS").length;
  const successfulBookingRate =
    bookingAttempts.length > 0
      ? Math.round((totalAgentBookings / bookingAttempts.length) * 1000) / 10
      : 100;
  const failedToolExecutions = logs.filter((l) => l.status === "FAILED").length;
  const avgResponseTimeMs =
    logs.length > 0
      ? Math.round(logs.reduce((s, l) => s + l.durationMs, 0) / logs.length)
      : 0;

  const toolCounts = new Map<string, number>();
  for (const l of logs) {
    toolCounts.set(l.toolName, (toolCounts.get(l.toolName) ?? 0) + 1);
  }
  const topTools = Array.from(toolCounts.entries())
    .map(([toolName, count]) => ({ toolName, count }))
    .sort((a, b) => b.count - a.count);

  return res.json({
    totalConversations,
    totalHotelSearches,
    totalAvailabilityChecks,
    totalAgentBookings,
    successfulBookingRate,
    failedToolExecutions,
    avgResponseTimeMs,
    topTools,
    recentLogs: logs.slice(0, 20),
  });
});

export default router;
