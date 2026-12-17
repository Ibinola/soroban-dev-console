import { IsOptional, IsString, MaxLength } from "class-validator";

/**
 * #1518: optional body for POST /runtime-config/reload and /redistribute.
 * Empty bodies stay valid; unknown fields are stripped by the global ValidationPipe.
 */
export class RuntimeConfigActionDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  reason?: string;
}
