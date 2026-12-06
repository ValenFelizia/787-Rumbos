"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { PrimaryCta, SecondaryCta } from "@/components/conversion";
import { useModal } from "@/lib/context/ModalContext";
import { trackProximasClick, trackWaOrigin } from "@/lib/wa-analytics";
import { waHref, waOrigin, type WaRecipe } from "@/lib/wa-recipe";

type Slot = { destino: string; slot: number };

export function ProximasLink({
  destino,
  slot,
  href,
  className,
  children,
}: Slot & { href: string; className: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={className}
      onClick={() => trackProximasClick({ destino, slot, accion: "ficha" })}
    >
      {children}
    </Link>
  );
}

export function ProximasWaCta({
  destino,
  slot,
  destinationName,
  displayDate,
}: Slot & { destinationName: string; displayDate: string }) {
  const recipe: WaRecipe = { id: "home-card", destinationName, displayDate };
  return (
    <SecondaryCta
      size="full"
      label="Consultar esta salida"
      href={waHref(recipe)}
      aria-label={`Consultar esta salida a ${destinationName} por WhatsApp`}
      onClick={() => {
        trackProximasClick({ destino, slot, accion: "wa" });
        trackWaOrigin({ origin: waOrigin(recipe), route: window.location.pathname });
      }}
    />
  );
}

export function SalidasQuoteButton() {
  const { openModal } = useModal();
  return (
    <PrimaryCta
      onClick={() => openModal(undefined, "Salidas Home")}
      aria-label="Armar viaje — abre el cotizador personalizado"
      className="font-bold"
    />
  );
}

const GRID_RECIPE: WaRecipe = { id: "home-grid" };

export function SalidasGridWaCta() {
  return (
    <SecondaryCta
      href={waHref(GRID_RECIPE)}
      aria-label="Escribinos por WhatsApp — abre el chat directo"
      className="font-bold"
      onClick={() =>
        trackWaOrigin({ origin: waOrigin(GRID_RECIPE), route: window.location.pathname })
      }
    />
  );
}
