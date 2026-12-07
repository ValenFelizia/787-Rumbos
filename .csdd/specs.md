# 787 Rumbos — Especificaciones vigentes

> **Última actualización:** 2026-12-07
> **Estado:** la base del producto está implementada, incluido el cluster de
> **pasajes aéreos** (hub + LATAM + GOL). El catálogo de destinos y la promo
> destacada viven en Payload CMS en producción (T-008, D-006) y los editan los
> agencieros en `/admin`. Lo siguiente es el alta de usuarios (#86) y el
> backlog del CMS (#87 a #92). El sitio no publica precios (D-016).

El trabajo pendiente vive en [GitHub Issues](https://github.com/ValenFelizia/787-Rumbos/issues). El diagnóstico SEO y de
producto que sirve de contexto, pero no de lista de trabajo activa, se
conserva en [../docs/marketing-growth-audit.md](../docs/marketing-growth-audit.md).

## Negocio y propuesta de valor

787 Rumbos es una agencia de viajes de Córdoba, Argentina, con atención humana
por WhatsApp. La web debe captar consultas calificadas, reforzar confianza y
guiar al usuario hacia ese canal; no reemplaza la atención comercial humana.

- Mix comercial actual: los **pasajes aéreos** son la principal línea de la
  agencia; también se ofrece **asistencia al viajero** y **paquetes turísticos**,
  que siguen siendo una línea visible y válida en la web. La arquitectura
  indexable debe reflejar esa prioridad sin borrar el catálogo de destinos.
- Frase operativa hacia la que se apunta el cluster de aéreos: venta de pasajes
  aéreos de múltiples aerolíneas, con atención humana y presencial en el
  Aeropuerto de Córdoba.
- La oficina se encuentra en el hall de arribos del Aeropuerto Internacional
  Ingeniero Aeronáutico Ambrosio Taravella (Planta Baja, hall de arribos).
- No presentar 787 Rumbos como oficina/boletería oficial de Vía Bariloche ni
  Vía Tac en copy público (hero, FAQ, footer, about, metadata, JSON-LD). Sí
  se mantiene el logo de Vía Bariloche en el carrusel de marcas/proveedores y
  menciones cuando Vía Bariloche es explícitamente el operador del viaje
  (p. ej. salidas en bus).
  Las fotos del mostrador en el hall pueden mostrar la cartelería de Vía Bariloche
  (el local es de Vía Bariloche); ni el copy ni los alt asocian la agencia con esa
  marca.
- La jerarquía del mensaje debe partir de diferenciales verificables: presencia
  física en el aeropuerto, experiencia en transporte y oferta aérea + terrestre.
- La atención humana y el acompañamiento deben explicarse con evidencia y un
  alcance operativo concreto. “Sin bots” / “no un bot” puede vivir como detalle
  secundario (p. ej. FAQ), no como promesa central ni en hubs/hero: en agencias
  de este tamaño la atención humana es la norma, no el diferencial frente a pares.
- Toda promesa pública de tiempo de respuesta o asistencia durante el viaje debe
  corresponder a una operación sostenible y explicitar, donde corresponda, canal,
  horarios, incidencias cubiertas y límites. El sitio no debe sugerir soporte 24/7
  si ese servicio no existe.
- Alcance del acompañamiento (cerrado en T-012): pre + durante + post. El post
  público es mediación/ayuda con proveedores (aerolínea, hotel, asistencia), sin
  política publicada de reembolsos. Durante el viaje se orienta y se gestiona lo
  vinculado a la reserva (más orientación general); no se promete resolver el 100%
  de cualquier problema. Copy preferido: “acompañamiento cercano de punta a punta”,
  “respaldo de principio a fin” (arco temporal, no cobertura absoluta), “mismo equipo
  de punta a punta” (no “la misma persona”). Home: sin bloque dedicado de
  acompañamiento; detalle en FAQ + AboutUs; casos extraordinarios vía testimonios.
- Límites públicos (FAQ): no guardia médica 24/7, no reemplazo de AssistCard/aerolínea,
  no garantía de reubicación ni reembolso. Política formal de reclamos/reembolsos:
  aplazada hasta definición operativa de la agencia.
- Horario oficial de oficina (aeropuerto): lunes a viernes 8:30–18:00; sábados
  8:30–13:00; domingos cerrado de local. Constante canónica: `OFFICE_HOURS` en
  `lib/constants.ts`. Publicado en FAQ, footer y schema. WhatsApp informal fuera de
  horario puede ocurrir; no se publica como cobertura 24/7.
- SLA comercial: en horario de atención, respuesta en menos de 2 horas vía WhatsApp
  de agencia (`AGENCY_PHONE`). Hero anclado al horario. Imprevistos en viaje: línea
  de urgencias (`URGENT_PHONE`) sin tiempo prometido; visible en footer/FAQ, no en CTAs.

## Datos oficiales y contenido comercial

Los datos NAP publicados en footer, schema y Google Business Profile deben
mantenerse consistentes:

| Dato | Valor canónico |
| --- | --- |
| Nombre comercial | 787 Rumbos |
| URL pública preferida | `https://www.787rumbos.com.ar/` (`www` es el host canónico) |
| Dirección | Av. La Voz del Interior 8500, Córdoba, Argentina |
| Referencia | hall de arribos, Planta Baja |
| Código postal | X5147XAA |
| Teléfono de agencia (principal) | 0351 768-8623 (`+54 9 351 768-8623`) — CTAs, schema, NAP, GBP (`AGENCY_PHONE`) |
| Línea de urgencias (viaje en curso) | Mismo número que agencia (`URGENT_PHONE` = `AGENCY_PHONE`). Canal único oficial; no publicar números personales. |
| Google Maps / GBP | [maps.app.goo.gl/ZnVX6SQ7UtDXgbpm7](https://maps.app.goo.gl/ZnVX6SQ7UtDXgbpm7) (place `787 Rumbos`) |
| Coordenadas (schema) | `-31.3172806, -64.2131382` |
| Place key (Maps) | `0x94329becff1264df:0xc85a96783374e09f` · feature `/g/11nr4bc4fc` |
| Reseñas (escribir) | [g.page/r/CZ_gdDN4llrIEBI/review](https://g.page/r/CZ_gdDN4llrIEBI/review) (`GOOGLE_WRITE_REVIEW_LINK`) |
| QR reseñas | `public/qr-resenas-787.png` (`GOOGLE_REVIEW_QR_SRC`) |

Canal público principal: WhatsApp de agencia (`AGENCY_PHONE` en `lib/constants.ts`).
`URGENT_PHONE` apunta al mismo número; el contacto público queda unificado en
+54 9 351 768-8623 (número oficial de la agencia). No publicar números personales
en CTAs, NAP, schema ni citaciones. Footer, schema, Google Business Profile y
citaciones deben reflejar el NAP canónico de la tabla. El enlace de Maps del sitio
(`GOOGLE_MAPS_LINK`) debe apuntar a la ficha de **787 Rumbos**, no a una búsqueda
genérica del aeropuerto.

El sitio no publica precios (D-016). Salidas, disponibilidad, promociones, fotos
y testimonios deben ser reales, vigentes y verificables. Las promociones con fecha de finalización deben
ocultarse al vencer. No deben presentarse testimonios ficticios como si fueran
reales. Las solicitudes de reseñas deben dirigirse a clientes reales, sin
incentivos, selección de opiniones positivas ni texto dictado. No existe un
umbral mínimo de cantidad de reseñas en Google para curar testimonios en la web:
con pocas reseñas auténticas y autorización basta para publicarlas (p. ej. 2–3).
El crecimiento del volumen en GBP sigue en paralelo como señal de autoridad local.
Cada testimonio en la web debe poder atribuirse a una reseña o cliente real
(idealmente con enlace o mención de origen Google) para no leerse como fabricado.
El copy público (secciones, FAQ, metadata, Open Graph, JSON-LD y el seed del
catálogo) no menciona financiación, cuotas, medios de pago ni tarjetas, y no
publica condiciones de pago. Lo que ya está cargado en el CMS lo corrige un
encargado en `/admin`.
Ninguna página muestra montos, monedas, cuotas, vigencias de precio ni
«Consultá precio actualizado»: ni fichas, ni `/destinos`, ni hubs, ni home, ni
promo, ni mensajes de WhatsApp, ni metas generadas, ni JSON-LD (D-016). Si un
texto libre del CMS trae un monto (nota de salida, FAQ, meta description), lo
corrige un encargado en `/admin`: el código no lo filtra.
El feed social de la home funciona como prueba de actividad y acceso a Instagram,
no como catálogo sincronizado (D-018). Vive como una lista única ordenada en
`lib/instagram-posts.ts` (keyed por `imageSrc`, sin `id` numérico manual) con
imágenes estáticas en `public/instagram/` optimizadas por `npm run images:public`.
Para mantenerlo liviano se priorizan piezas evergreen sin precios ni fechas
vencidas y una revisión manual mensual dentro de T-004; no se agrega API de Meta,
CMS ni scraping solo para sostener esa sección.

## Comportamiento vigente del producto

- La landing ofrece CTAs de WhatsApp y un cotizador de tres pasos para
  preclasificar las consultas; los CTAs pueden preseleccionar el destino.
- El catálogo incluye rutas dinámicas de destinos, SEO específico por destino,
  FAQ con schema `FAQPage`, highlights, breadcrumbs, destinos relacionados y
  sitemap actualizado.
- Los hubs de Brasil, Caribe, Argentina en bus y salidas grupales desde Córdoba
  están publicados y enlazados con el catálogo y las fichas de destino.
- En la home, “Destinos destacados” muestra hasta tres destinos, sin precios
  (D-020). La selección es automática (`selectFeaturedDestinations`, tope 3) y
  deduplica por `slug`, sin anticipación mínima de 7 días ni tope por zona.
  Para cada destino con salidas abiertas (`status !== "sold-out"`) en fecha
  igual o posterior a hoy en Buenos Aires, toma la salida más cercana (si hay
  empate de fecha dentro del destino, prefiere paquete con hotel sobre solo
  aéreo). Esos destinos se ordenan por fecha más cercana, con el orden de
  catálogo como desempate; los lugares restantes hasta tres se completan con
  destinos en orden de catálogo marcados con «Fechas a consultar». No hay lista
  fija de slugs ni curación manual en CMS. Cuando el destino tiene salida
  vigente, la tarjeta dice «Sale el <día> de <mes>», debajo el transporte y las
  noches, y «Desde Córdoba o Ezeiza» solo cuando la nota de esa salida trae esa
  frase (si no hay ese dato, no afirma ciudad); si no tiene salida vigente,
  muestra «Fechas a consultar». El subtítulo dice «Algunos destinos para
  arrancar. Si no está el que buscás, lo armamos a medida.» (sin la línea
  «Fechas y cupos…»). Los botones son «Ver destino» (ficha) y «Consultar este
  destino», que abre WhatsApp con el destino y la marca
  `(Web - Destacados Home)`, sin fecha ni precio.
  El hero cotiza con su propio formulario (D-010).
- Los cupos confirmados de enero 2027 (Salvador, Morro de São Paulo, Praia do Forte
  e Imbassaí), fin de año 2026 (Salvador, Río y Punta Cana) y octubre 2026
  (Punta Cana y Bayahibe) están en el catálogo. En esos cupos la ciudad de salida
  puede ser Córdoba o Ezeiza y se confirma al consultar. El crucero Costa Serena
  no se publica (D-005).
- `/destinos` ordena por «Próxima salida» (default) o «Destacados». Próxima
  salida usa la salida activa más cercana desde hoy (día de Buenos Aires); los
  destinos sin salida vigente van al final en orden de catálogo. No hay orden
  por precio ni filtro de moneda (D-016). Ningún destino publicado se oculta
  cuando sus salidas vencen: en cards de `/destinos`, cards de hubs y panel
  lateral de la ficha sin salidas vigentes se muestra «Fechas a consultar» y el
  CTA de consulta por WhatsApp (en la ficha, receta `ficha` con
  `(Web - Ficha <nombre corto>)`), sin listar fechas pasadas ni tacharlas como
  «Viaje Realizado» (D-019). El hub de salidas grupales conserva los destinos
  con salidas cargadas ordenando los vigentes primero y el resto después (con
  `departureCount` contando solo salidas vigentes), y las sugerencias del
  cotizador conservan los destinos publicados en orden de catálogo hasta el
  tope sin excluir destinos con salidas vencidas.
- La ficha de destino publica JSON-LD `TouristTrip` sin `Offer`, sin `Event` ni
  `startDate` (D-016, D-019). La nota aclaratoria dice que fechas, cupos y
  servicios se confirman al consultar.
- Cluster de pasajes aéreos (D-001 / D-002, issue #11): rutas indexables bajo
  `/aereos` (hub) y `/aereos/{aerolinea}-cordoba` (landings). Primera landing:
  `/aereos/latam-cordoba`. Datos en `lib/airlines-data.ts`; layouts
  `AereosHub` / `AirlineLanding`; solo aerolíneas con `published: true` se
  generan en build. Cada landing de aerolínea debe dejar explícito que
  787 Rumbos es **agencia independiente**, no oficina oficial de la marca,
  salvo autorización comercial documentada. Contenido propio mínimo: H1/metadata
  de compra/asesoramiento, qué gestiona la agencia, presencia en el aeropuerto,
  horarios/ubicación, FAQ útil, CTA WhatsApp, breadcrumbs/schema válidos e
  interlinking al hub (y a asistencia/contacto cuando existan). No doorway
  pages ni copy corporativo de terceros. La home **no** se rediseña por esta
  ola: solo enlaces y retoques menores de copy (ver D-001). Hub y landings
  `published` están en el sitemap (`app/sitemap.ts`). Interlinking desde
  nav, footer y tile de Pasajes aéreos hacia `/aereos` (T-035, D-018).
- La home publica una sección de prueba social cerca del catálogo destacado
  (D-017). Los testimonios curados viven en `lib/testimonials-data.ts` (hoy: 3
  reseñas Google autorizadas), presentados en tres tarjetas con citas,
  divisores y pies alineados en la misma línea base. Debajo del título muestra
  el resumen verificado de Google (`GOOGLE_RATING` en `lib/constants.ts`: 5,0 y
  9 reseñas al 2026-12-06, formateado en es-AR por `lib/google-rating.ts`,
  actualización manual sin API en vivo ni JSON-LD `aggregateRating`). Cada cita
  con `source: "google"` muestra atribución “Reseña en Google” hacia la ficha
  Maps; el CTA primario es «Ver todas en Google» (`GOOGLE_REVIEWS_LINK`) y
  «Dejar reseña en Google» (`GOOGLE_WRITE_REVIEW_LINK`) va como link secundario
  de texto, sin botón «Ver en Maps». Si el array queda vacío, la sección vuelve
  al estado solo-CTA sin ejemplos ficticios. No hay umbral mínimo de volumen en
  Maps para publicar citas autorizadas. El pedido sostenido de reseñas en Google
  sigue en paralelo (autoridad local), sin incentivos ni texto dictado. No se
  usan widgets de terceros ni embeds no oficiales de reseñas Google.
- En la home, la presencia en el Aeropuerto de Córdoba y la emisión en el
  momento viven en TrustBar y AboutUs («Ida y vuelta»); la elección del tipo
  de viaje vive en RumboSelector, que sigue directo a la franja «Trabajamos
  con». El vuelo es la tile grande, sin chip, y a su lado van playa y Caribe;
  debajo, en tiles más chicas, salida grupal, bus (como servicio) y «Lo
  armamos con vos», que abre el cotizador. En mobile ese es el orden. La
  sección termina en la grilla, sin banda de cierre propia (D-014). No
  hay una sección aparte de propuesta de valor con tres cards (D-013). La
  sección de Servicios precede al feed social (“Comunidad”).
- La dirección visual aceptada prioriza la presencia en el Aeropuerto de Córdoba
  como firma diferencial. El hero es centrado: h1, lema y un tablero de partidas
  a todo el ancho sobre la foto del ala al atardecer, oscurecida (D-010); la evidencia temprana del local y el equipo vive en TrustBar (tres bloques:
  hall de arribos con «Cómo llegar», «Emitimos en el momento» y
  «Agencia habilitada · Legajo 20455» con el link a la Cámara de Turismo de la
  Provincia de Córdoba) y AboutUs («Ida y vuelta», D-011) colocado antes del catálogo. FIT se
  presenta como feria/industria, no como aeropuerto. La experiencia debe seguir
  siendo reconocible aun sin animación.
- La home debe distinguir de forma consistente dos caminos de conversión: una
  acción primaria que abre el cotizador y una acción secundaria explícita para
  WhatsApp directo. Labels canónicos: primaria `Armar viaje`, secundaria
  `Escribinos por WhatsApp`. En la grilla de la home, “Consultar este destino”
  abre WhatsApp por ese destino (`(Web - Destacados Home)`) y “Ver destino”
  sigue a la ficha (D-020).
  En `/destinos`, `Armar viaje` abre el cotizador con preselección.
  Los chats de hero, pie y ficha llevan marcas distintas:
  `(Web - Inicio)`, `(Web - Pie)` y `(Web - Ficha <nombre corto>)`. El cierre
  bajo Destinos destacados («¿Buscás otro destino?») muestra el copy «Armamos
  viajes a medida, nacionales e internacionales.», un solo CTA («Armar viaje») y
  el link «Explorar todos los destinos», sin botón directo de WhatsApp (D-017).
  El cotizador abierto desde «Lo armamos con vos» en RumboSelector termina su
  mensaje con `(Web - Rumbos Home)`, y desde «Armar viaje» del cierre de
  Destinos destacados con `(Web - Destacados Home - Armar viaje)`; abierto desde
  otro lugar, no lleva marca.
  En el hero, la acción primaria no abre el modal: es la última fila del
  tablero, un formulario con origen (combobox: Ciudad de Córdoba por defecto,
  sugerencias Ezeiza y Aeroparque, texto libre), destino, ida, vuelta o
  "Solo ida" y pasajeros; en mobile, vuelta y pasajeros van detrás de
  «Más opciones» para que el submit se vea sin scroll a 390 px. Las filas COR → LIM, COR → GRU y COR → GIG precargan
  el destino y llevan el foco al formulario. Sin precios, horarios, números de
  vuelo ni puertas. El submit abre `wa.me` en otra pestaña con el mensaje
  armado en `lib/hero-quote.ts` y la marca `(Web - Cotizador Home)`, o
  `(Web - Cotizador Lima)`, `(Web - Cotizador San Pablo)` o
  `(Web - Cotizador Rio)` si el destino vino de una fila y no cambió. Si el
  origen no es Córdoba, ningún texto dice "desde Córdoba". El WhatsApp libre
  del hero sigue con `(Web - Inicio)`. El modal del cotizador se abre desde
  el Navbar, «Lo armamos con vos» en RumboSelector, el cierre de la grilla de
  la home, el CTA final y las cards de `/destinos`. El submit del cotizador
  es `Cotizar por WhatsApp` (sí termina en WA). La misma intención conserva el
  mismo nombre y cada CTA debe anticipar correctamente su resultado.
  El SLA visible junto a los CTAs de conversión es: “En horario de atención,
  respondemos en menos de 2 horas”.
- El motion de la home es mínimo y estratégico (sin librería de animación):
  el split-flap de las letras del tablero del hero (`.board-flap`, una vez al
  cargar, solo `transform`, nada con `prefers-reduced-motion`) y
  microinteracciones de feedback (p. ej. `active:scale` en CTAs). En desktop,
  el Navbar oculta su par de CTAs mientras `#hero` está a la vista y los revela
  al scrollear fuera (y los vuelve a ocultar al regresar), para no duplicar el
  primer viewport; mobile mantiene los CTAs en el menú. Sin Tab fantasma
  (`inert`). No hay
  scroll-reveal uniforme por sección (`ScrollReveal` retirado): ese patrón
  oculta contenido y se siente genérico. El contenido permanece legible sin
  JavaScript. La franja de partners («Trabajamos con») es un loop solo CSS,
  sin JS en el cliente: cada logo tiene tamaño fijo en px, la pista lleva dos
  copias idénticas y el keyframe corre exactamente una copia a ~25 px/s. Se
  pausa con hover solo en punteros finos (en touch no). Con
  `prefers-reduced-motion` no hay animación: una sola tanda de logos se
  acomoda en filas (D-012). En cards de la home se evita el
  stack repetido lift + zoom + sombra; hovers quedan en color/borde u opacity.
  Entradas de modal (SpecialPromo) usan keyframes CSS de opacity/transform.
  La secuencia principal no supera ~600 ms; `prefers-reduced-motion` deja la
  experiencia estática.
- El pulido visual de la home reduce la repetición de cards, radios, bordes y
  sombras: FAQ e Instagram van más planos; el banner intermedio de destinos es
  una franja quieta (el closer petroleum queda en CTASection); Services conserva
  tiles de catálogo. Se preservan identidad petróleo/dorado/lima, tipografías y
  el contenido comercial verificable.
- Las rutas estáticas se revalidan como máximo cada 24 horas mediante ISR para
  recalcular contenido dependiente de fechas sin convertir el sitio en renderizado
  dinámico ni sumar infraestructura. La primera visita posterior al vencimiento
  puede recibir la versión en caché mientras Next regenera la siguiente.
- La interfaz debe seguir siendo responsive, accesible por teclado y respetar
  `prefers-reduced-motion`. En el cotizador del hero el foco no dibuja el
  contorno ámbar del sitio: con click o toque el campo solo aclara su borde, y
  con Tab campos y filas del tablero muestran una línea ámbar abajo y el submit
  subraya su texto. Un campo con error que recibe el foco muestra la línea en el
  color del error. Con `forced-colors` vuelve el contorno del sistema
  (`.quote-board` en `globals.css`; `HeroActions` marca `data-input`).
- Vercel Analytics es la medición disponible actualmente. GA4 y eventos
  detallados de WhatsApp solo se incorporan si existe una necesidad operativa de
  embudos, campañas o atribución más fina. El evento `wa_click` lleva
  `surface` en Navbar, footer y aéreos. En el hero lleva `origin` (la misma
  marca del mensaje sin `(Web - …)`, p. ej. `Cotizador Lima` o `Inicio`) y
  `route` (`window.location.pathname`). El envío del cotizador abierto desde
  RumboSelector emite `wa_click` con `origin: "Rumbos Home"`. Cada tile de
  RumboSelector emite `rumbo_click` con `tile` (`vuelos`, `playa`, `caribe`,
  `grupal`, `bus` o `a-medida`). En Destinos destacados (D-020), la imagen, el
  título y «Ver destino» emiten `destacados_click` con `destino` (slug), `slot`
  (posición 1..3) y `accion: "ficha"`; «Consultar este destino» lo emite con
  `accion: "wa"` y además `wa_click` con `origin: "Destacados Home"`. En el
  cierre de Destinos destacados no hay botón directo de WhatsApp (D-017); el
  cotizador abierto desde su «Armar viaje» emite
  `origin: "Destacados Home - Armar viaje"` al enviar.

## Gestión de contenido (CMS)

El catálogo de destinos y la promo destacada se leen de Payload (T-008, D-006).
El seed conserva los precios de los destinos en la base, ocultos y sin vigencia;
el sitio no los muestra (D-016). La promo del seed no trae precio.

- Roles: `admin`, `encargado`, `agente` y `asistente` (etiqueta «Asistente (IA)»).
  Solo `admin` crea, edita y borra usuarios y cambia roles, y solo `admin` crea
  las claves de API del MCP. Cada usuario edita su perfil (nombre y contraseña)
  y no se cambia el rol a sí mismo; el asistente alcanza a leerse a sí mismo
  para la auth. Borrar destinos: `admin`. Borrar imágenes: `admin` o `encargado`.
  El asistente puede crear imágenes y no borrarlas. El panel lo abre cualquier
  usuario con rol.
- `asistente` lee destinos, incluidos borradores. Crea y actualiza destinos solo
  con `draft: true` y sin `_status: published`. Si intenta publicar, el servidor
  rechaza: «Los asistentes de IA solo guardan borradores. Un encargado revisa y
  publica.» No borra. No actualiza la promo destacada. El borrador marca
  `pendingApproval` y estampa `reviewedBy` / `lastReviewedAt`. Siguen valiendo
  las reglas de fechas y slug. Actualizar un publicado con borrador
  no cambia lo que ve el sitio.
- MCP en `/api/mcp` (D-007): find, create y update de destinos, y find de
  imágenes. No hay delete, ni usuarios, ni la promo. La indicación `cargar-flyer`
  pide no inventar datos del flyer y no asumir Córdoba como ciudad de salida.
  La clave Bearer es de un usuario; sin clave, 401.
- Flujo mixto, sin autosave. Un `agente` que crea un destino no lo publica: queda
  en borrador. Sobre un destino ya publicado, publica directo solo campos
  operativos (salidas y la marca de revisión). El precio, la moneda, la nota y
  la vigencia del destino ya no son operativos: si un agente los cambia, se
  rechaza (D-016). Los de cada salida viajan dentro de `departures`.
  Si al publicar cambió otra cosa, se rechaza el guardado: tiene que usar
  borrador y avisarle a un encargado. Ese borrador marca `pendingApproval`.
  `encargado` y `admin` publican cualquier cambio.
- La promo destacada es un global con borradores. La leen todos los roles; la
  publican `encargado` y `admin`. `endsAt` es AAAA-MM-DD: la barra se ve ese día
  y se oculta al siguiente. La barra está apagada en código
  (`FEATURED_PROMO_ON = false` en `lib/catalog/promo.ts`, D-016): aunque el
  global esté publicado y vigente, el sitio no la muestra. Sus campos de precio
  quedan ocultos en el panel y publicar no pide vigencia. Para prenderla, poné
  `FEATURED_PROMO_ON = true` y revisá que el texto del global no traiga montos.
- Al publicar un destino no se pide precio, moneda ni vigencia: esos campos
  quedan ocultos y opcionales (D-016). Una salida nueva o modificada no puede
  estar en el pasado; las que ya estaban y no se tocan siguen. El slug
  es único y kebab-case; cambiar el de un publicado lo hace un encargado o admin.
  La imagen exige texto alternativo. Cada guardado de un usuario, incluido el
  asistente, estampa `lastReviewedAt` y `reviewedBy`. El seed no corre estas
  validaciones.
- «Para revisar» lista destinos sin salidas activas, sin revisión hace 30 días
  o más, y borradores pendientes de aprobación.
- Publicar revalida al instante con `revalidateTag` (`catalog` y `promo`). El
  ISR de 24 horas se mantiene para el resto del contenido que depende de la fecha.
- Producción (en uso desde 2026-09-24): Neon en AWS US East 1, conectado por la
  integración de Vercel, que inyecta `DATABASE_URL` y crea un branch de base por
  preview. En Vercel no se carga `DATABASE_URI`: tiene prioridad sobre
  `DATABASE_URL` y haría que los previews usen la base de producción. El store
  de Vercel Blob tiene acceso **público** (el adapter de Payload 3.75 no sube a
  stores privados). `PAYLOAD_SECRET` está en Production y Preview.
- Cada deploy corre `payload migrate` antes de `next build` (`vercel-build`). El
  seed ya se corrió en producción y no se repite: desde ahí el contenido se edita
  solo en `/admin`, y `scripts/seed-data/` queda como fixture de CI y desarrollo.

## Restricciones técnicas

- Usar Next.js, React, Tailwind y APIs web nativas antes de añadir dependencias.
  Una dependencia nueva debe resolver una necesidad clara que no justifique una
  implementación liviana.
- Usar `next/image` y assets reales, optimizados y con texto alternativo
  descriptivo. No usar placeholders en contenido publicado.
- Las imágenes de Payload se resuelven con `resolveMediaUrl` (`lib/catalog/media-url.ts`):
  con `BLOB_READ_WRITE_TOKEN` configurado, `disablePayloadAccessControl: true`
  entrega URLs absolutas directas al CDN público de Vercel Blob y `next.config.mjs`
  redirige con `307` las rutas viejas `/api/media/file/:file` (D-021); sin token
  (dev y CI), Payload sirve desde `media/` bajo `/api/media/file/...`.
  `lib/image-loader.ts` selecciona las variantes WebP `-w640/-w1280/-w1920` en
  ambos casos sin usar `/_next/image`. Las cargas nuevas en `/admin` no deben
  rellenar `legacyPath`. `og:image` se publica como URL absoluta.
- Mantener Elaine Sans para títulos, CTAs y texto destacado; Zalando Sans para
  cuerpo y etiquetas.
- Conservar la identidad visual premium: azul petróleo, acentos dorados y verde
  limón, con contraste suficiente.
- Los metadatos, canonical, Open Graph, robots, sitemap y datos estructurados
  deben usar `https://www.787rumbos.com.ar` y seguir alineados con las páginas
  que se publiquen.
- La imagen social canónica es `public/og-image.jpg` (1200×630, &lt;500 KB),
  referenciada por `openGraph` y `twitter` en `app/layout.tsx`. Regenerar con
  `node scripts/generate-og-image.mjs` si cambia marca o foto base.
- Identidad de head: `theme-color` `#0b4058`; favicons `favicon.svg` +
  `favicon-32x32.png`; manifest `site.webmanifest` (display `browser`, sin PWA
  offline). No publicar `twitter:site` sin handle oficial de X confirmado.
- El apex `787rumbos.com.ar` debe redirigir de forma **permanente** (301/308)
  a `www.787rumbos.com.ar` (configuración de dominio en Vercel).

## Calidad, seguridad y verificación

El producto es un sitio de captación (contenido + CTAs a WhatsApp). No hay pagos
en la web. Payload autentica a los agencieros (usuarios con roles), con Postgres
y secretos de aplicación; `/admin` es `noindex`. El sitio público lee el catálogo
y la promo desde Postgres. La postura de seguridad y testing debe ser proporcional
a esa superficie.

- **Seguridad en alcance:** headers HTTP de endurecimiento en el deploy
  (Next/Vercel), CSP compatible con Analytics y assets propios, políticas de
  framing/referrer/permisos, e higiene de dependencias (auditorías y parches,
  especialmente Next.js). El cotizador no envía datos a un backend propio: arma
  un enlace WhatsApp en el cliente. Con el CMS entran la auth de Payload, los
  secretos `DATABASE_URL`, `PAYLOAD_SECRET` y `BLOB_READ_WRITE_TOKEN` (fuera del
  repo), el `noindex` de `/admin` y de `/api` (incluido `/api/mcp`), y las claves
  de API del MCP. La clave no se commitea. El endpoint exige Bearer; sin clave
  responde 401. Las operaciones del MCP corren con el usuario de la clave y sin
  saltear el access control.
- **CSP:** en producción `script-src` no incluye `'unsafe-eval'` (#108); solo
  `next dev` lo usa. `'unsafe-inline'` sigue porque los nonces obligarían a
  renderizar cada página en cada visita y romperían el ISR. Antes de agregar en
  Payload un campo `json` con `jsonSchema` (se compila con `Function(...)`) o un
  campo `code` (Monaco), revisar la CSP: ambos necesitan eval.
- **Seguridad fuera de alcance:** WAF dedicado, pentests formales y controles
  pensados para formularios públicos server-side o UGC.
- **JSON-LD:** el `dangerouslySetInnerHTML` usa datos validados del CMS
  (catálogo) o constantes controladas en el repo (hubs, aéreos, FAQ general).
- **Testing en alcance:** CI que ejecute lint, typecheck y build; smoke tests de
  rutas y CTAs críticos. Tests unitarios solo para utilidades puras con riesgo
  de regresión real. Los smokes de producción deben construir en `.next-e2e`,
  servirse en un puerto dedicado y verificar el cotizador con los headers de
  seguridad del deployment HTTPS intactos.
- **Testing fuera de alcance por ahora:** cobertura alta de componentes,
  snapshots masivos, E2E exhaustivos de todo el catálogo y suites de
  regresión visual.

## Operación y evolución

- Google Business Profile, fotos del local/equipo, reseñas reales, citaciones y
  consistencia NAP son la prioridad antes de evaluar pauta paga.
- Si se evalúa pauta, hace falta presencia local verificada y alguna forma
  estable de medir de dónde vienen las consultas. No se agrega medición compleja
  (GA4, embudos, CRM) mientras Vercel Analytics cubra lo necesario.
- El catálogo y la promo destacada están en Payload (D-006). El sitio no
  publica precios (D-016). La revisión manual mensual sigue para testimonios,
  hubs, aéreos e Instagram, que todavía no están en el panel.
- El blog y la expansión de FAQs deben responder a demanda validada; evitar
  contenido genérico sin intención de búsqueda. El cluster de aéreos (issue #11)
  cuenta como demanda validada por la línea comercial principal e intención local
  (LATAM Córdoba y similares); no contradice T-006.

## Forma de trabajo y ramas

- `.csdd/` es la fuente de verdad versionada para especificaciones, decisiones y
  handoffs; cada verdad debe vivir en el documento que corresponda. El estado
  de las tareas vive en [GitHub Issues](https://github.com/ValenFelizia/787-Rumbos/issues).
- El trabajo se hace en ramas de feature, con pull requests hacia `master`.
  Valen revisa y mergea los PRs.
- El historial de implementación no se mantiene en el estado activo: Git es la
  fuente para el detalle histórico y el análisis extenso permanece en `docs/`.
