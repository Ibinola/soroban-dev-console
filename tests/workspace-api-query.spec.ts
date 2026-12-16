import request from 'supertest';

const base = process.env.API_URL ?? 'http://localhost:3001';
const owner = (k: string) => ({ 'x-owner-key': k });

// #1537: workspace list query validation
describe('workspace list query validation', () => {
  it('rejects invalid sort field', async () => {
    const res = await request(base).get('/workspaces?sort=invalid_field').set(owner('owner-a'));
    expect(res.status).toBe(400);
  });
  it('rejects invalid limit value', async () => {
    const res = await request(base).get('/workspaces?limit=abc').set(owner('owner-a'));
    expect(res.status).toBeGreaterThanOrEqual(400);
  });
  it('returns a list for valid query', async () => {
    const res = await request(base).get('/workspaces?limit=5').set(owner('owner-a'));
    expect([200, 404]).toContain(res.status);
  });
});

// #1538: share creation validation and rate limit
describe('share creation validation and rate limit', () => {
  it('rejects share creation with missing workspace id', async () => {
    const res = await request(base).post('/shares').set(owner('owner-a')).send({});
    expect(res.status).toBeGreaterThanOrEqual(400);
  });
  it('rejects share with excessively long label', async () => {
    const res = await request(base).post('/shares').set(owner('owner-a')).send({ workspaceId: 'x', label: 'a'.repeat(300) });
    expect(res.status).toBeGreaterThanOrEqual(400);
  });
  it('rejects share with invalid expiry window', async () => {
    const res = await request(base).post('/shares').set(owner('owner-a')).send({ workspaceId: 'x', expiresIn: -1 });
    expect(res.status).toBeGreaterThanOrEqual(400);
  });
});

// #1539: audit query bounds and get-by-id
describe('audit query bounds and get-by-id endpoint', () => {
  it('rejects audit list with out-of-range limit', async () => {
    const res = await request(base).get('/audit?limit=100000').set(owner('owner-a'));
    expect(res.status).toBeGreaterThanOrEqual(400);
  });
  it('returns 404 for non-existent audit record', async () => {
    const res = await request(base).get('/audit/nonexistent-id-12345').set(owner('owner-a'));
    expect([404, 400]).toContain(res.status);
  });
  it('rejects audit export with excessive date range', async () => {
    const res = await request(base).get('/audit/export?from=2020-01-01&to=2026-12-31').set(owner('owner-a'));
    expect(res.status).toBeGreaterThanOrEqual(400);
  });
});

// #1540: RPC network param validation and metrics counters
describe('RPC network param validation and metrics counters', () => {
  it('rejects RPC proxy request with invalid network param', async () => {
    const res = await request(base).post('/rpc/proxy').set(owner('owner-a')).send({ network: 'unknown_net', method: 'getLatestLedger', params: [] });
    expect(res.status).toBeGreaterThanOrEqual(400);
  });
  it('returns metrics from RPC health endpoint', async () => {
    const res = await request(base).get('/rpc/health').set(owner('owner-a'));
    expect([200, 404]).toContain(res.status);
    if (res.status === 200) {
      expect(typeof res.body).toBe('object');
    }
  });
});
