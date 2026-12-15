import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Role } from '../../common/enums/index.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import {
  CreateExerciseDto,
  UpdateMediaDto,
} from './dto/create-exercise.dto.js';
import { FilterExercisesDto } from './dto/filter-exercises.dto.js';
import { MAX_UPLOAD_BYTES } from './exercise-media.js';
import { ExercisesService } from './exercises.service.js';

@Roles(Role.ADMIN)
@Controller('exercises')
export class ExercisesController {
  constructor(private readonly exercisesService: ExercisesService) {}

  @Post()
  create(@Body() dto: CreateExerciseDto) {
    return this.exercisesService.create(dto);
  }

  @Get()
  findAll(@Query() filters: FilterExercisesDto) {
    return this.exercisesService.findAll(filters);
  }

  /** Sube una imagen, GIF o video (hasta 20 MB) y devuelve su URL para usarla al crear el ejercicio. */
  @Post('media')
  @UseInterceptors(
    FileInterceptor('archivo', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
    }),
  )
  upload(@UploadedFile() archivo?: Express.Multer.File) {
    return this.exercisesService.saveUpload(archivo);
  }

  @Patch(':id/media')
  setMedia(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMediaDto,
  ) {
    return this.exercisesService.setMedia(id, dto.mediaUrl);
  }
}
