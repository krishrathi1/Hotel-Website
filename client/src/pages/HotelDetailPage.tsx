import React, { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  BedDouble,
  Check,
  CheckCircle2,
  Heart,
  Mail,
  MapPin,
  Maximize2,
  Phone,
  ShieldCheck,
  Star,
  Users,
} from "lucide-react";
import { api } from "../lib/api";
import type { HotelDetail, Room } from "../types";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { HotelMap } from "../components/HotelMap";

function defaultDate(offset: number) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

export function HotelDetailPage({
  onOpenAuth,
}: {
  onOpenAuth: (tab: "login" | "register") => void;
}) {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  const [hotel, setHotel] = useState<HotelDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [checkIn, setCheckIn] = useState(searchParams.get("checkIn") || defaultDate(3));
  const [checkOut, setCheckOut] = useState(searchParams.get("checkOut") || defaultDate(6));
  const [roomsCount, setRoomsCount] = useState(Number(searchParams.get("rooms") || 1));
  const [adults, setAdults] = useState(Number(searchParams.get("adults") || 2));
  const [children, setChildren] = useState(Number(searchParams.get("children") || 0));

  // Review form
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadHotel = () => {
    setLoading(true);
    api
      .get(`/hotels/${slug}?checkIn=${checkIn}&checkOut=${checkOut}`)
      .then((res) => {
        const h: HotelDetail = res.data.hotel;
        setHotel(h);
        // Save to recently viewed
        try {
          const prev = JSON.parse(localStorage.getItem("stayease_recent") || "[]");
          const summary = {
            id: h.id,
            name: h.name,
            slug: h.slug,
            description: h.description,
            city: h.city,
            country: h.country,
            address: h.address,
            latitude: h.latitude,
            longitude: h.longitude,
            starRating: h.starRating,
            propertyType: h.propertyType,
            distanceFromCenterKm: h.distanceFromCenterKm,
            cancellationPolicy: h.cancellationPolicy,
            freeCancellationHours: h.freeCancellationHours,
            breakfastIncluded: h.breakfastIncluded,
            isTrending: h.isTrending,
            isFeatured: h.isFeatured,
            startingPrice: h.rooms[0]?.pricePerNight ?? 0,
            avgRating: h.avgRating,
            reviewCount: h.reviewCount,
            primaryImage: h.images[0]?.url ?? "",
            images: h.images,
            amenities: h.amenities.map((a) => a.name),
            amenitySlugs: h.amenities.map((a) => a.slug),
          };
          const updated = [summary, ...prev.filter((x: any) => x.id !== h.id)].slice(0, 6);
          localStorage.setItem("stayease_recent", JSON.stringify(updated));
        } catch {
          // ignore
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadHotel();
  }, [slug, checkIn, checkOut]);

  const toggleWishlist = async () => {
    if (!user) {
      toast("Log in to save hotels to your wishlist", "info");
      onOpenAuth("login");
      return;
    }
    if (!hotel) return;
    const res = await api.post(`/wishlist/${hotel.id}/toggle`);
    setHotel({ ...hotel, isWishlisted: res.data.wishlisted });
    toast(res.data.wishlisted ? "Saved to wishlist" : "Removed from wishlist", "success");
  };

  const selectRoom = (room: Room) => {
    if (!user) {
      toast("Please log in to complete your booking", "info");
      onOpenAuth("login");
      return;
    }
    const params = new URLSearchParams({
      hotelId: hotel!.id,
      hotelSlug: hotel!.slug,
      roomId: room.id,
      checkIn,
      checkOut,
      roomsCount: String(roomsCount),
      adults: String(adults),
      children: String(children),
    });
    navigate(`/book?${params.toString()}`);
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth("login");
      return;
    }
    if (!hotel) return;
    setSubmittingReview(true);
    try {
      const res = await api.post(`/hotels/${hotel.id}/reviews`, {
        overallRating: rating,
        cleanlinessRating: rating,
        serviceRating: rating,
        locationRating: rating,
        valueRating: rating,
        comment,
      });
      setHotel({
        ...hotel,
        reviews: [res.data.review, ...hotel.reviews],
        reviewCount: hotel.reviewCount + 1,
      });
      setComment("");
      toast("Thank you! Your review has been published.", "success");
    } catch (err: any) {
      toast(err.response?.data?.error || "Failed to post review", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 space-y-6 animate-pulse">
        <div className="h-10 bg-slate-200 rounded w-1/2" />
        <div className="h-96 bg-slate-200 rounded-3xl" />
      </div>
    );
  }

  if (!hotel) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-slate-900">Hotel not found</h2>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 text-xs font-bold">
              {hotel.propertyType}
            </span>
            <div className="flex text-amber-400">
              {Array.from({ length: hotel.starRating }).map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-amber-400" />
              ))}
            </div>
            <span className="px-2 py-0.5 rounded-lg bg-brand-600 text-white text-xs font-bold">
              {hotel.avgRating.toFixed(1)}
            </span>
            <span className="text-xs text-slate-500">{hotel.reviewCount} verified reviews</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">{hotel.name}</h1>
          <p className="text-sm text-slate-600 flex items-center gap-1.5 mt-1.5">
            <MapPin className="w-4 h-4 text-brand-600" />
            {hotel.address} · {hotel.distanceFromCenterKm} km from city centre
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={toggleWishlist}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold"
          >
            <Heart
              className={`w-4 h-4 ${
                hotel.isWishlisted ? "fill-rose-500 text-rose-500" : "text-slate-600"
              }`}
            />
            {hotel.isWishlisted ? "Saved" : "Save"}
          </button>
          <a
            href="#rooms"
            className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm"
          >
            Select Room
          </a>
        </div>
      </div>

      {/* Gallery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 h-[360px] sm:h-[440px] rounded-3xl overflow-hidden bg-slate-100">
          <img
            src={hotel.images[activeImg]?.url || hotel.images[0]?.url}
            alt={hotel.name}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-4 grid grid-cols-3 lg:grid-cols-1 gap-3">
          {hotel.images.map((img, idx) => (
            <button
              key={img.id}
              onClick={() => setActiveImg(idx)}
              className={`h-24 lg:h-[138px] rounded-2xl overflow-hidden border-2 transition ${
                activeImg === idx ? "border-brand-600" : "border-transparent opacity-80 hover:opacity-100"
              }`}
            >
              <img src={img.url} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      </div>

      {/* Overview & Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-3">About this property</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{hotel.description}</p>
            <div className="mt-5 pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-brand-600" /> {hotel.contactEmail}
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-brand-600" /> {hotel.contactPhone}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Hotel Facilities</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {hotel.amenities.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 text-xs font-semibold text-slate-700"
                >
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  {a.name}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h3 className="font-bold text-slate-900 mb-3">Location & Map</h3>
            <HotelMap
              latitude={hotel.latitude}
              longitude={hotel.longitude}
              name={hotel.name}
              address={hotel.address}
            />
          </div>
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div className="text-xs text-emerald-900">
              <p className="font-bold">Cancellation Policy: {hotel.cancellationPolicy}</p>
              <p className="mt-0.5">
                {hotel.cancellationPolicy === "FLEXIBLE"
                  ? `Free cancellation up to ${hotel.freeCancellationHours} hours before check-in.`
                  : "80% refund up to 24 hours before check-in."}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Room Selection */}
      <section id="rooms" className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Select Your Room</h2>
            <p className="text-sm text-slate-500">
              Live room availability for your selected dates
            </p>
          </div>
          <div className="flex flex-wrap gap-2 bg-white p-3 rounded-2xl border border-slate-200">
            <input
              type="date"
              value={checkIn}
              min={defaultDate(0)}
              onChange={(e) => setCheckIn(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium"
            />
            <input
              type="date"
              value={checkOut}
              min={checkIn}
              onChange={(e) => setCheckOut(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium"
            />
            <select
              value={roomsCount}
              onChange={(e) => setRoomsCount(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium"
            >
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? "Room" : "Rooms"}
                </option>
              ))}
            </select>
            <select
              value={adults}
              onChange={(e) => setAdults(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium"
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} Adults
                </option>
              ))}
            </select>
            <select
              value={children}
              onChange={(e) => setChildren(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium"
            >
              {[0, 1, 2, 3].map((n) => (
                <option key={n} value={n}>
                  {n} Children
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-4">
          {hotel.rooms.map((room) => {
            const soldOut = room.availableRooms < roomsCount;
            return (
              <div
                key={room.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden grid grid-cols-1 md:grid-cols-12 shadow-sm"
              >
                <div className="md:col-span-4 h-52 md:h-auto bg-slate-100">
                  <img
                    src={room.imageUrl}
                    alt={room.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="md:col-span-5 p-6 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-bold">
                      {room.type}
                    </span>
                    <span
                      className={`text-xs font-bold ${
                        room.availableRooms > 0 ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {room.availableRooms > 0
                        ? `${room.availableRooms} rooms left`
                        : "Sold out for these dates"}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">{room.name}</h3>
                  <p className="text-xs text-slate-500">{room.description}</p>
                  <div className="flex flex-wrap gap-4 text-xs text-slate-600 pt-1">
                    <span className="flex items-center gap-1">
                      <BedDouble className="w-4 h-4 text-slate-400" /> {room.bedType}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-4 h-4 text-slate-400" /> Max {room.maxGuests} guests
                    </span>
                    <span className="flex items-center gap-1">
                      <Maximize2 className="w-4 h-4 text-slate-400" /> {room.sizeSqFt} sq ft
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {room.amenities.map((am) => (
                      <span
                        key={am}
                        className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px]"
                      >
                        {am}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="md:col-span-3 p-6 bg-slate-50 border-t md:border-t-0 md:border-l border-slate-200 flex flex-col justify-between items-end">
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Price per night</p>
                    <p className="text-3xl font-extrabold text-slate-900">${room.pricePerNight}</p>
                    <p className="text-[11px] text-emerald-600 font-semibold mt-1">
                      {room.cancellationPolicy} cancellation
                    </p>
                  </div>
                  <button
                    disabled={soldOut}
                    onClick={() => selectRoom(room)}
                    className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition disabled:bg-slate-300 disabled:cursor-not-allowed mt-4"
                  >
                    {soldOut ? "Unavailable" : "Select Room"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Reviews */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Guest Reviews</h2>
            <p className="text-sm text-slate-500">
              {hotel.avgRating.toFixed(1)} overall rating across {hotel.reviewCount} reviews
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {Object.entries(hotel.categoryRatings).map(([k, v]) => (
              <div key={k} className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <p className="text-[11px] uppercase font-bold text-slate-500">{k}</p>
                <p className="text-lg font-extrabold text-slate-900">{v.toFixed(1)}</p>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={submitReview} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold text-slate-900">Leave a review</p>
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
            >
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={r}>
                  {r} Stars
                </option>
              ))}
            </select>
          </div>
          <textarea
            required
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your experience at this property..."
            className="w-full p-3 rounded-xl border border-slate-200 text-sm bg-white"
          />
          <button
            disabled={submittingReview}
            className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-brand-600 transition"
          >
            {submittingReview ? "Submitting..." : "Post Review"}
          </button>
        </form>

        <div className="space-y-4">
          {hotel.reviews.map((rev) => (
            <div key={rev.id} className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 font-bold text-xs flex items-center justify-center">
                    {rev.user.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      {rev.user.name}
                      {rev.isVerified && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3" /> Verified Stay
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-brand-600 text-white text-xs font-bold">
                  {rev.overallRating.toFixed(1)}
                </span>
              </div>
              <p className="text-sm text-slate-700">{rev.comment}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
