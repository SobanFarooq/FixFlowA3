import { IsNotEmpty, IsString } from 'class-validator';
import { NormalizeEmail } from '../../common/decorators/trim.decorator';

export class LoginDto {
  @NormalizeEmail()
  @IsString()
  @IsNotEmpty()
  email: string;

  // Passwords are never trimmed or altered.
  @IsString()
  @IsNotEmpty()
  password: string;
}
