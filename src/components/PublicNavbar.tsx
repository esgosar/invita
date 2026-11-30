import React from 'react';
import { Compass } from 'lucide-react';

interface PublicNavbarProps {
  onExploreClick: () => void;
}

export const PublicNavbar: React.FC<PublicNavbarProps> = ({
  onExploreClick,
}) => {
  const linkClass =
    'py-2 text-sm font-semibold text-[#475569] hover:text-[#0F291E] border-b-2 border-transparent hover:border-[#EA580C] transition-colors whitespace-nowrap shrink-0';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E5E3DC]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand wordmark */}
        <a
          href="#inicio"
          aria-label="INVITÁ, inicio"
          className="text-[22px] font-extrabold tracking-tight text-[#0F291E] whitespace-nowrap shrink-0 focus-visible:outline-[#EA580C]"
        >
          INVIT<span className="invita-tilde">A</span>
        </a>

        {/* Zone 2: Customer-only navigation links */}
        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-7"
        >
          <a href="#elementos" className={linkClass}>
            Los 5 elementos
          </a>
          <a href="#salidas-rapido-titulo" className={linkClass}>
            Salidas
          </a>
          <a href="#con-la-mara-titulo" className={linkClass}>
            Para la mara
          </a>
          <a href="#anfitriones-publicos-titulo" className={linkClass}>
            Anfitriones
          </a>
        </nav>

        {/* Zone 3: 1 customer-facing CTA */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onExploreClick}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-lg bg-[#0F291E] hover:bg-[#193E2E] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Compass className="w-4 h-4" aria-hidden="true" />
            <span>Explorar rutas</span>
          </button>
        </div>
      </div>

      {/* Mobile customer navigation strip */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden border-t border-[#F0EFEA] px-4 flex items-center justify-between gap-3 overflow-x-auto"
      >
        <a href="#elementos" className={linkClass}>
          Elementos
        </a>
        <a href="#salidas-rapido-titulo" className={linkClass}>
          Salidas
        </a>
        <a href="#con-la-mara-titulo" className={linkClass}>
          Con la mara
        </a>
        <a href="#anfitriones-publicos-titulo" className={linkClass}>
          Anfitriones
        </a>
      </nav>
    </header>
  );
};
