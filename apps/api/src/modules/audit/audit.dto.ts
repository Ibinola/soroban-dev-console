import {
  IsOptional,
  IsString,
  IsInt,
  IsISO8601,
  Min,
  Max,
  Matches,
  MaxLength,
} from "class-validator";

/** #1510: audit filter values are identifiers such as `share.revoked` or `workspace`. */
const FILTER_PATTERN = /^[A-Za-z0-9_.:-]+$/;
const filterMessage = (field: string) =>
  `${field} may only contain letters, digits, ".", "_", ":" and "-" (max 100 chars)`;
import { Type } from "class-transformer";

import { ApiPropertyOptional } from "@nestjs/swagger";
export class ListAuditDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  actor?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: filterMessage("action") })
  @Matches(FILTER_PATTERN, { message: filterMessage("action") })
  action?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: filterMessage("resourceType") })
  @Matches(FILTER_PATTERN, { message: filterMessage("resourceType") })
  resourceType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  resourceId?: string;

  /** Page number (1-based). Defaults to 1. */
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  /** Page size (max 100). Defaults to 20. */
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;

  /** Base64-encoded composite cursor (createdAt + id) for cursor-based pagination. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  cursor?: string;

  /** Page size for cursor-based pagination (max 100). */
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100_000)
  skip?: number;

  /** Page size for offset-based pagination (max 100). */
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  take?: number;

  /** Only return audit logs created at or after this ISO timestamp. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsISO8601()
  createdAfter?: string;

  /** Only return audit logs created at or before this ISO timestamp. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsISO8601()
  createdBefore?: string;

  /**
   * Issue #1128: Comma-separated CSV export columns.
   * Allowed: timestamp, event, user, ip, details. Unknown values are ignored.
   */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  columns?: string;

  /** Issue #1273: alias of `action` for the export endpoints (`?type=`). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100, { message: filterMessage("type") })
  @Matches(FILTER_PATTERN, { message: filterMessage("type") })
  type?: string;

  /** Issue #1273: alias of `createdAfter` (`?from=`). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsISO8601()
  from?: string;

  /** Issue #1273: alias of `createdBefore` (`?to=`). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsISO8601()
  to?: string;

  /** Issue #1273: `csv` makes `GET /audit/export` return a CSV document. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  format?: string;
}
