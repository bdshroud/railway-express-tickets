# Operational Runbook — Initial Admin Bootstrap (`T-010`)

**Scope:** Controlled pre-launch creation of the first `ADMIN` account (`AMB-009`).  
**Constraint:** No public HTTP bootstrap endpoint exists. Public registration always assigns `PASSENGER`.

---

## 1. Prerequisites and approval

1. Production or staging environment variables are configured in the server runtime (`DATABASE_URL` or `DB_USER`/`DB_PASS`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`).
2. Engineering / Operations lead approves the target initial administrator email address.
3. Database indexes are initialized first (`npm run db:indexes` in `api/`).

---

## 2. Procedure

Run from `api/` in a trusted operator shell (never expose credentials in Git):

```bash
cd api
BOOTSTRAP_ADMIN_NAME="System Admin" \
BOOTSTRAP_ADMIN_EMAIL="admin@example.com" \
BOOTSTRAP_ADMIN_PASSWORD="<strong-unique-password-min-8-chars>" \
npm run ops:bootstrap-admin
```

Behavior of `src/scripts/bootstrap-admin.ts`:
- Ensures application indexes (`ensureApplicationIndexes`).
- Checks if any document in `user` already has `role: "ADMIN"`. If one exists, exits cleanly without modifying any account.
- If an account with `BOOTSTRAP_ADMIN_EMAIL` exists, promotes its `role` to `ADMIN`.
- Otherwise, creates the user and credential account inside a Better Auth adapter transaction with `role: "ADMIN"`.

---

## 3. Verification and post-bootstrap cleanup

1. Sign in via `/sign-in` using the bootstrapped credentials; confirm redirect to `/dashboard` with `ADMIN` navigation (`Users & roles` visible).
2. Confirm `GET /api/v1/admin/users` succeeds for the new Admin and fails with `403 FORBIDDEN` for non-Admin accounts.
3. Clear `BOOTSTRAP_ADMIN_*` environment variables from the shell/session immediately after bootstrap. Rotate the password after first login if shared during handoff.
