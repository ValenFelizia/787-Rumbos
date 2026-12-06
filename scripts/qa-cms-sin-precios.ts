/**
 * Integración contra Postgres (D-016): el CMS guarda y publica sin precios.
 * Corre los hooks y validaciones reales de Payload con usuarios de cada rol.
 *
 * Requiere el seed con demos (SEED_DEMO_USERS=true) en una base descartable.
 * Uso: npm run qa:cms-sin-precios
 */
import assert from "node:assert/strict";
import { getPayload, type Payload } from "payload";
import config from "../payload.config";

const SLUG = "qa-sin-precios";

type Check = { name: string; run: () => Promise<string> };

async function userByRole(payload: Payload, role: string) {
  const found = await payload.find({
    collection: "users",
    where: { role: { equals: role } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const user = found.docs[0];
  assert.ok(user, `falta un usuario ${role}: corré el seed con SEED_DEMO_USERS=true`);
  return { ...user, collection: "users" as const };
}

async function main(): Promise<void> {
  const payload = await getPayload({ config });
  const encargado = await userByRole(payload, "encargado");
  const agente = await userByRole(payload, "agente");
  const salvador = (
    await payload.find({
      collection: "destinations",
      where: { slug: { equals: "salvador-de-bahia" } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
  ).docs[0];
  assert.ok(salvador, "falta salvador-de-bahia en el seed");

  const stale = await payload.find({
    collection: "destinations",
    where: { slug: { equals: SLUG } },
    draft: true,
    depth: 0,
    overrideAccess: true,
  });
  for (const doc of stale.docs) {
    await payload.delete({ collection: "destinations", id: doc.id, overrideAccess: true });
  }

  let createdId: number | undefined;
  const nextMonth = new Date();
  nextMonth.setMonth(nextMonth.getMonth() + 1);
  const futureDay = nextMonth.toISOString().slice(0, 10);

  const checks: Check[] = [
    {
      name: "encargado crea y publica un destino sin ningún campo de precio ni moneda",
      run: async () => {
        const doc = await payload.create({
          collection: "destinations",
          user: encargado,
          overrideAccess: false,
          draft: false,
          data: {
            slug: SLUG,
            sortOrder: 999,
            name: "QA sin precios",
            country: "Argentina",
            region: "nacional",
            heroImage: salvador.heroImage as number,
            description: "Destino de prueba de D-016.",
            metaTitle: "QA sin precios",
            metaDescription: "No publicar.",
            departures: [
              {
                date: futureDay,
                displayDate: "Fecha de prueba",
                status: "confirmed",
                transport: "aereo",
                nights: 3,
              },
            ],
            _status: "published",
          },
        });
        createdId = doc.id;
        assert.equal(doc._status, "published");
        assert.equal(doc.priceFrom ?? null, null);
        assert.equal(doc.priceValidUntil ?? null, null);
        return `id ${doc.id}; _status=${doc._status}; currency=${doc.currency ?? "null"} (default oculto)`;
      },
    },
    {
      name: "encargado publica con currency en null y todos los precios vaciados",
      run: async () => {
        assert.ok(createdId);
        const doc = await payload.update({
          collection: "destinations",
          id: createdId,
          user: encargado,
          overrideAccess: false,
          draft: false,
          data: {
            priceFrom: null,
            currency: null,
            priceNote: null,
            priceValidUntil: null,
            departures: [
              {
                date: futureDay,
                displayDate: "Fecha de prueba",
                status: "inquire",
                transport: "aereo",
                nights: 3,
                priceFrom: null,
                currency: null,
                priceIsFinal: false,
                priceValidUntil: null,
              },
            ],
            _status: "published",
          },
        });
        assert.equal(doc._status, "published");
        assert.equal(doc.currency ?? null, null);
        return `_status=${doc._status}; currency=null; sin vigencia`;
      },
    },
    {
      name: "encargado publica un destino con precio guardado y sin vigencia",
      run: async () => {
        assert.ok(createdId);
        const doc = await payload.update({
          collection: "destinations",
          id: createdId,
          user: encargado,
          overrideAccess: false,
          draft: false,
          data: { priceFrom: 1000, currency: "USD", priceValidUntil: null, _status: "published" },
        });
        assert.equal(doc._status, "published");
        return `_status=${doc._status}; sin «Indicá hasta cuándo vale el precio»`;
      },
    },
    {
      name: "agente publica un cambio de salidas con precios ocultos sin tocar",
      run: async () => {
        const current = await payload.findByID({
          collection: "destinations",
          id: salvador.id,
          depth: 0,
          overrideAccess: true,
        });
        const today = new Date().toISOString().slice(0, 10);
        const target = (current.departures ?? []).findIndex((row) => row.date >= today);
        assert.ok(target >= 0, "salvador no tiene salidas futuras");
        const departures = (current.departures ?? []).map((row, index) =>
          index === target ? { ...row, status: row.status === "inquire" ? "confirmed" : "inquire" } : row,
        ) as typeof current.departures;
        const doc = await payload.update({
          collection: "destinations",
          id: salvador.id,
          user: agente,
          overrideAccess: false,
          draft: false,
          data: { ...current, departures, _status: "published" },
        });
        assert.equal(doc._status, "published");
        return `_status=${doc._status}; priceFrom guardado=${doc.priceFrom ?? "null"}`;
      },
    },
    {
      name: "agente no publica un precio",
      run: async () => {
        await assert.rejects(
          payload.update({
            collection: "destinations",
            id: salvador.id,
            user: agente,
            overrideAccess: false,
            draft: false,
            data: { priceFrom: 1, _status: "published" },
          }),
          /Cambiaste campos que requieren aprobación \(precio desde\)/,
        );
        return "rechazado: «Cambiaste campos que requieren aprobación (precio desde)»";
      },
    },
    {
      name: "encargado publica la promo con precio y sin vigencia",
      run: async () => {
        const promo = await payload.updateGlobal({
          slug: "featuredPromo",
          user: encargado,
          overrideAccess: false,
          draft: false,
          data: { price: "USD 1", priceValidUntil: null, _status: "published" },
        });
        assert.equal(promo._status, "published");
        return `_status=${promo._status}; sin error de vigencia`;
      },
    },
  ];

  let failed = 0;
  for (const check of checks) {
    try {
      console.log(`PASS ${check.name} — ${await check.run()}`);
    } catch (error) {
      failed += 1;
      console.log(`FAIL ${check.name} — ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  if (createdId) {
    await payload.delete({ collection: "destinations", id: createdId, overrideAccess: true });
  }
  console.log(`qa-cms-sin-precios: ${checks.length - failed}/${checks.length} pass`);
  process.exit(failed === 0 ? 0 : 1);
}

await main();
