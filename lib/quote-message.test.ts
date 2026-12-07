import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildQuoteWhatsAppMessage } from "./quote-message";

describe("buildQuoteWhatsAppMessage", () => {
  it("starts with the web cotizador prefix and includes the form details", () => {
    const text = buildQuoteWhatsAppMessage({
      destino: "Bariloche",
      fecha: "Octubre 2026",
      duracion: "5-7 días",
      adultos: 2,
      menores: 1,
      aerolinea: "LATAM Airlines",
    });

    assert.match(text, /^Hola, armé mi viaje en el cotizador de la web:/);
    assert.match(text, /\*Destino:\* Bariloche/);
    assert.match(text, /\*Fecha estimada:\* Octubre 2026/);
    assert.match(text, /\*Duración estimada:\* 5-7 días/);
    assert.match(text, /\*Pasajeros:\* 2 adultos y 1 menor/);
    assert.match(text, /\*Aerolínea:\* LATAM Airlines/);
    assert.doesNotMatch(text, /Asistente de Cotización/);
  });

  it("singularizes passenger labels", () => {
    const text = buildQuoteWhatsAppMessage({
      destino: "Salta",
      fecha: "Próximos 3 meses",
      duracion: "A definir",
      adultos: 1,
      menores: 0,
      aerolinea: "Sin preferencia",
    });

    assert.match(text, /\*Pasajeros:\* 1 adulto$/m);
  });

  const input = {
    destino: "Cancún",
    fecha: "Marzo 2027",
    duracion: "8-10 días",
    adultos: 2,
    menores: 0,
    aerolinea: "Sin preferencia",
  };

  const untagged = [
    "Hola, armé mi viaje en el cotizador de la web:",
    "",
    "📍 *Destino:* Cancún",
    "📅 *Fecha estimada:* Marzo 2027",
    "🗓️ *Duración estimada:* 8-10 días",
    "👥 *Pasajeros:* 2 adultos",
    "✈️ *Aerolínea:* Sin preferencia",
  ].join("\n");

  it("keeps the message untagged when the modal opens without an origin", () => {
    assert.equal(buildQuoteWhatsAppMessage(input), untagged);
    assert.equal(buildQuoteWhatsAppMessage({ ...input, origin: null }), untagged);
  });

  it("ends with the origin tag when the rumbo selector opened the modal", () => {
    assert.equal(
      buildQuoteWhatsAppMessage({ ...input, origin: "Rumbos Home" }),
      `${untagged}\n(Web - Rumbos Home)`,
    );
  });

  it("ends with Destacados Home - Armar viaje when the Destinos destacados closing opened the modal", () => {
    assert.equal(
      buildQuoteWhatsAppMessage({ ...input, origin: "Destacados Home - Armar viaje" }),
      `${untagged}\n(Web - Destacados Home - Armar viaje)`,
    );
  });
});
