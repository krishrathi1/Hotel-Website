import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { MapPin, Users } from "@phosphor-icons/react";

interface SearchWidgetProps {
  initialCity?: string;
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialRooms?: number;
  initialAdults?: number;
  initialChildren?: number;
  initialPropertyType?: string;
  compact?: boolean;
  mmtHero?: boolean;
}

function getDefaultDate(offsetDays: number) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function SearchWidget({
  initialCity = "",
  initialCheckIn = getDefaultDate(3),
  initialCheckOut = getDefaultDate(6),
  initialRooms = 1,
  initialAdults = 2,
  initialChildren = 0,
  initialPropertyType = "",
  compact = false,
  mmtHero = false,
}: SearchWidgetProps) {
  const navigate = useNavigate();
  const [city, setCity] = useState(initialCity);
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [rooms, setRooms] = useState(initialRooms);
  const [adults, setAdults] = useState(initialAdults);
  const [children, setChildren] = useState(initialChildren);
  const [guestsOpen, setGuestsOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (city.trim()) params.set("q", city.trim());
    if (initialPropertyType) params.set("propertyType", initialPropertyType);
    if (checkIn) params.set("checkIn", checkIn);
    if (checkOut) params.set("checkOut", checkOut);
    params.set("rooms", String(rooms));
    params.set("adults", String(adults));
    params.set("children", String(children));
    navigate(`/hotels?${params.toString()}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`relative bg-white rounded-2xl shadow-[0_14px_40px_rgba(0,0,0,0.16)] border border-slate-200 ${
        mmtHero ? "pt-10 pb-10 px-5 sm:px-7" : compact ? "p-3" : "p-4"
      }`}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 rounded-xl border border-slate-200 overflow-visible bg-white">
        <div className="sm:col-span-2 lg:col-span-5 px-4 py-3 border-b lg:border-b-0 lg:border-r border-slate-200 hover:bg-blue-50/40 transition rounded-t-xl lg:rounded-tr-none lg:rounded-l-xl">
          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            City, Property Name Or Location
          </label>
          <div className="flex items-center mt-1">
            <MapPin className="w-5 h-5 text-[#008cff] shrink-0 mr-2" weight="duotone" />
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Goa, Jaipur, Dubai, Bali..."
              className="w-full text-lg font-extrabold text-slate-900 placeholder:text-slate-400 placeholder:font-semibold focus:outline-none bg-transparent"
            />
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5 truncate">
            {initialPropertyType ? `${initialPropertyType}s · ` : ""}
            {city.trim() ? `Searching in ${city.trim()}` : "India & International"}
          </p>
        </div>

        <div className="px-4 py-3 sm:border-r lg:border-t-0 border-slate-200 hover:bg-blue-50/40 transition lg:col-span-2">
          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Check-In
          </label>
          <input
            type="date"
            value={checkIn}
            min={getDefaultDate(0)}
            onChange={(e) => setCheckIn(e.target.value)}
            className="w-full text-sm font-extrabold text-slate-900 focus:outline-none bg-transparent mt-1.5"
          />
        </div>

        <div className="px-4 py-3 border-t sm:border-t-0 lg:border-r border-slate-200 hover:bg-blue-50/40 transition lg:col-span-2">
          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Check-Out
          </label>
          <input
            type="date"
            value={checkOut}
            min={checkIn}
            onChange={(e) => setCheckOut(e.target.value)}
            className="w-full text-sm font-extrabold text-slate-900 focus:outline-none bg-transparent mt-1.5"
          />
        </div>

        <div className="sm:col-span-2 lg:col-span-3 px-4 py-3 border-t lg:border-t-0 relative hover:bg-blue-50/40 transition rounded-b-xl lg:rounded-bl-none lg:rounded-r-xl">
          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Rooms & Guests
          </label>
          <button
            type="button"
            onClick={() => setGuestsOpen((o) => !o)}
            className="w-full flex items-center justify-between mt-1 text-left"
          >
            <div>
              <span className="text-lg font-extrabold text-slate-900">{rooms}</span>
              <span className="text-xs font-semibold text-slate-600 ml-1">
                {rooms === 1 ? "Room" : "Rooms"}
              </span>
              <span className="text-lg font-extrabold text-slate-900 ml-2">{adults + children}</span>
              <span className="text-xs font-semibold text-slate-600 ml-1">Guests</span>
            </div>
            <ChevronDown className="w-4 h-4 text-[#008cff]" />
          </button>
          <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-[#008cff]" weight="duotone" /> {adults} Adults{children > 0 ? `, ${children} Children` : ""}
          </p>

          {guestsOpen && (
            <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-xl shadow-2xl border border-slate-200 p-4 z-50 space-y-3">
              {[
                { label: "Rooms", value: rooms, set: setRooms, min: 1, max: 8 },
                { label: "Adults", value: adults, set: setAdults, min: 1, max: 16 },
                { label: "Children", value: children, set: setChildren, min: 0, max: 10 },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700">{row.label}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => row.set(Math.max(row.min, row.value - 1))}
                      className="w-7 h-7 rounded-md border border-slate-300 flex items-center justify-center text-sm font-bold hover:bg-slate-100"
                    >
                      -
                    </button>
                    <span className="w-5 text-center text-sm font-semibold">{row.value}</span>
                    <button
                      type="button"
                      onClick={() => row.set(Math.min(row.max, row.value + 1))}
                      className="w-7 h-7 rounded-md border border-slate-300 flex items-center justify-center text-sm font-bold hover:bg-slate-100"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setGuestsOpen(false)}
                className="w-full py-1.5 text-xs font-bold text-[#008cff] bg-blue-50 rounded-lg"
              >
                APPLY
              </button>
            </div>
          )}
        </div>
      </div>

      {mmtHero ? (
        <button
          type="submit"
          className="absolute -bottom-5 left-1/2 -translate-x-1/2 px-14 py-3 rounded-full bg-gradient-to-r from-[#53b2fe] to-[#065af3] hover:opacity-95 text-white font-extrabold text-base uppercase tracking-wider shadow-[0_8px_20px_rgba(6,90,243,0.4)] transition"
        >
          SEARCH
        </button>
      ) : (
        <div className="mt-3 flex justify-end">
          <button
            type="submit"
            className="px-8 py-2.5 rounded-full bg-gradient-to-r from-[#53b2fe] to-[#065af3] text-white font-bold text-sm uppercase tracking-wide shadow"
          >
            Search Hotels
          </button>
        </div>
      )}
    </form>
  );
}
