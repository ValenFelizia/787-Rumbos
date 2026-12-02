/**
 * Comentarios añadidos con fines educativos.
 * layout.tsx (App Router de Next.js)
 *
 * Este archivo define el "Root Layout": el esqueleto HTML común a todas las rutas
 * de la aplicación. Aquí vive la estructura mínima que envuelve cada página:
 * <html> y <body>, estilos globales, fuentes y componentes que deben persistir
 * al navegar (por ejemplo analítica). Es el análogo a un documento HTML base
 * compartido, no el contenido específico de una ruta.
 */
import type { Metadata } from 'next'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { elaineSans, zalandoSans } from '@/lib/fonts'
import { ModalProvider } from '@/lib/context/ModalContext'
import { QuoteModal } from '@/components/sections/QuoteModal'
import { getQuoteSuggestionNames } from '@/lib/catalog/repository'
import { GOOGLE_MAPS_LINK, AGENCY_PHONE, OFFICE_GEO } from '@/lib/constants'
import { getMetadataBase, siteUrl } from '@/lib/site-url'
import { serializeJsonLd } from '@/lib/json-ld-script'
import '../globals.css'

const siteTitle = '787 Rumbos | Agencia de Viajes en Córdoba'
const siteDescription =
  'Agencia de viajes en el Aeropuerto de Córdoba. Pasajes aéreos, ómnibus y paquetes a medida. Consultá por WhatsApp o pasá por el hall de arribos.'
const socialDescription =
  'Viajá con el respaldo de 787 Rumbos. Atención personalizada, pasajes emitidos en el momento y paquetes a medida desde Córdoba.'
const ogImage = {
  url: '/og-image.jpg',
  width: 1200,
  height: 630,
  alt: '787 Rumbos — Agencia de viajes en el Aeropuerto de Córdoba',
}

/** Metadatos del sitio leídos por Next.js para SEO, pestaña del navegador y previews sociales.
 *  El objeto Metadata de Next.js genera automáticamente las etiquetas <meta> correspondientes
 *  en el <head> del HTML. El campo `openGraph` genera las etiquetas og: que WhatsApp e
 *  Instagram usan para mostrar el preview enriquecido cuando alguien comparte el link.
 *  `metadataBase` (vía `getMetadataBase`) fija el host canónico www para URLs relativas.
 */
export const metadata: Metadata = {
  title: siteTitle,
  description: siteDescription,
  metadataBase: getMetadataBase(),
  alternates: {
    canonical: siteUrl('/'),
  },
  themeColor: '#0b4058',
  manifest: '/site.webmanifest',
  openGraph: {
    title: siteTitle,
    description: socialDescription,
    url: siteUrl('/'),
    siteName: '787 Rumbos',
    locale: 'es_AR',
    type: 'website',
    images: [ogImage],
  },
  twitter: {
    card: 'summary_large_image',
    title: siteTitle,
    description: socialDescription,
    images: [ogImage],
  },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: [{ url: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
  },
}

// ISR de 24 h para lo que depende de la fecha. Publicar en el CMS invalida `catalog` y `promo`.
export const revalidate = 86_400;

/**
 * `children` es un prop especial de React: representa el "hueco" donde Next.js
 * inyecta el árbol de componentes de la ruta activa (por ejemplo `app/page.tsx`
 * para la raíz `/`, u otras carpetas con `page.tsx`). No es un texto fijo: es
 * el resultado de resolver la ruta actual y renderizar su página dentro de este layout.
 * Así se anidan layouts y páginas: este componente no importa la página directamente;
 * el framework pasa el contenido ya resuelto como `children`.
 */
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  /**
   * JSON-LD (JavaScript Object Notation for Linked Data) — Datos estructurados.
   * Este script no es visible para el usuario pero sí para Google.
   * Permite que Google entienda que este sitio es una agencia de viajes
   * con una ubicación física, número de teléfono y URL propios.
   * Puede generar "rich results" en las búsquedas: resultados con datos
   * de contacto, mapa de Google, horarios, etc. directamente en la SERP.
   *
   * Schema.org es el vocabulario estándar que usan Google, Bing y Yahoo.
   * TravelAgency hereda de LocalBusiness que hereda de Organization.
   */
  const suggestionDestinations = await getQuoteSuggestionNames();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": ["TravelAgency", "LocalBusiness"],
    name: "787 Rumbos",
    description:
      "Agencia de viajes en el Aeropuerto de Córdoba. Pasajes aéreos, paquetes personalizados y atención humana.",
    url: siteUrl("/"),
    telephone: AGENCY_PHONE.tel,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Av. La Voz del Interior 8500, En el Aeropuerto Internacional Ingeniero Aeronáutico Ambrosio Taravella",
      addressLocality: "Córdoba",
      addressRegion: "Córdoba",
      postalCode: "X5147XAA",
      addressCountry: "AR",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: OFFICE_GEO.latitude,
      longitude: OFFICE_GEO.longitude,
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "08:30",
        closes: "18:00",
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: "Saturday",
        opens: "08:30",
        closes: "13:00",
      },
    ],
    hasMap: GOOGLE_MAPS_LINK,
    sameAs: [
      "https://www.instagram.com/787rumbos/",
      GOOGLE_MAPS_LINK,
    ],
    priceRange: "$$",
  };

  return (
    <html lang="es">
      <body className={`${elaineSans.variable} ${zalandoSans.variable} antialiased`}>
        <ModalProvider suggestionDestinations={suggestionDestinations}>
          {children}
          {/* Analytics solo en producción para no contaminar datos en desarrollo */}
          {process.env.NODE_ENV === 'production' && <Analytics />}
          {process.env.NODE_ENV === 'production' && <SpeedInsights />}
          {/* Modal del cotizador */}
          <QuoteModal />
        </ModalProvider>
        {/* Datos estructurados JSON-LD — visible para buscadores, no para usuarios */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        />
      </body>
    </html>
  )
}
