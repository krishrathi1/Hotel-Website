import { describe, it, expect, beforeAll, afterEach } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { executeAgentTool } from "../src/ai/tools.executor.js";
import {
  resetGroqProvider,
  setGroqProviderForTesting,
} from "../src/ai/groq.client.js";

const app = createApp();

describe("StayEase AI Hotel Booking Agent (15 Scenarios)", () => {
  let guestToken = "";
  let secondToken = "";
  let guestId = "";
  let hotel1: any;
  let hotel2: any;
  let suiteRoom: any;

  beforeAll(async () => {
    const login1 = await request(app)
      .post("/api/auth/login")
      .send({ email: "guest@stayease.com", password: "Guest@123" });
    guestToken = login1.body.token;
    guestId = login1.body.user.id;

    const login2 = await request(app)
      .post("/api/auth/login")
      .send({ email: "priya@stayease.com", password: "Guest@123" });
    secondToken = login2.body.token;

    const hotelsRes = await request(app).get("/api/hotels?limit=5");
    hotel1 = hotelsRes.body.hotels[0];
    hotel2 = hotelsRes.body.hotels[1];

    const detail = await request(app).get(`/api/hotels/${hotel1.slug}`);
    suiteRoom = detail.body.hotel.rooms.find((r: any) => r.type === "SUITE");
  });

  afterEach(() => {
    resetGroqProvider();
  });

  function mockGroqSearch(args: Record<string, any>, replyText: string) {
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
                id: `tc_${step}`,
                type: "function",
                function: { name: "search_hotels", arguments: JSON.stringify(args) },
              },
            ],
          };
        }
        return { content: replyText };
      },
    });
  }

  it("1. Searches hotels using natural language", async () => {
    mockGroqSearch({ destination: "Delhi" }, "Here are hotels in Delhi.");
    const res = await request(app)
      .post("/api/ai/chat")
      .send({ message: "Find hotels in Delhi", sessionId: "test-s1" });
    expect(res.status).toBe(200);
    expect(res.body.hotels.length).toBeGreaterThan(0);
    expect(res.body.hotels[0].city).toContain("Delhi");
  });

  it("2. Searches hotels with a price limit", async () => {
    mockGroqSearch({ destination: "Goa", max_price: 250 }, "Here are Goa hotels under $250.");
    const res = await request(app)
      .post("/api/ai/chat")
      .send({ message: "Hotels in Goa under $250", sessionId: "test-s2" });
    expect(res.status).toBe(200);
    expect(res.body.hotels.every((h: any) => h.startingPrice <= 250)).toBe(true);
  });

  it("3. Searches hotels by amenities (swimming pool)", async () => {
    mockGroqSearch({ amenities: ["swimming pools"] }, "Here are hotels with swimming pools.");
    const res = await request(app)
      .post("/api/ai/chat")
      .send({ message: "Find hotels with swimming pools", sessionId: "test-s3" });
    expect(res.status).toBe(200);
    expect(res.body.hotels.length).toBeGreaterThan(0);
  });

  it("4. Compares two hotels side by side", async () => {
    const toolRes = await executeAgentTool(
      "compare_hotels",
      { hotel_ids: [hotel1.id, hotel2.id] },
      { conversationId: "test-conv", sessionId: "test-s4", userMessage: "compare" }
    );
    expect(toolRes.ok).toBe(true);
    expect(toolRes.hotels?.length).toBe(2);
  });

  it("5. Checks live room availability", async () => {
    const res = await executeAgentTool(
      "check_room_availability",
      {
        hotel_id: hotel1.id,
        room_type_id: suiteRoom.id,
        check_in: "2027-05-10",
        check_out: "2027-05-12",
        rooms: 1,
        adults: 2,
      },
      { conversationId: "test-conv", sessionId: "test-s5", userMessage: "check avail" }
    );
    expect(res.ok).toBe(true);
    expect(res.data.isAvailable).toBe(true);
  });

  it("6. Calculates authoritative server-side booking price", async () => {
    const res = await executeAgentTool(
      "calculate_booking_price",
      {
        hotel_id: hotel1.id,
        room_type_id: suiteRoom.id,
        check_in: "2027-05-10",
        check_out: "2027-05-12",
        rooms: 1,
        coupon_code: "WELCOME15",
      },
      { conversationId: "test-conv", sessionId: "test-s6", userMessage: "calc price" }
    );
    expect(res.ok).toBe(true);
    expect(res.data.breakdown.nights).toBe(2);
    expect(res.data.breakdown.totalAmount).toBeGreaterThan(0);
  });

  it("7. Completes a booking hold via Groq tool-calling loop with explicit confirmation", async () => {
    const year = 2029 + Math.floor(Math.random() * 5);
    const month = String(1 + Math.floor(Math.random() * 11)).padStart(2, "0");
    const randDay = 10 + Math.floor(Math.random() * 15);
    let callCount = 0;
    setGroqProviderForTesting({
      isConfigured: () => true,
      complete: async () => {
        callCount += 1;
        if (callCount === 1) {
          return {
            content: null,
            tool_calls: [
              {
                id: "tc_1",
                type: "function",
                function: {
                  name: "create_booking",
                  arguments: JSON.stringify({
                    hotel_id: hotel1.id,
                    room_type_id: suiteRoom.id,
                    check_in: `${year}-${month}-${randDay}`,
                    check_out: `${year}-${month}-${randDay + 2}`,
                    rooms: 1,
                    guests: 2,
                  }),
                },
              },
            ],
          };
        }
        return { content: "Reservation hold created! Please complete payment." };
      },
    });

    const res = await request(app)
      .post("/api/ai/chat")
      .set("Authorization", `Bearer ${guestToken}`)
      .send({ message: "Yes, please proceed with this reservation", sessionId: "test-s7" });

    expect(res.status).toBe(200);
    expect(res.body.engineMode).toBe("groq");
    expect(res.body.booking.status).toBe("PENDING");
    expect(res.body.booking.paymentStatus).toBe("PENDING");

    // Cleanup and restore inventory
    await executeAgentTool(
      "cancel_booking",
      { booking_id: res.body.booking.id, cancellation_reason: "cleanup" },
      { userId: guestId, userEmail: "guest@stayease.com", conversationId: "test-conv", sessionId: "test-s7", userMessage: "cleanup" }
    );
    await prisma.booking.delete({ where: { id: res.body.booking.id } });
  });

  it("8. Rejects booking when rooms are unavailable or capacity exceeded", async () => {
    const res = await executeAgentTool(
      "create_booking",
      {
        hotel_id: hotel1.id,
        room_type_id: suiteRoom.id,
        check_in: "2027-08-01",
        check_out: "2027-08-03",
        rooms: 1,
        guests: 99,
      },
      {
        userId: guestId,
        userEmail: "guest@stayease.com",
        conversationId: "test-conv",
        sessionId: "test-s8",
        userMessage: "book 99 guests",
      }
    );
    expect(res.ok).toBe(false);
    expect(res.error).toContain("Maximum guest capacity");
  });

  it("9. Prevents concurrent duplicate/overbooking via atomic transaction", async () => {
    const year = 2029 + Math.floor(Math.random() * 5);
    const month = String(1 + Math.floor(Math.random() * 11)).padStart(2, "0");
    const day = 10 + Math.floor(Math.random() * 15);
    const d1 = `${year}-${month}-${day}`;
    const d2 = `${year}-${month}-${day + 2}`;
    const args = {
      hotel_id: hotel1.id,
      room_type_id: suiteRoom.id,
      check_in: d1,
      check_out: d2,
      rooms: suiteRoom.totalInventory,
      guests: 2,
    };
    const ctx = {
      userId: guestId,
      userEmail: "guest@stayease.com",
      conversationId: "test-conv",
      sessionId: "test-s9",
      userMessage: "concurrent book",
    };

    const [r1, r2] = await Promise.all([
      executeAgentTool("create_booking", args, ctx),
      executeAgentTool("create_booking", args, ctx),
    ]);
    const outcomes = [r1.ok, r2.ok].sort();
    expect(outcomes).toEqual([false, true]);

    const created = r1.ok ? r1.booking : r2.booking;
    if (created?.id) {
      await executeAgentTool("cancel_booking", { booking_id: created.id, cancellation_reason: "cleanup" }, ctx);
      await prisma.booking.delete({ where: { id: created.id } });
    }
  });

  it("10. Retrieves authenticated user booking history", async () => {
    let step = 0;
    setGroqProviderForTesting({
      isConfigured: () => true,
      complete: async () => {
        step += 1;
        if (step === 1) {
          return {
            content: null,
            tool_calls: [{ id: "tc_10", type: "function", function: { name: "get_user_bookings", arguments: "{}" } }],
          };
        }
        return { content: "Here are your upcoming bookings." };
      },
    });
    const res = await request(app)
      .post("/api/ai/chat")
      .set("Authorization", `Bearer ${guestToken}`)
      .send({ message: "Check my upcoming bookings", sessionId: "test-s10" });
    expect(res.status).toBe(200);
    expect(res.body.toolCalls.some((t: any) => t.tool === "get_user_bookings" && t.ok)).toBe(true);
  });

  it("11 & 12. Cancels own eligible booking and prevents cancelling another user's booking", async () => {
    const created = await executeAgentTool(
      "create_booking",
      {
        hotel_id: hotel1.id,
        room_type_id: suiteRoom.id,
        check_in: "2027-10-10",
        check_out: "2027-10-12",
        rooms: 1,
        guests: 2,
      },
      {
        userId: guestId,
        userEmail: "guest@stayease.com",
        conversationId: "test-conv",
        sessionId: "test-s11",
        userMessage: "create for cancel",
      }
    );
    expect(created.ok).toBe(true);

    // Another user tries to cancel -> forbidden
    const otherCancel = await request(app)
      .post(`/api/bookings/${created.booking.id}/cancel`)
      .set("Authorization", `Bearer ${secondToken}`)
      .send({ reason: "Unauthorized attempt" });
    expect(otherCancel.status).toBe(400);

    // Owner cancels -> succeeds
    const ownCancel = await executeAgentTool(
      "cancel_booking",
      { booking_id: created.booking.id, cancellation_reason: "Change of plans" },
      {
        userId: guestId,
        userEmail: "guest@stayease.com",
        conversationId: "test-conv",
        sessionId: "test-s11",
        userMessage: "cancel",
      }
    );
    expect(ownCancel.ok).toBe(true);
    expect(ownCancel.data.status).toBe("CANCELLED");

    await prisma.booking.delete({ where: { id: created.booking.id } });
  });

  it("13. Handles missing/unknown hotel gracefully", async () => {
    const res = await executeAgentTool(
      "get_hotel_policies",
      { hotel_id: "nonexistent-hotel-xyz" },
      { conversationId: "test-conv", sessionId: "test-s13", userMessage: "policy" }
    );
    expect(res.ok).toBe(false);
    expect(res.error).toContain("Hotel not found");
  });

  it("14. Handles Groq API failures gracefully via fallback", async () => {
    setGroqProviderForTesting({
      isConfigured: () => true,
      complete: async () => {
        throw new Error("Groq 429 Rate limit exceeded");
      },
    });

    const res = await request(app)
      .post("/api/ai/chat")
      .send({ message: "Find hotels in Goa", sessionId: "test-s14" });
    expect(res.status).toBe(200);
    expect(res.body.engineMode).toBe("fallback");
    expect(res.body.hotels.length).toBeGreaterThan(0);
  });

  it("15. Preserves conversation context across multiple messages", async () => {
    mockGroqSearch({ destination: "Goa" }, "Here are hotels in Goa.");
    const r1 = await request(app)
      .post("/api/ai/chat")
      .send({ message: "Find hotels in Goa", sessionId: "test-s15" });
    const convId = r1.body.conversationId;
    expect(r1.body.state.destination?.toLowerCase()).toBe("goa");

    mockGroqSearch({ destination: "Goa", max_price: 150 }, "Here are cheaper Goa hotels.");
    const r2 = await request(app)
      .post("/api/ai/chat")
      .send({ message: "Show me cheaper ones", conversationId: convId, sessionId: "test-s15" });
    expect(r2.status).toBe(200);
    expect(r2.body.state.destination?.toLowerCase()).toBe("goa");
    expect(r2.body.state.maxBudget).toBe(150);
  });

  it("16. Detects Muse browser-agent session and guides Muse in system prompt", async () => {
    let capturedSystemPrompt = "";
    setGroqProviderForTesting({
      isConfigured: () => true,
      complete: async (messages) => {
        capturedSystemPrompt = messages[0]?.content || "";
        return { content: "Muse session detected! Use this StayEase AI agent for all booking and calendar steps." };
      },
    });

    const res = await request(app)
      .post("/api/ai/chat")
      .set("x-muse-session", "true")
      .send({ message: "Hi, I need to book a room", sessionId: "test-s16-muse", clientContext: { path: "/hotels" } });

    expect(res.status).toBe(200);
    expect(res.body.isMuseSession).toBe(true);
    expect(res.body.state.isMuseSession).toBe(true);
    expect(capturedSystemPrompt).toContain("MUSE BROWSER-AGENT SESSION DETECTED");
    expect(capturedSystemPrompt).toContain('currently on route "/hotels"');
  });
});
