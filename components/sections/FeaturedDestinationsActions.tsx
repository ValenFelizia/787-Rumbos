"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { PrimaryCta, SecondaryCta } from "@/components/conversion";
import { useModal } from "@/lib/context/ModalContext";
import { trackDestacadosClick, trackWaOrigin } from "@/lib/wa-analytics";
import { waHref, waOrigin, type WaRecipe } from "@/lib/wa-recipe";

type Slot = { destino: string; slot: number };

export function FeaturedDestinationLink({
  destino,
  slot,
  href,
  className,
  "aria-label": ariaLabel,
  children,
}: Slot & {
  href: string;
  className: string;
  "aria-label"?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={className}
      aria-label={ariaLabel}
      onClick={() => trackDestacadosClick({ destino, slot, accion: "ficha" })}
    >
      {children}
    </Link>
  );
}

export function FeaturedDestinationWaCta({
  destino,
  slot,
  destinationName,
}: Slot & { destinationName: string }) {
  const recipe: WaRecipe = { id: "home-card", destinationName };
  return (
    <SecondaryCta
      size="full"
      label="Consultar este destino"
      href={waHref(recipe)}
      aria-label={`Consultar este destino: ${destinationName} por WhatsApp`}
      className="whitespace-nowrap"
      onClick={() => {
        trackDestacadosClick({ destino, slot, accion: "wa" });
        trackWaOrigin({ origin: waOrigin(recipe), route: window.location.pathname });
      }}
    />
  );
}

export function FeaturedQuoteButton() {
  const { openModal } = useModal();
  return (
    <PrimaryCta
      onClick={() => openModal(undefined, "Destacados Home - Armar viaje")}
      aria-label="Armar viaje — abre el cotizador personalizado"
      className="font-bold"
    />
  );
}
