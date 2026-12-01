import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ElementType, Experience, Host } from '../types/cms';
import {
  experienceHasElement,
  formatGTQ,
  getExperienceElements,
  resolveExperienceHosts,
} from '../utils/cmsLogic';
import { ResilientImage } from './ResilientImage';
import { SocialLinksRow } from './SocialLinksRow';
import '../styles/publicSite.css';

interface PublicPlatformViewProps {
  hosts: Host[];
  experiences: Experience[];
  initialQuery?: string;
  onSelectExperience: (experience: Experience) => void;
  onSelectHost?: (host: Host) => void;
  onRequestAdminAccess: () => void;
}

interface ElementConfig {
  id: string;
  cmsElement: ElementType;
  nombre: string;
  color: string;
  img: string;
  acts: string[];
  icon: React.ReactNode;
}

const ELEMENTOS_CONFIG: ElementConfig[] = [
  {
    id: 'fuego',
    cmsElement: 'Fuego',
    nombre: 'Fuego',
    color: '#F97316',
    img: '/img/momento7.webp',
    acts: ['Ascensos a volcanes', 'Campamentos nocturnos', 'Observación de lava'],
    icon: (
      <svg viewBox="0 0 24 24">
        <path d="M2.5 21 9 10h6l6.5 11z" />
        <path d="M12 8.2c-1.9-1.2-2.2-3.3-.6-5.7.4 1.8 1.7 2.3 2.3 3.5.6 1.2-.1 2.2-1.7 2.2z" />
        <path d="M9 10l1.6 2.4 1.4-1.4 1.4 1.4L15 10" />
      </svg>
    ),
  },
  {
    id: 'aire',
    cmsElement: 'Aire',
    nombre: 'Aire',
    color: '#38BDF8',
    img: '/img/santamaria.webp',
    acts: ['Paracaidismo', 'Parapente', 'Vuelos panorámicos'],
    icon: (
      <svg viewBox="0 0 24 24">
        <path d="M3 8.5h10.5a3 3 0 1 0-3-3" />
        <path d="M3 12.5h15a3 3 0 1 1-3 3" />
        <path d="M3 16.5h7" />
      </svg>
    ),
  },
  {
    id: 'agua',
    cmsElement: 'Agua',
    nombre: 'Agua',
    color: '#0284C7',
    img: '/img/momento4.webp',
    acts: ['Kayak', 'Surf', 'House parties en lancha'],
    icon: (
      <svg viewBox="0 0 24 24">
        <path d="M2 7.5c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0" />
        <path d="M2 12.5c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0" />
        <path d="M2 17.5c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0" />
      </svg>
    ),
  },
  {
    id: 'tierra',
    cmsElement: 'Tierra',
    nombre: 'Tierra',
    color: '#10B981',
    img: '/img/momento3.webp',
    acts: ['Senderismo', 'Cuevas', 'Selva'],
    icon: (
      <svg viewBox="0 0 24 24">
        <path d="M2 20 8.5 10l4 5.5L15.5 12 22 20z" />
        <path d="M12 4c3 0 5 2 5 5-3 0-5-2-5-5z" />
        <path d="M12 4c-.3 2.5.4 4.2 2 5.5" />
      </svg>
    ),
  },
  {
    id: 'eter',
    cmsElement: 'Espíritu',
    nombre: 'Éter',
    color: '#8B5CF6',
    img: '/img/momento2.webp',
    acts: ['Gastronomía local', 'Talleres artesanales', 'Cultura'],
    icon: (
      <svg viewBox="0 0 24 24">
        <path d="M12 2.5c.6 4.4 2.3 6.1 6.7 6.7-4.4.6-6.1 2.3-6.7 6.7-.6-4.4-2.3-6.1-6.7-6.7 4.4-.6 6.1-2.3 6.7-6.7z" />
        <path d="M18.5 15.5a7.5 7.5 0 0 1-12.6 4.2" />
        <circle cx="19.5" cy="19" r=".6" />
      </svg>
    ),
  },
];

const ELEMENT_BY_CMS: Record<ElementType, ElementConfig> = {
  Fuego: ELEMENTOS_CONFIG[0],
  Aire: ELEMENTOS_CONFIG[1],
  Agua: ELEMENTOS_CONFIG[2],
  Tierra: ELEMENTOS_CONFIG[3],
  Espíritu: ELEMENTOS_CONFIG[4],
};

const DESTINOS_POPULARES: Array<[string, string, string]> = [
  ['Acatenango', 'Chimaltenango', '/img/acatenango.webp'],
  ['Atitlán', 'Sololá', '/img/sanpedro.webp'],
  ['Antigua', 'Sacatepéquez', '/img/momento2.webp'],
  ['Semuc Champey', 'Alta Verapaz', '/img/momento3.webp'],
  ['Tikal', 'Petén', '/img/momento6.webp'],
  ['Pacaya', 'Escuintla', '/img/momento7.webp'],
];

const EXTRA_KEYWORDS: Record<string, string> = {
  kayak: 'atitlan lago',
  boatparty: 'lago lancha fiesta',
  parapente: 'volar atitlan',
  avioneta: 'volar avion',
  antigua: 'comida gastronomia',
  tikal: 'mayas ruinas peten',
  semuc: 'rio cuevas',
  acatenango: 'camping chimaltenango',
  pacaya: 'lava escuintla volcan',
};

function normText(t: string): string {
  return t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function cuentaLabel(n: number): string {
  return `${n} experiencia${n === 1 ? '' : 's'}`;
}

function getSelloClass(insignia: Host['insignia']): string {
  if (insignia === 'Pionero') return 'sello-pionero';
  if (insignia === 'Élite') return 'sello-elite';
  return 'sello-verde';
}

export const PublicPlatformView: React.FC<PublicPlatformViewProps> = ({
  hosts,
  experiences,
  initialQuery = '',
  onSelectExperience,
  onSelectHost,
  onRequestAdminAccess,
}) => {
  const [heroQuery, setHeroQuery] = useState(initialQuery);
  const [activeSearch, setActiveSearch] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState<0 | 1 | 2>(0);
  const [scrolled, setScrolled] = useState(false);
  const [showNavSearch, setShowNavSearch] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [favs, setFavs] = useState<string[]>(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('invita-favs') || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const formHeroRef = useRef<HTMLFormElement | null>(null);
  const pistaSalidasRef = useRef<HTMLDivElement | null>(null);
  const pistaMaraRef = useRef<HTMLDivElement | null>(null);
  const pistaAnfRef = useRef<HTMLDivElement | null>(null);
  const salidasSectionRef = useRef<HTMLElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(''), 2600);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const formEl = formHeroRef.current;
    let observer: IntersectionObserver | null = null;
    if (formEl && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        ([entry]) => {
          setShowNavSearch(!entry.isIntersecting);
        },
        { rootMargin: '-80px 0px 0px 0px' },
      );
      observer.observe(formEl);
    }

    return () => {
      window.removeEventListener('scroll', onScroll);
      observer?.disconnect();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setHeroQuery(initialQuery);
    setActiveSearch(initialQuery);
    if (initialQuery.trim()) {
      window.setTimeout(() => {
        salidasSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    }
  }, [initialQuery]);

  const searchIndexMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const exp of experiences) {
      const assigned = resolveExperienceHosts(exp, hosts);
      const elNames = getExperienceElements(exp)
        .map((el) => `${ELEMENT_BY_CMS[el]?.nombre || el} ${el}`)
        .join(' ');
      const text = normText(
        [
          exp.titulo,
          exp.lugar || exp.destino,
          exp.destino,
          assigned.map((h) => h.nombre).join(' '),
          elNames,
          EXTRA_KEYWORDS[exp.id] || '',
        ].join(' '),
      );
      map.set(exp.id, text);
    }
    return map;
  }, [experiences, hosts]);

  const porLlenarse = useMemo(
    () =>
      [...experiences].sort(
        (a, b) => a.cuposDisponibles - b.cuposDisponibles,
      ),
    [experiences],
  );

  const searchResults = useMemo(() => {
    const n = normText(activeSearch.trim());
    if (!n) return porLlenarse;
    const words = n.split(/\s+/);
    const matches = porLlenarse.filter((exp) => {
      const haystack = searchIndexMap.get(exp.id) || '';
      return words.every((w) => haystack.includes(w));
    });
    return matches;
  }, [activeSearch, porLlenarse, searchIndexMap]);

  const salidasList = useMemo(() => {
    if (!activeSearch.trim()) return porLlenarse;
    return searchResults.length > 0 ? searchResults : porLlenarse;
  }, [activeSearch, searchResults, porLlenarse]);

  const conLaMara = experiences;

  const activeHosts = useMemo(
    () => hosts.filter((h) => h.estado === 'Activo'),
    [hosts],
  );

  const toggleFav = (id: string) => {
    setFavs((prev) => {
      const on = !prev.includes(id);
      const next = on ? [...prev, id] : prev.filter((v) => v !== id);
      try {
        localStorage.setItem('invita-favs', JSON.stringify(next));
      } catch {
        // ignore storage failures
      }
      showToast(on ? 'Guardada en tus favoritos' : 'Quitada de favoritos');
      return next;
    });
  };

  const runSearch = (query: string) => {
    setHeroQuery(query);
    setActiveSearch(query);
    if (pistaSalidasRef.current) {
      pistaSalidasRef.current.scrollLeft = 0;
    }
    if (query.trim()) {
      salidasSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const scrollTrack = (ref: React.RefObject<HTMLDivElement | null>, dir: number) => {
    const pista = ref.current;
    if (!pista) return;
    const card = pista.firstElementChild as HTMLElement | null;
    const step = (card ? card.offsetWidth + 20 : 300) * 2;
    pista.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  const renderProductCard = (exp: Experience) => {
    const assigned = resolveExperienceHosts(exp, hosts);
    const elInfo = ELEMENT_BY_CMS[exp.elemento] || ELEMENT_BY_CMS.Fuego;
    const hostNames =
      assigned.length > 0 ? assigned.map((h) => h.nombre).join(' + ') : 'INVITÁ';
    const hasPioneer = assigned.some((h) => h.insignia === 'Pionero');
    const libres = exp.cuposDisponibles;
    const ratingVal = exp.rating ?? assigned[0]?.rating ?? 4.9;
    const resenasVal = exp.resenas ?? 124;
    const isFav = favs.includes(exp.id);

    return (
      <article key={exp.id} className="prod" data-id={exp.id}>
        <button
          type="button"
          className="prod-boton"
          onClick={() => onSelectExperience(exp)}
          aria-label={`Ver ${exp.titulo}`}
        />
        <figure>
          <ResilientImage src={exp.imagenPrincipal} alt="" />
          {libres > 0 && libres <= 3 ? (
            <span className="prod-badge">Quedan {libres} cupos</span>
          ) : libres === 0 ? (
            <span className="prod-badge">Cupo lleno</span>
          ) : hasPioneer ? (
            <span className="prod-badge prod-badge-verde">Anfitrión Pionero</span>
          ) : null}
          <button
            type="button"
            className={`prod-fav${isFav ? ' on' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              toggleFav(exp.id);
            }}
            aria-label="Guardar en favoritos"
          >
            <svg viewBox="0 0 24 24">
              <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
            </svg>
          </button>
        </figure>
        <div className="prod-info">
          <span className="prod-lugar">{exp.lugar || exp.destino}</span>
          <h3>{exp.titulo}</h3>
          <span className="prod-meta">
            {exp.duracion} · con {hostNames}
          </span>
          <span className="prod-els">
            <span style={{ '--c': elInfo.color } as React.CSSProperties}>
              {elInfo.nombre}
            </span>
          </span>
          <div className="prod-pie">
            <span className="prod-rating">
              <i>★</i> <b>{ratingVal.toFixed(1)}</b> <small>({resenasVal})</small>
            </span>
            <span className="prod-precio">
              Desde <b>{formatGTQ(exp.precioGTQ)}</b>
            </span>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="invita-public">
      {/* ============ ENCABEZADO ============ */}
      <header
        className={`nav${scrolled ? ' solida' : ''}${showNavSearch ? ' con-buscar' : ''}`}
        id="nav"
      >
        <div className="nav-fila">
          <a href="#inicio" className="logo" aria-label="INVITÁ, inicio">
            INVIT
            <span className="logo-a">
              A<i className="tilde" />
            </span>
          </a>

          <form
            className="nav-buscar"
            id="navBuscar"
            role="search"
            autoComplete="off"
            aria-hidden={!showNavSearch}
            onSubmit={(e) => {
              e.preventDefault();
              runSearch(heroQuery);
            }}
          >
            <input
              type="search"
              value={heroQuery}
              onChange={(e) => setHeroQuery(e.target.value)}
              placeholder="Buscá un volcán, lago o ruta"
              aria-label="Buscar experiencias"
              tabIndex={showNavSearch ? 0 : -1}
            />
            <button
              type="submit"
              className="btn btn-naranja btn-sm"
              tabIndex={showNavSearch ? 0 : -1}
            >
              Buscar
            </button>
          </form>

          <div className="nav-acciones">
            <a
              href="#unite"
              className="nav-accion"
              onClick={(e) => {
                e.preventDefault();
                onRequestAdminAccess();
              }}
            >
              <svg viewBox="0 0 24 24">
                <path d="M12 5v14M5 12h14" />
              </svg>
              <span>Publicá tu experiencia</span>
            </a>
            <button
              type="button"
              className="nav-accion"
              onClick={() => showToast('El inicio de sesión llega pronto.')}
            >
              <svg viewBox="0 0 24 24">
                <circle cx="12" cy="8" r="4" />
                <path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" />
              </svg>
              <span>Iniciar sesión</span>
            </button>
          </div>
        </div>

        <nav className="nav-menu" aria-label="Principal">
          <a href="#elementos">Los 5 elementos</a>
          <a href="#destinos">Destinos</a>
          <a href="#salidas">Experiencias</a>
          <a href="#como">Cómo funciona</a>
          <a href="#anfitriones">Anfitriones</a>
        </nav>
      </header>

      <main id="inicio">
        {/* ============ HERO ============ */}
        <section className="hero">
          <h1>
            Alguien ya planeó la aventura.{' '}
            <em className="acento">Vos solo llegá.</em>
          </h1>
          <form
            ref={formHeroRef}
            className="buscar"
            id="buscar"
            role="search"
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault();
              runSearch(heroQuery);
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              id="buscarTxt"
              type="search"
              value={heroQuery}
              onChange={(e) => setHeroQuery(e.target.value)}
              placeholder="Buscá un volcán, lago o ruta"
              aria-label="Buscar experiencias"
            />
            <button type="submit" className="btn btn-naranja">
              Buscar
            </button>
          </form>
        </section>

        <div className="contenedor">
          {/* ============ POR ELEMENTO ============ */}
          <section className="bloque" id="elementos">
            <h2 className="bloque-titulo">Explorá por elemento</h2>
            <div className="pista pista-5" id="filaElementos">
              {ELEMENTOS_CONFIG.map((el) => {
                const count = experiences.filter((x) =>
                  experienceHasElement(x, el.cmsElement),
                ).length;
                return (
                  <button
                    key={el.id}
                    type="button"
                    className="fila-card"
                    onClick={() => runSearch(el.nombre)}
                  >
                    <figure>
                      <ResilientImage src={el.img} alt="" />
                      <span
                        className="punto-el"
                        style={{ '--c': el.color } as React.CSSProperties}
                      >
                        {el.icon}
                      </span>
                    </figure>
                    <b>{el.nombre}</b>
                    <small>{cuentaLabel(count)}</small>
                  </button>
                );
              })}
            </div>
          </section>

          {/* ============ DESTINOS ============ */}
          <section className="bloque" id="destinos">
            <h2 className="bloque-titulo">Destinos que la mara ama</h2>
            <div className="pista pista-6" id="filaDestinos">
              {DESTINOS_POPULARES.map(([nombre, depto, img]) => (
                <button
                  key={nombre}
                  type="button"
                  className="fila-card"
                  onClick={() => runSearch(nombre)}
                >
                  <figure>
                    <ResilientImage src={img} alt="" />
                  </figure>
                  <b>{nombre}</b>
                  <small>{depto}</small>
                </button>
              ))}
            </div>
          </section>

          {/* ============ SALIDAS ============ */}
          <section className="bloque" id="salidas" ref={salidasSectionRef}>
            <div className="bloque-cabeza">
              <h2 className="bloque-titulo">Salidas que se llenan rápido</h2>
              <div className="flechas">
                <button
                  type="button"
                  className="flecha"
                  onClick={() => scrollTrack(pistaSalidasRef, -1)}
                  aria-label="Anterior"
                >
                  <svg viewBox="0 0 24 24">
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="flecha"
                  onClick={() => scrollTrack(pistaSalidasRef, 1)}
                  aria-label="Siguiente"
                >
                  <svg viewBox="0 0 24 24">
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>

            {activeSearch.trim() !== '' && (
              <p className="aviso-busqueda" id="aviso">
                {searchResults.length > 0 ? (
                  <>
                    {cuentaLabel(searchResults.length)} para{' '}
                    <b>«{activeSearch.trim()}»</b>
                  </>
                ) : (
                  <>
                    Aún no hay salidas para <b>«{activeSearch.trim()}»</b>. Mirá
                    estas otras
                  </>
                )}{' '}
                ·{' '}
                <button type="button" onClick={() => runSearch('')}>
                  Ver todas
                </button>
              </p>
            )}

            <div className="pista pista-4" id="pistaSalidas" ref={pistaSalidasRef}>
              {salidasList.map(renderProductCard)}
            </div>
          </section>

          {/* ============ CON LA MARA ============ */}
          <section className="bloque">
            <div className="bloque-cabeza">
              <h2 className="bloque-titulo">Para ir con la mara</h2>
              <div className="flechas">
                <button
                  type="button"
                  className="flecha"
                  onClick={() => scrollTrack(pistaMaraRef, -1)}
                  aria-label="Anterior"
                >
                  <svg viewBox="0 0 24 24">
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="flecha"
                  onClick={() => scrollTrack(pistaMaraRef, 1)}
                  aria-label="Siguiente"
                >
                  <svg viewBox="0 0 24 24">
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="pista pista-4" id="pistaMara" ref={pistaMaraRef}>
              {conLaMara.map(renderProductCard)}
            </div>
          </section>

          {/* ============ BENEFICIOS ============ */}
          <section className="bloque beneficios" id="como">
            <h2 className="bloque-titulo bloque-titulo-centro">
              El destino es la excusa. Lo importante es la gente.
            </h2>
            <div className="ben-grid">
              <article className="ben">
                <span
                  className="ben-ico"
                  style={{ '--c': '#10B981' } as React.CSSProperties}
                >
                  <svg viewBox="0 0 24 24">
                    <path d="M12 3l7 3v5c0 4.6-3 8.3-7 10-4-1.7-7-5.4-7-10V6z" />
                    <path d="m8.8 12 2.2 2.2 4.3-4.4" />
                  </svg>
                </span>
                <h3>Anfitriones verificados</h3>
                <p>
                  Validamos identidad, experiencia y equipo de seguridad de cada
                  guía antes de que publique su primera ruta.
                </p>
              </article>
              <article className="ben">
                <span
                  className="ben-ico"
                  style={{ '--c': '#F97316' } as React.CSSProperties}
                >
                  <svg viewBox="0 0 24 24">
                    <rect x="4" y="10" width="16" height="11" rx="3" />
                    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                  </svg>
                </span>
                <h3>Reserva 100% segura</h3>
                <p>
                  Pagás fácil y sin transferencias a ciegas. Tu dinero está
                  protegido hasta que la experiencia se realiza.
                </p>
              </article>
              <article className="ben">
                <span
                  className="ben-ico"
                  style={{ '--c': '#0284C7' } as React.CSSProperties}
                >
                  <svg viewBox="0 0 24 24">
                    <circle cx="9" cy="8" r="3" />
                    <path d="M3.5 19c.7-3 2.8-4.5 5.5-4.5s4.8 1.5 5.5 4.5" />
                    <circle cx="17" cy="9" r="2.3" />
                    <path d="M16.5 14c2.2.2 3.6 1.5 4 4" />
                  </svg>
                </span>
                <h3>Para ir solo o en grupo</h3>
                <p>
                  ¿Tus amigos cancelaron? Sumate a salidas abiertas y conocé
                  exploradores con tu misma energía.
                </p>
              </article>
            </div>
          </section>

          {/* ============ ANFITRIONES ============ */}
          <section className="bloque" id="anfitriones">
            <div className="bloque-cabeza">
              <h2 className="bloque-titulo">¿Con quién vas?</h2>
              <div className="flechas">
                <button
                  type="button"
                  className="flecha"
                  onClick={() => scrollTrack(pistaAnfRef, -1)}
                  aria-label="Anterior"
                >
                  <svg viewBox="0 0 24 24">
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="flecha"
                  onClick={() => scrollTrack(pistaAnfRef, 1)}
                  aria-label="Siguiente"
                >
                  <svg viewBox="0 0 24 24">
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="pista pista-5" id="pistaAnf" ref={pistaAnfRef}>
              {activeHosts.map((host) => {
                const isAgency = host.tipo === 'Agencia';
                return (
                  <article key={host.id} className="anf">
                    <a
                      href={`/anfitrion?id=${encodeURIComponent(host.id)}`}
                      className="anf-enlace"
                      onClick={(e) => {
                        if (!onSelectHost) return;
                        e.preventDefault();
                        onSelectHost(host);
                      }}
                      aria-label={`Ver experiencias de ${host.nombre}`}
                    >
                      <figure className={isAgency ? 'anf-fig-logo' : undefined}>
                        <ResilientImage
                          src={host.fotoUrl}
                          alt={isAgency ? `Logo de ${host.nombre}` : host.nombre}
                          variant="avatar"
                          isLogo={isAgency}
                        />
                      </figure>
                      <b>{host.nombre}</b>
                    </a>
                    <small>
                      <span className={`sello ${getSelloClass(host.insignia)}`}>
                        {host.insignia}
                      </span>{' '}
                      {isAgency
                        ? `★ ${host.rating.toFixed(1)} · +${host.exploradoresAtendidos.toLocaleString('es-GT')} exploradores`
                        : host.especialidad}
                    </small>
                    <SocialLinksRow host={host} variant="public" />
                  </article>
                );
              })}
            </div>
          </section>

          {/* ============ PARA GUÍAS ============ */}
          <section className="bloque" id="unite">
            <div className="banner">
              <div className="banner-txt">
                <span className="banner-rotulo">Para guías y agencias</span>
                <h2>
                  ¿Tenés una ruta increíble? Llená tus cupos sin perseguir
                  clientes.
                </h2>
                <p>
                  Cobros automatizados, perfil verificado con el logo de tu
                  agencia y cero costos fijos: solo ganamos cuando vos vendés.
                </p>
                <button
                  type="button"
                  className="btn btn-naranja"
                  onClick={() =>
                    showToast(
                      '¡Gracias! Pronto abrimos las postulaciones de Anfitriones Pioneros.',
                    )
                  }
                >
                  Postularme como anfitrión
                </button>
              </div>
              <figure className="banner-foto">
                <ResilientImage
                  src="/img/rostromaya4.webp"
                  alt="Guía en un mirador al amanecer"
                />
              </figure>
            </div>
          </section>

          {/* ============ LISTAS CON PESTAÑAS ============ */}
          <section className="bloque" id="listas">
            <div className="tabs" role="tablist">
              <button
                type="button"
                className={activeTab === 0 ? 'on' : undefined}
                role="tab"
                aria-selected={activeTab === 0}
                onClick={() => setActiveTab(0)}
              >
                Destinos populares
              </button>
              <button
                type="button"
                className={activeTab === 1 ? 'on' : undefined}
                role="tab"
                aria-selected={activeTab === 1}
                onClick={() => setActiveTab(1)}
              >
                Por elemento
              </button>
              <button
                type="button"
                className={activeTab === 2 ? 'on' : undefined}
                role="tab"
                aria-selected={activeTab === 2}
                onClick={() => setActiveTab(2)}
              >
                Experiencias destacadas
              </button>
            </div>

            <div className="tabs-panel" id="tabsPanel">
              {activeTab === 0 &&
                DESTINOS_POPULARES.map(([nombre, depto]) => {
                  const nNorm = normText(nombre);
                  const count = experiences.filter((x) =>
                    (searchIndexMap.get(x.id) || '').includes(nNorm),
                  ).length;
                  return (
                    <button
                      key={nombre}
                      type="button"
                      onClick={() => runSearch(nombre)}
                    >
                      <b>{nombre}</b>
                      <small>
                        {depto} · {cuentaLabel(count)}
                      </small>
                    </button>
                  );
                })}

              {activeTab === 1 &&
                ELEMENTOS_CONFIG.map((el) => {
                  const count = experiences.filter((x) =>
                    experienceHasElement(x, el.cmsElement),
                  ).length;
                  return (
                    <button
                      key={el.id}
                      type="button"
                      onClick={() => runSearch(el.nombre)}
                    >
                      <b>{el.nombre}</b>
                      <small>
                        {el.acts.slice(0, 2).join(', ')} · {cuentaLabel(count)}
                      </small>
                    </button>
                  );
                })}

              {activeTab === 2 &&
                experiences.map((exp) => (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => onSelectExperience(exp)}
                  >
                    <b>{exp.titulo}</b>
                    <small>
                      {exp.lugar || exp.destino} · desde{' '}
                      {formatGTQ(exp.precioGTQ)}
                    </small>
                  </button>
                ))}
            </div>
          </section>
        </div>
      </main>

      {/* ============ FOOTER ============ */}
      <footer className="pie">
        <div className="contenedor">
          <div className="pie-top">
            <div className="pie-marca">
              <a href="#inicio" className="logo">
                INVIT
                <span className="logo-a">
                  A<i className="tilde" />
                </span>
              </a>
              <p>
                Lo importante es la gente.
                <br />
                Hecho en Guatemala.
              </p>
            </div>
            <div>
              <h4>Exploradores</h4>
              <a href="#salidas">Experiencias</a>
              <a href="#elementos">Los 5 elementos</a>
              <a href="#destinos">Destinos</a>
              <a href="#como">Reserva segura</a>
            </div>
            <div>
              <h4>Anfitriones</h4>
              <a
                href="#unite"
                onClick={(e) => {
                  e.preventDefault();
                  onRequestAdminAccess();
                }}
              >
                Publicá tu experiencia
              </a>
              <a href="#anfitriones">Niveles e insignias</a>
              <a href="#unite">Anfitrión Pionero</a>
            </div>
            <div>
              <h4>Legal</h4>
              <a href="#inicio">Términos y condiciones</a>
              <a href="#inicio">Privacidad</a>
              <a href="#como">Protocolo de seguridad</a>
            </div>
          </div>
          <div className="pie-base">
            <span>© 2026 INVITÁ</span>
            <span>Lo importante es la mara.</span>
          </div>
        </div>
      </footer>

      <div
        className={`toast${toastMsg ? ' on' : ''}`}
        id="toast"
        role="status"
        aria-live="polite"
      >
        {toastMsg}
      </div>
    </div>
  );
};
