# Share link lifecycle and revocation

Reference for how a share link moves from creation to removal. For the UI
walkthrough see the [workspace sharing guide](./workspace-sharing-guide.md).
Server code: [`apps/api/src/modules/shares`](../apps/api/src/modules/shares).

## States

| State | How it happens | `GET /api/shares/:token` |
| --- | --- | --- |
| Active | Created, not revoked, not past `expiresAt` | 200 with the snapshot |
| Revoked | Owner called revoke | 403 "Share link has been revoked" |
| Expired | `expiresAt` is in the past | 410 "Share link has expired" |
| Removed | Cleanup deleted the row | 404 "Share link not found" |

Revocation is a deliberate owner action and is checked first, so a link that is
both revoked and expired reports revoked. Expiry needs no action. Neither can be
undone: create a new link instead.

## Flows

**Create** (`POST /api/shares`, owner key). The snapshot is taken at creation
time and does not change later. Expiry is optional, must be in the future and at
most one year away. Snapshots are limited to 500 KB and 10 levels of nesting.

**Resolve** (`GET /api/shares/:token`, public). Returns only token, label,
snapshot, expiry, creation time and view count. Successful resolves are counted
and access-logged. It is rate limited to 30 requests per minute per IP.

**Fork** (`POST /api/shares/:token/fork`, owner key). Creates a new workspace
owned by the caller's key from the snapshot. Revoked and expired links cannot be
forked. A fork is independent: revoking the link later does not affect it.

**Revoke** (`DELETE /api/shares/:token`, key of the workspace owner). Safe to
repeat. The row is kept until cleanup.

**Cleanup.** The service can delete all revoked and expired rows. The route is
declared as `DELETE /api/shares/cleanup`, but it is registered after
`DELETE /api/shares/:token`, so a request to that path is currently handled as a
revoke of the token `cleanup`.

## Snapshot sanitization

Unless the creator sends `excludeCustomAuthHeaders: false`, values under
credential-like keys (for example `authorization`, `x-api-key`, `cookie`,
`x-owner-key`, any key containing `secret`, and `x-` headers containing `key` or
`token`) are replaced with `[REDACTED]` before the snapshot is stored.

This works on key names only. A secret pasted into a label, a note or an ordinary
field is not detected, so review a workspace before sharing it, and treat the
link itself as a credential.
