# API response and error format

What frontend code can expect from the backend. Sources:
[`api-error.filter.ts`](../apps/api/src/lib/api-error.filter.ts),
[`api-response.interceptor.ts`](../apps/api/src/lib/api-response.interceptor.ts),
[`correlation.interceptor.ts`](../apps/api/src/lib/correlation.interceptor.ts).

## Success

```json
{ "success": true, "data": { "id": "ws_123" } }
```

## Error

```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Workspace not found",
    "timestamp": "2026-01-01T12:00:00.000Z",
    "path": "/api/workspaces/ws_123"
  }
}
```

`details` is present only when the handler supplies it. For request validation
failures `message` can be an array of strings, so handle both shapes.

## Common statuses and codes

| Status | Code | Typical cause |
| --- | --- | --- |
| 400 | `BAD_REQUEST`, `VALIDATION_ERROR`, `WEAK_OWNER_KEY` | Invalid body or query, weak owner key |
| 401 | `UNAUTHORIZED` | Missing owner key, too many failed attempts |
| 403 | `FORBIDDEN` | Not the workspace owner, revoked share, CSRF check failed |
| 404 | `NOT_FOUND` | Unknown workspace or share |
| 409 | `CONFLICT` | Stale `revision`, duplicate import |
| 410 | `INTERNAL_SERVER_ERROR` | Expired share. 410 has no code mapping, so branch on the status |
| 413 | `PAYLOAD_TOO_LARGE` | Request body too large |
| 429 | `TOO_MANY_REQUESTS` | Share resolve or RPC rate limit |
| 502 / 503 / 504 | `BAD_GATEWAY`, `SERVICE_UNAVAILABLE`, `GATEWAY_TIMEOUT` | Upstream RPC failure |
| 503 | `MAINTENANCE_MODE` | Maintenance; honour the `Retry-After` header |

Database errors are mapped separately in
[`db-error.mapper.ts`](../apps/api/src/lib/db-error.mapper.ts), for example
`UNIQUE_CONSTRAINT_VIOLATION` and `RECORD_NOT_FOUND`.

## Request IDs

Send `x-request-id` to supply your own ID; otherwise the server generates one.
Handled requests return it in `x-request-id` and `x-correlation-id`, and server
logs carry it. Guards run before the interceptor, so a request rejected by one
may not have these headers. Include the ID in bug reports.

## Client handling

- Branch on the HTTP status and `error.code`, never on the message text.
- Retry only 429, 502, 503 and 504, with backoff.
- Do not retry other 4xx responses without changing the request.

Related modules: [workspaces](../apps/api/src/modules/workspaces),
[shares](../apps/api/src/modules/shares), [rpc](../apps/api/src/modules/rpc).
