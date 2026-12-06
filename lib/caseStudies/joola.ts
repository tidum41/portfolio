/**
 * JOOLA B2B — local draft. Mudit approves copy before it is treated as final.
 */

/** Hero: full v18 window, New order with Maya's Dick's draft, 1280x800 at 2x, mock data. */
export const JOOLA_HERO_SRC = "/images/joola/v7/hero-new-order.webp";
export const JOOLA_HERO_WIDTH = 2560;
export const JOOLA_HERO_HEIGHT = 1600;

/** Homepage card film. Native frame is 4:3. */
export const JOOLA_MUX_PLAYBACK_ID =
  "9zzC6FqHiCyhHoHKl029N00DallRItslVJeLBSR01PgJhg";

/** Homepage card media: "image" shows the still below, "video" plays the Mux film, "film" loops the self-hosted film over the still while the card is in view. */
export const JOOLA_CARD_MEDIA: "video" | "image" | "film" = "video";

/** Card film (t482): 14.2 s loop, 1600x1200, from the prototype; first and last frames are the same logo frame. Reduced motion shows the still. */
export const JOOLA_CARD_FILM_MP4 = "/images/joola/v77/card-film.mp4";
export const JOOLA_CARD_FILM_WEBM = "/images/joola/v77/card-film.webm";

/**
 * Homepage card still (v67): the static hero composition (New order, Import review, Autofill fields, rep panel),
 * composed from the hero layers, 2272x1704 (1136x852 at 2x), 4:3.
 * The folder name is the cache key: a new still gets a new file name, never an overwrite.
 */
export const JOOLA_CARD_STILL_SRC = "/images/joola/v74/card-v74-4x3.webp";

export const JOOLA_TITLE = "B2B ordering for JOOLA";
