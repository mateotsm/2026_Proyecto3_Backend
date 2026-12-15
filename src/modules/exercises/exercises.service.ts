import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { CreateExerciseDto } from './dto/create-exercise.dto.js';
import type { FilterExercisesDto } from './dto/filter-exercises.dto.js';
import { Exercise } from './entities/exercise.entity.js';
import {
  detectFileKind,
  mediaTypeOfLink,
  MediaType,
  UPLOAD_URL_PATTERN,
  UPLOADS_URL_PREFIX,
  uploadsRoot,
} from './exercise-media.js';

@Injectable()
export class ExercisesService {
  constructor(
    @InjectRepository(Exercise)
    private readonly exercises: Repository<Exercise>,
  ) {}

  /** HU-02 */
  create({ mediaUrl, ...dto }: CreateExerciseDto) {
    const media = this.resolveMedia(mediaUrl);
    return this.exercises.save(this.exercises.create({ ...dto, ...media }));
  }

  /** HU-03: los filtros ausentes no restringen la búsqueda. */
  findAll({ grupoMuscular, tipo }: FilterExercisesDto) {
    return this.exercises.find({
      where: {
        ...(grupoMuscular && { grupoMuscular }),
        ...(tipo && { tipo }),
      },
      order: { nombre: 'ASC' },
    });
  }

  /** Guarda un archivo ya recibido, solo si por dentro es un formato permitido. */
  async saveUpload(file: Express.Multer.File | undefined) {
    if (!file)
      throw new BadRequestException('Falta el archivo (campo "archivo")');
    const kind = detectFileKind(file.buffer);
    if (!kind) {
      throw new BadRequestException(
        'Formato no permitido. Usá jpg, png, gif, webp, mp4 o webm',
      );
    }
    const dir = join(uploadsRoot(), 'exercises');
    await mkdir(dir, { recursive: true });
    const name = `${randomUUID()}.${kind.ext}`;
    await writeFile(join(dir, name), file.buffer);
    return { mediaUrl: `${UPLOADS_URL_PREFIX}${name}`, mediaTipo: kind.tipo };
  }

  /** Agrega, cambia o quita (null) el recurso de un ejercicio existente. */
  async setMedia(id: string, mediaUrl: string | null | undefined) {
    const exercise = await this.exercises.findOneBy({ id });
    if (!exercise) throw new NotFoundException('Ejercicio no encontrado');
    return this.exercises.save({ ...exercise, ...this.resolveMedia(mediaUrl) });
  }

  /** Acepta un archivo subido por este servidor o un enlace https válido. */
  private resolveMedia(mediaUrl: string | null | undefined) {
    if (!mediaUrl) return { mediaUrl: null, mediaTipo: null };
    if (mediaUrl.startsWith(UPLOADS_URL_PREFIX)) {
      const exists =
        UPLOAD_URL_PATTERN.test(mediaUrl) &&
        existsSync(join(uploadsRoot(), mediaUrl.slice('/uploads/'.length)));
      if (!exists)
        throw new BadRequestException('El archivo indicado no existe');
      const tipo = /\.(mp4|webm)$/.test(mediaUrl)
        ? MediaType.VIDEO
        : MediaType.IMAGEN;
      return { mediaUrl, mediaTipo: tipo };
    }
    const tipo = mediaTypeOfLink(mediaUrl);
    if (!tipo) {
      throw new BadRequestException(
        'El enlace debe ser https y apuntar a una imagen (jpg, png, gif, webp), un video (mp4, webm) o YouTube',
      );
    }
    return { mediaUrl, mediaTipo: tipo };
  }
}
