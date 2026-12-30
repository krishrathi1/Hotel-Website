import crypto from "crypto";
import { prisma } from "../lib/prisma.js";
import {
  calculateCancellationRefund,
  calculatePriceBreakdown,
  getDateRangeList,
} from "./pricing.service.js";
import { sendAndRecordNotification } from "./email.service.js";

export async function getRoomAvailableCount(
  roomId: string,
  checkIn: string,
  checkOut: string
): Promise<number> {
  const room = await prisma.room.findUnique({ where: { id: roomId } });
  if (!room) throw new Error("Room not found");

  const dates = getDateRangeList(checkIn, checkOut);
  const rows = await prisma.roomInventory.findMany({
    where: { roomId, date: { in: dates } },
  });

  const byDate = new Map(rows.map((r) => [r.date, r.availableRooms]));
  let minAvail = room.totalInventory;
  for (const d of dates) {
    const avail = byDate.has(d) ? byDate.get(d)! : room.totalInventory;
    if (avail < minAvail) minAvail = avail;
  }
  return Math.max(0, minAvail);
}

export async function getQuoteForStay(params: {
  roomId: string;
  checkIn: string;
  checkOut: string;
  roomsCount: number;
  couponCode?: string;
}) {
  const room = await prisma.room.findUnique({
    where: { id: params.roomId },
    include: { hotel: true },
  });
  if (!room) throw new Error("Room not found");

  const dates = getDateRangeList(params.checkIn, params.checkOut);
  const availableRooms = await getRoomAvailableCount(
    params.roomId,
    params.checkIn,
    params.checkOut
  );

  let coupon = null;
  if (params.couponCode && params.couponCode.trim()) {
    const code = params.couponCode.trim().toUpperCase();
    const found = await prisma.coupon.findUnique({ where: { code } });
    const now = new Date();
    if (
      found &&
      found.isActive &&
      found.validFrom <= now &&
      found.validTo >= now
    ) {
      const baseTotal = room.pricePerNight * dates.length * params.roomsCount;
      if (baseTotal >= found.minBookingAmount) {
        coupon = found;
      } else {
        throw new Error(
          `Coupon ${code} requires a minimum room subtotal of $${found.minBookingAmount}`
        );
      }
    } else {
      throw new Error(`Invalid or expired coupon code: ${code}`);
    }
  }

  const breakdown = calculatePriceBreakdown({
    pricePerNight: room.pricePerNight,
    nights: dates.length,
    roomsCount: params.roomsCount,
    discountType: coupon ? (coupon.discountType as "PERCENT" | "FLAT") : null,
    discountValue: coupon?.discountValue,
    maxDiscount: coupon?.maxDiscount,
  });

  return {
    availableRooms,
    isAvailable: availableRooms >= params.roomsCount,
    appliedCoupon: coupon?.code ?? null,
    breakdown,
  };
}

export async function createBookingWithPayment(params: {
  userId: string;
  userEmail: string;
  hotelId: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  roomsCount: number;
  adults: number;
  children: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  specialRequests?: string;
  couponCode?: string;
  paymentMethod: string;
  maskedDetails?: string;
  simulatePaymentFailure?: boolean;
}) {
  const dates = getDateRangeList(params.checkIn, params.checkOut);

  const result = await prisma.$transaction(async (tx) => {
    const room = await tx.room.findUnique({
      where: { id: params.roomId },
      include: { hotel: true },
    });
    if (!room || room.hotelId !== params.hotelId) {
      throw new Error("Selected room does not belong to this hotel");
    }

    const totalGuests = params.adults + params.children;
    if (totalGuests > room.maxGuests * params.roomsCount) {
      throw new Error(
        `Maximum capacity for ${params.roomsCount} room(s) is ${
          room.maxGuests * params.roomsCount
        } guests`
      );
    }

    // Ensure RoomInventory rows exist for every night & atomically decrement
    for (const date of dates) {
      await tx.roomInventory.upsert({
        where: { roomId_date: { roomId: room.id, date } },
        create: {
          roomId: room.id,
          date,
          availableRooms: room.totalInventory,
        },
        update: {},
      });

      const updated = await tx.roomInventory.updateMany({
        where: {
          roomId: room.id,
          date,
          availableRooms: { gte: params.roomsCount },
        },
        data: {
          availableRooms: { decrement: params.roomsCount },
        },
      });

      if (updated.count === 0) {
        throw new Error(
          `Insufficient room availability on ${date}. Please adjust rooms or dates.`
        );
      }
    }

    // Validate coupon and compute authoritative server-side price
    let coupon = null;
    if (params.couponCode && params.couponCode.trim()) {
      const code = params.couponCode.trim().toUpperCase();
      const found = await tx.coupon.findUnique({ where: { code } });
      const now = new Date();
      if (
        !found ||
        !found.isActive ||
        found.validFrom > now ||
        found.validTo < now
      ) {
        throw new Error(`Invalid or expired coupon: ${code}`);
      }
      const baseTotal = room.pricePerNight * dates.length * params.roomsCount;
      if (baseTotal < found.minBookingAmount) {
        throw new Error(
          `Coupon ${code} requires minimum room total of $${found.minBookingAmount}`
        );
      }
      coupon = found;
    }

    const breakdown = calculatePriceBreakdown({
      pricePerNight: room.pricePerNight,
      nights: dates.length,
      roomsCount: params.roomsCount,
      discountType: coupon ? (coupon.discountType as "PERCENT" | "FLAT") : null,
      discountValue: coupon?.discountValue,
      maxDiscount: coupon?.maxDiscount,
    });

    if (params.simulatePaymentFailure) {
      throw new Error("Payment declined by sandbox gateway. No charge was made.");
    }

    const bookingCode = `SE-${crypto.randomBytes(3).toString("hex").toUpperCase()}-${Date.now()
      .toString()
      .slice(-4)}`;
    const transactionRef = `TXN-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    const booking = await tx.booking.create({
      data: {
        bookingCode,
        userId: params.userId,
        hotelId: room.hotelId,
        roomId: room.id,
        checkIn: params.checkIn,
        checkOut: params.checkOut,
        nights: breakdown.nights,
        roomsCount: params.roomsCount,
        adults: params.adults,
        children: params.children,
        roomPriceTotal: breakdown.roomPriceTotal,
        taxes: breakdown.taxes,
        serviceFee: breakdown.serviceFee,
        discountAmount: breakdown.discountAmount,
        totalAmount: breakdown.totalAmount,
        couponCode: coupon?.code ?? null,
        status: "CONFIRMED",
        specialRequests: params.specialRequests || null,
        guests: {
          create: {
            fullName: params.guestName,
            email: params.guestEmail,
            phone: params.guestPhone,
            isPrimary: true,
          },
        },
        payment: {
          create: {
            amount: breakdown.totalAmount,
            currency: "USD",
            method: params.paymentMethod,
            provider: "StayEase Sandbox",
            transactionRef,
            maskedDetails: params.maskedDetails || `${params.paymentMethod} Verified`,
            status: "SUCCEEDED",
            paidAt: new Date(),
          },
        },
      },
      include: {
        hotel: { include: { images: { where: { isPrimary: true }, take: 1 } } },
        room: true,
        guests: true,
        payment: true,
      },
    });

    if (coupon) {
      await tx.coupon.update({
        where: { id: coupon.id },
        data: { usageCount: { increment: 1 } },
      });
    }

    return booking;
  });

  await sendAndRecordNotification({
    userId: params.userId,
    toEmail: params.userEmail,
    type: "BOOKING_CONFIRMED",
    title: `Booking Confirmed: ${result.bookingCode}`,
    message: `Your stay at ${result.hotel.name} (${result.room.name}) from ${result.checkIn} to ${result.checkOut} is confirmed. Total paid: $${result.totalAmount.toFixed(2)}.`,
  });

  return result;
}

export async function cancelBookingAndRefund(params: {
  bookingId: string;
  userId: string;
  isAdmin?: boolean;
  reason: string;
}) {
  const result = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: params.bookingId },
      include: { hotel: true, room: true, payment: true, user: true },
    });

    if (!booking) throw new Error("Booking not found");
    if (!params.isAdmin && booking.userId !== params.userId) {
      throw new Error("Unauthorized to cancel this booking");
    }
    if (booking.status === "CANCELLED") {
      throw new Error("Booking is already cancelled");
    }
    if (booking.status === "COMPLETED") {
      throw new Error("Completed bookings cannot be cancelled");
    }

    const { refundAmount, cancellationFee } = calculateCancellationRefund({
      totalAmount: booking.totalAmount,
      checkIn: booking.checkIn,
      cancellationPolicy: booking.hotel.cancellationPolicy,
      freeCancellationHours: booking.hotel.freeCancellationHours,
    });

    const dates = getDateRangeList(booking.checkIn, booking.checkOut);
    for (const date of dates) {
      await tx.roomInventory.updateMany({
        where: { roomId: booking.roomId, date },
        data: { availableRooms: { increment: booking.roomsCount } },
      });
    }

    const updatedBooking = await tx.booking.update({
      where: { id: booking.id },
      data: { status: "CANCELLED" },
    });

    if (booking.payment && refundAmount > 0) {
      await tx.payment.update({
        where: { id: booking.payment.id },
        data: { status: "REFUNDED" },
      });
    }

    const cancellation = await tx.cancellation.create({
      data: {
        bookingId: booking.id,
        userId: booking.userId,
        reason: params.reason || "User requested cancellation",
        refundAmount,
        cancellationFee,
        refundStatus: refundAmount > 0 ? "PROCESSED" : "NONE",
      },
    });

    return { booking, updatedBooking, cancellation };
  });

  await sendAndRecordNotification({
    userId: result.booking.userId,
    toEmail: result.booking.user.email,
    type: "BOOKING_CANCELLED",
    title: `Booking Cancelled: ${result.booking.bookingCode}`,
    message: `Your booking at ${result.booking.hotel.name} has been cancelled. Refund: $${result.cancellation.refundAmount.toFixed(2)} (Fee: $${result.cancellation.cancellationFee.toFixed(2)}).`,
  });

  return result;
}
