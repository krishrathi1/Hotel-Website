import { useEffect, useRef } from "react";
import L from "leaflet";

interface HotelMapProps {
  latitude: number;
  longitude: number;
  name: string;
  address: string;
}

export function HotelMap({ latitude, longitude, name, address }: HotelMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const map = L.map(containerRef.current).setView([latitude, longitude], 13);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    const marker = L.circleMarker([latitude, longitude], {
      radius: 10,
      fillColor: "#4338ca",
      color: "#ffffff",
      weight: 3,
      opacity: 1,
      fillOpacity: 0.9,
    }).addTo(map);

    marker.bindPopup(`<strong>${name}</strong><br/>${address}`).openPopup();

    return () => {
      map.remove();
    };
  }, [latitude, longitude, name, address]);

  return (
    <div
      ref={containerRef}
      className="w-full h-72 rounded-2xl overflow-hidden border border-slate-200 z-10"
    />
  );
}
