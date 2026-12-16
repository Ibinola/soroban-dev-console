import { IsOptional, IsInt, Min, Max } from "class-validator";
import { Type } from "class-transformer";

import { ApiPropertyOptional } from "@nestjs/swagger";
export class PruneAuditLogsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(3650)
  olderThanDays?: number;
}
