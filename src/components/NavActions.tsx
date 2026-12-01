import React from 'react';

interface NavActionsProps {
  onFindBooking: () => void;
  onLogin: () => void;
  isAuthenticated?: boolean;
}

/** Ícono de código QR: "Encuentra tu experiencia" con tu código de reserva. */
export const CodeIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.2" />
    <rect x="14" y="3.5" width="6.5" height="6.5" rx="1.2" />
    <rect x="3.5" y="14" width="6.5" height="6.5" rx="1.2" />
    <path d="M14 14h2.5v2.5H14zM18.5 14h2v2M14 18.5v2h2.5M18.5 18.5h2v2h-2z" />
  </svg>
);

/** Botones del encabezado público: buscar tu reserva e iniciar sesión. */
export const NavActions: React.FC<NavActionsProps> = ({ onFindBooking, onLogin, isAuthenticated }) => (
  <div className="nav-acciones">
    <a
      href="/mi-reserva"
      className="nav-accion"
      onClick={(e) => {
        e.preventDefault();
        onFindBooking();
      }}
    >
      <CodeIcon />
      <span>Encuentra tu experiencia</span>
    </a>
    <button type="button" className="nav-accion" onClick={onLogin}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" />
      </svg>
      <span>{isAuthenticated ? 'Ir a mi panel' : 'Iniciar sesión'}</span>
    </button>
  </div>
);
