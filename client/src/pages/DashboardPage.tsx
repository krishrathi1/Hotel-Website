import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  CalendarCheck,
  CreditCard,
  Heart,
  KeyRound,
  MessageSquare,
  User as UserIcon,
  XCircle,
} from "lucide-react";
import { api } from "../lib/api";
import type { Booking } from "../types";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export function DashboardPage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [tab, setTab] = useState<
    "upcoming" | "past" | "cancelled" | "wishlist" | "payments" | "reviews" | "notifications" | "profile"
  >("upcoming");

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [wishlist, setWishlist] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Cancel Modal
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState("Change of travel dates");
  const [cancelling, setCancelling] = useState(false);

  // Profile Form
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const loadAll = () => {
    setLoading(true);
    Promise.all([
      api.get("/bookings/my"),
      api.get("/wishlist"),
      api.get("/notifications"),
    ])
      .then(([bRes, wRes, nRes]) => {
        setBookings(bRes.data.bookings);
        setReviews(bRes.data.reviews);
        setWishlist(wRes.data.wishlist);
        setNotifications(nRes.data.notifications);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone || "");
      loadAll();
    }
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-900">Please log in to view your dashboard</h2>
      </div>
    );
  }

  const upcoming = bookings.filter((b) => b.status === "CONFIRMED" || b.status === "PENDING");
  const past = bookings.filter((b) => b.status === "COMPLETED");
  const cancelled = bookings.filter((b) => b.status === "CANCELLED");

  const handleCancelBooking = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.post(`/bookings/${cancelTarget.id}/cancel`, { reason: cancelReason });
      toast("Booking cancelled and refund processed.", "success");
      setCancelTarget(null);
      loadAll();
    } catch (err: any) {
      toast(err.response?.data?.error || "Cancellation failed", "error");
    } finally {
      setCancelling(false);
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.patch("/auth/profile", { name, phone });
      await refreshUser();
      toast("Profile updated!", "success");
    } catch (err: any) {
      toast(err.response?.data?.error || "Update failed", "error");
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/auth/change-password", { currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      toast("Password changed successfully!", "success");
    } catch (err: any) {
      toast(err.response?.data?.error || "Password change failed", "error");
    }
  };

  const verifyEmail = async () => {
    await api.post("/auth/verify-email");
    await refreshUser();
    toast("Email verified!", "success");
  };

  const navItems = [
    { id: "upcoming", label: `Upcoming (${upcoming.length})`, icon: CalendarCheck },
    { id: "past", label: `Past Stays (${past.length})`, icon: CalendarCheck },
    { id: "cancelled", label: `Cancelled (${cancelled.length})`, icon: XCircle },
    { id: "wishlist", label: `Saved Hotels (${wishlist.length})`, icon: Heart },
    { id: "payments", label: "Payment History", icon: CreditCard },
    { id: "reviews", label: `Reviews (${reviews.length})`, icon: MessageSquare },
    { id: "notifications", label: `Notifications (${notifications.length})`, icon: Bell },
    { id: "profile", label: "Profile & Security", icon: UserIcon },
  ];

  const renderBookingList = (list: Booking[]) => {
    if (loading) return <p className="text-sm text-slate-500">Loading bookings...</p>;
    if (list.length === 0) {
      return (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <p className="text-sm text-slate-500">No bookings in this category yet.</p>
          <Link
            to="/hotels"
            className="inline-block mt-3 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold"
          >
            Explore Stays
          </Link>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {list.map((b) => (
          <div
            key={b.id}
            className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row justify-between gap-4 shadow-sm"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-md">
                  {b.bookingCode}
                </span>
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    b.status === "CONFIRMED"
                      ? "bg-emerald-100 text-emerald-700"
                      : b.status === "CANCELLED"
                      ? "bg-rose-100 text-rose-700"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {b.status}
                </span>
              </div>
              <Link
                to={`/hotels/${b.hotel.slug}`}
                className="text-lg font-bold text-slate-900 hover:text-brand-600 block"
              >
                {b.hotel.name}
              </Link>
              <p className="text-xs text-slate-500">
                {b.room.name} · {b.roomsCount} room(s) · {b.checkIn} → {b.checkOut} ({b.nights} nights)
              </p>
              {b.cancellation && (
                <p className="text-xs text-rose-700 bg-rose-50 px-3 py-1.5 rounded-lg inline-block mt-1">
                  Cancelled · Refund: ${b.cancellation.refundAmount.toFixed(2)} ({b.cancellation.refundStatus})
                </p>
              )}
            </div>

            <div className="flex flex-col justify-between items-end">
              <div className="text-right">
                <p className="text-xs text-slate-500">Total Paid</p>
                <p className="text-xl font-extrabold text-slate-900">${b.totalAmount.toFixed(2)}</p>
              </div>
              {(b.status === "CONFIRMED" || b.status === "PENDING") && (
                <div className="flex gap-2 mt-3">
                  {b.status === "PENDING" && (
                    <button
                      onClick={async () => {
                        await api.post(`/bookings/${b.id}/pay`, { paymentMethod: "UPI" });
                        toast("Payment completed! Booking confirmed.", "success");
                        loadAll();
                      }}
                      className="px-4 py-2 rounded-xl bg-brand-600 text-white hover:bg-brand-700 text-xs font-semibold transition"
                    >
                      Complete Payment
                    </button>
                  )}
                  <button
                    onClick={() => setCancelTarget(b)}
                    className="px-4 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold transition"
                  >
                    Cancel & Refund
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Welcome, {user.name}</h1>
          <p className="text-sm text-slate-500 mt-1">
            {user.email} ·{" "}
            {user.emailVerified ? (
              <span className="text-emerald-600 font-semibold">Verified Account</span>
            ) : (
              <button onClick={verifyEmail} className="text-brand-600 font-semibold underline">
                Verify email now
              </button>
            )}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="lg:col-span-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as any)}
              className={`w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                tab === item.id
                  ? "bg-brand-600 text-white shadow-sm"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </button>
          ))}
        </aside>

        <main className="lg:col-span-9">
          {tab === "upcoming" && renderBookingList(upcoming)}
          {tab === "past" && renderBookingList(past)}
          {tab === "cancelled" && renderBookingList(cancelled)}

          {tab === "wishlist" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {wishlist.length === 0 ? (
                <p className="text-sm text-slate-500">No saved hotels yet.</p>
              ) : (
                wishlist.map((w) => (
                  <Link
                    key={w.id}
                    to={`/hotels/${w.hotel.slug}`}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex gap-4 p-3 hover:shadow-md transition"
                  >
                    <img
                      src={w.hotel.primaryImage}
                      alt={w.hotel.name}
                      className="w-24 h-24 rounded-xl object-cover shrink-0"
                    />
                    <div className="flex flex-col justify-center">
                      <h3 className="font-bold text-slate-900 text-sm">{w.hotel.name}</h3>
                      <p className="text-xs text-slate-500">{w.hotel.city}, {w.hotel.country}</p>
                      <p className="text-sm font-extrabold text-brand-600 mt-1">
                        From ${w.hotel.startingPrice}/nt
                      </p>
                    </div>
                  </Link>
                ))
              )}
            </div>
          )}

          {tab === "payments" && (
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">Booking</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Ref</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3 font-semibold">{b.bookingCode}</td>
                      <td className="px-4 py-3">{b.payment?.method || "-"}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">{b.payment?.transactionRef}</td>
                      <td className="px-4 py-3 font-bold">${b.totalAmount.toFixed(2)}</td>
                      <td className="px-4 py-3 text-xs font-bold">{b.payment?.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "reviews" && (
            <div className="space-y-3">
              {reviews.length === 0 ? (
                <p className="text-sm text-slate-500">You haven't submitted any reviews yet.</p>
              ) : (
                reviews.map((r) => (
                  <div key={r.id} className="bg-white p-5 rounded-2xl border border-slate-200">
                    <div className="flex justify-between">
                      <Link
                        to={`/hotels/${r.hotel.slug}`}
                        className="font-bold text-slate-900 hover:text-brand-600"
                      >
                        {r.hotel.name}
                      </Link>
                      <span className="px-2 py-0.5 rounded bg-brand-600 text-white text-xs font-bold">
                        {r.overallRating.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 mt-2">{r.comment}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "notifications" && (
            <div className="space-y-3">
              {notifications.map((n) => (
                <div key={n.id} className="bg-white p-4 rounded-2xl border border-slate-200">
                  <div className="flex justify-between text-xs text-slate-400 mb-1">
                    <span className="font-bold text-brand-600">{n.type}</span>
                    <span>{new Date(n.sentAt).toLocaleString()}</span>
                  </div>
                  <p className="font-bold text-slate-900 text-sm">{n.title}</p>
                  <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                </div>
              ))}
            </div>
          )}

          {tab === "profile" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <form
                onSubmit={handleProfileUpdate}
                className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4"
              >
                <h3 className="font-bold text-slate-900">Edit Profile</h3>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <button className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">
                  Save Profile
                </button>
              </form>

              <form
                onSubmit={handlePasswordChange}
                className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4"
              >
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-brand-600" /> Change Password
                </h3>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Current Password
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <button className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold">
                  Update Password
                </button>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* Cancel Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-extrabold text-slate-900">
              Cancel Booking {cancelTarget.bookingCode}?
            </h3>
            <p className="text-xs text-slate-600">
              Policy: <strong>{cancelTarget.hotel.cancellationPolicy}</strong>
            </p>
            {cancelTarget.refundPreview && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                <p>
                  Estimated Refund:{" "}
                  <strong>${cancelTarget.refundPreview.refundAmount.toFixed(2)}</strong>
                </p>
                <p>
                  Cancellation Fee: ${cancelTarget.refundPreview.cancellationFee.toFixed(2)}
                </p>
              </div>
            )}
            <textarea
              rows={2}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason for cancellation"
              className="w-full p-3 rounded-xl border border-slate-200 text-sm"
            />
            <div className="flex gap-3">
              <button
                onClick={() => setCancelTarget(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
              >
                Keep Booking
              </button>
              <button
                disabled={cancelling}
                onClick={handleCancelBooking}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold"
              >
                {cancelling ? "Cancelling..." : "Confirm Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
