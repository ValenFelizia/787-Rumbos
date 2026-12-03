"use client";
import React, { createContext, useContext, useState } from "react";
import type { QuoteModalOrigin } from "@/lib/quote-message";

interface ModalContextType {
  isOpen: boolean;
  destination: string;
  origin: QuoteModalOrigin | null;
  /** Nombres de destinos CMS para chips del cotizador (SSR → client). */
  suggestionDestinations: string[];
  openModal: (dest?: string, origin?: QuoteModalOrigin) => void;
  closeModal: () => void;
}

const ModalContext = createContext<ModalContextType | undefined>(undefined);

export function ModalProvider({
  children,
  suggestionDestinations = [],
}: {
  children: React.ReactNode;
  suggestionDestinations?: string[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [destination, setDestination] = useState("");
  const [origin, setOrigin] = useState<QuoteModalOrigin | null>(null);

  const openModal = (dest = "", from?: QuoteModalOrigin) => {
    setDestination(dest);
    setOrigin(from ?? null);
    setIsOpen(true);
  };

  const closeModal = () => {
    setIsOpen(false);
    setDestination("");
    setOrigin(null);
  };

  return (
    <ModalContext.Provider
      value={{ isOpen, destination, origin, suggestionDestinations, openModal, closeModal }}
    >
      {children}
    </ModalContext.Provider>
  );
}

export function useModal() {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error("useModal must be used within a ModalProvider");
  }
  return context;
}
