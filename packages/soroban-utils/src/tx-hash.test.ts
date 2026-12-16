import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { StrKey } from "@stellar/stellar-sdk";
import { isValidTxHash, normalizeTxHash } from "./tx-hash";
import { validateAddress } from "./address";

const hash = "ab12".repeat(16);
const contract = StrKey.encodeContract(Buffer.alloc(32, 9));

describe("transaction hash helpers (#1568)", () => {
  it("accepts a 64 character hex hash", () => {
    assert.equal(isValidTxHash(hash), true);
  });

  it("normalizes case and surrounding whitespace", () => {
    assert.equal(normalizeTxHash(`  ${hash.toUpperCase()}\n`), hash);
  });

  it("rejects malformed values", () => {
    for (const value of ["", "abc", hash.slice(1), `${hash}0`, "g".repeat(64), 42, undefined]) {
      assert.equal(isValidTxHash(value), false);
    }
  });
});

describe("contract ID validation (#1568)", () => {
  const isContract = (value: string) => validateAddress(value, { expect: "contract" }).ok;

  it("accepts a valid contract ID, ignoring surrounding whitespace", () => {
    assert.equal(isContract(contract), true);
    assert.equal(isContract(` ${contract} `), true);
  });

  it("rejects malformed and lower-case IDs", () => {
    assert.equal(isContract(contract.slice(1)), false);
    assert.equal(isContract(contract.toLowerCase()), false);
  });
});
