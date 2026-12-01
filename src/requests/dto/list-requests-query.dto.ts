import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, IsPositive, MaxLength } from 'class-validator';
import { Priority, RequestStatus } from '../../common/enums';
import { Trim } from '../../common/decorators/trim.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class ListRequestsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100, { message: 'search must not exceed 100 characters' })
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'categoryId must be an integer' })
  @IsPositive({ message: 'categoryId must be a positive integer' })
  categoryId?: number;

  @IsOptional()
  @IsEnum(RequestStatus, { message: 'status must be a valid status value' })
  status?: RequestStatus;

  @IsOptional()
  @IsEnum(Priority, { message: 'priority must be one of LOW, MEDIUM, HIGH' })
  priority?: Priority;
}
