import { describe, it, expect, vi } from "vitest";
import type { ReactNode } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import TxHistoryPage from "./page";

let network = "testnet";
vi.mock("@/store/useNetworkStore", () => ({
  useNetworkStore: () => ({ currentNetwork: network }),
}));
vi.mock("@/store/useContractStore", () => ({
  useContractStore: () => ({ contracts: [{ id: "CCONTRACT0001" }] }),
}));
vi.mock("@/lib/history-utils", () => ({
  fetchRecentTransactions: vi.fn(async () => ({ records: [] })),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

// Radix Select cannot be driven in jsdom, so swap in a native select.
vi.mock("@devconsole/ui", () => {
  const Box = ({ children }: { children?: ReactNode }) => <div>{children}</div>;
  return {
    Button: (props: any) => <button {...props} />,
    Input: (props: any) => <input {...props} />,
    Badge: ({ children, ...props }: any) => <span {...props}>{children}</span>,
    Label: Box,
    Card: Box,
    CardContent: Box,
    CardHeader: Box,
    CardTitle: Box,
    CardDescription: Box,
    Select: ({ value, onValueChange, children }: any) => (
      <select value={value} onChange={(e) => onValueChange(e.target.value)}>
        {children}
      </select>
    ),
    SelectTrigger: () => null,
    SelectValue: () => null,
    SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
    SelectItem: ({ value, children }: any) => <option value={value}>{children}</option>,
  };
});

async function openFilters() {
  render(<TxHistoryPage />);
  fireEvent.change(screen.getByPlaceholderText(/Stellar account address/), {
    target: { value: "GABC" },
  });
  fireEvent.click(screen.getByRole("button", { name: /Load/ }));
  fireEvent.click(await screen.findByRole("button", { name: /Filters/ }));
}

describe("<TxHistoryPage />", () => {
  it("shows the active network and updates with it", () => {
    network = "testnet";
    const { rerender } = render(<TxHistoryPage />);
    expect(screen.getByTestId("tx-history-network")).toHaveTextContent("testnet");
    network = "mainnet";
    rerender(<TxHistoryPage />);
    expect(screen.getByTestId("tx-history-network")).toHaveTextContent("mainnet");
  });

  it("clears only the contract filter", async () => {
    await openFilters();
    const method = screen.getByPlaceholderText("e.g. Contract Call") as HTMLInputElement;
    fireEvent.change(method, { target: { value: "Pay" } });
    const contract = screen.getByRole("option", { name: /CCONTRACT/ }).closest("select")!;
    fireEvent.change(contract, { target: { value: "CCONTRACT0001" } });

    fireEvent.click(screen.getByRole("button", { name: "Clear contract filter" }));

    expect(contract).toHaveValue("all");
    expect(method).toHaveValue("Pay");
  });
});
