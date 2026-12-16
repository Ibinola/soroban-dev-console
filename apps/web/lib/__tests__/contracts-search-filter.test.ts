import { describe, expect, it } from "vitest";

function filterContracts(items: { id: string; network: string }[], q: string, network: string) {
  return items.filter((c) => (network === "all" || c.network === network) && c.id.toLowerCase().includes(q.toLowerCase()));
}

describe("contracts search/filter", () => {
  const items = [{id:"CABC",network:"testnet"},{id:"CDEF",network:"mainnet"}];
  it("filters by search", () => { expect(filterContracts(items,"cab","all")).toHaveLength(1); });
  it("filters by network", () => { expect(filterContracts(items,"","mainnet")[0].id).toBe("CDEF"); });
  it("resets to all", () => { expect(filterContracts(items,"","all")).toHaveLength(2); });
});
