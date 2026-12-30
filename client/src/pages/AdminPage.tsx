import React, { useEffect, useState } from "react";
import {
  BarChart3,
  Bot,
  Building2,
  CalendarCheck,
  DollarSign,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export function AdminPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tab, setTab] = useState<"overview" | "hotels" | "bookings" | "users" | "ai">("overview");

  const [overview, setOverview] = useState<any>(null);
  const [aiAnalytics, setAiAnalytics] = useState<any>(null);
  const [hotels, setHotels] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [bookingSearch, setBookingSearch] = useState("");
  const [bookingStatus, setBookingStatus] = useState("");

  // New hotel form
  const [newHotel, setNewHotel] = useState({
    name: "",
    city: "",
    country: "India",
    address: "",
    description: "",
    starRating: 4,
    propertyType: "Hotel",
  });

  // New room form
  const [roomForm, setRoomForm] = useState({
    hotelId: "",
    name: "Deluxe Suite",
    type: "DELUXE",
    pricePerNight: 180,
    maxGuests: 3,
    totalInventory: 5,
  });

  const loadData = async () => {
    const [ov, ht, bk, us, ai] = await Promise.all([
      api.get("/admin/overview"),
      api.get("/admin/hotels"),
      api.get(`/admin/bookings?search=${encodeURIComponent(bookingSearch)}&status=${bookingStatus}`),
      api.get("/admin/users"),
      api.get("/admin/ai/analytics"),
    ]);
    setOverview(ov.data);
    setHotels(ht.data.hotels);
    setBookings(bk.data.bookings);
    setUsers(us.data.users);
    setAiAnalytics(ai.data);
    if (!roomForm.hotelId && ht.data.hotels[0]) {
      setRoomForm((r) => ({ ...r, hotelId: ht.data.hotels[0].id }));
    }
  };

  useEffect(() => {
    if (user?.role === "ADMIN") {
      loadData();
    }
  }, [user, bookingSearch, bookingStatus]);

  if (!user || user.role !== "ADMIN") {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-900">Admin Access Required</h2>
        <p className="text-sm text-slate-500 mt-1">
          Log in with an administrator account (e.g., admin@stayease.com) to view this console.
        </p>
      </div>
    );
  }

  const createHotel = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/admin/hotels", newHotel);
      toast("Hotel added!", "success");
      setNewHotel({
        name: "",
        city: "",
        country: "India",
        address: "",
        description: "",
        starRating: 4,
        propertyType: "Hotel",
      });
      loadData();
    } catch (err: any) {
      toast(err.response?.data?.error || "Failed to add hotel", "error");
    }
  };

  const deleteHotel = async (id: string) => {
    await api.delete(`/admin/hotels/${id}`);
    toast("Hotel deleted", "info");
    loadData();
  };

  const addRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/admin/rooms", roomForm);
      toast("Room type added!", "success");
      loadData();
    } catch (err: any) {
      toast(err.response?.data?.error || "Failed to add room", "error");
    }
  };

  const updateRoomPrice = async (roomId: string, pricePerNight: number) => {
    await api.patch(`/admin/rooms/${roomId}`, { pricePerNight });
    toast("Room price updated", "success");
    loadData();
  };

  const updateBookingStatus = async (id: string, status: string) => {
    await api.patch(`/admin/bookings/${id}/status`, { status });
    toast(`Booking marked ${status}`, "success");
    loadData();
  };

  const toggleUserActive = async (id: string) => {
    await api.patch(`/admin/users/${id}/toggle-active`);
    toast("User status updated", "success");
    loadData();
  };

  const kpis = overview?.kpis;
  const analytics = overview?.analytics;
  const maxRev = Math.max(
    1,
    ...(analytics?.monthlySeries?.map((m: any) => m.revenue) || [1])
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">StayEase Admin Console</h1>
          <p className="text-sm text-slate-500">
            Real-time hospitality analytics, inventory, bookings, and user control
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {[
            { id: "overview", label: "Overview & Analytics", icon: BarChart3 },
            { id: "hotels", label: "Hotels & Rooms", icon: Building2 },
            { id: "bookings", label: "Bookings", icon: CalendarCheck },
            { id: "users", label: "Users", icon: Users },
            { id: "ai", label: "AI Agent Analytics", icon: Bot },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
                tab === t.id
                  ? "bg-brand-600 text-white"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <t.icon className="w-4 h-4" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "overview" && kpis && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: "Total Revenue", val: `$${kpis.totalRevenue.toLocaleString()}`, icon: DollarSign },
              { label: "Total Bookings", val: kpis.totalBookings, icon: CalendarCheck },
              { label: "Occupancy Rate", val: `${kpis.occupancyRate}%`, icon: BarChart3 },
              { label: "Avg Booking Value", val: `$${kpis.avgBookingValue}`, icon: DollarSign },
              { label: "Total Hotels", val: kpis.totalHotels, icon: Building2 },
              { label: "Room Types", val: kpis.totalRooms, icon: Building2 },
              { label: "Registered Users", val: kpis.totalUsers, icon: Users },
              { label: "Cancelled Bookings", val: kpis.cancelledBookings, icon: CalendarCheck },
            ].map((card) => (
              <div
                key={card.label}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm"
              >
                <p className="text-xs font-semibold text-slate-500">{card.label}</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">{card.val}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Monthly Revenue Bar Chart */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200">
              <h3 className="font-bold text-slate-900 mb-4">Revenue & Bookings Over Time</h3>
              <div className="space-y-3">
                {analytics.monthlySeries.map((m: any) => (
                  <div key={m.month} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>{m.month}</span>
                      <span>
                        ${m.revenue.toFixed(0)} ({m.bookings} bookings)
                      </span>
                    </div>
                    <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-brand-600 rounded-full"
                        style={{ width: `${Math.max(6, (m.revenue / maxRev) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Popular Hotels & Room Types */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-6">
              <div>
                <h3 className="font-bold text-slate-900 mb-3">Popular Hotels</h3>
                <div className="space-y-2">
                  {analytics.popularHotels.map((h: any) => (
                    <div key={h.name} className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-700 truncate max-w-[240px]">
                        {h.name}
                      </span>
                      <span className="text-slate-500">
                        {h.bookings} bookings · ${h.revenue.toFixed(0)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="border-t border-slate-100 pt-4">
                <h3 className="font-bold text-slate-900 mb-3">Booking Status Distribution</h3>
                <div className="flex flex-wrap gap-2">
                  {analytics.statusDistribution.map((s: any) => (
                    <span
                      key={s.status}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold text-slate-700"
                    >
                      {s.status}: {s.count}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "hotels" && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={createHotel}
              className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3"
            >
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-brand-600" /> Add New Hotel
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Hotel Name"
                  value={newHotel.name}
                  onChange={(e) => setNewHotel({ ...newHotel, name: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <input
                  required
                  placeholder="City"
                  value={newHotel.city}
                  onChange={(e) => setNewHotel({ ...newHotel, city: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <input
                  required
                  placeholder="Address"
                  value={newHotel.address}
                  onChange={(e) => setNewHotel({ ...newHotel, address: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <select
                  value={newHotel.propertyType}
                  onChange={(e) => setNewHotel({ ...newHotel, propertyType: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                >
                  <option value="Hotel">Hotel</option>
                  <option value="Resort">Resort</option>
                  <option value="Boutique">Boutique</option>
                  <option value="Villa">Villa</option>
                  <option value="Mountain Lodge">Mountain Lodge</option>
                </select>
              </div>
              <textarea
                required
                rows={2}
                placeholder="Description (min 10 chars)"
                value={newHotel.description}
                onChange={(e) => setNewHotel({ ...newHotel, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
              <button className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold">
                Create Hotel
              </button>
            </form>

            <form
              onSubmit={addRoom}
              className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3"
            >
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-brand-600" /> Add Room Type
              </h3>
              <select
                value={roomForm.hotelId}
                onChange={(e) => setRoomForm({ ...roomForm, hotelId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              >
                {hotels.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Room Name"
                  value={roomForm.name}
                  onChange={(e) => setRoomForm({ ...roomForm, name: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <select
                  value={roomForm.type}
                  onChange={(e) => setRoomForm({ ...roomForm, type: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                >
                  <option value="STANDARD">STANDARD</option>
                  <option value="DELUXE">DELUXE</option>
                  <option value="PREMIUM">PREMIUM</option>
                  <option value="SUITE">SUITE</option>
                </select>
                <input
                  type="number"
                  placeholder="Price / Night"
                  value={roomForm.pricePerNight}
                  onChange={(e) => setRoomForm({ ...roomForm, pricePerNight: Number(e.target.value) })}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <input
                  type="number"
                  placeholder="Inventory"
                  value={roomForm.totalInventory}
                  onChange={(e) =>
                    setRoomForm({ ...roomForm, totalInventory: Number(e.target.value) })
                  }
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <button className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">
                Add Room
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Hotel</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Rooms & Quick Price</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {hotels.map((h) => (
                  <tr key={h.id}>
                    <td className="px-4 py-3 font-bold">{h.name}</td>
                    <td className="px-4 py-3 text-xs">{h.city}</td>
                    <td className="px-4 py-3 space-y-1">
                      {h.rooms.map((r: any) => (
                        <div key={r.id} className="flex items-center gap-2 text-xs">
                          <span>{r.type}:</span>
                          <span className="font-bold">${r.pricePerNight}</span>
                          <button
                            onClick={() => updateRoomPrice(r.id, r.pricePerNight + 10)}
                            className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-bold"
                          >
                            +$10
                          </button>
                        </div>
                      ))}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => deleteHotel(h.id)}
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "bookings" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by Booking ID or guest email..."
                value={bookingSearch}
                onChange={(e) => setBookingSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              />
            </div>
            <select
              value={bookingStatus}
              onChange={(e) => setBookingStatus(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
            >
              <option value="">All Statuses</option>
              <option value="CONFIRMED">CONFIRMED</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="CANCELLED">CANCELLED</option>
              <option value="PENDING">PENDING</option>
            </select>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Guest</th>
                  <th className="px-4 py-3">Hotel / Room</th>
                  <th className="px-4 py-3">Dates</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-3 font-bold text-xs">{b.bookingCode}</td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold">{b.user.name}</p>
                      <p className="text-slate-500">{b.user.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold">{b.hotel.name}</p>
                      <p className="text-slate-500">{b.room.name}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {b.checkIn} → {b.checkOut}
                    </td>
                    <td className="px-4 py-3 font-bold text-xs">${b.totalAmount.toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <select
                        value={b.status}
                        onChange={(e) => updateBookingStatus(b.id, e.target.value)}
                        className="px-2 py-1 rounded-lg border border-slate-200 text-xs font-semibold"
                      >
                        <option value="CONFIRMED">CONFIRMED</option>
                        <option value="COMPLETED">COMPLETED</option>
                        <option value="PENDING">PENDING</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "users" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Bookings</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-semibold">{u.name}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{u.email}</td>
                  <td className="px-4 py-3 text-xs font-bold">{u.role}</td>
                  <td className="px-4 py-3 text-xs">{u._count.bookings}</td>
                  <td className="px-4 py-3 text-xs font-bold">
                    <span className={u.isActive ? "text-emerald-600" : "text-rose-600"}>
                      {u.isActive ? "Active" : "Deactivated"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {u.role !== "ADMIN" && (
                      <button
                        onClick={() => toggleUserActive(u.id)}
                        className="px-3 py-1 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50"
                      >
                        {u.isActive ? "Deactivate" : "Activate"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "ai" && aiAnalytics && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: "AI Conversations", val: aiAnalytics.totalConversations },
              { label: "Hotel Searches", val: aiAnalytics.totalHotelSearches },
              { label: "Availability Checks", val: aiAnalytics.totalAvailabilityChecks },
              { label: "Agent Bookings", val: aiAnalytics.totalAgentBookings },
              { label: "Booking Success Rate", val: `${aiAnalytics.successfulBookingRate}%` },
              { label: "Failed Tool Calls", val: aiAnalytics.failedToolExecutions },
              { label: "Avg Tool Latency", val: `${aiAnalytics.avgResponseTimeMs} ms` },
            ].map((c) => (
              <div key={c.label} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <p className="text-xs font-semibold text-slate-500">{c.label}</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">{c.val}</p>
              </div>
            ))}
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200">
            <h3 className="font-bold text-slate-900 mb-3">Most Frequently Used Tools</h3>
            <div className="flex flex-wrap gap-2">
              {aiAnalytics.topTools.map((t: any) => (
                <span
                  key={t.toolName}
                  className="px-3 py-1.5 rounded-xl bg-brand-50 text-brand-700 text-xs font-bold"
                >
                  {t.toolName}: {t.count}
                </span>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Tool</th>
                  <th className="px-4 py-3">User Prompt</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Latency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {aiAnalytics.recentLogs.map((l: any) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2.5 font-mono text-xs font-bold">{l.toolName}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-600 max-w-xs truncate">{l.userMessage}</td>
                    <td className="px-4 py-2.5 text-xs font-bold">
                      <span className={l.status === "SUCCESS" ? "text-emerald-600" : "text-rose-600"}>
                        {l.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-500">{l.durationMs} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
