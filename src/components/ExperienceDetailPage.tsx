import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type {
  ElementType,
  Experience,
  Host,
  NuevaReserva,
  NuevoInteres,
  ReservaPublica,
  TipoReserva,
} from '../types/cms';
import {
  experienceHasElement,
  formatExplorers,
  formatGTQ,
  getTiposOfrecidos,
  resolveExperienceHosts,
  TIPOS_RESERVA,
} from '../utils/cmsLogic';
import {
  buildExperienceDetailViewModel,
  buildRecorrido,
  precioReserva,
  ELEMENT_PROTOCOLS,
  generateUpcomingDates,
  PICKUP_POINTS,
  SAMPLE_REVIEWS,
} from '../utils/experienceDetails';
import { HostSellos } from './HostSellos';
import { InterestModal } from './InterestModal';
import { HostNameLinks } from './HostNameLinks';
import { NavActions } from './NavActions';
import { ResilientImage } from './ResilientImage';
import { SocialLinksRow } from './SocialLinksRow';
import { CheckoutModal } from './CheckoutModal';
import '../styles/publicSite.css';

interface ExperienceDetailPageProps {
  experience: Experience | null;
  allExperiences: Experience[];
  hosts: Host[];
  isAuthenticatedCms: boolean;
  onNavigateHome: (searchQuery?: string) => void;
  onSelectExperience: (exp: Experience) => void;
  onSelectHost?: (host: Host) => void;
  onFindBooking?: (codigo?: string) => void;
  onRequestAdminAccess: () => void;
  onReservationConfirmed: (nueva: NuevaReserva) => Promise<ReservaPublica>;
  onInterest?: (nuevo: NuevoInteres) => Promise<void>;
}

const DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const ELEMENT_ICON_SVG: Record<ElementType, React.ReactNode> = {
  Fuego: (
    <svg viewBox="0 0 24 24">
      <path d="M2.5 21 9 10h6l6.5 11z" />
      <path d="M12 8.2c-1.9-1.2-2.2-3.3-.6-5.7.4 1.8 1.7 2.3 2.3 3.5.6 1.2-.1 2.2-1.7 2.2z" />
      <path d="M9 10l1.6 2.4 1.4-1.4 1.4 1.4L15 10" />
    </svg>
  ),
  Aire: (
    <svg viewBox="0 0 24 24">
      <path d="M3 8.5h10.5a3 3 0 1 0-3-3" />
      <path d="M3 12.5h15a3 3 0 1 1-3 3" />
      <path d="M3 16.5h7" />
    </svg>
  ),
  Agua: (
    <svg viewBox="0 0 24 24">
      <path d="M2 7.5c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0" />
      <path d="M2 12.5c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0" />
      <path d="M2 17.5c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0" />
    </svg>
  ),
  Tierra: (
    <svg viewBox="0 0 24 24">
      <path d="M2 20 8.5 10l4 5.5L15.5 12 22 20z" />
      <path d="M12 4c3 0 5 2 5 5-3 0-5-2-5-5z" />
      <path d="M12 4c-.3 2.5.4 4.2 2 5.5" />
    </svg>
  ),
  Espíritu: (
    <svg viewBox="0 0 24 24">
      <path d="M12 2.5c.6 4.4 2.3 6.1 6.7 6.7-4.4.6-6.1 2.3-6.7 6.7-.6-4.4-2.3-6.1-6.7-6.7 4.4-.6 6.1-2.3 6.7-6.7z" />
      <path d="M18.5 15.5a7.5 7.5 0 0 1-12.6 4.2" />
      <circle cx="19.5" cy="19" r=".6" />
    </svg>
  ),
};

export const ExperienceDetailPage: React.FC<ExperienceDetailPageProps> = ({
  experience,
  allExperiences,
  hosts,
  isAuthenticatedCms,
  onNavigateHome,
  onSelectExperience,
  onSelectHost,
  onFindBooking,
  onRequestAdminAccess,
  onReservationConfirmed,
  onInterest,
}) => {
  const [navSearch, setNavSearch] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [photoIndex, setPhotoIndex] = useState(1);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [mobileBoxOpen, setMobileBoxOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [favs, setFavs] = useState<string[]>(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('invita-favs') || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const galPistaRef = useRef<HTMLDivElement | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const mapLayerRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef<Record<string, L.Marker>>({});
  const toastTimerRef = useRef<number | null>(null);

  const activeExperience = experience || allExperiences[0] || null;

  const detailModel = useMemo(
    () => (activeExperience ? buildExperienceDetailViewModel(activeExperience) : null),
    [activeExperience],
  );

  const upcomingDates = useMemo(
    () => (activeExperience ? generateUpcomingDates(activeExperience) : []),
    [activeExperience],
  );

  const availableTimeSlots = useMemo(() => {
    if (!activeExperience) return [];
    if (activeExperience.esMenorAUnDia === false) return [];
    return Array.isArray(activeExperience.horariosDisponibles)
      ? activeExperience.horariosDisponibles.filter((h) => h.trim().length > 0)
      : [];
  }, [activeExperience]);

  const [selectedModalityId, setSelectedModalityId] = useState('');
  const [selectedPickupId, setSelectedPickupId] = useState('');
  const [selectedDateIdx, setSelectedDateIdx] = useState(0);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState('');
  const [personas, setPersonas] = useState(2);
  const [selectedTipo, setSelectedTipo] = useState<TipoReserva | ''>('');
  const [interestOpen, setInterestOpen] = useState(false);

  // Sync defaults when experience changes
  useEffect(() => {
    if (!detailModel) return;
    const firstMode = detailModel.modalidades[0];
    setSelectedModalityId(firstMode?.id || '');
    const firstPointKey = firstMode ? Object.keys(firstMode.precios)[0] : '';
    setSelectedPickupId(firstPointKey || detailModel.puntos[0]?.id || '');
    setSelectedDateIdx(0);
    setSelectedTipo('');
    setInterestOpen(false);
    setSelectedTimeSlot(availableTimeSlots[0] || '');
    const initialSpots = upcomingDates[0]?.libres ?? 2;
    setPersonas(Math.min(2, Math.max(1, initialSpots || 1)));
    setPhotoIndex(1);
    setLightboxOpen(false);
    setMobileBoxOpen(false);
    setCheckoutOpen(false);
  }, [activeExperience?.id]);

  const activeTimeSlot = useMemo(() => {
    if (availableTimeSlots.length === 0) return '';
    return availableTimeSlots.includes(selectedTimeSlot)
      ? selectedTimeSlot
      : availableTimeSlots[0];
  }, [availableTimeSlots, selectedTimeSlot]);

  const activeModality = useMemo(() => {
    if (!detailModel) return null;
    return (
      detailModel.modalidades.find((m) => m.id === selectedModalityId) ||
      detailModel.modalidades[0] ||
      null
    );
  }, [detailModel, selectedModalityId]);

  const activePickupPoints = useMemo(() => {
    if (!detailModel || !activeModality) return [];
    const keys = Object.keys(activeModality.precios);
    const pointsMap = new Map(detailModel.puntos.map((p) => [p.id, p]));
    return keys
      .map((k) => pointsMap.get(k) || PICKUP_POINTS[k])
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, [detailModel, activeModality]);

  const recorrido = useMemo(() => {
    if (!detailModel || !activeModality) return null;
    const itinerary =
      detailModel.itinerarios[activeModality.id] ||
      Object.values(detailModel.itinerarios)[0] ||
      [];
    return buildRecorrido({
      itinerary,
      pickups: activePickupPoints,
      destino: detailModel.destinoCoord,
      paradas: detailModel.paradas,
    });
  }, [detailModel, activeModality, activePickupPoints]);

  const activePickup = useMemo(() => {
    if (!activeModality) return activePickupPoints[0] || null;
    return (
      activePickupPoints.find((p) => p.id === selectedPickupId) ||
      activePickupPoints[0] ||
      null
    );
  }, [activePickupPoints, activeModality, selectedPickupId]);

  useEffect(() => {
    if (activePickup && activePickup.id !== selectedPickupId) {
      setSelectedPickupId(activePickup.id);
    }
  }, [activePickup, selectedPickupId]);

  const selectedDate = upcomingDates[selectedDateIdx] || upcomingDates[0];
  const tiposOfrecidos = activeExperience ? getTiposOfrecidos(activeExperience) : [];
  const activeTipo: TipoReserva =
    (tiposOfrecidos.find((t) => t.tipo === selectedTipo) || tiposOfrecidos[0])?.tipo || 'publico';
  const cuposTotalesExp = Math.max(1, Number(activeExperience?.cuposTotales) || 1);
  // Grupo privado / individual: la fecha tiene que estar completamente libre
  const availableSpots = !selectedDate
    ? 0
    : activeTipo === 'publico'
      ? selectedDate.libres
      : selectedDate.libres >= cuposTotalesExp
        ? activeTipo === 'individual'
          ? 1
          : cuposTotalesExp
        : 0;

  useEffect(() => {
    if (checkoutOpen) return;
    if (availableSpots > 0 && personas > availableSpots) {
      setPersonas(availableSpots);
    } else if (availableSpots === 0) {
      setPersonas(1);
    }
  }, [availableSpots, personas, checkoutOpen]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(''), 2600);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Initialize & update Leaflet map
  useEffect(() => {
    if (!mapContainerRef.current || !detailModel || !activeModality) return;

    if (!mapInstanceRef.current) {
      mapInstanceRef.current = L.map(mapContainerRef.current, {
        scrollWheelZoom: false,
        zoomControl: true,
        attributionControl: true,
      });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 18,
      }).addTo(mapInstanceRef.current);
    }

    const map = mapInstanceRef.current;
    if (mapLayerRef.current) {
      mapLayerRef.current.remove();
    }
    const layer = L.layerGroup().addTo(map);
    mapLayerRef.current = layer;
    markersRef.current = {};

    const createPinIcon = (cls: string, txt = '') =>
      L.divIcon({
        className: '',
        html: `<span class="pin ${cls}">${txt}</span>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });

    if (!recorrido) return;

    // Línea del recorrido en el orden del itinerario
    const routeCoords: Array<[number, number]> = [];
    for (const dia of recorrido.dias) {
      for (const stop of dia.paradas) {
        const prev = routeCoords[routeCoords.length - 1];
        if (!prev || prev[0] !== stop.lat || prev[1] !== stop.lng) {
          routeCoords.push([stop.lat, stop.lng]);
        }
      }
    }
    if (routeCoords.length > 1) {
      L.polyline(routeCoords, {
        color: '#0F172A',
        weight: 3,
        opacity: 0.55,
        dashArray: '6 8',
      }).addTo(layer);
    }

    const allStops = recorrido.dias.flatMap((d) => d.paradas);
    recorrido.markers.forEach((m) => {
      const cls =
        m.tipo === 'salida' ? 'pin-salida' : m.tipo === 'destino' ? 'pin-destino' : 'pin-parada';
      const horas = allStops
        .filter((st) => st.markerKey === m.key)
        .map((st) => `${st.hora} · ${st.nombre}`);
      const tipoLabel =
        m.tipo === 'salida' ? `${detailModel.datos.recogida ? 'Recogida' : 'Encuentro'} ${m.label}` : m.tipo === 'destino' ? 'Destino' : 'Parada';
      const escape = (t: string) =>
        t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] || c);
      const marker = L.marker([m.lat, m.lng], {
        icon: createPinIcon(cls, m.label),
        zIndexOffset: m.tipo === 'parada' ? 0 : 500,
      })
        .bindPopup(
          `<b>${escape(m.nombre)}</b><br/><small>${tipoLabel}</small>` +
            (horas.length > 0 ? `<br/>${horas.slice(0, 4).map(escape).join('<br/>')}` : ''),
        )
        .addTo(layer);
      markersRef.current[m.key] = marker;
      if (m.key.startsWith('salida:')) markersRef.current[m.key.slice(7)] = marker;
    });

    const boundsCoords: Array<[number, number]> = recorrido.markers.map((m) => [m.lat, m.lng]);
    if (boundsCoords.length > 0) {
      map.fitBounds(L.latLngBounds(boundsCoords), { padding: [36, 36], maxZoom: 14 });
    }
  }, [detailModel, activeModality, recorrido]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  if (!activeExperience || !detailModel || !activeModality || !activePickup) {
    return (
      <div className="invita-public pagina-detalle">
        <div className="contenedor py-20 text-center space-y-4">
          <h1 className="text-2xl font-extrabold">Experiencia no encontrada</h1>
          <p className="text-[#64748B]">
            No encontramos esta experiencia en el catálogo actual.
          </p>
          <button
            type="button"
            className="btn btn-naranja"
            onClick={() => onNavigateHome()}
          >
            Volver al inicio
          </button>
        </div>
      </div>
    );
  }

  const puntoLabel = detailModel.datos.recogida ? 'Punto de recogida' : 'Punto de encuentro';
  const confirmedHosts = resolveExperienceHosts(activeExperience, hosts);
  const guideLanguages = Array.from(
    new Set(confirmedHosts.flatMap((h) => (Array.isArray(h.idiomas) ? h.idiomas : []))),
  ).join(', ');
  const elMeta =
    ELEMENT_PROTOCOLS[activeExperience.elemento] || ELEMENT_PROTOCOLS.Fuego;
  const leadHost = confirmedHosts[0];
  const ratingVal = activeExperience.rating ?? leadHost?.rating ?? 4.9;
  const reviewsCount = activeExperience.resenas ?? 124;
  const isFav = favs.includes(activeExperience.id);

  const minExperiencePrice = Math.min(
    ...tiposOfrecidos.flatMap((t) =>
      detailModel.modalidades.flatMap((m) =>
        Object.keys(m.precios).map((pid) => precioReserva(activeExperience, m, pid, t.tipo)),
      ),
    ),
  );
  const currentUnitPrice = precioReserva(activeExperience, activeModality, activePickup.id, activeTipo);
  const hasDates = upcomingDates.length > 0;
  const totalPersonas = activeTipo === 'individual' ? 1 : personas;
  const totalPrice = currentUnitPrice * totalPersonas;


  const relatedExperiences = allExperiences
    .filter((o) => o.id !== activeExperience.id)
    .sort(
      (a, b) =>
        Number(experienceHasElement(b, activeExperience.elemento)) -
        Number(experienceHasElement(a, activeExperience.elemento)),
    )
    .slice(0, 4);

  const toggleFav = () => {
    setFavs((prev) => {
      const on = !prev.includes(activeExperience.id);
      const next = on
        ? [...prev, activeExperience.id]
        : prev.filter((v) => v !== activeExperience.id);
      try {
        localStorage.setItem('invita-favs', JSON.stringify(next));
      } catch {
        // ignore storage failures
      }
      showToast(on ? 'Guardada en tus favoritos' : 'Quitada de favoritos');
      return next;
    });
  };

  const focusMapPoint = (pointId: string) => {
    const marker = markersRef.current[pointId];
    if (!mapInstanceRef.current || !marker) return;
    mapContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    mapInstanceRef.current.setView(marker.getLatLng(), 13);
    marker.openPopup();
  };

  return (
    <div
      className="invita-public pagina-detalle"
      style={{ '--el': elMeta.color } as React.CSSProperties}
    >
      {/* ============ HEADER ============ */}
      <header className="nav solida" id="nav">
        <div className="nav-fila">
          <a
            href="/"
            className="logo"
            aria-label="INVITÁ, inicio"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
          >
            INVIT
            <span className="logo-a">
              A<i className="tilde" />
            </span>
          </a>

          <form
            className="nav-buscar visible"
            role="search"
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault();
              onNavigateHome(navSearch);
            }}
          >
            <input
              type="search"
              value={navSearch}
              onChange={(e) => setNavSearch(e.target.value)}
              placeholder="Buscá una experiencia, lugar o actividad"
              aria-label="Buscar experiencias"
            />
            <button type="submit" className="btn btn-naranja btn-sm">
              Buscar
            </button>
          </form>

          <NavActions
            onFindBooking={() => onFindBooking?.()}
            onLogin={() => onRequestAdminAccess()}
            isAuthenticated={isAuthenticatedCms}
          />
        </div>
      </header>

      {/* ============ MAIN ============ */}
      <main className="contenedor det" id="det">
        <nav className="migas" aria-label="Ruta de navegación">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
          >
            Inicio
          </a>
          <span>›</span>
          <a
            href={`/?q=${encodeURIComponent(elMeta.label)}`}
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome(elMeta.label);
            }}
          >
            {elMeta.label}
          </a>
          <span>›</span>
          <span>{activeExperience.titulo}</span>
        </nav>

        <header className="det-cabeza">
          <div className="det-els">
            <span style={{ '--c': elMeta.color } as React.CSSProperties}>
              {ELEMENT_ICON_SVG[activeExperience.elemento]}
              {elMeta.label}
            </span>
          </div>
          <h1 id="detTitulo">{activeExperience.titulo}</h1>
          <div className="det-meta">
            <span className="det-rating">
              <i>★</i> <b>{ratingVal.toFixed(1)}</b>{' '}
              <a href="#resenas">{reviewsCount} reseñas</a>
            </span>
            <span>·</span>
            <span>{activeExperience.lugar || activeExperience.destino}</span>
            <span>·</span>
            <span>
              con <HostNameLinks hosts={confirmedHosts} bold />{' '}
              {leadHost && <HostSellos host={leadHost} />}
            </span>
          </div>
        </header>

        {/* Galería */}
        <section className="galeria" aria-label="Fotos">
          <div
            className="gal-pista"
            data-fotos={Math.min(5, detailModel.galeria.length)}
            ref={galPistaRef}
            onScroll={() => {
              const el = galPistaRef.current;
              if (!el || !el.clientWidth) return;
              setPhotoIndex(Math.round(el.scrollLeft / el.clientWidth) + 1);
            }}
          >
            {detailModel.galeria.map((fotoUrl, i) => (
              <figure
                key={`${fotoUrl}-${i}`}
                className={i < 5 ? `gal-${i}` : 'gal-extra'}
                onClick={() => setLightboxOpen(true)}
              >
                <ResilientImage
                  src={fotoUrl}
                  alt={`Foto ${i + 1} de ${activeExperience.titulo}`}
                />
              </figure>
            ))}
          </div>
          {detailModel.galeria.length > 1 && (
            <button
              type="button"
              className="gal-ver-todas"
              onClick={() => setLightboxOpen(true)}
            >
              Ver las {detailModel.galeria.length} fotos
            </button>
          )}
          <span className="gal-contador">
            {photoIndex} / {detailModel.galeria.length}
          </span>
          <button
            type="button"
            className={`gal-fav${isFav ? ' on' : ''}`}
            onClick={toggleFav}
            aria-label="Guardar en favoritos"
          >
            <svg viewBox="0 0 24 24">
              <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
            </svg>
          </button>
        </section>

        {lightboxOpen && (
          <div
            className="gal-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={`Galería de ${activeExperience.titulo}`}
            onClick={() => setLightboxOpen(false)}
          >
            <div
              className="gal-lightbox-card"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="gal-lightbox-head">
                <span>
                  {activeExperience.titulo} · {detailModel.galeria.length}{' '}
                  {detailModel.galeria.length === 1 ? 'foto' : 'fotos'}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setLightboxOpen(false)}
                >
                  Cerrar
                </button>
              </div>
              <div className="gal-lightbox-grid">
                {detailModel.galeria.map((fotoUrl, i) => (
                  <figure key={`lb-${fotoUrl}-${i}`}>
                    <ResilientImage
                      src={fotoUrl}
                      alt={`Foto ${i + 1} de ${activeExperience.titulo}`}
                    />
                  </figure>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="det-grid">
          <div className="det-main">
            {/* Datos rápidos */}
            <ul className="datos">
              <li>
                <svg viewBox="0 0 24 24">
                  <path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" />
                </svg>
                <div>
                  <b>Cancelación</b>
                  <span>{detailModel.datos.cancelacion}</span>
                </div>
              </li>
              <li>
                <svg viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="8.5" />
                  <path d="M12 7.5V12l3 2" />
                </svg>
                <div>
                  <b>Duración</b>
                  <span>{detailModel.datos.duracion}</span>
                </div>
              </li>
              <li>
                <svg viewBox="0 0 24 24">
                  <path d="M4 6h10M9 4v2c0 4-2 7-5 8M6.5 10c1 2 3 3.5 6 4.5" />
                  <path d="m13 20 4-9 4 9M14.5 17h5" />
                </svg>
                <div>
                  <b>Idiomas del anfitrión</b>
                  <span>{guideLanguages || detailModel.datos.idiomas}</span>
                </div>
              </li>
              <li>
                <svg viewBox="0 0 24 24">
                  <path d="M3 17h2l3-7 4 9 3-6 2 4h4" />
                </svg>
                <div>
                  <b>Exigencia</b>
                  <span>
                    {Number(detailModel.datos.exigencia).toLocaleString('es-GT', {
                      maximumFractionDigits: 1,
                    })}
                    /10 · {detailModel.datos.caminata}
                  </span>
                </div>
              </li>
              <li>
                <svg viewBox="0 0 24 24">
                  <circle cx="9" cy="8" r="3" />
                  <path d="M3.5 19c.7-3 2.8-4.5 5.5-4.5s4.8 1.5 5.5 4.5" />
                  <circle cx="17" cy="9" r="2.3" />
                  <path d="M16.5 14c2.2.2 3.6 1.5 4 4" />
                </svg>
                <div>
                  <b>Grupo</b>
                  <span>{detailModel.datos.grupo}</span>
                </div>
              </li>
              <li>
                <svg viewBox="0 0 24 24">
                  <rect x="3" y="7" width="18" height="10" rx="2" />
                  <path d="M7 17v2M17 17v2M3 12h18" />
                </svg>
                <div>
                  <b>{detailModel.datos.recogida ? 'Transporte' : 'Punto de encuentro'}</b>
                  <span>
                    {detailModel.datos.recogida
                      ? 'Te recogemos en el punto que elijas'
                      : 'Nos encontramos directamente en el lugar'}
                  </span>
                </div>
              </li>
              <li>
                <svg viewBox="0 0 24 24">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M5 20c1.2-3.6 4-5.5 7-5.5s5.8 1.9 7 5.5" />
                </svg>
                <div>
                  <b>{detailModel.datos.edadTexto ? 'Edades' : 'Edad mínima'}</b>
                  <span>{detailModel.datos.edadTexto || `${detailModel.datos.edad} años`}</span>
                </div>
              </li>
            </ul>

            <section className="det-sec">
              <h2>Lo más destacado</h2>
              <ul className="lista-check">
                {detailModel.destacados
                  .filter(
                    (item) =>
                      !/verificad/i.test(item) ||
                      confirmedHosts.every((h) => h.estado === 'Activo'),
                  )
                  .map((item, idx) => (
                  <li key={`${item}-${idx}`}>{item}</li>
                ))}
              </ul>
            </section>

            <section className="det-sec">
              <h2>Sobre esta experiencia</h2>
              <p className="det-resumen">{detailModel.resumen}</p>
            </section>

            {detailModel.modalidades.length > 1 && (
              <section className="det-sec" id="secModalidades">
                <h2>Elegí tu modalidad</h2>
                <div className="modos">
                  {detailModel.modalidades.map((m) => {
                    const minModePrice = Math.min(...Object.values(m.precios));
                    const isSelected = m.id === activeModality.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        className={`modo${isSelected ? ' on' : ''}`}
                        onClick={() => setSelectedModalityId(m.id)}
                      >
                        <span className="modo-radio" />
                        <span className="modo-txt">
                          <b>{m.nombre}</b>
                          <small>{m.desc}</small>
                          <small>{m.duracion}</small>
                        </span>
                        <span className="modo-precio">
                          <small>desde</small>
                          <b>{formatGTQ(minModePrice)}</b>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            <section className="det-sec">
              <h2>Itinerario y mapa</h2>
              <div className="itin-grid">
                <div className="rec">
                  {(recorrido?.dias || []).map((dia) => (
                    <section key={dia.dia} className="rec-dia">
                      <h3 className="rec-dia-tit">
                        {(recorrido?.dias.length || 0) > 1 ? `Día ${dia.dia} · ` : ''}
                        {dia.titulo}
                      </h3>
                      <ol className="rec-lista">
                        {dia.paradas.map((stop) => (
                          <li key={stop.key} className={`rec-fila rec-${stop.tipo}`}>
                            <time>{stop.hora}</time>
                            <span
                              className={`pin ${
                                stop.tipo === 'salida'
                                  ? 'pin-salida'
                                  : stop.tipo === 'destino'
                                    ? 'pin-destino'
                                    : 'pin-parada'
                              }`}
                              aria-hidden="true"
                            >
                              {stop.tipo === 'salida'
                                ? stop.numero
                                : stop.tipo === 'destino'
                                  ? '★'
                                  : ''}
                            </span>
                            <div className="rec-info">
                              <b>{stop.nombre}</b>
                              {stop.texto && <p>{stop.texto}</p>}
                            </div>
                            <button
                              type="button"
                              className="rec-mapa"
                              onClick={() => focusMapPoint(stop.markerKey)}
                              aria-label={`Ver ${stop.nombre} en el mapa`}
                              title="Ver en el mapa"
                            >
                              <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M9 4 3 6.5v13.5L9 17.5l6 2.5 6-2.5V4l-6 2.5L9 4z" />
                                <path d="M9 4v13.5M15 6.5V20" />
                              </svg>
                            </button>
                          </li>
                        ))}
                      </ol>
                    </section>
                  ))}
                </div>

                <div className="mapa-caja">
                  <div
                    className="mapa"
                    ref={mapContainerRef}
                    aria-label="Mapa de la experiencia"
                  />
                  <ul className="mapa-leyenda">
                    <li>
                      <i className="ley-salida" />
                      {puntoLabel}
                    </li>
                    <li>
                      <i className="ley-parada" />
                      Parada
                    </li>
                    <li>
                      <i className="ley-destino" />
                      Destino
                    </li>
                  </ul>
                </div>
              </div>
            </section>

            <section className="det-sec">
              <h2>Qué incluye</h2>
              <div className="incluye-grid">
                <ul className="lista-check">
                  {detailModel.incluye.map((item, idx) => (
                    <li key={`${item}-${idx}`}>{item}</li>
                  ))}
                </ul>
                <ul className="lista-x">
                  {detailModel.noIncluye.map((item, idx) => (
                    <li key={`${item}-${idx}`}>{item}</li>
                  ))}
                </ul>
              </div>
            </section>

            <section className="det-sec">
              <h2>Qué llevar</h2>
              <ul className="chips">
                {detailModel.llevar.map((item, idx) => (
                  <li key={`${item}-${idx}`}>{item}</li>
                ))}
              </ul>
            </section>

            <section className="det-sec">
              <h2>Antes de reservar</h2>
              <ul className="lista-info">
                {detailModel.restricciones.map((item, idx) => (
                  <li key={`${item}-${idx}`}>{item}</li>
                ))}
              </ul>
              <div className="protocolo">
                <span
                  className="protocolo-ico"
                  style={{ '--c': elMeta.color } as React.CSSProperties}
                >
                  {ELEMENT_ICON_SVG[activeExperience.elemento]}
                </span>
                <div>
                  <b>Protocolo de seguridad · {elMeta.label}</b>
                  <p>{detailModel.protocolo}</p>
                </div>
              </div>
            </section>

            {/* Equipo anfitrión confirmado */}
            <section className="det-sec">
              <h2>
                {confirmedHosts.length > 1
                  ? `Tu equipo anfitrión (${confirmedHosts.length})`
                  : 'Tu anfitrión'}
              </h2>
              <div className="space-y-4">
                {confirmedHosts.map((host) => (
                  <div key={host.id} className="anfitrion">
                    <div className="anf-top">
                      <a
                        href={`/anfitrion?id=${encodeURIComponent(host.id)}`}
                        className={`anf-avatar${host.tipo === 'Agencia' ? ' anf-avatar-logo' : ''}`}
                        onClick={(e) => {
                          if (!onSelectHost) return;
                          e.preventDefault();
                          onSelectHost(host);
                        }}
                        aria-label={`Ver todas las experiencias de ${host.nombre}`}
                      >
                        <ResilientImage
                          src={host.fotoUrl}
                          alt={host.nombre}
                          variant="avatar"
                          isLogo={host.tipo === 'Agencia'}
                        />
                      </a>
                      <div>
                        <a
                          href={`/anfitrion?id=${encodeURIComponent(host.id)}`}
                          className="anf-nombre"
                          onClick={(e) => {
                            if (!onSelectHost) return;
                            e.preventDefault();
                            onSelectHost(host);
                          }}
                        >
                          <b>{host.nombre}</b>
                        </a>
                        <span>
                          <HostSellos host={host} />
                        </span>
                      </div>
                    </div>
                    <p>{host.biografia}</p>
                    <div className="anf-num">
                      <div>
                        <b>{host.rating.toFixed(1)} ★</b>
                        <small>calificación</small>
                      </div>
                      <div>
                        <b>{formatExplorers(host.exploradoresAtendidos)}</b>
                        <small>personas atendidas</small>
                      </div>
                      <div>
                        <b>
                          {allExperiences.filter((e) =>
                            e.anfitrionesIds.includes(host.id),
                          ).length}
                        </b>
                        <small>experiencias</small>
                      </div>
                    </div>
                    <div className="anf-ver-todas">
                      <a
                        href={`/anfitrion?id=${encodeURIComponent(host.id)}`}
                        onClick={(e) => {
                          if (!onSelectHost) return;
                          e.preventDefault();
                          onSelectHost(host);
                        }}
                      >
                        Ver todas sus experiencias →
                      </a>
                    </div>
                    <SocialLinksRow host={host} className="mt-3" />
                  </div>
                ))}
              </div>
            </section>

            <section className="det-sec" id="resenas">
              <h2>Reseñas</h2>
              <div className="resenas">
                <div className="res-resumen">
                  <b>{ratingVal.toFixed(1)}</b>
                  <span className="estrellas">★★★★★</span>
                  <small>{reviewsCount} reseñas</small>
                  <ul className="res-barras">
                    {[5, 4, 3, 2, 1].map((n, i) => (
                      <li key={n}>
                        <span>{n}</span>
                        <i>
                          <b style={{ width: `${[86, 10, 3, 1, 0][i]}%` }} />
                        </i>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="res-lista">
                  {SAMPLE_REVIEWS.map((r, idx) => (
                    <article key={idx} className="res">
                      <div className="res-top">
                        <span className="res-av">{r.nombre[0]}</span>
                        <div>
                          <b>{r.nombre}</b>
                          <small>{r.fecha}</small>
                        </div>
                        <span className="estrellas">{'★'.repeat(r.nota)}</span>
                      </div>
                      <p>{r.texto}</p>
                    </article>
                  ))}
                  <p className="res-nota">
                    Reseñas de ejemplo: aquí aparecerán las reseñas verificadas de quienes vivieron la experiencia.
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* Caja de reserva */}
          <aside
            className={`caja-reserva${mobileBoxOpen ? ' abierta' : ''}`}
            aria-label="Reservar"
          >
            <div className="cr-cabeza">
              <span className="cr-desde">Desde</span>
              <b className="cr-precio">{formatGTQ(minExperiencePrice)}</b>
              <span className="cr-por">por persona</span>
              <button
                type="button"
                className="cr-cerrar"
                aria-label="Cerrar"
                onClick={() => setMobileBoxOpen(false)}
              >
                <svg viewBox="0 0 24 24">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>

            {tiposOfrecidos.length > 1 && (
              <div className="cr-campo">
                <span>¿Cómo querés ir?</span>
                <div className="cr-tipos" role="radiogroup" aria-label="Tipo de reserva">
                  {tiposOfrecidos.map((t) => {
                    const meta = TIPOS_RESERVA.find((x) => x.id === t.tipo);
                    const on = t.tipo === activeTipo;
                    return (
                      <button
                        key={t.tipo}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        className={`cr-tipo${on ? ' on' : ''}`}
                        onClick={() => {
                          setSelectedTipo(t.tipo);
                          if (t.tipo === 'individual') setPersonas(1);
                        }}
                      >
                        <b>{meta?.label}</b>
                        <small>{meta?.descripcion}</small>
                        <em>
                          {formatGTQ(precioReserva(activeExperience, activeModality, activePickup.id, t.tipo))}
                          {t.tipo === 'individual' ? '' : ' por persona'}
                        </em>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <label className="cr-campo">
              <span>Modalidad</span>
              <select
                value={activeModality.id}
                onChange={(e) => setSelectedModalityId(e.target.value)}
              >
                {detailModel.modalidades.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nombre} · {m.duracion}
                  </option>
                ))}
              </select>
            </label>

            <label className="cr-campo">
              <span>{puntoLabel}</span>
              <select
                value={activePickup.id}
                onChange={(e) => {
                  setSelectedPickupId(e.target.value);
                  focusMapPoint(e.target.value);
                }}
              >
                {activePickupPoints.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre} · {formatGTQ(precioReserva(activeExperience, activeModality, p.id, activeTipo))}
                  </option>
                ))}
              </select>
            </label>

            {!hasDates ? (
              <div className="cr-sin-fecha">
                <b>Todavía no hay fechas</b>
                <p>Dejá tus datos y el anfitrión te avisa en cuanto abra una fecha. No pagás nada ahora.</p>
                <button
                  type="button"
                  className="btn btn-naranja cr-boton"
                  onClick={() => {
                    setMobileBoxOpen(false);
                    setInterestOpen(true);
                  }}
                >
                  Me interesa
                </button>
              </div>
            ) : (
              <>
                <div className="cr-campo">
                  <span>Fecha</span>
                  <div className="cr-fechas">
                    {upcomingDates.map((d, idx) => {
                      const libre =
                        activeTipo === 'publico' ? d.libres : d.libres >= cuposTotalesExp ? cuposTotalesExp : 0;
                      return (
                        <button
                          key={d.iso}
                          type="button"
                          className={`fecha${idx === selectedDateIdx ? ' on' : ''}`}
                          onClick={() => setSelectedDateIdx(idx)}
                        >
                          <small>{DIAS_CORTOS[d.fecha.getDay()]}</small>
                          <b>{d.fecha.getDate()}</b>
                          <small>{MESES_CORTOS[d.fecha.getMonth()]}</small>
                          <em className={activeTipo === 'publico' && libre > 0 && libre <= 3 ? 'pocos' : ''}>
                            {libre === 0
                              ? activeTipo === 'publico'
                                ? 'lleno'
                                : 'no disponible'
                              : activeTipo === 'publico' && libre <= 3
                                ? `quedan ${libre}`
                                : 'disponible'}
                          </em>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {availableTimeSlots.length > 0 && (
                  <div className="cr-campo" data-testid="booking-time-slots">
                    <span>Horario</span>
                    <div className="cr-horarios" role="group" aria-label="Horarios disponibles">
                      {availableTimeSlots.map((slot) => {
                        const isSelected = slot === activeTimeSlot;
                        return (
                          <button
                            key={slot}
                            type="button"
                            aria-pressed={isSelected}
                            className={`horario-chip${isSelected ? ' on' : ''}`}
                            onClick={() => setSelectedTimeSlot(slot)}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {activeTipo !== 'individual' && (
                  <div className="cr-campo cr-fila">
                    <span>{activeTipo === 'privado' ? 'Personas en tu grupo' : 'Personas'}</span>
                    <div className="stepper">
                      <button
                        type="button"
                        aria-label="Quitar uno"
                        disabled={personas <= 1}
                        onClick={() => setPersonas((p) => Math.max(1, p - 1))}
                      >
                        −
                      </button>
                      <output>{personas}</output>
                      <button
                        type="button"
                        aria-label="Agregar uno"
                        disabled={availableSpots <= 0 || personas >= availableSpots}
                        onClick={() => setPersonas((p) => Math.min(Math.max(1, availableSpots), p + 1))}
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}

                <div className="cr-total">
                  <span>
                    {activeTipo === 'individual'
                      ? 'Experiencia individual'
                      : `${personas} × ${formatGTQ(currentUnitPrice)}`}
                  </span>
                  <b>{formatGTQ(totalPrice)}</b>
                </div>
                {activeTipo === 'privado' && (
                  <p className="cr-nota-tipo">
                    Grupo privado: tu reserva ocupa los {cuposTotalesExp} lugares de esa fecha.
                  </p>
                )}

                <button
                  type="button"
                  className="btn btn-naranja cr-boton"
                  disabled={availableSpots === 0}
                  onClick={() => {
                    setMobileBoxOpen(false);
                    setCheckoutOpen(true);
                  }}
                >
                  {availableSpots > 0
                    ? 'Reservar'
                    : activeTipo === 'publico'
                      ? 'Cupo lleno para esta fecha'
                      : 'Esta fecha ya tiene otras personas'}
                </button>
              </>
            )}

            <ul className="cr-garantias">
              <li>
                <svg viewBox="0 0 24 24">
                  <path d="M12 3l7 3v5c0 4.6-3 8.3-7 10-4-1.7-7-5.4-7-10V6z" />
                  <path d="m8.8 12 2.2 2.2 4.3-4.4" />
                </svg>
                Tu pago queda protegido hasta el día de la experiencia
              </li>
              <li>
                <svg viewBox="0 0 24 24">
                  <path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" />
                </svg>
                <span>{detailModel.datos.cancelacion}</span>
              </li>
            </ul>
          </aside>
        </div>

        {/* Relacionados */}
        {relatedExperiences.length > 0 && (
          <section className="bloque det-relacionados">
            <h2 className="bloque-titulo">También te puede gustar</h2>
            <div className="pista pista-4">
              {relatedExperiences.map((rel) => {
                const relHosts = resolveExperienceHosts(rel, hosts);
                return (
                  <article key={rel.id} className="prod">
                    <a
                      className="prod-boton"
                      href={`/experiencia?id=${encodeURIComponent(rel.id)}`}
                      aria-label={`Ver ${rel.titulo}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onSelectExperience(rel);
                      }}
                    />
                    <figure>
                      <ResilientImage src={rel.imagenPrincipal} alt={rel.titulo} />
                    </figure>
                    <div className="prod-info">
                      <span className="prod-lugar">{rel.lugar || rel.destino}</span>
                      <h3>{rel.titulo}</h3>
                      <span className="prod-meta">
                        {rel.duracion} · con <HostNameLinks hosts={relHosts} />
                      </span>
                      <div className="prod-pie">
                        <span className="prod-rating">
                          <i>★</i> <b>{(rel.rating ?? 4.9).toFixed(1)}</b>{' '}
                          <small>({rel.resenas ?? 90})</small>
                        </span>
                        <span className="prod-precio">
                          Desde <b>{formatGTQ(rel.precioGTQ)}</b>
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* Barra móvil */}
      <div className="barra-movil">
        <div>
          <small>Desde</small>
          <b>{formatGTQ(minExperiencePrice)}</b>
          <small>por persona</small>
        </div>
        <button
          type="button"
          className="btn btn-naranja"
          onClick={() => (hasDates ? setMobileBoxOpen(true) : setInterestOpen(true))}
        >
          {hasDates ? 'Ver fechas y reservar' : 'Me interesa'}
        </button>
      </div>
      <div
        className={`cr-fondo${mobileBoxOpen ? ' on' : ''}`}
        onClick={() => setMobileBoxOpen(false)}
      />

      <footer className="pie">
        <div className="contenedor">
          <div className="pie-base">
            <span>© 2026 INVITÁ · Hecho en Guatemala</span>
            <span>Lo importante es la gente.</span>
          </div>
        </div>
      </footer>

      {selectedDate && (
        <CheckoutModal
          isOpen={checkoutOpen}
          experience={activeExperience}
          confirmedHosts={confirmedHosts}
          modality={activeModality}
          pickupPoint={activePickup}
          departureDate={selectedDate.fecha}
          timeSlot={activeTimeSlot || undefined}
          personas={totalPersonas}
          tipo={activeTipo}
          unitPrice={currentUnitPrice}
          cancellationPolicy={detailModel.datos.cancelacion}
          onClose={() => setCheckoutOpen(false)}
          onReservationConfirmed={onReservationConfirmed}
          onViewBooking={(codigo) => onFindBooking?.(codigo)}
          puntoLabel={puntoLabel}
          onToast={showToast}
        />
      )}

      {onInterest && (
        <InterestModal
          experience={activeExperience}
          isOpen={interestOpen}
          onClose={() => setInterestOpen(false)}
          onSubmit={onInterest}
        />
      )}

      <div
        className={`toast${toastMsg ? ' on' : ''}`}
        role="status"
        aria-live="polite"
      >
        {toastMsg}
      </div>
    </div>
  );
};
