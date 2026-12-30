import { describe, it, expect, beforeAll, afterEach } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { executeAgentTool } from "../src/ai/tools.executor.js";
import { resetGroqProvider, setGroqProviderForTesting } from "../src/ai/groq.client.js";

const app = createApp();

describe("StayEase AI Edge Cases & Error Resilience", () => {
  let hotel1: any;
  let room1: any;
  let guestToken = "";
  let guestId = "";

  beforeAll(async () => {
    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: "guest@stayease.com", password: "Guest@123" });
    guestToken = login.body.token;
    guestId = login.body.user.id;

    const hotelsRes = await request(app).get("/api/hotels?limit=2");
    hotel1 = hotelsRes.body.hotels[0];
    const detail = await request(app).get(`/api/hotels/${hotel1.slug}`);
    room1 = detail.body.hotel.rooms[0];
  });

  afterEach(() => {
    resetGroqProvider();
  });

  it("1. Rejects unauthenticated get_user_bookings, create_booking, and cancel_booking", async () => {
    const ctx = { conversationId: "edge-1", sessionId: "edge-s1", userMessage: "test" };
    const r1 = await executeAgentTool("get_user_bookings", {}, ctx);
    const r2 = await executeAgentTool(
      "create_booking",
      { hotel_id: hotel1.id, room_type_id: room1.id, check_in: "2027-09-01", check_out: "2027-09-03" },
      ctx
    );
    const r3 = await executeAgentTool(
      "cancel_booking",
      { booking_id: "SE-FAKE-123", cancellation_reason: "test" },
      ctx
    );
    expect(r1.ok).toBe(false);
    expect(r2.ok).toBe(false);
    expect(r3.ok).toBe(false);
  });

  it("2. Rejects past check-in dates", async () => {
    const res = await executeAgentTool(
      "check_room_availability",
      {
        hotel_id: hotel1.id,
        room_type_id: room1.id,
        check_in: "2020-01-01",
        check_out: "2020-01-03",
      },
      { conversationId: "edge-2", sessionId: "edge-s2", userMessage: "past date" }
    );
    expect(res.ok).toBe(false);
    expect(res.error).toContain("cannot be in the past");
  });

  it("3. Rejects reversed check-in / check-out dates", async () => {
    const res = await executeAgentTool(
      "check_room_availability",
      {
        hotel_id: hotel1.id,
        room_type_id: room1.id,
        check_in: "2027-10-10",
        check_out: "2027-10-05",
      },
      { conversationId: "edge-3", sessionId: "edge-s3", userMessage: "reversed" }
    );
    expect(res.ok).toBe(false);
    expect(res.error).toContain("Check-out date must be after check-in date");
  });

  it("4. Handles string-formatted amenities passed by LLM", async () => {
    const res = await executeAgentTool(
      "search_hotels",
      { amenities: "swimming-pool, spa" },
      { conversationId: "edge-4", sessionId: "edge-s4", userMessage: "amenities string" }
    );
    expect(res.ok).toBe(true);
    expect(res.hotels!.length).toBeGreaterThan(0);
  });

  it("5. Resolves hotel names in compare_hotels", async () => {
    const res = await executeAgentTool(
      "compare_hotels",
      { hotel_ids: ["The Azure Sands Resort & Spa", "Grand Imperial Palace Jaipur"] },
      { conversationId: "edge-5", sessionId: "edge-s5", userMessage: "compare names" }
    );
    expect(res.ok).toBe(true);
    expect(res.hotels!.length).toBe(2);
  });

  it("6. Resolves hotel slug in check_room_availability", async () => {
    const res = await executeAgentTool(
      "check_room_availability",
      {
        hotel_id: hotel1.slug,
        room_type_id: room1.id,
        check_in: "2027-11-10",
        check_out: "2027-11-12",
      },
      { conversationId: "edge-6", sessionId: "edge-s6", userMessage: "slug avail" }
    );
    expect(res.ok).toBe(true);
    expect(res.data.isAvailable).toBe(true);
  });

  it("7. Rejects invalid coupon code cleanly", async () => {
    const res = await executeAgentTool(
      "calculate_booking_price",
      {
        hotel_id: hotel1.id,
        room_type_id: room1.id,
        check_in: "2027-11-10",
        check_out: "2027-11-12",
        coupon_code: "FAKECOUPON",
      },
      { conversationId: "edge-7", sessionId: "edge-s7", userMessage: "bad coupon" }
    );
    expect(res.ok).toBe(false);
    expect(res.error).toContain("Invalid or expired coupon");
  });

  it("8. Handles malformed JSON tool arguments from Groq gracefully", async () => {
    let step = 0;
    setGroqProviderForTesting({
      isConfigured: () => true,
      complete: async () => {
        step += 1;
        if (step === 1) {
          return {
            content: null,
            tool_calls: [
              {
                id: "tc_bad",
                type: "function",
                function: { name: "search_hotels", arguments: "{invalid json" },
              },
            ],
          };
        }
        return { content: "Recovered cleanly from malformed tool args." };
      },
    });

    const res = await request(app)
      .post("/api/ai/chat")
      .send({ message: "Find hotels", sessionId: "edge-s8" });
    expect(res.status).toBe(200);
    expect(res.body.toolCalls[0].ok).toBe(false);
    expect(res.body.reply).toContain("Recovered cleanly");
  });

  it("9. Rejects unauthorized/unknown tool calls", async () => {
    const res = await executeAgentTool(
      "drop_database",
      {},
      { userId: guestId, conversationId: "edge-9", sessionId: "edge-s9", userMessage: "hack" }
    );
    expect(res.ok).toBe(false);
    expect(res.error).toContain("Unauthorized or unknown tool");
  });

  it("10. Rejects empty message with HTTP 400", async () => {
    const res = await request(app)
      .post("/api/ai/chat")
      .set("Authorization", `Bearer ${guestToken}`)
      .send({ message: "" });
    expect(res.status).toBe(400);
  });
});
