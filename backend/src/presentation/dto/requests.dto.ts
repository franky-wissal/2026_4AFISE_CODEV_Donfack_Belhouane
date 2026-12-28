import {
  IsArray,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import type { CredentialsDto, GameClientData } from '@shared/dtos';

export class CredentialsBody implements CredentialsDto {
  @IsString()
  @MaxLength(24)
  username!: string;

  @IsString()
  @MaxLength(72)
  password!: string;
}

/** Each command is checked by the use case (shared/sim/commands.ts). */
export class PlayCommandsBody {
  @IsUUID()
  batchId!: string;

  @IsInt()
  @Min(0)
  revision!: number;

  @IsArray()
  commands!: unknown[];

  @IsOptional()
  @IsString()
  @MaxLength(32)
  checksum?: string;

  @IsOptional()
  @IsObject()
  client?: GameClientData;
}
