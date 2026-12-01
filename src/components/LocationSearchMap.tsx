import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Loader2, MapPin, Search } from 'lucide-react';

export interface PickedPlace {
  nombre: string;
  lat: number;
  lng: number;
}

export interface MapMarker {
  lat: number;
  lng: number;
  kind: 'destino' | 'salida' | 'candidato';
  label?: string;
  title?: string;
}

interface SearchResult extends PickedPlace {
  detalle: string;
}

interface LocationSearchMapProps {
  idPrefix: string;
  markers: MapMarker[];
  onPick: (place: PickedPlace) => void;
  searchPlaceholder?: string;
  /** Une los marcadores de salida (y el destino) con una línea, en orden. */
  showRoute?: boolean;
  heightClass?: string;
}

const GUATEMALA_CENTER: [number, number] = [15.5, -90.25];
const NOMINATIM = 'https://nominatim.openstreetmap.org';

const PIN_STYLES: Record<MapMarker['kind'], string> = {
  destino: 'background:#0F291E;',
  salida: 'background:#EA580C;',
  candidato: 'background:#fff;color:#0F291E;border:2px dashed #EA580C;',
};

function shortName(item: {
  name?: string;
  display_name?: string;
  address?: Record<string, string>;
}): string {
  const fromName = (item.name || '').trim();
  const parts = (item.display_name || '').split(',').map((p) => p.trim()).filter(Boolean);
  const head = fromName || parts[0] || 'Ubicación seleccionada';
  const town =
    item.address?.city ||
    item.address?.town ||
    item.address?.village ||
    item.address?.municipality ||
    item.address?.state ||
    '';
  return town && town !== head ? `${head}, ${town}` : head;
}

async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const res = await fetch(
      `${NOMINATIM}/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=16&addressdetails=1&accept-language=es`,
    );
    if (!res.ok) throw new Error('reverse failed');
    const data = await res.json();
    return shortName(data);
  } catch {
    return `Punto en el mapa (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
  }
}

export const LocationSearchMap: React.FC<LocationSearchMapProps> = ({
  idPrefix,
  markers,
  onPick,
  searchPlaceholder = 'Buscá un lugar, pueblo o dirección…',
  showRoute = false,
  heightClass = 'h-56',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState('');

  // Crear el mapa una sola vez
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: GUATEMALA_CENTER,
      zoom: 7,
      scrollWheelZoom: false,
    });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 18,
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    map.on('click', async (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      setMessage('Buscando el nombre del lugar…');
      const nombre = await reverseGeocode(lat, lng);
      setMessage('');
      onPickRef.current({ nombre, lat, lng });
    });
    mapRef.current = map;
    // El modal puede animarse al abrir: recalcular tamaño
    const t = window.setTimeout(() => map.invalidateSize(), 200);
    return () => {
      window.clearTimeout(t);
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  // Pintar marcadores
  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    markers.forEach((m) => {
      const size = m.kind === 'candidato' ? 26 : 28;
      L.marker([m.lat, m.lng], {
        icon: L.divIcon({
          className: '',
          html: `<span style="${PIN_STYLES[m.kind]}width:${size}px;height:${size}px;border-radius:50%;display:grid;place-items:center;font:700 12px system-ui,sans-serif;color:${m.kind === 'candidato' ? '#0F291E' : '#fff'};box-shadow:0 0 0 3px #fff,0 4px 12px rgba(15,23,42,.35);">${m.label || ''}</span>`,
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
        }),
        title: m.title,
      })
        .bindTooltip(m.title || '', { direction: 'top', offset: [0, -14] })
        .addTo(layer);
    });

    if (showRoute) {
      const ordered = [
        ...markers.filter((m) => m.kind === 'salida'),
        ...markers.filter((m) => m.kind === 'destino'),
      ];
      if (ordered.length > 1) {
        L.polyline(
          ordered.map((m) => [m.lat, m.lng] as [number, number]),
          { color: '#0F291E', weight: 3, opacity: 0.5, dashArray: '6 8' },
        ).addTo(layer);
      }
    }

    if (markers.length === 1) {
      map.setView([markers[0].lat, markers[0].lng], Math.max(map.getZoom(), 12));
    } else if (markers.length > 1) {
      map.fitBounds(
        L.latLngBounds(markers.map((m) => [m.lat, m.lng] as [number, number])),
        { padding: [30, 30], maxZoom: 14 },
      );
    }
  }, [markers, showRoute]);

  const runSearch = async () => {
    const q = query.trim();
    if (q.length < 3) {
      setMessage('Escribí al menos 3 letras para buscar.');
      return;
    }
    setSearching(true);
    setMessage('');
    try {
      const res = await fetch(
        `${NOMINATIM}/search?format=jsonv2&addressdetails=1&limit=6&countrycodes=gt&accept-language=es&q=${encodeURIComponent(q)}`,
      );
      if (!res.ok) throw new Error('search failed');
      const data: Array<{
        lat: string;
        lon: string;
        name?: string;
        display_name?: string;
        address?: Record<string, string>;
      }> = await res.json();
      const mapped = data.map((d) => ({
        nombre: shortName(d),
        detalle: d.display_name || '',
        lat: Number(d.lat),
        lng: Number(d.lon),
      }));
      setResults(mapped);
      if (mapped.length === 0) {
        setMessage('No encontramos ese lugar. Probá con otro nombre o marcalo en el mapa.');
      }
    } catch {
      setMessage('No se pudo buscar ahora. Podés marcar el punto directamente en el mapa.');
    } finally {
      setSearching(false);
    }
  };

  const useMyLocation = () => {
    if (!('geolocation' in navigator)) {
      setMessage('Tu navegador no permite compartir la ubicación.');
      return;
    }
    setLocating(true);
    setMessage('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        const nombre = await reverseGeocode(lat, lng);
        setLocating(false);
        onPick({ nombre, lat, lng });
      },
      () => {
        setLocating(false);
        setMessage('No pudimos obtener tu ubicación. Revisá los permisos del navegador.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1 min-w-0">
          <Search
            className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id={`${idPrefix}-search`}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                runSearch();
              }
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#0F291E]"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={runSearch}
            disabled={searching}
            className="inline-flex items-center justify-center gap-1.5 px-3 h-10 rounded-lg bg-[#0F291E] text-white text-xs font-semibold hover:bg-[#1a3d2e] disabled:opacity-60 flex-1 sm:flex-none"
          >
            {searching ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            Buscar
          </button>
          <button
            type="button"
            onClick={useMyLocation}
            disabled={locating}
            className="inline-flex items-center justify-center gap-1.5 px-3 h-10 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F291E] hover:bg-[#F1F5F9] disabled:opacity-60 flex-1 sm:flex-none"
          >
            {locating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            Mi ubicación
          </button>
        </div>
      </div>

      {results.length > 0 && (
        <ul className="rounded-lg border border-[#E5E3DC] bg-white divide-y divide-[#F0EFEA] max-h-44 overflow-y-auto">
          {results.map((r, idx) => (
            <li key={`${r.lat}-${r.lng}-${idx}`}>
              <button
                type="button"
                onClick={() => {
                  onPick({ nombre: r.nombre, lat: r.lat, lng: r.lng });
                  setResults([]);
                  setQuery('');
                }}
                className="w-full text-left px-3 py-2 hover:bg-[#FAF9F6] flex items-start gap-2"
              >
                <MapPin className="w-3.5 h-3.5 mt-0.5 text-[#EA580C] shrink-0" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-[#0F291E] truncate">
                    {r.nombre}
                  </span>
                  <span className="block text-[11px] text-[#64748B] truncate">{r.detalle}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div
        ref={containerRef}
        className={`${heightClass} w-full rounded-xl overflow-hidden border border-[#E5E3DC] z-0`}
        aria-label="Mapa: tocá para marcar un punto"
      />
      <p className="text-[11px] text-[#64748B]">
        {message || 'Buscalo por nombre, usá tu ubicación o tocá el mapa para marcar el punto exacto.'}
      </p>
    </div>
  );
};
