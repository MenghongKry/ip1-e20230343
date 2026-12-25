import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ParseIdPipe } from '../common/parse-id.js';
import { EquipmentService } from './equipment.service.js';
import { CreateEquipmentDto } from './dto/create-equipment.dto.js';
import { UpdateEquipmentDto } from './dto/update-equipment.dto.js';
import { ListEquipmentQuery } from './dto/list-equipment.query.js';
import { AvailabilityQuery } from './dto/availability.query.js';

// The controller maps HTTP to service calls: no business rules here.
// Week 10: add @UseGuards(JwtAuthGuard, RolesGuard) and @Roles('STAFF', 'ADMIN')
// on POST, PATCH and DELETE (see the Access column in docs/api-contract.md).
@Controller('equipment')
export class EquipmentController {
  constructor(private readonly equipment: EquipmentService) {}

  @Get()
  findAll(@Query() query: ListEquipmentQuery) {
    return this.equipment.findAll(query);
  }

  // ParseIdPipe turns "8" into the number 8 and answers 400 for "abc" before the database sees it.
  @Get(':id')
  findOne(@Param('id', ParseIdPipe) id: number) {
    return this.equipment.findOne(id);
  }

  @Get(':id/availability')
  availability(
    @Param('id', ParseIdPipe) id: number,
    @Query() query: AvailabilityQuery,
  ) {
    return this.equipment.availability(id, query);
  }

  @Post() // 201 is the default status for @Post
  create(@Body() dto: CreateEquipmentDto) {
    return this.equipment.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateEquipmentDto,
  ) {
    return this.equipment.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204) // success with no body
  async remove(@Param('id', ParseIdPipe) id: number) {
    await this.equipment.remove(id); // await: otherwise a 404 would not reach the client
  }
}
