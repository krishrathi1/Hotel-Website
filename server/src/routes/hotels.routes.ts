import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { optionalAuth, requireAuth, type AuthRequest } from "../lib/auth.js";
import { getRoomAvailableCount } from "../services/booking.service.js";

const router = Router();

router.get("/destinations", async (_req, res) => {
  const hotels = await prisma.hotel.findMany({
    include: {
      images: { where: { isPrimary: true }, take: 1 },
      rooms: { orderBy: { pricePerNight: "asc" }, take: 1 },
    },
  });

  const map = new Map<
    string,
    { city: string; country: string; hotelCount: number; startingPrice: number; imageUrl: string }
  >();

  for (const h of hotels) {
    const price = h.rooms[0]?.pricePerNight ?? 0;
    const existing = map.get(h.city);
    if (!existing) {
      map.set(h.city, {
        city: h.city,
        country: h.country,
        hotelCount: 1,
        startingPrice: price,
        imageUrl: h.images[0]?.url ?? "",
      });
    } else {
      existing.hotelCount += 1;
      if (price < existing.startingPrice) existing.startingPrice = price;
    }
  }

  return res.json({ destinations: Array.from(map.values()) });
});

router.get("/offers", async (_req, res) => {
  const coupons = await prisma.coupon.findMany({
    where: { isActive: true },
    orderBy: { discountValue: "desc" },
  });
  return res.json({ coupons });
});

router.get("/", optionalAuth, async (req: AuthRequest, res) => {
  try {
    const q = (req.query.q as string) || "";
    const city = (req.query.city as string) || "";
    const propertyType = (req.query.propertyType as string) || "";
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : 0;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : 100000;
    const starRatings = req.query.stars
      ? String(req.query.stars)
          .split(",")
          .map(Number)
          .filter(Boolean)
      : [];
    const minGuestRating = req.query.minGuestRating ? Number(req.query.minGuestRating) : 0;
    const freeCancellation = req.query.freeCancellation === "true";
    const breakfastIncluded = req.query.breakfastIncluded === "true";
    const amenitiesParam = req.query.amenities
      ? String(req.query.amenities)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    const sort = (req.query.sort as string) || "recommended";
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(24, Math.max(1, Number(req.query.limit || 9)));

    const where: any = {};
    if (city) {
      where.city = { contains: city };
    }
    if (q) {
      where.OR = [
        { name: { contains: q } },
        { city: { contains: q } },
        { country: { contains: q } },
        { description: { contains: q } },
      ];
    }
    if (propertyType) {
      where.propertyType = propertyType;
    }
    if (starRatings.length > 0) {
      where.starRating = { in: starRatings };
    }
    if (freeCancellation) {
      where.cancellationPolicy = "FLEXIBLE";
    }
    if (breakfastIncluded) {
      where.breakfastIncluded = true;
    }

    const hotels = await prisma.hotel.findMany({
      where,
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        rooms: { orderBy: { pricePerNight: "asc" } },
        amenities: { include: { amenity: true } },
        reviews: { select: { overallRating: true } },
      },
    });

    let wishlistIds = new Set<string>();
    if (req.user) {
      const wl = await prisma.wishlist.findMany({
        where: { userId: req.user.userId },
        select: { hotelId: true },
      });
      wishlistIds = new Set(wl.map((w) => w.hotelId));
    }

    const enriched = hotels
      .map((h) => {
        const startingPrice = h.rooms[0]?.pricePerNight ?? 0;
        const reviewCount = h.reviews.length;
        const avgRating =
          reviewCount > 0
            ? Math.round(
                (h.reviews.reduce((s, r) => s + r.overallRating, 0) / reviewCount) * 10
              ) / 10
            : 4.5;
        const amenitySlugs = h.amenities.map((a) => a.amenity.slug);
        const amenityNames = h.amenities.map((a) => a.amenity.name);

        return {
          id: h.id,
          name: h.name,
          slug: h.slug,
          description: h.description,
          city: h.city,
          country: h.country,
          address: h.address,
          latitude: h.latitude,
          longitude: h.longitude,
          starRating: h.starRating,
          propertyType: h.propertyType,
          distanceFromCenterKm: h.distanceFromCenterKm,
          cancellationPolicy: h.cancellationPolicy,
          freeCancellationHours: h.freeCancellationHours,
          breakfastIncluded: h.breakfastIncluded,
          isTrending: h.isTrending,
          isFeatured: h.isFeatured,
          startingPrice,
          avgRating,
          reviewCount,
          primaryImage: h.images[0]?.url ?? h.rooms[0]?.imageUrl ?? "",
          images: h.images,
          amenities: amenityNames,
          amenitySlugs,
          isWishlisted: wishlistIds.has(h.id),
        };
      })
      .filter((h) => {
        if (h.startingPrice < minPrice || h.startingPrice > maxPrice) return false;
        if (h.avgRating < minGuestRating) return false;
        if (amenitiesParam.length > 0) {
          const hasAll = amenitiesParam.every((slug) => h.amenitySlugs.includes(slug));
          if (!hasAll) return false;
        }
        return true;
      });

    enriched.sort((a, b) => {
      switch (sort) {
        case "price_asc":
          return a.startingPrice - b.startingPrice;
        case "price_desc":
          return b.startingPrice - a.startingPrice;
        case "rating_desc":
          return b.avgRating - a.avgRating;
        case "reviews_desc":
          return b.reviewCount - a.reviewCount;
        default:
          return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0) || b.avgRating - a.avgRating;
      }
    });

    const total = enriched.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const items = enriched.slice((page - 1) * limit, page * limit);

    return res.json({
      hotels: items,
      pagination: { total, page, limit, totalPages },
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to fetch hotels" });
  }
});

router.get("/:slugOrId", optionalAuth, async (req: AuthRequest, res) => {
  try {
    const key = String(req.params.slugOrId);
    const checkIn = req.query.checkIn as string | undefined;
    const checkOut = req.query.checkOut as string | undefined;

    const hotel = await prisma.hotel.findFirst({
      where: { OR: [{ slug: key }, { id: key }] },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        rooms: { orderBy: { pricePerNight: "asc" } },
        amenities: { include: { amenity: true } },
        reviews: {
          include: { user: { select: { id: true, name: true, avatarUrl: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!hotel) return res.status(404).json({ error: "Hotel not found" });

    let isWishlisted = false;
    if (req.user) {
      const wl = await prisma.wishlist.findUnique({
        where: { userId_hotelId: { userId: req.user.userId, hotelId: hotel.id } },
      });
      isWishlisted = Boolean(wl);
    }

    const roomsWithAvailability = await Promise.all(
      hotel.rooms.map(async (r) => {
        let availableRooms = r.totalInventory;
        if (checkIn && checkOut) {
          try {
            availableRooms = await getRoomAvailableCount(r.id, checkIn, checkOut);
          } catch {
            availableRooms = r.totalInventory;
          }
        }
        return {
          ...r,
          amenities: JSON.parse(r.amenitiesJson || "[]"),
          availableRooms,
        };
      })
    );

    const reviewCount = hotel.reviews.length;
    const avgRating =
      reviewCount > 0
        ? Math.round(
            (hotel.reviews.reduce((s, r) => s + r.overallRating, 0) / reviewCount) * 10
          ) / 10
        : 4.5;

    const categoryRatings =
      reviewCount > 0
        ? {
            cleanliness:
              Math.round(
                (hotel.reviews.reduce((s, r) => s + r.cleanlinessRating, 0) / reviewCount) * 10
              ) / 10,
            service:
              Math.round(
                (hotel.reviews.reduce((s, r) => s + r.serviceRating, 0) / reviewCount) * 10
              ) / 10,
            location:
              Math.round(
                (hotel.reviews.reduce((s, r) => s + r.locationRating, 0) / reviewCount) * 10
              ) / 10,
            value:
              Math.round(
                (hotel.reviews.reduce((s, r) => s + r.valueRating, 0) / reviewCount) * 10
              ) / 10,
          }
        : { cleanliness: 4.7, service: 4.6, location: 4.8, value: 4.5 };

    return res.json({
      hotel: {
        ...hotel,
        amenities: hotel.amenities.map((a) => a.amenity),
        rooms: roomsWithAvailability,
        avgRating,
        reviewCount,
        categoryRatings,
        isWishlisted,
      },
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to load hotel details" });
  }
});

router.post("/:hotelId/reviews", requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      overallRating: z.number().min(1).max(5),
      cleanlinessRating: z.number().min(1).max(5).default(5),
      serviceRating: z.number().min(1).max(5).default(5),
      locationRating: z.number().min(1).max(5).default(5),
      valueRating: z.number().min(1).max(5).default(5),
      comment: z.string().min(5).max(1000),
    });
    const parsed = schema.parse(req.body);

    const verifiedBooking = await prisma.booking.findFirst({
      where: {
        userId: req.user!.userId,
        hotelId: String(req.params.hotelId),
        status: { in: ["CONFIRMED", "COMPLETED"] },
      },
    });

    const review = await prisma.review.create({
      data: {
        userId: req.user!.userId,
        hotelId: String(req.params.hotelId),
        bookingId: verifiedBooking?.id ?? null,
        overallRating: parsed.overallRating,
        cleanlinessRating: parsed.cleanlinessRating,
        serviceRating: parsed.serviceRating,
        locationRating: parsed.locationRating,
        valueRating: parsed.valueRating,
        comment: parsed.comment.trim(),
        isVerified: Boolean(verifiedBooking),
      },
      include: { user: { select: { id: true, name: true, avatarUrl: true } } },
    });

    return res.status(201).json({ review });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || "Failed to submit review" });
  }
});

export default router;
