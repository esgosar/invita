import type { ElementType, Experience } from '../types/cms';
import {
  describeExigencia,
  format24hTo12h,
  formatAgeRange,
  getExigenciaScore,
} from './cmsLogic';

export interface PickupPoint {
  id: string;
  nombre: string;
  zona: string;
  lat: number;
  lng: number;
}

export interface ExperienceModality {
  id: string;
  nombre: string;
  desc: string;
  duracion: string;
  precios: Record<string, number>;
}

export interface ItineraryDay {
  dia: number;
  titulo: string;
  eventos: Array<[string, string, string]>;
}

export interface ExperienceQuickFacts {
  duracion: string;
  idiomas: string;
  edad: number;
  /** Texto del rango de edad ("De 10 a 60 años"). */
  edadTexto?: string;
  exigencia: number;
  grupo: string;
  cancelacion: string;
  recogida: boolean;
  desnivel: string;
  caminata: string;
}

export interface ExperienceDetailViewModel {
  galeria: string[];
  resumen: string;
  destacados: string[];
  datos: ExperienceQuickFacts;
  modalidades: ExperienceModality[];
  puntos: PickupPoint[];
  destinoCoord: { nombre: string; lat: number; lng: number };
  ruta?: Array<[number, number]>;
  paradas?: Array<{ nombre: string; lat: number; lng: number }>;
  itinerarios: Record<string, ItineraryDay[]>;
  incluye: string[];
  noIncluye: string[];
  llevar: string[];
  restricciones: string[];
  protocolo: string;
}

export interface UpcomingDepartureDate {
  fecha: Date;
  libres: number;
}

export const PICKUP_POINTS: Record<string, PickupPoint> = {
  russ: { id: 'russ', nombre: 'Russ Mall', zona: 'Calzada Roosevelt, Ciudad de Guatemala', lat: 14.6297, lng: -90.5565 },
  capital: { id: 'capital', nombre: 'Ciudad de Guatemala', zona: 'Punto exacto se confirma al reservar', lat: 14.6349, lng: -90.5069 },
  antigua: { id: 'antigua', nombre: 'Antigua Guatemala', zona: 'Parque Central', lat: 14.5572, lng: -90.7339 },
  chimal: { id: 'chimal', nombre: 'Interplaza Chimaltenango', zona: 'Chimaltenango', lat: 14.6611, lng: -90.8197 },
  soledad: { id: 'soledad', nombre: 'La Soledad', zona: 'Faldas del Volcán Acatenango', lat: 14.5190, lng: -90.8462 },
  sales: { id: 'sales', nombre: 'San Francisco de Sales', zona: 'Faldas del Volcán de Pacaya', lat: 14.3955, lng: -90.6202 },
  pana: { id: 'pana', nombre: 'Muelle de Panajachel', zona: 'Calle Santander, Panajachel', lat: 14.7406, lng: -91.1580 },
  palopo: { id: 'palopo', nombre: 'Santa Catarina Palopó', zona: 'Plaza del pueblo', lat: 14.7210, lng: -91.1340 },
  sanpedro: { id: 'sanpedro', nombre: 'Muelle de San Pedro', zona: 'San Pedro La Laguna', lat: 14.6950, lng: -91.2700 },
  aurora: { id: 'aurora', nombre: 'Aeropuerto La Aurora', zona: 'Hangares de aviación general', lat: 14.5833, lng: -90.5275 },
  lanquin: { id: 'lanquin', nombre: 'Lanquín', zona: 'Alta Verapaz', lat: 15.5767, lng: -89.9810 },
  coban: { id: 'coban', nombre: 'Cobán', zona: 'Parque Central', lat: 15.4700, lng: -90.3700 },
  arco: { id: 'arco', nombre: 'Arco de Santa Catalina', zona: 'Antigua Guatemala', lat: 14.5590, lng: -90.7340 },
  huehue: { id: 'huehue', nombre: 'Huehuetenango', zona: 'Terminal / Plaza Central', lat: 15.3197, lng: -91.4711 },
};

export const ELEMENT_PROTOCOLS: Record<ElementType, { label: string; color: string; protocolo: string }> = {
  Fuego: {
    label: 'Fuego',
    color: '#F97316',
    protocolo: 'Botiquín comprobable, radios en ruta y máximo de personas por guía.',
  },
  Aire: {
    label: 'Aire',
    color: '#38BDF8',
    protocolo: 'Licencias de vuelo vigentes, bitácora de mantenimiento y póliza contra terceros.',
  },
  Agua: {
    label: 'Agua',
    color: '#0284C7',
    protocolo: 'Chalecos salvavidas certificados e inspección mecánica de lanchas y kayaks.',
  },
  Tierra: {
    label: 'Tierra',
    color: '#10B981',
    protocolo: 'Botiquín de primeros auxilios, radios de comunicación y guías por grupo.',
  },
  Espíritu: {
    label: 'Éter',
    color: '#8B5CF6',
    protocolo: 'Permisos comunitarios en sitios sagrados y estándares de higiene gastronómica.',
  },
};

export const SAMPLE_REVIEWS = [
  {
    nombre: 'Explorador/a de ejemplo',
    fecha: 'Ejemplo',
    nota: 5,
    texto: 'Así se verá una reseña real: qué te gustó, cómo fue el guía y si lo recomendás a la mara.',
  },
  {
    nombre: 'Explorador/a de ejemplo',
    fecha: 'Ejemplo',
    nota: 5,
    texto: 'Las reseñas aparecen aquí cuando las personas viven su experiencia en INVITÁ.',
  },
];

interface CuratedDetailEntry {
  galeria: string[];
  resumen: string;
  destacados: string[];
  datos: ExperienceQuickFacts;
  modalidades: ExperienceModality[];
  puntosIds: string[];
  destino: { nombre: string; lat: number; lng: number };
  ruta?: Array<[number, number]>;
  paradas?: Array<{ nombre: string; lat: number; lng: number }>;
  itinerarios: Record<string, ItineraryDay[]>;
  incluye: string[];
  noIncluye: string[];
  llevar: string[];
  restricciones: string[];
}

const CURATED_DETAILS: Record<string, CuratedDetailEntry> = {
  acatenango: {
    galeria: ['/img/acatenango.webp', '/img/fuego2.webp', '/img/momento7.webp', '/img/momento1.webp', '/img/santamaria.webp'],
    resumen: 'El Volcán Acatenango (3,976 m) es el mejor mirador del Volcán de Fuego, uno de los más activos de Centroamérica. Subís acompañado por guías locales, dormís en la montaña si elegís camping y ves las erupciones de frente, al atardecer o al amanecer. Una de esas salidas que se cuentan por años.',
    destacados: ['Ves las erupciones del Volcán de Fuego de frente', 'Atardecer o amanecer sobre un mar de nubes a casi 4,000 m', 'Opción de acampar en la montaña con la mara', 'Guías certificados en primeros auxilios y radio en ruta'],
    datos: { duracion: '1 a 2 días', idiomas: 'Español, inglés, portugués y lenguaje de señas', edad: 15, exigencia: 7, grupo: 'Máx. 14 personas', cancelacion: 'Cancelación gratis hasta 48 h antes', recogida: true, desnivel: '1,075 m', caminata: '8 horas' },
    modalidades: [
      { id: 'amanecer', nombre: 'Amanecer', desc: 'Ascenso nocturno para ver salir el sol en la cumbre.', duracion: '2 días · 1 noche', precios: { russ: 225, antigua: 225, chimal: 225, soledad: 150 } },
      { id: 'atardecer', nombre: 'Atardecer', desc: 'Subís de día y ves el atardecer con las erupciones.', duracion: '1 día', precios: { russ: 200, antigua: 200, chimal: 180, soledad: 160 } },
      { id: 'camping', nombre: 'Atardecer y camping', desc: 'Atardecer, noche en la montaña y erupciones toda la noche.', duracion: '2 días · 1 noche', precios: { russ: 300, antigua: 300, chimal: 280, soledad: 260 } },
    ],
    puntosIds: ['russ', 'antigua', 'chimal', 'soledad'],
    destino: { nombre: 'Cumbre del Acatenango', lat: 14.5009, lng: -90.8762 },
    itinerarios: {
      amanecer: [
        { dia: 1, titulo: 'Traslado y ascenso nocturno', eventos: [['6:00 pm', 'Russ Mall', 'Salida desde el centro comercial, Calzada Roosevelt.'], ['7:30 pm', 'Antigua Guatemala', 'Punto de paso.'], ['8:30 pm', 'Interplaza Chimaltenango', 'Punto de paso.'], ['9:30 pm', 'Aldea La Soledad', 'Llegada a las faldas del volcán.'], ['10:00 pm', 'Inicio del ascenso', 'Comienza la caminata guiada hacia la cumbre.']] },
        { dia: 2, titulo: 'Amanecer en la cumbre y descenso', eventos: [['5:30 am', 'Cumbre', 'Amanecer y erupciones del Volcán de Fuego.'], ['7:30 am', 'Descenso', 'Podés bajarte en Antigua, Chimaltenango o Russ Mall.']] },
      ],
      atardecer: [
        { dia: 1, titulo: 'Ascenso y atardecer', eventos: [['6:00 am', 'Russ Mall', 'Salida desde el centro comercial, Calzada Roosevelt.'], ['7:00 am', 'Antigua Guatemala', 'Punto de paso.'], ['8:00 am', 'Interplaza Chimaltenango', 'Punto de paso.'], ['8:45 am', 'Aldea La Soledad', 'Llegada a las faldas del volcán.'], ['9:00 am', 'Inicio del ascenso', 'Comienza la caminata guiada.'], ['4:30 pm', 'Cumbre', 'Atardecer y erupciones del Volcán de Fuego.'], ['6:00 pm', 'Descenso', 'Regreso con paradas en el camino.']] },
      ],
      camping: [
        { dia: 1, titulo: 'Ascenso y atardecer', eventos: [['6:00 am', 'Russ Mall', 'Salida desde el centro comercial, Calzada Roosevelt.'], ['7:00 am', 'Antigua Guatemala', 'Punto de paso.'], ['8:00 am', 'Interplaza Chimaltenango', 'Punto de paso.'], ['8:45 am', 'Aldea La Soledad', 'Llegada a las faldas del volcán.'], ['9:00 am', 'Inicio del ascenso', 'Caminata guiada hacia la zona de camping.'], ['4:00 pm', 'Zona de camping', 'Llegada y armado de tiendas.'], ['4:30 pm', 'Cumbre', 'Atardecer y erupciones del Volcán de Fuego.'], ['6:00 pm', 'Campamento', 'Cena por tu cuenta y noche frente al volcán.']] },
        { dia: 2, titulo: 'Descenso', eventos: [['7:00 am', 'Levantamiento del campamento', 'Desayuno y recogida del equipo.'], ['7:30 am', 'Descenso', 'Podés bajarte en Antigua, Chimaltenango o Russ Mall.']] },
      ],
    },
    incluye: ['Transporte de ida y vuelta', 'Guía bilingüe durante toda la ruta', 'Recogida en el punto elegido', 'Snacks'],
    noIncluye: ['Entrada al volcán (Q50 residentes / Q100 extranjeros)', 'Agua y comidas principales', 'Alquiler de equipo (carpa, saco, bastones) con costo extra'],
    llevar: ['Ropa abrigada por capas', 'Botas de senderismo', 'Linterna frontal', 'Gorro y guantes', 'Bloqueador y lentes', '2 a 3 litros de agua', 'Comida extra'],
    restricciones: ['Edad mínima: 15 años', 'No recomendado en embarazo', 'No recomendado con problemas cardíacos o de movilidad', 'Se necesita condición física razonable'],
  },
  pacaya: {
    galeria: ['/img/momento7.webp', '/img/acatenango.webp', '/img/fuego2.webp', '/img/momento1.webp', '/img/santamaria.webp'],
    resumen: 'El Volcán de Pacaya (2,552 m) es uno de los volcanes activos más accesibles de Guatemala. La subida es corta, entre arena volcánica y campos de lava petrificada, hasta la meseta del cráter Mackenney. Allí asás malvaviscos con el calor de las rocas mientras ves el paisaje lunar. Ideal para tu primera salida.',
    destacados: ['Caminás sobre campos de lava petrificada', 'Asás malvaviscos con el calor del volcán', 'Subida corta: apta para principiantes y familias', 'Atardecer o amanecer con vista a Agua, Fuego y Acatenango'],
    datos: { duracion: '1 día', idiomas: 'Español e inglés', edad: 5, exigencia: 3, grupo: 'Máx. 16 personas', cancelacion: 'Cancelación gratis hasta 72 h antes', recogida: true, desnivel: '350 m', caminata: '1 a 1.5 horas' },
    modalidades: [
      { id: 'atardecer', nombre: 'Atardecer', desc: 'Subís por la tarde y bajás de noche viendo el brillo de la lava.', duracion: '1 día', precios: { russ: 200, antigua: 200, sales: 160 } },
      { id: 'amanecer', nombre: 'Amanecer', desc: 'Ascenso nocturno para el amanecer en la meseta.', duracion: '1 noche', precios: { russ: 200, sales: 150 } },
      { id: 'camping', nombre: 'Atardecer y camping', desc: 'Noche en la meseta del volcán.', duracion: '2 días · 1 noche', precios: { russ: 300, antigua: 300, sales: 260 } },
    ],
    puntosIds: ['russ', 'antigua', 'sales'],
    destino: { nombre: 'Meseta del cráter Mackenney', lat: 14.3814, lng: -90.6011 },
    itinerarios: {
      atardecer: [{ dia: 1, titulo: 'Ascenso y atardecer', eventos: [['12:00 pm', 'Russ Mall', 'Salida desde Calzada Roosevelt.'], ['12:45 pm', 'Antigua Guatemala', 'Punto de paso.'], ['1:30 pm', 'San Francisco de Sales', 'Llegada a las faldas del volcán.'], ['2:00 pm', 'Inicio del ascenso', 'Caminata guiada entre arena volcánica.'], ['4:00 pm', 'Campos de lava', 'Malvaviscos y fotos en la meseta.'], ['5:45 pm', 'Atardecer', 'Vista a los volcanes de Agua, Fuego y Acatenango.'], ['7:00 pm', 'Descenso y regreso', 'Llegada estimada a la capital: 9:00 pm.']] }],
      amanecer: [
        { dia: 1, titulo: 'Traslado y ascenso nocturno', eventos: [['1:00 am', 'Russ Mall', 'Salida desde Calzada Roosevelt.'], ['2:30 am', 'San Francisco de Sales', 'Llegada a las faldas del volcán.'], ['3:00 am', 'Inicio del ascenso', 'Caminata guiada hacia la meseta.']] },
        { dia: 2, titulo: 'Amanecer y descenso', eventos: [['5:00 am', 'Meseta', 'Amanecer y campos de lava.'], ['7:00 am', 'Descenso', 'Podés bajarte en Antigua o Russ Mall.']] },
      ],
    },
    incluye: ['Transporte de ida y vuelta', 'Guía bilingüe', 'Recogida en el punto elegido', 'Snacks y malvaviscos'],
    noIncluye: ['Entrada al parque (Q30 nacionales / Q100 extranjeros)', 'Agua', 'Bastón de caminata (Q10 en la entrada)'],
    llevar: ['Zapatos cerrados', 'Chumpa o sudadero', 'Linterna', 'Agua', 'Bloqueador'],
    restricciones: ['Edad mínima: 5 años', 'No recomendado con problemas respiratorios'],
  },
  tikal: {
    galeria: ['/img/momento6.webp', '/img/momento3.webp', '/img/momento4.webp', '/img/sanpedro.webp', '/img/momento2.webp'],
    resumen: 'Salimos de noche desde la Ciudad de Guatemala y despertamos en Petén para recorrer Tikal con tiempo, entre templos, plazas y selva. Por la tarde llegamos a la isla de Flores para ver el atardecer sobre el lago. El domingo nadamos en el Cráter Azul y seguimos hasta Río Dulce antes de regresar a la capital el lunes.',
    destacados: ['Templos mayas de Tikal entre la selva', 'Atardecer sobre el lago Petén Itzá en la isla de Flores', 'Nado en las aguas transparentes del Cráter Azul', 'Noche en Río Dulce y vista del Castillo de San Felipe'],
    datos: { duracion: '4 días · 3 noches', idiomas: 'Español', edad: 8, exigencia: 4, grupo: 'Máx. 12 personas', cancelacion: 'Cancelación gratis hasta 7 días antes', recogida: true, desnivel: '—', caminata: 'Recorridos a pie de 2 a 5 horas' },
    modalidades: [{ id: 'ruta', nombre: 'Ruta completa', desc: 'Tikal, Flores, Cráter Azul y Río Dulce.', duracion: '4 días · 3 noches', precios: { capital: 1450 } }],
    puntosIds: ['capital'],
    destino: { nombre: 'Parque Nacional Tikal', lat: 17.2220, lng: -89.6237 },
    ruta: [[14.6349, -90.5069], [17.2220, -89.6237], [16.9300, -89.8920], [16.30, -90.17], [15.6640, -88.9950], [14.6349, -90.5069]],
    paradas: [{ nombre: 'Isla de Flores', lat: 16.9300, lng: -89.8920 }, { nombre: 'Cráter Azul', lat: 16.30, lng: -90.17 }, { nombre: 'Río Dulce', lat: 15.6640, lng: -88.9950 }],
    itinerarios: {
      ruta: [
        { dia: 1, titulo: 'Viernes · Salida nocturna', eventos: [['8:00 pm', 'Ciudad de Guatemala', 'Abordamos el bus.'], ['8:30 pm – 6:00 am', 'Viaje a Petén', 'Noche en bus con paradas en el camino.']] },
        { dia: 2, titulo: 'Sábado · Tikal e isla de Flores', eventos: [['7:30 am – 2:30 pm', 'Parque Nacional Tikal', 'Entrada incluida. Templos, plazas y senderos en la selva.'], ['4:00 pm – 9:30 pm', 'Isla de Flores', 'Atardecer sobre el lago y tiempo libre.'], ['10:00 pm', 'Hospedaje', 'Noche incluida.']] },
        { dia: 3, titulo: 'Domingo · Cráter Azul y Río Dulce', eventos: [['4:30 am', 'Desayuno incluido', 'En el hospedaje.'], ['8:30 am – 10:30 am', 'Cráter Azul', 'Nado, peces y fotos.'], ['6:30 pm – 11:00 pm', 'Río Dulce', 'Tiempo libre y cena por tu cuenta.'], ['11:00 pm', 'Regreso', 'Salida nocturna a la capital.']] },
        { dia: 4, titulo: 'Lunes · Llegada', eventos: [['5:00 – 6:00 am', 'Ciudad de Guatemala', 'Llegada estimada.']] },
      ],
    },
    incluye: ['Bus en todos los traslados', 'Entrada a Tikal', 'Una noche de hospedaje', 'Desayuno del domingo', 'Fotografías de la experiencia'],
    noIncluye: ['Entradas al Cráter Azul y al Castillo de San Felipe', 'Lancha al Cráter Azul', 'Comidas, excepto el desayuno del domingo'],
    llevar: ['DPI o pasaporte', 'Efectivo', 'Traje de baño y toalla', 'Zapatos cómodos', 'Repelente y bloqueador', 'Agua pura'],
    restricciones: ['Menores de edad viajan con un adulto responsable'],
  },
  parapente: {
    galeria: ['/img/santamaria.webp', '/img/atitlan.webp', '/img/toliman.webp', '/img/momento4.webp', '/img/sanpedro.webp'],
    resumen: 'Despegás desde un mirador sobre Santa Catarina Palopó y volás en tándem con un piloto certificado sobre el Lago de Atitlán, con los volcanes Tolimán, Atitlán y San Pedro de fondo. No necesitás experiencia: solo ganas de ver Guatemala desde las nubes.',
    destacados: ['Vuelo en tándem con piloto certificado', 'Vista aérea del lago y sus tres volcanes', 'Fotos y video del vuelo incluidos', 'Aterrizaje en la orilla del lago'],
    datos: { duracion: '2 horas (25 min de vuelo)', idiomas: 'Español e inglés', edad: 12, exigencia: 2, grupo: 'Vuelos individuales en tándem', cancelacion: 'Si el clima no permite volar, reprogramás gratis', recogida: true, desnivel: '—', caminata: 'Sin caminata' },
    modalidades: [
      { id: 'clasico', nombre: 'Vuelo clásico', desc: '20 a 25 minutos sobre el lago.', duracion: '25 min de vuelo', precios: { pana: 1150, palopo: 1100 } },
      { id: 'atardecer', nombre: 'Vuelo al atardecer', desc: 'El mismo vuelo con la luz dorada del final del día.', duracion: '25 min de vuelo', precios: { pana: 1350, palopo: 1300 } },
    ],
    puntosIds: ['pana', 'palopo'],
    destino: { nombre: 'Despegue en el mirador', lat: 14.7150, lng: -91.1200 },
    itinerarios: { clasico: [{ dia: 1, titulo: 'Tu vuelo', eventos: [['8:30 am', 'Muelle de Panajachel', 'Encuentro y traslado en lancha a Santa Catarina Palopó.'], ['9:00 am', 'Santa Catarina Palopó', 'Encuentro con tu piloto y registro.'], ['9:20 am', 'Mirador de despegue', 'Subida en pick-up y charla de seguridad.'], ['9:45 am', 'Vuelo', '20 a 25 minutos sobre el lago.'], ['10:15 am', 'Aterrizaje', 'En la orilla, con entrega de fotos y video.']] }] },
    incluye: ['Piloto certificado y equipo completo', 'Seguro de vuelo', 'Traslado al despegue', 'Fotos y video'],
    noIncluye: ['Transporte hasta Atitlán', 'Propinas'],
    llevar: ['Zapatos cerrados', 'Chumpa ligera', 'Lentes de sol'],
    restricciones: ['Peso máximo: 100 kg', 'No recomendado en embarazo', 'No recomendado con problemas de columna'],
  },
  avioneta: {
    galeria: ['/img/momento1.webp', '/img/santamaria.webp', '/img/acatenango.webp', '/img/toliman.webp', '/img/momento7.webp'],
    resumen: 'Despegás desde La Aurora en una avioneta de 4 plazas y sobrevolás los volcanes de Agua, Fuego, Acatenango y Pacaya. Ventanas amplias, piloto con licencia vigente y un recorrido pensado para que cada pasajero tenga su ventana.',
    destacados: ['Sobrevuelo de 4 volcanes en 45 minutos', 'Cada pasajero con ventana', 'Piloto con licencia y bitácora al día', 'Ideal para fotógrafos'],
    datos: { duracion: '1.5 horas (45 min de vuelo)', idiomas: 'Español e inglés', edad: 6, exigencia: 1, grupo: 'Hasta 3 pasajeros', cancelacion: 'Reprogramación gratis por clima', recogida: false, desnivel: '—', caminata: 'Sin caminata' },
    modalidades: [{ id: 'volcanes', nombre: 'Ruta de volcanes', desc: 'Agua, Fuego, Acatenango y Pacaya.', duracion: '45 min de vuelo', precios: { aurora: 1850 } }],
    puntosIds: ['aurora'],
    destino: { nombre: 'Volcán de Fuego', lat: 14.4730, lng: -90.8810 },
    ruta: [[14.5833, -90.5275], [14.3814, -90.6011], [14.4650, -90.7430], [14.4730, -90.8810], [14.5009, -90.8762], [14.5833, -90.5275]],
    paradas: [{ nombre: 'Volcán de Pacaya', lat: 14.3814, lng: -90.6011 }, { nombre: 'Volcán de Agua', lat: 14.4650, lng: -90.7430 }, { nombre: 'Acatenango', lat: 14.5009, lng: -90.8762 }],
    itinerarios: { volcanes: [{ dia: 1, titulo: 'Tu vuelo', eventos: [['7:00 am', 'Aeropuerto La Aurora', 'Registro en el hangar.'], ['7:30 am', 'Despegue', 'Rumbo al Pacaya.'], ['7:45 am', 'Volcanes de Agua y Fuego', 'Sobrevuelo con giros para fotos.'], ['8:15 am', 'Aeropuerto La Aurora', 'Aterrizaje y fin del vuelo.']] }] },
    incluye: ['Vuelo privado', 'Audífonos con micrófono', 'Seguro de pasajero'],
    noIncluye: ['Transporte al aeropuerto'],
    llevar: ['DPI o pasaporte', 'Cámara', 'Ropa cómoda'],
    restricciones: ['Peso total máximo por vuelo: 280 kg'],
  },
  boatparty: {
    galeria: ['/img/momento4.webp', '/img/atitlan.webp', '/img/sanpedro.webp', '/img/toliman.webp', '/img/rostromaya2.webp'],
    resumen: 'Lancha privada con música, DJ y la mara, recorriendo el Lago de Atitlán al atardecer. Paramos para nadar en Santa Cruz y vemos caer el sol detrás de los volcanes. Si vas solo, te sumás a un grupo abierto con tu misma energía.',
    destacados: ['Atardecer en el lago con DJ a bordo', 'Parada para nadar en Santa Cruz La Laguna', 'Perfecto para ir solo y conocer gente', 'Chalecos certificados para todos'],
    datos: { duracion: '4 horas', idiomas: 'Español e inglés', edad: 18, exigencia: 1, grupo: 'Máx. 20 personas', cancelacion: 'Cancelación gratis hasta 48 h antes', recogida: false, desnivel: '—', caminata: 'Sin caminata' },
    modalidades: [
      { id: 'abierta', nombre: 'Lancha compartida', desc: 'Te sumás a un grupo abierto.', duracion: '4 horas', precios: { pana: 375 } },
      { id: 'privada', nombre: 'Lancha privada', desc: 'Toda la lancha para tu grupo (precio por persona, mín. 8).', duracion: '4 horas', precios: { pana: 450 } },
    ],
    puntosIds: ['pana'],
    destino: { nombre: 'Santa Cruz La Laguna', lat: 14.7470, lng: -91.2060 },
    ruta: [[14.7406, -91.1580], [14.7470, -91.2060], [14.6950, -91.2700], [14.7406, -91.1580]],
    paradas: [{ nombre: 'San Pedro La Laguna', lat: 14.6950, lng: -91.2700 }],
    itinerarios: { abierta: [{ dia: 1, titulo: 'Tarde en el lago', eventos: [['3:00 pm', 'Muelle de Panajachel', 'Abordaje y presentación del grupo.'], ['3:45 pm', 'Santa Cruz La Laguna', 'Parada para nadar.'], ['5:30 pm', 'Frente a San Pedro', 'Atardecer con DJ.'], ['7:00 pm', 'Regreso', 'Llegada al muelle de Panajachel.']] }] },
    incluye: ['Lancha y capitán', 'DJ y sonido', 'Chalecos salvavidas certificados', 'Hielo y vasos'],
    noIncluye: ['Bebidas y comida', 'Transporte a Panajachel'],
    llevar: ['Traje de baño', 'Toalla', 'Bloqueador', 'Chumpa ligera para el regreso'],
    restricciones: ['Solo mayores de 18 años', 'Prohibido nadar bajo efectos del alcohol'],
  },
  kayak: {
    galeria: ['/img/sanpedro.webp', '/img/atitlan.webp', '/img/momento4.webp', '/img/toliman.webp', '/img/rostromaya4.webp'],
    resumen: 'Remás en silencio por el Lago de Atitlán cuando el agua está quieta como un espejo. Salimos de San Pedro La Laguna, bordeamos la costa hasta el pie del Rostro Maya y volvemos con el sol ya arriba. Sin experiencia previa.',
    destacados: ['El lago en calma total al amanecer', 'Vista del Rostro Maya desde el agua', 'Kayaks dobles o individuales', 'Café y pan dulce al regresar'],
    datos: { duracion: '3 horas', idiomas: 'Español e inglés', edad: 10, exigencia: 3, grupo: 'Máx. 10 personas', cancelacion: 'Cancelación gratis hasta 24 h antes', recogida: false, desnivel: '—', caminata: 'Sin caminata' },
    modalidades: [{ id: 'amanecer', nombre: 'Kayak al amanecer', desc: 'Salida a las 5:30 am.', duracion: '3 horas', precios: { sanpedro: 220 } }],
    puntosIds: ['sanpedro'],
    destino: { nombre: 'Al pie del Rostro Maya', lat: 14.7150, lng: -91.2620 },
    itinerarios: { amanecer: [{ dia: 1, titulo: 'Remada al amanecer', eventos: [['5:30 am', 'Muelle de San Pedro', 'Charla de seguridad y equipo.'], ['6:00 am', 'Costa norte', 'Remada tranquila con el amanecer.'], ['7:00 am', 'Rostro Maya', 'Pausa para fotos.'], ['8:15 am', 'Regreso', 'Café y pan dulce en el muelle.']] }] },
    incluye: ['Kayak y remo', 'Chaleco salvavidas certificado', 'Guía', 'Café y pan dulce'],
    noIncluye: ['Hospedaje en San Pedro'],
    llevar: ['Ropa que se pueda mojar', 'Bloqueador', 'Gorra'],
    restricciones: ['Saber nadar es recomendable'],
  },
  semuc: {
    galeria: ['/img/momento3.webp', '/img/rony1.webp', '/img/quemado.webp', '/img/chuiraxamolo1.jpeg', '/img/atitlan.webp'],
    resumen: 'Pozas de agua turquesa escalonadas sobre un puente natural de piedra caliza, rodeadas de selva. Subimos al mirador, nadamos en las pozas, entramos con velas a la cueva K’an Ba y bajamos el río Cahabón en neumático.',
    destacados: ['Nado en las pozas turquesa de Semuc', 'Mirador El Narigón', 'Cueva K’an Ba con velas', 'Tubing por el río Cahabón'],
    datos: { duracion: '3 días · 2 noches', idiomas: 'Español', edad: 8, exigencia: 4, grupo: 'Máx. 12 personas', cancelacion: 'Cancelación gratis hasta 5 días antes', recogida: true, desnivel: '—', caminata: '2 a 3 horas por día' },
    modalidades: [{ id: 'ruta', nombre: 'Ruta completa', desc: 'Transporte, hospedaje y actividades.', duracion: '3 días · 2 noches', precios: { capital: 890, coban: 780 } }],
    puntosIds: ['capital', 'coban'],
    destino: { nombre: 'Semuc Champey', lat: 15.5333, lng: -89.9600 },
    ruta: [[14.6349, -90.5069], [15.4700, -90.3700], [15.5767, -89.9810], [15.5333, -89.9600]],
    paradas: [{ nombre: 'Lanquín', lat: 15.5767, lng: -89.9810 }],
    itinerarios: {
      ruta: [
        { dia: 1, titulo: 'Viaje a Lanquín', eventos: [['5:00 am', 'Ciudad de Guatemala', 'Salida en bus.'], ['10:00 am', 'Cobán', 'Parada para almorzar.'], ['2:00 pm', 'Lanquín', 'Llegada al hospedaje junto al río.']] },
        { dia: 2, titulo: 'Semuc Champey', eventos: [['8:00 am', 'Mirador El Narigón', 'Caminata de 45 minutos.'], ['10:00 am', 'Pozas', 'Tiempo para nadar.'], ['2:00 pm', 'Cueva K’an Ba', 'Recorrido con velas.'], ['4:00 pm', 'Río Cahabón', 'Tubing de regreso.']] },
        { dia: 3, titulo: 'Regreso', eventos: [['7:00 am', 'Lanquín', 'Desayuno y salida.'], ['3:00 pm', 'Ciudad de Guatemala', 'Llegada estimada.']] },
      ],
    },
    incluye: ['Transporte', '2 noches de hospedaje', 'Entrada a Semuc y a la cueva', 'Guía local'],
    noIncluye: ['Comidas', 'Tubing (Q40)'],
    llevar: ['Traje de baño', 'Sandalias que se ajusten', 'Repelente', 'Bolsa seca'],
    restricciones: ['Edad mínima: 8 años', 'Saber nadar para la cueva'],
  },
  antigua: {
    galeria: ['/img/momento2.webp', '/img/chuiraxamolo1.jpeg', '/img/rostromaya2.webp', '/img/atitlan.webp', '/img/momento6.webp'],
    resumen: 'Un recorrido a pie por Antigua Guatemala con una cocinera local: mercado, recetas tradicionales y una clase de cocina donde preparás pepián y tortillas a mano. Terminamos en el Cerro de la Cruz con la vista del Volcán de Agua.',
    destacados: ['Mercado de Antigua con una cocinera local', 'Clase de cocina: pepián y tortillas a mano', 'Historia del Arco de Santa Catalina', 'Atardecer en el Cerro de la Cruz'],
    datos: { duracion: '5 horas', idiomas: 'Español e inglés', edad: 6, exigencia: 2, grupo: 'Máx. 10 personas', cancelacion: 'Cancelación gratis hasta 24 h antes', recogida: false, desnivel: '—', caminata: '2 km a pie' },
    modalidades: [{ id: 'clase', nombre: 'Recorrido y clase de cocina', desc: 'Incluye el almuerzo que vos mismo cocinás.', duracion: '5 horas', precios: { arco: 280 } }],
    puntosIds: ['arco'],
    destino: { nombre: 'Cerro de la Cruz', lat: 14.5660, lng: -90.7310 },
    ruta: [[14.5590, -90.7340], [14.5580, -90.7400], [14.5560, -90.7350], [14.5660, -90.7310]],
    paradas: [{ nombre: 'Mercado municipal', lat: 14.5580, lng: -90.7400 }, { nombre: 'Casa Comal', lat: 14.5560, lng: -90.7350 }],
    itinerarios: { clase: [{ dia: 1, titulo: 'Antigua viva', eventos: [['10:00 am', 'Arco de Santa Catalina', 'Encuentro y recorrido histórico.'], ['10:45 am', 'Mercado municipal', 'Compra de ingredientes.'], ['11:30 am', 'Casa Comal', 'Clase de cocina y almuerzo.'], ['2:30 pm', 'Cerro de la Cruz', 'Vista del Volcán de Agua.']] }] },
    incluye: ['Guía local', 'Ingredientes y clase de cocina', 'Almuerzo', 'Recetario digital'],
    noIncluye: ['Bebidas alcohólicas', 'Propinas'],
    llevar: ['Zapatos cómodos', 'Gorra', 'Bolsa reutilizable'],
    restricciones: ['Avisanos si tenés alergias alimentarias'],
  },
  candelaria: {
    galeria: ['/img/chuiraxamolo1.jpeg', '/img/momento3.webp', '/img/momento6.webp', '/img/pablo1.webp', '/img/rony1.webp'],
    resumen: 'Aguas cristalinas rodeadas de montañas en Nentón, Huehuetenango. Navegamos en lancha comunitaria hacia las cascadas, exploramos cenotes turquesa y compartimos fogata nocturna en la sierra.',
    destacados: ['Laguna Brava y Cenotes de Candelaria', 'Lancha comunitaria con guías locales de la sierra', 'Fogata nocturna y camping bajo las estrellas', 'Ruta auténtica fuera del circuito masivo'],
    datos: { duracion: '3 días · 2 noches', idiomas: 'Español', edad: 10, exigencia: 5, grupo: 'Máx. 10 personas', cancelacion: 'Cancelación gratis hasta 5 días antes', recogida: true, desnivel: '280 m', caminata: '3 horas diarias' },
    modalidades: [{ id: 'ruta', nombre: 'Expedición completa', desc: 'Laguna Brava, cascadas y Cenotes de Candelaria.', duracion: '3 días · 2 noches', precios: { capital: 890, huehue: 740 } }],
    puntosIds: ['capital', 'huehue'],
    destino: { nombre: 'Laguna Brava, Nentón', lat: 15.8260, lng: -91.5730 },
    ruta: [[14.6349, -90.5069], [15.3197, -91.4711], [15.8260, -91.5730]],
    paradas: [{ nombre: 'Cenotes de Candelaria', lat: 15.8150, lng: -91.6100 }],
    itinerarios: {
      ruta: [
        { dia: 1, titulo: 'Viaje a Huehuetenango y Nentón', eventos: [['7:00 pm', 'Ciudad de Guatemala', 'Salida en transporte privado.'], ['4:00 am', 'Huehuetenango', 'Parada técnica y desayuno en ruta.']] },
        { dia: 2, titulo: 'Laguna Brava y cascadas', eventos: [['8:00 am', 'Laguna Brava', 'Navegación en lancha comunitaria y caminata a cascadas.'], ['5:30 pm', 'Campamento', 'Fogata y cena grupal.']] },
        { dia: 3, titulo: 'Cenotes de Candelaria y regreso', eventos: [['7:30 am', 'Cenotes de Candelaria', 'Nado en aguas turquesa.'], ['1:00 pm', 'Regreso', 'Retorno hacia la capital.']] },
      ],
    },
    incluye: ['Lancha comunitaria y chalecos certificados', 'Acceso a los Cenotes de Candelaria', 'Área de camping y fogata nocturna', 'Guías expertos de la sierra'],
    noIncluye: ['Almuerzos en ruta', 'Equipo personal de camping (disponible en alquiler)'],
    llevar: ['Traje de baño', 'Zapatos con buen agarre', 'Repelente biodegradable', 'Chumpa para la noche', 'Linterna frontal'],
    restricciones: ['Edad mínima: 10 años', 'Respetar las normas de la comunidad local'],
  },
};

const DEPARTMENT_COORDS: Array<{ match: string; lat: number; lng: number }> = [
  { match: 'sacatepequez', lat: 14.5572, lng: -90.7339 },
  { match: 'antigua', lat: 14.5572, lng: -90.7339 },
  { match: 'chimaltenango', lat: 14.6611, lng: -90.8197 },
  { match: 'acatenango', lat: 14.5009, lng: -90.8762 },
  { match: 'solola', lat: 14.7406, lng: -91.1580 },
  { match: 'atitlan', lat: 14.7000, lng: -91.1900 },
  { match: 'peten', lat: 16.9300, lng: -89.8920 },
  { match: 'tikal', lat: 17.2220, lng: -89.6237 },
  { match: 'alta verapaz', lat: 15.5333, lng: -89.9600 },
  { match: 'semuc', lat: 15.5333, lng: -89.9600 },
  { match: 'huehuetenango', lat: 15.8260, lng: -91.5730 },
  { match: 'escuintla', lat: 14.3814, lng: -90.6011 },
  { match: 'pacaya', lat: 14.3814, lng: -90.6011 },
  { match: 'izabal', lat: 15.6640, lng: -88.9950 },
  { match: 'quetzaltenango', lat: 14.8347, lng: -91.5181 },
  { match: 'xela', lat: 14.8347, lng: -91.5181 },
  { match: 'guatemala', lat: 14.6349, lng: -90.5069 },
];

const FALLBACK_GALLERY_BY_ELEMENT: Record<ElementType, string[]> = {
  Fuego: ['/img/acatenango.webp', '/img/fuego2.webp', '/img/momento7.webp', '/img/momento1.webp', '/img/santamaria.webp'],
  Aire: ['/img/santamaria.webp', '/img/momento1.webp', '/img/atitlan.webp', '/img/toliman.webp', '/img/acatenango.webp'],
  Agua: ['/img/momento4.webp', '/img/sanpedro.webp', '/img/atitlan.webp', '/img/chuiraxamolo1.jpeg', '/img/rostromaya4.webp'],
  Tierra: ['/img/momento3.webp', '/img/chuiraxamolo1.jpeg', '/img/quemado.webp', '/img/pablo1.webp', '/img/rony1.webp'],
  Espíritu: ['/img/momento2.webp', '/img/momento6.webp', '/img/rostromaya2.webp', '/img/atitlan.webp', '/img/chuiraxamolo1.jpeg'],
};

function findDestinationCoords(destino: string, lugar?: string): { lat: number; lng: number } {
  const haystack = `${destino} ${lugar || ''}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const found = DEPARTMENT_COORDS.find((c) => haystack.includes(c.match));
  return found ? { lat: found.lat, lng: found.lng } : { lat: 14.6349, lng: -90.5069 };
}

function horaLabel(hhmm?: string): string {
  return hhmm && /^\d{2}:\d{2}$/.test(hhmm) ? format24hTo12h(hhmm).replace(/^0/, '') : 'Por confirmar';
}

function buildGallery(primary: string, extras: string[], maxItems = 12): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const url of [primary, ...extras]) {
    if (!url || seen.has(url)) continue;
    seen.add(url);
    result.push(url);
    if (result.length >= maxItems) break;
  }
  return result;
}

/** true si la experiencia tiene un itinerario detallado propio (no se arma desde el panel). */
export function hasCuratedItinerary(experienceId?: string): boolean {
  return Boolean(experienceId && CURATED_DETAILS[experienceId]);
}

export function buildExperienceDetailViewModel(
  experience: Experience,
): ExperienceDetailViewModel {
  const protocolMeta = ELEMENT_PROTOCOLS[experience.elemento] || ELEMENT_PROTOCOLS.Fuego;
  const curated = CURATED_DETAILS[experience.id];
  const customGallery = Array.isArray(experience.galeriaImagenes)
    ? experience.galeriaImagenes.filter((u) => typeof u === 'string' && u.trim().length > 0)
    : [];

  if (curated) {
    const presetMin = Math.min(
      ...curated.modalidades.flatMap((m) => Object.values(m.precios)),
    );
    const liveBasePrice = Number(experience.precioGTQ) || presetMin;
    const priceDelta = liveBasePrice - presetMin;

    const modalidades = curated.modalidades.map((m) => {
      const nextPrices: Record<string, number> = {};
      for (const [key, val] of Object.entries(m.precios)) {
        nextPrices[key] = Math.max(1, val + priceDelta);
      }
      return {
        ...m,
        precios: nextPrices,
      };
    });

    const puntos = curated.puntosIds
      .map((id) => PICKUP_POINTS[id])
      .filter((p): p is PickupPoint => Boolean(p));

    return {
      galeria: buildGallery(
        experience.imagenPrincipal,
        [...customGallery, ...curated.galeria],
        Math.max(5, 1 + customGallery.length),
      ),
      resumen: experience.descripcion || curated.resumen,
      destacados: curated.destacados,
      datos: {
        ...curated.datos,
        duracion: experience.duracion || curated.datos.duracion,
        grupo: `Máx. ${experience.cuposTotales} personas`,
        ...(typeof experience.exigencia === 'number'
          ? {
              exigencia: Math.round(getExigenciaScore(experience)) / 10,
              caminata: describeExigencia(getExigenciaScore(experience)),
            }
          : {}),
        ...(experience.edadMin !== undefined || experience.edadMax !== undefined
          ? {
              edad: experience.edadMin ?? 0,
              edadTexto: formatAgeRange(experience.edadMin, experience.edadMax),
            }
          : {}),
      },
      modalidades,
      puntos,
      destinoCoord: curated.destino,
      ruta: curated.ruta,
      paradas: curated.paradas,
      itinerarios: curated.itinerarios,
      incluye:
        experience.incluye && experience.incluye.length > 0
          ? experience.incluye
          : curated.incluye,
      noIncluye: curated.noIncluye,
      llevar:
        Array.isArray(experience.llevar) && experience.llevar.length > 0
          ? experience.llevar
          : curated.llevar,
      restricciones: curated.restricciones,
      protocolo: protocolMeta.protocolo,
    };
  }

  // Dynamic view model for newly created CMS experiences
  const destCoord =
    experience.destinoCoord &&
    Number.isFinite(experience.destinoCoord.lat) &&
    Number.isFinite(experience.destinoCoord.lng)
      ? experience.destinoCoord
      : findDestinationCoords(experience.destino, experience.lugar);
  const customPointId = 'salida-principal';
  const declaredPoints: PickupPoint[] =
    experience.incluyeTransporte && Array.isArray(experience.puntosSalida)
      ? experience.puntosSalida
          .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng))
          .map((p, idx) => ({
            id: p.id || `salida-${idx + 1}`,
            nombre: p.nombre || `Punto de recogida ${idx + 1}`,
            zona: `Recogida ${idx + 1}`,
            lat: p.lat,
            lng: p.lng,
          }))
      : [];
  const meetingPoint: PickupPoint = {
    id: customPointId,
    nombre: experience.lugar || experience.destino || 'Punto de encuentro',
    zona: experience.incluyeTransporte === false
      ? 'Punto de encuentro en el destino (transporte no incluido)'
      : `${experience.destino} · Se confirma por WhatsApp al reservar`,
    lat: destCoord.lat,
    lng: destCoord.lng,
  };
  const pickupPoints = declaredPoints.length > 0 ? declaredPoints : [meetingPoint];

  const exigenciaScore = getExigenciaScore(experience);
  const exigencia = Math.round(exigenciaScore) / 10;

  const basePrice = Math.max(1, Number(experience.precioGTQ) || 100);

  const base: ExperienceDetailViewModel = {
    galeria:
      experience.galeriaImagenes !== undefined
        ? buildGallery(experience.imagenPrincipal, customGallery)
        : buildGallery(
            experience.imagenPrincipal,
            FALLBACK_GALLERY_BY_ELEMENT[experience.elemento] || FALLBACK_GALLERY_BY_ELEMENT.Fuego,
            5,
          ),
    resumen: experience.descripcion,
    destacados: [
      `Experiencia de ${protocolMeta.label} en ${experience.lugar || experience.destino}`,
      `Grupo reducido de máximo ${experience.cuposTotales} personas`,
      'Acompañamiento con anfitriones verificados por INVITÁ',
      ...(experience.incluye.slice(0, 2)),
    ],
    datos: {
      duracion: experience.duracion,
      idiomas: 'Español',
      edad: experience.edadMin ?? (experience.dificultad === 'Exigente' ? 15 : 10),
      edadTexto:
        experience.edadMin !== undefined || experience.edadMax !== undefined
          ? formatAgeRange(experience.edadMin, experience.edadMax)
          : undefined,
      exigencia,
      grupo: `Máx. ${experience.cuposTotales} personas`,
      cancelacion: 'Cancelación gratis hasta 48 h antes',
      recogida: experience.incluyeTransporte !== false,
      desnivel: 'Según ruta',
      caminata: describeExigencia(exigenciaScore),
    },
    modalidades: [
      {
        id: 'estandar',
        nombre: 'Experiencia en grupo',
        desc: `${experience.duracion} · ${describeExigencia(exigenciaScore)}.`,
        duracion: experience.duracion,
        precios: Object.fromEntries(pickupPoints.map((p) => [p.id, basePrice])),
      },
    ],
    puntos: pickupPoints,
    destinoCoord: {
      nombre: experience.lugar || experience.destino,
      lat: destCoord.lat,
      lng: destCoord.lng,
    },
    itinerarios: {
      estandar: [
        {
          dia: 1,
          titulo: 'Itinerario',
          eventos: [
            ...(declaredPoints.length > 0
              ? declaredPoints.map((p, idx): [string, string, string] => [
                  horaLabel(experience.puntosSalida?.[idx]?.hora),
                  p.nombre,
                  idx === 0 ? 'Salida del transporte.' : 'Punto de recogida.',
                ])
              : []),
            [
              horaLabel(experience.horaDestino),
              experience.lugar || experience.destino,
              declaredPoints.length > 0
                ? 'Llegada al destino.'
                : 'Encuentro con tu anfitrión en el destino.',
            ],
            ...(experience.horaFin
              ? [
                  [
                    horaLabel(experience.horaFin),
                    declaredPoints.length > 0 ? 'Regreso' : 'Cierre',
                    declaredPoints.length > 0
                      ? 'Salida de regreso a los puntos de recogida.'
                      : 'Fin de la experiencia.',
                  ] as [string, string, string],
                ]
              : []),
          ],
        },
      ],
    },
    incluye:
      experience.incluye && experience.incluye.length > 0
        ? experience.incluye
        : ['Anfitrión verificado', 'Acompañamiento grupal'],
    noIncluye: ['Gastos personales y propinas', 'Alimentación no especificada'],
    llevar:
      Array.isArray(experience.llevar) && experience.llevar.length > 0
        ? experience.llevar
        : ['Ropa cómoda acorde al clima', 'Agua pura', 'Bloqueador solar', 'Documento de identificación'],
    restricciones: ['Seguir siempre las indicaciones del anfitrión'],
    protocolo: protocolMeta.protocolo,
  };

  // Datos propios guardados en la experiencia (p. ej. importados del sitio del anfitrión)
  if (Array.isArray(experience.destacados) && experience.destacados.length > 0) {
    base.destacados = experience.destacados;
  }
  if (Array.isArray(experience.noIncluye) && experience.noIncluye.length > 0) {
    base.noIncluye = experience.noIncluye;
  }
  if (Array.isArray(experience.restricciones) && experience.restricciones.length > 0) {
    base.restricciones = experience.restricciones;
  }
  if (experience.cancelacion) base.datos.cancelacion = experience.cancelacion;
  if (Array.isArray(experience.idiomas) && experience.idiomas.length > 0) {
    base.datos.idiomas = experience.idiomas.join(', ');
  }

  const mods = Array.isArray(experience.modalidadesDetalle)
    ? experience.modalidadesDetalle.filter((m) => m && m.id && m.precios)
    : [];
  if (mods.length > 0) {
    const pointIds = new Set(pickupPoints.map((p) => p.id));
    base.modalidades = mods.map((m) => {
      const precios: Record<string, number> = {};
      for (const [k, v] of Object.entries(m.precios)) {
        if (pointIds.has(k) && Number(v) > 0) precios[k] = Number(v);
      }
      // Si la modalidad no trae precio por punto, se usa el precio base en todos
      if (Object.keys(precios).length === 0) {
        for (const p of pickupPoints) precios[p.id] = basePrice;
      }
      return { id: m.id, nombre: m.nombre, desc: m.desc || '', duracion: m.duracion, precios };
    });
    base.itinerarios = Object.fromEntries(
      mods.map((m) => [
        m.id,
        Array.isArray(m.itinerario) && m.itinerario.length > 0
          ? m.itinerario
          : base.itinerarios.estandar,
      ]),
    );
  }
  return base;
}

export function generateUpcomingDates(experience: Experience): UpcomingDepartureDate[] {
  const result: UpcomingDepartureDate[] = [];
  const totalSpots = Math.max(1, Number(experience.cuposTotales) || 10);
  const liveFree = Math.max(0, Number(experience.cuposDisponibles) || 0);

  const parsedAnchor = experience.fechaSalida
    ? new Date(`${experience.fechaSalida}T12:00:00`)
    : null;
  const cursor =
    parsedAnchor && !Number.isNaN(parsedAnchor.getTime())
      ? new Date(parsedAnchor)
      : new Date();
  cursor.setHours(12, 0, 0, 0);

  // Explicit single-date experience (no repetition)
  if (experience.seRepite === false) {
    return [
      {
        fecha: new Date(cursor),
        libres: liveFree,
      },
    ];
  }

  // Explicit recurring experience with host-selected calendar dates
  if (experience.seRepite === true) {
    const rawDates = [
      ...(experience.fechaSalida ? [experience.fechaSalida] : []),
      ...(Array.isArray(experience.fechasRepeticion) ? experience.fechasRepeticion : []),
    ];
    const uniqueSorted = Array.from(
      new Set(rawDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))),
    ).sort();

    if (uniqueSorted.length > 0) {
      return uniqueSorted.map((dateStr) => {
        const d = new Date(`${dateStr}T12:00:00`);
        d.setHours(12, 0, 0, 0);
        return {
          fecha: d,
          libres: dateStr === experience.fechaSalida ? liveFree : totalSpots,
        };
      });
    }
  }

  // Legacy / seed experiences without explicit seRepite flag: primary + 5 weekend dates
  result.push({
    fecha: new Date(cursor),
    libres: liveFree,
  });

  let seed = (experience.id || 'invita').length * 13;
  while (result.length < 6) {
    cursor.setDate(cursor.getDate() + 1);
    if ([5, 6, 0].includes(cursor.getDay())) {
      seed = (seed * 9301 + 49297) % 233280;
      const estimatedFree = Math.max(
        1,
        Math.min(totalSpots, Math.round(Math.max(2, totalSpots - 1) * (seed / 233280))),
      );
      result.push({
        fecha: new Date(cursor),
        libres: estimatedFree,
      });
    }
  }

  return result;
}

export function computeReservationTotals(
  unitPrice: number,
  personas: number,
  paymentPlan: 'total' | 'anticipo',
): { total: number; anticipo: number; resto: number; aPagar: number } {
  const safePrice = Math.max(0, Number(unitPrice) || 0);
  const safePeople = Math.max(1, Number(personas) || 1);
  const total = safePrice * safePeople;
  const anticipo = Math.ceil(total * 0.5);
  const aPagar = paymentPlan === 'anticipo' ? anticipo : total;
  const resto = Math.max(0, total - aPagar);
  return { total, anticipo, resto, aPagar };
}

/* ------------------------------------------------------------------ */
/* Recorrido unificado: salidas, paradas y destino en una sola línea   */
/* ------------------------------------------------------------------ */

export type RecorridoTipo = 'salida' | 'parada' | 'destino';

export interface RecorridoStop {
  key: string;
  hora: string;
  nombre: string;
  texto: string;
  tipo: RecorridoTipo;
  /** Número del punto de salida (1, 2, …) cuando `tipo` es "salida". */
  numero?: number;
  lat: number;
  lng: number;
  /** Clave del marcador en el mapa al que apunta esta parada. */
  markerKey: string;
}

export interface RecorridoDia {
  dia: number;
  titulo: string;
  paradas: RecorridoStop[];
}

export interface RecorridoMarker {
  key: string;
  tipo: RecorridoTipo;
  label: string;
  nombre: string;
  lat: number;
  lng: number;
}

/** Lugares frecuentes de los itinerarios que no son salidas ni destinos. */
const LUGARES_CONOCIDOS: Array<{ match: string; nombre: string; lat: number; lng: number }> = [
  { match: 'zona de camping', nombre: 'Zona de camping', lat: 14.5045, lng: -90.8735 },
  { match: 'campos de lava', nombre: 'Campos de lava', lat: 14.3850, lng: -90.6035 },
  { match: 'mirador el narigon', nombre: 'Mirador El Narigón', lat: 15.5300, lng: -89.9575 },
  { match: 'pozas', nombre: 'Pozas de Semuc Champey', lat: 15.5333, lng: -89.9600 },
  { match: "cueva k", nombre: 'Cueva K’an Ba', lat: 15.5395, lng: -89.9655 },
  { match: 'rio cahabon', nombre: 'Río Cahabón', lat: 15.5380, lng: -89.9635 },
  { match: 'laguna brava', nombre: 'Laguna Brava', lat: 15.8260, lng: -91.5730 },
  { match: 'costa norte', nombre: 'Costa norte del lago', lat: 14.7080, lng: -91.2700 },
  { match: 'frente a san pedro', nombre: 'Frente a San Pedro', lat: 14.7000, lng: -91.2560 },
  { match: 'mirador de despegue', nombre: 'Mirador de despegue', lat: 14.7150, lng: -91.1200 },
  { match: 'volcanes de agua y fuego', nombre: 'Volcanes de Agua y Fuego', lat: 14.4650, lng: -90.7430 },
];

/** Eventos que ocurren en el destino aunque no lo nombren. */
const DESTINO_KEYWORDS = ['cumbre', 'meseta', 'vuelo', 'atardecer'];

function norm(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’']/g, "'")
    .trim();
}

function sameCoord(a: { lat: number; lng: number }, b: { lat: number; lng: number }): boolean {
  return Math.abs(a.lat - b.lat) < 0.0005 && Math.abs(a.lng - b.lng) < 0.0005;
}

function namesMatch(a: string, b: string): boolean {
  const x = norm(a);
  const y = norm(b);
  if (!x || !y) return false;
  if (x === y || (y.length >= 4 && x.includes(y)) || (x.length >= 4 && y.includes(x))) return true;
  // "La Soledad (faldas del volcán)" ≈ "Faldas del volcán: Aldea La Soledad"
  const core = (t: string) => norm(t.replace(/\(.*?\)/g, '')).replace(/^aldea\s+/, '').trim();
  const cx = core(a);
  const cy = core(b);
  return (cy.length >= 5 && x.includes(cy)) || (cx.length >= 5 && y.includes(cx));
}

/**
 * Une el itinerario con los puntos de salida y el destino: cada fila tiene
 * hora, nombre y coordenadas, y todas usan el mismo formato visual.
 */
export function buildRecorrido(params: {
  itinerary: ItineraryDay[];
  pickups: PickupPoint[];
  destino: { nombre: string; lat: number; lng: number };
  paradas?: Array<{ nombre: string; lat: number; lng: number }>;
}): { dias: RecorridoDia[]; markers: RecorridoMarker[] } {
  const { itinerary, pickups, destino } = params;
  const paradas = params.paradas || [];
  const markers: RecorridoMarker[] = [];
  const usedPickups = new Set<string>();

  pickups.forEach((p, idx) => {
    if (sameCoord(p, destino)) return; // punto de encuentro en el mismo destino
    markers.push({
      key: `salida:${p.id}`,
      tipo: 'salida',
      label: String(idx + 1),
      nombre: p.nombre,
      lat: p.lat,
      lng: p.lng,
    });
  });
  markers.push({
    key: 'destino',
    tipo: 'destino',
    label: '★',
    nombre: destino.nombre,
    lat: destino.lat,
    lng: destino.lng,
  });

  const markerFor = (nombre: string, lat: number, lng: number): string => {
    const existing = markers.find((m) => sameCoord(m, { lat, lng }));
    if (existing) return existing.key;
    const key = `parada:${markers.length}`;
    markers.push({ key, tipo: 'parada', label: '', nombre, lat, lng });
    return key;
  };

  let last: { lat: number; lng: number; markerKey: string } | null = null;
  const dias: RecorridoDia[] = itinerary.map((dia) => {
    const rows: RecorridoStop[] = dia.eventos.map(([hora, lugar, texto], idx) => {
      const key = `${dia.dia}-${idx}`;

      const pickupIdx = pickups.findIndex(
        (p) => namesMatch(lugar, p.nombre) && !sameCoord(p, destino),
      );
      if (pickupIdx >= 0) {
        const p = pickups[pickupIdx];
        const first = !usedPickups.has(p.id);
        usedPickups.add(p.id);
        last = { lat: p.lat, lng: p.lng, markerKey: `salida:${p.id}` };
        return {
          key,
          hora,
          nombre: lugar,
          texto,
          tipo: first ? 'salida' : 'parada',
          numero: first ? pickupIdx + 1 : undefined,
          lat: p.lat,
          lng: p.lng,
          markerKey: `salida:${p.id}`,
        };
      }

      const nLugar = norm(lugar);
      if (namesMatch(lugar, destino.nombre) || DESTINO_KEYWORDS.some((k) => nLugar.startsWith(k))) {
        last = { lat: destino.lat, lng: destino.lng, markerKey: 'destino' };
        return {
          key,
          hora,
          nombre: lugar,
          texto,
          tipo: 'destino',
          lat: destino.lat,
          lng: destino.lng,
          markerKey: 'destino',
        };
      }

      const stop =
        paradas.find((s) => namesMatch(lugar, s.nombre)) ||
        LUGARES_CONOCIDOS.find((l) => nLugar.includes(l.match));
      if (stop) {
        const markerKey = markerFor(stop.nombre, stop.lat, stop.lng);
        last = { lat: stop.lat, lng: stop.lng, markerKey };
        return {
          key,
          hora,
          nombre: lugar,
          texto,
          tipo: markerKey === 'destino' ? 'destino' : 'parada',
          lat: stop.lat,
          lng: stop.lng,
          markerKey,
        };
      }

      // Actividad sin lugar propio ("Inicio del ascenso", "Regreso"…):
      // se ubica donde estaba el grupo.
      const where: { lat: number; lng: number; markerKey: string } = last || {
        lat: destino.lat,
        lng: destino.lng,
        markerKey: 'destino',
      };
      return {
        key,
        hora,
        nombre: lugar,
        texto,
        tipo: 'parada',
        lat: where.lat,
        lng: where.lng,
        markerKey: where.markerKey,
      };
    });
    return { dia: dia.dia, titulo: dia.titulo, paradas: rows };
  });

  // Salidas que el itinerario no menciona: se agregan al inicio del primer día
  const missing = pickups.filter((p) => !usedPickups.has(p.id) && !sameCoord(p, destino));
  if (missing.length > 0 && dias.length > 0) {
    const extra: RecorridoStop[] = missing.map((p) => ({
      key: `extra-${p.id}`,
      hora: 'Por confirmar',
      nombre: p.nombre,
      texto: p.zona,
      tipo: 'salida',
      numero: pickups.findIndex((x) => x.id === p.id) + 1,
      lat: p.lat,
      lng: p.lng,
      markerKey: `salida:${p.id}`,
    }));
    dias[0].paradas = [...extra, ...dias[0].paradas];
  }

  return { dias, markers };
}
