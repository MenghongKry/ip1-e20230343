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
import { EquipmentService } from './equipment.service.js';
import { CreateEquipmentDto } from './dto/create-equipment.dto.js';
import { UpdateEquipmentDto } from './dto/update-equipment.dto.js';
import { ListEquipmentQuery } from './dto/list-equipment.query.js';

// The controller maps HTTP to service calls: no business rules here.
// Week 8: add @UseGuards(JwtAuthGuard, RolesGuard) and @Roles('STAFF', 'ADMIN')
// on POST, PATCH and DELETE (see the Access column in docs/api-contract.md).
@Controller('equipment')
export class EquipmentController {
  constructor(private readonly equipment: EquipmentService) {}

  @Get()
  findAll(@Query() query: ListEquipmentQuery) {
    return this.equipment.findAll(query);
  }

  // Ids are strings ("1" now, a UUID later), so there is no ParseIntPipe.
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.equipment.findOne(id);
  }

  @Post() // 201 is the default status for @Post
  create(@Body() dto: CreateEquipmentDto) {
    return this.equipment.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateEquipmentDto) {
    return this.equipment.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204) // success with no body
  remove(@Param('id') id: string) {
    this.equipment.remove(id);
  }
}
