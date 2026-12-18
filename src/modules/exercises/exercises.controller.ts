import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
<<<<<<< HEAD
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../common/enums/index.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { CreateExerciseDto } from './dto/create-exercise.dto.js';
import { FilterExercisesDto } from './dto/filter-exercises.dto.js';
import { UpdateExerciseDto } from './dto/update-exercise.dto.js';
import { ExercisesService } from './exercises.service.js';

@Controller('exercises')
@UseGuards(JwtAuthGuard, RolesGuard)
=======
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
>>>>>>> julian
export class ExercisesController {
  constructor(private readonly exercisesService: ExercisesService) {}

  @Post()
<<<<<<< HEAD
  @Roles(Role.ADMIN)
=======
>>>>>>> julian
  create(@Body() dto: CreateExerciseDto) {
    return this.exercisesService.create(dto);
  }

<<<<<<< HEAD
  @Patch(':id')
  @Roles(Role.ADMIN)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateExerciseDto,
  ) {
    return this.exercisesService.update(id, dto);
  }

  @Get()
  findAll(@Query() filter: FilterExercisesDto) {
    return this.exercisesService.findAll(filter);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.exercisesService.findOne(id);
=======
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
>>>>>>> julian
  }
}
