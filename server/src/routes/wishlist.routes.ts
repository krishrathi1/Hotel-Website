import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth, type AuthRequest } from "../lib/auth.js";

const router = Router();

router.get("/", requireAuth, async (req: AuthRequest, res) => {
  const items = await prisma.wishlist.findMany({
    where: { userId: req.user!.userId },
    include: {
      hotel: {
        include: {
          images: { where: { isPrimary: true }, take: 1 },
          rooms: { orderBy: { pricePerNight: "asc" }, take: 1 },
          reviews: { select: { overallRating: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const wishlist = items.map((w) => {
    const reviewCount = w.hotel.reviews.length;
    const avgRating =
      reviewCount > 0
        ? Math.round(
            (w.hotel.reviews.reduce((s, r) => s + r.overallRating, 0) / reviewCount) * 10
          ) / 10
        : 4.5;
    return {
      id: w.id,
      hotelId: w.hotelId,
      createdAt: w.createdAt,
      hotel: {
        id: w.hotel.id,
        name: w.hotel.name,
        slug: w.hotel.slug,
        city: w.hotel.city,
        country: w.hotel.country,
        starRating: w.hotel.starRating,
        startingPrice: w.hotel.rooms[0]?.pricePerNight ?? 0,
        primaryImage: w.hotel.images[0]?.url ?? "",
        avgRating,
        reviewCount,
        cancellationPolicy: w.hotel.cancellationPolicy,
      },
    };
  });

  return res.json({ wishlist });
});

router.post("/:hotelId/toggle", requireAuth, async (req: AuthRequest, res) => {
  const hotelId = String(req.params.hotelId);
  const existing = await prisma.wishlist.findUnique({
    where: { userId_hotelId: { userId: req.user!.userId, hotelId } },
  });

  if (existing) {
    await prisma.wishlist.delete({ where: { id: existing.id } });
    return res.json({ wishlisted: false });
  }

  await prisma.wishlist.create({
    data: { userId: req.user!.userId, hotelId },
  });
  return res.json({ wishlisted: true });
});

export default router;
