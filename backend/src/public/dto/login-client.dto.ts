import { IsEmail, IsString } from 'class-validator';

export class LoginClientDto {
  @IsEmail({}, { message: 'El correo no es válido' })
  email: string;

  @IsString({ message: 'La contraseña es obligatoria' })
  password: string;
}
