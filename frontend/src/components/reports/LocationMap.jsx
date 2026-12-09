import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [17.4449, 78.3498];

const PIN_ICON = L.divIcon({
  className: 'lostlink-map-pin',
  html: '<div style="width:18px;height:18px;border-radius:9999px;background:#1D4ED8;border:3px solid #FFFFFF;box-shadow:0 2px 8px rgba(15,23,42,0.35);"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

export default function LocationMap({ lat, lng, onSelect }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialLat = lat ? Number(lat) : DEFAULT_CENTER[0];
    const initialLng = lng ? Number(lng) : DEFAULT_CENTER[1];
    const map = L.map(containerRef.current, {
      center: [initialLat, initialLng],
      zoom: 15,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    if (lat && lng) {
      markerRef.current = L.marker([initialLat, initialLng], { icon: PIN_ICON }).addTo(map);
    }

    if (onSelect) {
      map.on('click', (e) => {
        onSelect(e.latlng.lat.toFixed(6), e.latlng.lng.toFixed(6));
      });
    }

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (lat === '' || lng === '' || lat == null || lng == null) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }
    const parsedLat = Number(lat);
    const parsedLng = Number(lng);
    if (Number.isNaN(parsedLat) || Number.isNaN(parsedLng)) return;

    if (markerRef.current) {
      markerRef.current.setLatLng([parsedLat, parsedLng]);
    } else {
      markerRef.current = L.marker([parsedLat, parsedLng], { icon: PIN_ICON }).addTo(map);
    }
    map.panTo([parsedLat, parsedLng]);
  }, [lat, lng]);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div ref={containerRef} className="z-10 h-52 w-full" />
      <p className="border-t border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-500">
        Click anywhere on the OpenStreetMap preview to set optional coordinates (never exposed in public browse listings).
      </p>
    </div>
  );
}
