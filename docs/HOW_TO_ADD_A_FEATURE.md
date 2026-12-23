# How to Add a New Feature

Follow this checklist so every new module matches Swetha Hospitals security, mobile UX, and scaling standards:

## 1. Database & RLS (`supabase/migrations/`)
- Create the next numbered file (e.g. `0009_<feature>.sql`).
- Use `uuid` PKs, `timestamptz` timestamps (`created_at`, `updated_at`), `deleted_at`/`deleted_by` for soft-delete, and `version` if two users can edit concurrently.
- Store money as **`bigint` paise** (`*_paise`) + `currency_code text default 'INR'` — never floats. Convert in TS with `src/lib/money.ts`.
- Index every foreign key and filter/sort column. Use keyset cursor indexes `(created_at desc, id desc)` for large lists.
- Enable RLS, `REVOKE ALL FROM anon`, and write policies using `TO authenticated` + `(select private.has_staff_role(...))` or `(select auth.uid())`.
- Regenerate types into `src/types/database.ts`.

## 2. Central Configuration (`src/config/`)
- Add permission keys in `src/config/permissions.ts` (`ROLE_PERMISSIONS` + `PERMISSION_MODULES`).
- Add status enums in `src/config/statuses.ts`.
- Add feature flags (if toggleable) in `src/config/feature-flags.ts`.
- Add sidebar/bottom-nav entries in `src/config/navigation.ts`.

## 3. UI & Mobile First
- Keep `src/app/<route>/page.tsx` as a thin Server Component calling `requireStaff(allowedRoles)`.
- Put interactive client logic under `src/components/<feature>/`.
- Use existing shadcn primitives (`src/components/ui/`) and strict logo tokens (`brand-teal`, `brand-orange`, `bg-card`, `border-border`) so **both Light and Dark themes** stay crisp.
- For every data table, render a **card list on `<640px` (`sm:hidden`)** and the `<Table>` on `>=640px` (`hidden sm:block`) — zero horizontal scrolling on phones!
- Use `Button` sizes (44px+ on mobile), handle loading/empty/error states, and confirm destructive actions with `ConfirmDialog`.

## 4. Verification
- Run `npx tsc --noEmit && npm run build`.
- Test as both authorized AND unauthorized roles to prove RLS blocks cross-role access.
- Test at `360px`, `390px`, `768px`, `1024px`, and `1440px`.
- Update `FEATURES.md` honestly (`Done` only after live verification!).
