import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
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
