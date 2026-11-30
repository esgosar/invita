import React, { useMemo, useState } from 'react';
import {
  Compass,
  Flame,
  Mountain,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import type { ElementType, Experience, Host } from '../types/cms';
import {
  ELEMENT_ORDER,
  ELEMENTS_META,
  filterExperiences,
  formatExplorers,
} from '../utils/cmsLogic';
import { ExperienceCard } from './ExperienceCard';
import { ResilientImage } from './ResilientImage';

interface PublicPlatformViewProps {
  hosts: Host[];
  experiences: Experience[];
  onSelectExperience: (experience: Experience) => void;
}

const ELEMENT_ICONS: Record<ElementType, React.ReactNode> = {
  Fuego: <Flame className="w-4 h-4" aria-hidden="true" />,
  Agua: <Waves className="w-4 h-4" aria-hidden="true" />,
  Tierra: <Mountain className="w-4 h-4" aria-hidden="true" />,
  Aire: <Wind className="w-4 h-4" aria-hidden="true" />,
  Espíritu: <Sparkles className="w-4 h-4" aria-hidden="true" />,
};

export const PublicPlatformView: React.FC<PublicPlatformViewProps> = ({
  hosts,
  experiences,
  onSelectExperience,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeElement, setActiveElement] = useState<string>('Todos');

  const isFiltering =
    searchQuery.trim().length > 0 || activeElement !== 'Todos';

  const filteredExperiences = useMemo(
    () =>
      filterExperiences(
        experiences,
        searchQuery,
        activeElement,
        'Todos',
        'Todos',
      ),
    [experiences, searchQuery, activeElement],
  );

  const featuredExperiences = useMemo(
    () => experiences.filter((e) => e.destacada),
    [experiences],
  );

  const groupExperiences = useMemo(
    () => experiences.filter((e) => e.idealParaGrupo),
    [experiences],
  );

  const activeHosts = useMemo(
    () => hosts.filter((h) => h.estado === 'Activo'),
    [hosts],
  );

  const clearFilters = () => {
    setSearchQuery('');
    setActiveElement('Todos');
  };

  return (
    <div id="inicio" className="min-h-screen flex flex-col">
      {/* HERO */}
      <section className="bg-gradient-to-b from-[#E7F0EA] via-[#F2F4EE] to-[#F6F5F1] border-b border-[#E5E3DC]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 sm:py-16">
          <div className="max-w-3xl mx-auto text-center">
            <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#0F766E] mb-3">
              El destino es la excusa · Lo importante es la gente
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F291E] leading-[1.08]">
              Alguien ya planeó la aventura.{' '}
              <span className="font-melodrame font-normal text-[#EA580C] text-[1.12em]">
                Vos solo llegá.
              </span>
            </h1>
            <p className="mt-4 text-sm sm:text-base text-[#475569] max-w-xl mx-auto">
              Explorá salidas verificadas en toda Guatemala con agencias y guías
              locales que conocen cada sendero.
            </p>

            {/* Buscador por destino o ruta */}
            <form
              onSubmit={(e) => e.preventDefault()}
              role="search"
              className="mt-7 max-w-2xl mx-auto flex items-center gap-2 p-1.5 pl-4 rounded-full bg-white border border-[#DCDAD1] shadow-[0_12px_32px_-18px_rgba(15,41,30,0.28)]"
            >
              <Search className="w-5 h-5 text-[#64748B] shrink-0" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscá un volcán, lago o destino..."
                aria-label="Buscar experiencias por destino"
                className="flex-1 min-w-0 h-11 bg-transparent text-sm sm:text-base text-[#111815] placeholder:text-[#94A3B8] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="p-2 text-[#64748B] hover:text-[#111815]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="submit"
                className="px-5 sm:px-6 h-11 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold transition-colors shrink-0"
              >
                Buscar
              </button>
            </form>
          </div>

          {/* Los 5 Elementos Filter Bar */}
          <div id="elementos" className="mt-9 flex flex-wrap items-center justify-center gap-2 scroll-mt-24">
            <button
              type="button"
              onClick={() => setActiveElement('Todos')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeElement === 'Todos'
                  ? 'bg-[#0F291E] text-white'
                  : 'bg-white text-[#334155] border border-[#E5E3DC] hover:border-[#0F291E]/40'
              }`}
            >
              <Compass className="w-4 h-4" aria-hidden="true" />
              <span>Todos ({experiences.length})</span>
            </button>

            {ELEMENT_ORDER.map((el) => {
              const meta = ELEMENTS_META[el];
              const isSelected = activeElement === el;
              const count = experiences.filter((x) => x.elemento === el).length;
              return (
                <button
                  key={el}
                  type="button"
                  onClick={() => setActiveElement(el)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-[#0F291E] text-white'
                      : 'bg-white text-[#334155] border border-[#E5E3DC] hover:border-[#0F291E]/40'
                  }`}
                >
                  <span style={{ color: isSelected ? '#FDBA74' : meta.dotColor }}>
                    {ELEMENT_ICONS[el]}
                  </span>
                  <span>
                    {meta.label} ({count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* CONTENIDO DINÁMICO DESDE EL CMS */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-8 py-10 space-y-12">
        {isFiltering ? (
          <section aria-labelledby="resultados-titulo">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h2
                  id="resultados-titulo"
                  className="text-xl sm:text-2xl font-extrabold text-[#0F291E]"
                >
                  {filteredExperiences.length}{' '}
                  {filteredExperiences.length === 1
                    ? 'salida encontrada'
                    : 'salidas encontradas'}
                </h2>
                <p className="text-sm text-[#64748B]">
                  {activeElement !== 'Todos'
                    ? `Elemento ${activeElement}`
                    : 'Todos los elementos'}
                  {searchQuery.trim() ? ` · Búsqueda: "${searchQuery.trim()}"` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={clearFilters}
                className="text-sm font-semibold text-[#EA580C] hover:underline"
              >
                Ver todas las rutas
              </button>
            </div>

            {filteredExperiences.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredExperiences.map((exp) => (
                  <ExperienceCard
                    key={exp.id}
                    experience={exp}
                    hosts={hosts}
                    onSelect={onSelectExperience}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-[#E5E3DC] p-10 text-center max-w-lg mx-auto">
                <Mountain
                  className="w-10 h-10 text-[#94A3B8] mx-auto mb-3"
                  aria-hidden="true"
                />
                <h3 className="text-lg font-bold text-[#0F291E]">
                  No encontramos rutas con ese filtro
                </h3>
                <p className="mt-1 text-sm text-[#64748B]">
                  Probá con otro destino chapín o limpiá los filtros para ver las
                  salidas activas.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 px-5 py-2.5 rounded-lg bg-[#0F291E] text-white text-sm font-semibold hover:bg-[#193E2E] transition-colors"
                >
                  Limpiar filtros
                </button>
              </div>
            )}
          </section>
        ) : (
          <>
            {/* Salidas que se llenan rápido */}
            <section aria-labelledby="salidas-rapido-titulo">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
                <div>
                  <h2
                    id="salidas-rapido-titulo"
                    className="text-xl sm:text-2xl font-extrabold text-[#0F291E] scroll-mt-24"
                  >
                    Salidas que se llenan rápido
                  </h2>
                  <p className="text-sm text-[#64748B]">
                    Experiencias destacadas con equipo de guías confirmado.
                  </p>
                </div>
              </div>

              {featuredExperiences.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {featuredExperiences.map((exp) => (
                    <ExperienceCard
                      key={exp.id}
                      experience={exp}
                      hosts={hosts}
                      onSelect={onSelectExperience}
                    />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#64748B] bg-white border border-[#E5E3DC] rounded-xl p-6">
                  Pronto publicaremos nuevas salidas destacadas.
                </p>
              )}
            </section>

            {/* Para ir con la mara */}
            <section aria-labelledby="con-la-mara-titulo">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
                <div>
                  <h2
                    id="con-la-mara-titulo"
                    className="text-xl sm:text-2xl font-extrabold text-[#0F291E]"
                  >
                    Para ir con la mara
                  </h2>
                  <p className="text-sm text-[#64748B]">
                    Rutas abiertas ideales para ir en grupo o sumar nuevos amigos.
                  </p>
                </div>
              </div>

              {groupExperiences.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {groupExperiences.map((exp) => (
                    <ExperienceCard
                      key={exp.id}
                      experience={exp}
                      hosts={hosts}
                      onSelect={onSelectExperience}
                    />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#64748B] bg-white border border-[#E5E3DC] rounded-xl p-6">
                  Aún no hay experiencias marcadas como ideales para grupo.
                </p>
              )}
            </section>
          </>
        )}

        {/* ¿Con quién vas? Anfitriones verificados */}
        <section
          aria-labelledby="anfitriones-publicos-titulo"
          className="pt-8 border-t border-[#E5E3DC]"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
            <div>
              <h2
                id="anfitriones-publicos-titulo"
                className="text-xl sm:text-2xl font-extrabold text-[#0F291E] scroll-mt-24"
              >
                ¿Con quién vas? Anfitriones activos
              </h2>
              <p className="text-sm text-[#64748B]">
                Agencias y guías verificados que lideran las rutas de INVITÁ.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {activeHosts.map((host) => (
              <article
                key={host.id}
                className="bg-white rounded-2xl border border-[#E5E3DC] overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/4] bg-[#141917] overflow-hidden">
                  <ResilientImage
                    src={host.fotoUrl}
                    alt={host.nombre}
                    variant="avatar"
                    isLogo={host.tipo === 'Agencia'}
                    className="w-full h-full object-top"
                  />
                </div>
                <div className="p-3.5 flex flex-col gap-1 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-sm text-[#111815] truncate">
                      {host.nombre}
                    </h3>
                    <span className="text-[11px] font-bold text-[#EA580C] shrink-0">
                      {host.insignia}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] truncate">{host.tipo}</p>
                  <p className="text-xs text-[#334155] line-clamp-2 mt-0.5">
                    {host.especialidad}
                  </p>
                  <div className="mt-auto pt-2 flex items-center justify-between text-xs text-[#475569] tabular-nums">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#0F291E]">
                      <Star
                        className="w-3.5 h-3.5 text-[#D97706] fill-[#D97706]"
                        aria-hidden="true"
                      />
                      {host.rating.toFixed(1)}
                    </span>
                    <span>{formatExplorers(host.exploradoresAtendidos)}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Banner de confianza para clientes */}
        <section className="rounded-2xl bg-[#0F291E] text-white p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FDBA74] mb-2">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              Aventuras verificadas en Guatemala
            </p>
            <h2 className="text-2xl font-extrabold leading-snug">
              ¿Tus amigos cancelaron? Sumate a una salida abierta.
            </h2>
            <p className="mt-2 text-sm text-white/75">
              Validamos identidad, equipo de seguridad y trayectoria de cada guía
              y agencia antes de publicar su primera ruta.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <a
              href="#elementos"
              onClick={() => clearFilters()}
              className="px-5 py-2.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold transition-colors whitespace-nowrap"
            >
              Ver todas las salidas
            </a>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-[#E5E3DC] py-6">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 flex flex-wrap items-center justify-between gap-4 text-xs text-[#64748B]">
          <span>© 2026 INVITÁ · Hecho en Guatemala</span>
          <span>El destino es la excusa. Lo importante es la gente.</span>
        </div>
      </footer>
    </div>
  );
};
