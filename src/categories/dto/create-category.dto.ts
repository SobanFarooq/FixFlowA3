import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../common/decorators/trim.decorator';

export class CreateCategoryDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MinLength(3, { message: 'name must be at least 3 characters' })
  @MaxLength(50, { message: 'name must not exceed 50 characters' })
  name: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MinLength(10, { message: 'description must be at least 10 characters' })
  @MaxLength(300, { message: 'description must not exceed 300 characters' })
  description: string;

  @IsOptional()
  @IsBoolean({ message: 'active must be a real boolean' })
  active?: boolean;
}
