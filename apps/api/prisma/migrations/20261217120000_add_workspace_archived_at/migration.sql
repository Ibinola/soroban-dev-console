-- AlterTable: when a workspace was archived (#1502). Nullable, so existing rows stay valid.
ALTER TABLE "workspaces" ADD COLUMN "archived_at" DATETIME;
