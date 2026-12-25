import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ParseIdPipe } from '../common/parse-id.js';
import { LabsService } from './labs.service.js';
import { CreateLabDto } from './dto/create-lab.dto.js';
import { UpdateLabDto } from './dto/update-lab.dto.js';

// Week 10: @Roles('ADMIN') on POST, PATCH and DELETE.
@Controller('labs')
export class LabsController {
  constructor(private readonly labs: LabsService) {}

  @Get()
  findAll() {
    return this.labs.findAll();
  }

  // ParseIdPipe turns "8" into the number 8 and answers 400 for "abc" before the database sees it.
  @Get(':id')
  findOne(@Param('id', ParseIdPipe) id: number) {
    return this.labs.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateLabDto) {
    return this.labs.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIdPipe) id: number, @Body() dto: UpdateLabDto) {
    return this.labs.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', ParseIdPipe) id: number) {
    await this.labs.remove(id);
  }
}
