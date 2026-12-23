-- 0008_dev_100k_benchmark.sql
-- ⚠️ DEVELOPMENT DATABASE ONLY — DO NOT RUN IN PRODUCTION!
-- Loads 100,000 synthetic patients into an isolated scratch schema so live tables
-- stay clean, then verifies trigram & cursor pagination plans with EXPLAIN ANALYZE.

create schema if not exists bench;

create table if not exists bench.patients (
  id uuid primary key default gen_random_uuid(),
  ref_no text not null unique,
  name text not null,
  phone text not null,
  gender text not null,
  age integer not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_bench_patients_cursor on bench.patients (created_at desc, id desc);
create index if not exists idx_bench_patients_phone on bench.patients (phone);
create index if not exists idx_bench_patients_name_trgm on bench.patients using gin (name extensions.gin_trgm_ops);

insert into bench.patients (ref_no, name, phone, gender, age, created_at)
select
  lpad((100000 + g)::text, 6, '0'),
  'Patient ' || g || ' ' || (array['Rao','Reddy','Sharma','Kumar','Naidu','Devi'])[1 + (g % 6)],
  '9' || lpad((g % 999999999)::text, 9, '0'),
  (array['M','F'])[1 + (g % 2)],
  1 + (g % 90),
  now() - ((g % 1095) || ' days')::interval
from generate_series(1, 100000) as g
on conflict (ref_no) do nothing;

analyze bench.patients;

-- Query 1: Exact Ref No lookup (expect Index Scan < 0.2ms)
explain (analyze, buffers)
select * from bench.patients where ref_no = '150420';

-- Query 2: Keyset cursor pagination page 1 (expect Index Scan < 0.5ms)
explain (analyze, buffers)
select id, ref_no, name, phone, created_at
from bench.patients
order by created_at desc, id desc
limit 25;

-- Query 3: Trigram name search (expect Bitmap Index Scan < 5ms)
explain (analyze, buffers)
select id, ref_no, name, phone
from bench.patients
where name ilike '%50420%'
limit 20;

-- Cleanup after capturing results:
-- drop schema bench cascade;
