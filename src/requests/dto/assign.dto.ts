import { Type } from 'class-transformer';
import { IsInt, IsPositive } from 'class-validator';

export class AssignDto {
  @Type(() => Number)
  @IsInt({ message: 'technicianId must be an integer' })
  @IsPositive({ message: 'technicianId must be a positive integer' })
  technicianId: number;
}
