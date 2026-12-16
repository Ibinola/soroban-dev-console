# Transaction History Guide

Covers account history lookup, filters, pagination, and CSV export.

## Query an account
- Open the transaction history page.
- Enter a valid account/address and select network.
- Submit to load recent operations.

## Filters
- Filter by operation type/status/date range where available.
- Combine filters to narrow noisy results.
- Reset filters to return to default view.

## Pagination
- Use next/previous controls to move through result pages.
- Page state is preserved while filters remain unchanged.

## CSV export
- Use **Export CSV** to download the currently filtered result set.
- CSV includes visible columns (timestamp, type, hash/id, status, amount/asset when present).

## Notes / troubleshooting
- Results depend on selected network/Horizon availability.
- If no results: verify address, network, and filters; retry after network issues.
