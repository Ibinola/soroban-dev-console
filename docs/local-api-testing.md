# Testing the API locally with curl

## Prerequisites

```bash
npm install
npm run dev --workspace=api
```

Set up `apps/api/.env` and the database first (see the
[README](../README.md#getting-started)).

```bash
export API=http://localhost:4000/api
export OWNER_KEY="LocalDevOwnerKey0123456789abcdefXY"
```

Check the port in `apps/api/.env` if requests are refused. An owner key needs at
least 32 characters with upper case, lower case and a digit.

## Writes and CSRF

`POST`, `PATCH` and `DELETE` must send a `csrf-token` cookie and a matching
`x-csrf-token` header:

```bash
export CSRF=$(openssl rand -hex 32)
```

Note: the guard reads `request.cookies`, and the API does not currently register
a cookie parser. Until it does, write requests are expected to return 403.

## Health and RPC health

```bash
curl -s $API/health
curl -s $API/health/rpc
curl -s $API/health/networks/testnet
```

## Workspaces

```bash
curl -s "$API/workspaces?pageSize=5" -H "x-owner-key: $OWNER_KEY"
```

```bash
curl -s -X POST $API/workspaces -H "x-owner-key: $OWNER_KEY" -H "x-csrf-token: $CSRF" -b "csrf-token=$CSRF" -H "Content-Type: application/json" -d '{"name":"curl test"}'
```

```bash
export WORKSPACE_ID=replace-with-an-id-from-the-list
```

```bash
curl -s $API/workspaces/$WORKSPACE_ID/export -H "x-owner-key: $OWNER_KEY"
```

## Shares

```bash
curl -s -X POST $API/shares -H "x-owner-key: $OWNER_KEY" -H "x-csrf-token: $CSRF" -b "csrf-token=$CSRF" -H "Content-Type: application/json" -d "{\"workspaceId\":\"$WORKSPACE_ID\",\"snapshotJson\":{\"name\":\"demo\"},\"expiresInSeconds\":3600}"
```

```bash
curl -s "$API/shares/workspace/$WORKSPACE_ID" -H "x-owner-key: $OWNER_KEY"
```

```bash
export TOKEN=replace-with-a-share-token
```

```bash
curl -s $API/shares/$TOKEN
```

```bash
curl -s -X DELETE $API/shares/$TOKEN -H "x-owner-key: $OWNER_KEY" -H "x-csrf-token: $CSRF" -b "csrf-token=$CSRF"
```

## Audit

```bash
curl -s "$API/audit?pageSize=5"
curl -s $API/audit/summary
curl -s "$API/audit/export/csv" -o audit.csv
```

See also the [error format reference](./api-error-format.md).
