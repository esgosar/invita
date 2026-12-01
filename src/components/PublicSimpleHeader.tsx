import React from 'react';
import { NavActions } from './NavActions';

interface PublicSimpleHeaderProps {
  onNavigateHome: () => void;
  onFindBooking: () => void;
  onLogin: () => void;
  isAuthenticated?: boolean;
}

/** Encabezado de las páginas públicas sencillas (perfil de anfitrión, mi reserva). */
export const PublicSimpleHeader: React.FC<PublicSimpleHeaderProps> = ({
  onNavigateHome,
  onFindBooking,
  onLogin,
  isAuthenticated,
}) => (
  <header className="nav solida">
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
      <NavActions onFindBooking={onFindBooking} onLogin={onLogin} isAuthenticated={isAuthenticated} />
    </div>
  </header>
);
