import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SlidersHorizontal, RotateCcw } from "lucide-react";
import { api } from "../lib/api";
import type { HotelSummary } from "../types";
import { SearchWidget } from "../components/SearchWidget";
import { HotelCard } from "../components/HotelCard";
import { HotelCardSkeleton } from "../components/Skeletons";

interface HotelsPageProps {
  onOpenAuth: (tab: "login" | "register") => void;
}

const FACILITY_FILTERS = [
  { slug: "swimming-pool", label: "Swimming Pool" },
  { slug: "parking", label: "Parking" },
  { slug: "free-wifi", label: "Free Wi-Fi" },
  { slug: "air-conditioning", label: "Air Conditioning" },
  { slug: "spa", label: "Spa & Wellness" },
  { slug: "gym", label: "Fitness Center" },
];

const PROPERTY_TYPES = ["Hotel", "Resort", "Boutique", "Villa", "Mountain Lodge"];

export function HotelsPage({ onOpenAuth }: HotelsPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [hotels, setHotels] = useState<HotelSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const q = searchParams.get("q") || "";
  const city = searchParams.get("city") || "";
  const checkIn = searchParams.get("checkIn") || "";
  const checkOut = searchParams.get("checkOut") || "";
  const rooms = Number(searchParams.get("rooms") || 1);
  const adults = Number(searchParams.get("adults") || 2);
  const children = Number(searchParams.get("children") || 0);

  const [maxPrice, setMaxPrice] = useState<number>(
    Number(searchParams.get("maxPrice") || 1000)
  );
  const [selectedStars, setSelectedStars] = useState<number[]>(
    searchParams.get("stars") ? searchParams.get("stars")!.split(",").map(Number) : []
  );
  const [minGuestRating, setMinGuestRating] = useState<number>(
    Number(searchParams.get("minGuestRating") || 0)
  );
  const [propertyType, setPropertyType] = useState(
    searchParams.get("propertyType") || ""
  );
  const [freeCancellation, setFreeCancellation] = useState(
    searchParams.get("freeCancellation") === "true"
  );
  const [breakfastIncluded, setBreakfastIncluded] = useState(
    searchParams.get("breakfastIncluded") === "true"
  );
  const [amenities, setAmenities] = useState<string[]>(
    searchParams.get("amenities") ? searchParams.get("amenities")!.split(",") : []
  );
  const [sort, setSort] = useState(searchParams.get("sort") || "recommended");
  const [page, setPage] = useState(Number(searchParams.get("page") || 1));

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (city) params.set("city", city);
    if (maxPrice < 1000) params.set("maxPrice", String(maxPrice));
    if (selectedStars.length > 0) params.set("stars", selectedStars.join(","));
    if (minGuestRating > 0) params.set("minGuestRating", String(minGuestRating));
    if (propertyType) params.set("propertyType", propertyType);
    if (freeCancellation) params.set("freeCancellation", "true");
    if (breakfastIncluded) params.set("breakfastIncluded", "true");
    if (amenities.length > 0) params.set("amenities", amenities.join(","));
    params.set("sort", sort);
    params.set("page", String(page));
    params.set("limit", "6");

    api
      .get(`/hotels?${params.toString()}`)
      .then((res) => {
        setHotels(res.data.hotels);
        setTotal(res.data.pagination.total);
        setTotalPages(res.data.pagination.totalPages);
      })
      .finally(() => setLoading(false));
  }, [
    q,
    city,
    maxPrice,
    selectedStars,
    minGuestRating,
    propertyType,
    freeCancellation,
    breakfastIncluded,
    amenities,
    sort,
    page,
  ]);

  const resetFilters = () => {
    setMaxPrice(1000);
    setSelectedStars([]);
    setMinGuestRating(0);
    setPropertyType("");
    setFreeCancellation(false);
    setBreakfastIncluded(false);
    setAmenities([]);
    setSort("recommended");
    setPage(1);
    setSearchParams({});
  };

  const toggleStar = (star: number) => {
    setPage(1);
    setSelectedStars((prev) =>
      prev.includes(star) ? prev.filter((s) => s !== star) : [...prev, star]
    );
  };

  const toggleAmenity = (slug: string) => {
    setPage(1);
    setAmenities((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const forwardQuery = new URLSearchParams();
  if (checkIn) forwardQuery.set("checkIn", checkIn);
  if (checkOut) forwardQuery.set("checkOut", checkOut);
  forwardQuery.set("rooms", String(rooms));
  forwardQuery.set("adults", String(adults));
  forwardQuery.set("children", String(children));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <SearchWidget
          initialCity={q || city}
          initialCheckIn={checkIn || undefined}
          initialCheckOut={checkOut || undefined}
          initialRooms={rooms}
          initialAdults={adults}
          initialChildren={children}
          compact
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Filters */}
        <aside className="lg:col-span-3 space-y-6 bg-white p-6 rounded-2xl border border-slate-200 h-fit">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
              <SlidersHorizontal className="w-4 h-4 text-brand-600" /> Filters
            </h2>
            <button
              onClick={resetFilters}
              className="text-xs font-semibold text-brand-600 hover:underline flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-700 mb-2">
              <span>Max Price / Night</span>
              <span>${maxPrice === 1000 ? "1000+" : maxPrice}</span>
            </div>
            <input
              type="range"
              min={50}
              max={1000}
              step={25}
              value={maxPrice}
              onChange={(e) => {
                setPage(1);
                setMaxPrice(Number(e.target.value));
              }}
              className="w-full accent-brand-600"
            />
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2">Star Rating</p>
            <div className="flex flex-wrap gap-2">
              {[5, 4, 3].map((star) => (
                <button
                  key={star}
                  onClick={() => toggleStar(star)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                    selectedStars.includes(star)
                      ? "bg-brand-600 text-white border-brand-600"
                      : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  {star} ★
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2">Guest Rating</p>
            <select
              value={minGuestRating}
              onChange={(e) => {
                setPage(1);
                setMinGuestRating(Number(e.target.value));
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium"
            >
              <option value={0}>Any rating</option>
              <option value={4}>4.0+ Very Good</option>
              <option value={4.5}>4.5+ Wonderful</option>
              <option value={4.8}>4.8+ Exceptional</option>
            </select>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 mb-2">Hotel Type</p>
            <select
              value={propertyType}
              onChange={(e) => {
                setPage(1);
                setPropertyType(e.target.value);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium"
            >
              <option value="">All types</option>
              {PROPERTY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-700">Policies & Meals</p>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={freeCancellation}
                onChange={(e) => {
                  setPage(1);
                  setFreeCancellation(e.target.checked);
                }}
                className="rounded accent-brand-600"
              />
              Free cancellation
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={breakfastIncluded}
                onChange={(e) => {
                  setPage(1);
                  setBreakfastIncluded(e.target.checked);
                }}
                className="rounded accent-brand-600"
              />
              Breakfast included
            </label>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-700">Property Facilities</p>
            {FACILITY_FILTERS.map((f) => (
              <label
                key={f.slug}
                className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={amenities.includes(f.slug)}
                  onChange={() => toggleAmenity(f.slug)}
                  className="rounded accent-brand-600"
                />
                {f.label}
              </label>
            ))}
          </div>
        </aside>

        {/* Results */}
        <div className="lg:col-span-9">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">
                {city || q ? `Stays in "${city || q}"` : "Explore All Stays"}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {loading ? "Searching live inventory..." : `${total} properties found`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">Sort by:</span>
              <select
                value={sort}
                onChange={(e) => {
                  setPage(1);
                  setSort(e.target.value);
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800"
              >
                <option value="recommended">Recommended</option>
                <option value="price_asc">Lowest Price</option>
                <option value="price_desc">Highest Price</option>
                <option value="rating_desc">Highest Rated</option>
                <option value="reviews_desc">Most Reviewed</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <HotelCardSkeleton key={i} />
              ))}
            </div>
          ) : hotels.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <h3 className="text-lg font-bold text-slate-900">No hotels match your filters</h3>
              <p className="text-sm text-slate-500 mt-1">
                Try adjusting your price range, star rating, or clearing filters.
              </p>
              <button
                onClick={resetFilters}
                className="mt-4 px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {hotels.map((h) => (
                  <HotelCard
                    key={h.id}
                    hotel={h}
                    onOpenAuth={onOpenAuth}
                    searchQuery={forwardQuery.toString()}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex justify-center gap-2 mt-10">
                  {Array.from({ length: totalPages }).map((_, idx) => {
                    const p = idx + 1;
                    return (
                      <button
                        key={p}
                        onClick={() => setPage(p)}
                        className={`w-9 h-9 rounded-xl text-sm font-bold transition ${
                          p === page
                            ? "bg-brand-600 text-white"
                            : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
