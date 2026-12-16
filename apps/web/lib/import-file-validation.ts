/** #1569: checks applied to a backup file before it reaches the import review. */
export const MAX_IMPORT_FILE_BYTES = 5 * 1024 * 1024;

export function validateImportFile(file: { name: string; size: number; type?: string }): string | null {
  if (!file.name.toLowerCase().endsWith(".json")) {
    return "Unsupported file type. Choose a .json backup file.";
  }
  if (file.type !== undefined && file.type !== "" && file.type !== "application/json") {
    return "Unsupported file type. Choose a .json backup file.";
  }
  if (file.size > MAX_IMPORT_FILE_BYTES) {
    return "File is too large. The limit is 5 MB.";
  }
  return null;
}
