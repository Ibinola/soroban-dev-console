import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import XdrToolsPage from "./page";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() } }));
vi.mock("@/lib/xdr-schema-validator", () => ({
  XDR_TYPE_NAMES: [],
  validateXdr: () => ({ valid: true, typeName: "ScVal", decoded: { u32: 7 }, errors: [] }),
}));

function decode() {
  render(<XdrToolsPage />);
  const input = screen.getByLabelText("Base64 or Hex XDR String") as HTMLTextAreaElement;
  fireEvent.change(input, { target: { value: "AAAAAwAAAAc=" } });
  fireEvent.click(screen.getByRole("button", { name: /Decode & Validate/ }));
  return input;
}

describe("<XdrToolsPage />", () => {
  it("copies the formatted decoded JSON", async () => {
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    decode();
    fireEvent.click(screen.getByRole("button", { name: "Copy decoded JSON" }));
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(JSON.stringify({ u32: 7 }, null, 2)),
    );
  });

  it("clears input and output", () => {
    const input = decode();
    fireEvent.click(screen.getByRole("button", { name: "Clear input and output" }));
    expect(input.value).toBe("");
    expect(screen.getByText("Decoded JSON will appear here")).toBeInTheDocument();
  });
});
