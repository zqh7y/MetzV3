-- Security rules that every table, view and function must follow. These run against the whole
-- schema, so they keep checking as tables are added.
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

-- Every table in public has row level security on.
select is_empty(
  $$ select c.relname::text from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity $$,
  'every table in public has row level security enabled'
);

-- Views in public run with the caller's permissions, so row level security still applies.
select is_empty(
  $$ select c.relname::text from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'v'
       and not exists (select 1 from unnest(coalesce(c.reloptions, '{}')) o
                       where lower(o) in ('security_invoker=true', 'security_invoker=on',
                                          'security_invoker=1', 'security_invoker=yes')) $$,
  'every view in public uses security_invoker'
);

-- Materialized views ignore row level security: none may be readable by app users.
select is_empty(
  $$ select c.relname::text from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'm'
       and (has_table_privilege('anon', c.oid, 'SELECT')
            or has_table_privilege('authenticated', c.oid, 'SELECT')) $$,
  'no materialized view in public is readable by anon or authenticated'
);

-- security definer functions in public pin an empty search_path.
select is_empty(
  $$ select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.prosecdef
       and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c
                       where c in ('search_path=""', 'search_path=')) $$,
  'every security definer function in public sets search_path to empty'
);

-- New objects get no privileges by default (the secure_defaults migration).
create table public.secure_defaults_probe (id int);
create sequence public.secure_defaults_probe_seq;
create function public.secure_defaults_probe_fn() returns int language sql as 'select 1';

select ok(not has_table_privilege(r, 'public.secure_defaults_probe',
                                  'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER'),
          format('a new table grants nothing to %s', r))
from unnest(array['anon', 'authenticated', 'service_role']) r;

select ok(not has_sequence_privilege(r, 'public.secure_defaults_probe_seq', 'USAGE,SELECT,UPDATE'),
          format('a new sequence grants nothing to %s', r))
from unnest(array['anon', 'authenticated', 'service_role']) r;

select ok(not has_function_privilege(r, 'public.secure_defaults_probe_fn()', 'EXECUTE'),
          format('a new function cannot be executed by %s', r))
from unnest(array['anon', 'authenticated', 'service_role']) r;

select * from finish();
rollback;
