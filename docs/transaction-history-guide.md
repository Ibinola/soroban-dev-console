# Transaction History & Account Dashboard Guide

## Transaction History

The transaction history page lets you view and filter operations for any Stellar/Soroban address.

### Querying Account History

1. Navigate to the **History** page from the sidebar.
2. Enter a Stellar public key (G...) or a Soroban contract address in the **Address** field.
3. Click **Load** to fetch recent operations from the Horizon API.

### Applying Filters

You can narrow results using the filter controls:

- **Operation type** — select from payment, invoke_host_function, create_account, etc.
- **Date range** — set a start and end date.
- **Network** — switch between Mainnet, Testnet, and custom RPC endpoints.

### Exporting CSV

Click **Export CSV** to download the current filtered result set. The filename includes the active filter context (address + date range).

> **Note:** Results depend on Horizon availability for the selected network.

### Troubleshooting: No Results

- Confirm the address is correct and on the right network.
- The account may have no operations yet — fund or run a transaction first.
- Check network connectivity and RPC URL in Settings.

---

## Account Dashboard

The Account Dashboard provides an overview of a connected wallet's state.

### Overview Panels

| Panel | Description |
|-------|-------------|
| **Balances** | Native XLM and all custom assets held by the account. |
| **Signers** | Signing keys and their weights. |
| **Recent Activity** | The last 20 operations performed by the account. |

### Refreshing Data

Click the **Refresh** button to reload account data. The last-updated timestamp is shown in the top-right corner of the dashboard.

### Empty State

If no recent activity is shown, the account has not yet performed any operations. Fund the account or run a transaction to generate activity.

### Copy Wallet Address

Click the clipboard icon beside your address to copy it to the clipboard.
