import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable } from "@nestjs/common";
import type { Request } from "express";

/** #1505: share creations allowed per owner key + IP per window (SHARE_CREATE_RATE_LIMIT). */
export const SHARE_CREATE_LIMIT = Number(process.env.SHARE_CREATE_RATE_LIMIT) || 20;
export const SHARE_CREATE_WINDOW_MS = 60_000;

const hits = new Map<string, { count: number; windowStart: number }>();

@Injectable()
export class ShareCreateRateLimitGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const key = `${req.headers["x-owner-key"] ?? "anon"}|${req.ip ?? req.socket?.remoteAddress ?? "unknown"}`;
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || now - entry.windowStart >= SHARE_CREATE_WINDOW_MS) {
      entry = { count: 0, windowStart: now };
      hits.set(key, entry);
    }
    if (entry.count >= SHARE_CREATE_LIMIT) {
      throw new HttpException(
        `Share creation limit of ${SHARE_CREATE_LIMIT} per minute exceeded`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    entry.count++;
    return true;
  }
}
