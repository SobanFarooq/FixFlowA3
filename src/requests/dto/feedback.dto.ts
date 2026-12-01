import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Trim } from '../../common/decorators/trim.decorator';

export class FeedbackDto {
  @IsInt({ message: 'rating must be an integer' })
  @Min(1, { message: 'rating must be at least 1' })
  @Max(5, { message: 'rating must not exceed 5' })
  rating: number;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500, { message: 'comment must not exceed 500 characters' })
  comment?: string;
}
