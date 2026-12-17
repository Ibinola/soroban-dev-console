import { Prisma } from "@prisma/client";
import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
  GoneException,
  BadRequestException,
} from "@nestjs/common";
import { SharesRepository } from "./shares.repository.js";
import { WorkspacesRepository } from "../workspaces/workspaces.repository.js";
import { MapDbErrors } from "../../lib/db-error.mapper.js";
import { DomainEventBus } from "../../lib/domain-event-bus.js";
import {
  SHARE_CREATED,
  SHARE_RESOLVED,
  SHARE_REVOKED,
  WORKSPACE_CREATED,
} from "../../lib/domain-events.js";
import { AuditService } from "../../lib/audit.service.js";
import { randomBytes } from "crypto";
import { isMalformedShareToken, recordShareResolveFailure } from "./share-resolve-metrics.js";
import { getCorrelationId } from "../../lib/request-context.js";
function sortJsonKeys(obj: any): any {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj.map(sortJsonKeys);
  }
  const sortedKeys = Object.keys(obj).sort();
  const result: Record<string, any> = {};
  for (const key of sortedKeys) {
    result[key] = sortJsonKeys(obj[key]);
  }
  return result;
}

import { IsString, IsOptional, IsInt, Min, Max, IsIn, MaxLength } from "class-validator";
import { Type } from "class-transformer";
import { PrismaService } from "../../lib/prisma.service.js";
import { sanitizeSnapshotPayload } from "./share-payload-sanitizer.js";
import { normalizePagination, toPaginatedEnvelope } from "../../lib/pagination.js";

/** #1504: longest share label accepted on create. */
export const SHARE_LABEL_MAX_LENGTH = 120;

export class CreateShareDto {
  @IsString()
  workspaceId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(SHARE_LABEL_MAX_LENGTH, {
    message: `label must be at most ${SHARE_LABEL_MAX_LENGTH} characters`,
  })
  label?: string;

  /**
   * Raw workspace snapshot. The shared contract (`@devconsole/api-contracts`)
   * sends this as a JSON string; legacy API clients send an object. The service
   * normalizes both forms and enforces size/depth limits after parsing.
   */
  @IsOptional()
  snapshotJson?: Prisma.InputJsonValue | string;

  /**
   * Issue #1122: When true (default), sensitive RPC custom headers and secret
   * tokens embedded in the snapshot are stripped before persisting.
   */
  @IsOptional()
  excludeCustomAuthHeaders?: boolean;

  @IsOptional()
  @IsString()
  expiresAt?: string;

  /** Seconds from now until the share expires (used by the web client). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(60, { message: "expiresInSeconds must be at least 60 (1 minute)" })
  @Max(31_536_000, { message: "expiresInSeconds must be at most 31536000 (1 year)" })
  expiresInSeconds?: number;
}

/** #1581: share list page size when the caller sends none, and the largest allowed. */
export const SHARE_LIST_DEFAULT_PAGE_SIZE = 20;
export const SHARE_LIST_MAX_PAGE_SIZE = 100;

/** #1581: 400 instead of silently clamping an oversized page. */
export function assertShareListBounds(query: { pageSize?: number; take?: number }) {
  for (const name of ["pageSize", "take"] as const) {
    const value = query[name];
    if (value !== undefined && Number(value) > SHARE_LIST_MAX_PAGE_SIZE) {
      throw new BadRequestException(`${name} must not be greater than ${SHARE_LIST_MAX_PAGE_SIZE}`);
    }
  }
}

/** Pagination and filtering for share list */
export class ListSharesDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SHARE_LIST_MAX_PAGE_SIZE)
  pageSize?: number;

  /** Legacy offset (backward compatibility). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  skip?: number;

  /** Legacy page size (backward compatibility). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(SHARE_LIST_MAX_PAGE_SIZE)
  take?: number;

  @IsOptional()
  @IsIn(["createdAt", "expiresAt"])
  sortBy?: "createdAt" | "expiresAt";

  @IsOptional()
  @IsIn(["asc", "desc"])
  sortOrder?: "asc" | "desc";
}

export const SHARE_SORT_FIELDS = ["createdAt", "expiresAt"] as const;
export const SHARE_SORT_ORDERS = ["asc", "desc"] as const;

/** #1557: reject unsupported sort input; omitted values fall back to newest first. */
export function resolveShareSort(sortBy?: string, sortOrder?: string) {
  const field = sortBy ?? "createdAt";
  const order = sortOrder ?? "desc";
  if (!(SHARE_SORT_FIELDS as readonly string[]).includes(field)) {
    throw new BadRequestException(`sortBy must be one of: ${SHARE_SORT_FIELDS.join(", ")}`);
  }
  if (!(SHARE_SORT_ORDERS as readonly string[]).includes(order)) {
    throw new BadRequestException(`sortOrder must be one of: ${SHARE_SORT_ORDERS.join(", ")}`);
  }
  return { [field]: order };
}

export class ForkShareDto {
  @IsOptional()
  @IsString()
  name?: string;
}

// DEVOPS-002: Security constants for share validation
const MAX_EXPIRY_YEARS = 1;
/** #1507: shortest accepted share lifetime (seconds); longest is MAX_EXPIRY_YEARS. */
const MIN_EXPIRY_SECONDS = 60;
const MAX_SNAPSHOT_SIZE_BYTES = 500_000; // 500KB limit
const MAX_JSON_DEPTH = 10;

/** Paginated list response envelope */
export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    skip?: number;
    take?: number;
    total: number;
    page: number;
    pageSize: number;
    hasNext: boolean;
  };
}

/** Fields exposed by the public resolve endpoint — no internal IDs or ownerKey. */
interface PublicShareView {
  token: string;
  label: string | null;
  snapshotJson: Prisma.JsonValue;
  expiresAt: Date | null;
  createdAt: Date;
  viewCount: number;
}

@Injectable()
export class SharesService {
  private readonly logger = new Logger(SharesService.name);

  constructor(
    private readonly repository: SharesRepository,
    private readonly workspacesRepository: WorkspacesRepository,
    private readonly events: DomainEventBus,
    private readonly audit: AuditService,
    private readonly prisma: PrismaService,
  ) {}

  /** BE-003: create requires the caller to own the target workspace. */
  @MapDbErrors()
  async create(ownerKey: string, dto: CreateShareDto) {
    const workspace = await this.workspacesRepository.findUnique({
      where: { id: dto.workspaceId },
    });
    if (!workspace) throw new NotFoundException("Workspace not found");
    if (workspace.ownerKey !== ownerKey) {
      throw new ForbiddenException("You do not own this workspace");
    }

    // DEVOPS-002: Validate expiration date (computed from either contract).
    const expiresAt = this.resolveExpiry(dto);

    // Issue #1122: Normalize the snapshot and strip sensitive RPC headers when
    // enabled (checked by default in the share creation modal).
    const snapshotObject = this.normalizeSnapshot(dto.snapshotJson);
    const excludeSensitive = dto.excludeCustomAuthHeaders !== false;
    const sanitized = excludeSensitive
      ? sanitizeSnapshotPayload(snapshotObject)
      : { snapshot: snapshotObject, detectedSensitiveKeys: [], sanitized: false };

    // BE-321: Deterministic serialization to ensure consistent state hashing and rebuilds
    const deterministicSnapshot = sortJsonKeys(sanitized.snapshot);

    // DEVOPS-002: Validate snapshot JSON size and depth
    const snapshotString = JSON.stringify(deterministicSnapshot);
    if (snapshotString.length > MAX_SNAPSHOT_SIZE_BYTES) {
      throw new BadRequestException(
        `Snapshot data exceeds maximum size of ${MAX_SNAPSHOT_SIZE_BYTES / 1000}KB`,
      );
    }
    if (this.getJsonDepth(deterministicSnapshot) > MAX_JSON_DEPTH) {
      throw new BadRequestException(
        `Snapshot data exceeds maximum nesting depth of ${MAX_JSON_DEPTH}`,
      );
    }

    const token = randomBytes(24).toString("base64url");

    const share = await this.repository.create({
      data: {
        workspace: { connect: { id: dto.workspaceId } },
        token,
        label: dto.label,
        snapshotJson: deterministicSnapshot,
        expiresAt,
      },
    });
    
    const correlationId = getCorrelationId();
    this.events.emit(SHARE_CREATED, {
      shareId: share.id,
      workspaceId: dto.workspaceId,
      tokenHint: token.slice(0, 6) + "\u2026",
      correlationId,
    });
    void this.audit.log({
      actor: ownerKey,
      action: "share.created",
      resourceType: "share",
      resourceId: share.id,
      summary: `Created share for workspace ${dto.workspaceId}`,
      metadata: {
        workspaceId: dto.workspaceId,
        label: dto.label,
        correlationId,
        ...(sanitized.sanitized
          ? { sensitiveHeadersStripped: sanitized.detectedSensitiveKeys }
          : {}),
      },
    });

    // Issue #1122: surface sanitization outcome so the web client can render a
    // warning badge when sensitive headers were detected and removed.
    return {
      ...share,
      sanitized: sanitized.sanitized,
      strippedSensitiveKeys: sanitized.detectedSensitiveKeys,
    };
  }

  /**
   * BE-003: Public resolve — returns only snapshot data.
   * Internal fields (id, workspaceId) are not exposed.
   */
  @MapDbErrors()
  async resolve(token: string, ip?: string, userAgent?: string): Promise<PublicShareView> {
    const share = await this.repository.findUnique({ where: { token } });
    if (!share) {
      // Issue #945: log failed resolution attempts — repeated misses from a
      // single IP are a signal of share-token enumeration.
      const reason = isMalformedShareToken(token) ? "malformed" : "not_found";
      this.logger.warn(recordShareResolveFailure(reason, token, ip));
      throw new NotFoundException("Share link not found");
    }

    if (share.revokedAt) {
      this.logger.warn(recordShareResolveFailure("revoked", token, ip));
      throw new ForbiddenException("Share link has been revoked");
    }
    if (share.expiresAt && share.expiresAt < new Date()) {
      this.logger.warn(recordShareResolveFailure("expired", token, ip));
      throw new GoneException("Share link has expired");
    }

    // Increment view count and log access
    await this.prisma.$transaction([
      this.prisma.shareLink.update({
        where: { token },
        data: { viewCount: { increment: 1 } },
      }),
      this.prisma.shareAccessLog.create({
        data: {
          shareId: share.id,
          ip: ip ?? null,
          userAgent: userAgent ?? null,
        },
      }),
    ]);

    this.events.emit(SHARE_RESOLVED, {
      shareId: share.id,
      workspaceId: share.workspaceId,
    });

    // BE-003: Return only the fields a public consumer needs.
    return {
      token: share.token,
      label: share.label,
      snapshotJson: share.snapshotJson,
      expiresAt: share.expiresAt,
      createdAt: share.createdAt,
      viewCount: share.viewCount + 1,
    };
  }

  /** BE-003: revoke requires the caller to own the workspace the share belongs to. */
  @MapDbErrors()
  async revoke(token: string, ownerKey: string) {
    const share = await this.repository.findUnique({ where: { token } });
    if (!share) throw new NotFoundException("Share link not found");

    const workspace = await this.workspacesRepository.findUnique({
      where: { id: share.workspaceId },
    });
    if (!workspace || workspace.ownerKey !== ownerKey) {
      throw new ForbiddenException("You do not own this workspace");
    }

    // Idempotent — already revoked is fine.
    if (share.revokedAt) return share;

    const updated = await this.repository.update({
      where: { token },
      data: { revokedAt: new Date() },
    });
    this.events.emit(SHARE_REVOKED, {
      shareId: share.id,
      workspaceId: share.workspaceId,
    });
    void this.audit.log({
      actor: ownerKey,
      action: "share.revoked",
      resourceType: "share",
      resourceId: share.id,
      summary: `Revoked share for workspace ${share.workspaceId}`,
    });
    return updated;
  }

  @MapDbErrors()
  async listForWorkspace(
    workspaceId: string,
    ownerKey: string,
    query: ListSharesDto = {},
  ): Promise<PaginatedResponse<any>> {
    const workspace = await this.workspacesRepository.findUnique({
      where: { id: workspaceId },
    });
    if (!workspace) throw new NotFoundException("Workspace not found");
    if (workspace.ownerKey !== ownerKey) {
      throw new ForbiddenException("You do not own this workspace");
    }

    assertShareListBounds(query);
    const { page, pageSize, skip, take } = normalizePagination(query, {
      pageSize: SHARE_LIST_DEFAULT_PAGE_SIZE,
    });
    const sortBy = query.sortBy ?? "createdAt";
    const sortOrder = query.sortOrder ?? "desc";

    const where = { workspaceId };
    const select = {
      id: true,
      token: true,
      label: true,
      expiresAt: true,
      revokedAt: true,
      createdAt: true,
      viewCount: true,
    };

    const [data, total] = await Promise.all([
      this.repository.findMany({
        where,
        orderBy,
        select,
        skip,
        take,
      }),
      this.repository.count({ where }),
    ]);

    // Issue #1115: attach each share's most recent recipient-access timestamp.
    const shareIds = data.map((s: { id: string }) => s.id);
    const lastAccessRows = shareIds.length
      ? await this.prisma.shareAccessLog.groupBy({
          by: ["shareId"],
          where: { shareId: { in: shareIds } },
          _max: { accessedAt: true },
        })
      : [];
    const lastAccessedByShareId = new Map(
      lastAccessRows.map((row) => [row.shareId, row._max.accessedAt ?? null]),
    );
    const dataWithLastAccessed = data.map((s: { id: string }) => ({
      ...s,
      lastAccessedAt: lastAccessedByShareId.get(s.id) ?? null,
    }));

    // #1556: also report the effective offset window alongside page/pageSize.
    const envelope = toPaginatedEnvelope(dataWithLastAccessed, total, page, pageSize);
    return { ...envelope, meta: { ...envelope.meta, skip, take } };
  }

  @MapDbErrors()
  async stats(token: string, ownerKey: string) {
    const share = await this.repository.findUnique({ where: { token } });
    if (!share) throw new NotFoundException("Share link not found");

    const workspace = await this.workspacesRepository.findUnique({
      where: { id: share.workspaceId },
    });
    if (!workspace || workspace.ownerKey !== ownerKey) {
      throw new ForbiddenException("You do not own this workspace");
    }

    const accessLogs = await this.prisma.shareAccessLog.findMany({
      where: { shareId: share.id },
      orderBy: { accessedAt: "desc" },
      take: 50,
      select: {
        id: true,
        accessedAt: true,
        ip: true,
        userAgent: true,
      },
    });

    return {
      shareId: share.id,
      token: share.token,
      viewCount: share.viewCount,
      accessLogs,
    };
  }

  @MapDbErrors()
  async fork(token: string, ownerKey: string, dto: ForkShareDto) {
    const share = await this.repository.findUnique({ where: { token } });
    if (!share) throw new NotFoundException("Share link not found");

    if (share.revokedAt) {
      throw new ForbiddenException("Share link has been revoked");
    }
    if (share.expiresAt && share.expiresAt < new Date()) {
      throw new GoneException("Share link has expired");
    }

    const snapshot = share.snapshotJson as Record<string, any>;
    const workspaceName = dto.name ?? `${snapshot.name ?? "Shared"} (fork)`;

    const workspace = await this.workspacesRepository.create({
      data: {
        ownerKey,
        name: workspaceName,
        selectedNetwork: snapshot.selectedNetwork ?? "testnet",
        savedContracts: Array.isArray(snapshot.contractIds)
          ? {
              create: snapshot.contractIds.map((contractId: string) => ({
                contractId,
                network: snapshot.selectedNetwork ?? "testnet",
              })),
            }
          : undefined,
        savedInteractions: Array.isArray(snapshot.savedCallIds)
          ? {
              create: snapshot.savedCallIds.map((id: string) => ({
                functionName: "unknown",
                argumentsJson: {},
                network: snapshot.selectedNetwork ?? "testnet",
              })),
            }
          : undefined,
      },
    });

    this.events.emit(WORKSPACE_CREATED, {
      workspaceId: workspace.id,
      ownerKey,
      name: workspace.name,
      selectedNetwork: workspace.selectedNetwork,
    });
    void this.audit.log({
      actor: ownerKey,
      action: "share.forked",
      resourceType: "share",
      resourceId: share.id,
      summary: `Forked share ${token.slice(0, 6)}\u2026 to workspace ${workspace.id}`,
      metadata: { newWorkspaceId: workspace.id },
    });

    return workspace;
  }

  @MapDbErrors()
  async cleanup(): Promise<{ deleted: number }> {
    const deleted = await this.repository.deleteExpiredAndRevoked();
    return { deleted };
  }

  /** #1558: owner-scoped purge of one workspace's expired and revoked shares. */
  @MapDbErrors()
  async cleanupForWorkspace(workspaceId: string, ownerKey: string): Promise<{ deleted: number }> {
    const workspace = await this.workspacesRepository.findUnique({
      where: { id: workspaceId },
    });
    if (!workspace) throw new NotFoundException("Workspace not found");
    if (workspace.ownerKey !== ownerKey) {
      throw new ForbiddenException("You do not own this workspace");
    }

    const deleted = await this.repository.deleteExpiredAndRevokedForWorkspace(workspaceId);
    void this.audit.log({
      actor: ownerKey,
      action: "share.workspace_cleanup",
      resourceType: "workspace",
      resourceId: workspaceId,
      summary: `Removed ${deleted} expired or revoked shares`,
    });
    return { deleted };
  }

  private async assertOwner(workspaceId: string, ownerKey: string) {
    const workspace = await this.workspacesRepository.findUnique({ where: { id: workspaceId } });
    if (!workspace) throw new NotFoundException("Workspace not found");
    if (workspace.ownerKey !== ownerKey) throw new ForbiddenException("You do not own this workspace");
  }

  /** #1506: revoke every non-revoked share of a workspace; returns how many changed. */
  @MapDbErrors()
  async revokeAllForWorkspace(workspaceId: string, ownerKey: string): Promise<{ revoked: number }> {
    await this.assertOwner(workspaceId, ownerKey);
    const { count } = await this.prisma.shareLink.updateMany({
      where: { workspaceId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    void this.audit.log({
      actor: ownerKey,
      action: "share.revoked_all",
      resourceType: "workspace",
      resourceId: workspaceId,
      summary: `Revoked ${count} shares`,
    });
    return { revoked: count };
  }

  /** #1508: owner-only share metadata; unlike resolve it does not count a view. */
  @MapDbErrors()
  async metadata(token: string, ownerKey: string) {
    const share = await this.repository.findUnique({ where: { token } });
    if (!share) throw new NotFoundException("Share link not found");
    await this.assertOwner(share.workspaceId, ownerKey);
    const { snapshotJson: _snapshot, ...meta } = share as any;
    return meta;
  }

  /**
   * Accept a snapshot as either an object (legacy callers) or a JSON string
   * (the shared web contract). Rejects scalars/arrays with a clear error.
   */
  private normalizeSnapshot(raw: unknown): Prisma.InputJsonValue {
    let parsed: unknown;
    if (typeof raw === "string") {
      try {
        parsed = JSON.parse(raw);
      } catch {
        throw new BadRequestException("snapshotJson must be a valid JSON object or JSON string");
      }
    } else if (raw !== null && typeof raw === "object" && !Array.isArray(raw)) {
      parsed = raw;
    } else {
      throw new BadRequestException("snapshotJson is required and must be a JSON object (or JSON string)");
    }
    return parsed as Prisma.InputJsonValue;
  }

  /** Resolve the effective expiry from either contract field, bounding it to MAX_EXPIRY_YEARS. */
  private resolveExpiry(dto: CreateShareDto): Date | null {
    let expiresAt: Date | null = null;
    if (dto.expiresInSeconds !== undefined) {
      expiresAt = new Date(Date.now() + dto.expiresInSeconds * 1000);
    } else if (dto.expiresAt) {
      expiresAt = new Date(dto.expiresAt);
    }
    if (!expiresAt) return null;

    const maxExpiry = new Date();
    maxExpiry.setFullYear(maxExpiry.getFullYear() + MAX_EXPIRY_YEARS);

    if (expiresAt <= new Date()) {
      throw new BadRequestException("Share expiration date must be in the future");
    }
    if (expiresAt.getTime() - Date.now() < MIN_EXPIRY_SECONDS * 1000) {
      throw new BadRequestException(
        `Share expiration must be at least ${MIN_EXPIRY_SECONDS} seconds from now`,
      );
    }
    if (expiresAt > maxExpiry) {
      throw new BadRequestException(
        `Share expiration date cannot exceed ${MAX_EXPIRY_YEARS} year from now`,
      );
    }
    return expiresAt;
  }

  /**
   * DEVOPS-002: Calculate JSON nesting depth to prevent JSON bombs.
   * Returns the maximum depth of nested objects/arrays.
   */
  private getJsonDepth(value: unknown, currentDepth = 0): number {
    if (value === null || typeof value !== "object") {
      return currentDepth;
    }

    if (Array.isArray(value)) {
      if (value.length === 0) return currentDepth;
      return Math.max(
        ...value.map((item) => this.getJsonDepth(item, currentDepth + 1)),
      );
    }

    const values = Object.values(value as Record<string, unknown>);
    if (values.length === 0) return currentDepth;
    
    return Math.max(
      ...values.map((v) => this.getJsonDepth(v, currentDepth + 1)),
    );
  }
}
