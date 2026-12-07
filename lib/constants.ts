/**
 * lib/constants.ts — NAP, teléfonos, horarios y listas que siguen en código.
 *
 * El catálogo de destinos y la promo destacada se leen de Payload.
 * Acá quedan NAP, teléfonos, servicios, FAQ general y datos de contacto.
 * Los chips del cotizador salen del catálogo CMS (ver lib/catalog).
 */
import { BedDouble, Bus, HeartPulse, Plane, Ticket } from "lucide-react";

// ─── Teléfonos y WhatsApp ─────────────────────────────────────────────────────

/**
 * Teléfono de agencia — canal público único (CTAs, schema, NAP, GBP).
 * Número oficial de la agencia (más disponible). No publicar números personales.
 */
export const AGENCY_PHONE = {
  whatsapp: "5493517688623",
  display: "+54 9 351 768-8623",
  /** E.164 para schema / tel: */
  tel: "+5493517688623",
} as const;

/**
 * Alias de compatibilidad: teléfono único de atención.
 */
export const URGENT_PHONE = AGENCY_PHONE;

/** Horario oficial del local en el aeropuerto (atención comercial). */
export const OFFICE_HOURS = {
  weekdays: "Lunes a viernes 8:30–18:00",
  saturday: "Sábados 8:30–13:00",
  sunday: "Domingos cerrado",
  short: "lun–vie 8:30–18:00 · sáb 8:30–13:00",
} as const;

/** Arma un enlace wa.me/api.whatsapp.com con texto prellenado. */
export function whatsappLink(phone: string, text: string): string {
  return `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(text)}`;
}

/** CTA comercial / contacto general → agencia */
export const WHATSAPP_LINK = whatsappLink(
  AGENCY_PHONE.whatsapp,
  "Hola 787 Rumbos! Quería hacer una consulta general... (Web - Contacto Directo)",
);

/** Urgencias con viaje en curso — no usar en embudos de cotización */
export const WHATSAPP_URGENT_LINK = whatsappLink(
  URGENT_PHONE.whatsapp,
  "Hola 787 Rumbos! Estoy de viaje y necesito ayuda con un imprevisto... (Web - Urgencias)",
);

/** Error 404 → agencia */
export const WHATSAPP_404_LINK = whatsappLink(
  AGENCY_PHONE.whatsapp,
  "Hola 787 Rumbos! Me perdí en la página y necesito ayuda con un viaje... (Web - Error 404)",
);

/** FAQ home → agencia */
export const WHATSAPP_FAQ_LINK = whatsappLink(
  AGENCY_PHONE.whatsapp,
  "Hola 787 Rumbos! Quería consultar por una duda del FAQ... (Web - FAQ)",
);

/**
 * Ficha de Google Maps / Google Business Profile de 787 Rumbos
 * (hall de arribos, Aeropuerto de Córdoba — no usar búsqueda genérica del aeropuerto).
 */
export const GOOGLE_MAPS_LINK = "https://maps.app.goo.gl/ZnVX6SQ7UtDXgbpm7";

/** Place key hex + CID derivados del place GBP (schema / citaciones). */
export const GOOGLE_PLACE_KEY = "0x94329becff1264df:0xc85a96783374e09f";
export const GOOGLE_MAPS_CID = "14437016998493085855";

/** Ver la ficha en Maps (reseñas existentes + datos del local). */
export const GOOGLE_REVIEWS_LINK = GOOGLE_MAPS_LINK;

/** Formulario directo “Escribir una reseña” (GBP → Obtener más reseñas). */
export const GOOGLE_WRITE_REVIEW_LINK =
  "https://g.page/r/CZ_gdDN4llrIEBI/review";

export interface GoogleRatingSummary {
  readonly value: number;
  readonly count: number;
  readonly asOf: string;
  readonly source: string;
}

/**
 * Puntaje y cantidad de reseñas verificados manualmente el 2026-12-06 en la
 * ficha pública de Google Maps de 787 Rumbos (GOOGLE_PLACE_KEY,
 * placeId ChIJ32QS_-ybMpQRn-B0M3iWWsg). Sin llamadas a APIs en vivo:
 * actualizar a mano cuando cambie la ficha en Google.
 */
export const GOOGLE_RATING: GoogleRatingSummary = {
  value: 5,
  count: 9,
  asOf: "2026-12-06",
  source: "Ficha pública de Google Maps de 787 Rumbos",
};

/** QR del mismo enlace de reseña (impresión / mostrador). */
export const GOOGLE_REVIEW_QR_SRC = "/qr-resenas-787.png";

/** Coordenadas del place GBP (schema LocalBusiness). */
export const OFFICE_GEO = {
  latitude: -31.3172806,
  longitude: -64.2131382,
} as const;

// ─── FAQ ──────────────────────────────────────────────────────────────────────

export type FaqAnswerSegment =
  | { type: "text"; value: string }
  | { type: "link"; label: string; href: string; external?: boolean };

export interface FaqItem {
  id: string;
  question: string;
  answer: FaqAnswerSegment[];
}

/** Convierte segmentos de respuesta a texto plano para schema FAQPage. */
export function faqAnswerToPlainText(segments: FaqAnswerSegment[]): string {
  return segments
    .map((segment) => (segment.type === "text" ? segment.value : segment.label))
    .join("");
}

export const faqItems: FaqItem[] = [
  {
    id: "local-fisico",
    question: "¿Tienen un local físico?",
    answer: [
      {
        type: "text",
        value: `Sí. Contamos con oficina en el hall de arribos del Aeropuerto Internacional de Córdoba (Av. La Voz del Interior 8500, Planta Baja). Podés visitarnos ${OFFICE_HOURS.weekdays.toLowerCase()} y ${OFFICE_HOURS.saturday.toLowerCase()}. `,
      },
      { type: "link", label: "Cómo llegar", href: GOOGLE_MAPS_LINK, external: true },
      { type: "text", value: "." },
    ],
  },
  {
    id: "como-reservar",
    question: "¿Cómo puedo reservar un viaje?",
    answer: [
      { type: "text", value: "Escribinos por " },
      {
        type: "link",
        label: "WhatsApp",
        href: WHATSAPP_LINK,
        external: true,
      },
      {
        type: "text",
        value:
          ", contanos a dónde querés viajar y nosotros nos encargamos de armarte la mejor propuesta. También podés acercarte a nuestra oficina en el aeropuerto o usar el cotizador de la web.",
      },
    ],
  },
  {
    id: "que-incluyen",
    question: "¿Qué incluyen los paquetes?",
    answer: [
      {
        type: "text",
        value:
          "Cada paquete es distinto y lo armamos según lo que buscás. Por lo general incluyen como mínimo traslados, alojamiento y asistencia al viajero. Otros suman vuelos, excursiones, pensión completa o servicios adicionales. Siempre te enviamos el detalle completo antes de confirmar.",
      },
    ],
  },
  {
    id: "salida-cordoba",
    question: "¿Los paquetes son sí o sí desde Córdoba?",
    answer: [
      {
        type: "text",
        value:
          "No, para nada. Si bien estamos en Córdoba y muchas de nuestras salidas grupales parten desde acá, armamos viajes desde cualquier ciudad de Argentina e incluso desde el exterior.",
      },
    ],
  },
  {
    id: "medida-vs-grupal",
    question: "¿Cuál es la diferencia entre un paquete a medida y una salida grupal?",
    answer: [
      {
        type: "text",
        value:
          "Una salida grupal tiene fecha, cupos e itinerario ya definidos: viajás con otros pasajeros en las mismas condiciones. Un paquete a medida lo diseñamos para vos: elegís fechas, hotel, noches y servicios según tu pedido. En ambos casos te asesora una persona real.",
      },
    ],
  },
  {
    id: "asistencia-viajero",
    question: "¿Qué es la asistencia al viajero?",
    answer: [
      {
        type: "text",
        value:
          "Es una cobertura médica para imprevistos durante tu viaje: consultas, medicación, traslados por emergencia y otros servicios según el plan. Trabajamos con las principales coberturas del mercado como AssistCard e InterAssist para garantizarte la mejor asistencia médica nacional e internacional. En muchos destinos internacionales es un requisito de ingreso. Te indicamos la cobertura adecuada según tu destino y duración del viaje.",
      },
    ],
  },
  {
    id: "pasajes-omnibus",
    question: "¿También venden pasajes de ómnibus?",
    answer: [
      {
        type: "text",
        value:
          "Sí. En nuestra oficina del Aeropuerto de Córdoba podés comprar pasajes de ómnibus nacionales y también consultar por vuelos y paquetes turísticos.",
      },
    ],
  },
  {
    id: "post-venta",
    question: "¿Me acompañan si surge un problema durante el viaje?",
    answer: [
      {
        type: "text",
        value:
          "Sí. Te acompañamos antes, durante y después del viaje: te ayudamos a gestionar con aerolínea, hotel o asistencia al viajero lo vinculado a tu reserva. La resolución final depende de cada proveedor; no somos una guardia 24/7 ni reemplazamos a la asistencia médica. Si estás de viaje y surge un imprevisto, escribinos a nuestro ",
      },
      {
        type: "link",
        label: "WhatsApp de atención",
        href: WHATSAPP_LINK,
        external: true,
      },
      {
        type: "text",
        value: `.`,
      },
    ],
  },
];

// ─── Servicios ────────────────────────────────────────────────────────────────

export interface Service {
  title: string;
  description: string;
  // El tipo ElementType permite guardar un componente de React (como un ícono de Lucide)
  // y renderizarlo dinámicamente con <Icon /> dentro de un .map().
  icon: React.ElementType;
  /** Si está presente, el tile enlaza a esta ruta (interlinking T-035). */
  href?: string;
}

export const services: Service[] = [
  {
    title: "Pasajes aéreos",
    description: "Vuelos nacionales e internacionales, la mayoría con salida desde Córdoba.",
    icon: Plane,
    href: "/aereos",
  },
  {
    title: "Alojamiento",
    description: "Hoteles y hospedajes seleccionados según tu estilo de viaje.",
    icon: BedDouble,
  },
  {
    title: "Traslados",
    description: "Movilidad segura aeropuerto-hotel-aeropuerto en destino.",
    icon: Bus,
  },
  {
    title: "Asistencia médica",
    description: "Cobertura para que viajes tranquilo en cada tramo del recorrido.",
    icon: HeartPulse,
  },
  {
    title: "Pasajes de ómnibus",
    description: "Pasajes de ómnibus a todo el país, emitidos en nuestra oficina del aeropuerto.",
    icon: Ticket,
  },
];

// ─── Aerolíneas Aliadas ────────────────────────────────────────────────────────

/**
 * `width`/`height` son el tamaño en pantalla, en px enteros: el carrusel arma
 * su pista con ellos sin esperar a que carguen las imágenes (D-012). Parten de
 * igualar el área visible de cada marca (~3.400 px²) en vez del alto, para que
 * un isotipo cuadrado y un logo apaisado pesen parecido, con dos correcciones a
 * ojo: GOL más chico (es muy pesado) y Vía Bariloche más grande (es fino). Los
 * WebP están recortados al dibujo, sobre blanco, y exportados al doble de este
 * tamaño; en GOL y Avianca el SVG trae aire propio y la caja lo incluye.
 */
export interface Partner {
  name: string;
  imageSrc: string;
  width: number;
  height: number;
}

export const partnerLogos: Partner[] = [
  { name: "Copa Airlines", imageSrc: "/partners/copa.webp", width: 138, height: 24 },
  { name: "JetSmart", imageSrc: "/partners/jetsmart.svg", width: 119, height: 28 },
  { name: "GOL", imageSrc: "/partners/gol.svg", width: 70, height: 40 },
  { name: "Avianca", imageSrc: "/partners/avianca.svg", width: 148, height: 26 },
  { name: "Air Europa", imageSrc: "/partners/aireuropa.svg", width: 122, height: 28 },
  { name: "LATAM Airlines", imageSrc: "/partners/latam.svg", width: 119, height: 28 },
  { name: "Arajet", imageSrc: "/partners/arajet.webp", width: 88, height: 34 },
  { name: "Vía Bariloche", imageSrc: "/partners/viabariloche.webp", width: 201, height: 22 },
  { name: "AssistCard", imageSrc: "/partners/assistcard.webp", width: 32, height: 32 },
  { name: "InterAssist", imageSrc: "/partners/interassist.webp", width: 95, height: 34 },
];

