import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import TxDetailPage from "./page";
import { fetchTransactionByHash } from "@/lib/history-utils";

let hash = "";
vi.mock("next/navigation", () => ({
  useParams: () => ({ hash }),
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@/store/useNetworkStore", () => {
  const getActiveNetworkConfig = () => undefined;
  return {
    useNetworkStore: () => ({ currentNetwork: "testnet", getActiveNetworkConfig }),
  };
});
vi.mock("@/store/useSavedCallsStore", () => ({
  useSavedCallsStore: () => ({ savedCalls: [], addToCart: vi.fn() }),
}));
vi.mock("@/lib/history-utils", () => ({
  fetchTransactionByHash: vi.fn(async () => null),
}));

describe("<TxDetailPage /> hash validation", () => {
  beforeEach(() => vi.mocked(fetchTransactionByHash).mockClear());

  it("shows an invalid-hash message without fetching", () => {
    hash = "not-a-hash";
    render(<TxDetailPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("Invalid transaction hash");
    expect(fetchTransactionByHash).not.toHaveBeenCalled();
  });

  it("fetches for a well-formed hash", async () => {
    hash = "a".repeat(64);
    render(<TxDetailPage />);
    await waitFor(() => expect(fetchTransactionByHash).toHaveBeenCalled());
  });
});
