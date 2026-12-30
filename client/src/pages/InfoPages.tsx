import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HelpCircle, ShieldCheck, Tag } from "lucide-react";
import { api } from "../lib/api";
import type { Coupon, Destination } from "../types";
import { useToast } from "../context/ToastContext";

export function DestinationsPage() {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  useEffect(() => {
    api.get("/hotels/destinations").then((r) => setDestinations(r.data.destinations));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-extrabold text-slate-900 mb-2">Explore Destinations</h1>
      <p className="text-sm text-slate-500 mb-8">
        Handpicked cities, beaches, and mountain retreats with verified StayEase properties.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {destinations.map((d) => (
          <Link
            key={d.city}
            to={`/hotels?city=${encodeURIComponent(d.city)}`}
            className="group relative h-64 rounded-2xl overflow-hidden shadow-sm"
          >
            <img
              src={d.imageUrl}
              alt={d.city}
              className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/20 to-transparent" />
            <div className="absolute bottom-5 left-5 text-white">
              <p className="text-xl font-extrabold">{d.city}</p>
              <p className="text-xs text-slate-200">
                {d.country} · {d.hotelCount} stay(s) · From ${d.startingPrice}/nt
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function OffersPage() {
  const { toast } = useToast();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  useEffect(() => {
    api.get("/hotels/offers").then((r) => setCoupons(r.data.coupons));
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-extrabold text-slate-900 mb-2">Exclusive Offers & Coupons</h1>
      <p className="text-sm text-slate-500 mb-8">
        Apply these promo codes during Step 3 of checkout for instant savings.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {coupons.map((c) => (
          <div
            key={c.id}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-brand-50 text-brand-700 text-xs font-extrabold mb-3">
                <Tag className="w-3.5 h-3.5" /> {c.code}
              </span>
              <p className="text-sm font-semibold text-slate-800">{c.description}</p>
              <p className="text-xs text-slate-500 mt-2">
                Min room subtotal: ${c.minBookingAmount}
              </p>
            </div>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(c.code);
                toast(`Copied ${c.code}!`, "success");
              }}
              className="mt-5 w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-brand-600 transition"
            >
              Copy Promo Code
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
      <h1 className="text-4xl font-extrabold text-slate-900">About StayEase</h1>
      <p className="text-base text-slate-600 leading-relaxed">
        StayEase is a modern hospitality and hotel booking platform engineered for transparency,
        speed, and trust. Every property on StayEase connects directly to live per-night room
        inventory, ensuring zero double-bookings and instant confirmation.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
        {[
          { k: "100%", v: "Live Inventory Sync" },
          { k: "24/7", v: "AI & Human Concierge" },
          { k: "0", v: "Hidden Checkout Fees" },
        ].map((s) => (
          <div key={s.v} className="bg-white p-6 rounded-2xl border border-slate-200 text-center">
            <p className="text-3xl font-extrabold text-brand-600">{s.k}</p>
            <p className="text-xs font-semibold text-slate-600 mt-1">{s.v}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HelpPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
      <h1 className="text-3xl font-extrabold text-slate-900 flex items-center gap-2.5">
        <HelpCircle className="w-7 h-7 text-brand-600" /> Help Centre
      </h1>
      <div id="cancellation" className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600" /> Cancellation & Refund Policies
        </h2>
        <ul className="text-sm text-slate-600 space-y-2 list-disc pl-5">
          <li><strong>FLEXIBLE:</strong> 100% refund when cancelled at least 48 hours before check-in.</li>
          <li><strong>MODERATE:</strong> 80% refund (20% cancellation fee) up to 24 hours before check-in.</li>
          <li><strong>STRICT:</strong> 50% refund up to 24 hours before check-in; non-refundable within 24 hours.</li>
        </ul>
      </div>
    </div>
  );
}
