import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import {
  calculateCancellationRefund,
  calculatePriceBreakdown,
} from "../src/services/pricing.service.js";

const app = createApp();

describe("StayEase Pricing & Booking Business Logic", () => {
  it("calculates server-side price breakdown accurately with taxes and service fee", () => {
    const res = calculatePriceBreakdown({
      pricePerNight: 200,
      nights: 3,
      roomsCount: 1,
      discountType: "PERCENT",
      discountValue: 15,
      maxDiscount: 80,
    });
    expect(res.roomPriceTotal).toBe(600);
    expect(res.taxes).toBe(72);
    expect(res.serviceFee).toBe(30);
    expect(res.discountAmount).toBe(80);
    expect(res.totalAmount).toBe(622);
  });

  it("calculates cancellation refund according to policy", () => {
    const flex = calculateCancellationRefund({
      totalAmount: 500,
      checkIn: "2027-06-10",
      cancellationPolicy: "FLEXIBLE",
      freeCancellationHours: 48,
      now: new Date("2027-06-01T00:00:00.000Z"),
    });
    expect(flex.refundAmount).toBe(500);
    expect(flex.cancellationFee).toBe(0);

    const mod = calculateCancellationRefund({
      totalAmount: 500,
      checkIn: "2027-06-10",
      cancellationPolicy: "MODERATE",
      freeCancellationHours: 24,
      now: new Date("2027-06-01T00:00:00.000Z"),
    });
    expect(mod.refundAmount).toBe(400);
    expect(mod.cancellationFee).toBe(100);
  });
});

describe("StayEase API Integration & Concurrent Booking Prevention", () => {
  let token = "";
  let hotelId = "";
  let suiteRoomId = "";

  beforeAll(async () => {
    const loginRes = await request(app)
      .post("/api/auth/login")
      .send({ email: "guest@stayease.com", password: "Guest@123" });
    token = loginRes.body.token;

    const hotelsRes = await request(app).get("/api/hotels");
    const hotel = hotelsRes.body.hotels[0];
    hotelId = hotel.id;

    const detailRes = await request(app).get(`/api/hotels/${hotel.slug}`);
    const suite = detailRes.body.hotel.rooms.find((r: any) => r.type === "SUITE");
    suiteRoomId = suite.id;
  });

  it("rejects unauthenticated booking creation", async () => {
    const res = await request(app).post("/api/bookings").send({});
    expect(res.status).toBe(401);
  });

  it("prevents concurrent double-booking when room inventory is exhausted", async () => {
    // Suite has totalInventory = 2; request 2 rooms in two concurrent requests for far future dates
    const d1 = "2027-03-10";
    const d2 = "2027-03-12";
    const payload = {
      hotelId,
      roomId: suiteRoomId,
      checkIn: d1,
      checkOut: d2,
      roomsCount: 2,
      adults: 2,
      children: 0,
      guestName: "Test Guest",
      guestEmail: "guest@stayease.com",
      guestPhone: "+15550001111",
      paymentMethod: "UPI",
      maskedDetails: "test@upi",
    };

    const [r1, r2] = await Promise.all([
      request(app).post("/api/bookings").set("Authorization", `Bearer ${token}`).send(payload),
      request(app).post("/api/bookings").set("Authorization", `Bearer ${token}`).send(payload),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 400]);

    // Clean up created test booking
    const created = r1.status === 201 ? r1.body.booking : r2.body.booking;
    if (created?.id) {
      await request(app)
        .post(`/api/bookings/${created.id}/cancel`)
        .set("Authorization", `Bearer ${token}`)
        .send({ reason: "Test cleanup" });
      await prisma.booking.delete({ where: { id: created.id } });
    }
  });
});
