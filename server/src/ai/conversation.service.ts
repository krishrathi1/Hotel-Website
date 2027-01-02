import { prisma } from "../lib/prisma.js";

export interface ConversationState {
  isMuseSession?: boolean;
  destination?: string;
  checkIn?: string;
  checkOut?: string;
  adults?: number;
  children?: number;
  rooms?: number;
  maxBudget?: number;
  lastDisplayedHotels?: Array<{ id: string; name: string; slug: string; city: string; startingPrice: number }>;
  selectedHotelId?: string;
  selectedRoomId?: string;
  pendingBookingDraft?: {
    hotelId: string;
    hotelName: string;
    roomId: string;
    roomName: string;
    checkIn: string;
    checkOut: string;
    guests: number;
    couponCode?: string;
  };
}

export async function getOrCreateConversation(params: {
  conversationId?: string;
  sessionId: string;
  userId?: string;
}) {
  if (params.conversationId) {
    const existing = await prisma.aiConversation.findUnique({
      where: { id: params.conversationId },
      include: { messages: { orderBy: { createdAt: "asc" }, take: 30 } },
    });
    if (existing) {
      // Enforce strict user/session isolation
      if (existing.userId && existing.userId !== params.userId) {
        throw new Error("Unauthorized access to this conversation");
      }
      if (!existing.userId && existing.sessionId !== params.sessionId && !params.userId) {
        throw new Error("Unauthorized session access to this conversation");
      }
      return existing;
    }
  }

  return prisma.aiConversation.create({
    data: {
      sessionId: params.sessionId,
      userId: params.userId ?? null,
      title: "StayEase AI Chat",
      stateJson: "{}",
    },
    include: { messages: true },
  });
}

export function parseState(stateJson: string): ConversationState {
  try {
    return JSON.parse(stateJson || "{}");
  } catch {
    return {};
  }
}

export async function saveConversationTurn(params: {
  conversationId: string;
  userMessage: string;
  assistantMessage: string;
  state: ConversationState;
  hotels?: any[];
  rooms?: any[];
  booking?: any;
  userId?: string;
}) {
  await prisma.aiConversation.upsert({
    where: { id: params.conversationId },
    update: {
      stateJson: JSON.stringify(params.state),
      ...(params.userId ? { userId: params.userId } : {}),
      title: params.state.destination
        ? `Stays in ${params.state.destination}`
        : params.userMessage.slice(0, 40),
    },
    create: {
      id: params.conversationId,
      sessionId: "recovered",
      userId: params.userId ?? null,
      stateJson: JSON.stringify(params.state),
      title: params.state.destination
        ? `Stays in ${params.state.destination}`
        : params.userMessage.slice(0, 40),
    },
  });

  await prisma.aiMessage.createMany({
    data: [
      {
        conversationId: params.conversationId,
        role: "user",
        content: params.userMessage,
      },
      {
        conversationId: params.conversationId,
        role: "assistant",
        content: params.assistantMessage,
        hotelsJson: params.hotels?.length ? JSON.stringify(params.hotels) : null,
        roomsJson: params.rooms?.length ? JSON.stringify(params.rooms) : null,
        bookingJson: params.booking ? JSON.stringify(params.booking) : null,
      },
    ],
  });
}
