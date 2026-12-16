import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { DataManagement } from "./data-management";
import { MAX_IMPORT_FILE_BYTES } from "@/lib/import-file-validation";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));
vi.mock("@/components/pre-import-review", () => ({
  PreImportReview: () => <div>pre-import review</div>,
}));

function upload(file: File) {
  const { container } = render(<DataManagement />);
  const input = container.querySelector("#import-file") as HTMLInputElement;
  fireEvent.change(input, { target: { files: [file] } });
}

describe("<DataManagement /> import validation", () => {
  beforeEach(() => vi.mocked(toast.error).mockClear());

  it("rejects a non-JSON file type", () => {
    upload(new File(["x"], "backup.txt"));
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("Unsupported file type"));
    expect(screen.queryByText("pre-import review")).not.toBeInTheDocument();
  });

  it("rejects an oversized file", () => {
    const file = new File(["{}"], "backup.json");
    Object.defineProperty(file, "size", { value: MAX_IMPORT_FILE_BYTES + 1 });
    upload(file);
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("too large"));
  });

  it("reports a parse error for invalid JSON", async () => {
    upload(new File(["{not json"], "backup.json"));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("not valid JSON")),
    );
  });

  it("opens the import review for a valid file", async () => {
    upload(new File(['{"contracts": {}}'], "backup.json"));
    expect(await screen.findByText("pre-import review")).toBeInTheDocument();
  });
});
