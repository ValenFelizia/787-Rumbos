import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  destacadosClickEvent,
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

describe("destacadosClickEvent", () => {
  it("sends the slug, the numeric slot and the action", () => {
    assert.deepEqual(
      destacadosClickEvent({ destino: "salvador-de-bahia", slot: 1, accion: "ficha" }),
      ["destacados_click", { destino: "salvador-de-bahia", slot: 1, accion: "ficha" }],
    );
    assert.deepEqual(
      destacadosClickEvent({ destino: "punta-cana", slot: 2, accion: "wa" }),
      ["destacados_click", { destino: "punta-cana", slot: 2, accion: "wa" }],
    );
  });
});

describe("waOriginEvent for Destinos destacados", () => {
  it("counts the card chat and the closing quote modal under their tag names", () => {
    assert.deepEqual(waOriginEvent({ origin: "Destacados Home", route: "/" }), [
      "wa_click",
      { origin: "Destacados Home", route: "/" },
    ]);
    assert.deepEqual(waOriginEvent({ origin: "Destacados Home - Armar viaje", route: "/" }), [
      "wa_click",
      { origin: "Destacados Home - Armar viaje", route: "/" },
    ]);
  });
});
