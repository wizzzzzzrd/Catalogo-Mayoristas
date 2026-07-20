import { IsString } from 'class-validator';

export class LinkColorDto {
  @IsString({ message: 'El producto a vincular no es válido' })
  targetProductId: string;
}
