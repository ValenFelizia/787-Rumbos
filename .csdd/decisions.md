# 787 Rumbos — Decisiones

> Elecciones consecuentes y su racional. El comportamiento observable queda en
> [specs.md](./specs.md); el trabajo pendiente en [GitHub Issues](https://github.com/ValenFelizia/787-Rumbos/issues).

## Accepted

### D-001 — Expansión comercial vía páginas aditivas (issue #11)

- **Status:** Accepted
- **Date:** 2026-07-28
- **Source:** [GitHub #11](https://github.com/ValenFelizia/787-Rumbos/issues/11) + dirección explícita de Valen
- **Decision:** Reposicionar la web hacia el negocio real (los pasajes aéreos son la principal línea comercial) **añadiendo slugs indexables**, no rediseñando la home. Los paquetes siguen siendo una línea visible y válida; la home conserva ritmo, identidad y estructura actuales.
- **Rationale:** La arquitectura indexable hoy está concentrada en destinos/paquetes. Google Search Console necesita URLs propias para intenciones de compra aérea (p. ej. LATAM Córdoba). Tocar poco la home reduce riesgo de regresión visual/conversión y acelera el valor SEO.
- **Home budget (techo duro):**
  - Sí: link en nav, footer y tile de Servicios hacia el hub de aéreos; interlinking; a lo sumo un ajuste menor de copy de apoyo en hero/propuesta de valor.
  - No: reordenar secciones, cambiar sistema visual/motion, convertir el primer viewport en “boletería aérea”, ni bajar el catálogo de paquetes a un rincón.
- **Rejected alternatives:**
  - Rediseño profundo de la home para “parecer” negocio de aéreos.
  - Reemplazar el eje de paquetes en la narrativa pública.
  - Páginas doorway masivas por aerolínea sin contenido propio.
- **Consequences:** El trabajo se descompone en hub + landings de aerolínea + SEO técnico + retoques de enlace; la ola de home visual (T-021→T-028) se considera baseline a preservar.
- **Note (2026-12-02):** La sección de propuesta de valor ya no existe en la home (D-013).

### D-002 — Arquitectura de URLs para aéreos

- **Status:** Accepted
- **Date:** 2026-07-28
- **Source:** issue #11 (decisiones pendientes) + D-001
- **Decision:** Un solo cluster bajo `/aereos`:
  - `/aereos` — hub de pasajes aéreos (multi-aerolínea, atención en aeropuerto, CTA WhatsApp).
  - `/aereos/{aerolinea}-cordoba` — landing por aerolínea con intención local (primera: `/aereos/latam-cordoba`).
- **Rationale:**
  - “Aéreos” nombra el producto que se vende; evita un segundo hub fino `/aerolineas` que duplicaría intención.
  - El sufijo `-cordoba` alinea con los hubs existentes (`brasil-desde-cordoba`, etc.) y captura búsqueda local.
  - Escala por datos (`lib/` + ruta dinámica o páginas tipadas), no por copy-paste.
- **Rejected alternatives:**
  - Solo `/aerolineas/...` sin hub de producto.
  - `/aereos` + `/aerolineas` en paralelo (riesgo de contenido similar y dilución).
  - Slugs sin “córdoba” en landings locales (pierde la intención que justifica la página).
  - Meter landings de aerolínea bajo `/destinos/` (mezcla catálogo de paquetes con boletería).
- **Constraints:**
  - Cada landing debe declarar con claridad que **787 Rumbos es agencia independiente**, no oficina oficial de la aerolínea (salvo autorización comercial explícita).
  - No publicar rutas/políticas de la aerolínea que caduquen sin dueño de mantenimiento.
  - No crear página de aerolínea sin contenido propio útil (FAQ, qué gestionamos, CTA, ubicación).
- **Revisit when:** haya go comercial para más landings, o si Search Console muestre canibalización hub ↔ landing.

### D-004 — La home destaca salidas por vigencia, no por lista fija

- **Status:** Accepted
- **Date:** 2026-09-21
- **Source:** Valen (publicar Porto de Galinhas en “Próximas salidas” y que la sección siga al catálogo)
- **Decision:** Las cuatro cards de “Próximas salidas desde Córdoba” salen de `getHomeFeaturedDestinations`: destinos con salidas consultables, ordenados por cantidad de fechas y, si empatan, por la salida más próxima. El orden del catálogo desempata el resto.
- **Rationale:** Una lista fija dejó a Bariloche sin fechas y dejó afuera a Porto, que concentra las salidas nuevas. Ordenar solo por la fecha más cercana escondería Porto detrás de salidas sueltas de septiembre y octubre.
- **Rejected alternatives:**
  - Seguir con Salta, Bariloche, Río y Cataratas hardcodeados.
  - Ordenar únicamente por la salida más próxima.
- **Consequences:** la grilla cambia cuando cambian las fechas del catálogo. Varios programas el mismo día cuentan como una sola fecha, para que un destino no suba en la home por repetir la misma salida.
- **Note (2026-12-06):** D-015 reemplaza el orden por cantidad de fechas: la grilla toma la salida más cercana con 7 días de anticipación y corta en 2 por hub o zona.

### D-005 — No publicar el crucero de fin de año ni fijar la ciudad de salida

- **Status:** Accepted
- **Date:** 2026-09-21
- **Source:** Valen, sobre los flyers de Brasil verano 2027, República Dominicana y fin de año
- **Decision:** El crucero grupal Costa Serena (27/12, desde USD 2.725) no se publica. En los cupos nuevos de esos flyers la web no afirma que la salida sea desde Córdoba: puede ser Córdoba o Ezeiza y se confirma al consultar.
- **Rationale:** El flyer del crucero no trae puertos, ciudad de embarque ni categoría de cabina. Fer tiene el resto, y la consigna es no publicar más de lo que está en el flyer. Un precio en la web se leería como un producto cerrado. La ciudad de salida tampoco está impresa y varía según el cupo.
- **Rejected alternatives:**
  - Publicar el crucero solo con el texto del flyer y un CTA a consultar el itinerario.
  - Asumir Córdoba como origen porque el resto del sitio dice “desde Córdoba”.
- **Consequences:** no hay ficha de crucero. Las fichas nuevas dicen que la ciudad de salida se confirma al consultar. Las salidas de septiembre que ya decían SKY desde Córdoba conservan ese origen.

### D-006 — CMS embebido: Payload 3 + Postgres para catálogo y promo

- **Status:** Accepted (en parte reemplazada por D-016)
- **Date:** 2026-09-23
- **Source:** Valen — fricción de mantener precios/destinos a mano; caso Cataratas del Iguazú vencido
- **Decision:** El catálogo de destinos y la promo destacada salen del TypeScript estático y pasan a **Payload CMS 3** embebido en la misma app Next.js, con Postgres (Neon en producción) y Vercel Blob para media. El flujo editorial es mixto: el rol `agente` publica directo solo los campos operativos (salidas, estados, precios, nota de precio y vigencia) de un destino ya publicado; cualquier otro cambio, o un destino nuevo, queda en borrador hasta que lo apruebe `encargado` o `admin`. Si `priceValidUntil` venció, la ficha no muestra el monto y dice «Consultá precio actualizado».
- **Note (2026-12-06):** D-016 la reemplaza en parte. El sitio ya no muestra montos, así que no existe «Consultá precio actualizado», y el agente ya no publica precio, moneda, nota ni vigencia: los campos operativos son las salidas y la marca de revisión. El resto de la decisión sigue.
- **Rationale:** Los datos quedan en un Postgres propio. El panel vive en el mismo Next, con tipos TypeScript, borradores, versiones e historial, y permisos por campo. El panel es responsive y en español, para que lo usen 2–4 agencieros desde el celular. Neon y Vercel Blob entran en sus free tiers.
- **Rejected alternatives:**
  - Sanity (SaaS): los datos quedan en una nube ajena y el flujo mixto de publicación es menos directo.
  - Supabase + panel a medida: auth, validación y auditoría quedan a cargo propio.
  - CMS basado en Git (Decap, Keystatic): no hay base de datos y cada edición es un deploy.
  - Google Sheets: la validación es débil para precios, slugs y vigencias.
- **Consequences:** la app se parte en los route groups `app/(site)` y `app/(payload)`. La dependencia es grande y está justificada por el flujo editorial. Se reabre el alcance de seguridad: autenticación, secretos de base (`DATABASE_URL` de la integración de Neon), `PAYLOAD_SECRET` y `BLOB_READ_WRITE_TOKEN`, y CI con Postgres. Payload queda fijado en 3.75.0 mientras el sitio siga en Next 15.5 (3.76+ exige Next 16). El comportamiento queda en [specs.md](./specs.md) (T-008).

### D-007 — Agentes de IA editan el catálogo por MCP con rol asistente (solo borradores)

- **Status:** Accepted
- **Date:** 2026-09-24
- **Source:** Valen
- **Decision:** Los agentes de IA editan el catálogo por el plugin oficial de MCP de Payload (`/api/mcp`), autenticados con una clave de API que actúa como un usuario de rol `asistente`. Ese rol solo crea y actualiza destinos en borrador. Publicar lo sigue haciendo un encargado o un admin. Las reglas editoriales corren en el servidor, así que el MCP hereda los mismos controles que el panel.
- **Rationale:** Un modelo puede leer mal un flyer. Al principio el bot no publica. La clave es por bot, así se revoca y queda en el historial quién guardó (`reviewedBy`).
- **Rejected alternatives:**
  - Entrar a la base por el MCP de Neon: se saltea roles, validación, historial y revalidación.
  - Darle al bot el rol `agente` desde el primer día.
  - Compartir la contraseña de una persona.
- **Consequences:** `/api/mcp` es un endpoint público protegido por clave. `/api` queda `noindex`. Se vuelve a mirar si el bot puede publicar campos operativos cuando haya un historial de aciertos. El detalle está en [specs.md](./specs.md).

### D-008 — La card de la home consulta esa salida por WhatsApp

- **Status:** Proposed
- **Date:** 2026-10-18
- **Source:** Valentín, pending confirmation on the PR
- **Decision:** La home titula la grilla “Próximas salidas”, sin ciudad. Cada card muestra la salida que ya usa el badge (`getNearestActiveDeparture`) y el precio publicado de esa salida. Si esa salida no tiene precio vigente, la card dice “Consultá precio”. La línea de origen sale del dato de esa salida: “Córdoba o Ezeiza” si la nota trae esa frase, o “Bus” si el transporte es bus o bus cama. Si no hay ese dato, la card no afirma ciudad. El botón de la card pasa a “Consultar esta salida” y abre WhatsApp con destino, fecha, el precio mostrado y la marca `(Web - Inicio <nombre>)`. El cotizador del hero se queda. En el hub de Brasil, “Cotizar Brasil por WhatsApp” se mueve debajo del párrafo de apertura, con el mismo texto. Las cards del hub no ganan botón de WhatsApp.
- **Rationale:** La grilla ya ordena por la salida vigente. El precio y el chat tienen que hablar de esa misma salida, y la marca del mensaje tiene que decir de qué superficie salió el chat.
- **Rejected alternatives:**
  - Seguir con el H2 “desde Córdoba” y un precio “desde” calculado entre otras salidas.
  - Una tabla de tags por slug.
  - Un botón de WhatsApp en cada card del hub.
- **Note (2026-12-06):** D-015 saca el precio de la card y del chat; la fecha, el origen y la marca `(Web - Inicio <nombre>)` siguen. D-017 retira el botón directo de WhatsApp del cierre de la grilla (`Inicio grilla`) y deja solo «Armar viaje» (`Salidas Home`).
- **Consequences:** D-004 sigue ordenando las cuatro cards. Cambia el título y el precio que ve el usuario. D-005 sigue impidiendo afirmar Córdoba cuando la salida no lo fija. Los chats de hero, cierre de grilla, pie y ficha quedan separables por la marca del mensaje.

### D-009 — Las fuentes de marca no se precargan; la foto del hero va primero

- **Status:** Accepted
- **Date:** 2026-11-07
- **Source:** Valentín, T-059 (PR #76)
- **Decision:** `lib/fonts.ts` declara Elaine y Zalando con `preload: false` y `display: swap`. Las fuentes se sirven como WOFF2 subseteado (`npm run fonts:subset`), y Zalando lleva el eje `wdth` fijado en 100 porque el sitio no usa `font-stretch`.
- **Rationale:** En 4G, las fuentes precargadas competían por el ancho de banda con la foto del hero, que es el LCP. A/B en preview (5 corridas): sin precarga, la mediana sube de 80 a 84 y el LCP baja de 4.9 s a 3.8 s, con CLS 0. Producción después de T-059: home 85, bariloche 85, latam-cordoba 89.
- **Rejected alternatives:**
  - Precargar todo: es el estado previo y deja el LCP alrededor de 4.9 s.
  - Dejar sin precarga solo Elaine: tiene la misma mediana y un LCP peor (4.1 s).
- **Consequences:** En la primera visita con mala señal el texto se ve ~1-2 s en la fuente del sistema y después cambia a la de marca. Valen lo aceptó. Agregar una fuente o un peso nuevo no debe reactivar la precarga sin medir antes. Si alguna vez se usa `font-stretch`, hay que quitar el pin de `wdth` en `scripts/subset-fonts.mjs`.

### D-010 — El hero es un tablero de partidas con el cotizador como última fila

- **Status:** Proposed
- **Date:** 2026-12-02 (v2 y pulido del origen; la v1 es del 2026-12-01)
- **Source:** Valentín, briefs v1, v2 y pulido final del hero nuevo en la rama `overhaul` (PR #124 en borrador)
- **Decision:** El hero de la home deja el botón `Armar viaje` que abría el modal y el layout texto a la izquierda y formulario a la derecha. La composición es centrada: arriba el h1 «787 Rumbos: tu agencia en el Aeropuerto de Córdoba» (texto intacto), «El viaje empieza donde despegás.» y una línea de copy. Debajo, a todo el ancho, un tablero de partidas con tres filas (COR → LIM, GRU, GIG) que precargan el destino. La última fila del tablero es el cotizador: origen, destino, ida, vuelta o "Solo ida" y pasajeros, sin rótulos tipo "tu fila". El submit abre WhatsApp con el mensaje armado. De fondo va la foto del ala al atardecer (`/rumbos/vuelos.jpg`, en variantes WebP de 640/1280/1920) bajo un velo azul petróleo que asegura el contraste. La única animación es el split-flap (Solari) de las letras del tablero, una vez al cargar, solo con CSS (`transform` en pasos) y nada con `prefers-reduced-motion`. En mobile, vuelta y pasajeros quedan detrás de «Más opciones» para que «Cotizar por WhatsApp» se vea sin scroll a 390 px. El origen es un combobox de texto libre: viene cargado con «Ciudad de Córdoba», sugiere «Ezeiza» y «Aeroparque» (flecha o teclado) y acepta cualquier otra ciudad escrita; el mensaje de WhatsApp lleva el origen elegido o escrito. El modal sigue en Navbar, CTA final y fichas.
- **Rationale:** Valentín pidió el tablero como protagonista y el cotizador integrado, no como una tarjeta aparte. Cotizar en el hero ahorra un paso: el visitante completa la consulta sin abrir un modal. La foto devuelve el clima de aeropuerto que el tablero solo no daba; la variante de 1280 pesa 28.036 B, contra 200.568 B de `hero-bg-w1280.webp`, y el LCP mobile medido baja de ~3.8 s a ~2.6 s.
- **Rejected alternatives:**
  - Hero sin foto (v1): más liviano, pero el tablero solo sobre azul liso se leía plano.
  - Volver a `hero-bg.jpg` detrás del tablero: pesa siete veces más que `vuelos`.
  - Formulario en tarjeta aparte o con rótulos de fila: rompe la metáfora del tablero.
  - Abrir el modal desde las filas: es otra interrupción para la misma tarea.
  - Más animación (entradas, parallax): el brief pide una sola y liviana.
  - Origen con `<select>`: impide escribir otra ciudad. Con `<datalist>`, Chrome solo sugiere lo que coincide con el valor cargado (con «Ciudad de Córdoba» puesto no se ven Ezeiza ni Aeroparque) y la lista no se puede estilar.
- **Consequences:** Reemplaza, solo para el hero, el techo de D-001 ("no convertir el primer viewport en boletería aérea") y la línea de D-008 "el cotizador del hero se queda". El LCP vuelve a ser una imagen (`vuelos-w1280.webp`, con `priority` y `fetchPriority="high"`); la precarga de fuentes de D-009 sigue sin cambios. `vuelos.jpg` también lo usa RumboSelector. `public/hero-bg.jpg` queda en el repo porque lo usan la imagen OG y los tests del loader. `.motion-hero-enter` se elimina.

### D-011 — La sección de Fer pasa a «Ida y vuelta»

- **Status:** Proposed
- **Date:** 2026-12-02
- **Source:** Valentín, GGM-4 (dirección C de la investigación de growth)
- **Decision:** La sección `#nosotros` deja «De la terminal al mundo» y cuenta el mostrador en tres momentos, en este orden: antes (pasás por el mostrador del hall de arribos, Planta Baja), en el momento (cotizamos y, si te cierra, emitimos tu pasaje) y a la vuelta (como estamos en arribos, muchos clientes pasan a saludar y nos cuentan el viaje). Título «Ida y vuelta». A la izquierda sigue el collage de siempre: la foto del mostrador en el hall y, superpuesta, la de Fer en la FIT. La foto del mostrador baja el encuadre (`object-[center_70%]`) para que el dintel con la cartelería no sea lo primero que se ve, sin perder la entrada. Los tres momentos son una línea de tiempo con rótulos en mono, ámbar sobre petróleo, como el encabezado del tablero del hero; sin split-flap y sin animación. El copy habla en plural («nosotros»): ni el texto ni el alt prometen qué persona atiende. El alt de la foto del mostrador habla de 787 Rumbos en el hall de arribos y no nombra a Vía Bariloche. El botón «Cómo llegar al mostrador» abre Maps.
- **Rationale:** La sección cuenta qué pasa en el mostrador en vez de repetir dónde está. Que la oficina esté en arribos explica por qué los clientes vuelven a pasar. El collage muestra el mostrador real, que es la prueba del «antes». Que se vea el cartel de Vía Bariloche no es un problema: el local es de Vía Bariloche, pero 787 Rumbos no es su agencia de turismo. Lo que no se hace es asociarlas en el copy o el alt.
- **Correction (2026-12-02):** La primera versión de esta decisión sacó la foto del local porque mostraba la cartelería de Vía Bariloche. Valentín la corrigió: la cartelería puede verse; el error sería vender a 787 Rumbos como la agencia de Vía Bariloche. El collage vuelve con un recorte leve.
- **Rejected alternatives:**
  - Tres columnas o cards por momento: repiten el patrón de ValueProposition y a 768 px quedan angostas. (ValueProposition salió de la home después, D-013.)
  - Repetir el split-flap en los rótulos: el tablero es el gesto del hero y no se duplica.
  - Una sola foto (la de Fer): fue la primera versión; deja la sección sin el mostrador que narra el «antes».
  - Recortar la foto hasta borrar la cartelería: pierde la entrada y no hace falta, porque el riesgo está en el copy.
- **Consequences:** Se elimina `.motion-about-settle`; el único motion de la home es el split-flap del hero. **Revertible por separado:** Valentín tiene dudas con este cambio, así que vive en commits propios: `1c3228d` (sección, estilos, esta decisión y `specs.md`) y el commit que devuelve el collage. Revertir los dos, el más nuevo primero, vuelve a «De la terminal al mundo» sin tocar el foco del cotizador, la TrustBar ni la limpieza de financiación.

### D-012 — El carrusel de logos es un loop solo CSS con celdas de tamaño fijo

- **Status:** Proposed
- **Date:** 2026-12-02
- **Source:** Valentín, GGM-5 («a veces se traba, se nota el reinicio o se cruzan las fotos»; un marquee solo CSS anterior también fallaba)
- **Diagnosis:** medido con `npm run measure:marquee` (Playwright, posición de cada logo en cada frame) sobre el build de `overhaul` en 65b84a4, a 390, 1280 y 2560 px. En red rápida, con las imágenes ya cargadas, el loop viejo es estable: 0 saltos en estado quieto, con CPU 4x y 6x, con caché deshabilitada, con la tab en background y en un ciclo completo a velocidad real (67 s a 390, 86 s a 1280). Los síntomas aparecen en estas condiciones:

  | Síntoma | Causa raíz | Evidencia | Mitigación |
  | --- | --- | --- | --- |
  | Salta («se nota el reinicio») | `react-fast-marquee` mide el ancho con JS y calcula `--duration = ancho / velocidad`. Cada logo que carga cambia el ancho (las props `width/height` de `partnerLogos` no respetan la proporción real), la librería recalcula la duración y la animación, que conserva el tiempo transcurrido, cambia de progreso de golpe. Pasa en la primera visita, cuando los logos llegan después de que el carrusel arrancó. | Con los logos retrasados 1–4 s: 6 duraciones distintas en 7 s (59,1–62,6 s a 390; 76,9–80,9 s a 1280), 20 logos que cambian de ancho y 12 saltos de más de 2 px por corrida, de hasta 97,9 px (390) y 110,1 px (1280 y 2560). | Cada logo tiene `width/height` fijos en px enteros y la duración se calcula en el servidor. Nada se mide en el cliente. |
  | Salta al rotar el teléfono o achicar la ventana | El mismo `ResizeObserver` recalcula multiplicador y duración. | 9 s de muestreo continuo mientras la ventana pasa por 390, 1280 y 2560 px: 34 a 36 saltos de hasta 150,9 px y 40 logos que cambian de ancho. | La pista no depende del viewport. |
  | Se traba (se queda quieto) | `pauseOnHover` pausa con `:hover`, y en touch el `:hover` queda pegado después de un tap. | Tap sobre la franja con touch emulado: 0 px recorridos en los 3 s siguientes, a 390 y a 1280. | La pausa vive solo en `@media (hover: hover) and (pointer: fine)`. |
  | Aparece tarde y arranca después | La librería no renderiza nada en el servidor (`isMounted ? … : null`). Sin JS no hay logos, contra specs («el contenido permanece legible sin JavaScript»). | 0 `<img alt="Copa Airlines">` en el HTML del servidor. | Server component: los 10 logos legibles vienen en el HTML. |
  | Se cruzan las fotos | No se reprodujo un solape geométrico: entre logos visibles consecutivos siempre hubo 48 px (390) u 80 px (1280) de aire, y las dos copias midieron lo mismo (diferencia ≤ 0,001 px), así que las keys repetidas y los clones de `autoFill` no desfasan nada. Inferido, sin medición directa: en los saltos de arriba la escena se corre 48–110 px en un frame, más que el aire entre logos, y eso se lee como logos que se cruzan. | Tablas `maxOverlapPx` y `copyWidthMismatchPx` del reporte. | Desaparece con los saltos. |

  Hipótesis descartadas con datos: la costura por subpíxel o `translateX(-100%)` (barrido del 100 % al 0 % y ventana real de 6 s sobre la costura: 0 px de salto), la CPU lenta (en reposo la animación no hace layout ni recalcula estilos: 0 por segundo; corre en el compositor) y la tab en background (0 px de salto al volver). No se midió el costo de la transición de `filter` en hover, porque el muestreo es del hilo principal; el diseño nuevo no la tiene. A 2560 no hay hueco: la franja vieja vive en un contenedor de 1104 px y se corta en seco en el medio de la pantalla.

- **Decision:** `PartnersMarquee` es un server component sin `use client`. Cada logo va en una celda de tamaño fijo (`width/height` de `partnerLogos`, en px enteros, con el área visible igualada entre marcas y dos correcciones a ojo). La pista lleva dos copias idénticas; cada una repite el grupo de 10 logos tantas veces como haga falta para cubrir 3840 px (hoy 3). El keyframe corre la pista exactamente el ancho de una copia (`translate3d`, px enteros) con `linear infinite` a 25 px/s. Solo la primera tanda es una `ul` legible (`role="list"`, porque WebKit le quita el rol a una lista sin viñetas); el resto va en un contenedor `aria-hidden` con `alt=""`, sin nada enfocable. Los logos son `<img>` renderizados en el servidor y no `next/image`, que es un client component: 60 instancias se hidratarían para servir un archivo sin `srcset`. La franja ocupa todo el ancho de la pantalla. Logos en gris al 60 % sin transición de `filter` ni hover de color. Con `prefers-reduced-motion` la pista no se anima y la primera tanda se acomoda en filas. Título «Trabajamos con», sin superlativos. Los cinco logos rasterizados pasan a WebP recortados al dibujo, sobre blanco, al doble de su tamaño en pantalla, y los SVG pasan por svgo sin cambiar el dibujo. Los logos se piden con `loading="eager"`, `decoding="async"` y `fetchPriority="low"`.
- **Rationale:** El loop CSS anterior y la librería fallaban por la misma premisa: que el ancho de la pista se conoce recién cuando cargan las imágenes. Con el tamaño fijado en el dato, el ancho es aritmética y no hay nada que medir ni recalcular. `loading="lazy"` no sirve acá: con `overflow: clip` el contenedor no es un scroller, Chrome no le aplica margen de carga y cada clon pedía su imagen recién al entrar en la ventana (medido: logos que aparecían tarde y la ventana vacía al saltar a la costura). Los 10 archivos pesan 32,1 KB y se piden con prioridad baja.
- **Rejected alternatives:**
  - Arreglar `react-fast-marquee` fijando anchos: sigue midiendo, recalculando y sin render en el servidor.
  - `translateX(-50%)` sobre la pista: depende de que el navegador mida dos mitades iguales; un desplazamiento explícito en px no.
  - Mantener la franja dentro del contenedor de 1104 px: a 2560 se corta en el medio de la pantalla.
  - Scroll horizontal con reduced motion: suma un scroller y foco; el wrap es más sobrio.
  - Un botón de pausa: no lo pide el brief y suma estado; queda como decisión abierta.
- **Consequences:** Cambiar un logo exige dar su tamaño en px en `partnerLogos` y, si es raster, exportarlo al doble. `copa`, `arajet`, `viabariloche`, `assistcard` e `interassist` dejan de tener PNG y variantes `-w640/-w1280/-w1920`; quedan en la historia de git. `react-fast-marquee` sale de las dependencias. La animación es continua y no tiene control de pausa en touch ni en teclado (WCAG 2.2.2 pide un mecanismo para contenido que se mueve más de 5 s; hoy lo cubre `prefers-reduced-motion`).

### D-013 — Sale de la home «Por qué viajar con 787 Rumbos»

- **Status:** Accepted
- **Date:** 2026-12-02
- **Source:** Valentín, pt84u («Coincido, está de más, que vuele»)
- **Decision:** Se elimina la sección `ValueProposition` («Por qué viajar con 787 Rumbos», tres cards: oficina en el aeropuerto, experiencia en transporte, aéreo y terrestre). La franja «Trabajamos con» pasa directo a RumboSelector («¿Qué rumbo estás buscando?»). El componente se borra; no queda detrás de un flag.
- **Rationale:** Después de TrustBar e «Ida y vuelta» (D-011), la sección repetía el hall de arribos, la emisión en el momento y el equipo. Atrasaba RumboSelector, que es donde el usuario elige qué viaje busca, y no movía WhatsApp ni visitas al mostrador.
- **Rejected alternatives:** No se evaluaron otras; la propuesta aprobada fue sacarla entera.
- **Consequences:** La home tiene una sección menos entre el carrusel y RumboSelector. La costura entre la franja blanca del carrusel (con su borde inferior) y RumboSelector, sobre el fondo gris de la página, no necesita ajustes de borde ni padding. El hall de arribos y la emisión siguen en TrustBar, el mostrador en AboutUs y la oferta aérea y en bus en RumboSelector. «Experiencia en transporte» (años en el rubro) queda sin equivalente en la home. Revertible con el commit que borra la sección.

### D-014 — RumboSelector pone el vuelo al frente y el bus pasa a servicio

- **Status:** Accepted
- **Date:** 2026-12-02
- **Source:** Valentín, pt86u («vamos con la primera… sacaría esta card genérica de aéreos, que queda rara y encima repetitiva, y en el resto no ponemos cards»)
- **Decision:** RumboSelector conserva el título «¿Qué rumbo estás buscando?» y la tile grande de vuelos primera, sin el chip amarillo «Aéreos». Al lado van «Quiero playa» y «Quiero el Caribe», apiladas. Debajo, en tiles más chicas: «Quiero una salida grupal», «Quiero viajar en bus» y «Lo armamos con vos». En mobile el orden es vuelo, playa, Caribe, grupal, bus, a medida. La tile de bus deja «Quiero recorrer Argentina» y la mención a Vía Bariloche: es un servicio («Salidas y pasajes de ómnibus desde Córdoba.»), no un co-protagonista del vuelo. Sale la banda petróleo «¿Ya tenés fechas o destino?» con «Armar viaje» y «Escribinos por WhatsApp». Cada tile emite `rumbo_click` con su `tile`. «Lo armamos con vos» abre el cotizador con origen «Rumbos Home»: el mensaje termina en `(Web - Rumbos Home)` y el envío emite `wa_click` con ese origen. La grilla es server component; solo los links con tracking y el botón del modal son islas cliente.
- **Rationale:** Vuelos es el core del negocio y casi todos salen de Córdoba. El Caribe es uno de los pedidos más fuertes (hub Caribe) y gana lugar en la fila principal; el bus queda abajo como servicio. El chip repetía lo que dice el título de la tile, y ninguna otra tile lo tenía. La banda repetía «Lo armamos con vos» y los CTA que ya están en el Navbar y en el cierre de la home. Con `rumbo_click` y la marca del modal se puede ver qué tile elige la gente y cuántos chats salen de la sección.
- **Rejected alternatives:**
  - Mantener el chip «Aéreos» o ponerle chip a cada tile: Valentín lo descartó («en el resto no ponemos cards»).
  - Dejar el bus en la fila principal junto a playa: le da peso de co-protagonista a un servicio.
  - Mantener la banda de cierre: duplica la tile «Lo armamos con vos» y los CTA de la home.
  - Sumar `rumbo_selector` a `WaSurface`: la sección ya no tiene un link directo a WhatsApp, así que ese valor nunca se emitiría. El chat que sale de la sección se cuenta por `origin`, como en el hero.
- **Consequences:** RumboSelector deja de ser client component. `openModal` acepta un origen opcional; sin origen, el mensaje del cotizador es idéntico al anterior (test de regresión en `lib/quote-message.test.ts`). La prop `chip` de `RumboCardFace` se elimina. La foto de Caribe pasa a la columna del 42 % y su `sizes` cambia con ella; la de bus pasa a la fila de tres. Revertible por commits.

### D-015 — Próximas salidas sin precios y con 7 días de anticipación

- **Status:** Accepted (reemplazada por D-016 y D-020)
- **Date:** 2026-12-06
- **Source:** Valentín, pt88u (propuesta aprobada, PR A del audit del 2026-12-02)
- **Decision:** «Próximas salidas» sigue en la home como franja de fechas, sin precios. Por destino se muestra la salida abierta (no agotada) más cercana con fecha igual o posterior a hoy + 7 días; «hoy» es el día calendario de Buenos Aires. Las cards se ordenan por esa fecha y el orden del catálogo desempata. Entran como máximo 2 por hub fijo (Brasil, Caribe, Argentina en bus; salidas grupales no cuenta) o, fuera de los hubs, por región y país. Máximo 4; si quedan menos, se muestran menos y el tope no se relaja. Sin cards, se oculta la grilla y la línea de valores; quedan el título, «Explorar todos» y el cierre. La card dice «Sale el 26 de diciembre», debajo «Aéreo · 8 noches» y «Desde Córdoba o Ezeiza» solo si la nota de esa salida lo dice. Los CTA son «Ver fechas y valores» (ficha) y «Consultar esta salida» (WhatsApp, sin precio, con la marca `(Web - Inicio <corto>)`). Bajo el subtítulo: «Valores y cupos en la ficha o por WhatsApp.». «Armar viaje» del cierre abre el cotizador con origen «Salidas Home». Los clics de la card emiten `proximas_click` (`destino`, `slot`, `accion`).
- **Amendment (2026-12-06):** Copy opción A, porque el sitio entero queda sin precios (también las fichas, en otra PR). El CTA a la ficha pasa de «Ver fechas y valores» a «Ver fechas y detalles», y la bajada de «Valores y cupos en la ficha o por WhatsApp.» a «Fechas y cupos en la ficha o por WhatsApp.». La sección ya no manda a buscar valores a la ficha ni a los hubs.
- **Rationale:** La sección mostraba cuatro cards de Brasil nordeste, todas en USD; los montos envejecían mal (la home decía USD 1.545 en Salvador y `/destinos` USD 1.284). Los valores quedan en la ficha y los hubs, que tienen vigencia y JSON-LD. Siete días de anticipación evitan ofrecer una salida que ya no se puede vender, y absorben hasta un día de HTML cacheado. El tope por zona muestra variedad sin inventar datos. No hay datos de clics para decidir quitarla, y mantenerla no deja links huérfanos.
- **Rejected alternatives:**
  - Quitar la sección: sin datos de clics no hay evidencia de que sobre, y se pierde la única franja con fechas en la home.
  - Reemplazarla por una línea de texto bajo el tile grupal de RumboSelector: esconde las fechas, que son lo que la sección aporta.
  - Mantener los precios: siguen desincronizándose de la ficha y de `/destinos`.
- **Consequences:** La selección es una función pura (`selectHomeDepartures`) con `today` inyectado y se resuelve en el servidor: la sección es server component y solo los links con tracking y el botón del modal son islas cliente. El cliente ya no recibe todas las salidas ni recalcula la fecha con su reloj. La home ya regenera cada 24 h: `revalidate = 86_400` en `app/(site)/layout.tsx` aplica a `/` (el build la lista con Revalidate 1d), coherente con el `unstable_cache` del catálogo; no hizo falta agregar `revalidate` a la página. El primer pedido después del vencimiento todavía recibe el HTML viejo mientras se regenera; los 7 días de anticipación cubren ese margen. El seed tiene fechas viejas: con el seed al 2026-12-06 se ven 3 cards (Salvador, Punta Cana y Río). Revertible por commits.
- **Note (2026-12-06):** D-016 deja sin efecto «Los valores quedan en la ficha y los hubs, que tienen vigencia y JSON-LD»: ninguna página muestra valores ni publica `Offer`. El resto de la decisión sigue.
- **Note (2026-12-07):** D-020 reemplaza la sección «Próximas salidas» por «Destinos destacados», sin requisito de salida futura ni anticipación de 7 días ni tope por zona.

### D-016 — El sitio no publica precios (fase 1: se ocultan)

- **Status:** Accepted
- **Date:** 2026-12-06
- **Source:** Valentín, t91u–t94u
- **Decision:** Ninguna página muestra montos, moneda, cuotas, vigencia de precio ni «Consultá precio actualizado»: fichas (salidas y relacionados), `/destinos`, hubs, home, promo, mensajes de WhatsApp, metas generadas y JSON-LD (`TouristTrip` sin `Offer`). El modelo público del catálogo (`DestinationPage`, `Departure`, `DestinationListing`, `FeaturedPromo`) no tiene campos de precio: `mapDestination` los descarta. `/destinos` ordena por «Próxima salida» (default: la salida activa más cercana desde hoy en Buenos Aires; sin salida, al final en orden de catálogo) o «Destacados». Salen los órdenes por precio y el chip de moneda; un orden viejo cae en el default. La barra de la promo destacada se apaga en código (`FEATURED_PROMO_ON = false` en `lib/catalog/promo.ts`), sin tocar los datos del global. En `/admin` los campos de precio quedan ocultos (`admin.hidden`) y opcionales, la pestaña se llama «Salidas», los hooks no piden vigencia, el precio y la vigencia del destino dejan de ser campos operativos del agente, y «Para revisar» deja de listar vigencias.
- **Rationale:** Los montos envejecían antes de que alguien los actualizara: la home, `/destinos` y la ficha llegaron a mostrar valores distintos para la misma salida. La cotización ya pasa por WhatsApp. La fase 1 solo oculta, así se revierte sin perder datos.
- **Rejected alternatives:**
  - Dropear las columnas ya: no tiene vuelta, y producción corre master, no overhaul.
  - Filtrar con código los montos del texto libre del CMS (notas, FAQ, meta description): es contenido y lo corrige un encargado.
  - Apagar la promo desde el CMS: el switch en código no depende de que alguien toque el global.
- **Consequences:** Los precios siguen en Postgres y en el seed, ocultos. No hizo falta migración: `payload migrate:create` no detectó cambios de schema (`currency` ya era nullable, con default `ARS`). Cualquier migración que se sume a esta línea corre en producción recién cuando overhaul llegue a master (`vercel-build` = `payload migrate && next build`). La fase 2 (DROP de columnas) va después de eso, con un snapshot de Neon y un export JSON previos. Para volver a prender la barra: `FEATURED_PROMO_ON = true` y revisar que el texto del global no traiga montos. Reemplaza en parte a D-006 y D-015. Revertible por commits.

### D-017 — Cierre bajo Próximas salidas con un solo CTA y reseñas con CTA y resumen de Google

- **Status:** Accepted
- **Date:** 2026-12-06
- **Source:** Valentín (cierre de la home bajo Próximas salidas y sección de reseñas en `overhaul`; puntaje verificado el 2026-12-06 en la ficha pública de Google Maps de 787 Rumbos)
- **Decision:** El bloque «¿Buscás otro destino?» debajo de «Próximas salidas» retira el botón de WhatsApp directo (`SalidasGridWaCta` / receta `home-grid`) y deja un solo CTA primario («Armar viaje», que abre el cotizador con origen `Salidas Home` sin cambios de tag ni tracking) junto al link «Explorar todos los destinos». El cuerpo queda en una sola línea: «Armamos viajes a medida, nacionales e internacionales.». En `#testimonios` («Lo que cuentan quienes ya viajaron»), el botón primario pasa a ser «Ver todas en Google» hacia `GOOGLE_REVIEWS_LINK`, «Dejar reseña en Google» (`GOOGLE_WRITE_REVIEW_LINK`) pasa a un link de texto chico y secundario, y se retira «Ver en Maps». Las tres tarjetas curadas conservan texto, nombres y estrellas intactos (`lib/testimonials-data.ts`) y alinean citas, divisores y pies en la misma línea base con `flex-col` y `mt-auto`. Debajo del título se muestra el resumen verificado de Google (`5,0` ★ `· 9 reseñas en Google`, con coma decimal es-AR y `aria-label` explícito) a partir de la constante manual `GOOGLE_RATING` en `lib/constants.ts` (`value: 5`, `count: 9`, `asOf: "2026-12-06"`, ficha pública de Google Maps de 787 Rumbos, place key `0x94329becff1264df:0xc85a96783374e09f`, placeId `ChIJ32QS_-ybMpQRn-B0M3iWWsg`), formateada por `formatGoogleRating` (`lib/google-rating.ts`) sin llamadas a APIs en vivo y sin JSON-LD `aggregateRating`.
- **Rationale:** En el cierre bajo la grilla, un segundo botón de WhatsApp competía con «Consultar esta salida» de cada card y diluía el embudo del cotizador personalizado. En reseñas, quien visita la home por primera vez quiere leer las opiniones antes de elegir agencia, no dejar una; por eso «Ver todas en Google» lleva el peso primario y «Ver en Maps» queda redundante. El dato de Google Maps (5,0 con 9 reseñas) se verificó en dos consultas separadas y corrige un agregador de terceros desactualizado (8 reseñas). Guardarlo como constante manual mantiene el sitio liviano y sin dependencias externas.
- **Rejected alternatives:**
  - Mantener el botón de WhatsApp en «¿Buscás otro destino?»: duplica el canal que ya está en cada card y en el cierre final de la home.
  - Mantener «Ver en Maps» junto a «Ver todas en Google»: apuntan a la misma ficha (`GOOGLE_REVIEWS_LINK`).
  - Usar el conteo del agregador de terceros (8 reseñas) o consultar Google Places API en vivo: el primero estaba desactualizado y el segundo agrega costo, cuota y dependencia en runtime.
  - Agregar `aggregateRating` en JSON-LD en este PR: queda fuera de alcance.
- **Consequences:** Se retiran `SalidasGridWaCta`, la receta `home-grid` (`Inicio grilla`) y sus tests; el resto de los orígenes WA y `Salidas Home` siguen intactos. `GOOGLE_RATING` debe actualizarse a mano cuando cambien el puntaje o la cantidad de reseñas en Google Maps. Revertible por commits.

### D-018 — Títulos de Servicios en sentence case y lista única ordenada para Comunidad

- **Status:** Accepted
- **Date:** 2026-12-06
- **Source:** Valentín, t102u (ajuste de copy en Servicios y reemplazo del flyer vencido de Brasil en Comunidad sobre `overhaul`)
- **Decision:** Los cinco títulos de `services` (`lib/constants.ts`) pasan a sentence case («Pasajes aéreos», «Alojamiento», «Traslados», «Asistencia médica», «Pasajes de ómnibus») y la descripción de «Pasajes aéreos» queda en «Vuelos nacionales e internacionales, la mayoría con salida desde Córdoba.», sin agregar CTAs ni tocar las descripciones de las otras cuatro tarjetas ni el enlace `/aereos`. En Comunidad (`lib/instagram-posts.ts` y `components/sections/InstagramFeed.tsx`), el flyer vencido de Brasil (`post4.png`, Junio 2026 y montos en USD) se elimina junto con sus variantes WebP y se reemplaza por `public/instagram/brasil-directo.jpg` (descargado del post `https://www.instagram.com/p/DchTvXII--Y/` vía `/media/?size=l`, 1080×1920 sin precios ni fechas vencidas, optimizado con `npm run images:public`). `instagramPosts` queda como una lista única ordenada (`readonly InstagramPost[]`) sin `id` numérico manual y keyed por `imageSrc`; la publicación de invierno (`post2.png`) se conserva y se señala como estacional en el PR.
- **Rationale:** El sentence case alinea las tarjetas de Servicios con el resto de la home y aclara la salida predominante desde Córdoba sin prometer exclusividad. Retirar el flyer de Junio 2026 con tarifas en USD mantiene coherencia con D-016 sin sumar una API en vivo ni dependencias. Eliminar el `id` numérico manual evita renumerar entradas al rotar piezas del feed.
- **Rejected alternatives:**
  - Conectar la API de Instagram o mover el feed al CMS: suma infraestructura y mantenimiento para seis piezas curadas.
  - Quitar el tile de Brasil en vez de reemplazarlo: la publicación `DchTvXII--Y` expone una portada pública limpia sin precios ni fechas vencidas.
  - Retirar el tile de vacaciones de invierno (`post2.png`): no muestra precios ni año específico; queda fuera de alcance y señalado para rotación estacional.
- **Consequences:** Para sumar o cambiar una publicación en Comunidad alcanza con guardar la imagen en `public/instagram/`, editar `instagramPosts` en el orden deseado y correr `npm run images:public`. `post3.png` conserva su enlace al perfil hasta encontrar el permalink original, ahora con un `alt` acorde a la foto. Revertible por commits.

### D-019 — Destinos con fechas vencidas siguen visibles con «Fechas a consultar»

- **Status:** Accepted
- **Date:** 2026-12-06
- **Source:** Valentín, t104u (destinos con salidas vencidas en el CMS — Cancún, Riviera Maya, Punta Cana y Salta — sin fechas nuevas cargadas todavía)
- **Decision:** Ningún destino publicado desaparece del catálogo, los hubs ni el cotizador porque sus salidas hayan vencido, y nunca se muestra una fecha pasada como salida vigente ni tachada en la ficha pública. `getDestinationAvailability` (`lib/catalog/logic.ts`) modela el estado como unión discriminada (`upcoming` con `getNearestActiveDeparture`, o `consult` con `CONSULT_DATES_LABEL = "Fechas a consultar"`) usando el día calendario de Buenos Aires por defecto en catálogo, hubs, fichas y descripciones SEO. Las cards de `/destinos`, las cards de los hubs y el panel lateral de la ficha sin salidas vigentes unifican la etiqueta en «Fechas a consultar» (reemplazando «Consultar fechas», «A medida» y «¿Viajamos a tu medida?»); la ficha usa un ícono Lucide sin emoji y el CTA «Consultar fechas por WhatsApp» con la receta `ficha` (`(Web - Ficha <corto>)`). El hub `salidas-grupales` conserva los destinos que tienen salidas grupales cargadas (`departures.length > 0`) ordenando primero los vigentes y luego los de «Fechas a consultar», sin sumar fechas pasadas en `departureCount`. `getQuoteSuggestionNames` conserva todos los destinos publicados en orden de catálogo hasta el tope, sin excluir destinos cuyas salidas vencieron. La franja «Próximas salidas» de la home (D-015) sigue siendo solo futura con 7 días de anticipación.
- **Rationale:** Cuando una salida vence y todavía no hay fechas nuevas, ocultar el destino en `salidas-grupales` o el cotizador, o mostrar un panel que suena fuera de catálogo («Actualmente no hay salidas grupales activas programadas…»), frena consultas reales sobre destinos vigentes como Caribe o Salta. Unificar la decisión en `getDestinationAvailability` también corrige que `/destinos` tomara `activeDepartures[0]` sin ordenar y que el servidor usara medianoche local UTC en vez de Buenos Aires.
- **Rejected alternatives:**
  - Ocultar destinos vencidos en `salidas-grupales` o en `/destinos`: pierde consultas sobre destinos activos que solo esperan nuevas fechas.
  - Inventar fechas nuevas o saltear el hook de edición de fechas pasadas en el CMS: rompe la regla de publicar solo datos reales.
  - Mostrar destinos vencidos en «Próximas salidas» de la home: contradice D-015, que exige salidas futuras con 7 días de anticipación.
  - Listar fechas vencidas tachadas como «Viaje Realizado» en la ficha pública: agrega ruido y confunde con salidas vigentes.
- **Consequences:** Los destinos con salidas vencidas o sin salidas siguen indexables, consultables y ordenados al final de `/destinos` y `salidas-grupales` con «Fechas a consultar»; JSON-LD (`TouristTrip`) sigue sin `startDate`, `Event` ni `Offer`, y las meta descriptions generadas omiten fechas pasadas. Revertible por commits.
- **Note (2026-12-07):** D-020 reemplaza «Próximas salidas» en la home por «Destinos destacados», aplicando «Fechas a consultar» también a las cards de relleno en la home.

### D-020 — Destinos destacados en la home en lugar de Próximas salidas

- **Status:** Accepted
- **Date:** 2026-12-07
- **Source:** Valentín (los padres sacan el foco de paquetes/salidas con fecha; en producción la sección mostraba solo 2 cards por el lead de 7 días de D-015)
- **Decision:** La sección `#destinos` de la home pasa de «Próximas salidas» a «Destinos destacados», con el subtítulo «Algunos destinos para arrancar. Si no está el que buscás, lo armamos a medida.» y sin la línea «Fechas y cupos en la ficha o por WhatsApp.». La selección es automática y determinista en servidor (`selectFeaturedDestinations`, `HOME_FEATURED_LIMIT = 3`), sin lista curada manual ni cambios en el CMS. Deduplica destinos por `slug`, sin anticipación mínima de 7 días ni tope por zona. Para cada destino con salidas abiertas (`status !== "sold-out"`) en fecha igual o posterior a hoy en Buenos Aires, elige la salida más cercana; si el mismo destino tiene dos salidas en esa fecha, prefiere el paquete con hotel sobre solo aéreo. Esos destinos van primero, ordenados por fecha más cercana con el orden de catálogo como desempate. Los lugares restantes hasta 3 se completan con los demás destinos en orden de catálogo, marcados con «Fechas a consultar» (`CONSULT_DATES_LABEL`). Se eliminan `HOME_DEPARTURE_LEAD_DAYS`, `HOME_DEPARTURE_ZONE_CAP` y `homeDepartureZone`, ya que un tope por zona puede impedir completar las 3 cards cuando el catálogo activo se concentra en un mismo hub o país. Cada card conserva el enlace a la ficha con «Ver destino» y el botón de WhatsApp «Consultar este destino» con el mensaje «Hola, vi <nombre> en la web y quiero consultar por este destino. (Web - Destacados Home)» (sin fecha ni precio) y `trackWaOrigin` con `origin: "Destacados Home"`. Los clics de card emiten `destacados_click` (`destino`, `slot`, `accion: "ficha" | "wa"`). El cierre «¿Buscás otro destino?» mantiene «Armar viaje» y «Explorar todos los destinos», abriendo el cotizador con origen `Destacados Home - Armar viaje`.
- **Rationale:** Mostrar 3 destinos siempre (priorizando los que tienen salida vigente y completando en orden de catálogo sin depender de fechas ni anticipación de 7 días) resuelve el hueco de 2 cards en producción, refleja el foco real de la agencia más allá de paquetes con fecha fija y evita sumar curación manual en el CMS.
- **Rejected alternatives:**
  - Curada manual en CMS (lista fija o checkbox en Payload): suma operación manual y cambios de schema fuera de alcance.
  - Mantener «Próximas salidas» rellenando con destinos sin fecha: contradice el título y promete fechas donde solo hay consulta.
  - Mantener el tope por zona (`HOME_DEPARTURE_ZONE_CAP` / `homeDepartureZone`): puede impedir completar las 3 cards cuando el catálogo activo concentra destinos en una misma zona y suma complejidad innecesaria en una grilla de 3.
- **Consequences:** Corta la serie histórica de `proximas_click` en Vercel Analytics (reemplazada por `destacados_click`) y el origen `Salidas Home` del cierre (reemplazado por `Destacados Home - Armar viaje`). Reemplaza en parte D-015, el origen del cierre de D-017 y la salvedad sobre la home en D-019. Elimina `HOME_DEPARTURE_LEAD_DAYS`, `HOME_DEPARTURE_ZONE_CAP`, `homeDepartureZone` y `ProximasActions.tsx`. La home conserva el ISR de 24 horas (`specs.md`) para mantener render estático rápido; sin el margen de 7 días, una salida del día puede seguir visible hasta la siguiente revalidación. Revertible por commits.

### D-021 — Entrega directa de imágenes de Payload desde el CDN público de Vercel Blob

- **Status:** Accepted
- **Date:** 2026-12-07
- **Source:** Valentín (en producción, todas las imágenes de destinos bajo `/api/media/file/<nombre>` devolvían HTTP 204 con 0 bytes y `x-vercel-cache: MISS`; cuota de Vercel Blob Simple Operations agotada en 10K/10K en plan Hobby)
- **Decision:** La colección `media` configura `disablePayloadAccessControl: true` en `vercelBlobStorage` (`payload.config.ts`) solo cuando existe `BLOB_READ_WRITE_TOKEN` válido. Así, el hook `afterRead` de `@payloadcms/plugin-cloud-storage` entrega URLs absolutas `https://<storeId>.public.blob.vercel-storage.com/<archivo>` en `url` y `sizes.w640/w1280/w1920.url` para los registros existentes (sin migración de base ni re-subida de blobs), `beforeChange` persiste esa misma URL absoluta en cargas futuras, y el plugin deja de montar `staticHandler.js`; sin token (dev y CI), el plugin queda apagado y Payload sirve desde `media/` en disco. Como `@payloadcms/plugin-cloud-storage` fuerza `upload.skipSafeFetch: true` al habilitar `disablePayloadAccessControl`, el plugin `restoreMediaSafeFetch` (`lib/media/media-file-handler.ts`) restablece `skipSafeFetch: false` en `media` para preservar la protección SSRF de Payload. `lib/media/blob-url.mjs` centraliza el parseo del `storeId` con el mismo regex del plugin (`/^vercel_blob_rw_([a-z\d]+)_[a-z\d]+$/i`), la validación de host público de Blob y los redirects; rechaza tokens malformados sin imprimir su valor. `lib/image-loader.ts` sigue mapeando rasters optimizables de `public/` (fuera de `EXCLUDED_PUBLIC_RASTERS`) y rutas `/api/media/file/<nombre>.<ext>` (relativas o absolutas, normalizadas a `/api/media/file/...`), y suma la reescritura de `https://<storeId>.public.blob.vercel-storage.com/<nombre>.<ext>` a la variante WebP `-w640`/`-w1280`/`-w1920` según `selectVariantWidth`, dejando intactas variantes ya dimensionadas, SVGs, query strings y otros hosts externos. Para compatibilidad con HTML cacheado (ISR 24 h), Google Imágenes y OG, `next.config.mjs` agrega un redirect temporal `307` (`permanent: false`) en el Edge de `/api/media/file/:file` hacia `https://<storeId>.public.blob.vercel-storage.com/:file` cuando hay token en build (sin token no se agrega). Como resguardo en runtime si una petición llegara igual a Payload con Blob activo, `createBlobMediaFallbackHandler` (`lib/media/media-file-handler.ts`, montado en `Media.ts` `upload.handlers`) responde `307` a Blob o falla fuerte con `503`/`400` y `Cache-Control: no-store`, nunca `204` vacío ni errores cacheables (`scripts/regenerate-media-sizes.ts` omite respuestas `3xx` del handler para leer directo desde `doc.url`). Los contenedores de imagen de destinos en cards y heroes (`FeaturedDestinations`, `destinos-view`, `ClusterHub` y ficha de destino) llevan fondo petróleo (`#0b4058`) para mantener contraste y evitar saltos de layout ante fallos de carga. No se agrega `<link rel="preconnect">` al host de Blob en el layout global.
- **Rationale:** En `@payloadcms/storage-vercel-blob@3.75.0` (`dist/staticHandler.js`), cada GET a `/api/media/file/<nombre>` ejecutaba `head(fileUrl)` (líneas 17–19, 1 Simple Operation, incluso si luego respondía `304` por `ETag`) y, salvo `304`, hacía `fetch(\`${fileUrl}?${uploadedAtString}\`)` con `Cache-Control: no-store, no-cache, must-revalidate` (líneas 55–63, segunda Simple Operation en cada cache miss al anular el cache del CDN de Blob). Además, la respuesta OK solo enviaba `Cache-Control: public, max-age=31536000` (línea 40) sin `s-maxage`, `CDN-Cache-Control` ni `Vercel-CDN-Cache-Control`, por lo que el CDN de Vercel no cacheaba la función `/api/[...slug]` y cada visita nueva disparaba función + 2 Simple Operations hasta agotar los 10.000 mensuales de Hobby. Cuando ese fetch falla, las líneas 64–69 devuelven silenciosamente `204 No Content` con 0 bytes. Los blobs ya fueron subidos por `handleUpload.js` con `access: 'public'` y `cacheControlMaxAge: 31536000` (1 año), así que pedirlos directo al CDN de Blob gasta 0 Simple Operations en cache HIT y 1 solo en miss por región. La auditoría del código y build confirmó 0 referencias a `/_next/image` o `unoptimized` (el loader custom cubre todos los `<Image>`); los 118K cache writes de Image Optimization del panel son históricos, anteriores a #122/#123. Se omitió `preconnect` global porque el LCP de `/` es una imagen local estática (`/rumbos/vuelos-w1280.webp`), las cards de `#destinos` están bajo el pliegue y `/aereos` o `/legal` no cargan Blob (abrir una conexión temprana competiría con el LCP en 4G, D-009).
- **Rejected alternatives:**
  - Mantener el proxy de Payload sumando `Vercel-CDN-Cache-Control` en `modifyResponseHeaders`: seguiría ejecutando funciones y 2 Simple Operations por miss en cada región, y conservaría el `204` silencioso de `staticHandler.js`.
  - Redirect permanente (`308`/`301`) o caché `immutable` en `/api/media/file/:file`: aunque `ensureUniqueMediaFilename` evita colisiones en subidas normales, `overwriteExistingFiles: true` permite reescribir variantes en mantenimiento (`scripts/regenerate-media-sizes.ts`) y un `308` queda fijado en navegadores si el store cambia.
  - Route handler dedicado en `app/(payload)/api/media/file/[filename]/route.ts`: interceptaría también el almacenamiento local en disco de dev/CI e invocaría una función serverless en producción en vez de resolver en el Edge.
  - Re-subir blobs o migrar URLs en Postgres: innecesario porque `afterRead` resuelve las URLs públicas al leer y los blobs ya tienen `max-age` de 1 año.
- **Consequences:** El HTML generado con `BLOB_READ_WRITE_TOKEN` emite URLs directas al CDN público de Blob (`-w640/-w1280/-w1920.webp`) y las URLs legacy `/api/media/file/...` redirigen con `307` desde el Edge sin tocar funciones. Sin migraciones de base ni cambios en el store de Blob; dev y CI sin token siguen sirviendo desde `media/` local. Límite operativo: mientras la cuota mensual de Simple Operations en Vercel Hobby permanezca agotada, este cambio no desbloquea un store suspendido por Vercel (el acceso se restablece al reiniciar el ciclo de 30 días o pasar a Pro), pero evita volver a quemar la cuota en cuanto vuelva el acceso. Revertible por commits.

## Open / needs human input

Landings publicadas y siguientes candidatas (alimenta T-042):

1. **Publicadas:** LATAM y GOL (`/aereos/latam-cordoba`, `/aereos/gol-cordoba`).
2. **Siguientes candidatas** (cuando haya go comercial y contenido propio): Avianca y JetSmart.
3. Otras compañías del marquee (Copa, Air Europa, Arajet, etc.) quedan fuera de esta ola; no se publican landings sin contenido útil propio (D-002).

Alcance operativo por compañía (Valen, 2026-08-04), aplicable a LATAM/GOL y baseline para las siguientes:

- **Resolvemos / ayudamos:** emisión, cambios, equipaje, apoyo con check-in, y comunicación/mediación con la aerolínea ante inconvenientes vinculados a la reserva.
- **Wording:** siempre agencia independiente (no oficina oficial), salvo autorización comercial explícita.

Pendiente fino para las siguientes landings:

1. ¿Hay matices de trámites distintos para Avianca / JetSmart respecto del baseline de arriba?
2. ¿Hay relación comercial autorizada con alguna aerolínea que permita un wording más fuerte que “agencia independiente”? Por defecto: independiente.
