import { join } from 'node:path';

/** Tipo de recurso que ayuda a entender cómo se hace un ejercicio. */
export enum MediaType {
  IMAGEN = 'IMAGEN', // jpg, png, gif, webp (los GIF animados entran acá)
  VIDEO = 'VIDEO', // archivo mp4 o webm
  YOUTUBE = 'YOUTUBE', // enlace a un video de YouTube
}

export const UPLOADS_URL_PREFIX = '/uploads/exercises/';
export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

/** Carpeta donde se guardan los archivos subidos (configurable para pruebas y despliegue). */
export const uploadsRoot = () =>
  process.env.UPLOADS_DIR ?? join(process.cwd(), 'uploads');

const IMAGE_EXT = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
const VIDEO_EXT = ['mp4', 'webm'];
const YOUTUBE_HOSTS = [
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
];

const startsWith = (b: Buffer, bytes: number[], offset = 0) =>
  bytes.every((byte, i) => b[offset + i] === byte);

/**
 * Reconoce el formato por los primeros bytes, no por el nombre ni el tipo que
 * declara el navegador (ambos se pueden falsificar). Devuelve la extensión
 * segura con la que se guarda, o null si no es un formato permitido.
 */
export function detectFileKind(
  b: Buffer,
): { ext: string; tipo: MediaType } | null {
  if (b.length < 12) return null;
  if (startsWith(b, [0xff, 0xd8, 0xff]))
    return { ext: 'jpg', tipo: MediaType.IMAGEN };
  if (startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    return { ext: 'png', tipo: MediaType.IMAGEN };
  if (b.toString('latin1', 0, 4) === 'GIF8')
    return { ext: 'gif', tipo: MediaType.IMAGEN };
  if (
    b.toString('latin1', 0, 4) === 'RIFF' &&
    b.toString('latin1', 8, 12) === 'WEBP'
  )
    return { ext: 'webp', tipo: MediaType.IMAGEN };
  if (b.toString('latin1', 4, 8) === 'ftyp')
    return { ext: 'mp4', tipo: MediaType.VIDEO };
  if (startsWith(b, [0x1a, 0x45, 0xdf, 0xa3]))
    return { ext: 'webm', tipo: MediaType.VIDEO };
  return null;
}

export const UPLOAD_URL_PATTERN = new RegExp(
  `^${UPLOADS_URL_PREFIX}[0-9a-f-]{36}\\.(${[...IMAGE_EXT, ...VIDEO_EXT].join('|')})$`,
);

/** Deduce el tipo de un enlace externo; null si no sirve como imagen, video o YouTube. */
export function mediaTypeOfLink(link: string): MediaType | null {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  if (YOUTUBE_HOSTS.includes(url.hostname)) {
    return youtubeId(link) ? MediaType.YOUTUBE : null;
  }
  const ext = url.pathname.split('.').pop()?.toLowerCase() ?? '';
  if (IMAGE_EXT.includes(ext)) return MediaType.IMAGEN;
  if (VIDEO_EXT.includes(ext)) return MediaType.VIDEO;
  return null;
}

/** Id del video en enlaces watch?v=, youtu.be/ y shorts/embed. */
export function youtubeId(link: string): string | null {
  try {
    const url = new URL(link);
    const id =
      url.hostname === 'youtu.be'
        ? url.pathname.slice(1)
        : (url.searchParams.get('v') ??
          url.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/)?.[1] ??
          '');
    return /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}
