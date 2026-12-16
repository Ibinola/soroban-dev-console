import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { NetworkSwitcher } from "./network-switcher";

const setNetwork = vi.fn();
const reload = vi.fn();

vi.mock("@/store/useNetworkStore", () => ({
  useNetworkStore: () => ({
    currentNetwork: "testnet",
    setNetwork,
    addCustomNetwork: vi.fn(),
    getAllNetworks: () => [
      { id: "testnet", name: "Testnet" },
      { id: "mainnet", name: "Mainnet" },
    ],
  }),
}));
vi.mock("@devconsole/ui", () => {
  const Box = ({ children }: { children?: ReactNode }) => <div>{children}</div>;
  return {
    DropdownMenu: Box,
    DropdownMenuTrigger: Box,
    DropdownMenuContent: Box,
    DropdownMenuSeparator: () => null,
    DropdownMenuItem: ({ children, onClick }: any) => <div onClick={onClick}>{children}</div>,
    Button: (props: any) => <button {...props} />,
    Input: (props: any) => <input {...props} />,
    Skeleton: () => null,
  };
});

describe("<NetworkSwitcher /> confirmation", () => {
  beforeEach(() => {
    setNetwork.mockClear();
    reload.mockClear();
    Object.defineProperty(window, "location", {
      value: { ...window.location, reload },
      configurable: true,
    });
  });

  function choose() {
    render(<NetworkSwitcher />);
    fireEvent.click(screen.getByText("Mainnet"));
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Switching to Mainnet reloads the page");
  }

  it("keeps the network when cancelled", () => {
    choose();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(setNetwork).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it("switches and reloads when confirmed", () => {
    choose();
    fireEvent.click(screen.getByRole("button", { name: "Switch network" }));
    expect(setNetwork).toHaveBeenCalledWith("mainnet");
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
