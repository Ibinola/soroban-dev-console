import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { TransactionFeed } from "./transaction-feed";

vi.mock("@/store/useWallet", () => ({
  useWallet: () => ({ address: "GABC", isConnected: true }),
}));
vi.mock("@/store/useNetworkStore", () => ({
  useNetworkStore: () => ({ currentNetwork: "testnet" }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const HASH_OK = "a".repeat(64);
const HASH_BAD = "b".repeat(64);
const tx = (id: string, hash: string, successful: boolean) => ({
  id,
  hash,
  successful,
  operationSummary: successful ? "Payment ok" : "Payment failed",
  operationCount: 1,
  createdAt: "2026-01-01T00:00:00Z",
  sourceAccount: "GABC",
});

vi.mock("@/lib/history-utils", () => ({
  fetchRecentTransactions: vi.fn(async () => ({
    records: [tx("1", HASH_OK, true), tx("2", HASH_BAD, false)],
  })),
}));

describe("<TransactionFeed />", () => {
  const writeText = vi.fn(async () => undefined);
  beforeEach(() => {
    writeText.mockClear();
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  });

  it("renders the list inside a bounded scroll container", async () => {
    render(<TransactionFeed />);
    expect(screen.getByTestId("transaction-feed-scroll").className).toContain("overflow-y-auto");
    await screen.findByText("Payment ok");
  });

  it("filters by status", async () => {
    render(<TransactionFeed />);
    await screen.findByText("Payment ok");
    fireEvent.click(screen.getByRole("button", { name: "Failed (1)" }));
    expect(screen.queryByText("Payment ok")).not.toBeInTheDocument();
    expect(screen.getByText("Payment failed")).toBeInTheDocument();
  });

  it("copies the full hash", async () => {
    render(<TransactionFeed />);
    await screen.findByText("Payment ok");
    fireEvent.click(screen.getAllByRole("button", { name: /Copy hash/ })[0]);
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(HASH_OK));
  });
});
