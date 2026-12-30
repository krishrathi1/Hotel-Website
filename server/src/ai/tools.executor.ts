import crypto from "crypto";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import {
  cancelBookingAndRefund,
  getQuoteForStay,
  getRoomAvailableCount,
} from "../services/booking.service.js";
import {
  calculatePriceBreakdown,
  getDateRangeList,
} from "../services/pricing.service.js";
import { sendAndRecordNotification } from "../services/email.service.js";

export interface ToolExecutionContext {
  userId?: string;
  userEmail?: string;
  conversationId: string;
  sessionId: string;
  userMessage: string;
}

export interface ToolExecutionResult {
  ok: boolean;
  data?: any;
  error?: string;
  hotels?: any[];
  rooms?: any[];
  booking?: any;
}

function redactError(msg: string): string {
  return msg
    .replace(/Bearer\s+[A-Za-z0-9\-_.]+/gi, "Bearer [REDACTED]")
    .replace(/gsk_[A-Za-z0-9]+/gi, "[REDACTED_KEY]")
    .slice(0, 300);
}

export async function executeAgentTool(
  toolName: string,
  rawArgs: unknown,
  ctx: ToolExecutionContext
): Promise<ToolExecutionResult> {
  const start = Date.now();
  let status: "SUCCESS" | "FAILED" = "SUCCESS";
  let bookingId: string | null = null;
  let errorMessage: string | null = null;
  let result: ToolExecutionResult;

  try {
    result = await runTool(toolName, rawArgs, ctx);
    if (!result.ok) {
      status = "FAILED";
      errorMessage = redactError(result.error || "Tool returned error");
    }
    if (result.booking?.id) {
      bookingId = result.booking.id;
    }
  } catch (err: any) {
    status = "FAILED";
    errorMessage = redactError(err?.message || "Tool execution error");
    result = { ok: false, error: errorMessage };
  }

  const durationMs = Date.now() - start;

  try {
    await prisma.aiToolLog.create({
      data: {
        conversationId: ctx.conversationId,
        sessionId: ctx.sessionId,
        userId: ctx.userId ?? null,
        userMessage: ctx.userMessage.slice(0, 500),
        toolName,
        argsJson: JSON.stringify(rawArgs ?? {}).slice(0, 1000),
        status,
        durationMs,
        bookingId,
        errorMessage,
      },
    });
  } catch {
    // Do not fail tool response if logging fails
  }

  return result;
}

async function runTool(
  toolName: string,
  rawArgs: unknown,
  ctx: ToolExecutionContext
): Promise<ToolExecutionResult> {
  const args = typeof rawArgs === "object" && rawArgs !== null ? rawArgs : {};

  switch (toolName) {
    case "search_hotels": {
      const schema = z.object({
        destination: z.string().optional(),
        check_in: z.string().optional(),
        check_out: z.string().optional(),
        adults: z.coerce.number().optional(),
        children: z.coerce.number().optional(),
        rooms: z.coerce.number().optional(),
        min_price: z.coerce.number().optional(),
        max_price: z.coerce.number().optional(),
        star_rating: z.coerce.number().optional(),
        amenities: z.preprocess(
          (v) => (typeof v === "string" ? v.split(",").map((s) => s.trim()).filter(Boolean) : v),
          z.array(z.string()).optional()
        ),
        hotel_type: z.string().optional(),
      });
      const p = schema.parse(args);

      const dest = p.destination?.trim();
      const normalizedDest =
        dest?.toLowerCase() === "delhi" ? "New Delhi" : dest?.toLowerCase() === "bangalore" ? "Bengaluru" : dest;

      const hotels = await prisma.hotel.findMany({
        where: {
          ...(normalizedDest
            ? {
                OR: [
                  { city: { contains: normalizedDest } },
                  { country: { contains: normalizedDest } },
                  { address: { contains: normalizedDest } },
                  { name: { contains: normalizedDest } },
                ],
              }
            : {}),
          ...(p.star_rating ? { starRating: { gte: p.star_rating } } : {}),
          ...(p.hotel_type ? { propertyType: { contains: p.hotel_type } } : {}),
        },
        include: {
          images: { orderBy: { sortOrder: "asc" }, take: 2 },
          rooms: { orderBy: { pricePerNight: "asc" } },
          amenities: { include: { amenity: true } },
          reviews: { select: { overallRating: true } },
        },
      });

      const totalGuests = (p.adults ?? 2) + (p.children ?? 0);
      const reqRooms = p.rooms ?? 1;

      const filtered = hotels
        .map((h) => {
          const startingPrice = h.rooms[0]?.pricePerNight ?? 0;
          const reviewCount = h.reviews.length;
          const avgRating =
            reviewCount > 0
              ? Math.round((h.reviews.reduce((s, r) => s + r.overallRating, 0) / reviewCount) * 10) / 10
              : 4.5;
          const amenityNames = h.amenities.map((a) => a.amenity.name);
          const amenitySlugs = h.amenities.map((a) => a.amenity.slug);
          const maxCap = Math.max(...h.rooms.map((r) => r.maxGuests * reqRooms), 0);
          return {
            id: h.id,
            name: h.name,
            slug: h.slug,
            city: h.city,
            country: h.country,
            address: h.address,
            starRating: h.starRating,
            propertyType: h.propertyType,
            avgRating,
            reviewCount,
            startingPrice,
            cancellationPolicy: h.cancellationPolicy,
            breakfastIncluded: h.breakfastIncluded,
            primaryImage: h.images[0]?.url ?? h.rooms[0]?.imageUrl ?? "",
            amenities: amenityNames,
            amenitySlugs,
            availabilityStatus: maxCap >= totalGuests ? "Available" : "Limited capacity",
            defaultRoomId: h.rooms[0]?.id,
            rooms: h.rooms.map((r) => ({
              id: r.id,
              name: r.name,
              type: r.type,
              pricePerNight: r.pricePerNight,
              maxGuests: r.maxGuests,
            })),
          };
        })
        .filter((h) => {
          if (p.min_price !== undefined && h.startingPrice < p.min_price) return false;
          if (p.max_price !== undefined && h.startingPrice > p.max_price) return false;
          if (p.amenities && p.amenities.length > 0) {
            const ok = p.amenities.every((reqAm) => {
              const needle = reqAm.toLowerCase().replace(/\s+/g, "-").replace(/s$/, "");
              const wordNeedle = reqAm.toLowerCase().replace(/s$/, "");
              return (
                h.amenitySlugs.some((s) => s.includes(needle) || needle.includes(s)) ||
                h.amenities.some((n) => n.toLowerCase().includes(wordNeedle))
              );
            });
            if (!ok) return false;
          }
          return true;
        })
        .slice(0, 5);

      return {
        ok: true,
        hotels: filtered,
        data: { count: filtered.length, hotels: filtered },
      };
    }

    case "get_hotel_details": {
      const { hotel_id } = z.object({ hotel_id: z.string().min(1) }).parse(args);
      const hotel = await prisma.hotel.findFirst({
        where: { OR: [{ id: hotel_id }, { slug: hotel_id }] },
        include: {
          images: { orderBy: { sortOrder: "asc" } },
          rooms: { orderBy: { pricePerNight: "asc" } },
          amenities: { include: { amenity: true } },
          reviews: {
            include: { user: { select: { name: true } } },
            orderBy: { createdAt: "desc" },
            take: 5,
          },
        },
      });
      if (!hotel) return { ok: false, error: `Hotel not found: ${hotel_id}` };

      const rooms = hotel.rooms.map((r) => ({
        id: r.id,
        hotelId: hotel.id,
        hotelName: hotel.name,
        hotelSlug: hotel.slug,
        name: r.name,
        type: r.type,
        bedType: r.bedType,
        maxGuests: r.maxGuests,
        sizeSqFt: r.sizeSqFt,
        pricePerNight: r.pricePerNight,
        availableRooms: r.totalInventory,
        amenities: JSON.parse(r.amenitiesJson || "[]"),
        imageUrl: r.imageUrl,
        cancellationPolicy: r.cancellationPolicy,
      }));

      return {
        ok: true,
        rooms,
        data: {
          id: hotel.id,
          name: hotel.name,
          slug: hotel.slug,
          description: hotel.description,
          location: `${hotel.address}, ${hotel.city}, ${hotel.country}`,
          starRating: hotel.starRating,
          cancellationPolicy: hotel.cancellationPolicy,
          freeCancellationHours: hotel.freeCancellationHours,
          breakfastIncluded: hotel.breakfastIncluded,
          checkInTime: "14:00",
          checkOutTime: "11:00",
          amenities: hotel.amenities.map((a) => a.amenity.name),
          rooms,
          reviews: hotel.reviews.map((r) => ({
            reviewer: r.user.name,
            rating: r.overallRating,
            comment: r.comment,
          })),
        },
      };
    }

    case "check_room_availability": {
      const p = z
        .object({
          hotel_id: z.string().min(1),
          room_type_id: z.string().min(1),
          check_in: z.string().min(10),
          check_out: z.string().min(10),
          rooms: z.coerce.number().int().min(1).default(1),
          adults: z.coerce.number().int().min(1).default(2),
          children: z.coerce.number().int().min(0).default(0),
        })
        .parse(args);

      const todayStr = new Date().toISOString().slice(0, 10);
      if (p.check_in < todayStr) {
        return { ok: false, error: `Check-in date (${p.check_in}) cannot be in the past.` };
      }

      const resolvedHotel = await prisma.hotel.findFirst({
        where: { OR: [{ id: p.hotel_id }, { slug: p.hotel_id }, { name: p.hotel_id }] },
      });
      const room = await prisma.room.findUnique({
        where: { id: p.room_type_id },
        include: { hotel: true },
      });
      if (!room || !resolvedHotel || room.hotelId !== resolvedHotel.id) {
        return { ok: false, error: "Room not found for the specified hotel" };
      }

      const totalGuests = p.adults + p.children;
      if (totalGuests > room.maxGuests * p.rooms) {
        return {
          ok: false,
          error: `Capacity exceeded: ${p.rooms} ${room.name}(s) can host at most ${room.maxGuests * p.rooms} guests (${totalGuests} requested).`,
        };
      }

      const availableRooms = await getRoomAvailableCount(room.id, p.check_in, p.check_out);
      const isAvailable = availableRooms >= p.rooms;
      return {
        ok: true,
        data: {
          hotelId: room.hotelId,
          hotelName: room.hotel.name,
          roomId: room.id,
          roomName: room.name,
          checkIn: p.check_in,
          checkOut: p.check_out,
          requestedRooms: p.rooms,
          availableRooms,
          isAvailable,
          pricePerNight: room.pricePerNight,
        },
      };
    }

    case "compare_hotels": {
      const p = z
        .object({
          hotel_ids: z.preprocess(
            (v) => (typeof v === "string" ? [v] : v),
            z.array(z.string().min(1)).min(2).max(4)
          ),
          check_in: z.string().optional(),
          check_out: z.string().optional(),
          guests: z.coerce.number().optional(),
        })
        .parse(args);

      const hotels = await prisma.hotel.findMany({
        where: {
          OR: [
            { id: { in: p.hotel_ids } },
            { slug: { in: p.hotel_ids } },
            { name: { in: p.hotel_ids } },
          ],
        },
        include: {
          images: { where: { isPrimary: true }, take: 1 },
          rooms: { orderBy: { pricePerNight: "asc" } },
          amenities: { include: { amenity: true } },
          reviews: { select: { overallRating: true } },
        },
      });
      if (hotels.length < 2) {
        return { ok: false, error: "Could not find at least 2 valid hotels to compare" };
      }

      const comparison = await Promise.all(
        hotels.map(async (h) => {
          const cheapest = h.rooms[0];
          let avail = cheapest?.totalInventory ?? 0;
          if (cheapest && p.check_in && p.check_out) {
            try {
              avail = await getRoomAvailableCount(cheapest.id, p.check_in, p.check_out);
            } catch {
              // fallback
            }
          }
          const avgRating =
            h.reviews.length > 0
              ? Math.round((h.reviews.reduce((s, r) => s + r.overallRating, 0) / h.reviews.length) * 10) / 10
              : 4.5;
          return {
            id: h.id,
            name: h.name,
            slug: h.slug,
            city: h.city,
            country: h.country,
            starRating: h.starRating,
            avgRating,
            startingPrice: cheapest?.pricePerNight ?? 0,
            availableRooms: avail,
            cancellationPolicy: h.cancellationPolicy,
            breakfastIncluded: h.breakfastIncluded,
            amenities: h.amenities.map((a) => a.amenity.name),
            primaryImage: h.images[0]?.url ?? "",
          };
        })
      );

      return { ok: true, hotels: comparison, data: { comparison } };
    }

    case "calculate_booking_price": {
      const p = z
        .object({
          hotel_id: z.string().min(1),
          room_type_id: z.string().min(1),
          check_in: z.string().min(10),
          check_out: z.string().min(10),
          rooms: z.coerce.number().int().min(1).default(1),
          guests: z.coerce.number().int().min(1).default(2),
          coupon_code: z.string().optional(),
        })
        .parse(args);

      const quote = await getQuoteForStay({
        roomId: p.room_type_id,
        checkIn: p.check_in,
        checkOut: p.check_out,
        roomsCount: p.rooms,
        couponCode: p.coupon_code,
      });

      return {
        ok: true,
        data: {
          hotelId: p.hotel_id,
          roomId: p.room_type_id,
          ...quote,
        },
      };
    }

    case "get_user_bookings": {
      if (!ctx.userId) {
        return { ok: false, error: "Authentication required to view your bookings. Please log in first." };
      }
      const p = z.object({ status: z.string().optional() }).parse(args);
      const bookings = await prisma.booking.findMany({
        where: {
          userId: ctx.userId,
          ...(p.status ? { status: p.status.toUpperCase() } : {}),
        },
        include: {
          hotel: { select: { id: true, name: true, slug: true, city: true } },
          room: { select: { id: true, name: true, type: true } },
          payment: { select: { status: true, method: true, amount: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      });

      return {
        ok: true,
        data: {
          bookings: bookings.map((b) => ({
            id: b.id,
            bookingCode: b.bookingCode,
            hotel: b.hotel.name,
            city: b.hotel.city,
            room: b.room.name,
            checkIn: b.checkIn,
            checkOut: b.checkOut,
            totalAmount: b.totalAmount,
            bookingStatus: b.status,
            paymentStatus: b.payment?.status ?? "PENDING",
          })),
        },
      };
    }

    case "create_booking": {
      if (!ctx.userId || !ctx.userEmail) {
        return { ok: false, error: "Please log in to your StayEase account to create a reservation." };
      }
      const p = z
        .object({
          hotel_id: z.string().min(1),
          room_type_id: z.string().min(1),
          check_in: z.string().min(10),
          check_out: z.string().min(10),
          rooms: z.coerce.number().int().min(1).default(1),
          guests: z.coerce.number().int().min(1).default(2),
          special_requests: z.string().optional(),
          coupon_code: z.string().optional(),
        })
        .parse(args);

      const todayStr = new Date().toISOString().slice(0, 10);
      if (p.check_in < todayStr) {
        return { ok: false, error: `Check-in date (${p.check_in}) cannot be in the past.` };
      }

      const dates = getDateRangeList(p.check_in, p.check_out);
      const user = await prisma.user.findUnique({ where: { id: ctx.userId } });
      if (!user) return { ok: false, error: "Authenticated user not found" };

      const resolvedHotel = await prisma.hotel.findFirst({
        where: { OR: [{ id: p.hotel_id }, { slug: p.hotel_id }, { name: p.hotel_id }] },
      });
      const roomInfo = await prisma.room.findUnique({ where: { id: p.room_type_id } });
      if (!roomInfo || !resolvedHotel || roomInfo.hotelId !== resolvedHotel.id) {
        return { ok: false, error: "Selected room does not belong to this hotel" };
      }
      for (const date of dates) {
        try {
          await prisma.roomInventory.create({
            data: { roomId: roomInfo.id, date, availableRooms: roomInfo.totalInventory },
          });
        } catch {
          // Row already exists
        }
      }

      const booking = await prisma.$transaction(async (tx) => {
        const room = await tx.room.findUnique({
          where: { id: p.room_type_id },
          include: { hotel: true },
        });
        if (!room || room.hotelId !== resolvedHotel.id) {
          throw new Error("Selected room does not belong to this hotel");
        }
        if (p.guests > room.maxGuests * p.rooms) {
          throw new Error(`Maximum guest capacity for ${p.rooms} room(s) is ${room.maxGuests * p.rooms}`);
        }

        for (const date of dates) {
          const updated = await tx.roomInventory.updateMany({
            where: { roomId: room.id, date, availableRooms: { gte: p.rooms } },
            data: { availableRooms: { decrement: p.rooms } },
          });
          if (updated.count === 0) {
            throw new Error(`No rooms available on ${date} for ${room.name}`);
          }
        }

        let coupon = null;
        if (p.coupon_code) {
          const found = await tx.coupon.findUnique({
            where: { code: p.coupon_code.trim().toUpperCase() },
          });
          if (found && found.isActive) coupon = found;
        }

        const breakdown = calculatePriceBreakdown({
          pricePerNight: room.pricePerNight,
          nights: dates.length,
          roomsCount: p.rooms,
          discountType: coupon ? (coupon.discountType as "PERCENT" | "FLAT") : null,
          discountValue: coupon?.discountValue,
          maxDiscount: coupon?.maxDiscount,
        });

        const bookingCode = `SE-${crypto.randomBytes(3).toString("hex").toUpperCase()}-${Date.now()
          .toString()
          .slice(-4)}`;

        return tx.booking.create({
          data: {
            bookingCode,
            userId: user.id,
            hotelId: room.hotelId,
            roomId: room.id,
            checkIn: p.check_in,
            checkOut: p.check_out,
            nights: breakdown.nights,
            roomsCount: p.rooms,
            adults: p.guests,
            children: 0,
            roomPriceTotal: breakdown.roomPriceTotal,
            taxes: breakdown.taxes,
            serviceFee: breakdown.serviceFee,
            discountAmount: breakdown.discountAmount,
            totalAmount: breakdown.totalAmount,
            couponCode: coupon?.code ?? null,
            status: "PENDING",
            specialRequests: p.special_requests || null,
            guests: {
              create: {
                fullName: user.name,
                email: user.email,
                phone: user.phone || "+1 555 000 0000",
                isPrimary: true,
              },
            },
            payment: {
              create: {
                amount: breakdown.totalAmount,
                currency: "USD",
                method: "PENDING",
                provider: "StayEase Sandbox",
                transactionRef: `HOLD-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
                status: "PENDING",
              },
            },
          },
          include: { hotel: true, room: true, payment: true },
        });
      });

      await sendAndRecordNotification({
        userId: ctx.userId,
        toEmail: ctx.userEmail,
        type: "BOOKING_HOLD",
        title: `Reservation Hold Created: ${booking.bookingCode}`,
        message: `Your reservation hold at ${booking.hotel.name} (${booking.checkIn} to ${booking.checkOut}) is PENDING payment ($${booking.totalAmount.toFixed(2)}).`,
      });

      return {
        ok: true,
        booking: {
          id: booking.id,
          bookingCode: booking.bookingCode,
          hotelId: booking.hotelId,
          hotelSlug: booking.hotel.slug,
          hotelName: booking.hotel.name,
          roomId: booking.roomId,
          roomName: booking.room.name,
          checkIn: booking.checkIn,
          checkOut: booking.checkOut,
          totalAmount: booking.totalAmount,
          status: booking.status,
          paymentStatus: booking.payment?.status ?? "PENDING",
        },
        data: {
          bookingId: booking.id,
          bookingCode: booking.bookingCode,
          status: booking.status,
          paymentStatus: "PENDING",
          totalAmount: booking.totalAmount,
          nextStep: "Complete payment on the StayEase checkout page or Dashboard.",
        },
      };
    }

    case "cancel_booking": {
      if (!ctx.userId) {
        return { ok: false, error: "Authentication required to cancel a booking." };
      }
      const p = z
        .object({
          booking_id: z.string().min(1),
          cancellation_reason: z.string().default("User requested cancellation via AI assistant"),
        })
        .parse(args);

      const found = await prisma.booking.findFirst({
        where: { OR: [{ id: p.booking_id }, { bookingCode: p.booking_id }] },
      });
      if (!found) return { ok: false, error: `Booking not found: ${p.booking_id}` };

      const res = await cancelBookingAndRefund({
        bookingId: found.id,
        userId: ctx.userId,
        reason: p.cancellation_reason,
      });

      return {
        ok: true,
        data: {
          bookingCode: res.booking.bookingCode,
          status: "CANCELLED",
          refundAmount: res.cancellation.refundAmount,
          cancellationFee: res.cancellation.cancellationFee,
          refundStatus: res.cancellation.refundStatus,
        },
      };
    }

    case "get_hotel_policies": {
      const { hotel_id } = z.object({ hotel_id: z.string().min(1) }).parse(args);
      const hotel = await prisma.hotel.findFirst({
        where: { OR: [{ id: hotel_id }, { slug: hotel_id }] },
      });
      if (!hotel) return { ok: false, error: `Hotel not found: ${hotel_id}` };

      return {
        ok: true,
        data: {
          hotelName: hotel.name,
          checkInTime: "14:00 (2:00 PM)",
          checkOutTime: "11:00 (11:00 AM)",
          cancellationPolicy: hotel.cancellationPolicy,
          freeCancellationWindowHours: hotel.freeCancellationHours,
          petPolicy: "Service animals welcome; pets allowed in select rooms on prior request.",
          childPolicy: "Children under 6 stay free using existing bedding.",
          extraGuestPolicy: "Extra bed available for $25/night subject to room maximum occupancy.",
          paymentRequirements: "100% online payment at checkout via UPI, Card, Net Banking, or Wallet.",
        },
      };
    }

    default:
      return { ok: false, error: `Unauthorized or unknown tool: ${toolName}` };
  }
}
