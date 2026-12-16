# Contributing to Soroban DevConsole

Thank you for considering contributing to Soroban DevConsole! This project aims to make Soroban smart contract development more accessible through a comprehensive web-based toolkit.

## Getting Started

### Prerequisites

- Node.js 18 or later
- npm 9 or later
- Git
- Basic understanding of TypeScript and React

### Setup

1. **Fork and clone the repository**:
   ```bash
   git clone https://github.com/your-username/soroban-dev-console.git
   cd soroban-dev-console
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   ```bash
   cp apps/api/.env.example apps/api/.env
   cp apps/web/.env.example apps/web/.env.local
   ```

4. **Initialize the database**:
   ```bash
   cd apps/api
   npx prisma generate
   npx prisma db push
   npx prisma db seed
   cd ../..
   ```

5. **Start development servers**:
   ```bash
   npm run dev -w web
   npm run dev -w api
   ```

6. Open [http://localhost:3000](http://localhost:3000) to view the application.

Stuck on setup? The [troubleshooting guide](./docs/troubleshooting.md) covers
common Node, Prisma, port and RPC problems, with fixes.

## Development Workflow

### Branch Naming

Use descriptive branch names following this pattern:
- `feat/short-description` - New features
- `fix/short-description` - Bug fixes
- `docs/short-description` - Documentation updates
- `refactor/short-description` - Code refactoring
- `test/short-description` - Test additions/updates

Examples:
- `feat/workspace-export`
- `fix/rpc-caching-bug`
- `docs/update-readme`

### Commit Messages

Write clear, descriptive commit messages following conventional commits:

```
type(scope): description

[optional body]
```

Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, semicolons, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

Examples:
```
feat(workspaces): add export functionality
fix(rpc): correct cache key generation for batch requests
docs(readme): update setup instructions
```

### Code Style

This project uses:
- **TypeScript** strict mode
- **Prettier** for code formatting
- **ESLint** for code quality
- **Shadcn/ui** for UI components

Run linting and formatting before committing:
```bash
npm run lint
npm run format
```

### Security

A **pre-commit hook** is installed automatically when you run `npm install`. It uses [husky](https://typicode.github.io/husky/) and [lint-staged](https://github.com/lint-staged/lint-staged) to scan staged files for secrets (AWS keys, Stellar secret keys, API tokens, JWTs, connection strings, etc.) before each commit.

- If a secret pattern is detected, the commit is **blocked** and you must remove the secret before retrying.
- The scanner runs `scripts/secret-scan-staged.ts`, a lightweight variant of `scripts/secret-scan.ts` that only checks files in the commit.
- To run a full repository scan manually: `npm run security:scan`
- To bypass the hook in an emergency (not recommended): `git commit --no-verify`

**Supported secret patterns:** Stellar secret keys (`S...`), AWS keys, GitHub PATs (`ghp_`), npm tokens (`npm_`), JWTs (`eyJ...`), bearer tokens, API keys, and database connection strings.

### Testing

Write tests for new features and bug fixes:

```bash
# Run web tests
npm run test:run -w web

# Run API tests
npm run test -w api

# Run contract tests
cargo test --manifest-path contracts/Cargo.toml

# Run drift and integrity checks
node --experimental-strip-types scripts/check-runtime-drift.ts
node --experimental-strip-types scripts/check-dependency-integrity.ts
```

## Project Structure

```
soroban-dev-console/
├── apps/
│   ├── web/              # Next.js frontend (React, TypeScript)
│   └── api/              # NestJS backend (TypeScript, Prisma)
├── contracts/            # Soroban smart contract fixtures (Rust)
├── packages/             # Shared packages
│   ├── api-contracts/    # TypeScript type definitions
│   └── ui/               # Shared UI components
└── docs/                 # Documentation
```

### Frontend (apps/web)

- `/app` - Next.js App Router pages and layouts
- `/components` - Reusable React components
- `/lib` - Utility functions and API clients
- `/store` - Zustand state stores with schema versioning

### Backend (apps/api)

- `/src/modules` - Feature modules (workspaces, rpc, shares, verification, budget, support-tickets)
- `/src/lib` - Shared utilities and services
- `/src/auth` - Authentication guards (including `OwnerKeyGuard` and `VerificationGuard`)
- `/prisma` - Database schema, migrations, and seeds

Changing `schema.prisma`? Follow the
[Prisma migration authoring guide](./docs/prisma-migration-authoring-guide.md)
for naming conventions, data preservation, testing and rollback.

## Adding UI Pages

See [Adding a new UI page](./docs/contributing/adding-ui-pages.md).

## CI Gates

Every pull request must pass the **Required Checks** gate before it can be merged. This gate depends on the **DevOps** job, which runs two mandatory checks:

### Runtime Drift Check (`npm run check-drift`)

Verifies that all documented ports and URLs (in `README.md`, `docs/architecture.md`, `apps/api/.env.example`, and `apps/web/.env.example`) match the canonical values in `packages/api-contracts/src/runtime-defaults.ts`.

**If it fails**: run `npm run check-drift` locally. The output will identify exactly which file and value is out of sync. Update the drifted file to match `runtime-defaults.ts` (or update `runtime-defaults.ts` if the canonical value itself changed).

### Dependency Integrity Check (`npm run check-integrity`)

Verifies that:
1. `package-lock.json` is consistent with `package.json` (no lockfile drift).
2. Workspace packages reference each other at consistent versions.
3. Critical shared dependencies (`react`, `next`, `@stellar/stellar-sdk`, etc.) use the same version across all packages.

**If it fails**: run `npm run check-integrity` locally. The output will identify the specific package and version mismatch. Common fixes:
- Run `npm install` and commit the updated `package-lock.json`.
- Align mismatched workspace dependency versions.

### Job Summary

When the DevOps job runs in CI, a step summary is written to the GitHub Actions run page with a plain-English pass/fail status and remediation hints for each check. No need to dig through raw logs.

### Changelog Generation (`npm run generate-changelog`)

The root `CHANGELOG.md` is maintained in [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format. New entries are not edited by hand — the `scripts/generate-changelog.ts` script introspects merge commits via `git log --merges` and emits markdown grouped by Wave.

```bash
# Print merged PR titles since a date to stdout
npm run generate-changelog -- --since 2026-07-01

# Bound an explicit range
npm run generate-changelog -- --since 2026-07-01 --until 2026-07-30

# Append to a file (the script does not overwrite, just writes)
npm run generate-changelog -- --since 2026-07-01 --output CHANGELOG.fragment.md
```

Exit codes:
- `0` — output written
- `1` — no merged PRs found in the given range (useful as a CI gate signal)
- `2` — invalid arguments

Run the command from the repository root so `git log` can read the history. Wave grouping is detected from the source branch name (e.g. `codex/wave7-...`), and unknown branches fall through to an "Other merged PRs" section at the end.

### Skipping the DevOps gate

The DevOps job only runs when relevant files change (scripts, `runtime-defaults.ts`, docs, env examples, or lockfiles). If none of those files are touched, the job is skipped and the Required Checks gate treats a skip as a pass.
## Branch Protection and Required Checks

The `main` branch is fully protected. **Direct pushes are rejected** — all changes must go through a pull request.

A PR cannot be merged until all applicable CI jobs pass:

| Job | Runs when |
|-----|-----------|
| `Web` | `apps/web/**` or `packages/ui/**` changed |
| `API` | `apps/api/**` or `packages/api-contracts/**` changed |
| `Package Validation` | `packages/**` changed |
| `Contracts` | `contracts/**` changed |
| `DevOps` | `scripts/**`, `.env.example`, `README.md`, or `docs/architecture.md` changed |
| `E2E Tests` | `apps/web/e2e/**` changed or when `Web` runs |

At least **1 approving review** is required. Reviews are dismissed when new commits are pushed.

See [docs/branch-protection.md](./docs/branch-protection.md) for the full reference including the release process and hotfix workflow.

## Pull Request Process

1. **Create a branch** from `main`:
   ```bash
   git checkout -b feat/my-feature
   ```

2. **Make your changes** following the code style guidelines

3. **Run tests and linting**:
   ```bash
   npm run test:run -w web
   npm run test -w api
   npm run lint
   npm run typecheck
   ```

4. **Commit your changes** with a descriptive message

5. **Push to your fork**:
   ```bash
   git push origin feat/my-feature
   ```

6. **Open a Pull Request** against the `main` branch:
   - Reference any related issues (e.g., "Fixes #123")
   - Include a clear description of changes
   - Add screenshots for UI changes
   - Note any breaking changes

7. **Address review feedback** promptly

> **Merge strategy**: Squash merge is preferred for feature and fix branches to keep `main` history linear. See [docs/branch-protection.md](./docs/branch-protection.md) for the full merge and release discipline.

## Areas We Need Help

### Frontend Development
- UI/UX improvements
- React component development
- State management optimizations
- Accessibility improvements

### Backend Development
- API endpoint enhancements
- Database optimizations
- Security improvements
- Performance tuning

### Smart Contracts
- Soroban contract development
- Test fixture creation
- Contract interaction patterns

### Documentation
- Tutorials and guides
- API documentation
- Code comments
- Architecture docs

### Testing
- Unit tests
- Integration tests
- End-to-end tests
- Migration verification tests

## Code Review Guidelines

When reviewing PRs, check for:
- Code follows project style guidelines
- Tests are included and passing
- No security vulnerabilities introduced
- Backward compatibility maintained (or breaking changes documented)
- Clear commit messages
- Documentation updated if needed

## Reporting Issues

When reporting bugs or proposing changes, please use the provided **Issue Templates**:
- **Audit Regression**: For reporting functional regressions found during testing.
- **Cleanup-only Work**: For proposing non-functional refactoring or debt reduction.
- **Backlog Gap / Follow-up**: For tracking missing features or audit follow-ups.

Templates include sections for:
- **Context**: Background and Track ID (e.g., [FE-001]).
- **Expected Outcome**: Clear definition of "done".
- **Implementation Notes**: Technical approach or blockers.
- **Acceptance Criteria**: Verification checklist.

If a template doesn't fit, you can still open a regular issue with:
- Clear description of the issue
- Steps to reproduce
- Expected vs actual behavior
- Environment details (OS, Node version, browser)
- Screenshots if applicable

## Governance

This project follows a documented governance model covering issue scoping, CI budget monitoring, verification-sensitive flows, and fairness escalation during Stellar Wave windows.

See [docs/governance.md](./docs/governance.md) for the full reference, including:

- How to scope and size issues correctly
- CI minute budget targets and how to diagnose overruns
- Runbook for verification-sensitive flows (drift check, integrity check, migrations, wave-prep)
- Fairness concerns and the appeals process
- Maintainer checklist for wave windows
- **Verification Abuse Threat Model:** Review `docs/threat-models/verification-abuse.md` before approving issues, overrides, or support tickets.

## Code of Conduct

We are committed to providing a friendly, safe, and welcoming environment for all contributors. Please be respectful and inclusive in your interactions.

## Questions?

- Read the [troubleshooting guide and FAQ](./docs/troubleshooting.md)
- Check existing [Issues](https://github.com/Ibinola/soroban-dev-console/issues)
- Start a [Discussion](https://github.com/Ibinola/soroban-dev-console/discussions)
- Join the [Stellar Discord](https://discord.gg/stellardev)

---

Happy coding! 🚀
