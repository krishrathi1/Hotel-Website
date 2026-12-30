import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Mail,
  Tag,
} from "lucide-react";
import {
  Buildings,
  Compass as PhCompass,
  Crown,
  HouseLine,
  Mountains,
  Umbrella,
} from "@phosphor-icons/react";
import { api } from "../lib/api";
import type { Coupon, Destination, HotelSummary } from "../types";
import { SearchWidget } from "../components/SearchWidget";
import { HotelCard } from "../components/HotelCard";
import { HotelCardSkeleton } from "../components/Skeletons";
import { useToast } from "../context/ToastContext";

interface HomePageProps {
  onOpenAuth: (tab: "login" | "register") => void;
}

const MMT_CATEGORIES = [
  { label: "All Stays", val: "", icon: PhCompass, color: "text-[#008cff]" },
  { label: "Hotels", val: "Hotel", icon: Buildings, color: "text-indigo-600" },
  { label: "Resorts", val: "Resort", icon: Umbrella, color: "text-teal-600" },
  { label: "Villas", val: "Villa", icon: HouseLine, color: "text-amber-600" },
  { label: "Boutique", val: "Boutique", icon: Crown, color: "text-rose-600" },
  { label: "Mountain", val: "Mountain Lodge", icon: Mountains, color: "text-emerald-600" },
];

export function HomePage({ onOpenAuth }: HomePageProps) {
  const { toast } = useToast();
  const [hotels, setHotels] = useState<HotelSummary[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<HotelSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [offerTab, setOfferTab] = useState<"ALL" | "PERCENT" | "FLAT">("ALL");

  useEffect(() => {
    Promise.all([
      api.get("/hotels?limit=24"),
      api.get("/hotels/destinations"),
      api.get("/hotels/offers"),
    ])
      .then(([hRes, dRes, oRes]) => {
        setHotels(hRes.data.hotels);
        setDestinations(dRes.data.destinations);
        setCoupons(oRes.data.coupons);
      })
      .finally(() => setLoading(false));

    try {
      const saved = JSON.parse(localStorage.getItem("stayease_recent") || "[]");
      if (Array.isArray(saved)) setRecentlyViewed(saved);
    } catch {
      // ignore
    }
  }, []);

  const recommended = hotels.filter((h) => h.isFeatured).slice(0, 4);
  const trending = hotels.filter((h) => h.isTrending).slice(0, 4);
  const budgetFriendly = [...hotels]
    .sort((a, b) => a.startingPrice - b.startingPrice)
    .slice(0, 4);
  const luxury = hotels.filter((h) => h.starRating === 5).slice(0, 4);
  const beachResorts = hotels
    .filter((h) => h.propertyType === "Resort" || h.propertyType === "Villa")
    .slice(0, 4);
  const mountainStays = hotels
    .filter((h) => h.propertyType === "Mountain Lodge")
    .slice(0, 4);

  const visibleCoupons = coupons
    .filter((c) => (offerTab === "ALL" ? true : c.discountType === offerTab))
    .slice(0, 4);

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    toast("Subscribed! Watch your inbox for member-only hotel rates.", "success");
    setNewsletterEmail("");
  };

  return (
    <div className="bg-[#f2f2f2]">
      {/* MakeMyTrip Iconic Dark-to-Royal-Blue Hero + Overlapping Category Icon Bar */}
      <section className="relative bg-gradient-to-b from-[#051322] via-[#0c2b4b] to-[#15457b] pt-8 pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center text-white mb-6">
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              Book Domestic and International Hotels
            </h1>
            <p className="text-xs sm:text-sm text-blue-200 mt-1">
              Best price guarantee · Live room availability · Instant confirmation
            </p>
          </div>

          <div className="relative max-w-6xl mx-auto">
            {/* Overlapping White Category Icon Strip */}
            <div className="relative z-20 mx-auto w-fit max-w-full bg-white rounded-2xl shadow-lg border border-slate-200 px-3 sm:px-6 py-2 -mb-6 flex items-center gap-2 sm:gap-6 overflow-x-auto">
              {MMT_CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.val;
                return (
                  <button
                    key={cat.label}
                    type="button"
                    onClick={() => setSelectedCategory(cat.val)}
                    className={`flex flex-col items-center gap-1.5 px-3 py-1.5 border-b-2 transition shrink-0 focus:outline-none ${
                      active
                        ? "border-[#008cff] text-[#008cff]"
                        : "border-transparent text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
                        active
                          ? "bg-blue-50 text-[#008cff]"
                          : `bg-slate-50 ${cat.color} group-hover:bg-slate-100`
                      }`}
                    >
                      <cat.icon className="w-6 h-6" weight="duotone" />
                    </div>
                    <span className="text-[11px] font-bold whitespace-nowrap">{cat.label}</span>
                  </button>
                );
              })}
            </div>

            <SearchWidget initialPropertyType={selectedCategory} mmtHero />
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="text-blue-200 font-semibold mr-1">Trending Searches:</span>
            {["Goa", "Jaipur", "Bali", "Maldives", "Paris", "Dubai"].map((place) => (
              <Link
                key={place}
                to={`/hotels?city=${encodeURIComponent(place)}`}
                className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white font-medium transition"
              >
                {place}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 -mt-10 relative z-10">
        {selectedCategory && (
          <HotelSection
            title={`${
              MMT_CATEGORIES.find((c) => c.val === selectedCategory)?.label || selectedCategory
            } (${hotels.filter((h) => h.propertyType === selectedCategory).length})`}
            subtitle={`Showing live ${selectedCategory.toLowerCase()} properties`}
            linkTo={`/hotels?propertyType=${encodeURIComponent(selectedCategory)}`}
            hotels={hotels.filter((h) => h.propertyType === selectedCategory)}
            loading={loading}
            onOpenAuth={onOpenAuth}
          />
        )}

        {/* MakeMyTrip Offers Container */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4 mb-6">
            <div className="flex items-center gap-6 flex-wrap">
              <h2 className="text-2xl font-black text-slate-900">Offers</h2>
              <div className="flex gap-4 text-xs font-bold">
                {[
                  { id: "ALL", label: "ALL OFFERS" },
                  { id: "PERCENT", label: "% DISCOUNTS" },
                  { id: "FLAT", label: "FLAT CASHBACK" },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setOfferTab(t.id as any)}
                    className={`pb-1 border-b-2 transition ${
                      offerTab === t.id
                        ? "border-[#008cff] text-[#008cff]"
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            <Link
              to="/offers"
              className="text-xs font-extrabold uppercase text-[#008cff] hover:underline flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleCoupons.map((c, idx) => (
              <div
                key={c.id}
                className="flex gap-4 p-4 rounded-xl border border-slate-200 hover:shadow-md transition bg-white"
              >
                <img
                  src={
                    hotels[idx]?.primaryImage ||
                    "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=400&q=80"
                  }
                  alt={c.code}
                  className="w-24 h-24 rounded-lg object-cover shrink-0 bg-slate-100"
                />
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">
                      DOMESTIC & INTL HOTELS
                    </p>
                    <p className="text-sm font-bold text-slate-900 mt-0.5 line-clamp-2">
                      {c.description}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Min spend: ${c.minBookingAmount}
                    </p>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-[#008cff] text-[11px] font-extrabold">
                      <Tag className="w-3 h-3" /> {c.code}
                    </span>
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(c.code);
                        toast(`Copied promo code ${c.code}`, "success");
                      }}
                      className="text-xs font-extrabold uppercase text-[#008cff] hover:underline"
                    >
                      COPY CODE
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* MMT-style Handpicked Collections */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <div className="flex items-end justify-between mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                Handpicked Collections for You
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Curated escapes tailored to every travel mood
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              {
                title: "Stays by the Beach",
                sub: "Resorts & private oceanfront villas",
                to: "/hotels?propertyType=Resort",
                img: "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=800&q=80",
              },
              {
                title: "Royal Heritage Palaces",
                sub: "5-star palaces & luxury suites",
                to: "/hotels?stars=5",
                img: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80",
              },
              {
                title: "Himalayan Mountain Retreats",
                sub: "Cedar chalets & alpine views",
                to: "/hotels?propertyType=Mountain+Lodge",
                img: "https://images.unsplash.com/photo-1518733057094-95b53143d2a7?auto=format&fit=crop&w=800&q=80",
              },
            ].map((col) => (
              <Link
                key={col.title}
                to={col.to}
                className="group relative h-44 rounded-xl overflow-hidden"
              >
                <img
                  src={col.img}
                  alt={col.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <p className="text-base font-extrabold">{col.title}</p>
                  <p className="text-xs text-slate-200">{col.sub}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Popular Destinations */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <div className="flex items-end justify-between mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                Unlock Lesser-Known & Popular Wonders
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Explore top-booked cities and coastal escapes
              </p>
            </div>
            <Link
              to="/destinations"
              className="text-xs font-extrabold uppercase text-[#008cff] hover:underline flex items-center gap-1"
            >
              All Destinations <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {destinations.slice(0, 8).map((d) => (
              <Link
                key={d.city}
                to={`/hotels?city=${encodeURIComponent(d.city)}`}
                className="group relative h-44 rounded-xl overflow-hidden"
              >
                <img
                  src={d.imageUrl}
                  alt={d.city}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                  <p className="text-base font-bold">{d.city}</p>
                  <p className="text-[11px] text-slate-200">
                    {d.hotelCount} stays · From ${d.startingPrice}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Recommended Hotels */}
        <HotelSection
          title="Recommended Hotels"
          subtitle="Top-rated properties for your next trip"
          linkTo="/hotels?sort=recommended"
          hotels={recommended}
          loading={loading}
          onOpenAuth={onOpenAuth}
        />

        {/* Trending Properties */}
        <HotelSection
          title="Trending Properties"
          subtitle="Most booked stays this week"
          linkTo="/hotels?sort=reviews_desc"
          hotels={trending}
          loading={loading}
          onOpenAuth={onOpenAuth}
        />

        {/* Budget-Friendly Stays */}
        <HotelSection
          title="Value & Budget Stays"
          subtitle="Great value rooms with verified comfort"
          linkTo="/hotels?sort=price_asc"
          hotels={budgetFriendly}
          loading={loading}
          onOpenAuth={onOpenAuth}
        />

        {/* Luxury Hotels */}
        <HotelSection
          title="StayEase Luxe · 5-Star Hotels"
          subtitle="Five-star hospitality and curated resorts"
          linkTo="/hotels?stars=5"
          hotels={luxury}
          loading={loading}
          onOpenAuth={onOpenAuth}
        />

        {/* Beach Resorts & Mountain Stays */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <HotelSection
            title="Beach Resorts & Villas"
            subtitle="Coastal getaways and private pools"
            linkTo="/hotels?propertyType=Resort"
            hotels={beachResorts.slice(0, 2)}
            loading={loading}
            onOpenAuth={onOpenAuth}
            cols={2}
          />
          <HotelSection
            title="Mountain Stays"
            subtitle="Alpine lodges and scenic retreats"
            linkTo="/hotels?propertyType=Mountain+Lodge"
            hotels={mountainStays.slice(0, 2)}
            loading={loading}
            onOpenAuth={onOpenAuth}
            cols={2}
          />
        </div>

        {/* Recently Viewed */}
        {recentlyViewed.length > 0 && (
          <HotelSection
            title="Recently Viewed"
            subtitle="Continue where you left off"
            linkTo="/hotels"
            hotels={recentlyViewed.slice(0, 4)}
            loading={false}
            onOpenAuth={onOpenAuth}
          />
        )}

        {/* Newsletter */}
        <section className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="text-xl font-black text-slate-900">
              Sign up for secret member deals
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Get notified about seasonal hotel discounts and exclusive promo codes.
            </p>
          </div>
          <form onSubmit={handleNewsletter} className="flex w-full md:w-auto gap-2">
            <div className="relative flex-1 md:w-72">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Your email address"
                className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#008cff]"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-[#53b2fe] to-[#065af3] text-white font-bold text-sm transition shrink-0"
            >
              Subscribe
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

function HotelSection({
  title,
  subtitle,
  linkTo,
  hotels,
  loading,
  onOpenAuth,
  cols = 4,
}: {
  title: string;
  subtitle: string;
  linkTo: string;
  hotels: HotelSummary[];
  loading: boolean;
  onOpenAuth: (tab: "login" | "register") => void;
  cols?: 2 | 4;
}) {
  const gridCls =
    cols === 2
      ? "grid grid-cols-1 sm:grid-cols-2 gap-4"
      : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4";

  return (
    <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
      <div className="flex items-end justify-between mb-5">
        <div>
          <h2 className="text-xl font-black text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <Link
          to={linkTo}
          className="text-xs font-extrabold uppercase text-[#008cff] hover:underline flex items-center gap-1 shrink-0"
        >
          See all <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
      <div className={gridCls}>
        {loading
          ? Array.from({ length: cols }).map((_, i) => <HotelCardSkeleton key={i} />)
          : hotels.map((h) => <HotelCard key={h.id} hotel={h} onOpenAuth={onOpenAuth} />)}
      </div>
    </section>
  );
}
