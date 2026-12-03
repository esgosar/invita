import React, { useEffect, useState } from 'react';
import { dataService, normalizeReservationCode } from '../services/dataService.js';
import type { Experience, ReservaPublica } from '../types/cms';
import { formatGTQ } from '../utils/cmsLogic';
import {
  ESTADOS_RESERVA,
  formatFechaHora,
  formatFechaReserva,
  salidaYaPaso,
} from '../utils/reservas';
import { CodeIcon } from './NavActions';
import { PublicSimpleHeader } from './PublicSimpleHeader';
import { ResilientImage } from './ResilientImage';
import '../styles/publicSite.css';

interface ReservationLookupPageProps {
  initialCode: string;
  experiences: Experience[];
  onNavigateHome: () => void;
  onSearchCode: (code: string) => void;
  onSelectExperience: (experienceId: string) => void;
  onRequestLogin: () => void;
  isAuthenticated: boolean;
}

export const ReservationLookupPage: React.FC<ReservationLookupPageProps> = ({
  initialCode,
  experiences,
  onNavigateHome,
  onSearchCode,
  onSelectExperience,
  onRequestLogin,
  isAuthenticated,
}) => {
  const [code, setCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reserva, setReserva] = useState<ReservaPublica | null>(null);
  const [myCodes] = useState<string[]>(() => dataService.getMyReservationCodes());

  const search = async (raw: string) => {
    const clean = normalizeReservationCode(raw);
    if (clean.replace(/[^A-Z0-9]/g, '').length < 6) {
      setError('Escribí el código completo, por ejemplo INV-AB12-CD34.');
      setReserva(null);
      return;
    }
    setCode(clean);
    setLoading(true);
    setError('');
    onSearchCode(clean);
    try {
      setReserva(await dataService.getReservation(clean));
    } catch (err) {
      setReserva(null);
      setError(err instanceof Error ? err.message : 'No pudimos buscar la reserva.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    window.scrollTo({ top: 0 });
    if (initialCode) search(initialCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const exp = reserva ? experiences.find((e) => e.id === reserva.experienciaId) : undefined;
  const estado = reserva ? ESTADOS_RESERVA[reserva.estado] : null;
  const realizada = reserva?.estado === 'pagada' && salidaYaPaso(reserva.fecha);

  const pasos = reserva
    ? [
        { label: 'Reservada', hecho: true, detalle: formatFechaHora(reserva.creadaEn) },
        {
          label: 'Pago confirmado',
          hecho: reserva.estado === 'pagada',
          detalle:
            reserva.estado === 'pagada'
              ? formatFechaHora(
                  [...reserva.historial].reverse().find((h) => h.estado === 'pagada')?.fecha ||
                    reserva.actualizadaEn,
                )
              : 'Esperando confirmación del anfitrión',
        },
        {
          label: 'Día de la experiencia',
          hecho: realizada,
          detalle: `${formatFechaReserva(reserva.fecha)}${reserva.horario ? ` · ${reserva.horario}` : ''}`,
        },
      ]
    : [];

  return (
    <div className="invita-public pagina-reserva">
      <PublicSimpleHeader
        onNavigateHome={onNavigateHome}
        onFindBooking={() => {
          setReserva(null);
          setError('');
          setCode('');
          onSearchCode('');
        }}
        onLogin={onRequestLogin}
        isAuthenticated={isAuthenticated}
      />

      <main className="mr">
        <section className="mr-buscar">
          <span className="mr-ico" aria-hidden="true">
            <CodeIcon />
          </span>
          <h1>Encuentra tu experiencia</h1>
          <p>Escribí el código que recibiste al reservar para ver los detalles y el estado de tu pago.</p>
          <form
            className="mr-form"
            onSubmit={(e) => {
              e.preventDefault();
              search(code);
            }}
          >
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="INV-AB12-CD34"
              aria-label="Código de reserva"
              autoComplete="off"
              spellCheck={false}
              autoCapitalize="characters"
            />
            <button type="submit" className="btn btn-naranja" disabled={loading}>
              {loading ? 'Buscando…' : 'Buscar'}
            </button>
          </form>
          {error && (
            <p className="mr-error" role="alert">
              {error}
            </p>
          )}
          {myCodes.length > 0 && (
            <div className="mr-mis">
              <small>Reservaste desde este dispositivo:</small>
              <div>
                {myCodes.map((c) => (
                  <button key={c} type="button" onClick={() => search(c)} className="mr-chip">
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {reserva && estado && (
          <section className="mr-resultado" aria-live="polite">
            <div
              className="mr-estado"
              style={{ background: estado.bg, color: estado.text, borderColor: estado.border }}
            >
              <small>Estado de tu reserva</small>
              <b>{realizada ? 'Realizada' : estado.label}</b>
              <span>
                {realizada ? '¡Gracias por vivir esta experiencia con INVITÁ!' : estado.descripcion}
              </span>
            </div>

            <div className="mr-grid">
              <article className="mr-exp">
                <button
                  type="button"
                  className="mr-exp-foto"
                  onClick={() => onSelectExperience(reserva.experienciaId)}
                  aria-label={`Ver ${reserva.experienciaTitulo}`}
                >
                  <ResilientImage
                    src={exp?.imagenPrincipal || reserva.experienciaImagen || ''}
                    alt=""
                  />
                </button>
                <div className="mr-exp-info">
                  <span className="mr-codigo">{reserva.codigo}</span>
                  <h2>{reserva.experienciaTitulo}</h2>
                  {reserva.experienciaDestino && <p>{reserva.experienciaDestino}</p>}
                  <button
                    type="button"
                    className="mr-link"
                    onClick={() => onSelectExperience(reserva.experienciaId)}
                  >
                    Ver la experiencia →
                  </button>
                </div>
              </article>

              {reserva.estado !== 'cancelada' && (
                <ol className="mr-pasos">
                  {pasos.map((p) => (
                    <li key={p.label} className={p.hecho ? 'hecho' : ''}>
                      <span className="mr-paso-punto" aria-hidden="true">
                        {p.hecho ? '✓' : ''}
                      </span>
                      <div>
                        <b>{p.label}</b>
                        <small>{p.detalle}</small>
                      </div>
                    </li>
                  ))}
                </ol>
              )}

              <dl className="mr-datos">
                <div>
                  <dt>Fecha</dt>
                  <dd>{formatFechaReserva(reserva.fecha)}</dd>
                </div>
                {reserva.horario && (
                  <div>
                    <dt>Horario</dt>
                    <dd>{reserva.horario}</dd>
                  </div>
                )}
                <div>
                  <dt>Modalidad</dt>
                  <dd>{reserva.modalidad}</dd>
                </div>
                <div>
                  <dt>Punto de encuentro</dt>
                  <dd>{reserva.puntoSalida}</dd>
                </div>
                <div>
                  <dt>Personas</dt>
                  <dd>{reserva.personas}</dd>
                </div>
                <div>
                  <dt>A nombre de</dt>
                  <dd>
                    {reserva.clienteNombre}
                    {reserva.correoParcial && <small> · {reserva.correoParcial}</small>}
                  </dd>
                </div>
                <div>
                  <dt>Total</dt>
                  <dd>{formatGTQ(reserva.total)}</dd>
                </div>
                <div>
                  <dt>{reserva.plan === 'anticipo' ? 'Anticipo a pagar' : 'A pagar'}</dt>
                  <dd>
                    {formatGTQ(reserva.aPagar)}{' '}
                    <small>
                      · {reserva.metodoPago === 'transferencia' ? 'Transferencia' : 'Tarjeta'}
                    </small>
                  </dd>
                </div>
              </dl>
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
