/**
 * lib/instagram-posts.ts
 *
 * Piezas curadas del feed social de la home, en orden de visualización.
 * Para cambiar o sumar una publicación: guardar la imagen en `public/instagram/`,
 * editar `instagramPosts` en el orden deseado y ejecutar `npm run images:public`.
 * `permalink` apunta a la publicación; si falta, el CTA cae al perfil.
 */
export const INSTAGRAM_PROFILE_URL = "https://www.instagram.com/787rumbos/";

export interface InstagramPost {
  readonly imageSrc: string;
  readonly alt: string;
  readonly caption: string;
  /** URL de la publicación; omitir si aún no está disponible. */
  readonly permalink?: string;
}

export const instagramPosts: readonly InstagramPost[] = [
  {
    imageSrc: "/instagram/post1.jpg",
    alt: "Flyer informativo con 3 tips para viajes por 787 Rumbos",
    caption:
      "3 TIPS para tus viajes: 1. Recuerdos: dejá un espacio en la valija. 2. Viví el momento sin cámara. 3. Conectá, sonreí y agradecé. ¡Guardá este post para tu próxima aventura! 🎒✨",
    permalink: "https://www.instagram.com/p/DXNbJLojSyi/",
  },
  {
    imageSrc: "/instagram/post2.png",
    alt: "Flyer de 787 Rumbos: planificá tus próximas vacaciones de invierno, sobre un centro de esquí nevado",
    caption:
      "Planificá tus próximas vacaciones de invierno. Contanos a dónde querés ir y armamos el viaje con vos. ❄️✈️",
    permalink: "https://www.instagram.com/p/DYVkVO9DTf9/",
  },
  {
    imageSrc: "/instagram/post3.png",
    alt: "Pareja de viajeros frente al agua con la ciudad de fondo",
    caption: "¡Un descanso bien merecido!🌴🍹",
    // Permalink pendiente: Valen aún no encontró el post original.
  },
  {
    imageSrc: "/instagram/brasil-directo.jpg",
    alt: "Playa tropical con palmeras y el texto Volá directo a Brasil, por 787 Rumbos",
    caption:
      "🌴☀️ ¡Las vacaciones ya se empiezan a vivir! Salidas directas a Brasil desde Córdoba: 7 noches de alojamiento, traslados y asistencia al viajero. Vos elegí el destino, nosotros te llevamos. ✨",
    permalink: "https://www.instagram.com/p/DchTvXII--Y/",
  },
  {
    imageSrc: "/instagram/post5.png",
    alt: "Grupo de personas haciendo trekking en un sendero montañoso",
    caption:
      "Viajar se disfruta el doble cuando se comparte. Una playa, un brindis, una escapada juntos… 💛🌊🥂",
    permalink: "https://www.instagram.com/p/DUvVM4HEcR-/",
  },
  {
    imageSrc: "/instagram/post6.png",
    alt: "Playa paradisíaca en el Caribe con reposeras y palmeras",
    caption:
      "El Caribe te está esperando 🌴☀️. Playas de agua turquesa, all inclusive, vuelos desde Córdoba y todo resuelto para que vos solo disfrutes.",
    permalink: "https://www.instagram.com/p/DUOAUP2jT_q/",
  },
];
