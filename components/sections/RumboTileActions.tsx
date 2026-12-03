"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useModal } from "@/lib/context/ModalContext";
import { trackRumboClick, type RumboTile } from "@/lib/wa-analytics";

export function RumboLink({
  tile,
  href,
  className,
  children,
}: {
  tile: Exclude<RumboTile, "a-medida">;
  href: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={className} onClick={() => trackRumboClick(tile)}>
      {children}
    </Link>
  );
}

export function RumboQuoteButton({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  const { openModal } = useModal();
  return (
    <button
      type="button"
      onClick={() => {
        trackRumboClick("a-medida");
        openModal(undefined, "Rumbos Home");
      }}
      className={className}
      aria-label="Lo armamos con vos — abre el cotizador personalizado"
    >
      {children}
    </button>
  );
}
