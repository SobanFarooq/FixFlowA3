import { Body, Controller, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums';
import { PositiveIntPipe } from '../common/pipes/positive-int.pipe';
import { NonEmptyBodyPipe } from '../common/pipes/non-empty-body.pipe';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  list() {
    return this.categoriesService.listActive();
  }

  @Roles(Role.DISPATCHER)
  @Post()
  create(@Body() dto: CreateCategoryDto) {
    return this.categoriesService.create(dto);
  }

  @Roles(Role.DISPATCHER)
  @HttpCode(200)
  @Patch(':id')
  update(@Param('id', PositiveIntPipe) id: number, @Body(NonEmptyBodyPipe) dto: UpdateCategoryDto) {
    return this.categoriesService.update(id, dto);
  }
}
