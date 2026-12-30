export const TAX_RATE = 0.12; // 12% GST/Hotel Tax
export const SERVICE_FEE_RATE = 0.05; // 5% platform service fee

export function getDateRangeList(checkIn: string, checkOut: string): string[] {
  const start = new Date(`${checkIn}T00:00:00.000Z`);
  const end = new Date(`${checkOut}T00:00:00.000Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new Error("Invalid check-in or check-out date format (YYYY-MM-DD required)");
  }
  if (end <= start) {
    throw new Error("Check-out date must be after check-in date");
  }

  const dates: string[] = [];
  const cursor = new Date(start);
  while (cursor < end) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  if (dates.length > 60) {
    throw new Error("Maximum stay duration is 60 nights");
  }
  return dates;
}

export interface PriceBreakdown {
  nights: number;
  nightlyRate: number;
  roomPriceTotal: number;
  taxes: number;
  serviceFee: number;
  discountAmount: number;
  totalAmount: number;
}

export function calculatePriceBreakdown(params: {
  pricePerNight: number;
  nights: number;
  roomsCount: number;
  discountType?: "PERCENT" | "FLAT" | null;
  discountValue?: number;
  maxDiscount?: number | null;
}): PriceBreakdown {
  const roomPriceTotal = round2(params.pricePerNight * params.nights * params.roomsCount);
  const taxes = round2(roomPriceTotal * TAX_RATE);
  const serviceFee = round2(roomPriceTotal * SERVICE_FEE_RATE);

  let discountAmount = 0;
  if (params.discountType && params.discountValue) {
    if (params.discountType === "PERCENT") {
      discountAmount = round2((roomPriceTotal * params.discountValue) / 100);
      if (params.maxDiscount && discountAmount > params.maxDiscount) {
        discountAmount = round2(params.maxDiscount);
      }
    } else if (params.discountType === "FLAT") {
      discountAmount = round2(Math.min(params.discountValue, roomPriceTotal));
    }
  }

  const totalAmount = round2(Math.max(0, roomPriceTotal + taxes + serviceFee - discountAmount));

  return {
    nights: params.nights,
    nightlyRate: params.pricePerNight,
    roomPriceTotal,
    taxes,
    serviceFee,
    discountAmount,
    totalAmount,
  };
}

export function calculateCancellationRefund(params: {
  totalAmount: number;
  checkIn: string;
  cancellationPolicy: string;
  freeCancellationHours: number;
  now?: Date;
}): { refundAmount: number; cancellationFee: number; refundEligible: boolean } {
  const now = params.now ?? new Date();
  const checkInDate = new Date(`${params.checkIn}T14:00:00.000Z`);
  const hoursUntilCheckIn = (checkInDate.getTime() - now.getTime()) / (1000 * 60 * 60);

  if (params.cancellationPolicy === "FLEXIBLE" && hoursUntilCheckIn >= params.freeCancellationHours) {
    return {
      refundAmount: round2(params.totalAmount),
      cancellationFee: 0,
      refundEligible: true,
    };
  }

  if (params.cancellationPolicy === "MODERATE" && hoursUntilCheckIn >= 24) {
    const fee = round2(params.totalAmount * 0.2);
    return {
      refundAmount: round2(params.totalAmount - fee),
      cancellationFee: fee,
      refundEligible: true,
    };
  }

  if (hoursUntilCheckIn >= 24) {
    const fee = round2(params.totalAmount * 0.5);
    return {
      refundAmount: round2(params.totalAmount - fee),
      cancellationFee: fee,
      refundEligible: true,
    };
  }

  // Within 24h or STRICT late cancellation
  return {
    refundAmount: 0,
    cancellationFee: round2(params.totalAmount),
    refundEligible: false,
  };
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
