/**
 * Mensaje de WhatsApp que arma el cotizador web (cierre cliente → WA).
 * El prefijo identifica la superficie para conteo manual de chats (growth).
 */

/** Superficie que abrió el modal; sin origen, el mensaje no lleva marca. */
export type QuoteModalOrigin = "Rumbos Home" | "Destacados Home - Armar viaje";

export type QuoteMessageInput = {
  destino: string;
  fecha: string;
  duracion: string;
  adultos: number;
  menores: number;
  aerolinea: string;
  origin?: QuoteModalOrigin | null;
};

export function buildQuoteWhatsAppMessage({
  destino,
  fecha,
  duracion,
  adultos,
  menores,
  aerolinea,
  origin,
}: QuoteMessageInput): string {
  const passengerText = `${adultos} ${adultos === 1 ? "adulto" : "adultos"}${
    menores > 0 ? ` y ${menores} ${menores === 1 ? "menor" : "menores"}` : ""
  }`;

  const lines = [
    "Hola, armé mi viaje en el cotizador de la web:",
    "",
    `📍 *Destino:* ${destino}`,
    `📅 *Fecha estimada:* ${fecha}`,
    `🗓️ *Duración estimada:* ${duracion}`,
    `👥 *Pasajeros:* ${passengerText}`,
    `✈️ *Aerolínea:* ${aerolinea}`,
  ];
  if (origin) lines.push(`(Web - ${origin})`);
  return lines.join("\n");
}
