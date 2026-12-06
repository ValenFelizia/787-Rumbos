"use client";

import { PrimaryCta } from "@/components/conversion";
import { useModal } from "@/lib/context/ModalContext";

export function SalidasQuoteButton() {
  const { openModal } = useModal();
  return (
    <PrimaryCta
      onClick={() => openModal()}
      aria-label="Armar viaje — abre el cotizador personalizado"
      className="font-bold"
    />
  );
}
