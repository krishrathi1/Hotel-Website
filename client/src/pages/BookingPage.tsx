import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  CreditCard,
  Download,
  Lock,
  Smartphone,
  Building,
  Wallet,
  ArrowLeft,
} from "lucide-react";
import { api } from "../lib/api";
import type { Booking, HotelDetail } from "../types";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const STEPS = [
  "Select Stay",
  "Guest Info",
  "Price Breakdown",
  "Payment",
  "Confirmation",
];

export function BookingPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  const hotelSlug = searchParams.get("hotelSlug") || "";
  const roomId = searchParams.get("roomId") || "";
  const [checkIn, setCheckIn] = useState(searchParams.get("checkIn") || "");
  const [checkOut, setCheckOut] = useState(searchParams.get("checkOut") || "");
  const [roomsCount, setRoomsCount] = useState(Number(searchParams.get("roomsCount") || 1));
  const [adults, setAdults] = useState(Number(searchParams.get("adults") || 2));
  const [children, setChildren] = useState(Number(searchParams.get("children") || 0));

  const [step, setStep] = useState(1);
  const [hotel, setHotel] = useState<HotelDetail | null>(null);
  const [quote, setQuote] = useState<any>(null);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");

  // Step 2: Guest info
  const [guestName, setGuestName] = useState(user?.name || "");
  const [guestEmail, setGuestEmail] = useState(user?.email || "");
  const [guestPhone, setGuestPhone] = useState(user?.phone || "+1 555 234 5678");
  const [specialRequests, setSpecialRequests] = useState("");

  // Step 4: Payment
  const [paymentMethod, setPaymentMethod] = useState<
    "UPI" | "CREDIT_CARD" | "DEBIT_CARD" | "NET_BANKING" | "WALLET"
  >("UPI");
  const [upiId, setUpiId] = useState("traveler@okicici");
  const [cardLast4, setCardLast4] = useState("4242");
  const [processing, setProcessing] = useState(false);

  // Step 5: Confirmation
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    if (user) {
      if (!guestName) setGuestName(user.name);
      if (!guestEmail) setGuestEmail(user.email);
    }
  }, [user]);

  useEffect(() => {
    if (!hotelSlug) return;
    api.get(`/hotels/${hotelSlug}?checkIn=${checkIn}&checkOut=${checkOut}`).then((res) => {
      setHotel(res.data.hotel);
    });
  }, [hotelSlug]);

  const fetchQuote = async (code?: string) => {
    if (!roomId || !checkIn || !checkOut) return;
    try {
      const res = await api.post("/bookings/quote", {
        roomId,
        checkIn,
        checkOut,
        roomsCount,
        couponCode: code ?? appliedCoupon,
      });
      setQuote(res.data);
      if (code !== undefined) {
        setAppliedCoupon(res.data.appliedCoupon || "");
        if (res.data.appliedCoupon) {
          toast(`Coupon ${res.data.appliedCoupon} applied!`, "success");
        }
      }
    } catch (err: any) {
      toast(err.response?.data?.error || "Unable to calculate price", "error");
    }
  };

  useEffect(() => {
    fetchQuote();
  }, [roomId, checkIn, checkOut, roomsCount]);

  const room = hotel?.rooms.find((r) => r.id === roomId);

  const handleConfirmPayment = async () => {
    if (!hotel || !room) return;
    setProcessing(true);
    try {
      const maskedDetails =
        paymentMethod === "UPI"
          ? upiId
          : paymentMethod === "CREDIT_CARD" || paymentMethod === "DEBIT_CARD"
          ? `CARD •••• ${cardLast4.slice(-4) || "4242"}`
          : `${paymentMethod} Verified`;

      const res = await api.post("/bookings", {
        hotelId: hotel.id,
        roomId: room.id,
        checkIn,
        checkOut,
        roomsCount,
        adults,
        children,
        guestName,
        guestEmail,
        guestPhone,
        specialRequests,
        couponCode: appliedCoupon || undefined,
        paymentMethod,
        maskedDetails,
      });
      setConfirmedBooking(res.data.booking);
      setStep(5);
      toast("Booking confirmed! Receipt is ready.", "success");
    } catch (err: any) {
      toast(err.response?.data?.error || "Payment failed", "error");
    } finally {
      setProcessing(false);
    }
  };

  const downloadReceipt = () => {
    if (!confirmedBooking) return;
    const text = [
      "STAYEASE BOOKING RECEIPT",
      "========================",
      `Booking ID: ${confirmedBooking.bookingCode}`,
      `Hotel: ${confirmedBooking.hotel.name} (${confirmedBooking.hotel.city})`,
      `Room: ${confirmedBooking.room.name} (${confirmedBooking.roomsCount} room(s))`,
      `Check-in: ${confirmedBooking.checkIn}`,
      `Check-out: ${confirmedBooking.checkOut}`,
      `Nights: ${confirmedBooking.nights}`,
      `Guest: ${confirmedBooking.guests[0]?.fullName} (${confirmedBooking.guests[0]?.email})`,
      "------------------------",
      `Room Total: $${confirmedBooking.roomPriceTotal.toFixed(2)}`,
      `Taxes (12%): $${confirmedBooking.taxes.toFixed(2)}`,
      `Service Fee (5%): $${confirmedBooking.serviceFee.toFixed(2)}`,
      `Discount: -$${confirmedBooking.discountAmount.toFixed(2)}`,
      `Total Paid: $${confirmedBooking.totalAmount.toFixed(2)}`,
      `Payment Method: ${confirmedBooking.payment?.method} (${confirmedBooking.payment?.transactionRef})`,
      `Status: ${confirmedBooking.status}`,
    ].join("\n");

    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `StayEase-Receipt-${confirmedBooking.bookingCode}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!hotel || !room) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-slate-500">Loading your stay details...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 mb-6 no-print"
      >
        <ArrowLeft className="w-4 h-4" /> Back to hotel
      </button>

      {/* Stepper */}
      <div className="flex items-center justify-between mb-10 overflow-x-auto pb-2 no-print">
        {STEPS.map((label, idx) => {
          const num = idx + 1;
          const active = step === num;
          const done = step > num;
          return (
            <div key={label} className="flex items-center gap-2 shrink-0">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                  done
                    ? "bg-emerald-600 text-white"
                    : active
                    ? "bg-brand-600 text-white"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                {done ? "✓" : num}
              </div>
              <span
                className={`text-xs font-semibold ${
                  active ? "text-slate-900" : "text-slate-500"
                }`}
              >
                {label}
              </span>
              {num < STEPS.length && <div className="w-8 sm:w-14 h-0.5 bg-slate-200 mx-1" />}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8">
          {step === 1 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
              <h2 className="text-xl font-bold text-slate-900">Step 1: Confirm Stay Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Check-in Date
                  </label>
                  <input
                    type="date"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Check-out Date
                  </label>
                  <input
                    type="date"
                    value={checkOut}
                    min={checkIn}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Rooms</label>
                  <input
                    type="number"
                    min={1}
                    max={quote?.availableRooms || 5}
                    value={roomsCount}
                    onChange={(e) => setRoomsCount(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Adults / Children
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      value={adults}
                      onChange={(e) => setAdults(Number(e.target.value))}
                      className="w-1/2 px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                    <input
                      type="number"
                      min={0}
                      value={children}
                      onChange={(e) => setChildren(Number(e.target.value))}
                      className="w-1/2 px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                </div>
              </div>
              <button
                onClick={() => setStep(2)}
                disabled={quote && !quote.isAvailable}
                className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm disabled:bg-slate-300"
              >
                {quote && !quote.isAvailable
                  ? "Insufficient availability for selected dates"
                  : "Continue to Guest Information"}
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-xl font-bold text-slate-900">Step 2: Guest Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Special Requests (Optional)
                </label>
                <textarea
                  rows={3}
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  placeholder="Early check-in, high floor, crib, airport pickup..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setStep(1)}
                  className="px-5 py-3 rounded-xl border border-slate-200 text-sm font-semibold"
                >
                  Back
                </button>
                <button
                  onClick={() => setStep(3)}
                  disabled={!guestName.trim() || !guestEmail.trim() || !guestPhone.trim()}
                  className="flex-1 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm disabled:opacity-50"
                >
                  Review Price Breakdown
                </button>
              </div>
            </div>
          )}

          {step === 3 && quote && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
              <h2 className="text-xl font-bold text-slate-900">Step 3: Price Breakdown</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Promo code (try WELCOME15 or WEEKEND10)"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
                <button
                  type="button"
                  onClick={() => fetchQuote(couponInput)}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                >
                  Apply
                </button>
              </div>

              <div className="space-y-2.5 text-sm border-t border-slate-100 pt-4">
                <div className="flex justify-between text-slate-600">
                  <span>
                    ${quote.breakdown.nightlyRate} × {quote.breakdown.nights} nights × {roomsCount}{" "}
                    room(s)
                  </span>
                  <span className="font-semibold text-slate-900">
                    ${quote.breakdown.roomPriceTotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Taxes & GST (12%)</span>
                  <span className="font-semibold text-slate-900">
                    ${quote.breakdown.taxes.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>StayEase Service Fee (5%)</span>
                  <span className="font-semibold text-slate-900">
                    ${quote.breakdown.serviceFee.toFixed(2)}
                  </span>
                </div>
                {quote.breakdown.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Promo Discount ({appliedCoupon})</span>
                    <span>-${quote.breakdown.discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-extrabold text-slate-900 border-t border-slate-200 pt-3">
                  <span>Final Payable Amount</span>
                  <span>${quote.breakdown.totalAmount.toFixed(2)}</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(2)}
                  className="px-5 py-3 rounded-xl border border-slate-200 text-sm font-semibold"
                >
                  Back
                </button>
                <button
                  onClick={() => setStep(4)}
                  className="flex-1 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm"
                >
                  Proceed to Payment
                </button>
              </div>
            </div>
          )}

          {step === 4 && quote && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900">Step 4: Sandbox Payment</h2>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                  <Lock className="w-3.5 h-3.5" /> Test Gateway Mode
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {[
                  { id: "UPI", label: "UPI", icon: Smartphone },
                  { id: "CREDIT_CARD", label: "Credit Card", icon: CreditCard },
                  { id: "DEBIT_CARD", label: "Debit Card", icon: CreditCard },
                  { id: "NET_BANKING", label: "Net Banking", icon: Building },
                  { id: "WALLET", label: "Wallet", icon: Wallet },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id as any)}
                    className={`p-3 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1.5 transition ${
                      paymentMethod === m.id
                        ? "border-brand-600 bg-brand-50 text-brand-700"
                        : "border-slate-200 text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    <m.icon className="w-4 h-4" />
                    {m.label}
                  </button>
                ))}
              </div>

              {paymentMethod === "UPI" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    UPI ID (Sandbox)
                  </label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              )}

              {(paymentMethod === "CREDIT_CARD" || paymentMethod === "DEBIT_CARD") && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-500">
                    Tokenized sandbox checkout — raw card numbers are never stored.
                  </p>
                  <input
                    type="text"
                    maxLength={4}
                    value={cardLast4}
                    onChange={(e) => setCardLast4(e.target.value)}
                    placeholder="Last 4 digits (e.g. 4242)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setStep(3)}
                  className="px-5 py-3 rounded-xl border border-slate-200 text-sm font-semibold"
                >
                  Back
                </button>
                <button
                  disabled={processing}
                  onClick={handleConfirmPayment}
                  className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm disabled:opacity-60"
                >
                  {processing
                    ? "Processing Payment..."
                    : `Pay $${quote.breakdown.totalAmount.toFixed(2)} & Confirm Booking`}
                </button>
              </div>
            </div>
          )}

          {step === 5 && confirmedBooking && (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <span className="text-xs font-bold uppercase text-emerald-700">
                    Booking Confirmed
                  </span>
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    ID: {confirmedBooking.bookingCode}
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Property</p>
                  <p className="font-bold text-slate-900">{confirmedBooking.hotel.name}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Room</p>
                  <p className="font-bold text-slate-900">{confirmedBooking.room.name}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Check-in / Check-out</p>
                  <p className="font-bold text-slate-900">
                    {confirmedBooking.checkIn} → {confirmedBooking.checkOut}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Payment</p>
                  <p className="font-bold text-slate-900">
                    ${confirmedBooking.totalAmount.toFixed(2)} ({confirmedBooking.payment?.method})
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 no-print">
                <button
                  onClick={downloadReceipt}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-brand-600 transition"
                >
                  <Download className="w-4 h-4" /> Download Receipt
                </button>
                <Link
                  to="/dashboard"
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Manage Booking / Cancel
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Summary Sidebar */}
        <aside className="lg:col-span-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 sticky top-24">
            <img
              src={hotel.images[0]?.url}
              alt={hotel.name}
              className="w-full h-40 object-cover rounded-xl"
            />
            <div>
              <h3 className="font-bold text-slate-900">{hotel.name}</h3>
              <p className="text-xs text-slate-500">{hotel.city}, {hotel.country}</p>
            </div>
            <div className="border-t border-slate-100 pt-3 text-xs space-y-1.5 text-slate-600">
              <p><strong className="text-slate-900">Room:</strong> {room.name}</p>
              <p><strong className="text-slate-900">Dates:</strong> {checkIn} to {checkOut}</p>
              <p><strong className="text-slate-900">Guests:</strong> {adults} adults, {children} children</p>
            </div>
            {quote && (
              <div className="border-t border-slate-100 pt-3 flex justify-between items-baseline">
                <span className="text-xs font-semibold text-slate-500">Total (incl. taxes)</span>
                <span className="text-xl font-extrabold text-slate-900">
                  ${quote.breakdown.totalAmount.toFixed(2)}
                </span>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
