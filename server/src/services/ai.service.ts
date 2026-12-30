import { prisma } from "../lib/prisma.js";
import { calculatePriceBreakdown, getDateRangeList } from "./pricing.service.js";
import { getRoomAvailableCount } from "./booking.service.js";

export interface AiChatResponse {
  reply: string;
  recommendedHotels: Array<{
    id: string;
    name: string;
    slug: string;
    city: string;
    starRating: number;
    startingPrice: number;
    cancellationPolicy: string;
    breakfastIncluded: boolean;
    imageUrl: string;
  }>;
}

export async function handleAiAssistantQuery(params: {
  message: string;
  city?: string;
  maxBudget?: number;
  checkIn?: string;
  checkOut?: string;
}): Promise<AiChatResponse> {
  const q = params.message.toLowerCase();

  // Extract budget if mentioned like "under $200" or "budget 150"
  const budgetMatch = q.match(/(?:under|below|max|budget)\s*\$?\s*(\d+)/i) || q.match(/\$(\d+)/);
  const extractedBudget = params.maxBudget ?? (budgetMatch ? Number(budgetMatch[1]) : undefined);

  // Find matching cities from DB dynamically
  const allCities = await prisma.hotel.findMany({
    select: { city: true },
    distinct: ["city"],
  });
  const matchedCity =
    params.city ||
    allCities.find((c) => q.includes(c.city.toLowerCase()))?.city;

  const hotels = await prisma.hotel.findMany({
    where: {
      ...(matchedCity ? { city: matchedCity } : {}),
      ...(q.includes("breakfast") ? { breakfastIncluded: true } : {}),
      ...(q.includes("free cancellation") || q.includes("flexible")
        ? { cancellationPolicy: "FLEXIBLE" }
        : {}),
      ...(q.includes("resort") || q.includes("beach")
        ? { propertyType: { in: ["Resort", "Villa"] } }
        : {}),
      ...(q.includes("mountain") || q.includes("lodge")
        ? { propertyType: "Mountain Lodge" }
        : {}),
    },
    include: {
      images: { where: { isPrimary: true }, take: 1 },
      rooms: { orderBy: { pricePerNight: "asc" } },
      amenities: { include: { amenity: true } },
      reviews: { select: { overallRating: true } },
    },
    take: 12,
  });

  // Filter by budget on real room prices
  const filtered = hotels.filter((h) => {
    const minPrice = h.rooms[0]?.pricePerNight ?? 9999;
    if (extractedBudget && minPrice > extractedBudget) return false;
    return true;
  });

  const topHotels = filtered.slice(0, 3);
  const recommendedHotels = topHotels.map((h) => ({
    id: h.id,
    name: h.name,
    slug: h.slug,
    city: h.city,
    starRating: h.starRating,
    startingPrice: h.rooms[0]?.pricePerNight ?? 0,
    cancellationPolicy: h.cancellationPolicy,
    breakfastIncluded: h.breakfastIncluded,
    imageUrl: h.images[0]?.url ?? h.rooms[0]?.imageUrl ?? "",
  }));

  // Price & availability calculation if dates provided
  if (params.checkIn && params.checkOut && topHotels.length > 0) {
    try {
      const dates = getDateRangeList(params.checkIn, params.checkOut);
      const firstHotel = topHotels[0];
      const firstRoom = firstHotel.rooms[0];
      if (firstRoom) {
        const avail = await getRoomAvailableCount(firstRoom.id, params.checkIn, params.checkOut);
        const quote = calculatePriceBreakdown({
          pricePerNight: firstRoom.pricePerNight,
          nights: dates.length,
          roomsCount: 1,
        });
        const reply = `Based on live StayEase inventory for ${params.checkIn} to ${params.checkOut} (${dates.length} nights):\n\n• **${firstHotel.name}** (${firstHotel.city}) — ${firstRoom.name} has **${avail} room(s)** available at $${firstRoom.pricePerNight}/night.\n• Estimated total (incl. 12% taxes & 5% service fee): **$${quote.totalAmount.toFixed(2)}**.\n• Cancellation policy: **${firstHotel.cancellationPolicy}** (${firstHotel.freeCancellationHours}h free cancellation window).`;
        return { reply, recommendedHotels };
      }
    } catch {
      // Fall through to standard response
    }
  }

  if (q.includes("compare") && topHotels.length >= 2) {
    const [a, b] = topHotels;
    const aAmen = a.amenities.map((x) => x.amenity.name).slice(0, 5).join(", ");
    const bAmen = b.amenities.map((x) => x.amenity.name).slice(0, 5).join(", ");
    return {
      reply: `Here is a live comparison from our catalog:\n\n1. **${a.name}** (${a.city}, ${a.starRating}★) — From **$${a.rooms[0]?.pricePerNight}/night** | Policy: ${a.cancellationPolicy} | Breakfast: ${a.breakfastIncluded ? "Included" : "Optional"}\n   Facilities: ${aAmen}\n\n2. **${b.name}** (${b.city}, ${b.starRating}★) — From **$${b.rooms[0]?.pricePerNight}/night** | Policy: ${b.cancellationPolicy} | Breakfast: ${b.breakfastIncluded ? "Included" : "Optional"}\n   Facilities: ${bAmen}`,
      recommendedHotels,
    };
  }

  if (q.includes("cancel") || q.includes("refund") || q.includes("policy")) {
    return {
      reply:
        "StayEase hotels use three transparent cancellation policies:\n• **FLEXIBLE**: 100% full refund up to 48 hours before check-in.\n• **MODERATE**: 80% refund (20% fee) up to 24 hours before check-in.\n• **STRICT**: 50% refund up to 24 hours before check-in; non-refundable within 24 hours.\n\nYou can cancel directly from your User Dashboard and receive instant refund status tracking.",
      recommendedHotels,
    };
  }

  if (recommendedHotels.length === 0) {
    return {
      reply: `I checked our live hotel inventory${matchedCity ? ` in ${matchedCity}` : ""}${
        extractedBudget ? ` under $${extractedBudget}/night` : ""
      }, and no properties matched those exact criteria. Try increasing your budget or exploring destinations like Goa, Jaipur, Mumbai, Manali, Udaipur, or Bali.`,
      recommendedHotels: [],
    };
  }

  const summaryLines = recommendedHotels
    .map(
      (h) =>
        `• **${h.name}** (${h.city}, ${h.starRating}★) — Starting at **$${h.startingPrice}/night** • ${h.cancellationPolicy} cancellation${
          h.breakfastIncluded ? " • Breakfast included" : ""
        }`
    )
    .join("\n");

  return {
    reply: `Here are the top live options from StayEase${matchedCity ? ` in **${matchedCity}**` : ""}${
      extractedBudget ? ` under **$${extractedBudget}/night**` : ""
    }:\n\n${summaryLines}\n\nClick any hotel below to inspect room types, live availability, and exact pricing.`,
    recommendedHotels,
  };
}
