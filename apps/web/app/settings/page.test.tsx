import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { toast } from "sonner";
import SettingsPage from "./page";

const addProfile = vi.fn(() => "new-id");

vi.mock("@/store/useNetworkStore", () => ({
  DEFAULT_NETWORKS: {},
  useNetworkStore: () => ({
    profiles: [{ id: "one", name: "Mine", rpcUrl: "https://rpc.example", networkPassphrase: "p" }],
    activeProfileId: "one",
    setActiveProfile: vi.fn(),
    addProfile,
    degradationThresholdMs: 1000,
    failoverNetworkId: "one",
  }),
}));
vi.mock("@/store/useSettingsStore", () => ({
  useSettingsStore: () => ({ defaultNetwork: "one", theme: "system" }),
}));
vi.mock("next-themes", () => ({ useTheme: () => ({ setTheme: vi.fn() }) }));
vi.mock("@/i18n/locale-provider", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() } }));
vi.mock("@/components/data-management", () => ({ DataManagement: () => null }));
vi.mock("@/components/runtime-config-status", () => ({ RuntimeConfigStatus: () => null }));
vi.mock("@/components/support-bundle-card", () => ({ SupportBundleCard: () => null }));
vi.mock("@/components/fixture-fallback-indicator", () => ({ FixtureFallbackIndicator: () => null }));
vi.mock("@/components/language-selector", () => ({ LanguageSelector: () => null }));
vi.mock("@/components/storage-usage-card", () => ({ StorageUsageCard: () => null }));

function submit(name: string, url: string) {
  const { container } = render(<SettingsPage />);
  fireEvent.change(screen.getByPlaceholderText("settings.custom.namePlaceholder"), {
    target: { value: name },
  });
  fireEvent.change(screen.getByPlaceholderText("https://..."), { target: { value: url } });
  const passphrase = screen.getByText("settings.custom.passphrase").parentElement!;
  fireEvent.change(passphrase.querySelector("input") ?? container, {
    target: { value: "Passphrase" },
  });
  fireEvent.click(screen.getByRole("button", { name: /settings.custom.add$/ }));
}

describe("<SettingsPage /> duplicate network validation", () => {
  beforeEach(() => {
    addProfile.mockClear();
    vi.mocked(toast.error).mockClear();
  });

  it("rejects a duplicate name", () => {
    submit(" mine ", "https://other.example");
    expect(toast.error).toHaveBeenCalledWith("A network with this name already exists");
    expect(addProfile).not.toHaveBeenCalled();
  });

  it("rejects a duplicate RPC URL", () => {
    submit("Other", "https://rpc.example/");
    expect(toast.error).toHaveBeenCalledWith("A network with this RPC URL already exists");
    expect(addProfile).not.toHaveBeenCalled();
  });

  it("adds a unique network", () => {
    submit("Other", "https://other.example");
    expect(addProfile).toHaveBeenCalledTimes(1);
  });
});
