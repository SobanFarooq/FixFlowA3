import { IsEmail, IsNotEmpty, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { NormalizeEmail, Trim } from '../../common/decorators/trim.decorator';

export class RegisterDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MinLength(3, { message: 'fullName must be at least 3 characters' })
  @MaxLength(80, { message: 'fullName must not exceed 80 characters' })
  fullName: string;

  @NormalizeEmail()
  @IsEmail({}, { message: 'email must be a valid email address' })
  email: string;

  // Passwords are never trimmed or altered.
  @IsString()
  @IsNotEmpty()
  @MinLength(8, { message: 'password must be at least 8 characters' })
  @MaxLength(72, { message: 'password must not exceed 72 characters' })
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
    message: 'password must contain at least one letter and one digit',
  })
  password: string;
}
