import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import AccountDashboard from "./page";

let wallet: { isConnected: boolean; address: string | null } = {
  isConnected: true,
  address: "GABC",
};
const loadAccount = vi.fn(() => new Promise(() => {}));

vi.mock("@/store/useWallet", () => ({ useWallet: () => wallet }));
vi.mock("@/store/useNetworkStore", () => {
  const store = {
    currentNetwork: "testnet",
    getActiveNetworkConfig: () => ({ horizonUrl: "https://horizon.example" }),
    getFundingProvider: () => undefined,
  };
  return { useNetworkStore: () => store };
});
vi.mock("@/lib/funding", () => ({ canFundWithProvider: () => false }));
vi.mock("@/components/fund-account-button", () => ({ FundAccountButton: () => null }));
vi.mock("@stellar/stellar-sdk", () => ({
  Horizon: {
    Server: class {
      loadAccount = loadAccount;
      operations() {
        return { forAccount: () => ({ order: () => ({ limit: () => ({ call: loadAccount }) }) }) };
      }
    },
  },
}));

describe("<AccountDashboard /> disconnect", () => {
  it("shows the connect message and no refresh action after disconnect", () => {
    const { rerender } = render(<AccountDashboard />);
    expect(screen.getByRole("button", { name: /Refresh/ })).toBeDisabled();

    loadAccount.mockClear();
    wallet = { isConnected: false, address: null };
    rerender(<AccountDashboard />);

    expect(screen.getByText("No Wallet Connected")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Refresh/ })).not.toBeInTheDocument();
    expect(loadAccount).not.toHaveBeenCalled();
  });
});
