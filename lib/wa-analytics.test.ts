import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  proximasClickEvent,
  rumboClickEvent,
  waClickEvent,
  waOriginEvent,
  type RumboTile,
} from "./wa-analytics";

describe("rumboClickEvent", () => {
  it("names each home tile with its own id", () => {
    const tiles: RumboTile[] = ["vuelos", "playa", "caribe", "grupal", "bus", "a-medida"];
    for (const tile of tiles) {
      assert.deepEqual(rumboClickEvent(tile), ["rumbo_click", { tile }]);
    }
  });
});

describe("waClickEvent", () => {
  it("sends the surface, and the airline only when there is one", () => {
    assert.deepEqual(waClickEvent({ surface: "nav" }), ["wa_click", { surface: "nav" }]);
    assert.deepEqual(waClickEvent({ surface: "airline_landing", airline: "latam" }), [
      "wa_click",
      { surface: "airline_landing", airline: "latam" },
    ]);
  });
});

describe("waOriginEvent", () => {
  it("counts the modal opened from the rumbo selector under its own origin", () => {
    assert.deepEqual(waOriginEvent({ origin: "Rumbos Home", route: "/" }), [
      "wa_click",
      { origin: "Rumbos Home", route: "/" },
    ]);
  });
});

describe("proximasClickEvent", () => {
  it("sends the slug, the numeric slot and the action", () => {
    assert.deepEqual(
      proximasClickEvent({ destino: "salvador-de-bahia", slot: 1, accion: "ficha" }),
      ["proximas_click", { destino: "salvador-de-bahia", slot: 1, accion: "ficha" }],
    );
    assert.deepEqual(
      proximasClickEvent({ destino: "punta-cana", slot: 2, accion: "wa" }),
      ["proximas_click", { destino: "punta-cana", slot: 2, accion: "wa" }],
    );
  });
});

describe("waOriginEvent for Próximas salidas", () => {
  it("counts the card chat and the closing chats under their tag names", () => {
    assert.deepEqual(waOriginEvent({ origin: "Inicio Salvador", route: "/" }), [
      "wa_click",
      { origin: "Inicio Salvador", route: "/" },
    ]);
    assert.deepEqual(waOriginEvent({ origin: "Inicio grilla", route: "/" }), [
      "wa_click",
      { origin: "Inicio grilla", route: "/" },
    ]);
    assert.deepEqual(waOriginEvent({ origin: "Salidas Home", route: "/" }), [
      "wa_click",
      { origin: "Salidas Home", route: "/" },
    ]);
  });
});
