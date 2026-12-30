import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Coffee, Heart, MapPin, Star } from "lucide-react";
import type { HotelSummary } from "../types";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

interface HotelCardProps {
  hotel: HotelSummary;
  onOpenAuth?: (tab: "login" | "register") => void;
  searchQuery?: string;
}

export function HotelCard({ hotel, onOpenAuth, searchQuery = "" }: HotelCardProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [wishlisted, setWishlisted] = useState(Boolean(hotel.isWishlisted));
  const [toggling, setToggling] = useState(false);

  const toggleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast("Please sign in to save properties", "info");
      onOpenAuth?.("login");
      return;
    }
    if (toggling) return;
    setToggling(true);
    try {
      const res = await api.post(`/wishlist/${hotel.id}/toggle`);
      setWishlisted(res.data.wishlisted);
      toast(
        res.data.wishlisted ? "Saved to your properties" : "Removed from saved",
        "success"
      );
    } catch {
      toast("Unable to update saved list", "error");
    } finally {
      setToggling(false);
    }
  };

  const detailHref = `/hotels/${hotel.slug}${searchQuery ? `?${searchQuery}` : ""}`;
  const ratingLabel =
    hotel.avgRating >= 4.8
      ? "Exceptional"
      : hotel.avgRating >= 4.5
      ? "Wonderful"
      : "Very Good";

  return (
    <div className="group bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-lg transition-shadow duration-200 flex flex-col">
      <div className="relative h-52 overflow-hidden bg-slate-100">
        <Link to={detailHref}>
          <img
            src={hotel.primaryImage}
            alt={hotel.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </Link>
        <button
          onClick={toggleWishlist}
          aria-label="Toggle wishlist"
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 flex items-center justify-center shadow hover:scale-105 transition"
        >
          <Heart
            className={`w-4 h-4 ${
              wishlisted ? "fill-rose-500 text-rose-500" : "text-slate-700"
            }`}
          />
        </button>
        <div className="absolute bottom-2.5 left-2.5 flex gap-1.5">
          <span className="px-2 py-0.5 rounded bg-slate-900/80 text-white text-[11px] font-semibold">
            {hotel.propertyType}
          </span>
          {hotel.breakfastIncluded && (
            <span className="px-2 py-0.5 rounded bg-emerald-700/90 text-white text-[11px] font-semibold flex items-center gap-1">
              <Coffee className="w-3 h-3" /> Breakfast
            </span>
          )}
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-0.5 text-amber-400">
              {Array.from({ length: hotel.starRating }).map((_, i) => (
                <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-600">{ratingLabel}</span>
              <span className="px-1.5 py-0.5 rounded bg-[#003580] text-white text-xs font-bold tabular-nums">
                {hotel.avgRating.toFixed(1)}
              </span>
            </div>
          </div>

          <Link to={detailHref}>
            <h3 className="text-base font-bold text-slate-900 group-hover:text-[#006ce4] transition line-clamp-1">
              {hotel.name}
            </h3>
          </Link>

          <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            {hotel.city}, {hotel.country} · {hotel.distanceFromCenterKm} km from centre
          </p>

          <p className="text-[11px] text-slate-500 mt-2.5 line-clamp-1">
            {hotel.amenities.slice(0, 3).join(" · ")}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-end justify-between">
          <div>
            {hotel.cancellationPolicy === "FLEXIBLE" && (
              <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1 mb-0.5">
                <Check className="w-3 h-3" /> Free cancellation
              </p>
            )}
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                ${hotel.startingPrice}
              </span>
              <span className="text-xs text-slate-500">/ night</span>
            </div>
          </div>

          <Link
            to={detailHref}
            className="px-3.5 py-2 rounded-lg bg-[#006ce4] hover:bg-[#0057b8] text-white text-xs font-semibold transition"
          >
            See availability
          </Link>
        </div>
      </div>
    </div>
  );
}
