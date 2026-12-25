import { IsString, Length } from 'class-validator';
import { Trim } from '../../common/trim.js';

export class CreateLabDto {
  @Trim()
  @IsString()
  @Length(2, 50)
  name: string;

  @Trim()
  @IsString()
  @Length(1, 50)
  building: string;

  @Trim()
  @IsString()
  @Length(1, 20)
  room: string;
}
