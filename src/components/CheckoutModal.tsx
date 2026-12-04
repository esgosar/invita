import React, { useEffect, useRef, useState } from 'react';
import type {
  ElementType,
  Experience,
  Host,
  NuevaReserva,
  ReservaPublica,
  TipoReserva,
} from '../types/cms';
import { TIPOS_RESERVA } from '../utils/cmsLogic';
import { ESTADOS_RESERVA, toIsoDate } from '../utils/reservas';
import { formatGTQ } from '../utils/cmsLogic';
import {
  computeReservationTotals,
  ELEMENT_PROTOCOLS,
  type ExperienceModality,
  type PickupPoint,
} from '../utils/experienceDetails';
import { ResilientImage } from './ResilientImage';

interface CheckoutModalProps {
  isOpen: boolean;
  experience: Experience;
  confirmedHosts: Host[];
  modality: ExperienceModality;
  pickupPoint: PickupPoint;
  departureDate: Date;
  timeSlot?: string;
  personas: number;
  /** Tipo de reserva elegido (grupo público, privado o individual). */
  tipo?: TipoReserva;
  unitPrice: number;
  cancellationPolicy: string;
  onClose: () => void;
  onReservationConfirmed: (nueva: NuevaReserva) => Promise<ReservaPublica>;
  /** Abre la página de estado de la reserva. */
  onViewBooking?: (codigo: string) => void;
  /** "Punto de recogida" o "Punto de encuentro". */
  puntoLabel?: string;
  onToast?: (msg: string) => void;
}

interface ClientFormState {
  nombre: string;
  apellido: string;
  correo: string;
  prefijo: string;
  telefono: string;
  nota: string;
}

const DIAS_LARGOS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES_LARGOS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

function formatLongDate(date: Date): string {
  return `${DIAS_LARGOS[date.getDay()]} ${date.getDate()} de ${MESES_LARGOS[date.getMonth()]}`;
}

function readSavedClient(): Partial<ClientFormState> {
  try {
    const raw = localStorage.getItem('invita-cliente');
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  experience,
  confirmedHosts,
  modality,
  pickupPoint,
  departureDate,
  timeSlot,
  personas,
  tipo = 'publico',
  unitPrice,
  cancellationPolicy,
  onClose,
  onReservationConfirmed,
  onViewBooking,
  puntoLabel = 'Punto de encuentro',
  onToast,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [paymentPlan, setPaymentPlan] = useState<'total' | 'anticipo'>('total');
  const [paymentMethod, setPaymentMethod] = useState<'tarjeta' | 'transferencia'>('tarjeta');
  const [client, setClient] = useState<ClientFormState>(() => ({
    nombre: '',
    apellido: '',
    correo: '',
    prefijo: '+502',
    telefono: '',
    nota: '',
    ...readSavedClient(),
  }));
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedRisks, setAcceptedRisks] = useState(false);
  const [termsError, setTermsError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [bookingCode, setBookingCode] = useState('');
  const [confirmedPersonas, setConfirmedPersonas] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState('');

  const bodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setPaymentPlan('total');
    setPaymentMethod('tarjeta');
    setClientErrors({});
    setAcceptedTerms(false);
    setAcceptedRisks(false);
    setTermsError('');
    setProcessing(false);
    setBookingCode('');
    setConfirmedPersonas(null);
    setSubmitError('');
    setClient({
      nombre: '',
      apellido: '',
      correo: '',
      prefijo: '+502',
      telefono: '',
      nota: '',
      ...readSavedClient(),
    });
  }, [isOpen, experience.id]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
  }, [step, isOpen]);

  if (!isOpen) return null;

  const hostNames =
    confirmedHosts.length > 0
      ? confirmedHosts.map((h) => h.nombre).join(' + ')
      : 'INVITÁ';

  const elementMeta =
    ELEMENT_PROTOCOLS[experience.elemento as ElementType] || ELEMENT_PROTOCOLS.Fuego;

  const effectivePersonas =
    step === 3 && confirmedPersonas !== null ? confirmedPersonas : personas;
  const pricing = computeReservationTotals(unitPrice, effectivePersonas, paymentPlan);

  const validateStep1 = (data: ClientFormState): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (data.nombre.trim().length < 2) errs.nombre = 'Escribí tu nombre.';
    if (data.apellido.trim().length < 2) errs.apellido = 'Escribí tu apellido.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.correo.trim())) {
      errs.correo = 'Revisá tu correo.';
    }
    if (data.telefono.replace(/\D/g, '').length < 8) {
      errs.telefono = 'Necesitamos 8 dígitos.';
    }
    return errs;
  };

  const handleStep1Submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateStep1(client);
    setClientErrors(errs);
    if (Object.keys(errs).length > 0) return;

    try {
      const { nota: _ignored, ...rest } = client;
      localStorage.setItem('invita-cliente', JSON.stringify(rest));
    } catch {
      // ignore storage errors
    }
    setStep(2);
  };

  const handleConfirmPayment = async () => {
    if (!acceptedTerms || !acceptedRisks) {
      setTermsError(
        !acceptedTerms
          ? 'Para continuar, aceptá los términos.'
          : 'Para continuar, confirmá que entendés los riesgos.',
      );
      return;
    }
    setTermsError('');
    setSubmitError('');
    setProcessing(true);
    const totals = computeReservationTotals(unitPrice, personas, paymentPlan);
    try {
      const reserva = await onReservationConfirmed({
        experienciaId: experience.id,
        tipo,
        fecha: toIsoDate(departureDate),
        horario: timeSlot,
        modalidad: modality.nombre,
        puntoSalida: pickupPoint.nombre,
        personas,
        precioUnitario: unitPrice,
        total: totals.total,
        aPagar: totals.aPagar,
        plan: paymentPlan,
        metodoPago: paymentMethod,
        cliente: {
          nombre: client.nombre.trim(),
          apellido: client.apellido.trim(),
          correo: client.correo.trim(),
          telefono: `${client.prefijo} ${client.telefono}`.trim(),
        },
        nota: client.nota.trim() || undefined,
      });
      setConfirmedPersonas(personas);
      setBookingCode(reserva.codigo);
      setStep(3);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'No pudimos completar la reserva. Intentá de nuevo.',
      );
    } finally {
      setProcessing(false);
    }
  };

  const copyText = (value: string) => {
    navigator.clipboard?.writeText(value);
    onToast?.('Copiado');
  };

  const whatsappSummary = `¡Hola! Reservé "${experience.titulo}" con ${hostNames} para el ${formatLongDate(departureDate)}${timeSlot ? ` a las ${timeSlot}` : ''} (${effectivePersonas} ${effectivePersonas === 1 ? 'persona' : 'personas'}). Código ${bookingCode}.`;

  return (
    <div
      className="ck abierto"
      data-paso={step}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ckTitulo"
    >
      <div className="ck-fondo" onClick={onClose} />
      <section className="ck-hoja">
        <header className="ck-cabeza">
          <button
            type="button"
            className="ck-icono"
            id="ckAtras"
            aria-label="Volver"
            onClick={() => {
              if (step === 2) setStep(1);
              else if (step === 1) onClose();
            }}
          >
            <svg viewBox="0 0 24 24">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>

          <div className="ck-titulos">
            <b id="ckTitulo">{step < 3 ? 'Completá tu reserva' : '¡Listo!'}</b>
            <small id="ckPaso">
              {step < 3
                ? `Paso ${step} de 2 · ${step === 1 ? 'Tus datos' : 'Pago'}`
                : 'Reserva registrada · pendiente de pago'}
            </small>
          </div>

          <button
            type="button"
            className="ck-icono"
            aria-label="Cerrar"
            onClick={onClose}
          >
            <svg viewBox="0 0 24 24">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </header>

        <div className="ck-barra">
          <i style={{ width: step === 1 ? '50%' : '100%' }} />
        </div>

        <div className="ck-cuerpo" ref={bodyRef}>
          <div className="ck-contenido">
            {step === 1 && (
              <>
                <section className="ck-sec">
                  <h2>¿Quién reserva?</h2>
                  <p className="ck-sub">
                    Te mandamos la confirmación y te agregamos al grupo de WhatsApp de la experiencia.
                  </p>
                  <form id="ckForm" onSubmit={handleStep1Submit} noValidate>
                    <div className="ck-fila">
                      <div className={`ck-campo${clientErrors.nombre ? ' error' : ''}`}>
                        <label htmlFor="ck-nombre">Nombre</label>
                        <input
                          id="ck-nombre"
                          name="nombre"
                          type="text"
                          autoComplete="given-name"
                          value={client.nombre}
                          onChange={(e) => {
                            const next = { ...client, nombre: e.target.value };
                            setClient(next);
                            if (clientErrors.nombre) setClientErrors(validateStep1(next));
                          }}
                        />
                        <p className="ck-error">{clientErrors.nombre || ''}</p>
                      </div>

                      <div className={`ck-campo${clientErrors.apellido ? ' error' : ''}`}>
                        <label htmlFor="ck-apellido">Apellido</label>
                        <input
                          id="ck-apellido"
                          name="apellido"
                          type="text"
                          autoComplete="family-name"
                          value={client.apellido}
                          onChange={(e) => {
                            const next = { ...client, apellido: e.target.value };
                            setClient(next);
                            if (clientErrors.apellido) setClientErrors(validateStep1(next));
                          }}
                        />
                        <p className="ck-error">{clientErrors.apellido || ''}</p>
                      </div>
                    </div>

                    <div className={`ck-campo${clientErrors.correo ? ' error' : ''}`}>
                      <label htmlFor="ck-correo">Correo electrónico</label>
                      <input
                        id="ck-correo"
                        name="correo"
                        type="email"
                        inputMode="email"
                        autoCapitalize="off"
                        autoComplete="email"
                        value={client.correo}
                        onChange={(e) => {
                          const next = { ...client, correo: e.target.value };
                          setClient(next);
                          if (clientErrors.correo) setClientErrors(validateStep1(next));
                        }}
                      />
                      <p className="ck-error">{clientErrors.correo || ''}</p>
                    </div>

                    <div className={`ck-campo${clientErrors.telefono ? ' error' : ''}`}>
                      <label htmlFor="ck-telefono">WhatsApp</label>
                      <div className="ck-tel">
                        <input
                          name="prefijo"
                          value={client.prefijo}
                          aria-label="Código de país"
                          inputMode="tel"
                          maxLength={5}
                          onChange={(e) =>
                            setClient({ ...client, prefijo: e.target.value })
                          }
                        />
                        <input
                          id="ck-telefono"
                          name="telefono"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel-national"
                          placeholder="5555 1234"
                          value={client.telefono}
                          onChange={(e) => {
                            const next = { ...client, telefono: e.target.value };
                            setClient(next);
                            if (clientErrors.telefono) setClientErrors(validateStep1(next));
                          }}
                        />
                      </div>
                      <p className="ck-error">{clientErrors.telefono || ''}</p>
                    </div>
                  </form>
                </section>

                <section className="ck-sec">
                  <h2>¿Algo que tu anfitrión deba saber?</h2>
                  <textarea
                    className="ck-area"
                    rows={3}
                    placeholder="Opcional: alergias, si alquilás equipo, si vas por primera vez…"
                    value={client.nota}
                    onChange={(e) => setClient({ ...client, nota: e.target.value })}
                  />
                </section>
              </>
            )}

            {step === 2 && (
              <>
                <section className="ck-sec">
                  <h2>¿Cuánto pagás hoy?</h2>
                  <div className="ck-opciones">
                    <label
                      className={`ck-opcion${paymentPlan === 'total' ? ' on' : ''}`}
                    >
                      <input
                        type="radio"
                        name="pago"
                        value="total"
                        checked={paymentPlan === 'total'}
                        onChange={() => setPaymentPlan('total')}
                      />
                      <span className="ck-radio" />
                      <span className="ck-opcion-txt">
                        <b>Pago completo</b>
                        <small>Dejás todo cubierto.</small>
                      </span>
                      <span className="ck-opcion-lado">
                        {formatGTQ(pricing.total)}
                      </span>
                    </label>

                    <label
                      className={`ck-opcion${paymentPlan === 'anticipo' ? ' on' : ''}`}
                    >
                      <input
                        type="radio"
                        name="pago"
                        value="anticipo"
                        checked={paymentPlan === 'anticipo'}
                        onChange={() => setPaymentPlan('anticipo')}
                      />
                      <span className="ck-radio" />
                      <span className="ck-opcion-txt">
                        <b>Reservá con el 50%</b>
                        <small>El resto lo pagás el día de la experiencia.</small>
                      </span>
                      <span className="ck-opcion-lado">
                        {formatGTQ(pricing.anticipo)}
                      </span>
                    </label>
                  </div>
                </section>

                <section className="ck-sec">
                  <h2>Método de pago</h2>
                  <div className="ck-opciones">
                    <label
                      className={`ck-opcion${paymentMethod === 'tarjeta' ? ' on' : ''}`}
                    >
                      <input
                        type="radio"
                        name="metodo"
                        value="tarjeta"
                        checked={paymentMethod === 'tarjeta'}
                        onChange={() => setPaymentMethod('tarjeta')}
                      />
                      <span className="ck-radio" />
                      <span className="ck-opcion-txt">
                        <b>Tarjeta de crédito o débito</b>
                        <small>Visa, Mastercard</small>
                      </span>
                      <span className="ck-opcion-lado">
                        <svg viewBox="0 0 24 24">
                          <rect x="3" y="6" width="18" height="12" rx="3" />
                          <path d="M3 10.5h18M7 15h3" />
                        </svg>
                      </span>
                    </label>

                    <label
                      className={`ck-opcion${paymentMethod === 'transferencia' ? ' on' : ''}`}
                    >
                      <input
                        type="radio"
                        name="metodo"
                        value="transferencia"
                        checked={paymentMethod === 'transferencia'}
                        onChange={() => setPaymentMethod('transferencia')}
                      />
                      <span className="ck-radio" />
                      <span className="ck-opcion-txt">
                        <b>Transferencia o depósito</b>
                        <small>Te pedimos la boleta por WhatsApp</small>
                      </span>
                      <span className="ck-opcion-lado">
                        <svg viewBox="0 0 24 24">
                          <path d="M3 10 12 4l9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18" />
                        </svg>
                      </span>
                    </label>
                  </div>

                  <div id="ckMetodo">
                    {paymentMethod === 'tarjeta' ? (
                      <div className="ck-tarjeta">
                        <div className="ck-campo">
                          <label htmlFor="ck-num">Número de tarjeta</label>
                          <input
                            id="ck-num"
                            inputMode="numeric"
                            autoComplete="off"
                            placeholder="0000 0000 0000 0000"
                            maxLength={19}
                            value={cardNumber}
                            onChange={(e) => {
                              const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
                              setCardNumber(digits.replace(/(.{4})/g, '$1 ').trim());
                            }}
                          />
                        </div>
                        <div className="ck-fila">
                          <div className="ck-campo">
                            <label htmlFor="ck-ven">Vencimiento</label>
                            <input
                              id="ck-ven"
                              inputMode="numeric"
                              autoComplete="off"
                              placeholder="MM/AA"
                              maxLength={5}
                              value={cardExpiry}
                              onChange={(e) => {
                                const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                                setCardExpiry(
                                  digits.length > 2
                                    ? `${digits.slice(0, 2)}/${digits.slice(2)}`
                                    : digits,
                                );
                              }}
                            />
                          </div>
                          <div className="ck-campo">
                            <label htmlFor="ck-cvc">CVC</label>
                            <input
                              id="ck-cvc"
                              inputMode="numeric"
                              autoComplete="off"
                              placeholder="123"
                              maxLength={4}
                              value={cardCvc}
                              onChange={(e) =>
                                setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))
                              }
                            />
                          </div>
                        </div>
                        <p className="ck-demo">
                          <span>Demostración</span>Esta versión no procesa cobros reales: los
                          campos son ilustrativos.
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="ck-cuenta">
                          <div>
                            <small>Cuenta de custodia INVITÁ · Monetaria GTQ</small>
                            <b>000-000000-0</b>
                          </div>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => copyText('000-000000-0')}
                          >
                            Copiar
                          </button>
                        </div>
                        <p className="ck-demo">
                          <span>Ejemplo</span>Número de cuenta de muestra.
                        </p>
                      </>
                    )}
                  </div>
                </section>

                <section
                  className={`ck-sec ck-acepto${termsError ? ' error' : ''}`}
                >
                  <label className="ck-chk">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => {
                        setAcceptedTerms(e.target.checked);
                        if (e.target.checked && acceptedRisks) setTermsError('');
                      }}
                    />
                    <span className="ck-chk-caja">
                      <svg viewBox="0 0 16 16">
                        <path d="m3.5 8.5 3 3 6-7" />
                      </svg>
                    </span>
                    <span>
                      Acepto los <a href="#terminos" onClick={(e) => e.preventDefault()}>Términos y condiciones</a> y la{' '}
                      <a href="#privacidad" onClick={(e) => e.preventDefault()}>Política de privacidad</a>.
                    </span>
                  </label>

                  <label className="ck-chk">
                    <input
                      type="checkbox"
                      checked={acceptedRisks}
                      onChange={(e) => {
                        setAcceptedRisks(e.target.checked);
                        if (acceptedTerms && e.target.checked) setTermsError('');
                      }}
                    />
                    <span className="ck-chk-caja">
                      <svg viewBox="0 0 16 16">
                        <path d="m3.5 8.5 3 3 6-7" />
                      </svg>
                    </span>
                    <span>
                      Entiendo los riesgos de una experiencia de{' '}
                      <b>{elementMeta.label}</b> y declaro estar en condiciones de hacerla.
                    </span>
                  </label>
                  <p className="ck-error">{termsError}</p>
                </section>
                {submitError && (
                  <p className="ck-error ck-error-envio" role="alert">
                    {submitError}
                  </p>
                )}
              </>
            )}

            {step === 3 && (
              <>
                <section className="ck-sec ck-ok">
                  <span className="ck-ok-ico">
                    <svg viewBox="0 0 52 52">
                      <circle cx="26" cy="26" r="24" />
                      <path d="m15 27 8 8 15-17" />
                    </svg>
                  </span>
                  <h2>¡Ya sos parte de la mara, {client.nombre}!</h2>
                  <p className="ck-sub">
                    Tu lugar quedó apartado. Guardá tu código: con él podés ver el estado de tu
                    reserva en <b>Encuentra tu experiencia</b>.
                  </p>
                  <p className="ck-estado">
                    Estado: <b>{ESTADOS_RESERVA.pendiente_pago.label}</b>
                  </p>
                  <div className="ck-codigo">
                    <small>Código de reserva</small>
                    <b>{bookingCode}</b>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => copyText(bookingCode)}
                    >
                      Copiar
                    </button>
                  </div>
                </section>

                <section className="ck-sec">
                  <h2>Lo que sigue</h2>
                  <ol className="ck-pasos">
                    <li>
                      <b>Tu anfitrión confirma el pago</b>
                      <span>
                        {paymentMethod === 'transferencia'
                          ? 'Transferí y mandá la foto de tu boleta por WhatsApp con tu código. '
                          : ''}
                        Cuando lo confirme, tu reserva pasa a "Pagada".
                      </span>
                    </li>
                    <li>
                      <b>Te sumamos al grupo</b>
                      <span>Tu anfitrión te escribe por WhatsApp 48 h antes.</span>
                    </li>
                    <li>
                      <b>Llegá al {puntoLabel.toLowerCase()}</b>
                      <span>{pickupPoint.nombre}, a la hora indicada.</span>
                    </li>
                    <li>
                      <b>Viví la experiencia</b>
                      <span>Después liberamos el pago a tu anfitrión.</span>
                    </li>
                  </ol>
                </section>
              </>
            )}
          </div>

          <aside className="ck-resumen">
            <div className="ckr-exp">
              <ResilientImage src={experience.imagenPrincipal} alt={experience.titulo} />
              <div>
                <b>{experience.titulo}</b>
                <small>con {hostNames}</small>
              </div>
            </div>

            <ul className="ckr-lista">
              <li>
                <span>Fecha</span>
                <b>{formatLongDate(departureDate)}</b>
              </li>
              {timeSlot && (
                <li>
                  <span>Horario</span>
                  <b>{timeSlot}</b>
                </li>
              )}
              <li>
                <span>Tipo</span>
                <b>{TIPOS_RESERVA.find((t) => t.id === tipo)?.label}</b>
              </li>
              <li>
                <span>Modalidad</span>
                <b>{modality.nombre}</b>
              </li>
              <li>
                <span>{puntoLabel.replace('Punto de ', '').replace(/^./, (c) => c.toUpperCase())}</span>
                <b>{pickupPoint.nombre}</b>
              </li>
              <li>
                <span>Personas</span>
                <b>{effectivePersonas}</b>
              </li>
            </ul>

            <div className="ckr-total">
              <div>
                <span>
                  {effectivePersonas} × {formatGTQ(unitPrice)}
                </span>
                <span>{formatGTQ(pricing.total)}</span>
              </div>
              {step >= 2 && paymentPlan === 'anticipo' && (
                <>
                  <div>
                    <span>Pagás hoy (50%)</span>
                    <span>{formatGTQ(pricing.anticipo)}</span>
                  </div>
                  <div className="ckr-resto">
                    <span>Resto el día de la experiencia</span>
                    <span>{formatGTQ(pricing.resto)}</span>
                  </div>
                </>
              )}
              <div className="ckr-final">
                <span>{step >= 2 ? 'Total a pagar hoy' : 'Total'}</span>
                <b>{formatGTQ(step >= 2 ? pricing.aPagar : pricing.total)}</b>
              </div>
            </div>

            <p className="ckr-nota">
              <svg viewBox="0 0 24 24">
                <path d="M12 3l7 3v5c0 4.6-3 8.3-7 10-4-1.7-7-5.4-7-10V6z" />
                <path d="m8.8 12 2.2 2.2 4.3-4.4" />
              </svg>
              <span>
                {cancellationPolicy}. Tu pago queda resguardado por INVITÁ hasta el día de la experiencia.
              </span>
            </p>
          </aside>
        </div>

        <footer className="ck-pie">
          {step === 1 && (
            <>
              <div className="ck-pie-total">
                <small>Total</small>
                <b>{formatGTQ(pricing.total)}</b>
              </div>
              <button className="btn btn-naranja" type="submit" form="ckForm">
                Continuar al pago
              </button>
            </>
          )}

          {step === 2 && (
            <>
              <div className="ck-pie-total">
                <small>{paymentPlan === 'anticipo' ? 'Pagás hoy' : 'Total'}</small>
                <b>{formatGTQ(pricing.aPagar)}</b>
              </div>
              <button
                type="button"
                onClick={handleConfirmPayment}
                disabled={processing}
                className={`btn btn-naranja${!acceptedTerms || !acceptedRisks ? ' apagado' : ''}${processing ? ' cargando' : ''}`}
              >
                {processing ? (
                  <>
                    <span className="giro" />
                    Procesando…
                  </>
                ) : paymentMethod === 'tarjeta' ? (
                  `Pagar ${formatGTQ(pricing.aPagar)}`
                ) : (
                  'Confirmar reserva'
                )}
              </button>
            </>
          )}

          {step === 3 && (
            <>
              {onViewBooking && bookingCode && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => onViewBooking(bookingCode)}
                >
                  Ver estado de mi reserva
                </button>
              )}
              <a
                className="btn btn-ghost"
                href={`https://wa.me/?text=${encodeURIComponent(whatsappSummary)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Compartir por WhatsApp
              </a>
              <button type="button" className="btn btn-naranja" onClick={onClose}>
                Listo
              </button>
            </>
          )}
        </footer>
      </section>
    </div>
  );
};
