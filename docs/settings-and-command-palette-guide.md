# Settings, Custom Networks & Command Palette Guide

## Settings Page

Access Settings from the sidebar gear icon.

### Custom Networks

You can add custom Soroban RPC endpoints:

1. Go to **Settings → Networks**.
2. Click **Add Network**.
3. Fill in:
   - **Name** — a unique identifier (duplicates are rejected).
   - **RPC URL** — the full endpoint URL (duplicates are rejected).
   - **Network Passphrase** — optional, defaults to Testnet passphrase.
4. Click **Save**. The new network appears in the network switcher.

### Removing a Custom Network

Click the trash icon beside a custom network. You will be asked to confirm before it is removed.

### Reset Editor Preferences

Click **Reset Editor Preferences** in Settings to restore default theme, font size, and tab settings.

---

## Command Palette

Open the command palette with `Ctrl+K` (or `Cmd+K` on macOS).

### Available Actions

| Shortcut | Action |
|----------|--------|
| `Ctrl+K` | Open / close command palette |
| `↑` / `↓` | Navigate results |
| `Enter` | Execute selected action |
| `Esc` | Close palette |

### Common Commands

- **Switch network** — quickly change the active RPC network.
- **Go to contracts** — navigate to the contracts list page.
- **Copy contract ID** — copy the current contract address from the active route.
- **Open settings** — jump directly to the settings page.

### Recent Commands

The palette shows recently used commands at the top for quick re-use.

### Filtering

Type any keyword to filter the command list. Results match on command name and description.
