# Adding a new UI page

The web app uses the Next.js App Router under [`apps/web/app`](../../apps/web/app).

## Steps

1. **Route.** Add `apps/web/app/<route>/page.tsx` with a default export. Use
   `[param]` folders for dynamic segments, as in `app/tx/[hash]`. Add
   `"use client"` only if the page needs state, effects or browser APIs.
2. **Reuse.** Take controls from `@devconsole/ui`, shared pieces from
   `apps/web/components`, and state from the stores in `apps/web/store`.
3. **Navigation.** Add the link in
   [`app-sidebar.tsx`](../../apps/web/components/app-sidebar.tsx), and check the
   mobile drawer and command palette.
4. **States.** Handle loading, empty, error and disconnected-wallet states.
5. **Tests.** Add `page.test.tsx` next to the page (Vitest and Testing Library;
   setup is in `apps/web/test/setup.ts`).
6. **Docs.** Update the README or the relevant guide if users need to know.

## Check before opening a PR

```bash
npm run test --workspace=web
```

```bash
npm run lint
```

```bash
npm run typecheck
```
