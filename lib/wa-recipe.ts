/**
 * Closed chat openers for the conversion audit.
 * Callers pass a recipe. The tag string is compiled here.
 */
import type { ClusterId } from "@/lib/clusters-data";
import { AGENCY_PHONE, whatsappLink } from "@/lib/constants";

export type WaRecipe =
  | { id: "home-hero" }
  | { id: "home-grid" }
  | { id: "footer" }
  | {
      id: "home-card";
      destinationName: string;
      displayDate: string;
    }
  | {
      id: "ficha";
      destinationName: string;
      displayDate: string | null;
    }
  | {
      id: "detail-date";
      destinationName: string;
      displayDate: string;
      program: string | null;
    }
  | { id: "detail-bespoke"; destinationName: string }
  | { id: "cluster"; clusterId: ClusterId }
  | { id: "quote-bypass" };

type WebTag =
  | { kind: "inicio" }
  | { kind: "inicio-grilla" }
  | { kind: "inicio-departure"; destination: string }
  | { kind: "pie" }
  | { kind: "ficha"; destination: string }
  | { kind: "detalle-destino" }
  | { kind: "cluster"; clusterId: ClusterId }
  | { kind: "cotizador-directo" };

const CLUSTER_LABEL = {
  brasil: "Brasil",
  caribe: "Caribe",
  "argentina-bus": "Argentina Bus",
  "salidas-grupales": "Salidas Grupales",
} as const satisfies Record<ClusterId, string>;

const CLUSTER_BODY = {
  brasil: "Hola 787 Rumbos! Quiero consultar por un viaje a Brasil desde Córdoba.",
  caribe: "Hola 787 Rumbos! Quiero consultar por un viaje al Caribe desde Córdoba.",
  "argentina-bus": "Hola 787 Rumbos! Quiero consultar por un viaje en bus desde Córdoba.",
  "salidas-grupales":
    "Hola 787 Rumbos! Quiero ver las próximas salidas grupales desde Córdoba.",
} as const satisfies Record<ClusterId, string>;

const GENERAL_BODY = "Hola 787 Rumbos! Quería hacer una consulta general...";

/** Tag text without `(Web - …)`. Analytics `origin` uses the same string. */
function tagLabel(tag: WebTag): string {
  switch (tag.kind) {
    case "inicio":
      return "Inicio";
    case "inicio-grilla":
      return "Inicio grilla";
    case "inicio-departure":
      return `Inicio ${tag.destination}`;
    case "pie":
      return "Pie";
    case "ficha":
      return `Ficha ${tag.destination}`;
    case "detalle-destino":
      return "Detalle Destino";
    case "cluster":
      return `Cluster ${CLUSTER_LABEL[tag.clusterId]}`;
    case "cotizador-directo":
      return "Cotizador Directo";
  }
}

function present(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  return trimmed ? trimmed : null;
}

function requireName(name: string): string {
  const trimmed = present(name);
  if (!trimmed) throw new Error("destination name is empty");
  return trimmed;
}

/**
 * First segment before " de ", otherwise the first word.
 * Porto de Galinhas → Porto. Cataratas del Iguazú → Cataratas.
 */
export function destinationShortName(name: string): string {
  const trimmed = name.trim();
  const [beforeDe, ...rest] = trimmed.split(/\s+de\s+/i);
  if (rest.length > 0 && beforeDe) return beforeDe;
  return trimmed.split(/\s+/)[0] ?? trimmed;
}

function messageFor(recipe: WaRecipe): [body: string, tag: WebTag] {
  switch (recipe.id) {
    case "home-hero":
      return [GENERAL_BODY, { kind: "inicio" }];
    case "home-grid":
      return [GENERAL_BODY, { kind: "inicio-grilla" }];
    case "footer":
      return [GENERAL_BODY, { kind: "pie" }];
    case "home-card": {
      const name = requireName(recipe.destinationName);
      const date = present(recipe.displayDate);
      if (!date) throw new Error("home-card date is empty");
      return [
        `Hola, vi ${name} en la web. Salida del ${date}.`,
        { kind: "inicio-departure", destination: destinationShortName(name) },
      ];
    }
    case "ficha": {
      const name = requireName(recipe.destinationName);
      const date = present(recipe.displayDate);
      const body = date
        ? `Hola, vi ${name} en la web y quiero consultar por la salida del ${date}`
        : `Hola, vi ${name} en la web y quiero consultar fechas`;
      return [body, { kind: "ficha", destination: destinationShortName(name) }];
    }
    case "detail-date": {
      const name = requireName(recipe.destinationName);
      const date = present(recipe.displayDate);
      if (!date) throw new Error("detail-date date is empty");
      const program = present(recipe.program);
      const programSuffix = program ? ` (${program})` : "";
      return [
        `Hola, quiero consultar disponibilidad para la salida a ${name} del ${date}${programSuffix}.`,
        { kind: "detalle-destino" },
      ];
    }
    case "detail-bespoke": {
      const name = requireName(recipe.destinationName);
      return [
        `Hola, quiero consultar para armar un viaje a medida a ${name}.`,
        { kind: "detalle-destino" },
      ];
    }
    case "cluster":
      return [CLUSTER_BODY[recipe.clusterId], { kind: "cluster", clusterId: recipe.clusterId }];
    case "quote-bypass":
      return [
        "Hola 787 Rumbos! Quería consultar directamente con un asesor...",
        { kind: "cotizador-directo" },
      ];
  }
}

/** Agency WhatsApp URL for one recipe. Same recipe, same string. */
export function waHref(recipe: WaRecipe): string {
  const [body, tag] = messageFor(recipe);
  return whatsappLink(AGENCY_PHONE.whatsapp, `${body} (Web - ${tagLabel(tag)})`);
}

/** The recipe's tag as `trackWaOrigin` expects it: `Inicio Porto`, `Inicio grilla`. */
export function waOrigin(recipe: WaRecipe): string {
  return tagLabel(messageFor(recipe)[1]);
}
