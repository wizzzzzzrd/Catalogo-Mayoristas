import { IsEmail, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @IsString({ message: 'El nombre de la tienda debe ser texto' })
  @MinLength(2, {
    message: 'El nombre de la tienda debe tener al menos 2 caracteres',
  })
  tenantName: string;

  @IsString({ message: 'El nombre del administrador debe ser texto' })
  @MinLength(2, {
    message: 'El nombre del administrador debe tener al menos 2 caracteres',
  })
  adminName: string;

  @IsEmail({}, { message: 'El correo no es válido' })
  email: string;

  @IsString({ message: 'La contraseña debe ser texto' })
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  password: string;
}
