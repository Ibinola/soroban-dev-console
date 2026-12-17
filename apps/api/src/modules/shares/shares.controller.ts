import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { OwnerKeyGuard } from "../../auth/owner-key.guard.js";
import { SharesService, CreateShareDto, ForkShareDto, ListSharesDto } from "./shares.service.js";
import { ShareResolveRateLimitGuard } from "./share-resolve-rate-limit.guard.js";
import { ShareCreateRateLimitGuard } from "./guards/share-create-rate-limit.guard.js";

import { ApiOperation, ApiTags } from "@nestjs/swagger";
type OwnerKeyRequest = Request & { ownerKey: string };

@ApiTags("shares")
@Controller("shares")
export class SharesController {
  constructor(private readonly sharesService: SharesService) {}

  /** POST /shares — create a share link (requires ownership of the workspace) */
  @ApiOperation({ summary: "Create" })
  @Post()
  @UseGuards(OwnerKeyGuard, ShareCreateRateLimitGuard)
  create(@Body() dto: CreateShareDto, @Req() req: Request) {
    return this.sharesService.create((req as OwnerKeyRequest).ownerKey, dto);
  }

  /** GET /shares/:token — public read-only resolve, returns snapshot data only */
  @ApiOperation({ summary: "Resolve" })
  @Get(":token")
  @UseGuards(ShareResolveRateLimitGuard)
  resolve(@Param("token") token: string, @Req() req: Request) {
    const ip = req.ip ?? req.socket.remoteAddress;
    const userAgent = req.headers["user-agent"];
    return this.sharesService.resolve(token, ip, userAgent);
  }

  /** DELETE /shares/:token — revoke (requires ownership of the workspace) */
  @ApiOperation({ summary: "Revoke" })
  @Delete(":token")
  @HttpCode(200)
  @UseGuards(OwnerKeyGuard)
  revoke(@Param("token") token: string, @Req() req: Request) {
    return this.sharesService.revoke(token, (req as OwnerKeyRequest).ownerKey);
  }

  /** GET /shares/workspace/:workspaceId — list shares (requires ownership) */
  @ApiOperation({ summary: "List for workspace" })
  @Get("workspace/:workspaceId")
  @UseGuards(OwnerKeyGuard)
  listForWorkspace(
    @Param("workspaceId") workspaceId: string,
    @Query() query: ListSharesDto,
    @Req() req: Request,
  ) {
    return this.sharesService.listForWorkspace(
      workspaceId,
      (req as OwnerKeyRequest).ownerKey,
      query,
    );
  }

  /** DELETE /shares/workspace/:workspaceId/cleanup — owner-scoped purge (#1558) */
  @ApiOperation({ summary: "Cleanup for workspace" })
  @Delete("workspace/:workspaceId/cleanup")
  @HttpCode(200)
  @UseGuards(OwnerKeyGuard)
  cleanupForWorkspace(@Param("workspaceId") workspaceId: string, @Req() req: Request) {
    return this.sharesService.cleanupForWorkspace(workspaceId, (req as OwnerKeyRequest).ownerKey);
  }

  /** GET /shares/:token/stats — view count and recent access logs (owner only) */
  @ApiOperation({ summary: "Stats" })
  @Get(":token/stats")
  @UseGuards(OwnerKeyGuard)
  stats(@Param("token") token: string, @Req() req: Request) {
    return this.sharesService.stats(token, (req as OwnerKeyRequest).ownerKey);
  }

  /** POST /shares/:token/fork — fork share snapshot into a new workspace (owner only) */
  @ApiOperation({ summary: "Fork" })
  @Post(":token/fork")
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(OwnerKeyGuard)
  fork(
    @Param("token") token: string,
    @Body() dto: ForkShareDto,
    @Req() req: Request,
  ) {
    return this.sharesService.fork(token, (req as OwnerKeyRequest).ownerKey, dto);
  }

  /** DELETE /shares/cleanup — purge expired and revoked share records */
  @ApiOperation({ summary: "Cleanup" })
  @Delete("cleanup")
  @HttpCode(200)
  cleanup() {
    return this.sharesService.cleanup();
  }

  /** POST /shares/workspace/:workspaceId/revoke — revoke every active share (owner only) */
  @ApiOperation({ summary: "Revoke all for workspace" })
  @Post("workspace/:workspaceId/revoke")
  @HttpCode(200)
  @UseGuards(OwnerKeyGuard)
  revokeAllForWorkspace(@Param("workspaceId") workspaceId: string, @Req() req: Request) {
    return this.sharesService.revokeAllForWorkspace(workspaceId, (req as OwnerKeyRequest).ownerKey);
  }

  /** GET /shares/:token/meta — share metadata for the owner, no view counting */
  @ApiOperation({ summary: "Owner metadata" })
  @Get(":token/meta")
  @UseGuards(OwnerKeyGuard)
  metadata(@Param("token") token: string, @Req() req: Request) {
    return this.sharesService.metadata(token, (req as OwnerKeyRequest).ownerKey);
  }
}
