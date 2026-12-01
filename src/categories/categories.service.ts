import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { FIXFLOW_STORE } from '../storage/storage.tokens';
import { FixFlowStore } from '../storage/fixflow-store.interface';
import { Category } from '../storage/entities/category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(@Inject(FIXFLOW_STORE) private readonly store: FixFlowStore) {}

  listActive(): Category[] {
    return this.store.listCategories({ active: true });
  }

  create(dto: CreateCategoryDto): Category {
    return this.store.atomic(() => {
      const clash = this.store.findCategoryByName(dto.name);
      if (clash) {
        throw new ConflictException('A category with this name already exists');
      }
      return this.store.createCategory({
        name: dto.name,
        description: dto.description,
        active: dto.active ?? true,
      });
    });
  }

  update(id: number, dto: UpdateCategoryDto): Category {
    return this.store.atomic(() => {
      const existing = this.store.findCategoryById(id);
      if (!existing) {
        throw new NotFoundException('Category not found');
      }
      if (dto.name !== undefined) {
        const clash = this.store.findCategoryByName(dto.name);
        if (clash && clash.id !== id) {
          throw new ConflictException('A category with this name already exists');
        }
      }
      const patch: Partial<Category> = {};
      if (dto.name !== undefined) patch.name = dto.name;
      if (dto.description !== undefined) patch.description = dto.description;
      if (dto.active !== undefined) patch.active = dto.active;
      return this.store.updateCategory(id, patch);
    });
  }
}
