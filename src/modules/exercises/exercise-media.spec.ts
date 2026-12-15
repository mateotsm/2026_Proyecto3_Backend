import {
  detectFileKind,
  mediaTypeOfLink,
  MediaType,
  UPLOAD_URL_PATTERN,
  youtubeId,
} from './exercise-media.js';

const pad = (...bytes: number[]) =>
  Buffer.concat([Buffer.from(bytes), Buffer.alloc(16)]);

describe('detectFileKind', () => {
  it('reconoce imágenes y videos por su contenido', () => {
    expect(detectFileKind(pad(0xff, 0xd8, 0xff, 0xe0))).toEqual({
      ext: 'jpg',
      tipo: MediaType.IMAGEN,
    });
    expect(
      detectFileKind(pad(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))?.ext,
    ).toBe('png');
    expect(detectFileKind(Buffer.from('GIF89a0000000000'))?.ext).toBe('gif');
    expect(detectFileKind(Buffer.from('RIFF....WEBPVP8 '))?.ext).toBe('webp');
    expect(detectFileKind(Buffer.from('....ftypisom0000'))).toEqual({
      ext: 'mp4',
      tipo: MediaType.VIDEO,
    });
    expect(detectFileKind(pad(0x1a, 0x45, 0xdf, 0xa3))?.ext).toBe('webm');
  });

  it('rechaza HTML, SVG, texto y archivos vacíos aunque tengan nombre de imagen', () => {
    expect(
      detectFileKind(Buffer.from('<html><script>alert(1)</script>')),
    ).toBeNull();
    expect(
      detectFileKind(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')),
    ).toBeNull();
    expect(detectFileKind(Buffer.from('hola'))).toBeNull();
    expect(detectFileKind(Buffer.alloc(0))).toBeNull();
  });
});

describe('mediaTypeOfLink', () => {
  it('clasifica enlaces https de imagen, video y YouTube', () => {
    expect(mediaTypeOfLink('https://sitio.com/press.GIF')).toBe(
      MediaType.IMAGEN,
    );
    expect(mediaTypeOfLink('https://sitio.com/a/sentadilla.mp4')).toBe(
      MediaType.VIDEO,
    );
    expect(mediaTypeOfLink('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(
      MediaType.YOUTUBE,
    );
    expect(mediaTypeOfLink('https://youtu.be/dQw4w9WgXcQ')).toBe(
      MediaType.YOUTUBE,
    );
  });

  it('rechaza http, otros formatos, esquemas peligrosos y YouTube sin video', () => {
    expect(mediaTypeOfLink('http://sitio.com/a.jpg')).toBeNull();
    expect(mediaTypeOfLink('https://sitio.com/pagina.html')).toBeNull();
    expect(mediaTypeOfLink('javascript:alert(1)')).toBeNull();
    expect(mediaTypeOfLink('https://www.youtube.com/')).toBeNull();
    expect(mediaTypeOfLink('no es un enlace')).toBeNull();
  });
});

describe('youtubeId y archivos propios', () => {
  it('extrae el id de enlaces shorts y embed', () => {
    expect(youtubeId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe(
      'dQw4w9WgXcQ',
    );
    expect(youtubeId('https://www.youtube.com/embed/dQw4w9WgXcQ')).toBe(
      'dQw4w9WgXcQ',
    );
    expect(youtubeId('https://www.youtube.com/watch?v=corto')).toBeNull();
  });

  it('solo acepta rutas de archivo generadas por el servidor', () => {
    const uuid = '123e4567-e89b-12d3-a456-426614174000';
    expect(UPLOAD_URL_PATTERN.test(`/uploads/exercises/${uuid}.png`)).toBe(
      true,
    );
    expect(UPLOAD_URL_PATTERN.test(`/uploads/exercises/../${uuid}.png`)).toBe(
      false,
    );
    expect(UPLOAD_URL_PATTERN.test(`/uploads/exercises/${uuid}.svg`)).toBe(
      false,
    );
  });
});
