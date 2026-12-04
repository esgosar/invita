import React, { useEffect, useState } from 'react';
import type { Experience, NuevoInteres, TipoReserva } from '../types/cms';
import { TIPOS_RESERVA, getTiposOfrecidos } from '../utils/cmsLogic';

interface InterestModalProps {
  experience: Experience;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (nuevo: NuevoInteres) => Promise<void>;
}

/** "Me interesa": deja tus datos para que el anfitrión te avise cuando haya fecha. */
export const InterestModal: React.FC<InterestModalProps> = ({ experience, isOpen, onClose, onSubmit }) => {
  const tipos = getTiposOfrecidos(experience);
  const [nombre, setNombre] = useState('');
  const [contacto, setContacto] = useState('');
  const [personas, setPersonas] = useState(1);
  const [tipo, setTipo] = useState<TipoReserva>(tipos[0].tipo);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setSent(false);
    try {
      const saved = JSON.parse(localStorage.getItem('invita-cliente') || '{}');
      if (saved.nombre && !nombre) setNombre(`${saved.nombre} ${saved.apellido || ''}`.trim());
      if (saved.telefono && !contacto) setContacto(`${saved.prefijo || ''} ${saved.telefono}`.trim());
    } catch {
      // sin datos guardados
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  const maxPersonas = tipo === 'individual' ? 1 : Math.max(1, experience.cuposTotales || 1);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nombre.trim().length < 2) return setError('Escribí tu nombre.');
    const c = contacto.trim();
    if (c.replace(/\D/g, '').length < 8 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) {
      return setError('Dejá un WhatsApp o un correo para avisarte.');
    }
    setSending(true);
    setError('');
    try {
      await onSubmit({
        experienciaId: experience.id,
        nombre: nombre.trim(),
        contacto: c,
        personas: Math.min(personas, maxPersonas),
        tipo,
        mensaje: mensaje.trim() || undefined,
      });
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar. Intentá de nuevo.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="interes-fondo" role="dialog" aria-modal="true" aria-labelledby="interes-titulo" onClick={onClose}>
      <div className="interes" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="interes-cerrar" aria-label="Cerrar" onClick={onClose}>
          <svg viewBox="0 0 24 24">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>

        {sent ? (
          <div className="interes-ok">
            <span className="interes-ok-ico" aria-hidden="true">
              ✓
            </span>
            <h2 id="interes-titulo">¡Listo, {nombre.split(' ')[0]}!</h2>
            <p>
              Le avisamos a tu anfitrión que te interesa <b>{experience.titulo}</b>. Cuando haya fecha, te
              escribe a <b>{contacto}</b>.
            </p>
            <button type="button" className="btn btn-naranja" onClick={onClose}>
              Listo
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <h2 id="interes-titulo">Me interesa</h2>
            <p className="interes-sub">
              Todavía no hay fecha para <b>{experience.titulo}</b>. Dejá tus datos y el anfitrión te avisa
              cuando abra una. No pagás nada ahora.
            </p>

            <label className="interes-campo">
              <span>Tu nombre</span>
              <input value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" />
            </label>
            <label className="interes-campo">
              <span>WhatsApp o correo</span>
              <input
                value={contacto}
                onChange={(e) => setContacto(e.target.value)}
                placeholder="+502 5555 5555 o tu@correo.com"
                autoComplete="tel"
              />
            </label>

            {tipos.length > 1 && (
              <fieldset className="interes-campo">
                <legend>¿Cómo te gustaría ir?</legend>
                <div className="interes-tipos">
                  {tipos.map((t) => (
                    <button
                      key={t.tipo}
                      type="button"
                      aria-pressed={tipo === t.tipo}
                      className={tipo === t.tipo ? 'on' : ''}
                      onClick={() => setTipo(t.tipo)}
                    >
                      {TIPOS_RESERVA.find((x) => x.id === t.tipo)?.label}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {maxPersonas > 1 && (
              <div className="interes-campo interes-fila">
                <span>¿Cuántas personas?</span>
                <div className="stepper">
                  <button type="button" aria-label="Quitar uno" disabled={personas <= 1} onClick={() => setPersonas((p) => Math.max(1, p - 1))}>
                    −
                  </button>
                  <output>{Math.min(personas, maxPersonas)}</output>
                  <button
                    type="button"
                    aria-label="Agregar uno"
                    disabled={personas >= maxPersonas}
                    onClick={() => setPersonas((p) => Math.min(maxPersonas, p + 1))}
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            <label className="interes-campo">
              <span>¿Algo que el anfitrión deba saber? (opcional)</span>
              <textarea
                rows={2}
                value={mensaje}
                onChange={(e) => setMensaje(e.target.value)}
                placeholder="Ej. Podemos cualquier fin de semana de enero."
              />
            </label>

            {error && (
              <p className="interes-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="btn btn-naranja interes-enviar" disabled={sending}>
              {sending ? 'Enviando…' : 'Avisarme cuando haya fecha'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
