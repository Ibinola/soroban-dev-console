import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AccountDashboard from "./page";

let network = "testnet";
let wallet: { isConnected: boolean; address: string | null } = {
  isConnected: true,
  address: "GABCDEF",
};

vi.mock("@/store/useWallet", () => ({ useWallet: () => wallet }));
vi.mock("@/store/useNetworkStore", () => {
  const getActiveNetworkConfig = () => ({ horizonUrl: "https://horizon.example" });
  const getFundingProvider = () => undefined;
  return {
    useNetworkStore: () => ({ currentNetwork: network, getActiveNetworkConfig, getFundingProvider }),
  };
});
vi.mock("@/lib/funding", () => ({ canFundWithProvider: () => false }));
vi.mock("@/components/fund-account-button", () => ({ FundAccountButton: () => null }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@stellar/stellar-sdk", () => ({
  Horizon: {
    Server: class {
      loadAccount = () => new Promise(() => {});
      operations() {
        return {
          forAccount: () => ({
            order: () => ({ limit: () => ({ call: () => new Promise(() => {}) }) }),
          }),
        };
      }
    },
  },
}));

describe("<AccountDashboard /> quick actions", () => {
  it("copies the full address", async () => {
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<AccountDashboard />);
    fireEvent.click(screen.getByRole("button", { name: "Copy address" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("GABCDEF"));
  });

  it.each([
    ["testnet", "testnet"],
    ["mainnet", "public"],
  ])("links to the %s explorer", (name, path) => {
    network = name;
    render(<AccountDashboard />);
    expect(screen.getByRole("link", { name: /View account/ })).toHaveAttribute(
      "href",
      `https://stellar.expert/explorer/${path}/account/GABCDEF`,
    );
  });

  it("hides the actions when disconnected", () => {
    wallet = { isConnected: false, address: null };
    render(<AccountDashboard />);
    expect(screen.queryByRole("button", { name: "Copy address" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /View account/ })).not.toBeInTheDocument();
  });
});
