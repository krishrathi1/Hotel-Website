import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, Trash2 } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export function WishlistPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .get("/wishlist")
      .then((res) => setItems(res.data.wishlist))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user) load();
    else setLoading(false);
  }, [user]);

  const remove = async (hotelId: string) => {
    await api.post(`/wishlist/${hotelId}/toggle`);
    toast("Removed from wishlist", "info");
    load();
  };

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <Heart className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <h2 className="text-2xl font-bold text-slate-900">Log in to view your saved hotels</h2>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-extrabold text-slate-900 mb-6">Your Saved Hotels</h1>
      {loading ? (
        <p className="text-sm text-slate-500">Loading wishlist...</p>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <p className="text-slate-500 text-sm">You have no saved properties yet.</p>
          <Link
            to="/hotels"
            className="inline-block mt-4 px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold"
          >
            Browse Hotels
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((w) => (
            <div
              key={w.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col"
            >
              <img
                src={w.hotel.primaryImage}
                alt={w.hotel.name}
                className="h-48 w-full object-cover"
              />
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">{w.hotel.name}</h3>
                  <p className="text-xs text-slate-500">
                    {w.hotel.city}, {w.hotel.country} · {w.hotel.avgRating} ★
                  </p>
                </div>
                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="font-extrabold text-slate-900">
                    ${w.hotel.startingPrice}/nt
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => remove(w.hotelId)}
                      className="p-2 rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50"
                      title="Remove"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <Link
                      to={`/hotels/${w.hotel.slug}`}
                      className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
