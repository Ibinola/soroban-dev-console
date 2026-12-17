import { Controller, Get, Optional, Param, ServiceUnavailableException } from "@nestjs/common";
import { PrismaService } from "../../lib/prisma.service.js";
import { NetworkHealthService } from "./network-health.service.js";
import { RpcMetricsService } from "../rpc/rpc-metrics.service.js";
import { rpcCircuitBreakers, sanitizeCircuitSnapshots } from "../../lib/circuit-breaker.js";
import { rpcCoalescer } from "../../lib/request-coalescer.js";
import { DbPoolMetricsService } from "./db-pool-metrics.service.js";

import { ApiOperation, ApiTags } from "@nestjs/swagger";
@ApiTags("health")
@Controller()
export class HealthController {
  constructor(
    private readonly networkHealth: NetworkHealthService,
    private readonly rpcMetrics: RpcMetricsService,
    private readonly dbPoolMetrics: DbPoolMetricsService,
    @Optional() private readonly prisma?: PrismaService,
  ) {}

  @ApiOperation({ summary: "Get health" })
  @Get("health")
  getHealth() {
    return {
      ok: true,
      service: "api",
      version: process.env.npm_package_version ?? "0.1.0",
      timestamp: new Date().toISOString()
    };
  }

  @ApiOperation({ summary: "Get version" })
  @Get("version")
  getVersion() {
    return {
      service: "api",
      version: process.env.npm_package_version ?? "0.1.0"
    };
  }

  /** BE-009: Aggregated health for all supported networks. */
  @ApiOperation({ summary: "Get network health" })
  @Get("health/networks")
  async getNetworkHealth() {
    return this.networkHealth.getAllHealth();
  }

  /** BE-009: Health for a single network. */
  @ApiOperation({ summary: "Get network health by name" })
  @Get("health/networks/:network")
  async getNetworkHealthByName(@Param("network") network: string) {
    return this.networkHealth.getHealth(network);
  }

  @ApiOperation({ summary: "Get rpc metrics" })
  @Get("health/rpc")
  async getRpcMetrics() {
    return {
      ...this.rpcMetrics.getMetrics(),
      // #1298: coalescing hit rate. #1300: per-endpoint circuit state.
      coalescing: rpcCoalescer.stats(),
      circuits: rpcCircuitBreakers.snapshot(),
      dbPool: await this.dbPoolMetrics.getMetrics(),
    };
  }

  @ApiOperation({ summary: "Get database pool metrics" })
  @Get("health/db-pool")
  getDbPoolMetrics() {
    return this.dbPoolMetrics.getMetrics();
  }

  /** #1517: readiness of the share store; 503 with a code when the DB read fails. */
  @ApiOperation({ summary: "Share resolver readiness" })
  @Get("health/shares")
  async getSharesReadiness() {
    const started = Date.now();
    try {
      if (!this.prisma) throw new Error("share store not configured");
      await this.prisma.shareLink.findFirst({ select: { id: true } });
      return { status: "ok", dependency: "share_store", latencyMs: Date.now() - started };
    } catch {
      throw new ServiceUnavailableException({
        status: "degraded",
        dependency: "share_store",
        code: "SHARE_STORE_UNAVAILABLE",
      });
    }
  }
}
