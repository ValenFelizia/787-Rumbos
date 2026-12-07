import { expect, test } from "@playwright/test";
import {
  CONSULT_DATES_LABEL,
  formatDepartureDay,
  getActiveUpcomingDepartures,
  getTodayIsoInBuenosAires,
  selectFeaturedDestinations,
} from "@/lib/catalog/logic";
import { GOOGLE_REVIEWS_LINK, GOOGLE_WRITE_REVIEW_LINK } from "@/lib/constants";
import { destinationsData } from "@/scripts/seed-data/destinations";

function firstActiveUpcomingDeparture(slug: string) {
  const dest = destinationsData.find((item) => item.slug === slug);
  if (!dest) {
    throw new Error(`Seed has no destination "${slug}".`);
  }
  const [departure] = getActiveUpcomingDepartures(dest);
  if (!departure) {
    throw new Error(`Seed has no upcoming departures for "${slug}".`);
  }
  return departure;
}

/**
 * Smoke tests — si algo fundamental se rompe (404 en home, cotizador muerto),
 * estos tests fallan rápido. Corren en Chromium vía Playwright.
 *
 * Cómo leerlos: cada `test(...)` es un escenario; `page.goto` navega;
 * `expect(...)` afirma algo visible o cierto en la página.
 */

test.describe("rutas críticas", () => {
  test("el selector de rumbo deriva vuelos al hub de aéreos", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /qué rumbo estás buscando/i }),
    ).toBeVisible();
    await page.getByRole("link", { name: /quiero un vuelo/i }).click();
    await expect(page).toHaveURL(/\/aereos\/?$/);
    await expect(
      page.getByRole("heading", { name: /pasajes aéreos desde córdoba/i }),
    ).toBeVisible();
  });

  test("el selector de rumbo deriva Caribe al hub SEO", async ({ page }) => {
    await page.goto("/");
    const rumbo = page.getByRole("navigation", { name: /elegí tu rumbo/i });
    await expect(
      rumbo.getByRole("link", { name: /quiero el caribe/i }),
    ).toBeVisible();
    await rumbo.getByRole("link", { name: /quiero el caribe/i }).click();
    await expect(page).toHaveURL(/\/destinos\/caribe-desde-cordoba\/?$/);
    await expect(
      page.getByRole("heading", { name: /caribe desde córdoba/i }),
    ).toBeVisible();
  });

  test("la card a medida abre el cotizador", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("button", { name: /lo armamos con vos/i })
      .click();
    await expect(
      page.getByRole("dialog", { name: /armá tu viaje a medida/i }),
    ).toBeVisible();
  });

  test("la home muestra destinos destacados sin precios", async ({ page }) => {
    const expected = selectFeaturedDestinations(destinationsData, {
      today: getTodayIsoInBuenosAires(),
    });
    expect(expected).toHaveLength(3);

    await page.goto("/");
    const section = page.locator("#destinos");
    await expect(
      section.getByRole("heading", { name: "Destinos destacados", exact: true }),
    ).toBeVisible();
    await expect(
      section.getByText(
        "Algunos destinos para arrancar. Si no está el que buscás, lo armamos a medida.",
        { exact: true },
      ),
    ).toBeVisible();
    await expect(section.getByText(/Fechas y cupos/i)).toHaveCount(0);
    await expect(section.getByText(/Tarifa base|USD|valores/i)).toHaveCount(0);
    const articles = section.locator("article");
    await expect(articles).toHaveCount(3);
    await expect(articles.locator("h3")).toHaveText(expected.map((card) => card.name));
    await expect(section.locator("article a", { hasText: "Ver destino" })).toHaveCount(3);
    await expect(section.getByRole("link", { name: /Consultar este destino/ })).toHaveCount(3);

    for (const [index, card] of expected.entries()) {
      const article = articles.nth(index);
      await expect(article).toBeVisible();
      await expect(article.locator("a", { hasText: "Ver destino" })).toHaveAttribute(
        "href",
        `/destinos/${card.slug}`,
      );
      if (card.availability.kind === "upcoming") {
        await expect(
          article.getByText(
            `Sale el ${formatDepartureDay(card.availability.departure.displayDate)}`,
            { exact: true },
          ),
        ).toBeVisible();
      } else {
        await expect(article.getByText(CONSULT_DATES_LABEL, { exact: true })).toBeVisible();
      }
      const waLink = article.getByRole("link", { name: /Consultar este destino/ });
      const href = (await waLink.getAttribute("href")) ?? "";
      expect(href).toContain("api.whatsapp.com");
      const text = new URL(href).searchParams.get("text") ?? "";
      expect(text).toBe(
        `Hola, vi ${card.name} en la web y quiero consultar por este destino. (Web - Destacados Home)`,
      );
      expect(text).not.toContain("Salida del");
      expect(text).not.toContain("esta salida");
    }

    const cardImage = section.locator("article img").first();
    await expect(cardImage).toBeVisible();
    const srcset = await cardImage.getAttribute("srcset");
    expect(srcset).toBeTruthy();
    const w640Url = srcset!
      .split(",")
      .map((entry) => entry.trim().split(/\s+/)[0])
      .find((url) => url.endsWith("-w640.webp"));
    expect(w640Url).toBeTruthy();
    const imageResponse = await page.request.get(w640Url!);
    expect(imageResponse.status()).toBe(200);
    expect(imageResponse.headers()["content-type"]).toContain("image/webp");
  });

  test("si una imagen de destino devuelve 503, la card y el hero mantienen fondo petróleo sin layout shift", async ({
    page,
  }) => {
    const failedUrls: string[] = [];
    await page.route(
      (url) =>
        url.pathname.startsWith("/api/media/file/") ||
        url.hostname.endsWith(".public.blob.vercel-storage.com"),
      (route) => {
        failedUrls.push(route.request().url());
        return route.fulfill({
          status: 503,
          headers: { "cache-control": "no-store" },
          body: "",
        });
      },
    );

    await page.goto("/");
    const firstCard = page.locator("#destinos article").first();
    await firstCard.scrollIntoViewIfNeeded();
    await expect(firstCard).toBeVisible();
    await expect(firstCard.locator("h3")).toBeVisible();
    const cardMediaBox = firstCard.locator("div.relative").first();
    const cardBoxBefore = await cardMediaBox.boundingBox();
    expect(cardBoxBefore).not.toBeNull();
    await expect.poll(() => failedUrls.length).toBeGreaterThan(0);
    const cardBoxAfter = await cardMediaBox.boundingBox();
    expect(cardBoxAfter).not.toBeNull();
    expect(Math.round(cardBoxAfter!.height)).toBe(Math.round(cardBoxBefore!.height));
    expect(cardBoxAfter!.height).toBeGreaterThanOrEqual(220);
    await expect(cardMediaBox).toHaveCSS("background-color", "rgb(11, 64, 88)");

    failedUrls.length = 0;
    await page.goto("/destinos/bariloche");
    const heroSection = page.locator("main > section").first();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const heroBoxBefore = await heroSection.boundingBox();
    expect(heroBoxBefore).not.toBeNull();
    await expect.poll(() => failedUrls.length).toBeGreaterThan(0);
    const heroBoxAfter = await heroSection.boundingBox();
    expect(heroBoxAfter).not.toBeNull();
    expect(Math.round(heroBoxAfter!.height)).toBe(Math.round(heroBoxBefore!.height));
    expect(heroBoxAfter!.height).toBeGreaterThanOrEqual(300);
    await expect(heroSection).toHaveCSS("background-color", "rgb(11, 64, 88)");
  });

  test("salvador publica enero, morro y el solo aéreo", async ({ page }) => {
    await page.goto("/destinos/salvador-de-bahia");
    await expect(page.getByText("Vila Galé Salvador").first()).toBeVisible();
    await expect(page.getByText("Salvador y Morro de São Paulo").first()).toBeVisible();
    await expect(page.getByText("Solo aéreo a Salvador").first()).toBeVisible();
  });

  test("punta cana publica la próxima salida del seed y bayahibe solo adultos", async ({
    page,
  }) => {
    const departure = firstActiveUpcomingDeparture("punta-cana");
    await page.goto("/destinos/punta-cana");
    await expect(page.getByRole("heading", { name: "Paquetes a Punta Cana" })).toBeVisible();
    const salidas = page.locator("#salidas");
    await expect(salidas.getByText(departure.displayDate, { exact: true }).first()).toBeVisible();
    if (departure.program) {
      await expect(salidas.getByText(departure.program, { exact: true }).first()).toBeVisible();
    }
    await page.goto("/destinos/bayahibe");
    await expect(page.getByText("Solo adultos").first()).toBeVisible();
  });

  test("home carga con la marca, sin barra de promo y con el CTA principal", async ({ page }) => {
    await page.goto("/");
    // D-016: la barra está apagada en código aunque el seed tenga la promo publicada.
    await expect(
      page.getByRole("button", { name: /Salida Especial Charter: F1 GP de São Paulo/i }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("heading", {
        name: /787 Rumbos: tu agencia en el Aeropuerto de Córdoba/i,
      }),
    ).toBeVisible();
    const hero = page.locator("#hero");
    const quoteForm = hero.getByRole("form", { name: /cotizá tu pasaje/i });
    await expect(quoteForm).toBeVisible();
    await hero.getByRole("button", { name: /cotizar lima \(LIM\)/i }).click();
    await expect(hero.getByLabel("Destino", { exact: true })).toHaveValue("Lima");
    await expect(quoteForm).toBeFocused();
    await expect(hero.getByRole("button", { name: /lima \(LIM\), elegido/i })).toBeVisible();
    const origin = hero.getByRole("combobox", { name: "Origen" });
    await expect(origin).toHaveValue("Ciudad de Córdoba");
    await origin.focus();
    await origin.press("ArrowDown");
    await expect(hero.getByRole("listbox", { name: /orígenes sugeridos/i })).toBeVisible();
    await hero.getByRole("option", { name: "Ezeiza" }).click();
    await expect(origin).toHaveValue("Ezeiza");
    await expect(hero.getByRole("listbox", { name: /orígenes sugeridos/i })).toBeHidden();
    await expect(hero.getByRole("button", { name: /cotizar por whatsapp/i })).toBeVisible();
    const heroWa = page
      .locator("#hero")
      .getByRole("link", { name: /escribinos por whatsapp/i })
      .first();
    await expect(heroWa).toHaveAttribute("href", /api\.whatsapp\.com/);
    const heroText = decodeURIComponent(
      new URL((await heroWa.getAttribute("href"))!).searchParams.get("text")!,
    );
    expect(heroText).toContain("(Web - Inicio)");
    expect(heroText).not.toContain("Contacto Directo");

    const destinos = page.locator("#destinos");
    await expect(
      destinos.getByRole("link", { name: /escribinos por whatsapp/i }),
    ).toHaveCount(0);
    await expect(
      destinos.getByText("Armamos viajes a medida, nacionales e internacionales.", { exact: true }),
    ).toBeVisible();
    await expect(destinos.getByRole("button", { name: /armar viaje/i })).toBeVisible();
    await expect(
      destinos.getByRole("link", { name: /explorar todos los destinos/i }),
    ).toHaveAttribute("href", "/destinos");

    const footerWa = page
      .locator("footer")
      .getByRole("link", { name: /whatsapp/i })
      .first();
    const footerText = decodeURIComponent(
      new URL((await footerWa.getAttribute("href"))!).searchParams.get("text")!,
    );
    expect(footerText).toContain("(Web - Pie)");
  });

  test("testimonios muestra puntaje real de Google, CTA a reseñas y tarjetas alineadas", async ({
    page,
  }) => {
    await page.goto("/");
    const section = page.locator("#testimonios");
    await expect(
      section.getByRole("heading", { name: "Lo que cuentan quienes ya viajaron", exact: true }),
    ).toBeVisible();
    await expect(
      section.getByRole("img", {
        name: "Calificación en Google: 5,0 de 5 estrellas según 9 reseñas",
      }),
    ).toBeVisible();

    const seeAll = section.getByRole("link", { name: /ver todas en google/i });
    const leaveReview = section.getByRole("link", { name: /dejar reseña en google/i });
    await expect(seeAll).toHaveAttribute("href", GOOGLE_REVIEWS_LINK);
    await expect(leaveReview).toHaveAttribute("href", GOOGLE_WRITE_REVIEW_LINK);
    await expect(section.getByRole("link", { name: /ver en maps/i })).toHaveCount(0);

    const [seeAllBg, leaveReviewBg] = await Promise.all([
      seeAll.evaluate((el) => getComputedStyle(el).backgroundColor),
      leaveReview.evaluate((el) => getComputedStyle(el).backgroundColor),
    ]);
    expect(seeAllBg).toBe("rgb(11, 64, 88)");
    expect(leaveReviewBg).toBe("rgba(0, 0, 0, 0)");

    const footerTops = await section
      .locator("article footer > div")
      .evaluateAll((nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().top)));
    expect(footerTops).toHaveLength(3);
    expect(Math.max(...footerTops) - Math.min(...footerTops)).toBeLessThanOrEqual(1);
  });

  test("servicios usa sentence case y comunidad reemplaza el flyer de Brasil sin precios", async ({
    page,
  }) => {
    await page.goto("/");

    const servicios = page.locator("#servicios");
    await expect(servicios.locator("h3")).toHaveText([
      "Pasajes aéreos",
      "Alojamiento",
      "Traslados",
      "Asistencia médica",
      "Pasajes de ómnibus",
    ]);
    await expect(
      servicios.getByText(
        "Vuelos nacionales e internacionales, la mayoría con salida desde Córdoba.",
        { exact: true },
      ),
    ).toBeVisible();
    await expect(
      servicios.getByRole("link", { name: /Pasajes aéreos/ }),
    ).toHaveAttribute("href", "/aereos");

    await expect(page.locator("body")).not.toContainText(/USD|Junio 2026/i);

    const comunidad = page.locator("section", {
      has: page.getByRole("heading", { name: "Comunidad 787 Rumbos", exact: true }),
    });
    const tiles = comunidad.locator("div.grid > a");
    await expect(tiles).toHaveCount(6);
    const brasilTile = tiles.nth(3);
    await expect(brasilTile).toHaveAttribute(
      "href",
      "https://www.instagram.com/p/DchTvXII--Y/",
    );
    await expect(brasilTile).toContainText("Volá directo a Brasil desde Córdoba");
    await expect(brasilTile).not.toContainText(/USD|Junio 2026/i);
    await expect(
      comunidad.locator('a[href="https://www.instagram.com/p/DXIXc_yjbu2/"]'),
    ).toHaveCount(0);

    const brasilImg = brasilTile.locator("img");
    await brasilImg.scrollIntoViewIfNeeded();
    await expect(brasilImg).toBeVisible();
    await expect
      .poll(() =>
        brasilImg.evaluate((el) => {
          const img = el as HTMLImageElement;
          return img.complete && img.naturalWidth > 0;
        }),
      )
      .toBe(true);
    const currentSrc = await brasilImg.evaluate(
      (el) => (el as HTMLImageElement).currentSrc,
    );
    expect(currentSrc).toContain("/instagram/brasil-directo-w");
    const imgResponse = await page.request.get(currentSrc);
    expect(imgResponse.status()).toBe(200);
    expect(imgResponse.headers()["content-type"]).toContain("image/webp");

    for (const { width, expectedRows } of [
      { width: 1280, expectedRows: [6] },
      { width: 390, expectedRows: [2, 2, 2] },
    ]) {
      await page.setViewportSize({ width, height: 900 });
      const rows = await tiles.evaluateAll((nodes) => {
        const byRow = new Map<number, number>();
        for (const node of nodes) {
          const top = Math.round(node.getBoundingClientRect().top);
          byRow.set(top, (byRow.get(top) ?? 0) + 1);
        }
        return [...byRow.values()];
      });
      expect(rows).toEqual(expectedRows);
    }
  });

  test("cataratas inquire no se etiqueta Salida Confirmada", async ({ page }) => {
    await page.goto("/destinos/cataratas-del-iguazu");
    const salidas = page.locator("#salidas");
    await expect(salidas.getByText("Consultar disponibilidad").first()).toBeVisible();
    await expect(salidas.getByText("Salida Confirmada")).toHaveCount(0);
  });

  test("listado de destinos responde", async ({ page }) => {
    await page.goto("/destinos");
    await expect(page).toHaveURL(/\/destinos\/?$/);
    await expect(
      page.getByRole("heading", { name: /elegí tu próximo rumbo/i }),
    ).toBeVisible();
  });

  test("filtros de destinos: aria-pressed, live region y orden sin precios (QOL-10)", async ({
    page,
  }) => {
    await page.goto("/destinos");

    const regionGroup = page.getByRole("group", { name: /filtrar por región/i });
    const todos = regionGroup.getByRole("button", { name: /^todos$/i });
    const nacionales = regionGroup.getByRole("button", { name: /^nacionales$/i });

    await expect(todos).toHaveAttribute("aria-pressed", "true");
    await expect(nacionales).toHaveAttribute("aria-pressed", "false");

    const live = page.getByTestId("destinos-result-live");
    await expect(live).toHaveAttribute("aria-live", "polite");
    await expect(live).toHaveText("");

    await nacionales.click();
    await expect(nacionales).toHaveAttribute("aria-pressed", "true");
    await expect(todos).toHaveAttribute("aria-pressed", "false");
    await expect(live).toHaveText(/\d+ destinos?/);

    const sort = page.getByLabel(/ordenar/i);
    await expect(sort).toHaveValue("next-departure");
    await expect(sort.locator("option")).toHaveText(["Próxima salida", "Destacados"]);
    await expect(page.getByRole("group", { name: /filtrar por moneda/i })).toHaveCount(0);
    await expect(page.locator("main")).not.toContainText(
      /ARS \$|Tarifa base|Consultá precio actualizado/,
    );

    await sort.selectOption("featured");
    await expect(sort).toHaveValue("featured");
    await todos.click();
    await expect(todos).toHaveAttribute("aria-pressed", "true");
    await expect(live).toHaveText(/\d+ destinos?/);
  });

  test("Armar viaje en card de destinos abre el cotizador en paso 2 prefilled", async ({
    page,
  }) => {
    await page.goto("/destinos");

    const armarViaje = page
      .getByRole("button", { name: /Armar viaje: .+ — abre el cotizador/ })
      .first();
    await expect(armarViaje).toBeVisible();

    const ariaLabel = await armarViaje.getAttribute("aria-label");
    const destName = ariaLabel?.match(/^Armar viaje: (.+) — abre el cotizador$/)?.[1];
    expect(destName).toBeTruthy();

    await armarViaje.click();

    const dialog = page.getByRole("dialog", { name: /armá tu viaje a medida/i });
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("progressbar", { name: /progreso de la cotización/i }),
    ).toHaveAttribute("aria-valuetext", "Paso 2 de 3");
    await expect(
      dialog.getByLabel(/cuándo tenés pensado viajar/i),
    ).toBeVisible();

    await dialog.getByRole("button", { name: /atrás/i }).click();
    await expect(dialog.getByLabel(/a dónde querés viajar/i)).toHaveValue(
      destName!,
    );
  });

  test("el hub de Brasil pone el CTA bajo la intro", async ({ page }) => {
    await page.goto("/destinos/brasil-desde-cordoba");
    const cta = page.getByRole("link", { name: "Cotizar Brasil por WhatsApp" });
    await expect(cta).toBeVisible();
    await expect(cta).toHaveAttribute("href", /api\.whatsapp\.com/);
    const intro = page.getByText(/Armamos paquetes a Brasil desde Córdoba/);
    const how = page.getByRole("heading", { name: /cómo lo armamos/i });
    const introBox = await intro.boundingBox();
    const ctaBox = await cta.boundingBox();
    const howBox = await how.boundingBox();
    expect(introBox).toBeTruthy();
    expect(ctaBox).toBeTruthy();
    expect(howBox).toBeTruthy();
    expect(ctaBox!.y).toBeGreaterThan(introBox!.y);
    expect(ctaBox!.y).toBeLessThan(howBox!.y);
  });

  test("el hub de Caribe cierra con el CTA", async ({ page }) => {
    await page.goto("/destinos/caribe-desde-cordoba");
    const cta = page.getByRole("link", { name: "Cotizar Caribe por WhatsApp" });
    const gridHeading = page.getByRole("heading", { name: /destinos en este catálogo/i });
    await expect(cta).toBeVisible();
    const ctaBox = await cta.boundingBox();
    const gridBox = await gridHeading.boundingBox();
    expect(ctaBox).toBeTruthy();
    expect(gridBox).toBeTruthy();
    expect(ctaBox!.y).toBeGreaterThan(gridBox!.y);
  });

  test("cards de cluster en destinos abren el hub SEO", async ({ page }) => {
    await page.goto("/destinos");
    const hubs = page.getByRole("navigation", { name: /catálogos desde córdoba/i });
    await expect(hubs.getByRole("link", { name: /brasil desde córdoba/i })).toBeVisible();
    await hubs.getByRole("link", { name: /brasil desde córdoba/i }).click();
    await expect(page).toHaveURL(/\/destinos\/brasil-desde-cordoba\/?$/);
    await expect(
      page.getByRole("heading", { name: /paquetes a brasil desde córdoba/i }),
    ).toBeVisible();
  });

  test("ficha de destino (salta) responde", async ({ page }) => {
    await page.goto("/destinos/salta");
    await expect(page).toHaveURL(/\/destinos\/salta\/?$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("destinos sin fechas vigentes siguen visibles con Fechas a consultar", async ({
    page,
  }) => {
    const todayIso = getTodayIsoInBuenosAires();
    const pastOnlyGroup = destinationsData.filter(
      (dest) =>
        dest.departures.length > 0 &&
        dest.departures.every((dep) => dep.date < todayIso || dep.status === "sold-out"),
    );
    const upcomingGroup = destinationsData.filter((dest) =>
      dest.departures.some((dep) => dep.date >= todayIso && dep.status !== "sold-out"),
    );

    expect(pastOnlyGroup.length).toBeGreaterThan(0);

    await page.goto("/destinos");
    for (const name of ["Cancún", "Riviera Maya", "Punta Cana", "Salta"]) {
      await expect(page.getByRole("heading", { name, level: 2 })).toBeVisible();
    }
    await expect(page.getByText("Consultar fechas", { exact: true })).toHaveCount(0);

    for (const dest of pastOnlyGroup.slice(0, 3)) {
      const card = page.locator("article", {
        has: page.getByRole("heading", { name: dest.name, level: 2 }),
      });
      await expect(card.getByText(CONSULT_DATES_LABEL, { exact: true })).toBeVisible();
      for (const pastDep of dest.departures) {
        await expect(card.getByText(pastDep.displayDate, { exact: true })).toHaveCount(0);
      }
    }

    if (upcomingGroup.length > 0) {
      const titles = await page.locator("article h2").allTextContents();
      const lastUpcomingIdx = Math.max(...upcomingGroup.map((d) => titles.indexOf(d.name)));
      const firstPastOnlyIdx = Math.min(...pastOnlyGroup.map((d) => titles.indexOf(d.name)));
      expect(firstPastOnlyIdx).toBeGreaterThan(lastUpcomingIdx);
    }

    await page.goto("/destinos/salidas-grupales-desde-cordoba");
    await expect(page.getByText("A medida", { exact: true })).toHaveCount(0);
    for (const dest of pastOnlyGroup.slice(0, 2)) {
      const card = page.locator("article", {
        has: page.getByRole("heading", { name: dest.name, level: 3 }),
      });
      await expect(card).toBeVisible();
      await expect(card.getByText(CONSULT_DATES_LABEL, { exact: true })).toBeVisible();
      for (const pastDep of dest.departures) {
        await expect(card.getByText(pastDep.displayDate, { exact: true })).toHaveCount(0);
      }
    }

    const consultSample = pastOnlyGroup[0]!;
    const response = await page.goto(`/destinos/${consultSample.slug}`);
    expect(response?.status()).toBe(200);
    const salidas = page.locator("#salidas");
    await expect(
      salidas.getByRole("heading", { name: CONSULT_DATES_LABEL, level: 3 }),
    ).toBeVisible();
    await expect(salidas.getByText("Viaje Realizado")).toHaveCount(0);
    for (const pastDep of consultSample.departures) {
      await expect(salidas.getByText(pastDep.displayDate, { exact: true })).toHaveCount(0);
    }
    const waLink = salidas.getByRole("link", { name: /consultar fechas por whatsapp/i });
    await expect(waLink).toBeVisible();
    const waText = new URL((await waLink.getAttribute("href"))!).searchParams.get("text") ?? "";
    expect(waText).toContain("(Web - Ficha ");

    const jsonLdScripts = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    for (const raw of jsonLdScripts) {
      expect(raw).not.toContain("startDate");
    }
  });

  test("página legal responde", async ({ page }) => {
    await page.goto("/legal");
    await expect(
      page.getByRole("heading", { name: /información legal/i }),
    ).toBeVisible();
  });

  test("hub de aéreos responde", async ({ page }) => {
    await page.goto("/aereos");
    await expect(page).toHaveURL(/\/aereos\/?$/);
    await expect(
      page.getByRole("heading", { name: /pasajes aéreos desde córdoba/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /cotizar vuelo por whatsapp/i }).first(),
    ).toBeVisible();
  });

  test("landing LATAM Córdoba responde", async ({ page }) => {
    await page.goto("/aereos/latam-cordoba");
    await expect(page).toHaveURL(/\/aereos\/latam-cordoba\/?$/);
    await expect(
      page.getByRole("heading", { name: /pasajes latam en córdoba/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /cotizar latam por whatsapp/i }).first(),
    ).toBeVisible();
  });

  test("landing GOL Córdoba responde", async ({ page }) => {
    await page.goto("/aereos/gol-cordoba");
    await expect(page).toHaveURL(/\/aereos\/gol-cordoba\/?$/);
    await expect(
      page.getByRole("heading", { name: /pasajes gol en córdoba/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /cotizar gol por whatsapp/i }).first(),
    ).toBeVisible();
  });
});

test.describe("seo metadata", () => {
  const www = "https://www.787rumbos.com.ar";

  test("home, /destinos y ficha usan canonical www", async ({ page }) => {
    for (const path of ["/", "/destinos", "/destinos/bariloche"]) {
      await page.goto(path);
      const canonical = page.locator('link[rel="canonical"]');
      await expect(canonical).toHaveAttribute("href", new RegExp(`^${www}`));
      if (path === "/") {
        await expect(canonical).toHaveAttribute("href", www);
      } else {
        await expect(canonical).toHaveAttribute("href", `${www}${path}`);
      }
    }
  });

  test("ficha de destino overridea twitter:title y twitter:description", async ({
    page,
  }) => {
    await page.goto("/destinos/bariloche");

    const title = await page.locator('meta[property="og:title"]').getAttribute("content");
    const description = await page
      .locator('meta[property="og:description"]')
      .getAttribute("content");
    expect(title).toBeTruthy();
    expect(description).toBeTruthy();

    await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute(
      "content",
      title!,
    );
    await expect(page.locator('meta[name="twitter:description"]')).toHaveAttribute(
      "content",
      description!,
    );
    await expect(page.locator('meta[name="twitter:title"]')).not.toHaveAttribute(
      "content",
      "787 Rumbos | Agencia de Viajes en Córdoba",
    );

    const twitterImage = await page
      .locator('meta[name="twitter:image"]')
      .getAttribute("content");
    expect(twitterImage).toMatch(/bariloche/i);
  });
});

test.describe("mcp", () => {
  test("sin clave, /api/mcp responde 401 y noindex", async ({ request }) => {
    const response = await request.post("/api/mcp", {
      headers: {
        accept: "application/json, text/event-stream",
        "content-type": "application/json",
      },
      data: {
        jsonrpc: "2.0",
        id: "1",
        method: "tools/list",
        params: {},
      },
    });
    expect(response.status()).toBe(401);
    expect(response.headers()["x-robots-tag"] ?? "").toContain("noindex");
  });
});

test.describe("admin", () => {
  test("el login de /admin responde", async ({ page }) => {
    const response = await page.goto("/admin");
    expect(response).not.toBeNull();
    expect(response?.status()).toBe(200);
    await expect(page.locator("form")).toBeVisible();
    // Sin usuarios en la base, Payload muestra "crear primer usuario" con dos campos de contraseña.
    await expect(page.locator('input[type="password"]').first()).toBeVisible();
  });
});

test.describe("cotizador", () => {
  test("el CTA final abre el modal de cotización", async ({ page }) => {
    // Browsers report CSP violations through this event, not the console.
    await page.addInitScript(() => {
      const w = window as unknown as { __cspViolations: string[] };
      w.__cspViolations = [];
      document.addEventListener("securitypolicyviolation", (e) =>
        w.__cspViolations.push(`${e.violatedDirective} ${e.blockedURI} ${e.sourceFile}:${e.lineNumber}`),
      );
    });
    const response = await page.goto("/");

    expect(response).not.toBeNull();
    expect(response?.headers()["content-security-policy"]).toContain(
      "upgrade-insecure-requests",
    );
    expect(response?.headers()["content-security-policy"]).not.toContain("'unsafe-eval'");
    expect(response?.headers()["strict-transport-security"]).toContain(
      "max-age=63072000",
    );

    await page
      .locator("section", {
        has: page.getByRole("heading", { name: /ya sabés a dónde querés ir/i }),
      })
      .getByRole("button", { name: /armar viaje/i })
      .click();

    const dialog = page.getByRole("dialog", { name: /armá tu viaje a medida/i });
    await expect(dialog).toBeVisible();
    await expect(
      page.getByLabel(/a dónde querés viajar/i),
    ).toBeVisible();

    // Chips = subset del catálogo Payload (no lista estática de constants).
    await expect(dialog.getByText(/destinos populares/i)).toBeVisible();
    const suggestionChips = dialog.locator('button[aria-pressed]');
    await expect(suggestionChips.first()).toBeVisible();
    expect(await suggestionChips.count()).toBeGreaterThan(0);
    expect(await suggestionChips.count()).toBeLessThanOrEqual(6);
    const cspViolations = await page.evaluate(
      () => (window as unknown as { __cspViolations: string[] }).__cspViolations,
    );
    expect(cspViolations).toEqual([]);
  });
});

test.describe("navbar en el hero", () => {
  test("mantiene los CTAs desktop ocultos desde el HTML inicial y al volver arriba", async ({ page }) => {
    const response = await page.goto("/", { waitUntil: "domcontentloaded" });

    expect(response).not.toBeNull();
    const initialHtml = await response!.text();
    const initialDesktopCtaMarkup = initialHtml.match(
      /<div[^>]*data-testid="desktop-navbar-ctas"[^>]*>/
    )?.[0];

    expect(initialDesktopCtaMarkup).toContain('aria-hidden="true"');
    expect(initialDesktopCtaMarkup).toContain('inert=""');

    const nav = page.getByRole("navigation", { name: "Navegación principal" });
    const navCtaGroup = nav.getByTestId("desktop-navbar-ctas");
    const navCtaGrid = nav.locator("div.opacity-0").first();
    const navCta = nav.locator('button[aria-label^="Armar viaje"]').first();

    await expect(navCtaGroup).toHaveAttribute("aria-hidden", "true");
    await expect(navCtaGroup).toHaveAttribute("inert", "");
    await expect(navCtaGrid).toHaveCSS("opacity", "0");

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(navCta).toBeVisible();
    await expect(navCtaGroup).toHaveAttribute("aria-hidden", "false");

    const glowGeometry = await navCta.evaluate((button) => {
      const clipContainer = button.closest<HTMLElement>(".navbar-cta-clip");
      if (!clipContainer) return null;

      const clipStyles = window.getComputedStyle(clipContainer);
      return {
        boxShadow: window.getComputedStyle(button).boxShadow,
        overflow: clipStyles.overflow,
        overflowClipMargin: Number.parseFloat(clipStyles.overflowClipMargin),
      };
    });

    expect(glowGeometry).not.toBeNull();
    expect(glowGeometry?.boxShadow).not.toBe("none");
    expect(glowGeometry?.overflow).toBe("clip");
    expect(glowGeometry?.overflowClipMargin).toBeGreaterThanOrEqual(24);

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(navCtaGroup).toHaveAttribute("aria-hidden", "true");
    await expect(navCtaGrid).toHaveCSS("opacity", "0");

    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(nav.locator("div.opacity-0").first()).toHaveCSS("opacity", "0");
  });
});
