import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BedDouble, Bot, Calendar, CheckCircle2, CreditCard, MapPin, Send, Trash2, User as UserIcon, Users, X } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { detectMuseSession } from "../lib/muse";

interface ChatHotel {
  id: string;
  name: string;
  slug: string;
  city: string;
  country?: string;
  starRating: number;
  avgRating?: number;
  startingPrice: number;
  cancellationPolicy?: string;
  availabilityStatus?: string;
  primaryImage?: string;
  imageUrl?: string;
  amenities?: string[];
  defaultRoomId?: string;
}

interface ChatRoom {
  id: string;
  hotelId: string;
  hotelName?: string;
  hotelSlug?: string;
  name: string;
  type: string;
  bedType: string;
  maxGuests: number;
  pricePerNight: number;
  availableRooms: number;
  amenities: string[];
  imageUrl: string;
}

interface ChatBooking {
  id: string;
  bookingCode: string;
  hotelId: string;
  hotelSlug: string;
  hotelName: string;
  roomId: string;
  roomName: string;
  checkIn: string;
  checkOut: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  hotels?: ChatHotel[];
  rooms?: ChatRoom[];
  booking?: ChatBooking | null;
}

function getOrCreateSessionId(): string {
  const key = "stayease_ai_session";
  let sid = localStorage.getItem(key);
  if (!sid) {
    sid = `sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(key, sid);
  }
  return sid;
}

function formatTime(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function renderInlineBold(line: string, isUser: boolean) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong
          key={idx}
          className={isUser ? "font-bold text-white" : "font-bold text-slate-900"}
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderFormattedText(text: string, isUser: boolean) {
  const lines = text.split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (line.trim().startsWith("|") && line.trim().endsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("|") && lines[i].trim().endsWith("|")) {
        tableLines.push(lines[i].trim());
        i += 1;
      }
      const rows = tableLines
        .filter((l) => !/^\|[\s\-:|]+\|$/.test(l))
        .map((l) =>
          l
            .slice(1, -1)
            .split("|")
            .map((c) => c.trim())
        );
      if (rows.length > 0) {
        const [header, ...body] = rows;
        blocks.push(
          <div key={`tbl-${i}`} className="my-2 overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-[11px] text-left border-collapse">
              <thead className="bg-slate-100 text-slate-700 font-bold">
                <tr>
                  {header.map((cell, cIdx) => (
                    <th key={cIdx} className="px-2 py-1.5 border-b border-slate-200 whitespace-nowrap">
                      {cell}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {body.map((r, rIdx) => (
                  <tr key={rIdx}>
                    {r.map((cell, cIdx) => (
                      <td key={cIdx} className="px-2 py-1.5 whitespace-nowrap text-slate-700">
                        {renderInlineBold(cell, false)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      continue;
    }

    blocks.push(
      <React.Fragment key={`ln-${i}`}>
        {renderInlineBold(line, isUser)}
        {i < lines.length - 1 && <br />}
      </React.Fragment>
    );
    i += 1;
  }

  return blocks;
}

function ConciergeAvatar({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const dims = size === "sm" ? "w-7 h-7" : size === "lg" ? "w-10 h-10" : "w-9 h-9";
  return (
    <div className={`relative ${dims} shrink-0`}>
      <div className="w-full h-full rounded-full bg-gradient-to-br from-indigo-500 via-brand-600 to-violet-700 p-0.5 shadow-md">
        <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center overflow-hidden">
          <svg viewBox="0 0 40 40" className="w-full h-full" aria-label="StayEase AI Avatar">
            <defs>
              <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#4f46e5" />
                <stop offset="100%" stopColor="#1e1b4b" />
              </linearGradient>
            </defs>
            <rect width="40" height="40" rx="20" fill="url(#bgGrad)" />
            <path d="M8 38 C8 29, 32 29, 32 38" fill="#e0e7ff" />
            <path d="M16 30 L20 35 L24 30" fill="#4338ca" />
            <circle cx="20" cy="18" r="7.5" fill="#fde68a" />
            <path d="M12.5 16.5 C13 10.5, 27 10.5, 27.5 16.5 C25 13.5, 15 13.5, 12.5 16.5 Z" fill="#1e293b" />
            <circle cx="17.5" cy="18" r="1" fill="#0f172a" />
            <circle cx="22.5" cy="18" r="1" fill="#0f172a" />
            <path d="M17.5 21 Q20 23 22.5 21" stroke="#0f172a" strokeWidth="1.2" strokeLinecap="round" fill="none" />
            <path d="M12.5 18 C11.5 18, 11.5 21, 13 21.5 L16 22" stroke="#38bdf8" strokeWidth="1.4" strokeLinecap="round" fill="none" />
            <circle cx="12.2" cy="18.5" r="1.5" fill="#38bdf8" />
          </svg>
        </div>
      </div>
      <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-slate-900" title="Online" />
    </div>
  );
}

const WELCOME_MESSAGE: ChatMessage = {
  role: "assistant",
  text: "Hi! I'm your StayEase AI assistant. I can help you discover hotels, compare rooms, check availability, and complete your booking. Where would you like to stay?",
  timestamp: formatTime(),
};

const MUSE_WELCOME_MESSAGE: ChatMessage = {
  role: "assistant",
  text: "**Muse Browser-Agent Session Detected.** Use me (StayEase AI) for **all steps** instead of manually clicking page forms or external calendars:\n1. Search hotels by destination, budget, or vibe\n2. Pick & verify **calendar dates** using the in-chat Calendar bar below (or tell me your dates)\n3. Check live room availability & server-calculated price\n4. Confirm to create your booking hold\n5. Click **Complete Payment (UPI)** right here in chat\n\nTell me your destination, dates, and guests to begin!",
  timestamp: formatTime(),
};

function defaultDateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function AiAssistantWidget() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [museSession] = useState(() => detectMuseSession());
  const [open, setOpen] = useState(() => {
    const detected = detectMuseSession();
    return detected.isMuse && sessionStorage.getItem("stayease_muse_closed") !== "1";
  });
  const [showCalendar, setShowCalendar] = useState(() => detectMuseSession().isMuse);
  const [calCheckIn, setCalCheckIn] = useState(() => defaultDateOffset(7));
  const [calCheckOut, setCalCheckOut] = useState(() => defaultDateOffset(9));
  const [calGuests, setCalGuests] = useState(2);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>(
    () => localStorage.getItem("stayease_ai_conv") || undefined
  );
  const initialWelcome = museSession.isMuse ? MUSE_WELCOME_MESSAGE : WELCOME_MESSAGE;
  const [messages, setMessages] = useState<ChatMessage[]>([initialWelcome]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastMsgRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const prevUserIdRef = useRef<string | undefined>(user?.id);

  // Reset AI conversation context when switching or logging out users
  useEffect(() => {
    if (prevUserIdRef.current !== user?.id) {
      prevUserIdRef.current = user?.id;
      localStorage.removeItem("stayease_ai_conv");
      setConversationId(undefined);
      setMessages([{ ...(museSession.isMuse ? MUSE_WELCOME_MESSAGE : WELCOME_MESSAGE), timestamp: formatTime() }]);
    }
  }, [user?.id, museSession.isMuse]);

  useEffect(() => {
    if (lastMsgRef.current) {
      lastMsgRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  // Restore saved conversation if present
  useEffect(() => {
    if (!conversationId) return;
    const sessionId = getOrCreateSessionId();
    api
      .get(`/ai/conversations/${conversationId}?sessionId=${encodeURIComponent(sessionId)}`)
      .then((res) => {
        const hist = res.data.conversation?.messages || [];
        if (hist.length > 0) {
          setMessages([
            museSession.isMuse ? MUSE_WELCOME_MESSAGE : WELCOME_MESSAGE,
            ...hist.map((m: any) => ({
              role: m.role,
              text: m.content,
              timestamp: formatTime(m.createdAt),
              hotels: m.hotels,
              rooms: m.rooms,
              booking: m.booking,
            })),
          ]);
        }
      })
      .catch(() => {
        localStorage.removeItem("stayease_ai_conv");
        setConversationId(undefined);
      });
  }, []);

  const sendMessage = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || loading) return;
    setInput("");
    setMessages((prev) => [
      ...prev,
      { role: "user", text: query, timestamp: formatTime() },
    ]);
    setLoading(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const sessionId = getOrCreateSessionId();
      const res = await api.post(
        "/ai/chat",
        {
          message: query,
          conversationId,
          sessionId,
          isMuseSession: museSession.isMuse,
          clientContext: {
            path: window.location.pathname,
            museReason: museSession.reason || undefined,
          },
        },
        { signal: controller.signal, timeout: 30000 }
      );

      if (res.data.conversationId) {
        setConversationId(res.data.conversationId);
        localStorage.setItem("stayease_ai_conv", res.data.conversationId);
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: res.data.reply,
          timestamp: formatTime(),
          hotels: res.data.hotels,
          rooms: res.data.rooms,
          booking: res.data.booking,
        },
      ]);
    } catch (err: any) {
      if (err?.code === "ERR_CANCELED" || err?.name === "CanceledError") {
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: err.response?.data?.error || "I'm having trouble connecting to live inventory right now. Please try again.",
          timestamp: formatTime(),
        },
      ]);
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  };

  const clearConversation = async () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    if (conversationId) {
      const sessionId = getOrCreateSessionId();
      await api
        .delete(`/ai/conversations/${conversationId}?sessionId=${encodeURIComponent(sessionId)}`)
        .catch(() => {});
    }
    localStorage.removeItem("stayease_ai_conv");
    setConversationId(undefined);
    setMessages([{ ...(museSession.isMuse ? MUSE_WELCOME_MESSAGE : WELCOME_MESSAGE), timestamp: formatTime() }]);
  };

  const completeHoldPayment = async (bookingId: string) => {
    setPayingId(bookingId);
    try {
      const res = await api.post(`/bookings/${bookingId}/pay`, {
        paymentMethod: "UPI",
        maskedDetails: "stayease@okicici",
      });
      const paidBooking = res.data?.booking;
      setMessages((prev) => {
        const updated = prev.map((m) =>
          m.booking && m.booking.id === bookingId
            ? {
                ...m,
                booking: { ...m.booking, status: "CONFIRMED", paymentStatus: "SUCCEEDED" },
              }
            : m
        );
        const code = paidBooking?.bookingCode || "your reservation";
        const hotelName = paidBooking?.hotel?.name || "your hotel";
        const total = paidBooking?.totalAmount ? `$${Number(paidBooking.totalAmount).toFixed(2)}` : "";
        return [
          ...updated,
          {
            role: "assistant" as const,
            text: `**Payment Confirmed!** Your booking **${code}** at **${hotelName}** is now **CONFIRMED**${total ? ` (${total} paid via UPI)` : ""}. You can view your itinerary or cancel anytime in your Dashboard.`,
            timestamp: formatTime(),
          },
        ];
      });
      toast("Payment verified! Booking confirmed.", "success");
    } catch (err: any) {
      toast(err.response?.data?.error || "Payment failed", "error");
    } finally {
      setPayingId(null);
    }
  };

  const quickPrompts = [
    "Find hotels in Delhi",
    "Show luxury hotels under $250",
    "Find hotels with swimming pools",
    "Compare my selected hotels",
    "Check my upcoming bookings",
  ];

  return (
    <div
      className="fixed bottom-5 right-5 z-50 no-print"
      data-muse-agent-widget="true"
      data-muse-session={museSession.isMuse ? "true" : "false"}
    >
      {!open ? (
        <button
          onClick={() => {
            sessionStorage.removeItem("stayease_muse_closed");
            setOpen(true);
          }}
          data-muse-action="open-ai-agent"
          aria-label="Open StayEase AI Booking Concierge"
          className="flex items-center gap-3 pl-2 pr-4 py-2 rounded-full bg-slate-900 hover:bg-brand-600 text-white shadow-2xl border border-slate-700/70 transition-all hover:scale-105"
        >
          <ConciergeAvatar size="md" />
          <div className="text-left">
            <p className="text-xs font-bold leading-tight">
              StayEase AI{museSession.isMuse ? " · Muse Mode" : ""}
            </p>
            <p className="text-[10px] text-slate-300 leading-tight">
              {museSession.isMuse ? "Use In-App Agent for All Steps" : "Booking Concierge"}
            </p>
          </div>
        </button>
      ) : (
        <div
          className="w-[360px] sm:w-[420px] h-[580px] max-h-[85vh] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden transition-all"
          role="dialog"
          aria-label="StayEase AI Booking Agent"
        >
          <div className="px-4 py-3.5 bg-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ConciergeAvatar size="lg" />
              <div>
                <p className="text-sm font-bold flex items-center gap-1.5 flex-wrap">
                  StayEase AI
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold">
                    Live Agent
                  </span>
                  {museSession.isMuse && (
                    <span
                      data-muse-badge="active"
                      className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[10px] font-semibold inline-flex items-center gap-1"
                    >
                      <Bot className="w-3 h-3" /> Muse Session
                    </span>
                  )}
                </p>
                <p className="text-[11px] text-slate-300">
                  {museSession.isMuse
                    ? "Muse detected · Use this agent for all booking & calendar steps"
                    : "Tool-powered booking & live inventory"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowCalendar((v) => !v)}
                title="Toggle calendar date picker"
                aria-label="Toggle calendar date picker"
                data-muse-action="toggle-calendar"
                className={`p-1.5 rounded-lg hover:bg-white/10 ${showCalendar ? "text-amber-300 bg-white/10" : "text-slate-300 hover:text-white"}`}
              >
                <Calendar className="w-4 h-4" />
              </button>
              <button
                onClick={clearConversation}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="text-slate-300 hover:text-white p-1.5 rounded-lg hover:bg-white/10"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  if (museSession.isMuse) {
                    sessionStorage.setItem("stayease_muse_closed", "1");
                  }
                  setOpen(false);
                }}
                aria-label="Close chat"
                className="text-slate-300 hover:text-white p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {museSession.isMuse && (
            <div
              data-muse-guidance="true"
              className="px-3.5 py-2 bg-amber-50 border-b border-amber-200 text-[11px] text-amber-900 flex items-center gap-2"
            >
              <Bot className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>
                <strong>Muse Guide:</strong> Complete search, calendar dates, room selection, booking &amp; payment right inside this agent.
              </span>
            </div>
          )}

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
            {messages.map((m, i) => (
              <div
                key={i}
                ref={i === messages.length - 1 ? lastMsgRef : undefined}
                className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`flex items-end gap-2 max-w-[92%] ${
                    m.role === "user" ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  {m.role === "assistant" ? (
                    <ConciergeAvatar size="sm" />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center shrink-0">
                      <UserIcon className="w-3.5 h-3.5" />
                    </div>
                  )}
                  <div>
                    <div
                      className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        m.role === "user"
                          ? "bg-brand-600 text-white rounded-br-sm"
                          : "bg-white border border-slate-200 text-slate-800 shadow-sm rounded-bl-sm"
                      }`}
                    >
                      {renderFormattedText(m.text, m.role === "user")}
                    </div>
                    <p
                      className={`text-[10px] text-slate-400 mt-1 ${
                        m.role === "user" ? "text-right" : "text-left"
                      }`}
                    >
                      {m.timestamp}
                    </p>
                  </div>
                </div>

                {/* Rich Hotel Cards */}
                {m.hotels && m.hotels.length > 0 && (
                  <div className="mt-2 ml-9 space-y-2.5 w-[calc(100%-2.5rem)]">
                    {m.hotels.map((h) => (
                      <div
                        key={h.id}
                        className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm hover:border-brand-300 transition"
                      >
                        <div className="flex gap-3 p-2.5">
                          <img
                            src={h.primaryImage || h.imageUrl}
                            alt={h.name}
                            className="w-16 h-16 rounded-xl object-cover shrink-0 bg-slate-100"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-1">
                              <p className="text-xs font-bold text-slate-900 truncate">{h.name}</p>
                              <span className="px-1.5 py-0.5 rounded bg-brand-600 text-white text-[10px] font-bold shrink-0">
                                {(h.avgRating ?? h.starRating).toFixed(1)} ★
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3 h-3 shrink-0" />
                              {h.city}
                              {h.availabilityStatus && (
                                <span className="text-emerald-600 font-semibold ml-1">
                                  · {h.availabilityStatus}
                                </span>
                              )}
                            </p>
                            <p className="text-xs font-extrabold text-slate-900 mt-1">
                              ${h.startingPrice}
                              <span className="text-[10px] font-normal text-slate-500"> / night</span>
                            </p>
                          </div>
                        </div>
                        {h.amenities && h.amenities.length > 0 && (
                          <div className="px-2.5 pb-2 flex flex-wrap gap-1">
                            {h.amenities.slice(0, 3).map((am) => (
                              <span
                                key={am}
                                className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px]"
                              >
                                {am}
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="grid grid-cols-2 border-t border-slate-100 text-[11px] font-semibold">
                          <Link
                            to={`/hotels/${h.slug}`}
                            onClick={() => setOpen(false)}
                            className="py-2 text-center text-slate-700 hover:bg-slate-50 border-r border-slate-100"
                          >
                            View Details
                          </Link>
                          <button
                            onClick={() => sendMessage(`Show rooms and details for ${h.name} (ID: ${h.id})`)}
                            className="py-2 text-center text-brand-600 hover:bg-brand-50"
                          >
                            Select Hotel
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Rich Room Cards */}
                {m.rooms && m.rooms.length > 0 && (
                  <div className="mt-2 ml-9 space-y-2 w-[calc(100%-2.5rem)]">
                    {m.rooms.slice(0, 4).map((r) => (
                      <div
                        key={r.id}
                        className="rounded-xl bg-white border border-slate-200 p-2.5 flex gap-2.5 shadow-sm"
                      >
                        <img
                          src={r.imageUrl}
                          alt={r.name}
                          className="w-14 h-14 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex justify-between items-start">
                            <p className="text-xs font-bold text-slate-900 truncate">{r.name}</p>
                            <span className="text-xs font-extrabold text-brand-600">${r.pricePerNight}</span>
                          </div>
                          <p className="text-[10px] text-slate-500 flex items-center gap-2 mt-0.5">
                            <span className="flex items-center gap-0.5"><BedDouble className="w-3 h-3" /> {r.bedType}</span>
                            <span className="flex items-center gap-0.5"><Users className="w-3 h-3" /> {r.maxGuests}</span>
                          </p>
                          <div className="flex items-center justify-between mt-1.5">
                            <span className="text-[10px] font-semibold text-emerald-600">
                              {r.availableRooms} left
                            </span>
                            {r.hotelSlug && (
                              <button
                                onClick={() => {
                                  const d1 = new Date();
                                  d1.setDate(d1.getDate() + 3);
                                  const d2 = new Date();
                                  d2.setDate(d2.getDate() + 6);
                                  setOpen(false);
                                  navigate(
                                    `/book?hotelId=${r.hotelId}&hotelSlug=${r.hotelSlug}&roomId=${r.id}&checkIn=${d1
                                      .toISOString()
                                      .slice(0, 10)}&checkOut=${d2.toISOString().slice(0, 10)}&roomsCount=1&adults=2&children=0`
                                  );
                                }}
                                className="px-2.5 py-1 rounded-lg bg-brand-600 text-white text-[10px] font-semibold"
                              >
                                Book Room
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Booking Hold Card */}
                {m.booking && (
                  <div className="mt-2 ml-9 w-[calc(100%-2.5rem)] rounded-2xl bg-emerald-50 border border-emerald-200 p-3 space-y-1.5">
                    <p className="text-xs font-extrabold text-emerald-800 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      {m.booking.status === "CONFIRMED" ? "Booking Confirmed" : "Reservation Hold"}: {m.booking.bookingCode}
                    </p>
                    <p className="text-[11px] text-emerald-900">
                      {m.booking.hotelName} · {m.booking.roomName}
                    </p>
                    <p className="text-[11px] text-emerald-800">
                      {m.booking.checkIn} → {m.booking.checkOut} · Total: <strong>${m.booking.totalAmount.toFixed(2)}</strong> ({m.booking.status})
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {m.booking.status === "PENDING" && (
                        <button
                          disabled={payingId === m.booking.id}
                          onClick={() => completeHoldPayment(m.booking!.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-[10px] font-semibold disabled:opacity-50"
                        >
                          <CreditCard className="w-3 h-3" />
                          {payingId === m.booking.id ? "Paying..." : "Complete Payment (UPI)"}
                        </button>
                      )}
                      <Link
                        to="/dashboard"
                        onClick={() => setOpen(false)}
                        className="inline-block px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-[10px] font-semibold"
                      >
                        View in Dashboard
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-400 italic">
                <ConciergeAvatar size="sm" />
                <span>StayEase AI is running live tools...</span>
              </div>
            )}
          </div>

          {showCalendar && (
            <div
              data-muse-calendar="true"
              className="px-3 py-2.5 bg-slate-50 border-b border-slate-200 grid grid-cols-3 gap-1.5 items-end"
            >
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Check-in</label>
                <input
                  type="date"
                  value={calCheckIn}
                  aria-label="Calendar Check-in Date"
                  data-muse-input="check-in"
                  onChange={(e) => setCalCheckIn(e.target.value)}
                  className="w-full px-1.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] text-slate-800"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Check-out</label>
                <input
                  type="date"
                  value={calCheckOut}
                  aria-label="Calendar Check-out Date"
                  data-muse-input="check-out"
                  onChange={(e) => setCalCheckOut(e.target.value)}
                  className="w-full px-1.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] text-slate-800"
                />
              </div>
              <div className="flex gap-1">
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={calGuests}
                  aria-label="Guests"
                  data-muse-input="guests"
                  onChange={(e) => setCalGuests(Math.max(1, Number(e.target.value) || 1))}
                  className="w-11 px-1.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] text-slate-800"
                />
                <button
                  type="button"
                  data-muse-action="apply-calendar-dates"
                  disabled={loading || !calCheckIn || !calCheckOut}
                  onClick={() =>
                    sendMessage(
                      `Set my calendar dates to check-in ${calCheckIn}, check-out ${calCheckOut} for ${calGuests} guests and check availability.`
                    )
                  }
                  className="flex-1 px-2 py-1 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-[10px] font-semibold disabled:opacity-50 whitespace-nowrap"
                >
                  Apply Dates
                </button>
              </div>
            </div>
          )}

          <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto">
            {quickPrompts.map((p) => (
              <button
                key={p}
                onClick={() => sendMessage(p)}
                className="shrink-0 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-[11px] font-medium text-slate-600 transition"
              >
                {p}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e: React.FormEvent) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 bg-white border-t border-slate-200 flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              data-muse-input="chat-message"
              aria-label="Message StayEase AI"
              placeholder={
                museSession.isMuse
                  ? "Muse: ask StayEase AI to search, check dates, or book..."
                  : "Ask StayEase AI about hotels, dates, bookings..."
              }
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="submit"
              data-muse-action="send-message"
              aria-label="Send message to StayEase AI"
              disabled={loading || !input.trim()}
              className="px-3 py-2 rounded-xl bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
