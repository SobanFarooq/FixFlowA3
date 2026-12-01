import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../common/decorators/trim.decorator';

export class ResolveDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MinLength(20, { message: 'resolutionNote must be at least 20 characters' })
  @MaxLength(1000, { message: 'resolutionNote must not exceed 1000 characters' })
  resolutionNote: string;
}
