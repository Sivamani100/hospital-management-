# Supabase Migrations, Backups & Dev Benchmarking

## Migration Files
1. `0005_revoke_anon_hardening.sql` — Explicit `REVOKE ALL FROM anon` on the 16 Migration 05 tables.
2. `0006_scalable_his_rbac_governance.sql` — Multi-branch orgs, custom RBAC tables, soft-delete + `version` columns, tickets, approvals, notifications, security events, feature flags, `daily_stats`, private `rate_limits` & `idempotency_keys`.
3. `0007_integer_paise_and_partitioning.sql` — Non-destructive integer-paise money columns + monthly range-partitioned `events` table.
4. `0008_dev_100k_benchmark.sql` — **DEV ONLY**: creates 100,000 synthetic patients inside an isolated `bench` schema and runs `EXPLAIN (ANALYZE, BUFFERS)`.

## Backups & Restore (Supabase Plans)
- **Free Plan**: No automated daily backups or Point-in-Time Recovery (PITR). Run nightly `pg_dump` backups via a secured machine or CI:
  ```bash
  pg_dump --format=custom --no-owner --no-acl "$DATABASE_URL" -f "swetha_backup_$(date +%Y%m%d).dump"
  ```
- **Pro Plan ($25/mo)**: Daily automated backups retained 7 days (optional PITR add-on for minute-level recovery).

### Tested Restore Command (into a separate dev DB)
```bash
pg_restore --clean --if-exists --no-owner --no-acl -d "$RESTORE_DATABASE_URL" swetha_backup_YYYYMMDD.dump
```
Always test restores against a **separate development database**, never over production.
