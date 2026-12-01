import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  IsPositive,
} from 'class-validator';
import { Priority } from '../../common/enums';
import { Trim } from '../../common/decorators/trim.decorator';

/**
 * All fields optional; empty body rejected by NonEmptyBodyPipe.
 * Prohibited fields (status, requesterId, assignedTechnicianId, timestamps,
 * history) are rejected as unknown fields by forbidNonWhitelisted.
 */
export class UpdateRequestDto {
  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MinLength(5, { message: 'title must be at least 5 characters' })
  @MaxLength(100, { message: 'title must not exceed 100 characters' })
  title?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MinLength(20, { message: 'description must be at least 20 characters' })
  @MaxLength(1000, { message: 'description must not exceed 1000 characters' })
  description?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'categoryId must be an integer' })
  @IsPositive({ message: 'categoryId must be a positive integer' })
  categoryId?: number;

  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MinLength(2, { message: 'building must be at least 2 characters' })
  @MaxLength(80, { message: 'building must not exceed 80 characters' })
  building?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MinLength(1, { message: 'room must be at least 1 character' })
  @MaxLength(30, { message: 'room must not exceed 30 characters' })
  room?: string;

  @IsOptional()
  @IsEnum(Priority, { message: 'priority must be one of LOW, MEDIUM, HIGH' })
  priority?: Priority;
}
