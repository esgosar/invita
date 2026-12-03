import React from 'react';
import { ExternalLink, LogOut, Plus } from 'lucide-react';
import type { AuthSession } from '../types/cms';
import type { CmsTab } from '../utils/routing';

interface TopNavbarProps {
  session: AuthSession;
  activeTab: CmsTab;
  onChangeTab: (tab: CmsTab) => void;
  onOpenPublicSite: () => void;
  onOpenBackup: () => void;
  onQuickCreateExperience: () => void;
  onLogout: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  session,
  activeTab,
  onChangeTab,
  onOpenPublicSite,
  onOpenBackup,
  onQuickCreateExperience,
  onLogout,
}) => {
  const isAdmin = session.role === 'admin';
  const navBtnClass = (isActive: boolean) =>
    `px-1 py-2 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
      isActive
        ? 'border-[#EA580C] text-[#0F291E]'
        : 'border-transparent text-[#475569] hover:text-[#0F291E]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E5E3DC]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand wordmark + role context */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onChangeTab('experiences')}
            aria-label="INVITÁ CMS, inicio del panel"
            className="text-[22px] font-extrabold tracking-tight text-[#0F291E] whitespace-nowrap shrink-0 focus-visible:outline-[#EA580C]"
          >
            INVIT<span className="invita-tilde">A</span>
          </button>
          <span className="hidden sm:inline-block text-xs font-bold text-[#475569] truncate max-w-[180px] pl-3 border-l border-[#E5E3DC]">
            {session.label}
          </span>
        </div>

        {/* Zone 2: Scoped CMS navigation links */}
        <nav
          aria-label="Navegación privada CMS"
          className="hidden md:flex items-center gap-7"
        >
          <button
            type="button"
            onClick={() => onChangeTab('experiences')}
            className={navBtnClass(activeTab === 'experiences')}
          >
            {isAdmin ? 'Experiencias' : 'Mis experiencias'}
          </button>
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => onChangeTab('hosts')}
                className={navBtnClass(activeTab === 'hosts')}
              >
                Anfitriones
              </button>
              <button
                type="button"
                onClick={onOpenBackup}
                className={navBtnClass(false)}
              >
                Respaldo JSON
              </button>
            </>
          )}
          <a
            href="/"
            target="_blank"
            rel="noopener"
            className={`${navBtnClass(false)} inline-flex items-center gap-1.5`}
            title="Abrir el sitio público en otra pestaña"
          >
            <span>Ver sitio</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </nav>

        {/* Zone 3: Primary CTA + Logout */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onQuickCreateExperience}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-lg bg-[#0F291E] hover:bg-[#193E2E] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Publicar ruta</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm font-semibold text-[#334155] hover:bg-[#F6F5F1] transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <nav
        aria-label="Navegación privada móvil"
        className="md:hidden border-t border-[#F0EFEA] px-4 flex items-center justify-between gap-3 overflow-x-auto"
      >
        <button
          type="button"
          onClick={() => onChangeTab('experiences')}
          className={navBtnClass(activeTab === 'experiences')}
        >
          {isAdmin ? 'Experiencias' : 'Mis experiencias'}
        </button>
        {isAdmin && (
          <>
            <button
              type="button"
              onClick={() => onChangeTab('hosts')}
              className={navBtnClass(activeTab === 'hosts')}
            >
              Anfitriones
            </button>
            <button
              type="button"
              onClick={onOpenBackup}
              className={navBtnClass(false)}
            >
              Respaldo
            </button>
          </>
        )}
        <a href="/" target="_blank" rel="noopener" className={navBtnClass(false)}>
          Ver sitio
        </a>
      </nav>
    </header>
  );
};
